"""The command line: status, one machine's status, setup and a command, through a stand-in registry."""
from __future__ import annotations

import pytest

from liminal_libs import deployment
from liminal_libs.apps import asking
from liminal_libs.machines import MachinePlugin
from liminal_platform import cli
from liminal_platform.app import PlatformApp

from conftest import Box


def test_status_and_a_machine_from_the_command_line(monkeypatch, capsys):
    box = Box()
    monkeypatch.setattr(cli, "_app", lambda log=print: PlatformApp(log=lambda m: None, machines={"box": box}))
    assert cli.main(["status"]) == 0
    out = capsys.readouterr().out
    assert "cpus" in out and "box: A box; present; Docker inside running (28.1.1)" in out and "instance box: the box (box docker)" in out
    assert cli.main(["machine", "box", "status"]) == 0 and '"present": true' in capsys.readouterr().out
    assert cli.main(["machine", "box", "setup", "docker", "engine"]) == 0 and box.setups[-1] == ["docker", "engine"]
    assert "box: docker: ok" in capsys.readouterr().out
    assert cli.main(["machine", "box", "run", "--", "ls", "/"]) == 0 and capsys.readouterr().out == "ran ls /\n"
    assert cli.main(["machine", "box", "run"]) == 2
    assert cli.main(["machine", "box", "instances"]) == 0 and '"name": "box"' in capsys.readouterr().out
    assert cli.main(["machine", "nothing", "status"]) == 2 and "no machine plugin named" in capsys.readouterr().err


def test_the_command_lines_status_reads_the_stand_in_processor(monkeypatch, capsys):
    """0.43.1 (the O17 review's 3): `status` reads this machine's facts, whose
    processor's name is Python's platform.processor(), a `uname -p` started on Linux. Every test stands it in
    (conftest's stand_in_processor, autouse), so the status prints the stand-in's facts and nothing is started."""
    import platform as py_platform

    from conftest import PROCESSOR

    assert py_platform.processor() == PROCESSOR
    assert cli.facts()["processor"] == PROCESSOR
    monkeypatch.setattr(cli, "_app", lambda log=print: PlatformApp(log=lambda m: None, machines={}))
    assert cli.main(["status"]) == 0 and "cpus" in capsys.readouterr().out


def test_a_machine_disabled_and_enabled_from_the_command_line(monkeypatch, capsys):
    box = Box()
    monkeypatch.setattr(cli, "_app", lambda log=print: PlatformApp(log=lambda m: None, machines={"box": box}))
    assert cli.main(["machine", "box", "disable"]) == 0 and capsys.readouterr().out == "box: disabled\n"
    assert cli.main(["status"]) == 0 and "box: A box; disabled" in capsys.readouterr().out
    assert cli.main(["machine", "box", "setup"]) == 2 and "box is disabled" in capsys.readouterr().err and box.setups == []
    assert cli.main(["machine", "box", "enable"]) == 0 and capsys.readouterr().out == "box: enabled\n"
    assert cli.main(["status"]) == 0 and "box: A box; present" in capsys.readouterr().out


def test_the_command_line_asks_each_status_as_the_page_draws_it(monkeypatch, capsys):
    """0.42.3 (Monday list item 7): the status the command line prints is what the page draws of each plugin, so it is
    asked as the page (asking.PAGE), though the shell names no one: a plugin answers no one without what is its page's
    (the eBPF plugin's status naming no one starts no read, and `status` said "not present" for it). The asker before
    is put back after."""
    asked = []

    class Noting(Box):
        def status(self) -> dict:
            asked.append(asking.asker())
            return super().status()

    box = Noting()
    monkeypatch.setattr(cli, "_app", lambda log=print: PlatformApp(log=lambda m: None, machines={"box": box}))
    with asking.asking(None):
        assert cli.main(["status"]) == 0 and "box: A box; present" in capsys.readouterr().out
        assert asked and set(asked) == {asking.PAGE} and asking.asker() is None
        del asked[:]
        assert cli.main(["machine", "box", "status"]) == 0 and '"present": true' in capsys.readouterr().out
        assert asked and set(asked) == {asking.PAGE} and asking.asker() is None


class Linuxy(Box):
    name, title = "linuxy", "Linuxy"
    NEEDS = (("kernel", "linux", "required", "its Linux programs"),)


def test_a_machine_whose_needs_are_unmet_is_said_and_asked_nothing(monkeypatch, capsys):
    """0.40.0: the status says a plugin's needs in the page's words, and its setup is refused before it is asked."""
    from liminal_libs import facts, needs_machines

    facts.use(needs_machines.reader("this-pc"))  # Windows: a Linux plugin is not for this machine
    box = Linuxy()
    monkeypatch.setattr(cli, "_app", lambda log=print: PlatformApp(log=lambda m: None, machines={"linuxy": box}))
    assert cli.main(["status"]) == 0
    assert "linuxy: Linuxy; not for this machine: " in capsys.readouterr().out
    assert cli.main(["machine", "linuxy", "setup"]) == 2 and "linuxy is not for this machine" in capsys.readouterr().err
    assert box.setups == []


def test_serve_checks_deployment_before_plugins_and_skips_host_services(monkeypatch):
    seen = []

    def attach(log, once):
        seen.append(("attach", deployment.hosted(), once))
        return app

    app = PlatformApp(log=lambda line: None, machines={}, assistants={}, once=True)
    monkeypatch.setenv("LIMINAL_DEPLOYMENT", "hosted")  # libs 1.121.1: unset is desktop (the user's rule)
    monkeypatch.setattr(cli, "_app", attach)
    monkeypatch.setattr(cli, "Logger", lambda *a, **kw: app.log)
    monkeypatch.setattr(cli, "end_on_signals", lambda ending: None)
    monkeypatch.setattr(cli, "serve_databases", lambda app: seen.append("node"))
    monkeypatch.setattr(app, "serve", lambda port, **kw: seen.append(("serve", kw["open_browser"])))
    assert cli.main(["serve"]) == 0
    assert seen == [("attach", True, False), ("serve", False)]


@pytest.mark.parametrize("shown", [False, True])
def test_shell_and_page_are_no_admin_proof(monkeypatch, person, shown, capsys):
    """Neither an absent session nor a signed-in non-admin can ask even from a page context."""
    class Private(Box):
        name = "private"
        ROOT_HOOKS = ("status",)
        ENGINE_HOOKS = ("instances",)

        def status(self):
            pytest.fail("privileged status read")

        def instances(self):
            pytest.fail("privileged instance read")

    monkeypatch.setattr(person, "shown", shown)
    monkeypatch.setattr(person, "is_admin", lambda self, s: False)
    # The CLI also guards a plugin which forgot to declare its own setup/run requirement.
    monkeypatch.setattr(MachinePlugin, "SPAWNS_USER_PROGRAM_HOOKS", ())
    box = Box()
    app = PlatformApp(log=lambda line: None, machines={"box": box, "private": Private()}, assistants={}, once=True)
    monkeypatch.setattr(cli, "_app", lambda log: app)
    with asking.asking(asking.PAGE):
        assert cli.main(["machine", "box", "setup"]) == 2
        assert cli.main(["machine", "box", "run", "--", "example"]) == 2
        assert box.setups == box.ran == []
        for action in ("status", "instances", "disable"):
            assert cli.main(["machine", "private", action]) == 2
        assert app.enabled("private")
        assert cli.main(["status"]) == 0
        out = capsys.readouterr().out
        assert "private" not in out and "box: A box; present" in out
        monkeypatch.setattr(app, "_disabled", {"private"})
        assert cli.main(["status"]) == 0
        assert "private" not in capsys.readouterr().out


def test_even_an_admin_cannot_run_hosted_commands(monkeypatch, capsys):
    box = Box()
    monkeypatch.setattr(deployment, "_mode", "hosted")
    app = PlatformApp(log=lambda line: None, machines={"box": box}, assistants={}, once=True)
    monkeypatch.setattr(cli, "_app", lambda log: app)
    assert cli.main(["machine", "box", "run", "--", "example"]) == 2
    assert cli.main(["machine", "box", "setup"]) == 2
    assert box.setups == box.ran == []
    assert cli.main(["status"]) == 0
    out = capsys.readouterr().out
    assert "cpus" not in out and "docker on this machine" not in out
