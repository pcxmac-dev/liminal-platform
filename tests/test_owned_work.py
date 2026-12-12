"""D61. Exercise ownership through Platform routes, with Login and the shell in memory."""
from __future__ import annotations

import json
import time
from types import SimpleNamespace

import pytest

from liminal_libs.apps import Refused, as_user
from liminal_platform.app import PlatformApp

from conftest import Box, PersonLogin
from test_app import FakeTerminal


class Sessions(PersonLogin):
    """Only Login knows which browser carries which session."""

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        self._sessions.clear()
        self.browsers = {}

    def sign_in(self, name, remote=None):
        browser = object()
        with self._lock:
            key = str(len(self.browsers))
            self.browsers[browser] = key
            self._sessions[key] = SimpleNamespace(token=key, user=SimpleNamespace(name=name), remote=remote,
                                                  last=time.monotonic())
        return browser

    def session(self, handler):
        with self._lock:
            return self._sessions.get(self.browsers.get(handler))

    def is_admin(self, session):
        return session.remote is None

    def user_id(self, session):
        if session.remote is None:
            return super().user_id(session)
        account = session.user.name.rpartition("@")[0]
        return json.dumps([self.scope.url, "platform", "remote", session.remote, account], separators=(",", ":"))

    def sign_out(self, browser):
        with self._lock:
            session = self._sessions.pop(self.browsers[browser])
        self.on_session_end(self.user_id(session))


class PersonalBox(Box):
    HOOKS = (*Box.HOOKS, "terminal", "watch")
    JOB_HOOKS = CANCEL_HOOKS = ("watch",)

    def terminal(self):
        return ["stand-in"]

    def watch(self, label, log):
        log(label)
        assert log.wait_cancelled(20)
        log("late write")
        return {"said": label}


@pytest.fixture
def platform(monkeypatch):
    monkeypatch.setattr(PlatformApp, "LOGIN_CLASS", Sessions)
    terms = []

    def terminal(argv, title):
        terms.append(FakeTerminal(argv, title))
        return terms[-1]

    app = PlatformApp(log=lambda line: None, machines={"box": PersonalBox()}, assistants={}, terminal=terminal)
    try:
        yield app, app.login_object(), terms
    finally:
        app.stop()


def request(app, browser, path="", body=None, *, query=None, expected=200):
    route = path if path.startswith("/") else "/api/machines/box" + ("/" + path if path else "")
    try:
        code, data, *_ = app.api(browser, "GET" if body is None else "POST", route, query or {}, body)
    except Refused as e:
        code, data = e.status, {"error": e.reason}
    assert code == expected, data
    return data


def begin(app, browser, label):
    request(app, browser, "terminal", {})
    request(app, browser, "terminal/input", {"data": label})
    request(app, browser, "job", {"action": "hook", "hook": "watch", "args": [label]}, expected=202)
    job = app._work(browser).job("box")
    assert job.output.wait(0, 5) and job.running and job.cancels
    return job


def test_other_admin_cannot_select_owner_or_see_personal_status(platform):
    app, login, terms = platform
    a, b = login.sign_in("first"), login.sign_in("second")
    job = begin(app, a, "first private output")
    s = login.session(a)
    uid = login.user_id(s)
    forged = {"owner": uid, "uid": uid, "user": s.user.name, "token": s.token, "admin": True}
    for path in ("terminal", "job", "setup"):
        request(app, b, path, query=forged, expected=404)
    request(app, b, "terminal/input", {**forged, "data": "unexpected"}, expected=404)
    request(app, b, "terminal/close", forged, expected=404)
    request(app, b, "job/cancel", {**forged, "startedAt": job.started}, expected=404)
    assert not job.cancelling and terms[0].alive and terms[0].typed == "first private output"
    assert request(app, a)["setup"]["lines"] == ["first private output"]
    for status in (request(app, b, query=forged), request(app, b, "/api/machines")["machines"][0],
                   request(app, b, "/api/status")["machines"]["box"]):
        assert status["setup"] is None and status["terminal"] == {"open": False}
        assert "first private output" not in repr(status)


def test_same_name_work_coexists_and_sign_out_revokes_only_its_owner(platform):
    app, login, terms = platform
    a, b = login.sign_in("first"), login.sign_in("second")
    first, second = begin(app, a, "one"), begin(app, b, "two")
    old = app._work(a)
    assert first is not second and first.running and second.running
    assert [term.typed for term in terms] == ["one", "two"]
    # A second authenticated session for the same user sees the same work, despite its different token.
    for browser, label in ((a, "one"), (b, "two"), (login.sign_in("first"), "one")):
        assert request(app, browser, "terminal")["text"].endswith(label)
        assert request(app, browser, "job")["text"] == label + "\n"
        status = request(app, browser)
        assert status["terminal"]["open"] and status["setup"]["lines"] == [label]
    login.sign_out(a)
    first.thread.join(5)
    assert not first.running and first.cancelling and terms[0].closed
    assert first.output.text == terms[0].output.text == ""
    assert not second.cancelling and second.running and terms[1].alive
    assert request(app, b, "terminal")["text"].endswith("two")
    assert request(app, b, "job")["text"] == "two\n"
    again = login.sign_in("first")
    for path in ("terminal", "job"):
        request(app, again, path, expected=404)
    with pytest.raises(PermissionError):
        old.job("box")


def test_binding_holds_login_lock_and_never_gives_remote_admin(platform, monkeypatch):
    app, login, _ = platform
    local = login.sign_in("same")
    remote = login.sign_in("same@elsewhere.invalid", "https://elsewhere.invalid")
    bind, seen = app.work.for_user, []

    def observe(user, *, is_admin=False, owner=None):
        assert login._lock.locked() and owner is None
        seen.append((user, is_admin))
        return bind(user, is_admin=is_admin, owner=owner)

    monkeypatch.setattr(app.work, "for_user", observe)
    # Even a mistaken admin answer cannot grant a remote session the local user's work.
    monkeypatch.setattr(login, "is_admin", lambda s: True)
    app._work(local)
    app._work(remote)
    assert seen == [(login.user_id(login.session(local)), True), (login.user_id(login.session(remote)), False)]
    begin(app, local, "local only")
    request(app, remote, "job", expected=404)
    monkeypatch.setattr(app.machine("box"), "terminal", lambda: pytest.fail("remote reached terminal hook"))
    request(app, remote, "terminal", {}, expected=403)


@pytest.mark.parametrize("expired", [True, False], ids=["expired", "replaced"])
def test_stale_session_is_rejected_before_binding(platform, monkeypatch, expired):
    app, login, _ = platform
    browser = login.sign_in("first")
    session = login.session(browser)
    with login._lock:
        if expired:
            session.last -= login.session_seconds + 1
        else:
            login._sessions[session.token] = SimpleNamespace(**vars(session))
    # Lookup started before expiry or replacement with a new session carrying the same token.
    monkeypatch.setattr(login, "session", lambda handler: session)
    monkeypatch.setattr(app.work, "for_user", lambda *a, **kw: pytest.fail("bound stale session"))
    request(app, browser, "job", expected=403)


def test_a_second_live_session_cannot_reuse_the_request_vault(platform):
    app, login, _ = platform
    a, b = login.sign_in("first"), login.sign_in("second")
    begin(app, b, "second only")
    with as_user(SimpleNamespace(session=login.session(a))):
        request(app, b, "job", expected=403)
        request(app, b, "terminal", expected=403)


def test_personal_work_requires_a_valid_identity(platform):
    app, login, _ = platform
    for browser in (login.sign_in("  "), login.sign_in("first", "")):
        request(app, browser, "job", expected=403)


@pytest.mark.parametrize("missing", ["on_session_end", "user_id"])
def test_personal_work_requires_login_to_support_revocation(platform, monkeypatch, missing):
    app, login, _ = platform
    monkeypatch.setattr(login, missing, None)
    request(app, login.sign_in("second"), "job", expected=403)
