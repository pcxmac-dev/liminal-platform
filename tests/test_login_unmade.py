"""0.42.2 (the review of 0.42.x, rated P2; then the user's answer, 2026-11-27: "Refuse page-only asks"): a platform
that holds no login shows no one to be at its page. liminal-libs' App.present answered None when the login could not
be made (liminal-login not importable, its store not opened) and when you had turned it off
(LIMINAL_PLATFORM_LOGIN_URL none), and the platform read None as "no login": every hook a person alone asks, each of
the page's own routes and a login terminal were then open to any program on the machine, for as long as the platform
ran.

With no login there is no person to show. Such a platform refuses (401) whatever a person alone asks, in words that
say why and what puts it right, whichever library it runs on: liminal-libs 1.111.0 answers False there itself and has
the words (App.login_problem: the error that kept the login from being made, or the variable that turned it off and how
it is turned on); with an older one the platform closes and says it in its own. A read is still answered, naming no
one, and its page is served as before. The Databases section's node, which any program of this user reaches, makes a
change only where the platform's own route would (liminal-libs 1.111.0's DatabasesHillock).

This suite's own platforms hold a stand-in login that shows a person (conftest's person), so the tests here say which
login theirs has: one that cannot be made, one turned off by its variable, one kept in a class. Stand-in plugins; the
app asked directly, as its server asks it: nothing is served, no port is opened, no process is started (conftest's
no_outside fails a test that does)."""
from __future__ import annotations

import pytest

from liminal_libs.apps import App, EnvironmentLogin, Refused, asking
from liminal_libs.machines import MachinePlugin
from liminal_libs.sources import registry
from liminal_libs.storage import databases as contract

from test_databases_section import Flat, StandInNode
from test_page_routes import GATED, Distro, Shell

from liminal_platform import cli
from liminal_platform.app import LOGIN_OFF, LOGIN_UNHELD, NOT_SHOWN, PlatformApp

pytestmark = pytest.mark.usefixtures("no_outside")

SAYS = callable(getattr(App, "login_problem", None))  # liminal-libs 1.111.0: why an app holds no login, in words
says = pytest.mark.skipif(not SAYS, reason="this liminal-libs does not say why an app holds no login (1.111.0 does)")
WHY = "ImportError: No module named 'liminal_login'"
UNMADE = (f"the platform's login could not be made here ({WHY}), so no one can be shown to be there, and nothing that "
          "is a person's at its page alone is answered. Put that right (liminal-login installed beside platform, its "
          "folder readable) and start platform again.")
LOGGED = (f"platform: the login it inherits could not be made ({WHY}): no sign-in, and nothing that is a person's at "
          "its page alone is answered until it is started with it")
VARIABLE = "LIMINAL_PLATFORM_LOGIN_URL"
OFF = (f"the platform's login is turned off here ({VARIABLE} says 'none'), so no one can be shown to be there, and "
       "nothing that is a person's at its page alone is answered. To turn it on, start platform again without "
       f"{VARIABLE}, then sign in on its page.")  # the library's words (App.login_problem), of the platform
REQUEST = object()  # the request as the server hands it over
NEW = {"plugin": "sqlite", "action": "new", "name": "archive", "where": "instances/archive.db", "confirm": True}


class Unmade(PlatformApp):
    """A platform whose login cannot be made here: liminal-login is not installed beside it. `tried`: how often it
    tried."""

    tried = 0

    def make_login(self):
        self.tried += 1
        raise ImportError("No module named 'liminal_login'")


class Kept(MachinePlugin):
    """A stand-in with a change it declares for no one (`apply`: a person's alone, closed by default) and a read it
    declares (`look`); each, and its status, notes who was asking."""

    name, title, about, api, order = "kept", "A kept plugin", "a stand-in with a change and a read", "2.2", 971
    HOOKS = (*MachinePlugin.HOOKS, "apply", "look")
    READ_HOOKS = ("look",)
    JOB_HOOKS = ("apply",)

    def __init__(self):
        self.asked: list[tuple] = []

    def present(self):
        return True

    def status(self):
        self.asked.append(("status", asking.asker()))
        return {"present": True, "valid": True, "summary": "", "why": ""}

    def apply(self, what, log=None):
        """A change it declares for no one."""
        self.asked.append(("apply", asking.asker()))
        return {"said": f"{what} applied", "ok": True}

    def look(self):
        """A read it declares."""
        self.asked.append(("look", asking.asker()))
        return {"seen": True}


@pytest.fixture
def turned_off(monkeypatch):
    """The platform started with its login turned off, as you would: LIMINAL_PLATFORM_LOGIN_URL none. (Until 0.42.2
    this suite's own platforms were all started so, and answered everything.)"""
    monkeypatch.setenv(VARIABLE, "none")


def _platform(cls=Unmade):
    """A platform over the stand-ins: the two plugins, what its login keeps, the shells made and the log's lines."""
    distro, plugin, kept, shells, lines = Distro(), Kept(), {}, [], []
    app = cls(log=lines.append, login=EnvironmentLogin(env=kept), machines={"distro": distro, "kept": plugin},
              assistants={}, terminal=lambda argv, title: shells.append(Shell(argv, title)) or shells[-1])
    app.attach(plugin)
    lines.clear()
    return app, distro, plugin, kept, shells, lines


def _answer(app, method: str, path: str, body=None):
    """The app asked as its server asks it: its status and answer; a Refused raised is its status with its reason."""
    try:
        status, data, *_ = app.api(REQUEST, method, path, {}, None if method == "GET" else (body or {}))
    except Refused as e:
        return e.status, {"error": e.reason}
    return status, data


def _closed(app, distro, plugin, kept, shells, tail: str) -> list:
    """Everything a person alone asks, asked of `app`: each refused (401) in words that end with `tail`, and nothing
    done. Returns what the platform's own code was asked meanwhile (nothing)."""
    kept["DISTRO_DDNS_HOSTS"] = "home.example.com"
    asked: list = []
    app.cancel_job = lambda *args: asked.append(("cancel_job", args))
    app.instances_asked = lambda body: asked.append(("instances_asked", body))
    words = f"A kept plugin's apply is asked only from its page, and {tail}"
    assert _answer(app, "POST", "/api/machines/kept/ask", {"hook": "apply", "args": ["x"]}) == (
        401, {"error": words, "words": words})
    job = {"action": "hook", "hook": "apply", "args": ["x"]}
    assert _answer(app, "POST", "/api/machines/kept/job", job) == (401, {"error": words, "words": words})
    for method, path, body, what in GATED:
        assert _answer(app, method, path, body) == (
            401, {"error": f"{what} only from the platform's page, and {tail}"}), (method, path, body)
    assert plugin.asked == [] and "kept" not in app._setups and "distro" not in app._setups  # no hook, no job
    assert kept == {"DISTRO_DDNS_HOSTS": "home.example.com"} and distro.changed == 0  # no setting kept
    assert app.enabled("distro") and "distro" not in app.hidden() and app.internet_rule() == "system"
    assert distro.setups == [] and distro.updates == 0 and distro.terminals == 0 and shells == []  # no shell
    return asked


def _reads_answer_naming_no_one(app, plugin) -> None:
    """A read is answered all the same, naming no one: its status as GET draws it, and a read asked by name."""
    status, drawn = _answer(app, "GET", "/api/machines/kept")
    assert status == 200 and drawn["state"] == "active"
    assert _answer(app, "POST", "/api/machines/kept/ask", {"hook": "look", "args": []}) == (
        200, {"answer": {"seen": True}})
    assert plugin.asked == [("status", None), ("look", None)]


@says
def test_a_platform_whose_login_could_not_be_made_answers_nothing_that_is_a_persons_and_says_why():
    app, distro, plugin, kept, shells, lines = _platform()
    try:
        assert app.inherits_login() and app.login_object() is None and lines == [LOGGED]
        lines.clear()
        assert _closed(app, distro, plugin, kept, shells, UNMADE) == []
        assert lines == [] and app.tried == 1  # nothing logged for a refusal; the login tried once, not at each ask
        _reads_answer_naming_no_one(app, plugin)
        # its page is served as it was (the library's: no sign-in to show for a login that could not be made)
        assert app.signed_in(REQUEST) is None and app.page(REQUEST) == app.INDEX
    finally:
        app.stop()


def test_on_a_library_that_answers_none_for_it_the_platform_closes_all_the_same(monkeypatch):
    """liminal-libs 1.107.0 to 1.110.0: App.present answers None for a login that could not be made, and has no words
    for it. The platform reads that None as no one shown, and says so in its own."""
    theirs = App.present
    monkeypatch.setattr(App, "present", lambda self, handler: None if self.login_object() is None
                        else theirs(self, handler))
    monkeypatch.delattr(App, "login_problem", raising=False)
    app, distro, plugin, kept, shells, lines = _platform()
    try:
        assert app.present(REQUEST) is None and app._present(REQUEST) is False
        assert "no one can be shown to be there" in LOGIN_UNHELD and "to none" not in LOGIN_UNHELD  # that opens nothing now
        assert _closed(app, distro, plugin, kept, shells, LOGIN_UNHELD) == []
        assert _answer(app, "POST", "/api/machines/kept/ask", {"hook": "look", "args": []})[0] == 200
        assert plugin.asked == [("look", None)]
    finally:
        app.stop()


@says
def test_a_platform_whose_login_is_turned_off_answers_nothing_that_is_a_persons_and_says_how_it_is_turned_on(turned_off):
    """The user, 2026-11-27, of a platform started with its login turned off (LIMINAL_PLATFORM_LOGIN_URL none): "Refuse
    page-only asks". With no login there is no person to show: what only a person may ask is refused, in words that
    say the login is turned off and how it is turned on; a plain read still answers, and carries no asker. Until then
    such a platform answered every one of these for any program on the machine."""
    app, distro, plugin, kept, shells, lines = _platform()
    try:
        assert not app.inherits_login() and app.login_object() is None and app._present(REQUEST) is False
        assert _closed(app, distro, plugin, kept, shells, OFF) == []
        assert lines == [] and app.tried == 0  # nothing logged for a refusal, and no login was ever tried
        _reads_answer_naming_no_one(app, plugin)
        assert _answer(app, "GET", "/api/overview")[0] == 200 and _answer(app, "GET", "/api/status")[0] == 200
        # its page is the platform's own, with no sign-in: as before
        assert app.signed_in(REQUEST) is None and app.page(REQUEST) == app.INDEX and app.trays() == []
    finally:
        app.stop()


@pytest.mark.parametrize("word", ["none", "OFF"])
def test_on_a_library_that_answers_none_for_a_login_turned_off_the_platform_says_it_in_its_own(monkeypatch, word):
    """liminal-libs 1.107.0 to 1.110.0 answer None for a login turned off, and have no words for it: the platform
    reads that None as no one shown too, and says which variable turned it off and how it is turned on."""
    monkeypatch.setenv(VARIABLE, word)
    monkeypatch.setattr(App, "present", lambda self, handler: None)
    monkeypatch.delattr(App, "login_problem", raising=False)
    app, distro, plugin, kept, shells, lines = _platform()
    said = LOGIN_OFF.format(variable=VARIABLE, word=word)
    try:
        assert app._present(REQUEST) is False and app._login_off() == (VARIABLE, word) and not app._login_unheld()
        assert said == (f"the platform's login is turned off here ({VARIABLE} says {word!r}), so no one can be shown to "
                        "be there, and nothing that is a person's at its page alone is answered. To turn it on, start "
                        f"the platform again without {VARIABLE}, then sign in on its page.")
        assert _closed(app, distro, plugin, kept, shells, said) == []
        assert _answer(app, "POST", "/api/machines/kept/ask", {"hook": "look", "args": []})[0] == 200
        assert plugin.asked == [("look", None)] and app.tried == 0
    finally:
        app.stop()


def test_the_suites_own_platform_holds_a_stand_in_login_that_shows_a_person(person, monkeypatch):
    """What this suite's tests ask through (conftest's person): a platform that holds a login, which shows a person
    for every request until a test says otherwise. Not the real login, and not a login turned off."""
    distro, plugin, kept, shells, lines = Distro(), Kept(), {}, [], []
    app = PlatformApp(log=lines.append, login=EnvironmentLogin(env=kept), machines={"distro": distro, "kept": plugin},
                      assistants={})
    app.attach(plugin)
    try:
        assert app.inherits_login() and isinstance(app.login_object(), person) and app.login_object().superclass is app
        assert app._present(REQUEST) is True and app._present(None) is True and app._not_shown() == NOT_SHOWN
        assert _answer(app, "POST", "/api/machines/kept/ask", {"hook": "apply", "args": ["x"]}) == (
            200, {"answer": {"said": "x applied", "ok": True}})
        hosts = {"values": {"DISTRO_DDNS_HOSTS": "new.example.com"}}
        assert _answer(app, "POST", "/api/plugins/distro/settings", hosts)[0] == 200
        assert kept == {"DISTRO_DDNS_HOSTS": "new.example.com"} and plugin.asked == [("apply", asking.PAGE)]
        monkeypatch.setattr(person, "shown", False)  # signed out there: told to sign in, as with the real login
        words = f"A kept plugin's apply is asked only from its page, and {NOT_SHOWN}"
        assert _answer(app, "POST", "/api/machines/kept/ask", {"hook": "apply", "args": ["y"]}) == (
            401, {"error": words, "words": words})
        assert plugin.asked == [("apply", asking.PAGE)]
    finally:
        app.stop()


def test_a_login_that_is_held_and_shows_no_one_is_said_as_before():
    """A platform that holds its login (a stand-in: a session by its cookie): a browser not signed in is told to sign
    in, as before; one signed in asks."""
    class Signing:
        def __init__(self, log=print, superclass=None):
            self.superclass = superclass

        def session(self, handler):
            return "a session" if handler is not REQUEST else None

    class Held(PlatformApp):
        LOGIN_CLASS = Signing

    app, distro, plugin, kept, shells, lines = _platform(Held)
    try:
        assert app.inherits_login() and isinstance(app.login_object(), Signing) and not app._login_unheld()
        words = f"A kept plugin's apply is asked only from its page, and {NOT_SHOWN}"
        assert NOT_SHOWN == ("the platform's login does not show that you are there: sign in on the platform's page, "
                             "then ask again.")
        assert _answer(app, "POST", "/api/machines/kept/ask", {"hook": "apply", "args": ["x"]}) == (
            401, {"error": words, "words": words})
        status, said, *_ = app.api(object(), "POST", "/api/machines/kept/ask", {}, {"hook": "apply", "args": ["x"]})
        assert status == 200 and plugin.asked == [("apply", asking.PAGE)]  # signed in: the page asks
    finally:
        app.stop()


# -- the Databases section's node -----------------------------------------------------------------------------------------
@pytest.fixture
def section(tmp_path, monkeypatch):
    """A file engine's stand-in as the registry finds it, a data folder of the test's own (LIMINAL_DB), and nothing
    that listens on this machine. Yields the data folder."""
    flat = Flat()
    monkeypatch.setattr(registry, "databases", lambda: {"sqlite": flat})
    monkeypatch.setattr(registry, "machines", lambda: {})
    monkeypatch.setattr(registry, "assistants", lambda: {})
    monkeypatch.setattr(registry, "errors", lambda: [])
    monkeypatch.setattr(contract, "listening", lambda host, port, timeout=0.3: False)
    monkeypatch.setattr(StandInNode, "made", [])
    data = tmp_path / "data"
    data.mkdir()
    (data / "liminal.db").write_text("flat\n", encoding="utf-8", newline="\n")
    monkeypatch.setenv("LIMINAL_DB", str(data / "liminal.db"))
    yield data
    if flat.app is not None:
        flat.app.detach(flat.name)


def _node(cls, tmp_path, env, lines):
    app = cls(log=lines.append, login=EnvironmentLogin(env=env), machines={}, assistants={}, node_factory=StandInNode)
    app.PLATFORM_SCOPE = tmp_path
    cli.serve_databases(app)
    assert app.databases_node is StandInNode.made[-1] and app.databases_node.started
    return app, app.databases_node.hillock


@says
def test_its_databases_node_makes_no_change_for_a_platform_whose_login_could_not_be_made(section, tmp_path):
    """The review's P2 (platform 2): the node's `change` made what the page's own route refuses, for any program of
    this user. liminal-libs 1.111.0's node asks the platform's login with no browser at all."""
    env, lines = {}, []
    app, hillock = _node(Unmade, tmp_path, env, lines)
    peer = {"name": "app-integrator-platform"}
    try:
        with pytest.raises(Refused) as refused:
            hillock.request(peer, "change", [NEW], {})
        assert refused.value.status == 401 and "an ask through its node shows no one" in refused.value.reason
        assert "But the platform's login could not be made here" in refused.value.reason
        assert env == {} and not (section / "instances").exists()  # nothing kept, nothing made
        assert lines[-1] == ("platform: app-integrator-platform's change through its node refused (sqlite new): its "
                             "login shows no one at the platform's page")
        assert hillock.request(peer, "overview", [], {})["writer"] is True  # its reads stay any peer's
        assert hillock.request(peer, "test", [{"plugin": "sqlite", "name": "data"}], {})["ok"]
    finally:
        app.stop()


@says
def test_its_databases_node_makes_no_change_for_a_platform_whose_login_is_turned_off(turned_off, section, tmp_path):
    """A platform started with its login turned off shows no one, through its node as at its page: until 0.42.2 its
    node made the change for any peer. The refusal that crosses to the asker says how the login is turned on."""
    env, lines = {}, []
    app, hillock = _node(Unmade, tmp_path, env, lines)
    peer = {"name": "app-integrator-platform"}
    try:
        with pytest.raises(Refused) as refused:
            hillock.request(peer, "change", [NEW], {})
        assert refused.value.status == 401 and "an ask through its node shows no one" in refused.value.reason
        assert refused.value.reason.endswith("But " + OFF)
        assert env == {} and not (section / "instances").exists() and app.tried == 0
        assert hillock.request(peer, "overview", [], {})["writer"] is True  # its reads stay any peer's
    finally:
        app.stop()


@says
def test_its_databases_node_shows_no_one_where_a_login_is_held_and_its_page_changes_it(person, monkeypatch, section,
                                                                                       tmp_path):
    """A platform that holds its login (the stand-in, a person being whoever carries its cookie, as a session's is):
    an ask through the node carries no request at all, so it shows no one and is refused; the same form from the
    platform's own page, by a person signed in there, is made."""
    from types import SimpleNamespace

    monkeypatch.setattr(person, "shown", "cookie")
    env, lines = {}, []
    app, hillock = _node(PlatformApp, tmp_path, env, lines)
    peer = {"name": "app-integrator-platform"}
    try:
        assert isinstance(app.login_object(), person)
        with pytest.raises(Refused) as refused:
            hillock.request(peer, "change", [NEW], {})
        assert refused.value.status == 401 and refused.value.reason.endswith("Change it on the platform's Databases "
                                                                             "section.")
        assert env == {} and not (section / "instances").exists()
        signed_in = SimpleNamespace(headers={"Cookie": person.COOKIE})
        status, said, *_ = app.api(signed_in, "POST", "/api/databases/instances", {}, dict(NEW))
        assert status == 200 and said["ok"]
        assert (section / "instances" / "archive.db").exists() and "archive" in env["SQLITE_INSTANCES"]
    finally:
        app.stop()
