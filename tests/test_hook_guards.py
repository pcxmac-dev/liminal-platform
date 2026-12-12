"""D61 gates at the point of dispatch, including indirect reads and cached lists."""
from __future__ import annotations

import pytest

from liminal_libs import deployment
from liminal_libs.apps import Refused, as_user, asking, asking_login
from liminal_libs.machines import MachinePlugin
from liminal_libs.sources.keys import KeyVar
from liminal_platform.app import PlatformApp

from conftest import Box, api_answer
from test_page_routes import Distro, Shell
from test_rpc_route import Gate, Handler


def app_with(p, **kwargs):
    return PlatformApp(log=lambda message: None, machines={p.name: p}, assistants={}, **kwargs)


def deny_admin(person, monkeypatch):
    monkeypatch.setattr(person, "is_admin", lambda self, session: False)


class Guarded(Box):
    HOOKS = (*Box.HOOKS, "inspect_box", "work", "check")
    READ_HOOKS = ("inspect_box",)
    JOB_HOOKS = ("work",)
    FETCHES_URL_HOOKS = ("inspect_box", "work")

    def inspect_box(self):
        asking.check(self, "inspect_box")
        return "inspected"

    def work(self, log):
        asking.check(self, "work")
        assert asking.asker() == asking.PAGE
        log(asking_login().label)
        return "done"

    def check(self):
        return {"ready": True}


def test_authorization_spans_audience_check_dispatch_and_worker(person, monkeypatch):
    app = app_with(Guarded())
    ask = {"hook": "inspect_box"}
    job = {"action": "hook", "hook": "work"}
    with as_user(type("Vault", (), {"label": "personal"})()):
        assert api_answer(app, "POST", "/api/machines/box/ask", ask) == (200, {"answer": "inspected"})
        assert api_answer(app, "POST", "/api/machines/box/job", job)[0] == 202
    worker = app._work(None).job("box")
    worker.thread.join(5)
    assert not worker.running and worker.lines == ["personal"] and worker.answer == "done"
    assert asking.asker() is None and asking_login() is None
    with asking.asking(asking.PAGE), pytest.raises(Refused):
        app.ask("box", "inspect_box", [])
    deny_admin(person, monkeypatch)
    for path, body in (("ask", ask), ("job", job)):
        assert api_answer(app, "POST", "/api/machines/box/" + path, body)[0] == 403
    assert app._work(None).job("box") is worker


@pytest.mark.parametrize("method", ["GET", "POST", "DELETE"])
def test_rpc_has_both_a_login_gate_and_a_plugin_gate(person, monkeypatch, method):
    gate = Gate()
    gate.SPAWNS_USER_PROGRAM_HOOKS = ("rpc",)
    app = app_with(gate)
    call = lambda: app.api(Handler(), method, "/api/machines/gate/rpc", {}, {})
    assert call()[0] == 200 and len(gate.handed) == 1
    with monkeypatch.context() as no_admin:
        deny_admin(person, no_admin)
        with pytest.raises(Refused) as denied:
            call()
        assert denied.value.status == 403
    deployment.front_seen()
    with pytest.raises(Refused) as hosted:
        call()
    assert hosted.value.status == 403 and len(gate.handed) == 1


@pytest.mark.parametrize("hook, path", [("status", ""), ("check", "/check")])
def test_direct_reads_authorize_before_calling_the_plugin(monkeypatch, person, hook, path):
    box = Guarded()
    box.ENGINE_HOOKS = (hook,)
    app = app_with(box)
    reached = []

    def read():
        asking.check_closed(box, hook)
        reached.append(hook)
        return {"present": True}

    monkeypatch.setattr(box, hook, read)
    assert api_answer(app, "GET", "/api/machines/box" + path)[0] == 200
    deny_admin(person, monkeypatch)
    assert api_answer(app, "GET", "/api/machines/box" + path)[0] == 403
    assert reached == [hook]


def test_cached_admin_status_is_omitted_from_all_lists_and_reads(person, monkeypatch):
    class Restricted(Box):
        name = "restricted"
        keys = (KeyVar("RESTRICTED_API_KEY"),)
        ROOT_HOOKS = ("status",)

    private = Restricted()
    app = PlatformApp(log=lambda message: None, machines={"box": Box(), "restricted": private}, assistants={})
    app.attach(private)
    assert api_answer(app, "GET", "/api/status")[1]["active"] == ["box", "restricted"]
    deny_admin(person, monkeypatch)
    for hook in ("status", "instances", "present", "not_for_here", "interface"):
        monkeypatch.setattr(private, hook, lambda: pytest.fail("called a restricted plugin"), raising=False)
    for path in ("machines", "overview", "tray", "status", "plugins", "needs", "traffic", "interface", "instances",
                 "app/apis", "login/pairs"):
        status, result = api_answer(app, "GET", "/api/" + path)
        assert status == 200 and "restricted" not in repr(result).lower(), path
    for path in ("needs", "app/apis"):
        assert api_answer(app, "GET", "/api/" + path, query={"plugin": "restricted"})[0] == 403


def test_present_and_instances_are_checked_on_their_own(person, monkeypatch):
    box = Guarded()
    box.ENGINE_HOOKS = ("instances", "present")
    app = app_with(box)
    def present():
        asking.check_closed(box, "present")
        return True

    def instances():
        asking.check_closed(box, "instances")
        return Box.instances(box)

    monkeypatch.setattr(box, "present", present)
    monkeypatch.setattr(box, "instances", instances)
    assert app.active() == ["box"] and app.instances()[0]["where"] == "the box"
    deny_admin(person, monkeypatch)
    monkeypatch.setattr(box, "not_for_here", lambda: pytest.fail("probed before checking permission"), raising=False)
    monkeypatch.setattr(box, "instances", lambda: pytest.fail("instances called"))
    monkeypatch.setattr(box, "present", lambda: pytest.fail("present called"))
    assert app.active() == app.active(fresh=True) == app.instances() == []


@pytest.mark.parametrize("route, hook", [
    ("plugins/box/settings", "settings_changed"), ("plugins/box/settings", "settings"),
    ("plugins/box/enabled", "status"), ("machines/box/enabled", "attach"),
    ("plugins/box/enabled", "enable"), ("plugins/box/hidden", "hidden"),
])
def test_settings_and_switch_guards_precede_writes(person, monkeypatch, route, hook):
    box = Guarded()
    box.keys = (KeyVar("DEMO_API_KEY"),)
    box.ROOT_HOOKS = (hook,)
    app = app_with(box)
    deny_admin(person, monkeypatch)
    monkeypatch.setattr(app, "_keep", lambda *a: pytest.fail("changed a switch"))
    monkeypatch.setattr(app, "_settings_login", lambda: pytest.fail("reached a credential"))
    body = {"on": True, "values": {"DEMO_API_KEY": "sample"}}
    assert api_answer(app, "POST", "/api/" + route, body)[0] == 403


@pytest.mark.parametrize("hosted", [False, True])
def test_admin_proof_on_every_program_route_even_without_plugin_flags(monkeypatch, person, hosted):
    distro = Distro()
    app = app_with(distro, terminal=Shell)
    monkeypatch.setattr(MachinePlugin, "SPAWNS_USER_PROGRAM_HOOKS", ())
    if hosted:
        deployment.front_seen()
    else:
        deny_admin(person, monkeypatch)
    # A privileged registry cannot hide the absence of a route check.
    monkeypatch.setattr(app, "_work", lambda *a: pytest.fail("bound work without route proof"))
    for method, path, body in (
        ("POST", "setup", {}), ("POST", "job", {"action": "install"}), ("POST", "job", {"action": "update"}),
        ("POST", "terminal", {}), ("GET", "terminal", None), ("POST", "terminal/input", {"data": "x"}),
        ("POST", "terminal/close", {}), ("POST", "ask", {"hook": "terminal"}),
        ("POST", "ask", {"hook": "update_packages"}),
    ):
        answer = api_answer(app, method, "/api/machines/distro/" + path, body)
        assert answer[0] == 403, (path, answer)
    assert not distro.setups and not distro.terminals and not distro.updates


def test_plugin_policy_still_applies_after_the_program_route_proof(monkeypatch):
    distro = Distro()
    app = app_with(distro, terminal=Shell)
    # A plugin policy that cannot be read closes the gate even for a desktop admin.
    distro.ROOT_HOOKS = 1
    for path, data in (("setup", {}), ("job", {"action": "update"}), ("terminal", {})):
        assert api_answer(app, "POST", "/api/machines/distro/" + path, data)[0] == 403
    assert not distro.setups and not distro.terminals and not distro.updates


@pytest.mark.parametrize("live", [True, False])
def test_flagged_worker_can_delegate_only_with_the_same_live_approval(monkeypatch, live):
    from types import SimpleNamespace

    class Client(Guarded):
        def work(self, log):
            return self.app.ask("service", "query", [])

    class Service(Box):
        name = "service"
        ENGINE_HOOKS = ("query",)
        HOOKS = (*Box.HOOKS, "query")
        PLUGIN_ONLY_HOOKS = ("query",)

        def query(self):
            assert asking.asker() == "box"
            return "served"

    client, service = Client(), Service()
    app = PlatformApp(log=lambda line: None, machines={"box": client, "service": service}, assistants={})
    app.attach_plugins([client, service])
    login, browser = app.login_object(), object()
    session = login.session(browser)
    monkeypatch.setattr(login, "session", lambda handler: session if handler is browser else None)
    monkeypatch.setattr(login, "live_session", lambda s: live and s is session, raising=False)
    with as_user(SimpleNamespace(app=login, session=session)):
        status, _ = app.api(browser, "POST", "/api/machines/box/job", {}, {"action": "hook", "hook": "work"})
        assert status == 202
    job = app._work(browser).job("box")
    job.thread.join(5)
    assert not job.running
    if live:
        assert job.answer == "served"
    else:
        assert job.answer is None and job.error


def test_inherited_plugin_reads_check_api_facts_and_own_proof(monkeypatch, person):
    box = Box()
    app = app_with(box)
    app.attach(box)
    box.ROOT_HOOKS = ("api_facts",)
    deny_admin(person, monkeypatch)
    monkeypatch.setattr(app, "proven", lambda handler: None)
    monkeypatch.setattr(app, "ask_plugin", lambda *a: pytest.fail("reached the inherited plugin read"))
    assert api_answer(app, "GET", "/api/plugins/box/apis")[0] == 403
    assert api_answer(app, "GET", "/api/app/apis", query={"plugin": "box"})[0] == 403


@pytest.mark.parametrize("method, route, body", [
    ("GET", "terminal", None), ("POST", "terminal", {}), ("POST", "terminal/input", {"data": "any"}),
    ("POST", "terminal/close", {}), ("POST", "setup", {}), ("POST", "job", {"action": "install"}),
    ("POST", "job", {"action": "update"}),
])
def test_program_routes_ask_for_independent_proof(monkeypatch, method, route, body):
    app = app_with(Distro(), terminal=Shell)
    seen = []

    def present(handler, plugin=None, hook="", *, flags=()):
        if plugin is None and flags:
            seen.append(flags)
            return False
        return True

    monkeypatch.setattr(app, "present", present)
    assert api_answer(app, method, "/api/machines/distro/" + route, body)[0] == 403
    assert seen == [(asking.SPAWNS_USER_PROGRAM,)]


def test_assistant_validity_is_guarded_even_when_already_cached(person, monkeypatch):
    from test_app import Bot

    bot = Bot()
    bot.key = True
    bot.FETCHES_URL_HOOKS = ("served",)
    app = PlatformApp(log=lambda line: None, machines={}, assistants={"bot": bot}, settings=lambda: object())
    assert app.assistants()[0]["valid"]
    deny_admin(person, monkeypatch)
    monkeypatch.setattr(bot, "served", lambda settings: pytest.fail("read a private account"))
    assert app.assistants() == [] and not app.items()
    assert api_answer(app, "GET", "/api/overview")[1]["plugins"] == []
