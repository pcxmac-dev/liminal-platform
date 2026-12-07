"""0.43.0 with liminal-libs 1.118.0 (T43 of D23; Desktop/planning/logs/2026-12-03/net-logging/design-v2-final.md): the
platform's plugins through the Terminal path.

- What the platform asks of a plugin (a hook by name, its setup, a hook as a job) runs inside the plugin's emitter
  (`plugin-<name>`), so what it logs, and what the children it starts print (liminal-libs' children: target
  `child:<name>`), are its own records, not the platform's.
- A job's lines (its setup's steps, an install's lines) are also its plugin's records at info, and its failures its
  warnings and errors; the platform's own line of a job that failed is a warning.
- A plugin's hooks whose answer is a log's lines (LOG_HOOKS: a model server's log_of) are the admin's alone (N10 (a),
  Q7): asked over HTTP only for the login's admin (its secret user, signed in at this page), refused (403) to anyone
  else, to every other plugin, and as a job.
- The platform's failure lines are warnings or errors (D23 §5.3), said so where they are written.

The T43 review's fixes (Desktop/planning/logs/2026-12-05/t43/review.md), below the last section: every call into a
plugin inside its emitter (M1: an agent's request, its status and presence, a check, a settings change, its terminal,
the stop), a plugin never attached (m1), no admin's right handed on to a plugin (m2), a service's log hook its owner
asks (M2), each leveled failure line at its level (M3), a raise's traceback (m4), a LOG_HOOKS written as one string
(m6), the route's refusal noted (n3), a job's output written in pieces (n7).

The T43 verify's (Desktop/planning/logs/2026-12-05/t43/verify.md), at the end: a terminal's title, what a plugin
shares and an assistant's validity each in its emitter (not blocking 1, the verify's probe); a plugin's instances, its
not_for_here, its api_facts and its detach in its emitter (blocking 2); a line a job gives by log(line) one record, and
a line written in pieces held TEE_HELD at the most (not blocking 2); a blank line a job writes no record (not blocking
9).

0.43.1, the T43 verify3's (Desktop/planning/logs/2026-12-05/t43/verify3.md), at the very end: not_for_here asked inside
its emitter at each of its three sites (not blocking 1, the verify's V3P2), what a plugin never attached learned of its
APIs recorded with this platform's name as its app (not blocking 4: a machine and an assistant), and no blank record of
a line a job logs or of a tail of spaces at its end (not blocking 6).

Stand-ins: a plugin, the login (conftest's PersonLogin, and an admin's here); nothing is served, no port is opened, no
process is started (conftest's no_outside). Every folder is the test's own; the process's Terminal is ended after each
test."""
from __future__ import annotations

import json
import threading
import time
from pathlib import Path

import pytest

from liminal_libs import logbook
from liminal_libs.machines import MachinePlugin
from liminal_libs.machines import children

from conftest import api_answer as _api

from liminal_platform import app as app_module
from liminal_platform.app import ADMIN_ONLY, PlatformApp

pytestmark = pytest.mark.usefixtures("no_outside")


@pytest.fixture
def folder(tmp_path, monkeypatch):
    """The test's own log folder, pinned, the teller's records at debug; the Terminal ended before and after."""
    logbook.terminal_end(2.0)
    where = tmp_path / "log"
    monkeypatch.setenv("LIMINAL_LOG_DIR", str(where))
    monkeypatch.setenv("LIMINAL_LOG_PINNED", "1")
    monkeypatch.setenv("LIMINAL_LOG_LEVELS", "*=info,plugin-teller=debug,plugin-gate=debug,plugin-plain=debug")
    yield where
    logbook.terminal_end(2.0)


def recs(where: Path) -> list[dict]:
    out = []
    for p in sorted(where.rglob("*.jsonl")):
        for line in p.read_text(encoding="utf-8").splitlines():
            row = json.loads(line)
            if "seq" in row and "level" in row:
                out.append(row)
    return out


class Teller(MachinePlugin):
    """A stand-in plugin that logs as it is asked: by name (`tell`), its setup (two steps, one failing), a hook as a
    job (`work`), and a log's lines (`log_of`, its LOG_HOOKS)."""

    name, title, about, api, order = "teller", "A teller", "a stand-in that logs", "2.2", 950
    HOOKS = (*MachinePlugin.HOOKS, "tell", "work", "log_of")
    READ_HOOKS = ("log_of",)
    JOB_HOOKS = ("work", "log_of")  # (log_of too: a plugin that names it so is refused all the same)
    LOG_HOOKS = ("log_of",)

    def __init__(self):
        self.read = 0

    def present(self):
        return True

    def status(self):
        return {"present": True, "valid": True, "summary": "", "why": ""}

    def tell(self):
        logbook.CURRENT("told")
        return [logbook.current().source, children.child_emitter(logbook.CURRENT, "default").source]

    def work(self, log=None):
        log("working")
        logbook.CURRENT("from inside the job")
        return {"said": "worked", "ok": True}

    def setup(self, log=print, steps=None):
        log("step one")
        logbook.CURRENT.warn("a warning of the setup's own")
        return [{"step": "one", "ok": True}, {"step": "two", "ok": False, "said": "no room left"}]

    def log_of(self, name, log=None):
        self.read += 1
        return {"said": "its log", "ok": True, "lines": [f"{name}: a line"]}


def _app(lines=None):
    teller = Teller()
    app = PlatformApp(log=(lines.append if lines is not None else (lambda m: None)), machines={"teller": teller},
                      assistants={})
    app.attach(teller)
    return app, teller


def _ended(app, name="teller") -> dict:
    job = app._setups[name]
    job.thread.join(10)
    assert not job.thread.is_alive(), "the job never ended"
    return job.describe()


# -- a plugin's records ------------------------------------------------------------------------------------------------
def test_a_hook_asked_through_the_platform_logs_under_its_plugin(folder):
    app, teller = _app()
    status, out = _api(app, "POST", "/api/machines/teller/ask", {"hook": "tell", "args": []})
    assert status == 200 and out["answer"] == ["plugin-teller", "plugin-teller"]  # its children's lines too
    with app_module.as_the_page():  # (asked as the command line asks what its page draws)
        assert app.ask("teller", "tell", []) == ["plugin-teller", "plugin-teller"]
    assert logbook.terminal_end()
    told = [r for r in recs(folder) if r["msg"] == "told"]
    assert len(told) == 2 and {(r["source"], r["app"]) for r in told} == {("plugin-teller", "app-platform")}


def test_a_setups_lines_and_failures_are_its_plugins_records(folder):
    app, _ = _app()
    assert _api(app, "POST", "/api/machines/teller/setup", {})[0] == 202
    _ended(app)
    assert logbook.terminal_end()
    got = recs(folder)
    mine = [(r["level"], r["msg"]) for r in got if r["source"] == "plugin-teller"]
    assert ("info", "step one") in mine and ("warn", "a warning of the setup's own") in mine
    assert ("warn", "setup: two failed: no room left") in mine
    ended = [r for r in got if r["msg"].startswith("platform: teller's setup ended (failed)")]
    assert len(ended) == 1 and (ended[0]["source"], ended[0]["level"]) == ("app-platform", "warn")


def test_a_hook_as_a_job_runs_inside_its_plugins_emitter(folder):
    app, _ = _app()
    assert _api(app, "POST", "/api/machines/teller/job", {"action": "hook", "hook": "work", "args": []})[0] == 202
    assert _ended(app)["ok"] is True
    assert logbook.terminal_end()
    got = [(r["source"], r["level"], r["msg"]) for r in recs(folder)]
    assert ("plugin-teller", "info", "working") in got and ("plugin-teller", "info", "from inside the job") in got
    ended = [r for r in recs(folder) if r["msg"].startswith("platform: teller's work ended (ok)")]
    assert len(ended) == 1 and ended[0]["level"] == "info"


# -- a log's lines, the admin's alone ----------------------------------------------------------------------------------
class _Session:
    def __init__(self, admin):
        self.admin = admin


class _Person:
    def __init__(self, session):
        self.session = session


def _with_admin(person, monkeypatch, admin: bool | None):
    """The stand-in login, saying who is signed in: the admin (True), another user (False), nobody (None)."""
    monkeypatch.setattr(person, "user_login", lambda self, handler: _Person(None if admin is None else _Session(admin)),
                        raising=False)
    monkeypatch.setattr(person, "is_admin", lambda self, s: s is not None and s.admin is True, raising=False)


@pytest.mark.parametrize("admin", [False, None, "no login's word"])
def test_a_log_hook_is_refused_to_anyone_but_the_admin(folder, person, monkeypatch, admin):
    if admin != "no login's word":  # (the stand-in as it is says nothing of an admin)
        _with_admin(person, monkeypatch, admin)
    app, teller = _app()
    status, out = _api(app, "POST", "/api/machines/teller/ask", {"hook": "log_of", "args": ["default"]})
    assert (status, out) == (403, {"error": ADMIN_ONLY, "admin": False}) and teller.read == 0
    assert app.is_admin(None) is False


def test_the_admin_reads_a_log_hook_and_no_plugin_and_no_job_does(folder, person, monkeypatch):
    _with_admin(person, monkeypatch, True)
    app, teller = _app()
    assert app.is_admin(None) is True
    status, out = _api(app, "POST", "/api/machines/teller/ask", {"hook": "log_of", "args": ["default"]})
    assert status == 200 and out["answer"]["lines"] == ["default: a line"] and teller.read == 1
    with pytest.raises(app_module.HookRefused) as refused:  # a plugin, or the platform's own code: never the admin
        app.ask("teller", "log_of", ["default"])
    assert refused.value.status == 403 and teller.read == 1
    status, out = _api(app, "POST", "/api/machines/teller/job", {"action": "hook", "hook": "log_of",
                                                                 "args": ["default"]})
    assert status == 400 and teller.read == 1 and "teller" not in app._setups  # (never as a job: its lines
    # would be any reader's of the job, though the plugin names it among its JOB_HOOKS)
    assert app_module.log_hooks(teller) == ("log_of",) and app_module.log_hooks(object()) == ()


# -- the platform's failure lines --------------------------------------------------------------------------------------
def test_a_failure_line_is_a_warning_or_an_error_and_a_plain_callable_still_gets_its_text(folder):
    from liminal_platform import cli

    app, _ = _app()

    def refused():
        raise OSError("no node here")
    app.serve_databases = refused
    cli.serve_databases(app)
    plain = []
    app_module.say(plain.append, "warn", "to a plain callable")
    app_module.say(None, "warn", "to no one")
    assert plain == ["to a plain callable"]
    assert logbook.terminal_end()
    got = [r for r in recs(folder) if "is not served as a node" in r["msg"]]
    assert len(got) == 1 and (got[0]["source"], got[0]["level"]) == ("app-platform", "warn")


def test_its_library_floor_has_the_childrens_records():
    import re
    import tomllib

    project = tomllib.loads((Path(__file__).resolve().parents[1] / "pyproject.toml").read_text(encoding="utf-8"))
    (floor,) = [d for d in project["project"]["dependencies"] if d.startswith("liminal-libs")]
    assert tuple(int(x) for x in re.search(r">=\s*([\d.]+)", floor).group(1).split(".")) >= (1, 118, 0), floor
    assert callable(getattr(children, "child_emitter", None)) and MachinePlugin.LOG_HOOKS == ()


# -- the T43 review's fixes --------------------------------------------------------------------------------------------
class Gate(MachinePlugin):
    """A stand-in protocol plugin: its RPC_HOOK, its status, its check, its settings and its stop all log, and its
    request names the source a child started there would give to (the review's P1 and P2)."""

    name, title, about, api, order = "gate", "A gate", "a stand-in protocol plugin", "2.2", 930
    SECTION, GROUP = "ai", "protocol"
    RPC_HOOK = "rpc"
    HOOKS = (*MachinePlugin.HOOKS, "rpc", "check", "terminal")

    def __init__(self):
        self.seen: list = []

    def present(self):
        logbook.CURRENT("gate: it was asked whether it is there")
        return True

    def status(self):
        logbook.CURRENT("gate: its status was read")
        return {"present": True, "valid": True, "summary": "a gate", "why": ""}

    def check(self):
        logbook.CURRENT("gate: its check ran")
        return {"ready": True, "installed": True, "why": ""}

    def settings_changed(self):
        logbook.CURRENT("gate: its settings changed")

    def terminal(self):
        logbook.CURRENT("gate: its terminal was asked")
        raise RuntimeError("not installed here")

    def app_stopping(self):
        logbook.CURRENT("gate: it stops")

    def rpc(self, method, headers=None, body=None, gone=None):
        logbook.CURRENT("gate: an agent's request")
        self.seen.append(children.child_emitter(logbook.CURRENT, "upstream").source)
        return (200, {"jsonrpc": "2.0", "id": 1, "result": {}}, {})


def _gate(attached=True):
    gate = Gate()
    app = PlatformApp(log=lambda m: None, machines={"gate": gate}, assistants={})
    if attached:
        app.attach(gate)
    return app, gate


def _gated(where) -> list:
    return sorted({(r["source"], r["msg"]) for r in recs(where) if r["msg"].startswith("gate:")})


def test_an_agents_request_runs_inside_its_plugins_emitter(folder):
    """M1 (the review's P1): an agent's MCP request, where the MCP plugin starts its upstream servers as Piped
    children: what the plugin logs, and what a child started there prints, are its own."""
    app, gate = _gate()
    try:
        status, *_ = app.api(None, "POST", "/api/machines/gate/rpc", {}, {"jsonrpc": "2.0", "id": 1})
        assert status == 200
    finally:
        app.stop()
    assert logbook.terminal_end()
    assert ("plugin-gate", "gate: an agent's request") in _gated(folder) and gate.seen == ["plugin-gate"]
    assert all(src == "plugin-gate" for src, _ in _gated(folder))


def test_its_status_presence_check_settings_terminal_and_stop_run_inside_its_emitter(folder, monkeypatch):
    """M1 (the review's P2, and the rest of what the platform calls): a status drawn by GET, whether it is there, a
    check, a settings change, its terminal, and the stop (its own signal, attached here)."""
    from liminal_libs.apps import EnvironmentLogin
    from liminal_libs.sources.keys import KeyVar

    monkeypatch.setattr(Gate, "keys", (KeyVar("GATE_API_KEY", label="API key"),), raising=False)
    gate = Gate()
    app = PlatformApp(log=lambda m: None, login=EnvironmentLogin(env={}), machines={"gate": gate}, assistants={})
    app.attach(gate)
    try:
        assert _api(app, "GET", "/api/machines/gate")[0] == 200
        assert _api(app, "GET", "/api/machines/gate/check")[0] == 200
        assert app.active(fresh=True) == ["gate"]
        assert app.save_settings("gate", {"values": {"GATE_API_KEY": "a-key-of-the-tests"}})["ok"] is True
        assert _api(app, "POST", "/api/machines/gate/terminal", {})[0] == 409
    finally:
        app.stop()
    assert logbook.terminal_end()
    got = _gated(folder)
    assert {m for _, m in got} >= {"gate: its status was read", "gate: its check ran", "gate: its settings changed",
                                   "gate: it was asked whether it is there", "gate: its terminal was asked",
                                   "gate: it stops"}, got
    assert all(src == "plugin-gate" for src, _ in got), got


def test_a_plugin_not_attached_here_is_told_of_the_stop_inside_its_emitter(folder):
    """M1: one told by its app_stopping alone (_Told: not attached here) stops inside its emitter too."""
    app, _ = _gate(attached=False)
    app.stop()
    assert logbook.terminal_end()
    assert _gated(folder) == [("plugin-gate", "gate: it stops")]


class Plain(MachinePlugin):
    """A plugin that is not valid yet, so not attached (as _settle leaves one): its setup is what makes it valid."""

    name, title, about, api, order = "plain", "A plain one", "a stand-in", "2.2", 931

    def present(self):
        return True

    def status(self):
        return {"present": True, "valid": False, "summary": "not set up", "why": "set it up"}

    def setup(self, log=print, steps=None):
        log("plain: step one")
        logbook.CURRENT("plain: its own line in its setup")
        return [{"step": "one", "ok": True}]


def test_the_setup_of_a_plugin_never_attached_is_its_plugins(folder):
    """m1 (the review's P3; §7's T43 check, 'a plugin's setup records under its source'): a plugin enabled and not
    valid yet is not attached, its `log` still logbook.CURRENT: its setup's lines are its records all the same."""
    plain = Plain()
    app = PlatformApp(log=lambda m: None, machines={"plain": plain}, assistants={})
    try:
        assert _api(app, "POST", "/api/machines/plain/setup", {})[0] == 202
        _ended(app, "plain")
    finally:
        app.stop()
    assert logbook.terminal_end()
    got = sorted({(r["source"], r["app"], r["msg"]) for r in recs(folder) if r["msg"].startswith("plain:")})
    assert got == [("plugin-plain", "app-platform", "plain: its own line in its setup"),
                   ("plugin-plain", "app-platform", "plain: step one")]
    assert app_module.emitter_of(object()) is None and app_module.emitter_of(plain).source == "plugin-plain"


class Reader(MachinePlugin):
    """Two plugins with a log hook; `one`'s log_of asks `two`'s through the platform, as a plugin asks another."""

    api, order = "2.2", 940
    HOOKS = (*MachinePlugin.HOOKS, "log_of")
    READ_HOOKS = ("log_of",)
    LOG_HOOKS = ("log_of",)

    def __init__(self, name, other=None):
        self.name, self.title, self.about = name, name, "a stand-in reader"
        self.other, self.read, self.refused = other, 0, None

    def present(self):
        return True

    def status(self):
        return {"present": True, "valid": True, "summary": "", "why": ""}

    def log_of(self, name):
        self.read += 1
        if self.other:
            try:
                return {"mine": [f"{self.name}: a line"], "theirs": self.app.ask(self.other, "log_of", [name])}
            except app_module.HookRefused as e:
                self.refused = e.status
        return {"mine": [f"{self.name}: a line"]}


def test_a_plugin_asking_a_log_hook_inside_the_admins_request_is_refused(folder, person, monkeypatch):
    """m2 (the review's P4): the admin's right is not handed on to what a plugin asks inside the admin's request."""
    _with_admin(person, monkeypatch, True)
    one, two = Reader("one", other="two"), Reader("two")
    app = PlatformApp(log=lambda m: None, machines={"one": one, "two": two}, assistants={})
    app.attach(one)
    app.attach(two)
    try:
        status, out = _api(app, "POST", "/api/machines/one/ask", {"hook": "log_of", "args": ["x"]})
    finally:
        app.stop()
    assert status == 200 and out["answer"] == {"mine": ["one: a line"]} and one.read == 1
    assert two.read == 0 and one.refused == 403


class Host(MachinePlugin):
    """A stand-in container plugin: a service's log, a log hook offered to other plugins (SERVICE_HOOKS), its owner
    alone answered (as ContainerHost._page_or), and a log hook of its own offered to none."""

    name, title, about, api, order = "host", "A host", "a stand-in container plugin", "2.2", 941
    HOOKS = (*MachinePlugin.HOOKS, "hosted_logs", "own_log")
    SERVICE_HOOKS = ("hosted_logs",)
    LOG_HOOKS = ("hosted_logs", "own_log")

    def __init__(self):
        self.read = 0

    def present(self):
        return True

    def status(self):
        return {"present": True, "valid": True, "summary": "", "why": ""}

    def hosted_logs(self, sid):
        from liminal_libs.apps import asking

        who = asking.asker()
        if who not in (asking.PAGE, sid.split("/")[0]):
            raise PermissionError(f"asked from its page or by its owner, not by {who}")
        self.read += 1
        return {"lines": [f"{sid}: a line"]}

    def own_log(self):
        return {"lines": ["its own"]}


class Owner(MachinePlugin):
    name, title, about, api, order = "owner", "An owner", "a stand-in service's owner", "2.2", 942
    HOOKS = (*MachinePlugin.HOOKS, "look")
    READ_HOOKS = ("look",)

    def present(self):
        return True

    def status(self):
        return {"present": True, "valid": True, "summary": "", "why": ""}

    def look(self, sid, hook="hosted_logs"):
        try:
            return self.app.ask("host", hook, [sid] if hook == "hosted_logs" else [])
        except app_module.HookRefused as e:
            return {"refused": e.status}


def test_a_services_log_is_its_owners_through_the_platform_and_the_admins_at_the_page(folder, person, monkeypatch):
    """M2 (2), Q2 (a): a log hook a plugin offers as a service (a container plugin's hosted_logs) is asked by a plugin
    through the platform, the hook itself letting the service's owner alone have it; at the page it is the admin's.
    A log hook offered to no plugin stays refused to every plugin."""
    _with_admin(person, monkeypatch, False)
    host, owner = Host(), Owner()
    app = PlatformApp(log=lambda m: None, machines={"host": host, "owner": owner}, assistants={})
    app.attach(host)
    app.attach(owner)
    try:
        assert _api(app, "POST", "/api/machines/owner/ask", {"hook": "look", "args": ["owner/web"]})[1]["answer"] == {
            "lines": ["owner/web: a line"]}
        assert host.read == 1
        status, out = _api(app, "POST", "/api/machines/owner/ask", {"hook": "look", "args": ["other/web"]})
        assert status == 200 and out["answer"] == {"refused": 502} and host.read == 1  # (not its service: its own no)
        assert _api(app, "POST", "/api/machines/owner/ask", {"hook": "look", "args": ["x", "own_log"]})[1][
            "answer"] == {"refused": 403}
        assert _api(app, "POST", "/api/machines/host/ask", {"hook": "hosted_logs", "args": ["owner/web"]})[0] == 403
        assert host.read == 1
    finally:
        app.stop()


def test_a_log_hooks_declared_as_one_string_is_that_hook(folder, person, monkeypatch):
    """m6: `LOG_HOOKS = "log_of"` (a missed comma) is that one hook, not its characters: still the admin's alone."""
    _with_admin(person, monkeypatch, False)
    loose = type("Loose", (Teller,), {"name": "loose", "LOG_HOOKS": "log_of"})()
    assert app_module.log_hooks(loose) == ("log_of",)
    app = PlatformApp(log=lambda m: None, machines={"loose": loose}, assistants={})
    app.attach(loose)
    try:
        status, out = _api(app, "POST", "/api/machines/loose/ask", {"hook": "log_of", "args": ["default"]})
    finally:
        app.stop()
    assert status == 403 and out["error"] == ADMIN_ONLY and loose.read == 0


def test_the_routes_refusal_of_a_log_hook_is_noted(folder, person, monkeypatch):
    """n3: the route's 403 is noted in who talks to whom, as ask()'s refusals are."""
    _with_admin(person, monkeypatch, False)
    app, teller = _app()
    try:
        assert _api(app, "POST", "/api/machines/teller/ask", {"hook": "log_of", "args": ["default"]})[0] == 403
    finally:
        app.stop()
    refused = [r for r in app.traffic.recent() if r["to"] == "teller" and r["what"] == "log_of: refused"]
    assert len(refused) == 1 and refused[0]["ok"] is False


class Raiser(Teller):
    name = "teller"

    def setup(self, log=print, steps=None):
        log("before the fault")
        raise RuntimeError("no room on the disk")

    def work(self, log=None):
        log.write("half a line, ")
        log.write("then its end\nand one more\r\nnot ended")
        return {"said": "written", "ok": True}


def test_a_job_that_raised_is_its_plugins_error_with_its_traceback(folder):
    """m4: a job that raised is said where it was caught, an error record of its plugin with its traceback, once."""
    raiser = Raiser()
    app = PlatformApp(log=lambda m: None, machines={"teller": raiser}, assistants={})
    app.attach(raiser)
    assert _api(app, "POST", "/api/machines/teller/setup", {})[0] == 202
    _ended(app)
    assert logbook.terminal_end()
    failed = [r for r in recs(folder) if r["msg"].startswith("setup failed:")]
    assert len(failed) == 1 and (failed[0]["source"], failed[0]["level"]) == ("plugin-teller", "error")
    assert failed[0]["msg"] == "setup failed: RuntimeError: no room on the disk"
    assert "RuntimeError: no room on the disk" in failed[0].get("exc", "") and "Traceback" in failed[0]["exc"]


def test_a_jobs_text_written_in_pieces_is_its_plugins_records_a_line_each(folder):
    """n7: text a job writes to its output (Output.write) is teed too, a record a line, the last one at its end."""
    raiser = Raiser()
    app = PlatformApp(log=lambda m: None, machines={"teller": raiser}, assistants={})
    app.attach(raiser)
    assert _api(app, "POST", "/api/machines/teller/job", {"action": "hook", "hook": "work", "args": []})[0] == 202
    assert _ended(app)["ok"] is True
    assert logbook.terminal_end()
    mine = [r["msg"] for r in recs(folder) if r["source"] == "plugin-teller" and r["level"] == "info"]
    assert mine == ["half a line, then its end", "and one more", "not ended"]


# -- M3: each leveled failure line at its level ------------------------------------------------------------------------
class Stuck(Teller):
    """A job that waits until it is let go (CANCEL_HOOKS: `work` takes a cancel and does not look at it)."""

    CANCEL_HOOKS = ("work",)

    def __init__(self):
        super().__init__()
        self.go = threading.Event()

    def setup(self, log=print, steps=None):
        self.go.wait(10)
        return [{"step": "one", "ok": True}]

    def work(self, log=None):
        self.go.wait(10)
        return {"said": "done", "ok": True}


class Stopping(MachinePlugin):
    """Not attached here: told of the stop by its app_stopping alone (how: raises, a property that raises, late)."""

    api, order = "2.2", 970

    def __init__(self, name, how):
        self.name, self.title, self.about, self.how = name, name, "a stand-in that stops badly", how
        self.go = threading.Event()

    def present(self):
        return True

    def status(self):
        return {"present": True, "valid": True, "summary": "", "why": ""}

    def __getattribute__(self, attr):
        if attr == "app_stopping" and object.__getattribute__(self, "how") == "unreadable":
            raise RuntimeError("its stop cannot be read")
        return object.__getattribute__(self, attr)

    def app_stopping(self):
        if self.how == "raises":
            raise RuntimeError("its servers would not end")
        if self.how == "late":
            self.go.wait(10)


def _v1(app, monkeypatch):
    raiser = Raiser()
    raiser_app = PlatformApp(log=lambda m: None, machines={"teller": raiser}, assistants={})
    raiser_app.attach(raiser)
    assert _api(raiser_app, "POST", "/api/machines/teller/setup", {})[0] == 202
    _ended(raiser_app)
    return ("plugin-teller", "error", "setup failed: RuntimeError: no room on the disk", "RuntimeError")


def _v2(app, monkeypatch):
    def unreadable(p, tabs=None):
        raise ValueError("its tabs cannot be read")
    monkeypatch.setattr(app, "plugin_internal", unreadable)
    assert app.internal_card(app.machines()["teller"])["internal"] is None
    return ("app-platform", "warn", "platform: what teller shares could not be read", None)


def _v3(app, monkeypatch):
    done = threading.Event()

    def stuck():
        done.set()
        raise OSError("a terminal would not close")
    monkeypatch.setattr(app_module, "TERMINAL_SWEEP_S", 0.001)
    monkeypatch.setattr(app, "_close_idle", stuck)
    app._sweep(done)
    return ("app-platform", "error", "platform: idle terminals could not be closed", "OSError")


def _v4(app, monkeypatch):
    monkeypatch.setattr(app, "terminate", lambda *a, **k: {"objects": [{"how": "failed", "name": "jobs",
                                                                       "why": "one would not end"}]})
    app.stop()
    return ("app-platform", "warn", "platform: its jobs could not be ended: one would not end", None)


def _stuck_app(action):
    stuck = Stuck()
    app = PlatformApp(log=lambda m: None, machines={"teller": stuck}, assistants={})
    app.attach(stuck)
    if action == "setup":
        assert _api(app, "POST", "/api/machines/teller/setup", {})[0] == 202
    else:
        assert _api(app, "POST", "/api/machines/teller/job", {"action": "hook", "hook": "work", "args": []})[0] == 202
    return app, stuck


def _v5(app, monkeypatch):
    other, stuck = _stuck_app("setup")
    try:
        other._wind_down(deadline=time.monotonic() + 0.05)
    finally:
        stuck.go.set()
        _ended(other)
    return ("app-platform", "warn", "platform: teller's setup runs on as the platform stops", None)


def _v6(app, monkeypatch):
    with app._lock:
        app._asking = 1
    try:
        app._wind_down(deadline=time.monotonic() + 0.05)
    finally:
        with app._lock:
            app._asking = 0
    return ("app-platform", "warn", "platform: 1 ask of its plugins still under way", None)


def _v7(app, monkeypatch):
    other, stuck = _stuck_app("job")
    try:
        other._wind_down(deadline=time.monotonic() + 0.1)
    finally:
        stuck.go.set()
        _ended(other)
    return ("app-platform", "warn", "platform: teller's work has not ended", None)


def _v8(app, monkeypatch):
    def unreadable():
        raise LookupError("the registry cannot say")
    monkeypatch.setattr(app, "machines", unreadable)
    assert app._tell_stopping() == []
    return ("app-platform", "error", "platform: its plugins could not be told that it stops", "LookupError")


def _stopping_app(how, monkeypatch):
    p = Stopping("bad", how)
    app = PlatformApp(log=lambda m: None, machines={"bad": p}, assistants={})
    return app, p


def _v9(app, monkeypatch):
    other, _ = _stopping_app("unreadable", monkeypatch)
    other._tell_stopping()
    return ("app-platform", "error", "platform: bad did not stop cleanly: RuntimeError: its stop cannot be read",
            "RuntimeError")


def _v10(app, monkeypatch):
    other, _ = _stopping_app("raises", monkeypatch)
    other._tell_stopping()
    return ("app-platform", "warn", "platform: bad did not stop cleanly: RuntimeError: its servers would not end",
            None)


def _v11(app, monkeypatch):
    other, p = _stopping_app("late", monkeypatch)
    monkeypatch.setattr(app_module, "PLUGINS_DEADLINE_S", 0.05)
    other.STOP_GRACE_S = 0.0
    try:
        other._tell_stopping()
    finally:
        p.go.set()
    return ("app-platform", "warn", "platform: bad did not stop within", None)


@pytest.mark.parametrize("site", [_v1, _v2, _v3, _v4, _v5, _v6, _v7, _v8, _v9, _v10, _v11],
                         ids=["V1-raised", "V2-shares", "V3-idle", "V4-parts", "V5-runs-on", "V6-asks", "V7-not-ended",
                              "V8-not-told", "V9-unreadable", "V10-failed", "V11-late"])
def test_each_failure_line_is_written_at_its_level(folder, monkeypatch, site):
    """M3: each line 0.43.0 leveled (app.py's `say` sites), driven through stand-ins, is a record at its level, a
    fault caught in an `except` with its traceback; put back to info, the test fails (the review's R6, undo_levels)."""
    app, _ = _app()
    source, level, words, exc = site(app, monkeypatch)
    assert logbook.terminal_end()
    got = [r for r in recs(folder) if words in r["msg"]]
    assert got, f"no record says {words!r}"
    assert {(r["source"], r["level"]) for r in got} == {(source, level)}, got
    if exc:
        assert all(exc in r.get("exc", "") and "Traceback" in r["exc"] for r in got), got
    else:
        assert all("exc" not in r for r in got), got


# -- the T43 verify's: the wraps no test caught undone (not blocking 1, its probe), and blocking 2 --------------------
class _Out:
    end = 0


class FakeTerm:
    """A stand-in terminal: no process."""

    def __init__(self, argv, title):
        self.argv, self.title, self.closed, self.output, self.seen = argv, title, False, _Out(), time.monotonic()

    @property
    def alive(self):
        return not self.closed

    def read(self, since=0, wait=0.0):
        return {"text": "", "from": 0, "offset": 0, "alive": self.alive, "title": self.title}

    def write(self, data):
        pass

    def close(self):
        self.closed = True


class Titled(MachinePlugin):
    name, title, about, api, order = "gate", "A gate", "a stand-in with a terminal", "2.2", 930
    HOOKS = (*MachinePlugin.HOOKS, "terminal")

    def present(self):
        return True

    def status(self):
        return {"present": True, "valid": True, "summary": "", "why": ""}

    def terminal(self, user=None):
        return ["a-shell-of-the-tests"]

    def terminal_title(self):
        logbook.CURRENT("probe: its terminal's title made")
        return "a title of the tests"


class Helper:
    """An assistant's stand-in: not served, its keys set, its free note said; each logs."""

    name, title, key_names = "helper", "A helper", ("HELPER_API_KEY",)

    def served(self, settings):
        logbook.CURRENT("probe: served asked")
        return False

    def keys_set(self, settings):
        logbook.CURRENT("probe: keys_set asked")
        return True

    def free_note(self, settings):
        logbook.CURRENT("probe: free_note asked")
        return "its plan has no API access (the tests')"


def _probe_lines(where) -> list:
    return sorted({(r["source"], r["msg"]) for r in recs(where) if str(r.get("msg", "")).startswith("probe:")})


def test_a_terminals_title_is_made_inside_its_plugins_emitter(folder):
    gate = Titled()
    app = PlatformApp(log=lambda m: None, machines={"gate": gate}, assistants={}, terminal=FakeTerm)
    try:
        assert app.open_terminal("gate")["title"] == "a title of the tests"
    finally:
        app.stop()
    assert logbook.terminal_end()
    assert _probe_lines(folder) == [("plugin-gate", "probe: its terminal's title made")]


def test_what_a_plugin_shares_is_read_inside_its_emitter(folder):
    gate = Titled()
    app = PlatformApp(log=lambda m: None, machines={"gate": gate}, assistants={})

    def shared(p, tabs=None):
        logbook.CURRENT("probe: what it shares read")
        return {"base": "a stand-in's"}

    app.plugin_internal = shared
    try:
        assert app.internal_card(gate)["internal"]["base"] == "a stand-in's"
    finally:
        app.stop()
    assert logbook.terminal_end()
    assert _probe_lines(folder) == [("plugin-gate", "probe: what it shares read")]


def test_an_assistants_validity_is_read_inside_its_emitter(folder):
    helper = Helper()
    app = PlatformApp(log=lambda m: None, machines={}, assistants={"helper": helper}, settings=lambda: {})
    try:
        assert app.assistant_validity(helper) == (False, "its plan has no API access (the tests')")
    finally:
        app.stop()
    assert logbook.terminal_end()
    assert _probe_lines(folder) == [("plugin-helper", "probe: free_note asked"),
                                    ("plugin-helper", "probe: keys_set asked"),
                                    ("plugin-helper", "probe: served asked")]


class Resid(MachinePlugin):
    """A stand-in whose instances(), not_for_here(), api_facts() and detach() each log a line (the verify's VP1)."""

    name, title, about, api, order = "resid", "A resid", "a stand-in", "2.2", 990

    def present(self):
        return True

    def status(self):
        logbook.CURRENT("resid: its status")
        return {"present": True, "valid": True, "summary": "", "why": ""}

    def instances(self):
        logbook.CURRENT("resid: its instances")
        return ()

    def not_for_here(self):
        logbook.CURRENT("resid: why it is not for here")
        return ""

    def api_facts(self):
        logbook.CURRENT("resid: what it learned of its APIs")
        return {}

    def detach(self):
        logbook.CURRENT("resid: it is let go")
        return super().detach()


def test_its_instances_not_for_here_api_facts_and_detach_run_inside_its_emitter(folder, monkeypatch):
    """The T43 verify's blocking 2: the reads a status and the instances make of a plugin, and its detach (the
    platform's switch turned off lets it go through liminal-libs' App.detach), are its records, not the platform's."""
    from liminal_libs.sources.apis import Api, Link

    api = Api(name="Stand-in API", maker="Stand-in", about="What the stand-in offers.", kind="rest",
              base="https://api.example.org/v1", links=(Link("Reference", "https://docs.example.org/api",
                                                             "reference"),), verified="2026-12-05")
    monkeypatch.setattr(Resid, "apis", (api,), raising=False)
    p = Resid()
    app = PlatformApp(log=lambda m: None, machines={"resid": p}, assistants={})
    app.attach(p)
    try:
        assert _api(app, "GET", "/api/machines/resid")[0] == 200
        assert _api(app, "GET", "/api/instances")[0] == 200
        with app_module._asked_by(None):
            assert app.detach("resid") is True
    finally:
        app.stop()
    assert logbook.terminal_end()
    got = sorted({(r["source"], r["msg"]) for r in recs(folder) if r["msg"].startswith("resid:")})
    assert {m for _, m in got} == {"resid: its status", "resid: its instances", "resid: why it is not for here",
                                   "resid: what it learned of its APIs", "resid: it is let go"}, got
    assert all(src == "plugin-resid" for src, _ in got), got


# -- the T43 verify's not blocking 2 and 9: a job's output, teed -------------------------------------------------------
def test_a_line_a_job_gives_by_log_is_one_record(folder):
    """n7's guard: the library's Output.__call__ writes its line through write, which tees; the line is one record."""
    logbook.terminal_start(logbook.Identity("app-platform", "app"))
    out = app_module.job_output(logbook.emitter_for("plugin-vq", kind="plugin"))
    out("a step's line")
    out.write("written text\n")
    out.finish()
    assert logbook.terminal_end()
    assert [r["msg"] for r in recs(folder) if r["source"] == "plugin-vq"] == ["a step's line", "written text"]


def test_a_line_written_in_pieces_is_held_up_to_its_bound():
    heard = []
    out = app_module.job_output(heard.append)
    piece = "x" * (app_module.TEE_HELD // 2 + 1)
    out.write(piece)
    assert heard == []
    out.write(piece)  # past TEE_HELD, no line end yet: given as it is, nothing held
    assert heard == [piece * 2] and out._tee_held == ""
    out.write("then its end\n")
    out.finish()
    assert heard == [piece * 2, "then its end"]


def test_a_blank_line_a_job_writes_is_no_record():
    heard = []
    out = app_module.job_output(heard.append)
    out.write("one\n\n  \r\ntwo\n")
    out.finish()
    assert heard == ["one", "two"]


def test_a_blank_line_a_job_logs_or_a_tail_of_spaces_is_no_record():
    """The T43 verify3's not blocking 6 (its V3P4; the O17 review's RP4): a job's other two ways gave a blank record,
    a line logged (`log("")`, `log("   ")`) and a tail of spaces held at its end (`finish`); since 0.43.1 neither does,
    as `write`'s blank lines do not. The page is shown every line as before: the records alone leave them out."""
    heard = []
    out = app_module.job_output(heard.append)
    out("")
    out("   ")
    out("a step's line")
    out.write("one\n\n  \r\n")
    out.write("   ")
    out.finish()
    assert heard == ["a step's line", "one"], heard


# -- the T43 verify3's not blocking 1 and 4 (0.43.1) -------------------------------------------------------------------
class Away(MachinePlugin):
    """Not for this machine in its own words, and its status says it does not apply: each of its calls logs a line
    (the T43 verify3's V3P2)."""

    name, title, about, api, order = "away", "An away", "a stand-in", "2.2", 991

    def present(self):
        return True

    def status(self):
        logbook.CURRENT("away: its status")
        return {"present": True, "valid": False, "applies": False, "why": "the stand-in's: not here"}

    def not_for_here(self):
        logbook.CURRENT("away: why it is not for here")
        return "it runs only on the stand-in's other machine"


def test_not_for_here_is_asked_inside_its_emitter_at_each_of_its_three_sites(folder, monkeypatch):
    """The T43 verify3's not blocking 1 (its V3P2): the platform asks a plugin's own words of why it is not for this
    machine (_own_words) at three sites, the needs judged (_judged), and machine_status twice (whether to ask its status
    again, and whether its status's `applies: False` is in its own words). Each is reached for a plugin not for here in
    its own words whose status says it does not apply, and every line it logs is its own record, so a site put back to
    needs.own_words (outside its emitter) fails here."""
    import sys

    sites = []
    real = app_module.PlatformApp._own_words

    def counted(self, p):
        sites.append(sys._getframe(1).f_lineno)
        return real(self, p)

    monkeypatch.setattr(app_module.PlatformApp, "_own_words", counted)
    p = Away()
    app = PlatformApp(log=lambda m: None, machines={"away": p}, assistants={})
    try:
        app.attach(p)
        code, answer = _api(app, "GET", "/api/machines/away")
    finally:
        app.stop()
    assert logbook.terminal_end()
    got = [(r["source"], r["msg"]) for r in recs(folder) if r["msg"].startswith("away:")]
    assert code == 200 and answer.get("state") == "unmet", answer
    assert len(set(sites)) == 3, sites  # (_judged's, and machine_status's two, each reached)
    assert sum(1 for _, m in got if m == "away: why it is not for here") >= 3, got
    assert got and all(src == "plugin-away" for src, _ in got), got


class Fresh(MachinePlugin):
    """Enabled, never attached, not valid yet (its first setup), an API declared: its status and what it learned of its
    APIs each log a line (the T43 verify3's V3P3)."""

    name, title, about, api, order = "fresh", "A fresh one", "a stand-in", "2.2", 992

    def present(self):
        return True

    def status(self):
        logbook.CURRENT("fresh: its status")
        return {"present": True, "valid": False, "summary": "not set up yet", "why": "its first setup"}

    def api_facts(self):
        logbook.CURRENT("fresh: what it learned of its APIs")
        return {}


def test_what_a_plugin_never_attached_learned_of_its_apis_names_this_platform(folder, monkeypatch):
    """The T43 verify3's not blocking 4: api_card asks a plugin's api_facts inside the emitter this platform gives it
    (_inside: `plugin-<name>`, the platform's records' app named, log_app), as it asks its status; before 0.43.1 it was
    a staticmethod whose emitter_of(p) named no app, so a plugin never attached (its own `log` not an emitter yet) gave
    its api_facts' record with none."""
    from liminal_libs.sources.apis import Api, Link

    api = Api(name="Stand-in API", maker="Stand-in", about="What the stand-in offers.", kind="rest",
              base="https://api.example.org/v1", links=(Link("Reference", "https://docs.example.org/api",
                                                             "reference"),), verified="2026-12-07")
    monkeypatch.setattr(Fresh, "apis", (api,), raising=False)
    p = Fresh()
    app = PlatformApp(log=lambda m: None, machines={"fresh": p}, assistants={})
    try:
        code, answer = _api(app, "GET", "/api/machines/fresh")
        attached = app.plugin("fresh") is not None
    finally:
        app.stop()
    assert logbook.terminal_end()
    got = sorted({(r["source"], r.get("app") or "-", r["msg"]) for r in recs(folder) if r["msg"].startswith("fresh:")})
    assert code == 200 and not attached and answer.get("apis"), answer
    assert got == [("plugin-fresh", "app-platform", "fresh: its status"),
                   ("plugin-fresh", "app-platform", "fresh: what it learned of its APIs")], got


def test_what_an_assistant_never_attached_learned_of_its_apis_names_this_platform(folder):
    """The T43 verify3's not blocking 4 at api_card's other caller (the O17 review's RP3): an AI assistant never
    attached (no key: invalid), an API declared, asked through assistant_status. Before 0.43.1 its api_facts record
    named no app ('plugin-botty', '-'), beside its keys_set and served records' `app-platform`."""
    from liminal_libs.sources.apis import Api, Link
    from liminal_libs.sources.plugin import PlatformPlugin

    declared = Api(name="Stand-in API", maker="Stand-in", about="What the stand-in offers.", kind="rest",
                   base="https://api.example.org/v1", links=(Link("Reference", "https://docs.example.org/api",
                                                                  "reference"),), verified="2026-12-07")

    class Botty(PlatformPlugin):
        KIND = "assistant"
        name, title, about, api, vendor = "botty", "A botty", "a stand-in assistant", "2.2", "Bots"
        ICON = "copilot"
        default_model = "botty-1"
        key_names = ("BOTTY_API_KEY",)
        apis = (declared,)  # (not `api`: the class's own `api` is its plugin API's version)

        def keys_set(self, settings):
            logbook.CURRENT("botty: keys_set")
            return False

        def served(self, settings):
            logbook.CURRENT("botty: served")
            return False

        def free_note(self, settings):
            return ""

        def api_facts(self):
            logbook.CURRENT("botty: what it learned of its APIs")
            return {}

    bot = Botty()
    app = PlatformApp(log=lambda m: None, machines={}, assistants={"botty": bot}, settings=lambda: object())
    try:
        a = app.assistant_status(bot)
        attached = app.plugin("botty") is not None
    finally:
        app.stop()
    assert logbook.terminal_end()
    got = sorted({(r["source"], r.get("app") or "-", r["msg"]) for r in recs(folder) if r["msg"].startswith("botty:")})
    assert not attached and a.get("apis") and a.get("state") == "invalid", a
    assert ("plugin-botty", "app-platform", "botty: what it learned of its APIs") in got, got
    assert all(src == "plugin-botty" and app_ == "app-platform" for src, app_, _ in got), got
