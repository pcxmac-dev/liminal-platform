"""The deployment must already be known before opening any host resource."""
import pytest

from liminal_libs import config, deployment
from liminal_libs.apps import Refused, as_user
from liminal_libs.apps.scope import Scope
from liminal_libs.sources import registry
from liminal_libs.sources.keys import KeyVar
from liminal_platform import app as module
from liminal_platform.app import PlatformApp

from conftest import Box, api_answer
from test_page_routes import Distro


def forbidden(*args, **kwargs):
    pytest.fail("reached the host")


def domain(monkeypatch):
    monkeypatch.setattr(Scope, "find", classmethod(lambda cls: cls("https://login.invalid")))


@pytest.mark.parametrize("memory", ["memory", ""])
def test_domain_checked_before_environment_attachment_and_node(monkeypatch, memory):
    class Privileged(Box):
        ROOT_HOOKS = ("specific_command",)
        attach = forbidden

    class Engine(Box):
        name = "engine"
        ENGINE_HOOKS = ("*",)
        attach = forbidden

    class Ordinary(Box):
        name = "ordinary"

        def attach(self, app, login):
            assert deployment.hosted() and app.once and login is None
            return super().attach(app, login)

    domain(monkeypatch)
    monkeypatch.setenv("LIMINAL_PLATFORM_LOGIN", memory)
    monkeypatch.setattr(module, "EnvironmentLogin", forbidden)
    monkeypatch.setattr(registry, "databases", forbidden)
    monkeypatch.setattr(registry, "assistants", lambda: {})
    plugins = {p.name: p for p in (Privileged(), Engine(), Ordinary())}
    monkeypatch.setattr(registry, "machines", lambda: plugins)
    app = PlatformApp(log=lambda line: None, node_factory=forbidden)
    assert app.login is None and deployment.hosted()
    assert app.attach_plugins() == ["ordinary"]
    with pytest.raises(Refused) as error:
        app.serve_databases()
    assert error.value.status == 403
    for name in ("box", "engine"):
        assert api_answer(app, "GET", f"/api/machines/{name}")[0] == 403
    assert list(app.plugins()) == ["ordinary"]


def test_local_fallback_and_root_refusal_precede_app_construction(monkeypatch):
    monkeypatch.setattr(Scope, "find", classmethod(lambda cls: None))
    assert module.start_serving(None) == "desktop"
    monkeypatch.setattr(deployment, "_euid", lambda: 0)
    monkeypatch.setattr(module, "EnvironmentLogin", forbidden)
    with pytest.raises(PermissionError):
        PlatformApp()


@pytest.mark.parametrize("entry", ["start", "attach_plugins", "serve_databases"])
def test_each_server_entry_rechecks_login_scope(monkeypatch, entry):
    app = PlatformApp(log=lambda line: None, machines={}, assistants={}, node_factory=forbidden)
    assert not deployment.hosted()
    domain(monkeypatch)
    if entry == "start":
        def stand_in(self, *args, **kwargs):
            assert deployment.hosted()
            return "not listening"
        monkeypatch.setattr(module.Platform, "start", stand_in)
        monkeypatch.setattr(app, "_start_sweep", forbidden)
        app.start()
    elif entry == "attach_plugins":
        app.attach_plugins([])
    else:
        with pytest.raises(Refused):
            app.serve_databases()
    assert deployment.hosted()


def test_hosted_does_not_probe_docker_or_open_database_instances(monkeypatch):
    domain(monkeypatch)
    app = PlatformApp(log=lambda line: None, machines={}, assistants={})
    monkeypatch.setattr(module, "facts", forbidden)
    monkeypatch.setattr(module.docker_mod, "Docker", forbidden)
    monkeypatch.setattr(module.docker_mod, "instances", forbidden)
    monkeypatch.setattr(registry, "databases", forbidden)
    assert api_answer(app, "GET", "/api/docker")[0] == 403
    assert api_answer(app, "GET", "/api/instances") == (200, {"instances": []})
    assert api_answer(app, "GET", "/api/status")[1]["docker"] == {}
    assert api_answer(app, "GET", "/api/overview")[1]["machine"] == {}
    assert api_answer(app, "GET", "/api/databases/plugins")[1]["plugins"] == []
    for action in ("test", "connect"):
        data = {"action": action, "plugin": "db", "confirm": True}
        assert api_answer(app, "POST", "/api/databases/instances", data)[0] == 403


class Vault:
    signed_in = keeps_settings = True

    def __init__(self):
        self.saved = {}

    def variables(self, names):
        return {k: v for k, v in self.saved.items() if k in names}

    def save(self, key, value):
        self.saved[key] = value
        return "your vault"


class WithKeys(Distro):
    keys = (*Distro.keys, KeyVar("DEMO_API_KEY"))


def test_each_request_uses_only_its_vault_even_after_a_front_appears(monkeypatch):
    machine, one, two = WithKeys(), Vault(), Vault()
    app = PlatformApp(log=lambda line: None, machines={"distro": machine}, assistants={})
    monkeypatch.setattr(config, "load_settings", lambda login: login)
    cached = app.settings_now()
    deployment.front_seen()
    assert app.login_for("distro") is None
    path = "/api/plugins/distro/settings"
    body = {"values": {"DEMO_API_KEY": "sample"}}
    assert api_answer(app, "POST", path, body)[0] == 403
    with as_user(one):
        assert app.settings_now() is one and one is not cached
        assert api_answer(app, "POST", path, body)[0] == 200
        assert one.saved == body["values"]
        assert app.settings_of(machine)[1]["set"]
        assert api_answer(app, "GET", "/api/machines/distro")[0] == 200
        assert machine.login is None and not machine.changed
    with as_user(two):
        assert app.settings_now() is two and not app.settings_of(machine)[1]["set"]
        # A mixed request must be rejected before the first credential write.
        mixed = {"values": {**body["values"], "DISTRO_DDNS_HOSTS": "example.invalid"}}
        for data in (mixed, {"forget": ["DISTRO_DDNS_HOSTS"]}):
            assert api_answer(app, "POST", path, data)[0] == 403
        assert not two.saved
    with pytest.raises(PermissionError):
        app.settings_now()


def test_hosted_cannot_change_process_switches(monkeypatch):
    domain(monkeypatch)
    app = PlatformApp(log=lambda line: None, machines={"box": Box()}, assistants={})
    with as_user(Vault()):
        for path in ("/api/plugins/box/enabled", "/api/plugins/box/hidden", "/api/machines/box/enabled"):
            assert api_answer(app, "POST", path, {"on": False})[0] == 403
        assert api_answer(app, "POST", "/api/needs/internet", {"rule": "there"})[0] == 403
    assert app.enabled("box") and app.internet_rule() == "system"


def test_hosted_no_machine_probes_or_shared_status(monkeypatch):
    class Personal(Box):
        NEEDS = (("windows.feature", "test", "required", "local feature"),)

        def status(self):
            return {"present": False, "problem": "private result"}

    domain(monkeypatch)
    plugin = Personal()
    app = PlatformApp(log=lambda line: None, machines={"box": plugin}, assistants={})
    monkeypatch.setattr(module.facts_mod, "reader", forbidden)
    monkeypatch.setattr(app.codebase, "snapshot", forbidden)
    assert api_answer(app, "GET", "/api/codebase")[0] == 403
    app.attach_plugins([plugin])
    plugin.NEEDS = ()
    assert api_answer(app, "GET", "/api/machines/box")[1]["why"] == "private result"
    status, other = api_answer(app, "GET", "/api/needs")
    assert status == 200 and other["facts"] == {} and "private result" not in repr(other)
    assert api_answer(app, "GET", "/api/overview")[1]["plugins"][0]["state"] is None
    assert app.plugin_state("box")["state"] == "unknown"
    assert not app._needs and not app._whys and app._active is None


def test_hosted_assistant_validity_never_shared_between_vaults(monkeypatch):
    from test_app import Bot

    class Assistant(Bot):
        def served(self, settings):
            return bool(settings.saved)

        def keys_set(self, settings):
            return bool(settings.saved)

    domain(monkeypatch)
    assistant = Assistant()
    app = PlatformApp(log=lambda message: None, machines={}, assistants={"bot": assistant})
    monkeypatch.setattr(config, "load_settings", lambda login: login)
    with as_user(Vault()) as user:
        user.saved["DEMO_API_KEY"] = "sample"
        assert app.assistants()[0]["valid"] and app.items()
    with as_user(Vault()):
        assert not app.items() and not app.assistants()[0]["valid"]
    assert app.plugin_state("bot")["why"] == ""
    assert not app._states and not app._whys
