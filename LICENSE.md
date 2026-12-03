# Licence requirements: liminal-platform

## This repository's code

Everything in this repository is Liminal's own code, released under the **BSD Zero Clause License (0BSD)**. The full
text is in [LICENSE](LICENSE). You may use, copy, modify and distribute it for any purpose, with or without a fee, and
nothing is asked of you in return: no notice to keep, no credit to give, no conditions. It comes with no warranty.

The copyright holder (the Liminal authors, pcxmac-dev) may release *future* versions under a stricter licence if that is
ever needed. Every version already released stays 0BSD: a copy you have under 0BSD stays yours under 0BSD.
Contributions from outside are accepted only under 0BSD terms that keep that freedom: by offering one, you license it
under 0BSD, so it can go on with the code whatever licence a later version takes.

## Third-party parts in this repository

None. Every file here is Liminal's own, including the page's scripts (`static/platform.js`, `static/terminal.js`,
written here, no libraries). The plug-ins' icons are drawn in liminal-libs' `icons.js`; the makers' marks among them
are covered in liminal-libs' LICENSE.md.

## Dependencies (installed, not included)

None of these is in this repository: pip installs them.

- **liminal-libs** (>=1.103.0): Liminal's own library (pcxmac-dev/liminal-libs), 0BSD under the same decision (D21).
  It brings pandas, numpy, requests, plotly, tzdata, exchange_calendars, duckdb and pymongo and a few third-party files,
  all listed in its own LICENSE.md. Among them is **certifi** (through requests), whose CA bundle is **MPL-2.0**, a
  file-level copyleft: unchanged it only needs its notice kept; a changed copy of its files would have to be offered
  under MPL-2.0.
- Tests only (`dev` extra): **pytest** (MIT).

All of these are notice-only apart from certifi as said: installing and using them asks nothing of you, and whoever
redistributes them keeps their licence and notice files with them.

CI only: `.github/workflows/ci.yml` runs GitHub's `actions/checkout` and `actions/setup-python` on GitHub's runners.

## Software and services it drives

Separate programs and services the user installs and whose terms the user accepts. Liminal does not ship, bundle or
re-publish any of them, so their licences put no duty on Liminal or on anyone who copies this repository; duties such as
a GPL source offer fall on whoever redistributes them.

- **Docker's command line and Docker Engine** (Apache-2.0); **Docker Desktop**, if the user runs it, under Docker's
  subscription terms (free for personal use, education, non-commercial open source and small businesses; paid
  otherwise), which bind that user.
- **WSL** (`wsl.exe`; MIT since 2025) and the Linux distributions in it (each distribution's own mixed licences).
- **Git** (GPL-2.0-only), **Subversion** (Apache-2.0) and **Mercurial** (GPL-2.0-or-later), run as commands for the
  Codebase view.
- Windows' own interfaces (GlobalMemoryStatusEx and others, through ctypes): part of Windows.
- **The platform plug-ins** it loads (plugin-platform-*): Liminal's own, 0BSD, each with a LICENSE.md naming the
  programs, images, SDKs and services it drives and their terms. Through liminal-libs the platform also reaches the
  programs listed in liminal-libs' LICENSE.md (MongoDB, Npcap, bpftool and others).

Liminal's master licence summary: https://github.com/pcxmac-dev/liminal/blob/main/LICENSES.md
