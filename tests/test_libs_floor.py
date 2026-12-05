"""0.42.7 (T37d; the T37d verify's S19): the platform's floor on liminal-libs is the one that shows the containers a
failed update set aside (1.116.5), as tests/test_set_aside.py reads them. Read from pyproject.toml itself, so it holds
whatever library this run has (test_set_aside.py is skipped beside an older one): undone (the floor it had, 1.116.1),
an install beside a library that shows none of them is let through."""
from __future__ import annotations

import re
import tomllib
from pathlib import Path


def test_its_library_floor_is_the_one_that_shows_what_is_set_aside():
    project = tomllib.loads((Path(__file__).resolve().parents[1] / "pyproject.toml").read_text(encoding="utf-8"))
    (floor,) = [d for d in project["project"]["dependencies"] if d.startswith("liminal-libs")]
    got = tuple(int(x) for x in re.search(r">=\s*([\d.]+)", floor).group(1).split("."))
    assert got >= (1, 116, 5), floor
