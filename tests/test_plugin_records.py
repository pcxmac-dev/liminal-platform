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

Stand-ins: a plugin, the login (conftest's PersonLogin, and an admin's here); nothing is served, no port is opened, no
process is started (conftest's no_outside). Every folder is the test's own; the process's Terminal is ended after each
test."""
from __future__ import annotations

import json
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
    monkeypatch.setenv("LIMINAL_LOG_LEVELS", "*=info,plugin-teller=debug")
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
