"""The platform app on a free port: its page and icon, the machine's facts, the machine plugins and their
setup from the page (a thread, its lines), a command on one, the Docker instances, what is refused."""
from __future__ import annotations

import json
import time
from http.client import HTTPConnection

import pytest

from liminal_libs.web import WRITE_HEADER

from liminal_libs.sources.plugin import PlatformPlugin

from conftest import _port
from liminal_platform.app import PlatformApp, facts, memory_mb


def _call(port, method, path, body=None):
    conn = HTTPConnection("127.0.0.1", port, timeout=5)
    h = {}
    if body is not None:
        h["Content-Type"] = "application/json"
    if method != "GET":
        h.setdefault(WRITE_HEADER, "1")
    conn.request(method, path, body=None if body is None else json.dumps(body).encode(), headers=h)
    r = conn.getresponse()
    raw = r.read()
    try:
        data = json.loads(raw)
    except ValueError:
        data = raw
    return r.status, data


def test_the_page_its_icon_and_the_machine(served):
    app, port, lines, box = served
    status, body = _call(port, "GET", "/")
    assert status == 200 and b'id="railChip"' in body and b"<title>Liminal Platform</title>" in body
    # the list, the selected one's data, its specifics before the tray (the user's layout)
    for part in (b'class="app-main cols"', b'class="app-list" id="list"', b'class="app-data" id="data"', b'class="app-side" id="side"'):
        assert part in body
    assert b"window.LiminalIcons" in _call(port, "GET", "/icons.js")[1] and _call(port, "GET", "/platform.js")[0] == 200
    # the library's charts, menu and theme beside it; the theme first in the body, so the page is painted in it at once
    assert b"window.LiminalCharts" in _call(port, "GET", "/charts.js")[1] and b"window.LiminalMenu" in _call(port, "GET", "/menu.js")[1]
    assert b"window.LiminalTheme" in _call(port, "GET", "/theme.js")[1] and body.index(b'src="theme.js"') < body.index(b'id="main"')
    assert body.index(b'src="charts.js"') < body.index(b'src="platform.js"') and body.index(b'src="menu.js"') < body.index(b'src="platform.js"')
    status, look = _call(port, "GET", "/api/ui")
    assert status == 200 and look["theme"] == "dark" and len(look["themes"]) == 5  # the UI's preferences, the frame's
    status, tray = _call(port, "GET", "/api/tray")
    assert tray["app"] == "platform" and tray["icon"] == "chip" and tray["items"][0]["kind"] == "app"
    # the active plugins after the chip, each with its icon
    assert [(i["id"], i["icon"], i["kind"], i["app"]) for i in tray["items"][1:]] == [("box", "chip", "plugin", "platform"),
                                                                                   ("wall", "shield", "plugin", "platform")]
    assert _call(port, "GET", "/api/app")[1]["port"] == 8775 and app.port() == 8775
    f = facts()
    assert f["cpus"] >= 1 and f["python"] and f["host"] and memory_mb() >= 0
    status, st = _call(port, "GET", "/api/status")
    assert status == 200 and st["machine"]["cpus"] == f["cpus"] and st["app"]["icon"] == "chip"
    assert st["docker"]["installed"] is False and st["docker"]["available"] is False  # no Docker here, as the fixture says
    assert st["machines"]["box"]["status"]["engine"]["running"] and st["machines"]["box"]["setup"] is None and "wall" in st["machines"]
    assert st["active"] == ["box", "wall"] and st["machines"]["wall"]["icon"] == "shield" and st["assistants"] == []
    assert st["instances"] == [{"name": "box", "where": "the box", "command": "box docker", "context": "", "host": "", "source": "box"}]
    assert any("its page at" in m for m in lines)


def test_a_machine_is_set_up_from_the_page_and_runs_a_command(served):
    app, port, lines, box = served
    status, m = _call(port, "GET", "/api/machines/box")
    assert status == 200 and m["title"] == "A box" and m["status"]["present"]
    assert _call(port, "GET", "/api/machines/nothing")[0] == 404
    status, started = _call(port, "POST", "/api/machines/box/setup", {"steps": ["docker"]})
    assert status == 202 and started["machine"] == "box" and started["steps"] == ["docker"]
    for _ in range(50):
        status, s = _call(port, "GET", "/api/machines/box/setup")
        if not s["running"]:
            break
        time.sleep(0.05)
    assert s["ok"] is True and s["lines"] == ["box: docker: ok"] and s["done"] == [{"step": "docker", "ok": True, "detail": "done"}] and box.setups == [("docker",)]
    assert _call(port, "POST", "/api/machines/box/setup", {"steps": "docker"})[0] == 400
    # no route runs a command (0.34.1; the review of 2026-11-21): refused, and nothing run
    ran = list(box.ran)
    for command in (["ls", "/"], ["false"], []):
        status, out = _call(port, "POST", "/api/machines/box/run", {"command": command})
        assert status == 404 and "no route runs a command" in out["error"]
    assert box.ran == ran
    assert [m["name"] for m in _call(port, "GET", "/api/machines")[1]["machines"]] == ["box", "wall"]
    assert _call(port, "GET", "/api/instances")[1]["instances"][0]["name"] == "box"
    # a write without the header is refused by the frame
    conn = HTTPConnection("127.0.0.1", port, timeout=5)
    conn.request("POST", "/api/machines/box/setup", body=b"{}", headers={"Content-Type": "application/json"})
    assert conn.getresponse().status == 403


def test_a_plugins_steps_summary_and_asks_by_name(served):
    app, port, lines, box = served
    status, wall = _call(port, "GET", "/api/machines/wall")
    assert status == 200 and wall["steps"] == ["enable", "exposure", "rules"] and wall["status"]["summary"] == "the wall: on (all on); 1 Liminal rule(s)"
    assert {"allow", "remove", "wanted", "status", "present"} <= set(wall["asks"]) and "setup" not in wall["asks"] and "run" not in wall["asks"]
    assert wall["enabled"] is True
    status, out = _call(port, "POST", "/api/machines/wall/ask", {"hook": "allow", "args": ["web", [8443]]})
    assert status == 200 and out["answer"]["label"] == "Liminal: web" and out["answer"]["ports"] == [8443]
    assert "web" in [r["name"] for r in _call(port, "GET", "/api/machines/wall")[1]["status"]["rules"]]
    assert _call(port, "POST", "/api/machines/wall/ask", {"hook": "remove", "args": ["web"]})[1] == {"answer": True}
    assert _call(port, "POST", "/api/machines/wall/ask", {"hook": "setup", "args": []})[0] == 400  # its own route
    assert _call(port, "POST", "/api/machines/wall/ask", {"hook": "allow", "args": ["Bad Name", [1]]})[0] == 400
    assert _call(port, "POST", "/api/machines/wall/ask", {"hook": "allow", "args": "x"})[0] == 400
    assert any("wall asked allow (2 arguments)" in m for m in lines) and not any("8443" in m for m in lines)  # never its values (0.20.1)
    assert _call(port, "POST", "/api/machines/wall/ask", {"hook": "wanted", "args": []})[0] == 200
    assert not any("asked wanted" in m for m in lines)  # what only reads is not logged
    assert _call(port, "GET", "/api/machines/box")[1]["steps"] == []  # a plugin without steps offers none


def test_a_plugins_actions_are_its_hooks_asked_by_name_from_buttons():
    """status.actions (0.5.0): what the page draws as buttons, each one of the plugin's hooks asked by name with its
    arguments (the Namecheap plugin's Refresh and Update DNS now); the page draws only those it may ask."""
    from liminal_libs.machines import MachinePlugin as Machine

    class Poked(Machine):
        name, title, about, api, order = "poked", "Poked", "a stand-in with an action", "2.1", 902
        HOOKS = (*Machine.HOOKS, "poke")

        def __init__(self):
            self.pokes: list = []

        def present(self):
            return True

        def status(self):
            return {"present": True, "summary": f"poked {len(self.pokes)} times",
                    "actions": [{"hook": "poke", "args": [2], "title": "Poke", "note": "pokes it twice"},
                                {"hook": "missing", "args": [], "title": "Not offered"}]}

        def poke(self, n=1):
            self.pokes.append(n)
            return {"poked": len(self.pokes)}

    p = Poked()
    app = PlatformApp(log=lambda m: None, machines={"poked": p}, assistants={})
    port = _port(app.start(0))
    try:
        m = _call(port, "GET", "/api/machines/poked")[1]
        assert m["status"]["actions"][0] == {"hook": "poke", "args": [2], "title": "Poke", "note": "pokes it twice"}
        assert "poke" in m["asks"] and "missing" not in m["asks"]  # the page leaves out an action it may not ask
        status, out = _call(port, "POST", "/api/machines/poked/ask", {"hook": "poke", "args": [2]})
        assert status == 200 and out == {"answer": {"poked": 1}} and p.pokes == [2]
        assert _call(port, "POST", "/api/machines/poked/ask", {"hook": "missing", "args": []})[0] == 400
        page = _call(port, "GET", "/platform.js")[1]
        assert b"function actionsHtml" in page and b"m.status.actions" in page and b"head + settingsButton(m) + actionsHtml(m)" in page
    finally:
        app.stop()


def test_a_tables_own_choices_and_buttons_ask_its_hooks():
    """A table's options and actions (0.7.0): a choice group above its rows (the hw-stats plugin's ports listed) and
    buttons under it asking a hook by name (its Refresh) or opening a form; a form with confirm false is asked once
    filled. The page draws only what the platform may ask of the plugin."""
    from liminal_libs.machines import MachinePlugin as Machine

    class Listed(Machine):
        name, title, about, api, order = "listed", "Listed", "a stand-in with a table's own choices", "2.1", 903
        HOOKS = (*Machine.HOOKS, "choose", "reread")

        def __init__(self):
            self.chosen, self.reads = "a", 0

        def present(self):
            return True

        def status(self):
            return {"present": True, "summary": f"listing {self.chosen}",
                    "tables": [{"title": "Things", "columns": [{"title": "Thing"}], "rows": [[self.chosen]],
                                "options": [{"title": "Listed", "hook": "choose", "value": self.chosen,
                                             "choices": [{"value": "a", "title": "A"}, {"value": "b", "title": "B", "note": "the other"}]},
                                            {"title": "Not offered", "hook": "missing", "value": "x", "choices": []}],
                                "actions": [{"hook": "reread", "args": [], "title": "Refresh", "note": "reads them again"},
                                            {"form": "other", "title": "Other…"}]}],
                    "forms": [{"id": "other", "hook": "choose", "title": "Other", "confirm": False,
                               "fields": [{"name": "value", "label": "Value", "type": "text", "required": True}]}]}

        def choose(self, value):
            self.chosen = value
            return {"said": f"listing {value}"}

        def reread(self):
            self.reads += 1
            return {"said": "read again"}

    p = Listed()
    app = PlatformApp(log=lambda m: None, machines={"listed": p}, assistants={})
    port = _port(app.start(0))
    try:
        m = _call(port, "GET", "/api/machines/listed")[1]
        table = m["status"]["tables"][0]
        assert table["options"][0]["hook"] == "choose" and table["actions"][0] == {"hook": "reread", "args": [], "title": "Refresh", "note": "reads them again"}
        assert {"choose", "reread"} <= set(m["asks"]) and "missing" not in m["asks"]
        assert _call(port, "POST", "/api/machines/listed/ask", {"hook": "choose", "args": ["b"]}) == (200, {"answer": {"said": "listing b"}})
        assert _call(port, "POST", "/api/machines/listed/ask", {"hook": "reread", "args": []})[0] == 200 and p.reads == 1
        assert _call(port, "GET", "/api/machines/listed")[1]["status"]["tables"][0]["rows"] == [["b"]]
        page = _call(port, "GET", "/platform.js")[1]
        assert b"function choicesHtml" in page and b"function askButton" in page and b"groupsOf(t.options, can)" in page
        assert b"b && b.form ? formButton(m, b, forms)" in page and b"b && b.terminal ? shellButton(m, b.title, b) : askButton(m, b, can)" in page  # a table's buttons ask, open forms or a terminal
        assert b"dlg.form.confirm === false" in page  # a form changing nothing on the machine is asked once filled
    finally:
        app.stop()


def test_a_plugins_paths_are_drawn_hop_by_hop_with_their_traffic():
    """status.paths (0.8.0): a plugin's hops and the links between them, in their states (the hw-stats plugin's way in
    to a port); the page asks again every second while one is checked and draws it again only when it changed."""
    from liminal_libs.machines import MachinePlugin as Machine

    class Pathed(Machine):
        name, title, about, api, order = "pathed", "Pathed", "a stand-in with a path", "2.1", 904

        def present(self):
            return True

        def status(self):
            return {"present": True, "summary": "a path", "paths": [{
                "id": "path-8795", "title": "Port 8795: the way in", "running": True, "stage": "router", "said": "checking router…",
                "lines": ["the router answered a ping in 3 ms"],
                "nodes": [{"id": "internet", "title": "The internet", "state": "idle"}, {"id": "router", "title": "Router", "state": "checking"},
                          {"id": "computer", "title": "This computer", "sub": "192.168.1.20:8795", "state": "done"}],
                "links": [{"from": "internet", "to": "router", "state": "idle"}, {"from": "router", "to": "computer", "state": "checking"}]}]}

    app = PlatformApp(log=lambda m: None, machines={"pathed": Pathed()}, assistants={})
    port = _port(app.start(0))
    try:
        m = _call(port, "GET", "/api/machines/pathed")[1]
        [p] = m["status"]["paths"]
        assert p["running"] and [n["state"] for n in p["nodes"]] == ["idle", "checking", "done"]
        page, css = _call(port, "GET", "/platform.js")[1], _call(port, "GET", "/platform.css")[1]
        assert b"function pathHtml" in page and b"function hopGlyph" in page and b"'paths'" in page  # not a fact of its own
        assert b"pathRunning(m) ? 1" in page  # asked again every second while a path is checked
        assert b"html !== drawnPaths[m.name]" in page  # drawn again only when it changed
        assert b"head(filled(c.title || f.title || f.hook, f, values))" in page  # a confirmation's title says the port asked
        assert b"@keyframes path-flow" in css and b"prefers-reduced-motion" in css
    finally:
        app.stop()


class Risky(ValueError):
    """A plugin's refusal that names the argument accepting it (as the Namecheap plugin's zone.Refusal does)."""

    def __init__(self, message, accept=None):
        super().__init__(message)
        self.accept = accept


def test_a_plugins_forms_ask_its_hook_with_what_is_filled_in_and_say_the_answer_or_the_refusal():
    """status.forms (0.6.0): a form the page draws for one of a plugin's hooks, its fields in the order of the hook's
    arguments, asked through the ask route once the user has confirmed; the answer said in words (`said`, `lines`, `ok`);
    a refusal or a failure in the plugin's own words, and a refusal naming the argument that accepts it (`accept`) offered
    as a second confirmation, which sends the same arguments with that one true (the Namecheap plugin's records)."""
    from liminal_libs.machines import MachinePlugin as Machine

    form = {"id": "note", "hook": "note", "title": "Add a note",
            "fields": [{"name": "topic", "label": "Topic", "type": "fixed", "value": "home"},
                       {"name": "text", "label": "Text", "type": "text", "required": True},
                       {"name": "times", "label": "Times", "type": "number", "min": 1, "max": 3},
                       {"name": "accept_risk", "type": "accept", "title": "Note it anyway?", "words": "it may be risky",
                        "yes": "Note it anyway"}],
            "confirm": {"title": "Add this note?", "words": "{text} is noted under {topic}", "yes": "Add it"}}

    class Noted(Machine):
        name, title, about, api, order = "noted", "Noted", "a stand-in with a form", "2.1", 903
        HOOKS = (*Machine.HOOKS, "note")

        def __init__(self):
            self.notes: list = []

        def present(self):
            return True

        def status(self):
            return {"present": True, "summary": f"{len(self.notes)} notes",
                    "forms": [form, {"id": "gone", "hook": "missing", "title": "Not offered", "fields": []}],
                    "tables": [{"title": "Notes", "columns": [{"title": "Note"}, {"title": ""}],
                                "rows": [[n, {"form": "note", "title": "Again", "values": {"text": n}, "label": f"Note {n} again"}]
                                         for n in self.notes], "actions": [{"form": "note", "title": "Add a note…"}]}]}

        def note(self, topic, text, times=None, accept_risk=False):
            if text == "risky" and not accept_risk:
                raise Risky("a risky note: nothing noted unless the risk is accepted", accept="accept_risk")
            if text == "odd":
                raise Risky("an odd note", accept="not a name")
            if text == "boom":
                raise RuntimeError("the notebook is on fire")
            self.notes.extend([text] * (times or 1))
            return {"said": f"noted {text} under {topic}", "lines": [f"{len(self.notes)} notes now"], "ok": True}

    p, lines = Noted(), []
    app = PlatformApp(log=lines.append, machines={"noted": p}, assistants={})
    port = _port(app.start(0))
    try:
        m = _call(port, "GET", "/api/machines/noted")[1]
        assert m["status"]["forms"][0] == form and "note" in m["asks"] and "missing" not in m["asks"]  # the page leaves "gone" out
        ask = lambda *args: _call(port, "POST", "/api/machines/noted/ask", {"hook": "note", "args": list(args)})  # noqa: E731
        # the fields' values in order, as the page sends them: a field left empty is null (the hook's default), accept false
        status, out = ask("home", "milk", None, False)
        assert status == 200 and out == {"answer": {"said": "noted milk under home", "lines": ["1 notes now"], "ok": True}}
        assert ask("home", "eggs", 2, False)[0] == 200 and p.notes == ["milk", "eggs", "eggs"]
        assert any("noted asked note (4 arguments)" in x for x in lines) and not any("milk" in x for x in lines)
        # refused, naming the argument that accepts it: nothing done; accepted, done
        status, out = ask("home", "risky", None, False)
        assert status == 400 and out == {"error": "Risky: a risky note: nothing noted unless the risk is accepted",
                                          "words": "a risky note: nothing noted unless the risk is accepted", "accept": "accept_risk"}
        assert "risky" not in p.notes and ask("home", "risky", None, True)[0] == 200 and p.notes[-1] == "risky"
        status, out = ask("home", "odd", None, False)
        assert status == 400 and out["words"] == "an odd note" and "accept" not in out  # not a name: nothing to accept
        status, out = ask("home", "milk", None, False, "one too many")
        assert status == 400 and out["error"].startswith("TypeError: ") and out["words"] and "accept" not in out
        status, out = ask("home", "boom", None, False)  # a failure: its words, never an acceptance
        assert status == 502 and out == {"error": "RuntimeError: the notebook is on fire", "words": "the notebook is on fire"}
        assert _call(port, "POST", "/api/machines/noted/ask", {"hook": "missing", "args": []})[0] == 400
        rows = _call(port, "GET", "/api/machines/noted")[1]["status"]["tables"][0]["rows"]
        assert rows[0][1] == {"form": "note", "title": "Again", "values": {"text": "milk"}, "label": "Note milk again"}
        page = _call(port, "GET", "/platform.js")[1]
        for part in (b"function formsOf", b"m.status.forms", b"showModal()", b"function argsOf", b"btn('accept'",
                     b"t.actions", b"button.form-open[data-form]", b"a.accept", b"statTables(m)",
                     b"dlg.accepted = []"):  # a change changed after an acceptance is asked to be accepted again
            assert part in page, part
        assert b".form-dialog" in _call(port, "GET", "/platform.css")[1]
    finally:
        app.stop()


def test_a_plugin_not_present_stays_out_of_the_tray(served):
    app, port, lines, box = served
    box.present = lambda: False
    assert app.active(fresh=True) == ["wall"] and [i.id for i in app.items()] == ["wall"]
    assert [i["id"] for i in _call(port, "GET", "/api/tray")[1]["items"]] == ["platform", "wall"]


def test_the_registry_is_asked_when_no_machines_are_given():
    app = PlatformApp(log=lambda m: None)
    assert isinstance(app.machines(), dict) and isinstance(app.instances(), list)


def test_a_plugin_disabled_and_enabled_again(served):
    """The tray's right click and the switch on a plugin's page: disabled, the platform asks it nothing, its icon
    leaves the tray, it is detached; kept across restarts; enabled, attached again."""
    app, port, lines, box = served
    asked: list = []
    real = box.status
    box.status = lambda: asked.append(1) or real()
    assert app.attach_plugins([box]) == ["box"] and box.app is app
    status, m = _call(port, "POST", "/api/machines/box/enabled", {"on": False})
    assert status == 200 and m["enabled"] is False and m["status"]["present"] is None and m["asks"] == [] and m["name"] == "box"
    assert box.app is None and app.plugin("box") is None  # detached: a plugin that samples stops
    asked.clear()
    st = _call(port, "GET", "/api/status")[1]
    assert st["disabled"] == ["box"] and st["machines"]["box"]["enabled"] is False and asked == [] and st["active"] == ["wall"]
    assert [i["id"] for i in _call(port, "GET", "/api/tray")[1]["items"]] == ["platform", "wall"] and st["instances"] == []
    assert _call(port, "POST", "/api/machines/box/ask", {"hook": "present", "args": []})[0] == 409
    assert _call(port, "POST", "/api/machines/box/setup", {})[0] == 409
    assert _call(port, "POST", "/api/machines/box/enabled", {"on": "no"})[0] == 400
    assert _call(port, "POST", "/api/machines/nothing/enabled", {"on": True})[0] == 404
    # kept in the platform's own folder: a restarted platform leaves it detached
    assert json.loads((app.state_dir / "plugins.json").read_text(encoding="utf-8")) == {"disabled": ["box"], "hidden": []}
    again = PlatformApp(log=lambda m: None, machines={"box": box})
    assert again.disabled() == {"box"} and again.attach_plugins([box]) == [] and box.app is None
    asked_tray: list = []
    real_present = box.present
    box.present = lambda: asked_tray.append(1) or real_present()
    wall_asked: list = []
    wall = app.machines()["wall"]
    wall.present = lambda: wall_asked.append(1) or True
    status, m = _call(port, "POST", "/api/machines/box/enabled", {"on": True})
    assert status == 200 and m["enabled"] is True and m["status"]["present"] and box.app is app and asked
    assert app.active() == ["box", "wall"] and wall_asked == []  # the tray's list followed: no other plugin asked again
    assert [i["id"] for i in _call(port, "GET", "/api/tray")[1]["items"]] == ["platform", "box", "wall"]
    assert any("box disabled" in x for x in lines) and any("box enabled" in x for x in lines)


def test_a_plugin_not_valid_is_disabled_until_it_is(served):
    """The user: "if a plugin is not in a valid state it has to be disabled, and thus shaded out on the left side". Not
    valid (its own word, else not present), it is shown disabled with why, asked nothing it cannot answer, out of the
    tray, detached; its setup stays, being what makes it valid; valid again, it is active and attached."""
    app, port, lines, box = served
    assert app.attach_plugins([box]) == ["box"] and box.app is app
    box.present = lambda: False
    box.status = lambda: {"present": False, "summary": "not installed", "valid": False, "why": "no Liminal install: its setup installs it"}
    st = _call(port, "GET", "/api/status")[1]
    m = st["machines"]["box"]
    assert (m["enabled"], m["valid"], m["state"], m["why"], m["asks"]) == (True, False, "invalid", "no Liminal install: its setup installs it", [])
    assert box.app is None and st["active"] == ["wall"] and [i["id"] for i in _call(port, "GET", "/api/tray")[1]["items"]] == ["platform", "wall"]
    assert _call(port, "POST", "/api/machines/box/setup", {"steps": ["docker"]})[0] == 202  # its setup is what makes it valid
    for _ in range(50):
        if not _call(port, "GET", "/api/machines/box/setup")[1]["running"]:
            break
        time.sleep(0.05)
    box.present = lambda: True
    box.status = lambda: {"present": True, "summary": "installed"}
    m = _call(port, "GET", "/api/machines/box")[1]
    assert (m["valid"], m["state"], m["why"]) == (True, "active", "") and box.app is app and m["asks"]
    box.status = lambda: {"present": False, "summary": "not present"}  # without its own word: present or not
    m = _call(port, "GET", "/api/machines/box")[1]
    assert (m["state"], m["why"]) == ("invalid", "not present") and box.app is None


class Bot(PlatformPlugin):
    """A stand-in AI assistant: its key set or not, its plan with API access or not."""

    KIND = "assistant"
    name = "bot"
    title = "A bot"
    about = "a stand-in assistant"
    api = "2.1"
    vendor = "Bots"
    ICON = "copilot"  # its maker's mark, as the AI plugins have theirs (0.10.1)
    default_model = "bot-1"
    key_names = ("BOT_API_KEY", "BOT_ACCOUNT")

    def __init__(self):
        self.key, self.access = False, True

    def keys_set(self, settings):
        return self.key

    def served(self, settings):
        return self.key and self.access

    def free_note(self, settings):
        return "" if self.access else "the free plan has no API access"


def test_the_ai_assistants_are_valid_with_a_key_and_enabled_or_disabled():
    """The user: "theres also no disable or enable on the AI assistants": an assistant has the switch too, and is valid
    with its key set and a plan with API access; attached while both."""
    bot = Bot()
    app = PlatformApp(log=lambda m: None, machines={}, assistants={"bot": bot}, settings=lambda: object())
    port = _port(app.start(0))
    try:
        assert app.attach_plugins([bot]) == ["bot"]
        (a,) = _call(port, "GET", "/api/status")[1]["assistants"]
        assert (a["enabled"], a["valid"], a["state"], a["vendor"], a["icon"]) == (True, False, "invalid", "Bots", "copilot")
        assert a["why"] == "no key: BOT_API_KEY is not set (its Settings, on its page, set it)" and bot.app is None
        assert [i["id"] for i in _call(port, "GET", "/api/tray")[1]["items"]] == ["platform"]  # not valid: not in the dock
        bot.key = True
        (a,) = _call(port, "GET", "/api/status")[1]["assistants"]
        assert a["state"] == "active" and a["why"] == "" and bot.app is app and a["hidden"] is False
        items = _call(port, "GET", "/api/tray")[1]["items"]  # an active assistant has its icon in the dock (0.10.2)
        assert [(i["id"], i["icon"]) for i in items] == [("platform", "chip"), ("bot", "copilot")]
        status, out = _call(port, "POST", "/api/plugins/bot/hidden", {"on": True})
        assert status == 200 and [i["id"] for i in out["tray"]["items"]] == ["platform"] and bot.app is app
        assert _call(port, "POST", "/api/plugins/bot/hidden", {"on": False})[1]["hidden"] is False
        bot.access = False
        assert app.assistant_status(bot)["why"] == "the free plan has no API access" and bot.app is None
        bot.access = True
        status, a = _call(port, "POST", "/api/plugins/bot/enabled", {"on": False})
        assert status == 200 and (a["state"], a["enabled"], a["valid"]) == ("disabled", False, None) and bot.app is None
        status, a = _call(port, "POST", "/api/plugins/bot/enabled", {"on": True})
        assert status == 200 and a["state"] == "active" and bot.app is app
        assert _call(port, "POST", "/api/plugins/nobody/enabled", {"on": True})[0] == 404
        assert _call(port, "POST", "/api/plugins/bot/enabled", {"on": 1})[0] == 400
    finally:
        app.stop()


from liminal_libs.machines import MachinePlugin  # noqa: E402
from liminal_libs.machines.terminal import Output  # noqa: E402


class Distro(MachinePlugin):
    """A stand-in WSL plugin: its check of this PC, its install streamed, its packages' update, its terminal."""

    name = "distro"
    title = "A distro"
    about = "a stand-in system"
    api = "2.1"
    order = 950
    STEPS = ("wsl", "distribution")
    HOOKS = (*MachinePlugin.HOOKS, "check", "update_packages", "terminal")

    def __init__(self):
        self.ready, self.installed, self.updates = False, False, 0

    def present(self):
        return self.installed

    def status(self):
        return {"present": self.installed, "summary": "installed" if self.installed else "not installed",
                "valid": self.installed, "why": "" if self.installed else "no Liminal install: its setup installs it"}

    def check(self):
        return {"ready": self.ready and not self.installed, "installed": self.installed, "distribution": "Liminal-Distro",
                "criteria": [{"name": "space", "title": "Room for it", "ok": self.ready, "detail": "plenty" if self.ready else "too little"}],
                "why": "" if self.ready else "Room for it: too little"}

    def setup(self, log=print, steps=None):
        for step in steps or self.STEPS:
            log.write(f"{step}: 50%\r{step}: 100%\n")  # what its commands print, as it comes
            log(f"distro: {step}: ok")
        if not steps or "distribution" in steps:
            self.installed = True
        return [{"step": step, "ok": True, "detail": "done"} for step in steps or self.STEPS]

    def update_packages(self, log=print):
        self.updates += 1
        log.write("Reading package lists... Done\n")
        log("distro: packages: ok")
        return [{"step": "packages", "ok": True, "detail": "up to date"}]

    def terminal(self, user=None):
        if not self.installed:
            raise RuntimeError("Liminal-Distro is not installed: install it first")
        return ["wsl", "-d", "Liminal-Distro"]


class FakeTerminal:
    """A login shell's stand-in: what it prints, the keys typed (echoed as a terminal does)."""

    def __init__(self, argv, title):
        self.argv, self.title, self.typed, self.closed = argv, title, "", False
        self.output = Output()
        self.output.write("liminal@pc:~$ ")
        self.seen = time.monotonic()

    @property
    def alive(self):
        return not self.closed

    def read(self, since=0, wait=0.0):
        self.waited = wait
        self.seen = time.monotonic()
        text, start, end = self.output.read(since)
        return {"text": text, "from": start, "offset": end, "alive": self.alive, "title": self.title}

    def write(self, data):
        self.typed += data
        self.output.write(data.replace("\r", "\r\n"))

    def close(self):
        self.closed = True


def _wait_job(port, name):
    for _ in range(100):
        got = _call(port, "GET", f"/api/machines/{name}/job?since=0")[1]
        if not got["running"]:
            return got
        time.sleep(0.02)
    raise AssertionError("the job did not end")


def test_the_install_is_locked_until_the_check_passes_and_streams_its_progress():
    """The user: "if the criteria are met according to the O/S, then the install method should be not locked out, after the
    install is run a terminal pops up in the plugin and shows the install progress, after the install is complete, the user
    can use the plugin to update the environment's packages"."""
    d = Distro()
    app = PlatformApp(log=lambda m: None, machines={"distro": d}, assistants={})
    port = _port(app.start(0))
    try:
        m = _call(port, "GET", "/api/machines/distro")[1]
        assert {"check", "update_packages", "terminal"} <= set(m["hooks"]) and m["state"] == "invalid" and m["terminal"] == {"open": False}
        c = _call(port, "GET", "/api/machines/distro/check")[1]
        assert (c["ready"], c["installed"], c["why"]) == (False, False, "Room for it: too little")
        status, refused = _call(port, "POST", "/api/machines/distro/job", {"action": "install"})
        assert status == 409 and "the install is locked: Room for it: too little" in refused["error"]
        assert _call(port, "POST", "/api/machines/distro/setup", {})[0] == 409  # everything is the install too
        assert _call(port, "POST", "/api/machines/distro/setup", {"steps": ["wsl"]})[0] == 202  # preparing this PC: never locked
        _wait_job(port, "distro")
        assert _call(port, "POST", "/api/machines/distro/job", {"action": "update"})[0] == 409  # not installed yet
        d.ready = True
        status, job = _call(port, "POST", "/api/machines/distro/job", {"action": "install"})
        assert status == 202 and job["action"] == "setup"
        done = _wait_job(port, "distro")
        assert done["ok"] is True and "distribution: 50%\rdistribution: 100%\n" in done["text"] and done["offset"] == len(done["text"])
        assert _call(port, "GET", f"/api/machines/distro/job?since={done['offset'] - 4}")[1]["text"] == done["text"][-4:]  # read on from an offset
        assert d.installed and _call(port, "GET", "/api/machines/distro/check")[1]["installed"] is True
        status, job = _call(port, "POST", "/api/machines/distro/job", {"action": "update"})
        assert status == 202 and job["action"] == "update"
        upd = _wait_job(port, "distro")
        assert upd["ok"] is True and upd["text"].startswith("Reading package lists... Done\n") and d.updates == 1
        assert _call(port, "POST", "/api/machines/distro/job", {"action": "reboot"})[0] == 400
    finally:
        app.stop()


def test_a_login_terminal_into_the_environment():
    """The user: "the plugin also allows for a user to login through a terminal in to the environment"."""
    d = Distro()
    made: list = []

    def terminal(argv, title):
        made.append(FakeTerminal(argv, title))
        return made[-1]
    app = PlatformApp(log=lambda m: None, machines={"distro": d}, assistants={}, terminal=terminal)
    port = _port(app.start(0))
    try:
        status, refused = _call(port, "POST", "/api/machines/distro/terminal", {})
        assert status == 409 and "not installed" in refused["error"] and made == []
        d.installed = True
        status, opened = _call(port, "POST", "/api/machines/distro/terminal", {})
        assert status == 200 and opened["text"] == "liminal@pc:~$ " and opened["alive"] and made[0].argv == ["wsl", "-d", "Liminal-Distro"]
        assert _call(port, "GET", "/api/machines/distro")[1]["terminal"] == {"open": True}
        assert _call(port, "POST", "/api/machines/distro/terminal/input", {"data": "ls\r"})[1] == {"sent": 3}
        got = _call(port, "GET", f"/api/machines/distro/terminal?since={opened['offset']}&wait=9")[1]
        assert got["text"] == "ls\r\n" and made[0].typed == "ls\r" and made[0].waited == 5.0  # held at most five seconds
        again = _call(port, "POST", "/api/machines/distro/terminal", {})[1]
        assert again["from"] == 0 and again["text"].endswith("ls\r\n")  # come back to: its last lines shown
        assert len(made) == 1  # the one open, kept
        assert _call(port, "POST", "/api/machines/distro/terminal/input", {"data": 5})[0] == 400
        assert _call(port, "POST", "/api/machines/distro/terminal/close", {})[1] == {"closed": True} and made[0].closed
        assert _call(port, "GET", "/api/machines/distro/terminal")[0] == 404
        assert _call(port, "POST", "/api/machines/distro/terminal/input", {"data": "x"})[0] == 409
    finally:
        app.stop()


def test_a_plugins_settings_are_entered_on_its_page_and_kept_through_the_login():
    """Settings… (0.9.0; the user: "i need a way to put my credentials in to the namecheap plugin and allow it to
    function"): a plugin's keys described set or not, never a value; kept through the platform's login (Login.save);
    only its own keys; an empty field keeps a value; the plugin told; no value in an answer or the log."""
    from liminal_libs.apps import EnvironmentLogin
    from liminal_libs.machines import MachinePlugin as Machine
    from liminal_libs.sources.keys import KeyVar

    class Keyed(Machine):
        name, title, about, api, order = "keyed", "Keyed", "a stand-in with settings", "2.1", 905
        keys = (KeyVar("KEYED_API_USER", label="API user", secret=False, hint="your username"), KeyVar("KEYED_API_KEY", label="API key"))

        def __init__(self):
            self.changed = 0

        def present(self):
            return True

        def status(self):
            have = self.login.variables(["KEYED_API_USER", "KEYED_API_KEY"]) if self.login else {}
            return {"present": True, "valid": len(have) == 2, "why": "not set up", "summary": f"{len(have)} of 2 set"}

        def settings_changed(self):
            self.changed += 1

    kept, said = {}, []
    p = Keyed()
    app = PlatformApp(log=said.append, login=EnvironmentLogin(env=kept), machines={"keyed": p}, assistants={})
    port = _port(app.start(0))
    try:
        m = _call(port, "GET", "/api/machines/keyed")[1]
        assert m["state"] == "invalid" and p.login.inner is app.login  # its settings read through the platform's login (lent noting it), before it is attached
        assert m["settings"] == [{"variable": "KEYED_API_USER", "label": "API user", "secret": False, "hint": "your username", "set": False},
                                 {"variable": "KEYED_API_KEY", "label": "API key", "secret": True, "hint": "", "set": False}]
        status, out = _call(port, "POST", "/api/plugins/keyed/settings", {"values": {"KEYED_API_USER": " tester ", "KEYED_API_KEY": "s3cret-value"}})
        assert status == 200 and out["ok"] and out["kept"] == ["KEYED_API_USER", "KEYED_API_KEY"] and p.changed == 1
        assert kept == {"KEYED_API_USER": "tester", "KEYED_API_KEY": "s3cret-value"}
        assert "s3cret-value" not in json.dumps(out) and not any("s3cret-value" in line for line in said)
        m = _call(port, "GET", "/api/machines/keyed")[1]
        assert m["state"] == "active" and [s["set"] for s in m["settings"]] == [True, True]  # valid once its settings are there
        assert _call(port, "POST", "/api/plugins/keyed/settings", {"values": {"KEYED_API_KEY": ""}})[0] == 400  # nothing to keep
        assert kept["KEYED_API_KEY"] == "s3cret-value"  # an empty field keeps it
        assert _call(port, "POST", "/api/plugins/keyed/settings", {"values": {"OTHER_KEY": "x"}})[0] == 400  # not its own
        assert _call(port, "POST", "/api/plugins/keyed/settings", {"values": {"KEYED_API_KEY": "x" * 5000}})[0] == 400
        assert _call(port, "POST", "/api/plugins/nobody/settings", {"values": {}})[0] == 404
        assert _call(port, "POST", "/api/plugins/keyed/settings", {"forget": ["KEYED_API_KEY"]})[1]["forgotten"] == ["KEYED_API_KEY"]
        assert "KEYED_API_KEY" not in kept
        page = _call(port, "GET", "/platform.js")[1]
        assert b"function settingsForm" in page and b"api/plugins/${enc(d.name)}/settings" in page and b'type="password"' in page
        # 0.15.0 (the user: "the namecheap plugin is very sparse, it should have entries for login credentials api key etc.."):
        # each setting an entry on the page, Enter… or Change… for that one, Forget… for one set
        assert b"function forgetForm" in page and b"settings-forget" in page and b"forget: [d.values.variable]" in page
        assert "All settings…".encode() in page and b"data-variable=" in page
    finally:
        app.stop()


def test_the_connections_picture_says_who_talks_to_whom_in_its_class(tmp_path):
    """Connections (0.10.0; the user: "the root plugin (platform) will need to visually illustrate how plugins are
    connected to each other or to the main app/plugin/icon via IPC, all requests and interactions should be
    classified"): the page's requests, the platform's calls of its plugins, what each reads through the login, the
    programs and hosts a plugin reaches (audit events raised by the stand-in: nothing starts, nothing is sent); never a
    value, never an argument."""
    import sys

    from liminal_libs.apps import EnvironmentLogin
    from liminal_libs.machines import MachinePlugin as Machine
    from liminal_libs.sources.keys import KeyVar

    class Prober(Machine):
        name, title, about, api, order = "prober", "Prober", "a stand-in reaching out", "2.1", 906
        ICON = "gauge"
        keys = (KeyVar("PROBER_API_KEY", label="API key"),)

        def present(self):
            return True

        def status(self):
            have = self.login.variables(["PROBER_API_KEY"]) if self.login else {}
            sys.audit("subprocess.Popen", None, [r"C:\Windows\System32\nslookup.exe", "-type=TXT", "x"], None, None)
            sys.audit("socket.getaddrinfo", "updates.invalid", 443, 0, 0, 0)
            sys.audit("socket.connect", None, ("192.0.2.7", 443))
            return {"present": True, "valid": bool(have), "why": "no key", "summary": "probing"}

    class Quiet(Machine):
        name, title, about, api, order = "quiet", "Quiet", "a stand-in disabled", "2.1", 907

        def present(self):
            return True

        def status(self):
            return {"present": True}

    app = PlatformApp(log=lambda m: None, login=EnvironmentLogin(env={"PROBER_API_KEY": "s3cret-value"}),
                      machines={"prober": Prober(), "quiet": Quiet()}, assistants={}, state=tmp_path)
    app.attach_plugins(list(app.machines().values()))
    port = _port(app.start(0))
    try:
        assert app.classify("GET", "/api/machines/prober/terminal") == "stream" and app.classify("GET", "/api/machines/prober/job") == "stream"
        assert app.classify("POST", "/api/machines/prober/ask") == "ask" and app.classify("POST", "/api/machines/prober/enabled") == "change"
        assert _call(port, "POST", "/api/machines/quiet/enabled", {"on": False})[0] == 200
        assert _call(port, "GET", "/api/machines/prober")[1]["state"] == "active"
        status, snap = _call(port, "GET", "/api/traffic")
    finally:
        app.stop()
    assert status == 200 and set(snap["classes"]) >= {"read", "change", "ask", "stream", "attach", "login", "process", "network"}
    links = {(k["from"], k["to"], k["kind"]): k["what"] for k in snap["links"]}
    assert links[("client", "platform", "read")] == "GET /api/machines/prober"  # a program: no browser's headers
    assert links[("client", "platform", "change")] == "POST /api/machines/quiet/enabled"
    assert links[("platform", "prober", "read")] == "status" and links[("platform", "prober", "attach")] == "attached"
    assert links[("platform", "quiet", "attach")] == "detached"
    assert links[("prober", "login", "login")] == "read PROBER_API_KEY"  # the plugin reading its key
    assert links[("platform", "login", "login")] == "read PROBER_API_KEY"  # the platform asking whether it is set
    assert links[("prober", "process:nslookup", "process")] == "started"
    assert links[("prober", "host:updates.invalid", "network")] == "connect :443"
    nodes = {n["id"]: n for n in snap["nodes"]}
    assert nodes["prober"]["state"] == "active" and nodes["prober"]["icon"] == "gauge" and nodes["prober"]["attached"] is True
    assert nodes["quiet"]["state"] == "disabled" and nodes["quiet"]["attached"] is False  # disabled, yet said something: drawn
    assert nodes["platform"]["role"] == "app" and nodes["login"]["sub"] == "the user's environment variables"
    assert nodes["process:nslookup"]["role"] == "outside" and nodes["host:updates.invalid"]["kind"] == "host"
    text = json.dumps(snap)
    assert "s3cret" not in text and "-type=TXT" not in text and snap["hidden"] == []


def test_the_page_draws_the_connections(served):
    """The page's Connections view: its entry in the list, its picture asked from api/traffic, its legend's classes."""
    port = served[1]
    page = _call(port, "GET", "/platform.js")[1]
    assert b"const CONNECTIONS = 'connections'" in page and b"api/traffic?last=200" in page and b"function connectionsSvg" in page
    assert b"'read', 'change', 'ask', 'stream', 'attach', 'login', 'process', 'network'" in page
    css = _call(port, "GET", "/platform.css")[1]
    assert b".k-network { --k: var(--series-6); }" in css and b"prefers-reduced-motion" in css


def test_the_page_lists_codebase_and_the_platform_answers_it(served):
    """Codebase (0.30.0; the user, 2026-11-16: "another functional class called codebase ... added to all the 'apps' just
    like connections"): the library's object in the platform as in every app, its entry under This machine, its two
    panes handed to the library's codebase.js while it is shown."""
    app, port = served[0], served[1]
    page = _call(port, "GET", "/platform.js")[1]
    assert b"const CODEBASE = 'codebase'" in page and b"window.LiminalCodebase.mount(data, side" in page
    assert b"item(CODEBASE, 'branch', 'Codebase'" in page and b"leaveCodebase();" in page
    index = _call(port, "GET", "/")[1]
    assert index.index(b'src="apis.js"') < index.index(b'src="codebase.js"') < index.index(b'src="platform.js"')
    if not hasattr(app, "codebase"):
        pytest.skip("liminal-libs before 1.59.0: no Codebase in the frame (the page lists none then)")
    status, drawing = _call(port, "GET", "/codebase.js")
    assert status == 200 and b"window.LiminalCodebase = {" in drawing  # the library's file, served beside the page's own
    asked: list[str] = []

    def no_tool(args, cwd, timeout):  # (no process in a test: every tool "not installed")
        asked.append(" ".join(args[:2]))
        return 127, b"", b"not installed here"

    app.codebase.runner, app.codebase._roots = no_tool, []
    status, first = _call(port, "GET", "/api/codebase")
    assert status == 200 and first["state"] in ("reading", "ready")
    got = app.codebase.wait()
    assert got["state"] == "ready" and got["app"] == "platform" and not [a for a in asked if "fetch" in a]
    used = {what for r in got["repositories"] for what in r["used"]}
    assert "the platform app" in used and "the library" in used  # what it runs from, in a repository or not


def test_a_plugin_hidden_from_the_dock_stays_as_it_was_and_comes_back(served):
    """The user: "all plugins need a hide switch next to enable for the dock on the right". Hidden, a plugin's icon
    leaves the tray while it stays enabled, attached and asked; kept across restarts beside the disabled ones, a disable
    keeping the hidden and a hide the disabled; shown again, back in its place."""
    app, port, lines, box = served
    assert app.attach_plugins([box]) == ["box"]

    def tray():
        return [i["id"] for i in _call(port, "GET", "/api/tray")[1]["items"]]

    assert tray() == ["platform", "box", "wall"]
    status, out = _call(port, "POST", "/api/plugins/box/hidden", {"on": True})
    assert status == 200 and out["hidden"] is True and [i["id"] for i in out["tray"]["items"]] == ["platform", "wall"]
    assert tray() == ["platform", "wall"] and box.app is app and app.enabled("box")  # still enabled and attached
    m = _call(port, "GET", "/api/machines/box")[1]
    assert m["hidden"] is True and m["state"] == "active" and m["asks"]  # asked as before
    assert _call(port, "POST", "/api/machines/wall/enabled", {"on": False})[0] == 200
    assert json.loads((app.state_dir / "plugins.json").read_text(encoding="utf-8")) == {"disabled": ["wall"], "hidden": ["box"]}
    again = PlatformApp(log=lambda m: None, machines={"box": box})
    assert again.hidden() == {"box"} and again.disabled() == {"wall"}
    assert _call(port, "POST", "/api/plugins/box/hidden", {"on": False})[1]["hidden"] is False and tray() == ["platform", "box"]
    assert _call(port, "POST", "/api/plugins/box/hidden", {"on": "yes"})[0] == 400
    assert _call(port, "POST", "/api/plugins/nobody/hidden", {"on": True})[0] == 404
    assert any(x.endswith("box hidden") for x in lines) and any(x.endswith("box visible") for x in lines)
    page = _call(port, "GET", "/platform.js")[1]
    assert b"data-hide=" in page and b"function setHidden" in page and b"label: 'Hide'," in page
    assert b"'Visible'" in page and b"'Hidden'" in page and b"from the dock" not in page  # the user: "just hidden / visible"


def test_a_firewalls_rules_in_groups_moved_through_the_page_kept_in_a_scratch_login(monkeypatch):
    """The user: "for both firewalls, i need to have groups, like system or application ... i can create labels, like
    system or application, as well and move the rules in to that"; "just use basic expansion like a (+) to open and close
    labels". The page's asks reach a firewall's groups hooks (liminal-libs 1.35.0); with LIMINAL_PLATFORM_LOGIN=memory
    (a scratch preview's) what they keep stays in the process, never the user's environment."""
    import os

    from conftest import Wall
    from liminal_libs.machines.rulegroups import Sorted, key_of

    monkeypatch.setenv("LIMINAL_PLATFORM_LOGIN", "memory")
    monkeypatch.delenv("WALL_GROUPS", raising=False)
    wall, k = Wall(), key_of("base")
    wall.sorted_rules = lambda: {k: Sorted("other", "a port alone")}
    app = PlatformApp(log=lambda m: None, machines={"wall": wall}, assistants={})
    assert isinstance(app.login.env, dict) and app.login.env is not os.environ  # a copy of the process's environment
    url = app.start(0)
    port = int(url.split("127.0.0.1:", 1)[1].split("/", 1)[0])
    try:
        assert _call(port, "GET", "/api/machines/wall")[0] == 200  # its status asked: the platform's login lent
        status, out = _call(port, "POST", "/api/machines/wall/ask", {"hook": "new_label", "args": ["Games"]})
        assert status == 200 and "the label Games made" in json.dumps(out)
        status, out = _call(port, "POST", "/api/machines/wall/ask", {"hook": "move_rules", "args": [[k], "label:Games"]})
        assert status == 200 and "1 rule moved to Games" in json.dumps(out)
        assert json.loads(app.login.env["WALL_GROUPS"]) == {"v": 1, "labels": ["Games"], "moved": {"Games": [k]}}
        assert "WALL_GROUPS" not in os.environ  # kept in the scratch login alone
        assert _call(port, "POST", "/api/machines/wall/ask", {"hook": "move_rules", "args": [["{not-a-key}"], "system"]})[0] == 400
        page = _call(port, "GET", "/platform.js")[1]
        assert b"function groupedTable" in page and b"button.expander[data-group]" in page and b"input.pick-group" in page
        assert b"move-go" in page and b"'liminal-platform-open-groups'" in page and b"open ? '\xe2\x88\x92' : '+'" in page  # (−) and (+)
        css = _call(port, "GET", "/platform.css")[1]
        assert b".expander {" in css and b"table.grouped tr.group-head td" in css
    finally:
        app.stop()


def test_a_firewalls_services_and_applications_reach_the_page_as_headings(monkeypatch):
    """0.16.0 (the user: "lets group by application under apps or system"; "try to group the system by 'services'";
    "also rules that are turned off should be shown as well"): a firewall's Rules as the platform hands them to the page,
    grouped by liminal-libs 1.41.0: a heading per service in System and per application in Application, each rule's
    heading, a rule with none belonging to its group directly, a rule turned off marked; a rule moved into Application
    keeps its service's name there. Invented rules, a scratch login."""
    from conftest import Wall
    from liminal_libs.machines.rulegroups import Sorted, key_of

    monkeypatch.setenv("LIMINAL_PLATFORM_LOGIN", "memory")
    monkeypatch.delenv("WALL_GROUPS", raising=False)
    rules = [(key_of("wsd"), Sorted("system", "a rule group of the system's", "Network Discovery"), ["Network Discovery (WSD-In)"], {}),
             (key_of("upnp"), Sorted("system", "a rule group of the system's", "Network Discovery"), ["Network Discovery (UPnP-In)"], {"off": True}),
             (key_of("bare"), Sorted("system", "the system's own process"), ["System (port 445)"], {}),
             (key_of("game"), Sorted("application", "its install folder", "Example Game"), ["Example Game (UDP)"], {}),
             (key_of("port"), Sorted("other", "a port alone"), ["port 9000"], {})]

    class Grouped(Wall):
        def sorted_rules(self):
            return {k: s for k, s, _, _ in rules}

        def status(self):
            return {**super().status(), "tables": [self.groups.table({"title": "Rules", "columns": [{"title": "Rule"}]}, rules)]}

    app = PlatformApp(log=lambda m: None, machines={"wall": Grouped()}, assistants={})
    port = _port(app.start(0))

    def rules_table():
        status, m = _call(port, "GET", "/api/machines/wall")
        assert status == 200
        return next(t for t in m["status"]["tables"] if t["title"] == "Rules")

    try:
        t = rules_table()
        by = {g["id"]: g for g in t["groups"]}
        assert [(c["id"], c["title"], c["count"], c["listed"]) for c in by["system"]["children"]] == [
            ("system:network discovery", "Network Discovery", 2, 2)]
        assert [c["title"] for c in by["application"]["children"]] == ["Example Game"] and by["system"]["count"] == 3
        assert "children" not in by["other"]  # Other is one list
        rows = {r["cells"][0]: r for r in t["rows"]}
        assert rows["Network Discovery (WSD-In)"]["sub"] == rows["Network Discovery (UPnP-In)"]["sub"] == "system:network discovery"
        assert rows["System (port 445)"]["group"] == "system" and "sub" not in rows["System (port 445)"]  # System's own, no heading
        assert rows["Network Discovery (UPnP-In)"]["off"] is True and "off" not in rows["Network Discovery (WSD-In)"]
        assert "sub" not in rows["port 9000"] and rows["Example Game (UDP)"]["sub"] == "application:example game"
        status, out = _call(port, "POST", "/api/machines/wall/ask", {"hook": "move_rules", "args": [[key_of("wsd")], "application"]})
        assert status == 200 and "1 rule moved to Application" in json.dumps(out)
        moved = {r["key"]: r for r in rules_table()["rows"]}[key_of("wsd")]
        assert (moved["group"], moved["sub"], moved["moved"]) == ("application", "application:network discovery", True)
        # the page (no JavaScript runs here: what it draws them with): a heading per name under its open group, open at
        # first while the group lists few rules, its box choosing its rules, its rules indented under it; the group's own
        # after them, set apart; a rule turned off dimmed and said; the headings moved rules go under opened; the focus
        # kept on the same (+), (−) or box while drawn again
        page = _call(port, "GET", "/platform.js")[1]
        assert b"heading(c, theirs, on, 'sub-head')" in page and b"ruleLine(r, 'under')" in page and b"'first-own'" in page
        assert b"r.group === id || r.sub === id" in page and b"const FEW = 30;" in page and b"shut.add(k)" in page
        assert b"r.off && 'off'" in page and b'<span class="sr-only">turned off</span>' in page and b"' (turned off)'" in page
        assert b"went[tableKey(name, t.title)] = { keys: new Set(keys), to }" in page and b"slice(-2000)" in page
        assert b"'liminal-platform-closed-headings'" in page  # a heading open at first, closed by the user: kept closed
        assert b"input[data-machine]" in page and b"b.dataset.table, b.dataset.group, b.dataset.key" in page
        css = _call(port, "GET", "/platform.css")[1]
        assert b"table.grouped tr.sub-head td { background" in css and b"table.grouped tr.sub-head .group-line" in css
        assert b"table.grouped tr.under > td.pick + td" in css and b"table.grouped tr.first-own > td" in css
        assert b"table.grouped tr.off td:not(.pick)" in css and b"font-weight: 500" not in css
    finally:
        app.stop()


def test_the_terminal_opens_into_the_install_chosen():
    """0.12.0 (the user: "also the ability to uninstall and select which one to terminal in to"; "basically a selector for
    different installs"): the plugin's terminal command follows the install chosen; opened again after another is chosen,
    the old terminal is closed and the chosen one's opened, titled by the plugin."""

    class Chooser(Distro):
        def __init__(self):
            super().__init__()
            self.installed, self.target = True, "Liminal-Distro"

        def terminal(self, user=None):
            return ["wsl", "-d", self.target]

        def terminal_title(self):
            return f"{self.target}, as its default user"

    d, made = Chooser(), []

    def terminal(argv, title):
        made.append(FakeTerminal(argv, title))
        return made[-1]
    app = PlatformApp(log=lambda m: None, machines={"distro": d}, assistants={}, terminal=terminal)
    port = _port(app.start(0))
    try:
        first = _call(port, "POST", "/api/machines/distro/terminal", {})[1]
        assert first["title"] == "Liminal-Distro, as its default user" and made[0].argv == ["wsl", "-d", "Liminal-Distro"]
        assert _call(port, "POST", "/api/machines/distro/terminal", {})[1]["title"] == first["title"] and len(made) == 1  # the same: kept
        d.target = "Distro"  # another install chosen
        second = _call(port, "POST", "/api/machines/distro/terminal", {})[1]
        assert made[0].closed and made[1].argv == ["wsl", "-d", "Distro"] and second["title"] == "Distro, as its default user"
        page = _call(port, "GET", "/platform.js")[1]
        assert b"function shellButton" in page and b"Open a terminal in ${into}" in page and b"b.terminal ? shellButton" in page
        assert b"function selectTable" in page and b"function tasksBar" in page and b"tr[data-pick-row]" in page  # 0.13.0
        assert b"${a.disabled ? ' disabled' : ''}" in page and b"${b.disabled ? ' disabled' : ''}" in page
        assert b"function updateButton" in page and b"b.job === 'update' ? updateButton(m, b)" in page  # 0.14.0
    finally:
        app.stop()


def _blocks(css: str, head: str) -> list[tuple[int, int]]:
    """Where each `head { ... }` block of a stylesheet starts and ends (read as the library's tests read liminal.css)."""
    spans, at = [], css.find(head)
    while at >= 0:
        depth, i = 0, css.index("{", at)
        for j in range(i, len(css)):
            depth += {"{": 1, "}": -1}.get(css[j], 0)
            if depth == 0:
                spans.append((at, j))
                break
        at = css.find(head, at + 1)
    return spans


def test_the_page_answers_a_finger_and_an_on_screen_keyboard(served):
    """0.17.0 (the user, 2026-11-10: "let's do an update. I want to support touch as well as mouse clicking on the
    interface ... We'll make sure it works across all apps"; "Support for virtual keyboard on tablets and phones"): the
    library's touch.js right after theme.js and before every script that looks for it, the keyboard's room in the
    viewport; the tray's menu by a long press through the library's menu; the words a finger needs shown on a touch
    screen; every field's keyboard (a plugin's form may name one); no keyboard called up before a field is tapped; the
    login terminal kept alive across redraws, its key row, a phone keyboard's typing; every hover a mouse's. No
    JavaScript runs here: what the page is drawn with."""
    import re

    port = served[1]
    body = _call(port, "GET", "/")[1]
    assert b'<meta name="viewport" content="width=device-width, initial-scale=1, interactive-widget=resizes-content">' in body
    at = {name: body.index(f'src="{name}"'.encode()) for name in ("theme.js", "touch.js", "icons.js", "menu.js", "charts.js", "terminal.js", "platform.js")}
    assert body.count(b'src="touch.js"') == 1
    assert at["theme.js"] < at["touch.js"] < min(at["icons.js"], at["menu.js"], at["charts.js"], at["terminal.js"], at["platform.js"])
    status, touch = _call(port, "GET", "/touch.js")
    assert status == 200 and b"window.LiminalTouch" in touch  # the library's, served by every app
    assert b"longPress(document, '#rail button')" in _call(port, "GET", "/menu.js")[1]  # the tray's long press: no wiring here
    page = _call(port, "GET", "/platform.js")[1].decode("utf-8")
    assert "\u200b" not in page  # nothing unseen in the source: the terminal's kept character is written out
    # the tray: a long press opens the right click's menu, headed by the plugin's name (its data-tip), not "right click"
    assert '(right click: hide or disable)" data-tip="${esc(i.title)}"' in page and "rail.addEventListener('contextmenu'" in page
    # the words a finger needs, on a touch screen: why a rule is in its group, Move to's note, a disabled button's reason
    for part in ('class="sub why-here touch-only" aria-hidden="true"', 'class="muted small move-note touch-only"',
                 "o.getAttribute('title')", 'class="muted small off-why touch-only"', "b && b.disabled && b.note",
                 "</button>${offWhy(a)}", "</button>${offWhy(b)}"):
        assert part in page, part
    # every field's keyboard: a plugin's own (`keyboard`) when its type takes it, a number's digits (a minus below 0), a
    # secret kept out of password managers, a text typed as it is; Next on every field but the last, which a phone's
    # keyboard moves on to; no field focused by code after a finger's tap (the dialog opens on its heading)
    assert "function keyboardOf(x)" in page and "number: ['number', 'signed'], password: ['secret', 'key', 'password']" in page
    assert "given(x.min) && Number(x.min) >= 0 ? 'number' : 'signed'" in page and "x.type === 'password' ? 'secret' : 'plain'" in page
    assert 'autocomplete="new-password"' not in page and 'inputmode="numeric" step="1"' not in page
    assert "i < shown.length - 1 ? 'next'" in page and "c.getAttribute('enterkeyhint') !== 'next'" in page
    assert "const head = mayFocus() ? null : $('formDialogTitle');" in page and "head.tabIndex = 0; head.setAttribute('autofocus', '')" in page
    assert "dlg.step === 'fill' && mayFocus() && el.querySelector('form input, form select')" in page
    assert "if (!autofocus(first)) (first.closest('.field') || first).scrollIntoView" in page
    # the login terminal: its panel made once and kept, the pane drawn around it; shown by a tap without a keyboard;
    # its key row; an Android keyboard's composing and Backspace; a tap brings the keyboard back; its gestures its own
    assert "panel.parentNode === data && drawAround(panel, html, m.name)" in page and "data-shell-slot" in page
    assert "[...data.childNodes].forEach((n) => { if (n !== panel) n.remove(); });" in page
    assert '<div class="term-panel shell" data-panel="shell-${n}" data-touch-own>' in page and "${kb('terminal')}" in page
    for key in ("['Escape', 'Esc'", "['Tab', 'Tab'", "['Ctrl', 'Ctrl'", "['ArrowUp', '↑'", "['ArrowDown', '↓'", "['ArrowLeft', '←'",
                "['ArrowRight', '→'", "['^C', '^C'", "['^D', '^D'", "['Paste', 'Paste'"):
        assert key in page, key
    assert "navigator.clipboard.readText()" in page and "LiminalTerminal.ctrl(text[0])" in page and "`\\x1b[1;5${arrow[1]}`" in page
    assert "data.addEventListener('beforeinput'" in page and "const KEEP = String.fromCharCode(0x200b);" in page
    assert "if (e.isComposing) {" in page and "composing(box, true)" in page and "T.raiseKeyboard(box, { preventScroll: true })" in page
    assert "addEventListener('click', tapTerminal)" in page and "if (fingered()) return;  // a finger's tap" in page
    assert "tap, then type; press and hold to copy" in page and "click, then type; Ctrl+Shift+C copies" in page
    assert "function showShell(name)" in page and "Checking this PC…</div>${shellPanel(m)}" in page
    term = _call(port, "GET", "/terminal.js")[1].decode("utf-8")
    assert "window.LiminalTerminal = { create, keys, seq, ctrl };" in term and "followCursor" in term and "sideways()" in term
    # the stylesheet: every hover a mouse's; a finger's targets; the key row; the dialog and the terminal above the
    # keyboard; a phone's page
    css = re.sub(r"/\*.*?\*/", "", _call(port, "GET", "/platform.css")[1].decode("utf-8"), flags=re.S)
    hovers = _blocks(css, "@media (hover: hover)")
    assert hovers and all(any(a < m.start() < b for a, b in hovers) for m in re.finditer(r":hover", css))
    coarse = "".join(css[a:b] for a, b in _blocks(css, "@media (any-pointer: coarse)"))
    assert "table.grouped th.pick, table.grouped td.pick { width: 44px; }" in coarse and "scroll-margin" in coarse
    assert ".term-keys {" in css and ".term-keys[hidden] { display: none; }" in css and "font-size: 16px; }" in css
    assert "html.keyboard .form-dialog { margin-top: calc(var(--vv-top, 0px) + 12px)" in css
    assert ".conn-picture .node rect.hit" in css and "html.touch .conn-picture .node rect.hit { pointer-events: all; }" in css
    narrow = "".join(css[a:b] for a, b in _blocks(css, "@media (max-width: 700px)"))
    assert ".data-head { flex-wrap: wrap; }" in narrow and ".conn-picture svg { min-width: 600px; }" in narrow


def test_the_login_terminal_keeps_a_phones_word_its_end_and_a_mouses_ways(served):
    """0.17.0, the terminal as a review found it wanting: the word a phone's keyboard is still composing goes before a key
    of the key row (Tab completes it, Ctrl applies to the next character, not to it); the lines follow their end when
    the keyboard makes them shorter (a flag kept by scrolls and the box's size, not measured at each draw; svh, so the
    phone's bars do not move it); a tap lets go of a word pressed and held to copy and brings the keyboard back, and
    leaves it as it is when it is up (Android's window shorter counts); a pen selects as a mouse does; a hardware
    keyboard's composing shows nothing new; a computer with a touch screen keeps the mouse's words; a failed refresh
    never takes the terminal off the page; a text field takes no 'signed' keyboard (type=number's alone has the
    minus). No JavaScript runs here: what the page is drawn with."""
    import re

    port = served[1]
    page = _call(port, "GET", "/platform.js")[1].decode("utf-8")
    at = page.index("function termKey(b)")
    key = page[at:page.index("}", page.index("LiminalTerminal.seq(k)", at))]
    assert key.index("flushBox(name);") < key.index("if (k === 'Ctrl')") < key.index("if (k === 'Paste')")
    flush = page[page.index("function flushBox(name)"):at]
    assert "const word = box ? typedIn(box) : '';" in flush and flush.index("keepBox(box);") < flush.index("composing(box, false);") < flush.index("type(name, word")
    assert "if (sh && sh.ctrl && text) { keepBox(box); composing(box, false); typeText(name, text); return; }" in page
    assert "const text = on && fingered() ? typedIn(box) : '';" in page  # the overlay a phone keyboard's alone
    tap = page[page.index("function tapTerminal(e)"):page.index("data.addEventListener('mousedown'")]
    assert "if (T.lastInput !== 'touch') return;" in tap and "s.removeAllRanges();" in tap
    assert "document.activeElement === box && keyboardUp()" in tap and "T.keyboardOpen" not in tap
    assert "const keyboardUp = () => !!T && (T.keyboardOpen || innerHeight < roomy.h - 120);" in page
    assert "T && T.lastInput === 'touch' && t.closest('.term.interactive[data-machine]')" in page
    assert ("const HOW_TO_TYPE = '<span class=\"how-mouse\">click, then type; Ctrl+Shift+C copies</span>"
            "<span class=\"how-touch touch-only\">tap, then type; press and hold to copy</span>';") in page
    assert 'class="mouse-only"' not in page
    assert "const line = st && data.querySelector('.term-panel.shell') ? $(`err-${selected()}`) : null;" in page
    assert "text: ['plain', 'text', 'name', 'search', 'email', 'url', 'number', 'decimal', 'ticker', 'username', 'code']," in page
    term = _call(port, "GET", "/terminal.js")[1].decode("utf-8")
    assert "const follow" not in term and "if (stuck) toEnd();" in term and "attach(next) { bind(next); stuck = true; draw(); }" in term
    assert "new ResizeObserver(() => { note(); if (box && stuck) toEnd(); })" in term
    assert "else if (box.scrollTop < top - 1) stuck = false;" in term and "box.addEventListener('scroll', note, { passive: true });" in term
    css = re.sub(r"/\*.*?\*/", "", _call(port, "GET", "/platform.css")[1].decode("utf-8"), flags=re.S)
    assert "tr.pick > td, table.selectable tr.pickable > td, table.grouped td.pick, .term.interactive { touch-action: manipulation; }" in css
    assert "tr.pick, table.selectable tr.pickable," not in css  # a row itself takes no touch-action
    assert ".term { height: min(340px, 45vh); height: min(340px, 45svh); }" in css and "dvh" not in css
    assert "@media (pointer: coarse) { .term-head .how-mouse { display: none; } }" in css
    assert "@media not all and (pointer: coarse) { .term-head .how-mouse + .how-touch::before { content: \" · \"; } }" in css


def test_the_platform_inherits_the_login_app_and_opens_on_its_sign_in(monkeypatch):
    """0.18.0 (the user, 2026-11-10: "we need to shift over to platform, but make sure that the platform inherits the login
    app so we can login to platform"; "using secret user"): the platform's page is the sign-in (the login app's page held
    in it, the secret user its default way in) until the browser is signed in there; its own login (its users apart from
    the charts app's), under /login/, its lambda at the rail's end opening your account over the main area. Since
    liminal-libs 1.52.0 that login is an object the platform holds, at the platform's own port (the user, 2026-11-14:
    "the platform and integrator inherit the login function, they are separate login instances, class vs object"; "i
    only want ports for liminal-login ; liminal-platform ; liminal-charts ; liminal-integrator"): no login at 8796, none
    started. A stand-in plays the login class."""
    from liminal_libs.apps import App
    from liminal_libs.apps import app as app_mod

    class StandInLogin(App):
        NAME, ICON = "login", "lambda"

        def __init__(self, log=print, superclass=None):
            super().__init__(log)
            self.superclass, self.TITLE = superclass, f"Login: {superclass.TITLE}"

        def session(self, handler):
            return "a session" if "liminal_login_platform=tok" in (handler.headers.get("Cookie") or "") else None

        def api(self, handler, method, path, query, body):
            if method == "GET" and path == "/api/status":
                return 200, {"signedIn": self.session(handler) is not None}
            return super().api(handler, method, path, query, body)

    monkeypatch.setattr(PlatformApp, "LOGIN_CLASS", StandInLogin)
    for var in ("LIMINAL_PLATFORM_LOGIN", "LIMINAL_PLATFORM_LOGIN_URL"):
        monkeypatch.delenv(var, raising=False)
    app = PlatformApp(log=lambda m: None, machines={}, assistants={})
    assert app.inherits_login() and not hasattr(app_mod, "start_app")
    port = _port(app.start(0))
    try:
        conn = HTTPConnection("127.0.0.1", port, timeout=10)
        conn.request("GET", "/")
        body = conn.getresponse().read()
        assert b'id="signinFrame"' in body  # not signed in: the sign-in
        conn.request("GET", "/", headers={"Cookie": "liminal_login_platform=tok"})
        body = conn.getresponse().read()
        assert b"<title>Liminal Platform</title>" in body and b"platform.js" in body  # signed in: the platform
        conn.request("GET", "/api/trays")
        assert json.loads(conn.getresponse().read())["trays"][0]["icon"] == "lambda"
        # what the open page asks every minute (0.18.1) reaches the login with the browser's cookie: the library's passing
        # on, which the keeping relies on (the login is in touch, and says whether that browser is still signed in)
        conn.request("GET", "/login/api/status", headers={"Cookie": "liminal_login_platform=tok"})
        assert json.loads(conn.getresponse().read()) == {"signedIn": True}
        conn.request("GET", "/login/api/status")
        assert json.loads(conn.getresponse().read()) == {"signedIn": False}
        assert app.login_object().superclass is app  # the one thing it points to
    finally:
        app.stop()
    js = (PlatformApp.STATIC / "platform.js").read_text(encoding="utf-8")
    assert "api('GET', 'api/trays')" in js and 'data-bound="${esc(t.app)}"' in js and "function openLogin(on)" in js
    assert "src=\"login/?embedded=1" in js and "if (!e.data.signedIn) location.reload();" in js
    css = (PlatformApp.STATIC / "platform.css").read_text(encoding="utf-8")
    assert "#main[hidden] { display: none; }" in css and ".bound-view iframe {" in css


def test_the_open_platform_page_keeps_its_login_in_touch():
    """0.18.1 (the user, 2026-11-10, of the login app quitting after ten quiet minutes and so signing them out of the
    platform they were using: "Yes, fix both"): the login started for the platform ends once no page has been in touch
    for LIMINAL_QUIET_SECONDS (600 by default), and the page was in touch only as it opened. While a page is open, shown
    or not, it asks the login every minute whether the browser is still signed in, which keeps the login in touch; only
    an answer saying signed out brings the sign-in back (a page left as it is when nothing answers), and coming back to
    the page asks at once."""
    import re

    js = (PlatformApp.STATIC / "platform.js").read_text(encoding="utf-8")
    keep = int(re.search(r"const KEEP_SECONDS = (\d+);", js).group(1))
    assert 0 < keep and keep * 4 <= 600 and keep * 4 <= 300  # well inside the login's quiet period (the previews' 300 too)
    assert "drawRail(); if (trays.length) keepSignedIn(); })" in js  # only an app with its login answering asks
    assert "try { said = await api('GET', 'login/api/status'); } catch (e) { said = null; }" in js
    assert "if (said && said.signedIn === false) { location.reload(); return; }" in js and "      keepSignedIn();\n    }, after * 1000);" in js
    assert "clearTimeout(keeping);" in js
    # hidden, the page stops its own asking but not this one (the keeping is not cleared with the plugins' timers);
    # shown again, the login is asked at once
    seen = re.search(r"document\.addEventListener\('visibilitychange', \(\) => \{(.*?)\n  \}\);", js, flags=re.S).group(1)
    hidden = re.search(r"if \(document\.hidden\) \{([^}]*)\}", seen).group(1)
    assert "clearTimeout(live)" in hidden and "keeping" not in hidden
    assert seen.rstrip().endswith("if (trays.length) keepSignedIn(0);  // back on the page: the login asked at once (signed out meanwhile: the sign-in)")


def test_your_account_takes_the_theme_chosen_after_it_opened():
    """0.18.1 (a review of the sign-in's look, 2026-11-10): your account's page was made in the theme of the moment it first
    opened and kept it, and once the login draws no colour of its own round it (liminal-login 0.15.3) its old theme showed
    inside a page in the new one. A theme chosen paints it again in place (the same origin, as the charts' bound view
    does); one not loaded yet and out of sight is made again in the new theme when next opened."""
    js = (PlatformApp.STATIC / "platform.js").read_text(encoding="utf-8")
    assert "if (window.LiminalTheme) { await window.LiminalTheme.load(); retheme(); }" in js
    body = js[js.index("function retheme() {"):js.index("function openLogin(on) {")]
    assert "const view = $('loginView');" in body and "view.querySelector('iframe').contentWindow" in body
    assert "w.LiminalTheme.apply(document.body.dataset.theme); return;" in body and "if (view.hidden) view.remove();" in body
    # the view made anew asks the theme shown then
    assert "src=\"login/?embedded=1${theme ? `&theme=${encodeURIComponent(theme)}` : ''}\"" in js


def test_a_hook_asked_as_a_job_shows_its_lines_as_they_come_and_its_end():
    """0.19.0 (the Docker plugin's pull, a large image taking minutes; the user: "lets roll in a way to import docker images
    ... with a search"): a hook the plugin names in its JOB_HOOKS, asked as a job: its `log` the job's output, followed on the
    page as it comes, its answer at the end; a refusal in its own words. A hook it does not name, one the page may not ask,
    arguments that are no list, a second job while one runs: refused before anything runs."""
    import threading

    from liminal_libs.machines import MachinePlugin as Machine

    gate = threading.Event()

    class Puller(Machine):
        name, title, about, api, order = "puller", "Puller", "a stand-in whose pull is a job", "2.1", 903
        HOOKS = (*Machine.HOOKS, "pull", "search")
        JOB_HOOKS = ("pull",)

        def present(self):
            return True

        def status(self):
            return {"present": True, "valid": True, "summary": "here", "why": ""}

        def pull(self, engine, image, log=None):
            if image == "bad":
                raise ValueError("not an image's name: 'bad'")
            if image == "odd":
                from datetime import datetime
                return {"said": "odd", "ok": True, "when": datetime(2026, 11, 11)}
            log(f"pulling {image} on {engine}")
            gate.wait(5)
            log("Status: Downloaded newer image")
            return {"said": f"{image} pulled on {engine}", "lines": [], "ok": True}

        def search(self, query):
            return {"said": "nothing found", "ok": True}

    app = PlatformApp(log=lambda m: None, machines={"puller": Puller()}, assistants={})
    port = _port(app.start(0))
    try:
        status, job = _call(port, "POST", "/api/machines/puller/job", {"action": "hook", "hook": "pull", "args": ["e1", "nginx:stable"]})
        assert status == 202 and job["action"] == "pull" and job["hook"] is True and job["running"] is True
        assert _call(port, "POST", "/api/machines/puller/job", {"action": "hook", "hook": "pull", "args": ["e1", "x"]})[0] == 409  # one at a time
        gate.set()
        done = _wait_job(port, "puller")
        assert done["ok"] is True and done["text"] == "pulling nginx:stable on e1\nStatus: Downloaded newer image\n"
        assert done["answer"] == {"said": "nginx:stable pulled on e1", "lines": [], "ok": True}
        assert done["done"] == [{"step": "pull", "ok": True, "said": "nginx:stable pulled on e1"}]
        assert _call(port, "POST", "/api/machines/puller/job", {"action": "hook", "hook": "pull", "args": ["e1", "bad"]})[0] == 202
        failed = _wait_job(port, "puller")
        assert failed["ok"] is False and failed["error"] == "ValueError: not an image's name: 'bad'"
        for body in ({"action": "hook", "hook": "search", "args": ["x"]},  # a hook, but not one it runs as a job
                     {"action": "hook", "hook": "setup", "args": []},  # one the page never asks by name
                     {"action": "hook", "hook": "pull", "args": "e1 nginx"}, {"action": "hook", "args": []}, {"action": "reboot"}):
            assert _call(port, "POST", "/api/machines/puller/job", body)[0] == 400, body
        # an answer holding what JSON cannot say is kept as words: the plugin's status (which shows the job) stays whole
        _call(port, "POST", "/api/machines/puller/job", {"action": "hook", "hook": "pull", "args": ["e1", "odd"]})
        odd = _wait_job(port, "puller")
        assert odd["ok"] is True and odd["answer"]["when"] == "2026-11-11 00:00:00"
        assert _call(port, "GET", "/api/machines/puller")[0] == 200 and _call(port, "GET", "/api/status")[0] == 200
    finally:
        app.stop()


def test_a_job_refused_before_its_first_line_offers_what_accepts_it_as_an_asks_refusal_does():
    """liminal-libs 1.55.0: the firewalls' GeoIP install (a 60 MB download) runs as a job, behind a licence the user
    accepts in so many words. A job's refusal ended in its panel, so the page could not offer that as its second
    confirmation: a hook asked as a job that refuses before its first line, naming the argument that accepts it, is now
    refused as an ask is (400, the plugin's words and that argument), no job left for the page to follow (the last one
    kept); asked again with it true, it runs as a job, its lines followed. A refusal naming nothing stays the job's own
    end, as before. Asked of the app directly: nothing is served, no port is opened."""
    import threading

    from liminal_libs.apps import Refused
    from liminal_libs.machines import MachinePlugin as Machine

    class Refusal(ValueError):
        accept = "accept_terms"

    gate = threading.Event()

    class Licensed(Machine):
        name, title, about, api, order = "licensed", "Licensed", "a stand-in whose download is a job behind a licence", "2.1", 904
        HOOKS = (*Machine.HOOKS, "fetch")
        JOB_HOOKS = ("fetch",)

        def present(self):
            return True

        def status(self):
            return {"present": True, "valid": True, "summary": "here", "why": ""}

        def fetch(self, accept_terms=False, log=None):
            if accept_terms is not True:
                raise Refusal("the terms come first: accept them")
            log("downloading 1.0 MB of 2.0 MB (50%)")
            gate.wait(5)
            log("2.0 MB downloaded")
            return {"said": "installed", "ok": True}

    def job(args):  # as the server answers it: a Refused raised is {"error": its reason} with its status
        try:
            return app.api(None, "POST", "/api/machines/licensed/job", {}, {"action": "hook", "hook": "fetch", "args": args})
        except Refused as e:
            return e.status, {"error": e.reason}

    def follow():
        for _ in range(250):
            got = app.api(None, "GET", "/api/machines/licensed/job", {"since": "0"}, None)[1]
            if not got["running"]:
                return got
            time.sleep(0.02)
        raise AssertionError("the job did not end")

    app = PlatformApp(log=lambda m: None, machines={"licensed": Licensed()}, assistants={})
    try:
        status, refused = job([False])
        assert status == 400 and refused == {"error": "Refusal: the terms come first: accept them",
                                             "words": "the terms come first: accept them", "accept": "accept_terms"}
        assert follow() == {"machine": "licensed", "running": False, "lines": [], "done": None, "text": "", "from": 0,
                            "offset": 0}  # no job left: the page offers the licence, not a panel
        status, running = job([True])  # accepted, in so many words: a job
        assert status == 202 and running["hook"] is True and running["running"] is True
        assert job([False])[0] == 409  # one at a time, as before
        gate.set()
        done = follow()
        assert done["ok"] is True and done["text"] == "downloading 1.0 MB of 2.0 MB (50%)\n2.0 MB downloaded\n"
        assert done["answer"] == {"said": "installed", "ok": True}
        status, refused = job([None])  # refused again: the last job (its end) is what the page still shows
        assert status == 400 and refused["accept"] == "accept_terms" and follow()["answer"] == {"said": "installed", "ok": True}
    finally:
        app.stop()


def test_the_page_runs_a_job_form_draws_a_tables_search_box_and_asks_a_details_form_at_once():
    """0.19.0: a form with `job` is posted as a job and the dialog closes onto its panel (titled by its confirmation's words,
    its end said there); a table with `search` gets a search box above it (its form's text field, its choices beside it),
    asked at once on Enter, what is typed kept while the table is drawn again, the plugin's word beside it; a form with
    nothing to fill and nothing to confirm (a row's Details) is asked as it opens."""
    js = (PlatformApp.STATIC / "platform.js").read_text(encoding="utf-8")
    assert "d.form.job  // 0.19.0" in js and "{ action: 'hook', hook: d.form.hook, args: argsOf(d.form, d.values, d.accepted) }" in js
    assert "follow(d.name, 'hook', [], what, out.job.startedAt);" in js  # (0.31.0: the job it began, by its start)
    # a hook's job keeps its title after a reload (picked up by the hook's name, never "Installing ...")
    assert "if (!['setup', 'update'].includes(j.action)) return j.what || `${m.title}: ${j.action === 'hook' ? 'a job' : j.action}`;" in js
    assert "else if (!j.running && got.hook && got.answer && got.answer.said) j.term.write(`\\n${String(got.answer.said)}\\n`);" in js
    assert "if (action === 'hook') {" in js and "panel.scrollIntoView({ block: 'nearest' });" in js  # its panel brought into view
    assert "if (!['setup', 'update'].includes(j.action) && selected() === name) { await refresh(name); return; }" in js  # focus kept
    assert "function searchBox(m, t, forms)" in js and "${searchBox(m, t, forms)}" in js and 'role="search"' in js
    assert "if (!field || f.confirm !== false) return '';" in js  # only a form that changes nothing is asked without its dialog
    assert "if (c.matches('input')) drafts[key] = c.value;" in js and "delete drafts[key];" in js and "${kb('search')}" in js
    assert "searchSaid[key] = (err.answer && err.answer.words) || err.message;" in js
    assert "${esc(busy || s.value ? (searchSaid[key] || '') : '')}" in js  # after Clear the last word goes too
    assert "if (selected() !== name) return;  // moved on meanwhile" in js and "if (box && had && mayFocus()) box.focus(" in js
    # refresh() of a plugin not shown leaves the shown one's timer alone (it cleared it first, then returned)
    at = js.index("async function refresh(name) {")
    assert js.index("if (selected() !== name) return;", at) < js.index("clearTimeout(live);", at)
    assert "if (dlg.step === 'confirm' && f.confirm === false) send();" in js
    assert "again.setSelectionRange(caret[0], caret[1])" in js  # typing goes on where it was after a redraw
    css = (PlatformApp.STATIC / "platform.css").read_text(encoding="utf-8")
    assert ".table-search .table-search-input { flex: 1 1 320px; min-width: 0; }" in css
    assert not [line for line in css.splitlines() if "table-search" in line and ":hover" in line]  # a finger has no hover


def test_a_plugin_not_for_this_machine_shows_what_it_would_do_in_its_tables():
    """0.19.1 (the user: "the administration plugins don't seem to work right especially linux which doesn't say anything
    about startup"): beside the reason it is not for this machine, its own tables (the Linux admin plugin's sections and the
    unit it installs at boot) drawn read only: it is asked nothing here, so no button."""
    js = (PlatformApp.STATIC / "platform.js").read_text(encoding="utf-8")
    branch = js[js.index("    if (notHere(m)) {\n      // 0.19.1"):]
    branch = branch[:branch.index("\n    }\n")]
    assert "`<div id=\"tables-${esc(m.name)}\">${statTables(m)}</div>`" in branch and "no setup is offered" in branch
    # no button for it: the forms and asks the page draws are those of its asks, and a plugin not valid here has none
    assert "const can = new Set(m.asks || []), out = {};" in js


def test_a_plugin_not_valid_yet_shows_what_it_needs_in_its_tables():
    """0.29.0 (the user: "still need linux firewall"; inside WSL's Ubuntu the Linux firewall could not be read, sudo asking
    for a password and no firewall tool installed, and its page said only that it could not be read): a plugin not valid
    yet has its own tables drawn too, under the reason, read only as one not for this machine has them (the server sends
    it no asks, so the page draws neither an ask's button nor a form's): the Linux firewall's What the firewall needs here,
    and inside WSL its Under WSL."""
    import inspect

    import liminal_platform.app as app_module

    js = (PlatformApp.STATIC / "platform.js").read_text(encoding="utf-8")
    branch = js[js.index("    if (invalid(m)) {\n      // 0.29.0"):]
    branch = branch[:branch.index("\n    }\n")]
    assert "Disabled while it is not valid: ${esc(whyOf(m))}." in branch
    assert "`<div id=\"tables-${esc(m.name)}\">${statTables(m)}</div>` + installHtml(m)" in branch
    assert "a && can.has(a.hook)" in js[js.index("function askButton(m, a, can) {"):]  # an ask's button: only what it may be asked
    assert "can.has(f.hook)" in js[js.index("function formsOf(m) {"):js.index("function formButton(m, b, forms) {")]
    source = inspect.getsource(app_module)  # none while not active (0.42.2: named once, for its onOpen too)
    assert 'asks = self.asks(m) if state == "active" else []' in source and '"asks": asks,' in source


class Server(MachinePlugin):
    """A stand-in model server: what it serves, as it holds it (a read), and its models, asked of the server itself."""

    name, title, about, api, order = "server", "A model server", "a stand-in model server", "2.2", 915
    HOOKS = (*MachinePlugin.HOOKS, "serving", "models_of")
    # as liminal-libs' ModelServer declares them: other plugins ask both, and `serving` only reads (0.42.0: a hook
    # declared for no one is its page's alone, closed by default)
    READ_HOOKS = ("serving",)
    SERVICE_HOOKS = ("serving", "models_of")

    def __init__(self):
        self.asked: list = []

    def present(self):
        return True

    def status(self):
        return {"present": True, "valid": True, "summary": "one instance", "why": ""}

    def serving(self, name=""):
        self.asked.append(("serving", name))
        return {"plugin": self.name, "title": self.title, "native": "",
                "instances": [{"name": "default", "state": "running"}]}

    def models_of(self, name):
        self.asked.append(("models_of", name))
        return {"said": "1 model", "ok": True, "models": [{"id": "tiny"}], "asked": "just now"}


class Coder(MachinePlugin):
    """A stand-in harness: it asks each attached plugin that serves models what it serves, through the platform."""

    name, title, about, api, order = "coder", "A coding harness", "a stand-in harness", "2.2", 916
    HOOKS = (*MachinePlugin.HOOKS, "servers")

    def present(self):
        return True

    def status(self):
        return {"present": True, "valid": True, "summary": "nothing chosen yet", "why": ""}

    def servers(self):
        out = []
        for name, face in self.app.plugins().items():
            if "serving" in face["hooks"]:
                out.append(self.app.ask(name, "serving", []))  # the platform's form: the arguments as one list
        return out


def test_what_a_model_server_serves_is_asked_as_a_read_and_leaves_no_line_in_the_log():
    """0.31.0 (the user, 2026-11-16: "i need 3 plugins for inference serving local models on the platform ... i also
    need 3 harness plugins for the platform"): a harness asks each model server what it serves through the platform
    for its own page, so `serving` is one of the platform's reads (liminal-libs 1.62.0's ModelServer.serving: its
    instances as it holds them, no network and no process): noted as a read in who talks to whom, never logged.
    `models_of`, which asks the server itself, stays an ask as any other hook: logged by its name. Asked of the app
    directly: nothing is served, no port is opened."""
    from liminal_platform.app import READS

    server, lines = Server(), []
    app = PlatformApp(log=lines.append, machines={"server": server}, assistants={})
    try:
        assert "serving" in READS and "serving" in PlatformApp.reads_of(server)
        assert "models_of" not in PlatformApp.reads_of(server)
        status, out = app.api(None, "POST", "/api/machines/server/ask", {}, {"hook": "serving", "args": []})
        assert status == 200 and out["answer"]["instances"] == [{"name": "default", "state": "running"}]
        assert app.ask("server", "serving", ["default"])["plugin"] == "server"  # one instance, as a plugin asks it
        assert server.asked == [("serving", ""), ("serving", "default")] and lines == []  # a read: never in the log
        status, out = app.api(None, "POST", "/api/machines/server/ask", {}, {"hook": "models_of", "args": ["default"]})
        assert status == 200 and out["answer"]["models"] == [{"id": "tiny"}]
        assert lines == ["platform: server asked models_of (1 argument)"]  # it asks the server itself: logged, as ever
        said = {(r["from"], r["what"], r["kind"]) for r in app.traffic.recent() if r["to"] == "server"}
        assert said == {("platform", "serving", "read"), ("platform", "models_of", "ask")}
    finally:
        app.stop()


def test_a_plugin_asking_another_through_the_platform_is_noted_as_the_one_asking():
    """0.31.0: until now a hook asked through the platform was noted as asked by the platform, whoever called. A plugin
    asking another (a harness asking a model server what it serves) is the one asking, as the frame's own ask notes
    it, so Connections draws the harness to the server; the page's ask of the harness stays the platform's. Asked of
    the app directly: nothing is served, no port is opened."""
    server, coder, lines = Server(), Coder(), []
    app = PlatformApp(log=lines.append, machines={"server": server, "coder": coder}, assistants={})
    try:
        assert app.attach_plugins([server, coder]) == ["server", "coder"] and coder.app is app
        status, out = app.api(None, "POST", "/api/machines/coder/ask", {}, {"hook": "servers", "args": []})
        assert status == 200 and [s["plugin"] for s in out["answer"]] == ["server"]
        assert server.asked == [("serving", "")]
        said = {(r["from"], r["to"], r["kind"], r["what"]) for r in app.traffic.recent()}
        assert ("platform", "coder", "ask", "servers") in said  # the page's ask of the harness: the platform's
        assert ("coder", "server", "read", "serving") in said  # the harness's ask of the server: its own
        assert not [r for r in said if r[:2] == ("platform", "server") and r[3] == "serving"]
        links = {(k["from"], k["to"], k["kind"]) for k in app.connections()["links"]}
        assert ("coder", "server", "read") in links and ("platform", "server", "read") not in links
        assert "platform: coder asked servers" in lines and not any("asked serving" in x for x in lines)
    finally:
        app.stop()


def test_two_switches_at_once_both_kept(tmp_path, monkeypatch):
    """The review of 2026-11-21, item 26: plugins.json was read, changed and written outside the lock, through one
    shared .part file, so a switch made while another was being written lost its change (or found the part file
    gone). The order is forced: the second switch is made at the very moment the first renames its part file;
    both are kept, the file and the platform agreeing."""
    import os
    import threading

    from conftest import Box, Wall

    app = PlatformApp(log=lambda m: None, machines={"box": Box(), "wall": Wall()}, assistants={}, state=tmp_path)
    real_lock, real_replace = app._lock, os.replace
    second_waits = threading.Event()  # the second switch is done, or waits for the lock the first holds

    class Watched:  # the app's own lock, telling when the second switch meets it held
        def acquire(self, *a, **kw):
            if threading.current_thread() is not threading.main_thread() and real_lock.locked():
                second_waits.set()
            return real_lock.acquire(*a, **kw)

        def release(self):
            real_lock.release()

        def locked(self):
            return real_lock.locked()

        __enter__ = acquire

        def __exit__(self, *exc):
            real_lock.release()

    app._lock = Watched()
    second = []

    def replace(src, dst):
        if threading.current_thread() is threading.main_thread() and not second:
            second.append(threading.Thread(target=lambda: (app.set_hidden("box", True), second_waits.set())))
            second[0].start()
            assert second_waits.wait(10)  # it ran through, or it waits on the lock (not a sleep: either is told)
        return real_replace(src, dst)

    monkeypatch.setattr(os, "replace", replace)
    app.set_enabled("wall", False)
    second[0].join(10)
    assert not second[0].is_alive()
    assert app.disabled() == {"wall"} and app.hidden() == {"box"}
    assert json.loads((tmp_path / "plugins.json").read_text(encoding="utf-8")) == {"disabled": ["wall"], "hidden": ["box"]}
    assert [f.name for f in tmp_path.iterdir()] == ["plugins.json"]  # no part file left
