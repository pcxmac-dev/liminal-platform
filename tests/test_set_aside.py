"""0.42.7 with liminal-libs 1.116.5 (T37d; the T37c review's m5). A failed update whose new container's log cannot be
kept sets that container aside, stopped, with its log (…-failed-<UTC>), and the service runs the one before. They piled
up unseen: the platform's page showed none of them, and only a Remove… of the whole service took them away. The
library now lists them on the service plugin's page (its Set aside table: the service, the container, when, its state)
with a Remove… of each alone, and notes them beside the service's state on its container plugin's page. The page draws
both as it draws every plugin's tables and forms: nothing of the platform's own page changed for it. This holds them
at the platform's door: GET /api/machines/{name} gives the table and the form, and the Remove… (service_change
remove_aside) requires a signed-in admin on the page. The engine guard runs before the page check. The admin
receives the container plugin's plan to approve, as for every service change.

The library's stand-ins: a service plugin on its ContainedService base installed through servicestandins.ServiceWorld,
then held by the platform; nothing is served, no port is opened, no process is started (conftest's no_outside)."""
from __future__ import annotations

import copy
import re
import secrets
import time

import pytest

from liminal_libs import __version__ as LIBRARY
from liminal_libs.machines import containers as C

from conftest import api_answer as _api

from liminal_platform.app import PlatformApp

# told by the library's version, not by the change itself, so a 1.116.5 with the change taken out fails here
SHOWN = tuple(int(x) for x in re.findall(r"\d+", LIBRARY)[:3]) >= (1, 116, 5)
pytestmark = [pytest.mark.usefixtures("no_outside"),
              pytest.mark.skipif(not SHOWN, reason=f"liminal-libs {LIBRARY} shows no container set aside (1.116.5 "
                                                   "does)")]
SID, STAMP = "jenkins/ci", "20261204T203056Z"


def _service():
    """A service plugin on the library's ContainedService base: the interface's tests' Jenkins recipe."""
    from liminal_libs.machines.containedservice import ContainedService, Pace
    from liminal_libs.machines.containers import ServiceSpec

    class Clock:
        def __init__(self):
            self.now = 0.0

        def __call__(self):
            return self.now

        def sleep(self, s):
            self.now += s
            time.sleep(0.002)

    class Svc(ContainedService):
        name, title, about, api, order = "jenkins", "Jenkins", "a stand-in service plugin", "2.2", 994

        def __init__(self):
            clock = Clock()
            ContainedService.__init__(self, Pace(clock=clock, sleep=clock.sleep))

        def present(self) -> bool:
            return True

        def status(self) -> dict:
            return {"present": True, "valid": self.service_valid(), "summary": "", **self.service_status()}

        def spec_for(self, system, name, options):
            part = {"name": "controller",
                    "image": {"ref": "docker.io/jenkins/jenkins:2.528.2-lts-jdk21", "digest": "sha256:" + "a" * 64,
                              "system": "linux", "platforms": ["linux/amd64"], "size": 300_000_000, "licence": "MIT",
                              "tar": True},
                    "ports": [{"name": "web", "container": 8080, "host": 8080, "lan": False, "about": "its pages"}],
                    "volumes": [{"name": "home", "path": "/var/jenkins_home", "holds": "its jobs", "owner": 1000}],
                    "env": {}, "secrets": [], "seeds": [], "readable": [], "memory": 2 << 30,
                    "health": {"port": "web", "path": "/login", "ready_s": 30}}
            return ServiceSpec.of({"owner": "jenkins", "name": name, "title": "Jenkins", "system": "linux",
                                   "parts": [part]})

        def ready(self, hosted):
            return True, ""

        def lan_ready(self, hosted):
            return True, ""

        def after(self, action, hosted, line):
            return []
    return Svc()


@pytest.fixture
def held(tmp_path):
    """Jenkins installed through the library's ServiceWorld, a container of it set aside; then its plugins held by the
    platform (the same login)."""
    from liminal_libs.machines.servicestandins import ServiceWorld

    svc = _service()
    world = ServiceWorld(svc, folder=tmp_path)
    app = PlatformApp(log=lambda m: None, login=world.login, machines={world.host.name: world.host, svc.name: svc},
                      assistants={})
    with app.authorize_hook(None, svc, "service_install"):
        assert world.install("ci", "no", "no", 2048, 8080)["ok"]
    current = C.container_name(SID, "controller")
    aside = C.failed_name(SID, "controller", STAMP)
    world.fake.containers[aside] = {**copy.deepcopy(world.fake.containers[current]), "name": aside,
                                    "id": secrets.token_hex(32), "state": "exited", "exit": 1}
    for p in (world.host, svc):
        app.attach(p)
    world.host.forget_targets()
    svc._forget_hosts()
    try:
        yield app, world, svc, aside
    finally:
        app.stop()


def test_the_service_plugins_page_lists_what_is_set_aside_with_a_remove_of_each(held):
    app, world, svc, aside = held
    status, got = _api(app, "GET", f"/api/machines/{svc.name}")
    assert status == 200
    page = got.get("status") or got
    table = next(t for t in page["tables"] if t["title"] == "Set aside")
    (row,) = table["rows"]
    assert row[1]["text"] == aside and row[2] == STAMP and row[3]["text"] == "exited"
    assert row[4] == {"form": "remove_aside", "title": "Remove…", "values": {"name": "ci", "choice": aside},
                      "label": f"Remove {aside}"}
    form = next(f for f in page["forms"] if f["id"] == "remove_aside")
    assert form["hook"] == "service_change" and form["confirm"]["danger"] is True
    status, got = _api(app, "GET", f"/api/machines/{world.host.name}")
    rows = next(t for t in (got.get("status") or got)["tables"] if t["title"] == "Liminal's services")["rows"]
    assert f"1 set aside by a failed update, each with its log ({aside})" in rows[0][2]["sub"]


def test_removing_one_alone_is_the_pages_and_answers_its_plan_to_approve(held, monkeypatch):
    app, world, svc, aside = held
    ask = {"hook": "service_change", "args": ["remove_aside", "ci", aside]}
    for said in (False, None):  # a program on this machine, a browser not signed in; a platform with no login
        with monkeypatch.context() as patch:
            patch.setattr(app, "present", lambda handler, *a, **kw: said)
            status, _got = _api(app, "POST", f"/api/machines/{svc.name}/ask", ask)
            assert status == 403
            # Even after a successful engine check, loss of page presence refuses the change.
            patch.setattr(app, "present", lambda handler, *a, **kw: True if kw.get("flags") else said)
            assert _api(app, "POST", f"/api/machines/{svc.name}/ask", ask)[0] == 401
    status, got = _api(app, "POST", f"/api/machines/{svc.name}/ask", ask)
    assert status == 200, got
    answer = got.get("answer", got)
    assert answer["approve"] == [{"plugin": world.host.name, "plan": answer["plan"]}] and aside in answer["title"]
    assert aside in world.fake.containers  # nothing removed before its plan is approved and carried out
