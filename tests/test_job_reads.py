"""0.42.2 (the user, 2026-11-27, of a job's lines and its answer: "Refuse when no one is signed in", as a terminal's
read is). GET /api/machines/{name}/job (the page's follow of its job) and GET .../setup answered any program on the
machine: the lines of a job a person began at the page (an image's pull, a plan carried out) and its answer. A status
(GET /api/machines/{name}) carried the job's last 200 lines and its answer too.

Both routes ask the login now, before anything is read, and refuse (401) unless it shows a person at the page. The
status says of a job that it runs or how it ended to everyone, and its lines and answer to its page alone (the read's
asker: test_page_draws.py). The page follows its job by GET .../job with its session's cookie, so its follow goes on
as it did: here a person (the stand-in login's cookie) begins a job and follows it to its end as the page does, part
by part, while a program is refused each read and the job runs on.

A stand-in plugin whose job is held by events (a race is tested by its order, nothing sleeps); the app asked
directly, as its server asks it: nothing is served, no port is opened, no process is started."""
from __future__ import annotations

import threading
from types import SimpleNamespace

import pytest

from liminal_libs.apps import App, EnvironmentLogin, Refused
from liminal_libs.machines import MachinePlugin

from conftest import page_script as _script
from conftest import script_part as _part

from liminal_platform.app import NOT_SHOWN, PlatformApp, Setup
from liminal_platform.routes import AT_THE_PAGE, MACHINE, ROUTES

pytestmark = pytest.mark.usefixtures("no_outside")

PROVES = callable(getattr(App, "present", None))  # liminal-libs 1.66.0: the login says whether you are there
proves = pytest.mark.skipif(not PROVES, reason="this liminal-libs has no App.present (1.66.0 has)")
REFUSED = f"A job's lines and its answer are read only from the platform's page, and {NOT_SHOWN}"
PROGRAM = SimpleNamespace(headers={})  # a program on this machine: no session's cookie


class Puller(MachinePlugin):
    """A stand-in whose job prints a line, waits until the test lets it go on, prints another and answers."""

    name, title, about, api, order = "puller", "A puller", "a stand-in with a job held by the test", "2.2", 972
    HOOKS = (*MachinePlugin.HOOKS, "pull")
    JOB_HOOKS = ("pull",)

    def __init__(self):
        self.printed, self.go = threading.Event(), threading.Event()

    def present(self):
        return True

    def status(self):
        return {"present": True, "valid": True, "summary": "", "why": ""}

    def pull(self, image, log=None):
        """An image pulled: a job."""
        log(f"pulling {image}: its token is t-123")
        self.printed.set()
        assert self.go.wait(10)
        log("pulled")
        return {"said": f"{image} pulled into the vault's folder", "ok": True}


@pytest.fixture
def at_the_page(person, monkeypatch):
    """A person is whoever carries the stand-in login's cookie, as a session's is: the headers of their browser."""
    monkeypatch.setattr(person, "shown", "cookie")
    return SimpleNamespace(headers={"Cookie": person.COOKIE})


def _app():
    puller, lines = Puller(), []
    app = PlatformApp(log=lines.append, login=EnvironmentLogin(env={}), machines={"puller": puller}, assistants={})
    app.attach(puller)
    return app, puller, lines


def _ask(app, who, method: str, path: str, body=None, query=None):
    try:
        status, data, *_ = app.api(who, method, path, query or {}, None if method == "GET" else (body or {}))
    except Refused as e:
        return e.status, {"error": e.reason}
    return status, data


def _begun(app, who, puller):
    status, job = _ask(app, who, "POST", "/api/machines/puller/job", {"action": "hook", "hook": "pull", "args": ["img"]})
    assert status == 202 and job["running"] and puller.printed.wait(10)
    return job


@proves
def test_a_jobs_lines_and_answer_are_read_by_a_person_at_the_page_and_refused_to_a_program(at_the_page):
    app, puller, lines = _app()
    try:
        _begun(app, at_the_page, puller)
        lines.clear()
        for path in ("/api/machines/puller/job", "/api/machines/puller/setup"):
            assert _ask(app, PROGRAM, "GET", path, query={"since": "0"}) == (401, {"error": REFUSED})
            assert _ask(app, None, "GET", path) == (401, {"error": REFUSED})
        assert lines == []  # nothing logged for a refusal; nothing of the job is in it
        status, got = _ask(app, at_the_page, "GET", "/api/machines/puller/job", query={"since": "0"})
        assert status == 200 and got["running"] and got["text"] == "pulling img: its token is t-123\n"
        status, got = _ask(app, at_the_page, "GET", "/api/machines/puller/setup")
        assert status == 200 and got["lines"] == ["pulling img: its token is t-123"]
        puller.go.set()
        app._setups["puller"].thread.join(10)
        # ended: its answer is its page's too, and a program is refused it as it was its lines
        assert _ask(app, PROGRAM, "GET", "/api/machines/puller/job", query={"since": "0"}) == (401, {"error": REFUSED})
        status, got = _ask(app, at_the_page, "GET", "/api/machines/puller/job", query={"since": "0"})
        assert status == 200 and not got["running"] and got["ok"] is True
        assert got["answer"] == {"said": "img pulled into the vault's folder", "ok": True}
    finally:
        puller.go.set()
        app.stop()


@proves
def test_the_page_follows_its_job_to_its_end_part_by_part_while_a_program_is_refused_each_read(at_the_page):
    """The page's own follow (platform.js pollJob): one read after the other from the offset the last one gave, each
    with the session's cookie, until the job has ended. Nothing in it changed: a job begun by the page is drawn to its
    end whatever became of the dialog that began it."""
    app, puller, lines = _app()
    try:
        job = _begun(app, at_the_page, puller)
        drawn, offset, reads = "", 0, 0
        while True:
            assert _ask(app, PROGRAM, "GET", "/api/machines/puller/job", query={"since": str(offset)})[0] == 401
            status, got = _ask(app, at_the_page, "GET", "/api/machines/puller/job", query={"since": str(offset)})
            assert status == 200 and got["startedAt"] == job["startedAt"]
            skip = max(0, offset - got["from"])
            drawn, offset, reads = drawn + got["text"][skip:], max(offset, got["offset"]), reads + 1
            if not got["running"]:
                break
            assert reads < 50, "the job never ended"
            puller.go.set()  # the test lets it go on only once the page has read its first part
            app._setups["puller"].thread.join(10)
        assert drawn.startswith("pulling img: its token is t-123\npulled\n") and reads == 2
        assert got["answer"]["said"] == "img pulled into the vault's folder"
    finally:
        puller.go.set()
        app.stop()


@proves
def test_a_refused_read_is_not_held_and_the_job_runs_on(at_the_page):
    """The page's read is held until the job prints more (?wait=). The login is asked before that: a program's read
    is refused at once, never held, and the job it would have read is not touched."""
    app, puller, lines = _app()
    try:
        _begun(app, at_the_page, puller)
        waited: list = []
        app._setups["puller"].output.wait = lambda since, seconds: waited.append((since, seconds))
        query = {"since": "999", "wait": "5"}
        assert _ask(app, PROGRAM, "GET", "/api/machines/puller/job", query=query) == (401, {"error": REFUSED})
        assert waited == [] and app._setups["puller"].running
        assert _ask(app, at_the_page, "GET", "/api/machines/puller/job", query=query)[0] == 200 and len(waited) == 1
    finally:
        puller.go.set()
        app.stop()


@proves
def test_a_status_says_of_a_job_that_it_runs_to_everyone_and_its_lines_to_its_page_alone(at_the_page):
    app, puller, lines = _app()
    try:
        _begun(app, at_the_page, puller)
        status, theirs = _ask(app, PROGRAM, "GET", "/api/machines/puller")
        assert status == 200 and set(theirs["setup"]) == {*Setup.STATE, "hook"}
        assert theirs["setup"]["running"] is True and theirs["setup"]["action"] == "pull"
        assert "t-123" not in repr(theirs["setup"])
        status, mine = _ask(app, at_the_page, "GET", "/api/machines/puller")
        assert mine["setup"]["lines"] == ["pulling img: its token is t-123"] and mine["setup"]["running"] is True
        puller.go.set()
        app._setups["puller"].thread.join(10)
        theirs = _ask(app, PROGRAM, "GET", "/api/machines/puller")[1]["setup"]
        assert theirs["running"] is False and theirs["ok"] is True  # how it ended, for the page of anyone to draw
        assert "answer" not in theirs and "lines" not in theirs and "done" not in theirs and "error" not in theirs
        assert _ask(app, PROGRAM, "GET", "/api/machines")[1]["machines"][0]["setup"] == theirs  # every status alike
        assert _ask(app, PROGRAM, "GET", "/api/status")[1]["machines"]["puller"]["setup"] == theirs
        mine = _ask(app, at_the_page, "GET", "/api/machines/puller")[1]["setup"]
        assert mine["answer"]["said"] == "img pulled into the vault's folder" and mine["lines"][-1] == "pulled"
        assert app.machine_status(puller)["setup"] == theirs  # read by the platform's own code, naming no one
    finally:
        puller.go.set()
        app.stop()


def test_the_routes_table_says_the_two_reads_are_the_pages():
    rows = {(method, path): (words, *rest) for method, path, words, *rest in ROUTES}
    for path in (MACHINE + "/job", MACHINE + "/setup"):
        words, kind, who = rows[("GET", path)]
        assert words.endswith(AT_THE_PAGE) and (kind, who) == ("stream", "page"), path


def test_the_page_follows_with_its_session_and_does_not_follow_again_a_job_it_was_refused():
    """The script, by its text (no browser here). Every request of the page carries the browser's cookies, the job's
    reads too, and a job begun in a dialog is followed by the panel, not by the dialog: closed first, then followed.
    A read refused for the login (signed out meanwhile) says so in the panel, asks the login at once, and marks the
    job so that a status that still says it runs does not start the follow again (each try would be refused, and a
    setup's end draws the page again: a loop)."""
    js = _script()
    assert "credentials: 'same-origin' }); }" in _part(js, "async function api(method, path, body) {", "\n  }")
    poll = _part(js, "async function pollJob(name)", "async function cancelJob(name)")
    assert "const got = await api('GET', `api/machines/${enc(name)}/job?since=${j.offset}&wait=2`);" in poll
    assert "if (e.status === 401) { j.unread = true; if (trays.length) keepSignedIn(0); }" in poll
    assert poll.index("j.running = false;") < poll.index("j.unread = true;") < poll.index("syncJob(name);")
    follow = _part(js, "const followJobs = () =>", "\n")
    assert "!(jobs[m.name] && (jobs[m.name].running || jobs[m.name].unread))" in follow
    assert "if (j.unread) return 'not followed here';" in _part(js, "function jobState(j)", "\n  }")
    # a dialog that begins a job closes, and the panel follows it: by its form, and after its last plan is approved
    for start in ("async function send() {", "async function planThen(d) {"):
        part = _part(js, start, "\n  }")
        assert part.index("if (el && el.open) el.close();") < part.index("follow(d.name, 'hook', [], what,")
    # the status's own job is read for whether it runs alone: never for its lines, which the follow reads
    assert "m.setup.lines" not in js and "setup.answer" not in js
