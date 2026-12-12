"""The dependency declaration must provide the deployment gates and WorkRegistry."""
from __future__ import annotations

import re
import tomllib
from pathlib import Path


def test_its_library_floor_includes_the_deployment_and_work_guards():
    project = tomllib.loads((Path(__file__).resolve().parents[1] / "pyproject.toml").read_text(encoding="utf-8"))
    (floor,) = [d for d in project["project"]["dependencies"] if d.startswith("liminal-libs")]
    got = tuple(int(x) for x in re.search(r">=\s*([\d.]+)", floor).group(1).split("."))
    assert got >= (1, 121, 0), floor
