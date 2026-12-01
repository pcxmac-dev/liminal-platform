"""0.42.2 (the user, 2026-11-27: "GitHub, GitLab, Jenkins, GoCD, Buildbot read when you open their page, signed in (the
page asks once)"). A plugin's status may say `"onOpen": {"hook": name}`, one of its hooks its page asks once each time a
person signed in opens that plugin's page or loads the page again. The platform takes the key out of the status and
gives the page the hook's name beside it (the plugin's `onOpen`) only for a status asked as the page (the login shows a
person there) and only for a hook the page may ask it by name; "" otherwise. The page script asks it once per opening.

Stand-in plugins; the app asked directly, as its server asks it: nothing is served, no port is opened, no process is
started (conftest's no_outside fails a test that does)."""
from __future__ import annotations

import pytest

from liminal_libs.apps import asking
from liminal_libs.machines import MachinePlugin

from conftest import api_answer as _api
from conftest import page_script as _script
from conftest import script_part as _part

from liminal_platform.app import PlatformApp, on_open

pytestmark = pytest.mark.usefixtures("no_outside")

PAGE = asking.PAGE
REQUEST = object()  # the request as the server hands it over: what the login is shown


class Opened(MachinePlugin):
    """A stand-in whose status names the hook its page asks as it opens (`said`: what its status says of it)."""

    name, title, about, api, order = "opened", "An opened plugin", "a stand-in read as its page opens", "2.2", 971
    HOOKS = (*MachinePlugin.HOOKS, "refresh", "look", "hand_over")
    PAGE_ONLY_HOOKS = ("refresh",)
    READ_HOOKS = ("look",)
    PLUGIN_ONLY_HOOKS = ("hand_over",)

    def __init__(self, said=None):
        self.said = {"hook": "refresh"} if said is None else said
        self.asked: list[tuple] = []

    def present(self):
        return True

    def status(self):
        self.asked.append(("status", asking.asker()))
        return {"present": True, "valid": True, "summary": "read", "why": "", "onOpen": self.said}

    def refresh(self):
        """Its service read again."""
        self.asked.append(("refresh", asking.asker()))
        return {"ok": True, "said": "read again"}

    def look(self):
        """A read."""
        return {"seen": True}

    def hand_over(self):
        """Another plugin's alone."""
        return {}


def _app(*plugins):
    app = PlatformApp(log=lambda m: None, machines={p.name: p for p in plugins}, assistants={})
    for p in plugins:
        app.attach(p)
    return app


def _get(app, path: str):
    status, data, *_ = app.api(REQUEST, "GET", path, {}, None)
    return status, data


def _shows(app, said):
    """The platform's login answering `said` to whether a person is there."""
    app.present = lambda handler: said


def test_the_page_a_person_is_at_is_given_the_hook_it_asks_as_it_opens_and_no_one_else_is():
    p = Opened()
    app = _app(p)
    try:
        _shows(app, True)
        status, got = _get(app, "/api/machines/opened")
        assert status == 200 and got["onOpen"] == "refresh" and "refresh" in got["asks"]
        assert "onOpen" not in got["status"] and got["status"]["summary"] == "read"  # the rest as it said it
        for said in (False, None):  # a program's GET, a browser not signed in; a platform that holds no login
            _shows(app, said)
            status, got = _get(app, "/api/machines/opened")
            assert status == 200 and got["onOpen"] == "" and "onOpen" not in got["status"]
        rows = (("/api/machines", lambda d: d["machines"][0]), ("/api/status", lambda d: d["machines"]["opened"]))
        for path, row in rows:
            _shows(app, True)  # every read the page draws a plugin from
            assert row(_get(app, path)[1])["onOpen"] == "refresh", path
            _shows(app, False)
            assert row(_get(app, path)[1])["onOpen"] == "", path
        _shows(app, True)
        p.asked.clear()
        status, said = _api(app, "POST", "/api/machines/opened/ask", {"hook": "refresh", "args": []})
        assert status == 200 and p.asked == [("refresh", PAGE)]  # asked as every hook is: the page, for a person
        _shows(app, False)
        assert _api(app, "POST", "/api/machines/opened/ask", {"hook": "refresh", "args": []})[0] == 401
    finally:
        app.stop()


@pytest.mark.parametrize("said", [
    {"hook": "nope"},  # a hook it does not answer
    {"hook": "hand_over"},  # another plugin's alone
    {"hook": "setup"},  # one the page asks through a route of its own, never by name
    {"hook": ["refresh"]}, {"hook": None}, {}, "refresh", ["refresh"], None])
def test_only_a_hook_the_page_may_ask_it_by_name_is_given(said):
    p = Opened()
    p.said = said  # None too: what the status says, as it says it
    app = _app(p)
    try:
        _shows(app, True)
        status, got = _get(app, "/api/machines/opened")
        assert status == 200 and got["onOpen"] == "" and "onOpen" not in got["status"]
    finally:
        app.stop()


def test_a_plugin_turned_off_gives_none():
    p = Opened()
    app = _app(p)
    try:
        _shows(app, True)
        assert _api(app, "POST", "/api/plugins/opened/enabled", {"on": False})[0] == 200
        status, got = _get(app, "/api/machines/opened")
        assert status == 200 and got["state"] == "disabled" and got["onOpen"] == "" and got["asks"] == []
    finally:
        app.stop()


def test_a_status_without_it_is_handed_on_as_it_is():
    status = {"present": True, "summary": "as it was"}
    assert on_open(status, ["refresh"], True) == (status, "")
    assert on_open(status, ["refresh"], True)[0] is status  # not copied: nothing taken out of it
    said = {"present": True, "onOpen": {"hook": "refresh", "args": [1]}}
    rest, hook = on_open(said, ["refresh"], True)
    assert hook == "refresh" and rest == {"present": True} and "onOpen" in said  # a copy: the plugin's own is left


def test_the_page_asks_it_once_each_time_its_page_is_opened():
    js = _script()
    ask = _part(js, "function askOnOpen()")
    # the platform's word beside the status, never the status's own; a hook it may ask; once per opening
    assert "typeof m.onOpen !== 'string' || !m.onOpen || !(m.asks || []).includes(m.onOpen)" in ask
    assert "if (opened && opened !== name) opened = '';" in ask  # its page left: asked again once opened again
    assert "opened === name" in ask and "off(m)" in ask
    asked = "api('POST', `api/machines/${enc(name)}/ask`, { hook: m.onOpen, args: [] })"
    assert ask.index("opened = name;") < ask.index(asked)  # marked before the ask: a redraw meanwhile asks nothing
    assert ".then(() => { say(name, ''); refresh(name); })" in ask and ".catch((e) => { say(name, e.message); });" in ask
    assert "status.onOpen" not in js and js.count("m.onOpen") == ask.count("m.onOpen")  # asked nowhere else
    assert "let opened = '';" in js
    assert "askOnOpen();" in _part(js, "function draw()")  # an opening: a pick in the list, an address, a load
    refresh = _part(js, "async function refresh(name)")
    assert refresh.index("redrawShown(m);") < refresh.index("askOnOpen();")  # its first answer that gives it
    assert "'onOpen'" in _part(js, "function facts(s)")  # never drawn as one of its facts (an older platform's status)
