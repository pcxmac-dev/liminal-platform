"""0.42.2 (the review of 0.42.x): a plugin tells its own page's draw from any program's read. The page draws a plugin
from GET /api/machines/{name}, which read its status naming no asker, for the page and for any program alike: only a
hook asked by name (POST .../ask) was handed over as the page, and that for every POST, signed in or not. So a status
that holds what is a person's (a cloud account's hosts, the VMs here) could not keep it for its page.

Now a read over HTTP is asked as the page (asking.asker() is "page") when the platform's login shows a person there;
and as no one otherwise: a program's request, a browser not signed in, a proof that fails, a platform that holds no
login (it could not be made, or you turned it off). It is answered either way, and nothing is refused for it. So for
everything the page draws a plugin from: its status (GET /api/machines/{name}, GET
/api/machines, GET /api/status), its check, the instances, the AI assistants, the Databases section; and for a read
asked by name (a tab's hook, its status). The overview asks no plugin, and the login nothing (a job's lines are the
page's alone: test_job_reads.py). A plugin is attached and let go as no one, whoever's read settled it.

Stand-in plugins; the app asked directly, as its server asks it: nothing is served, no port is opened, no process is
started (conftest's no_outside fails a test that does)."""
from __future__ import annotations

import pytest

from liminal_libs.apps import EnvironmentLogin, asking
from liminal_libs.apps.tabs import Tab
from liminal_libs.machines import MachinePlugin
from liminal_libs.sources import registry
from liminal_libs.sources.plugin import PlatformPlugin
from liminal_libs.storage import databases as contract

from conftest import api_answer as _api
from test_databases_section import Flat

from liminal_platform.app import PlatformApp
from liminal_platform.routes import AS_THE_PAGE, MACHINE, ROUTES

pytestmark = pytest.mark.usefixtures("no_outside")

PAGE = asking.PAGE
REQUEST = object()  # the request as the server hands it over: what the login is shown


class Drawn(MachinePlugin):
    """A stand-in that notes who was asking each time a read reached it: its status, its check, its instances, the
    read its tab draws (`rows`) and a read it declares (`look`); and when it was attached and let go."""

    name, title, about, api, order = "drawn", "A drawn plugin", "a stand-in that notes who draws it", "2.2", 970
    HOOKS = (*MachinePlugin.HOOKS, "check", "rows", "look")
    READ_HOOKS = ("check", "look")
    TABS = (Tab("rows", "Rows", "rows", 2.0),)

    def __init__(self):
        self.asked: list[tuple] = []
        self.valid = True

    def _note(self, what):
        self.asked.append((what, asking.asker()))

    def present(self):
        return True

    def status(self):
        self._note("status")
        return {"present": True, "valid": self.valid, "summary": "", "why": "" if self.valid else "the test says so"}

    def check(self):
        """Its check of this machine."""
        self._note("check")
        return {"installed": True}

    def instances(self):
        self._note("instances")
        return ()

    def rows(self):
        """What its tab draws."""
        self._note("rows")
        return {"rows": []}

    def look(self):
        """A read it declares."""
        self._note("look")
        return {"seen": True}

    def attach(self, app, login):
        self._note("attach")
        return super().attach(app, login)

    def detach(self):
        self._note("detach")
        return super().detach()


class Asked(PlatformPlugin):
    """An AI assistant's stand-in, its key set and its plan with API access: it notes who was asking each time they
    were read."""

    KIND = "assistant"
    name, title, about, api, vendor = "bot", "A bot", "a stand-in assistant", "2.1", "Bots"
    default_model = "bot-1"
    key_names = ("BOT_API_KEY",)

    def __init__(self):
        self.asked: list = []

    def keys_set(self, settings):
        return True

    def served(self, settings):
        self.asked.append(asking.asker())
        return True

    def free_note(self, settings):
        return ""


def _app(*plugins, attach=True, **more):
    app = PlatformApp(log=lambda m: None, machines={p.name: p for p in plugins}, **{"assistants": {}, **more})
    for p in plugins if attach else ():
        app.attach(p)
        p.asked.clear()
    return app


def _get(app, path: str):
    """A GET as the server hands it to the app, the request with it."""
    status, data, *_ = app.api(REQUEST, "GET", path, {}, None)
    return status, data


def _shows(app, said, seen=None):
    """The platform's login answering `said` to whether a person is there, each request it is shown noted in `seen`."""
    app.present = lambda handler: (seen.append(handler) if seen is not None else None) or said


def test_its_status_is_asked_as_the_page_only_when_the_login_shows_a_person_there(person, monkeypatch):
    drawn, seen = Drawn(), []
    app = _app(drawn)
    try:
        _shows(app, True, seen)
        status, got = _get(app, "/api/machines/drawn")
        assert status == 200 and got["state"] == "active" and drawn.asked == [("status", PAGE)]
        _shows(app, False, seen)  # a program's GET, a browser not signed in: answered all the same, naming no one
        status, got = _get(app, "/api/machines/drawn")
        assert status == 200 and got["state"] == "active" and got["status"]["present"] is True
        assert drawn.asked == [("status", PAGE), ("status", None)] and seen == [REQUEST, REQUEST]  # shown once each

        def fails(handler):
            raise RuntimeError("the proof could not be read")

        app.present = fails  # a proof that fails proves nothing: no one
        assert _get(app, "/api/machines/drawn")[0] == 200 and drawn.asked[-1] == ("status", None)
        app.present = lambda handler: None  # a library's None (it held no login): no one, where it was the page
        assert _get(app, "/api/machines/drawn")[0] == 200 and drawn.asked[-1] == ("status", None)
        del app.present  # this suite's platform as it is: its stand-in login is asked, and shows a person
        assert _get(app, "/api/machines/drawn")[0] == 200
        assert drawn.asked[-1] == ("status", PAGE) and len(drawn.asked) == 5
        monkeypatch.setattr(person, "shown", False)  # signed out there: no one
        assert _get(app, "/api/machines/drawn")[0] == 200 and drawn.asked[-1] == ("status", None)
        monkeypatch.setattr(person, "shown", True)
        monkeypatch.setenv("LIMINAL_PLATFORM_LOGIN_URL", "none")  # its login turned off: answered, naming no one
        assert _get(app, "/api/machines/drawn")[0] == 200 and drawn.asked[-1] == ("status", None)
        assert len(drawn.asked) == 7
    finally:
        app.stop()


@pytest.mark.parametrize("path, reads", [
    ("/api/machines", ["status"]), ("/api/status", ["status", "instances"]), ("/api/instances", ["instances"]),
    ("/api/machines/drawn/check", ["check"])])
def test_every_read_the_page_draws_a_machine_plugin_from_is_asked_the_same_way(path, reads):
    drawn = Drawn()
    app = _app(drawn)
    try:
        for said, who in ((True, PAGE), (False, None), (None, None)):  # a person shown; no one; no login at all
            drawn.asked.clear()
            _shows(app, said)
            assert _get(app, path)[0] == 200
            assert drawn.asked == [(read, who) for read in reads], (path, said)
    finally:
        app.stop()


def test_the_ai_assistants_are_asked_the_same_way():
    bot = Asked()
    app = _app(assistants={"bot": bot}, settings=lambda: object())
    try:
        for said, who in ((True, PAGE), (False, None), (None, None)):
            _shows(app, said)
            status, got = _get(app, "/api/assistants")
            assert status == 200 and got["assistants"][0]["state"] == "active"
            assert bot.asked.pop() == who and bot.asked == []
    finally:
        app.stop()


def test_the_databases_section_is_asked_the_same_way(tmp_path, monkeypatch):
    noted: list = []

    class Noting(Flat):
        def status(self, data_dir=None):
            noted.append(asking.asker())
            return super().status(data_dir)

    flat = Noting()
    monkeypatch.setattr(registry, "databases", lambda: {"sqlite": flat})
    monkeypatch.setattr(registry, "machines", lambda: {})
    monkeypatch.setattr(registry, "assistants", lambda: {})
    monkeypatch.setattr(registry, "errors", lambda: [])
    monkeypatch.setattr(contract, "listening", lambda host, port, timeout=0.3: False)
    (tmp_path / "data").mkdir()
    (tmp_path / "data" / "liminal.db").write_text("flat\n", encoding="utf-8", newline="\n")
    monkeypatch.setenv("LIMINAL_DB", str(tmp_path / "data" / "liminal.db"))
    app = PlatformApp(log=lambda m: None, login=EnvironmentLogin(env={}), machines={}, assistants={})
    try:
        for said, who in ((True, PAGE), (False, None), (None, None)):
            _shows(app, said)
            status, got = _get(app, "/api/databases/plugins")
            assert status == 200 and [p["name"] for p in got["plugins"]] == ["sqlite"]
            assert noted.pop() == who and noted == []
    finally:
        app.stop()


def test_a_read_asked_by_name_is_answered_whoever_asks_and_names_the_page_only_for_a_person_shown():
    """A tab's hook, a read it declares, its status asked by name (POST .../ask): until now each was handed over as
    the page for every POST, so a status kept for the page by its GET was any program's by its POST."""
    drawn, seen = Drawn(), []
    app = _app(drawn)
    asks = [("rows", {"rows": []}), ("look", {"seen": True}), ("status", None)]
    try:
        for said, who in ((True, PAGE), (False, None), (None, None)):
            drawn.asked.clear()
            del seen[:]
            _shows(app, said, seen)
            for hook, answer in asks:
                status, got, *_ = app.api(REQUEST, "POST", "/api/machines/drawn/ask", {}, {"hook": hook, "args": []})
                assert status == 200 and (answer is None or got == {"answer": answer}), (hook, said)
            assert drawn.asked == [(hook, who) for hook, _ in asks], said
            assert seen == [REQUEST] * 3  # the login shown each ask once, to say who asks: none refused for its word
    finally:
        app.stop()


def test_the_asker_before_is_put_back_after_a_draw():
    drawn = Drawn()
    app = _app(drawn)
    try:
        for said in (True, False):
            _shows(app, said)
            with asking.asking("someone"):
                assert _get(app, "/api/machines/drawn")[0] == 200 and _get(app, "/api/status")[0] == 200
                assert asking.asker() == "someone"
            assert asking.asker() is None
    finally:
        app.stop()


def test_the_overview_asks_no_plugin_and_the_login_nothing():
    """The page's first draw comes before anything is asked: it reaches no plugin, so there is no asker to name and
    the login is not shown the request. (A job's lines are the platform's own record and reach no plugin either, but
    they are the page's alone since 0.42.2: test_job_reads.py.)"""
    drawn, seen = Drawn(), []
    app = _app(drawn)
    _shows(app, False, seen)
    try:
        status, got = _get(app, "/api/overview")
        assert status == 200 and [p["name"] for p in got["plugins"]] == ["drawn"]
        assert _get(app, "/api/docker")[0] == 200
        assert drawn.asked == [] and seen == []
    finally:
        app.stop()


def test_a_plugin_is_attached_and_let_go_as_no_one_whoever_drew_the_status_that_settled_it():
    """A status read attaches a plugin found valid and lets go of one found not (_settle). That is the platform's own
    act: under its page's draw too, its attach and its detach are asked as no one."""
    drawn = Drawn()
    app = _app(drawn, attach=False)
    app.attach_plugins([])  # the platform attaches its plugins from now on (nothing given: none attached here)
    _shows(app, True)
    try:
        assert drawn.app is None
        assert _get(app, "/api/machines/drawn")[1]["state"] == "active" and drawn.app is app
        assert drawn.asked == [("status", PAGE), ("attach", None)]
        drawn.valid = False
        assert _get(app, "/api/machines/drawn")[1]["state"] == "invalid" and drawn.app is None
        assert drawn.asked[2:] == [("status", PAGE), ("detach", None)]
    finally:
        app.stop()


@pytest.mark.parametrize("path", ["/api/plugins/drawn/enabled", "/api/machines/drawn/enabled"])
def test_a_switchs_answer_is_the_status_its_page_draws_and_its_detach_no_ones(path):
    """0.42.3 (Monday list item 7): a plugin's switch answers with its status, which the page draws at once
    (platform.js marks it), so it is read as the page: both routes are refused unless the login shows you there
    (test_page_routes.py). A plugin that keeps what is its page's out of a status naming no one (Hyper-V, eBPF,
    Namecheap) would have been drawn without it until its next read. The detach a switch turned off makes, and the
    attach that turning it on again brings, are the platform's own act: as no one."""
    drawn = Drawn()
    app = _app(drawn, attach=False)
    app.attach_plugins([])  # the platform attaches its plugins from now on (nothing given: none attached here)
    _shows(app, True)
    try:
        assert _get(app, "/api/machines/drawn")[1]["state"] == "active" and drawn.app is app
        drawn.asked.clear()
        status, got, *_ = app.api(REQUEST, "POST", path, {}, {"on": False})
        assert status == 200 and got["state"] == "disabled" and drawn.app is None
        assert drawn.asked == [("detach", None)]  # disabled, it is asked nothing
        status, got, *_ = app.api(REQUEST, "POST", path, {}, {"on": True})
        assert status == 200 and got["state"] == "active" and drawn.app is app
        assert drawn.asked == [("detach", None), ("status", PAGE), ("attach", None)]
        assert asking.asker() is None  # the asker before, put back
    finally:
        app.stop()


def test_the_routes_table_says_it_of_each_read_that_reaches_a_plugin_and_of_no_other():
    assert AS_THE_PAGE == "; asked as the page when the login shows you there, as no one otherwise"
    said = {(method, path) for method, path, words, *_ in ROUTES if AS_THE_PAGE in words}
    assert said == {("GET", "/api/status"), ("GET", "/api/assistants"), ("GET", "/api/machines"),
                    ("GET", "/api/instances"), ("GET", "/api/databases/plugins"), ("GET", MACHINE),
                    ("GET", MACHINE + "/check")}
    ask = next(words for method, path, words, *_ in ROUTES if (method, path) == ("POST", MACHINE + "/ask"))
    assert "a read asked as the page when the login shows you there, as no one otherwise" in ask
    switch = next(words for method, path, words, *_ in ROUTES
                  if (method, path) == ("POST", "/api/plugins/{name}/enabled"))
    assert "the answer is its status, read as the page" in switch  # 0.42.3: refused unless the login shows you there
