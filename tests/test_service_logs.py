"""0.42.2 with liminal-libs 1.111.0 (the review's finding a). A container plugin's hosted_logs (a service's log: what its
software prints, Jenkins its unlock password) was a declared read, so POST /api/machines/{name}/ask handed it to any
program on this machine. The library declares it no read any more, so the platform's closed default asks its login for
it as for every hook but a declared read: refused (401) for no one, asked as the page for a person signed in there.
Nothing of the platform changed for it: this holds the library's fix at the platform's door. 0.43.0 with liminal-libs
1.118.0 (the T43 review's M2, Q2 (a)): it is a LOG_HOOK too, so at the page it is the admin's alone (403 for any other
person signed in there). Since 0.44.0 the engine guard can refuse even a read before the page check.

The library's stand-in container plugin on a FakeDocker; the app asked directly, as its server asks it: nothing is
served, no port is opened, no process is started (conftest's no_outside fails a test that does)."""
from __future__ import annotations

import re

import pytest

from liminal_libs import __version__ as LIBRARY
from liminal_libs.apps import asking
from liminal_libs.machines import containers as C
from liminal_libs.machines import standins

from conftest import api_answer as _api

from liminal_platform.app import ADMIN_ONLY, NOT_SHOWN, PlatformApp, person_alone

# told by the library's version, not by the fix itself, so a 1.111.0 with the fix taken out fails here
FIXED = tuple(int(x) for x in re.findall(r"\d+", LIBRARY)[:3]) >= (1, 111, 0)
pytestmark = [pytest.mark.usefixtures("no_outside"),
              pytest.mark.skipif(not FIXED, reason=f"liminal-libs {LIBRARY} declares hosted_logs a read (1.111.0 "
                                                   "does not)")]


class Host(standins.StandInHost):
    """The stand-in container plugin, noting who asked for a service's log."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.asked: list = []

    def hosted_logs(self, sid, part="", lines=100):
        self.asked.append(asking.asker())
        return super().hosted_logs(sid, part, lines)


def _app(tmp_path):
    out = standins.Outside(sleep=lambda s: None, health=lambda h, p, path: True, platform="windows::TEST",
                           folder=tmp_path)
    host = Host({"wsl-ubuntu": (standins.target(wsl=""), standins.FakeDocker())}, outside=out)
    app = PlatformApp(log=lambda m: None, machines={host.name: host}, assistants={})
    app.attach(host)
    return app, host


def test_a_services_log_is_asked_only_from_the_page_a_person_is_signed_in_at(tmp_path, monkeypatch):
    app, host = _app(tmp_path)
    try:
        assert person_alone(host, C.HOSTED_LOGS) and not person_alone(host, C.HOSTING)
        ask = {"hook": C.HOSTED_LOGS, "args": ["jenkins/ci"]}
        for said in (False, None):  # a program on this machine, a browser not signed in; a platform with no login
            with monkeypatch.context() as patch:
                path = f"/api/machines/{host.name}/ask"
                patch.setattr(app, "present", lambda handler, *a, **kw: said)
                assert _api(app, "POST", path, ask)[0] == 403
                assert _api(app, "POST", path, {"hook": C.HOSTING, "args": []})[0] == 403
                # Engine proof alone cannot replace the independent page proof for a log hook.
                patch.setattr(app, "present", lambda handler, *a, **kw: True if kw.get("flags") else said)
                status, got = _api(app, "POST", path, ask)
                assert status == 401
                assert got["words"] == f"{host.title}'s hosted_logs is asked only from its page, and {NOT_SHOWN}"
                assert host.asked == []  # never reached
                assert _api(app, "POST", path, {"hook": C.HOSTING, "args": []})[0] == 200
        app.is_admin = lambda handler: False
        status, got = _api(app, "POST", f"/api/machines/{host.name}/ask", ask)
        assert (status, got) == (403, {"error": ADMIN_ONLY, "admin": False}) and host.asked == []
        app.is_admin = lambda handler: True  # the admin there: the hook itself answers it, as the page
        status, got = _api(app, "POST", f"/api/machines/{host.name}/ask", ask)
        assert status not in (401, 403) and host.asked == [asking.PAGE]
    finally:
        app.stop()
