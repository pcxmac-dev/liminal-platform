# Changelog

## 0.44.0 (2026-12-12)

- Apply D61 before serving, loading plugins or starting the database node. Hosted
  servers skip host credentials, root and engine plugins, host databases, installs
  and terminals. Plugin settings use the requesting user's vault.
- Check hook permissions on page requests, RPC, CLI commands and direct reads.
  Lists omit restricted entries. Setup, updates and every terminal operation
  require a verified desktop admin.
- Keep jobs and terminals under the authenticated Login identity. Sign-out revokes
  that user's work and clears its output. Job lines and answers stay out of shared
  records. Personal work requires a Login with the session-end callback.
- Require liminal-libs 1.121.0 or later.

## 0.43.1 (2026-12-07)

The T43 verify3's follow-ups and the T37d verify3's item 8 (O17; Desktop/planning/logs/2026-12-05/t43/verify3.md
and Desktop/planning/logs/2026-12-04/t37d/verify3.md; the checks in
Desktop/planning/logs/2026-12-07/O17-followups/platform/). Each has a test that fails with it undone, on Windows and on
Linux.

- **A plugin's api_facts are asked inside the emitter this platform gives it** (the T43 verify3's not blocking 4):
  `api_card` is no longer a staticmethod and asks through `_inside`, as every other call into a plugin, so the
  records of a plugin never attached (enabled, not valid yet) name this platform as their app (`app-platform`), as its
  status's do; before, `emitter_of(p)` named none. tests/test_plugin_records.py: a plugin never attached, its status
  and its api_facts records each with the platform's app; and api_card's other caller, an AI assistant never
  attached (no key) asked through `assistant_status`, whose api_facts record named no app either (the O17 review's
  RP3).
- **A blank line a job logs, or a tail of spaces at its end, is no record** (the T43 verify3's not blocking 6, its
  V3P4): `job_output`'s `log(line)` recorded every line, `log("")` and `log("   ")` too, and `finish` a held tail of
  spaces; now, as its `write` already did, a line of nothing but spaces is shown on the page and not recorded.
  tests/test_plugin_records.py: `log("")`, `log("   ")`, a written blank line and a written tail of spaces, then the
  end, give the step's line and the written one alone (before: `['', '   ', "a step's line", 'one', '   ']`).
- **Each of not_for_here's three sites has a test** (the T43 verify3's not blocking 1, its probe V3P2 taken in): a
  plugin not for this machine in its own words, whose status says it does not apply, reaches `_own_words` from the
  needs judged and from both of machine_status's sites, and every line it logs is its own record. With either of
  machine_status's two put back to `needs.own_words` (outside its emitter) the test fails; before, only the helper
  undone failed. The code is unchanged.
- **Every test stands in the processor's name** (the T37d verify3's item 8; the O17 review's 2 and 3): conftest's
  `stand_in_processor` (autouse) gives `platform.processor()` a stand-in's name on every system, since on Linux Python
  runs `uname -p` for it, a process `no_outside` refuses, and one a test without that guard started for real
  (test_cli.py's status). Every guarded test that reads this machine's facts now passes on Linux: test_page_draws.py
  (3 tests), test_on_open.py (1), test_needs_state.py (3), test_job_reads.py (1) and test_login_unmade.py (1).
  test_no_outside.py and test_cli.py have the stand-in's own tests (the facts start nothing, the name is the
  stand-in's, with the guard and without it).

## 0.43.0 (2026-12-05)

T43 of D23 (Desktop/planning/logs/2026-12-03/net-logging/design-v2-final.md, §1.2, §3.6, §5.3 and N10 (a)): the
platform's plugins through the Terminal path, on liminal-libs 1.118.0 (its floor now). Each change has a test that
fails with it undone (tests/test_plugin_records.py; the checks in Desktop/planning/logs/2026-12-05/t43/).

- **What the platform asks of a plugin runs inside the plugin's emitter** (`plugin-<name>`, the one its app gave it as
  it attached): a hook asked by name (`ask`, from the page or another plugin), its setup and its packages' update, and
  a hook asked as a job. What it logs is its own record, not the platform's, and so is each line of a child it starts
  (liminal-libs' children: target `child:<instance>`, at debug).
- **A job's lines are its plugin's records** (`job_output`): each line its work gives the page's panel (a setup's
  step, an install's lines) is also an info record of its plugin; a step that failed is its warning, a job that raised
  its error. The output is the library's Output as before (a test's stand-in for an older library is still taken).
  The platform's own line of a job, `platform: NAME's ACTION ended (...)`, is a warning when it failed.
- **A plugin's log hooks are the admin's** (N10 (a); Q7): a plugin's LOG_HOOKS are asked over HTTP only for the admin
  of the platform's login, its secret user signed in at this page (`is_admin`, as liminal-charts' panels ask it, T42);
  anyone else is refused (403, ADMIN_ONLY), as is every plugin that asks through the platform and the platform's own
  code, and such a hook is never run as a job. The page shows a refusal as it shows any. With liminal-libs 1.118.0
  they are a model server's `log_of`, a container plugin's `hosted_logs` (its owner still asks it: below), a service
  plugin's `service_log` and a protocol plugin's `calls`. Not yet gated (T45, in their plugins' repositories):
  Docker's and Kubernetes' own `logs` hooks and the MCP plugin's Calls tab.
- **The platform's failure lines are leveled** (D23 §5.3; `say`): what a plugin shares that could not be read, idle
  terminals not closed, a part not ended, a job that runs on or has not ended at a stop, asks still under way, a
  plugin that did not stop cleanly or in time, and the Databases section not served as a node are warnings; a fault
  caught in an `except` (the plugins not told of the stop, one that did not stop cleanly, the idle terminals) is an
  error with its traceback.
- Its Internal API names what it now reads of a plugin: `LOG_HOOKS` and `log` (ATTRIBUTES; test_internal_tab).
- Tests: tests/test_plugin_records.py (a stand-in plugin and login; no server, no port, no process).

The T43 review's fixes (Desktop/planning/logs/2026-12-05/t43/review.md; Q1 to Q4 taken as recommended; the checks in
fix-undo.log beside it; tests/test_plugin_records.py):

- **M1: the platform's calls into a plugin run inside its emitter** (`_inside`, design §1.2): beside an ask and a
  job, an agent's request (`rpc`: an MCP server an agent's first tool call starts is the MCP plugin's, as from its
  page), its status and whether it is there, a check, a settings change, its terminal and that terminal's title, what
  it shares (its Internal API), an assistant's validity (`served`, `keys_set`, `free_note`), and the stop (a plugin
  not attached here, told by its `app_stopping`; one attached is stopped by liminal-libs' `Plugin.signal`, inside its
  own). With the T43 verify's blocking 2: its instances (`instances()`, asked through liminal_libs.docker.instances:
  `_Within`), its own words of why it is not for this machine (`not_for_here()`: `_own_words`, for its needs and its
  status) and what it learned of its APIs (`api_facts()`: `api_card`); its attach and its detach (when it is turned
  off) are liminal-libs' `App.attach` and `App.detach`, each inside its emitter (1.118.0). Left outside it: its
  `interface()`, read for the hooks it offers (the library's description of it, no work of its own), and the shell's
  `liminal-platform machine NAME setup|run|instances`, which calls the plugin in the shell's own process.
- **m1:** a plugin never attached (enabled, not valid yet: its first setup) is given `plugin-<name>`'s emitter all the
  same (`emitter_of`), so its setup's records are its own, not the platform's.
- **m2:** nothing a plugin asks inside the admin's request has the admin's right (`_ADMIN` off inside every call).
- **M2 (2), Q2 (a):** a log hook a plugin offers other plugins (SERVICE_HOOKS: a container plugin's `hosted_logs`) is
  asked by a plugin through the platform, and the hook lets the service's owner alone have it; at the page it is the
  admin's. ATTRIBUTES names SERVICE_HOOKS (test_internal_tab), and test_service_logs holds the admin's rule.
- **M3:** each leveled line is tested at its level (V1 to V11: a test drives each site through stand-ins).
- **m4:** a job that raised is its plugin's error record with its traceback, made where the fault is caught, once.
- **m6:** a LOG_HOOKS written as one string (`"log_of"`, a missed comma) is that hook, not its characters.
- **n3:** the route's 403 for a log hook is noted in who talks to whom. **n7:** text a job writes to its output
  (`Output.write`) is teed too, a record a line, the end of a line not ended yet held until its end or the job's.

The T43 verify's fixes (Desktop/planning/logs/2026-12-05/t43/verify.md; the checks in fix2-undo.log beside it;
tests/test_plugin_records.py):

- **Blocking 2:** a plugin's `instances()`, `not_for_here()` and `api_facts()` run inside its emitter, and so does
  its detach, with liminal-libs 1.118.0 (named in the M1 line above).
- **Not blocking 1 and 2:** tests that fail undone for a terminal's title, what a plugin shares and an assistant's
  validity inside its emitter (the verify's probe), for a line a job gives by `log(line)` being one record (the
  library's `Output.__call__` writes it through `write`, which is not teed again), and for a line written in pieces
  held TEE_HELD characters at the most.
- **Not blocking 9:** a blank line a job writes (`Output.write`) is no record, as the library's children leave one out.

## 0.42.7 (2026-12-04)

The containers a failed update set aside are shown with their service and removed one at a time (T37d; the T37c
review's m5; liminal-libs 1.116.5, its floor now). An update whose new container never answered and whose log could not
be kept sets that container aside, stopped, with its log (`…-failed-<UTC>`), and the service runs the one before. Each
failed update left one more, unseen on this page, and only a Remove… of the whole service took them away.

- The library now gives them on the service plugin's page: a Set aside table (the service, the container, when it was
  set aside, its state) with a Remove… of each, a confirmed change (danger) planned by its container plugin
  (`service_change remove_aside`: its log kept first, the service left as it runs) and approved in the approval dialog,
  as every service change; and, on its container plugin's page, a note beside the service's state naming them.
- The page draws both as it draws every plugin's tables and forms (a cell's form button, the form's confirm): nothing of
  platform.js changed, and no page script was run for it. `service_change` is the page's alone (the service plugin's
  PAGE_ONLY_HOOKS), so the platform refuses it (401) to a program on this machine and to a browser not signed in.
- Tests: tests/test_set_aside.py (the library's ServiceWorld, then its plugins held by the platform: GET
  /api/machines/{name} gives the table, the form and the note; the Remove… asked over HTTP is refused unless a person is
  signed in at the page, and then answers its plan to approve, nothing removed). Skipped beside a library older than
  1.116.5; with the library's change undone it fails (Desktop/planning/logs/2026-12-04/t37d/build-tests.log).
- tests/test_libs_floor.py (the T37d verify's S19): the floor itself, read from pyproject.toml, is at least 1.116.5, as
  the plugins' tests hold theirs; with the floor it had (1.116.1) it fails (fix2-undo.log).

## 0.42.6 (2026-12-04)

On liminal-libs 1.116.1 (D23's T37 and its review fixes; its floor now): each process writes its own file of records
under the log folder, and the library's Logger is a shim. No source change here; the serve test follows D23's names
(the T37 review's M2): its log's source is `app-platform` (the name given kept as `short`), and the printed line
says `[pid N app-platform]`. It fails on liminal-libs 1.115.1 and passes on 1.116.1.

## 0.42.5 (2026-12-04)

Timestamps on every log for performance review (the user, 2026-12-04: "Make sure timestamps on all logs for
performance review"; liminal-libs 1.115.0, its floor now). platform.log's lines, and the console's, start with the
standard stamp (local time, microseconds, its offset), the pid and `platform`; serve installs the library's
`logging` and traceback handlers, so a record or an uncaught traceback lands there stamped, and its start line is
stamped too. Timed: serve's plugins attached and its Databases section served; and every job (a setup, a packages'
update, a hook) says its end and time, `platform: NAME's ACTION ended (ok|failed|cancelled): 123.4 ms`, from the
perf_counter it kept for the traffic alone.

The review's fixes: `cli.py` falls back to stand-ins for `install_logs`, `timed` and `console` beside a liminal-libs
older than 1.115.0, so the platform still starts; the tests record each `install_logs` call, serve's is asserted, and
serve's plugins-attached timing (and its absence for a command) is checked. A job panel's own lines (a setup's or a
hook's steps) stay bare for now: stamping them is the user's decision 2, and the tests that read them bind ports.

## 0.42.4 (2026-12-01)

A service change planned from a page that loaded while its container plugin could not be read gets the approval
dialog (Monday list item 11, a gap the live checks of 2026-11-26 found). The page judged a plan's plugin by its last
read of it, and reads a plugin again only while its own page is shown: a container plugin that was not valid as the
page loaded had nothing the page may ask (no `approve_plan` among its asks), so a change planned later from a
service's page got its plans' words in place of the dialog, though the container plugin answered by then.

- Before an answer's plans are drawn as words, each plugin a plan names whose last read gives no `approve_plan` is
  read again (`GET api/machines/<name>`), and the dialog follows that read. Still none (the plugin still not valid, or
  its read failed): words, as before. A dialog closed meanwhile is left closed.
- Tests: tests/test_approval_dialog.py (the script's text: what is read again and when, the dialog after it). The
  script ran on stand-ins in headless Edge (a plan's plugin read as not valid, then valid; still not valid; a read
  that fails; an answer with no plan).

## 0.42.3 (2026-12-01)

Monday list item 7 (the user: "Yes, change it"): the Hyper-V, eBPF and Namecheap plugins (0.2.5, 0.1.6 and 0.3.9) no
longer take a status that names no one for their page's, now that 0.42.2 names the page where it draws them. Two of the
platform's own reads still named no one where what they return is drawn as the page's:

- **A plugin's switch answers with the status its page draws.** POST /api/plugins/{name}/enabled and POST
  /api/machines/{name}/enabled answer with the plugin's status, which the page draws at once. It was read naming no
  one, so turning such a plugin on would have drawn its page without its VMs, its programs, maps and links, or its
  domains, until the next read. Both routes are refused unless the login shows you at the page, so the status is read
  as the page now. The detach that turning a plugin off makes is the platform's own act, as no one, as the attach and
  the detach a status settles have been since 0.42.2.
- **The command line names the page for the status it prints** (`as_the_page`): `liminal-platform status` and
  `liminal-platform machine NAME status` print what the page draws of each plugin, though the shell they run in names
  no one. Without it the eBPF plugin's status, naming no one, would start no read on a one-shot command, and `status`
  would say "not present" for it.

Tests: a switch's status is read as the page, its detach and the attach after it as no one; the routes table says so of
the switch; the command line's two status commands read each status as the page, the asker before put back. Each fails
with its part undone. Run on liminal-libs 1.112.1 with the three plugins' branches. No new requirement.

## 0.42.2 (2026-11-27)

The review of 0.42.x (item 14): its two findings on the platform, rated P2, one more in the same gates, and the
user's answers to what they left open (2026-11-27). The library's half is liminal-libs 1.111.0; the platform closes
on an older library too.

- **A platform whose login could not be made shows no one.** The library's `App.present` answered None when
  liminal-login could not be imported or its store could not be opened, and the platform read None as "no login".
  Every hook a person alone asks, each of the page's own routes (a plugin's settings, its switches, its setup, a
  job's Cancel, a change in the Databases section) and a login terminal were then open to any program on the machine
  for as long as the platform ran, with one line in its log. One that should hold its login and does not refuses
  (401) whatever a person alone asks, in words that say why and what puts it right (the library's
  `App.login_problem`, or the platform's own on a library before 1.111.0). Its page is served as before, and a read
  is still answered.
- **A platform started with its login turned off refuses what a person alone asks** (the user: "Refuse page-only
  asks"). `LIMINAL_PLATFORM_LOGIN_URL=none` gave a platform that answered everything, for any program on the machine:
  every hook a person alone asks, the page's own routes, a login terminal. With no login there is no person to show,
  so each is refused (401), in words that name the variable, its word, and how the login is turned on (start the
  platform again without it, then sign in). A plain read still answers, and names no asker; the page is served with
  no sign-in, as before. The library's None is no one now, whatever library the platform runs on. For a suite or a
  script that relied on the open path: give the platform a login instead (liminal-libs 1.111.0's
  `apps.standins.PersonLogin` in a test).
- **Once the platform stops, the stop is what is said.** A stopped platform holds no login, so what a person alone
  asks would have been refused as a missing sign-in (401); it is refused as before (503, "the platform is stopping"),
  until it starts again.
- **The Databases section's node makes a change only where the page's own route would** (liminal-libs 1.111.0's
  `DatabasesHillock`): its `change` skipped the login the route asks, for any program of this user. It is refused
  (401) wherever the platform holds a login, or holds none (not made, or turned off: the refusal that crosses to the
  asker says which). Held here by the platform's own tests.
- **A plugin is asked as its page only for a person the login shows.** The page draws a plugin from `GET
  /api/machines/{name}`, which read its status naming no asker, for the page and for any program alike; and a read
  asked by name (`POST .../ask`: a tab's hook, its status) was handed over as the page for every POST, signed in or
  not. So a plugin could not keep what is a person's in its status for its own page. A read over HTTP is now asked
  as the page (`asking.asker()` is `"page"`) when the login shows a person there, and as no one otherwise: a
  program's request, a browser not signed in, a platform that holds no login. It is answered either way, and nothing
  is refused for it. So for a plugin's status (`GET /api/machines/{name}`,
  `/api/machines`, `/api/status`), its check, the instances, the AI assistants and the Databases section, and for
  every read asked by name. `GET /api/overview` asks no plugin, as before.
- **A job's lines and its answer are read from its page alone** (the user: "Refuse when no one is signed in", as a
  terminal's read is). `GET /api/machines/{name}/job`, by which the page follows its job, and `GET .../setup`
  answered any program on the machine with what a job a person began had printed and answered. Both ask the login
  first now and refuse (401) unless it shows a person at the page; a refused read is never held (`?wait=`). A status
  carried the job's last 200 lines and its answer as well: it says to everyone that a job runs, or how it ended, and
  gives the lines and the answer to the page alone. The page's follow is unchanged where you are signed in: it reads
  with the session's cookie, and a job begun in a dialog is followed by its panel after the dialog closed. Signed
  out meanwhile, the panel says the refusal, the page asks the login at once (the sign-in), and it no longer starts
  the same follow again from a status that still says the job runs.
- **A plugin is attached and let go as no one**, whoever's read settled it: the lifecycle is the platform's own act,
  also under its page's draw.
- **A plugin's page can read what it reaches as you open it** (`onOpen`; the user, 2026-11-27: "GitHub, GitLab,
  Jenkins, GoCD, Buildbot read when you open their page, signed in (the page asks once)"). A status may say
  `"onOpen": {"hook": "refresh"}`: the page asks that hook once each time a person signed in opens the plugin's page
  or loads the page again, then draws the plugin again; never on the redraws that follow, on another of its tabs, or
  for the list. The platform takes the key out of the status and gives the page the hook's name beside it (the
  plugin's `onOpen`) only for a status asked as the page (a person signed in there) and only for a hook the page may
  ask it by name: a browser no one is signed in at asks nothing, and the ask itself is gated as every hook is. A
  platform before this gives the page none, so a page script served to an older platform asks nothing.
- **A service's log is a person's over HTTP** (with liminal-libs 1.111.0, the review's finding a): a container
  plugin's `hosted_logs` was a declared read, so `POST /api/machines/{name}/ask` handed it to any program on the
  machine (as the page, before the fix above). The library declares it no read any more; the platform's closed
  default asks its login for it, as for every hook but a declared read: refused (401) for no one, answered for the
  page a person is signed in at. Nothing changed here: `test_service_logs.py` holds it.
- **The suite's platforms hold a stand-in login that shows a person** (`tests/conftest.py`'s `person`, every test;
  the user: "give tests a stand-in login that shows a person (a fixture), rather than keeping an open path for
  tests"). The suite turned the login off, and 81 of its tests asked what is a person's through that open path; they
  ask through the stand-in now (eleven of them changed besides). A test of who is there says so on the stand-in
  (`shown`: everyone, no one, or the request with its cookie); the real login is never made.
- For a plugin that answers a reader that names no one with less: what the platform settles a plugin by must stay in
  it (`present`, `valid`, `applies`, `why`). The platform attaches and lets go by the last status read, whoever
  asked it.
- `test_login_unmade.py` and `test_page_draws.py`; each fix taken out fails one of them. Three tests that held "the
  login is asked nothing for a read" now hold the rule above. The Internal API's routes say it of each read.

## 0.42.1 (2026-11-26)

The approval dialog begins its job (found at the first live install of a service, Jenkins in Liminal-Ubuntu).

- Once the last plan of a dialog was approved, the dialog was drawn busy while the job that carries the plans out was
  begun, and its drawing read the plan after the last one: it threw, the job was never begun, and the approved plans
  expired unused (the plugin's own "Carry it out…" was the only way on). The last plan stays shown while the job is
  begun.
- A test reads the page's script for it; the path has not been run in a browser test yet, only live.

## 0.42.0 (2026-11-26)

Closed by default (the user, 2026-11-26: "Yes, closed by default"; liminal-libs 1.107.0). The security sweep of
2026-11-26: the platform hands an ask over HTTP (`POST /api/machines/{name}/ask`, and `/job`) to a hook as its page,
and asked its login whether a person was there only for a hook the plugin had named in `PAGE_ONLY_HOOKS`. Every
other change hook was open to any program on the machine, and to every other plugin.

- **A hook a plugin declares for no one is its page's alone** (the library's `internal.closed`, held by
  `asking.refusal`): another plugin's ask of it through the platform is refused (403) in words that say how it is
  declared, and so is the platform's own code when it was handed no asker.
- **Over HTTP the login is asked for every hook but a declared read** (`person_alone`): a hook left undeclared, a
  hook in `PAGE_ONLY_HOOKS`, and a service other plugins ask (`SERVICE_HOOKS`) when it is asked here by name. Refused
  (401) when the login says no one is shown to be there, asked when it says so, or when the platform holds no login.
  A read the plugin declares (`READ_HOOKS`, a tab of its own) is asked as before, the login asked nothing.
- **A plugin written before the words** keeps its page: the page asks as the page, signed in. Its reads are asked
  without the login once it names them in `READ_HOOKS`.
- **The Internal API tab says who may ask each hook** (the library's `internal.js`, liminal-libs 1.107.0): asked by
  anyone here, by other plugins and its page, only from its page, or "asked only from its page: declared for no
  one" for a hook left to the default. The platform's status hands the tab `audience` and `declared` for each hook.
- With a library before 1.107.0 the platform behaves as 0.40.0 did (the login asked for `PAGE_ONLY_HOOKS` alone).
- `POST /api/codebase/fetch` is a person's at the page alone too: the frame's own gate, with liminal-libs 1.107.0.

Tests: `tests/test_closed_default.py`, each gate failing a test when it is taken out; the stand-ins of the older
tests declare the hooks they meant anyone, or another plugin, to ask. Needs liminal-libs>=1.107.0 for the default
itself; it runs on 1.103.0 as before.

## 0.41.0 (2026-11-26)

The right-hand menu by the library's page standard (Monday list item 31; liminal-libs 1.105.0's docs/PAGES.md and
side.js; the user, 2026-11-22: "the right hand menu holds the 'tool' selected on the left hand menu in the top portion
of it's menu. However, if there is amplifying information selected from the main screen (in between) it shows up as
amplifying information underneath the plugin or tools' info in the right hand menu"). First the World Wide Web tab, then
every page of the platform's.
- The side is the library's panel: the tool picked on the left (the machine, a plugin, an assistant, a database,
  Connections, Codebase, the platform's own entry) at its top, drawn again alone, so a status asked every few seconds
  never takes the pick away. Another tool, or another tab, lets the pick go.
- A row of a plugin's tables (its Main tab's, and its own tabs' pages) is picked by a click, Enter, Space or a tap, and
  told in full under the tool: by its table's `details` where the plugin gives them (the World Wide Web tab's ports,
  places, hosts and routers), else by its cells under their headings. A row is keyed by what it is, not where it is, so
  the pick stays on a port as the busiest ports reorder, told anew with every answer, and marked when its row has gone.
  A table marked `pick: false` (the GeoIP sources' buttons) picks nothing.
  Rows whose first words are alike (two programs listening on one address) are keyed by all their cells, so each
  is picked on its own. Tables drawn again by a status answer or a group opened or closed are marked again (reached
  by Tab, the pick highlighted) and the pick told anew from them.
- The globe's place, home, router or feature picked (a click, a tap, Enter) is told there too, sharing the one pick with
  the rows.
- Connections: the part picked is told under the tool (its links among its facts), Unpick or Escape letting it go;
  on 0.40.0's Plugins tab of Connections the side is the panel's too (its scope connections/plugins), so a pick there
  goes when the tab changes.
- Codebase: the side the tool, the repository picked under it.
- A library without side.js (before 1.105.0): the side drawn whole, as before. No route changed.
- The World Wide Web tab as a plugin of its own (Monday list item 33: plugin-platform-worldwideweb 0.1.0 on liminal-libs
  1.105.0): an old address of a firewall's tab (#firewall-windows/world, #firewall-linux/world) is written again as
  #worldwideweb/world once that plugin is listed and the firewall, loaded, no longer declares the tab; a firewall that
  still has it (an older library) keeps its address. Its tab is drawn as every plugin's, and its asks of a firewall go
  through the platform's ask as every plugin's.
- **The globe's layers by area and its sky** (the user, 2026-11-26): the page's layer loader keeps its two parameters,
  `(id, more)`: the hook is asked with the id alone, or, where the spec says the layers are read by area
  (`layer_area`, liminal-libs 1.105.0's `world_layer(layer, area, zoom)`), with the area in view (`[west, south, east,
  north]`, none while the whole globe shows) and the zoom, so a layer is read nearer as the globe comes nearer. The satellites' loader asks
  the spec's sky hook (`world_sky`) with the time. Both are given to the globe at its draw and again with every new
  spec (`handle.update(spec, {load, sky})`); a globe drawn with a loader the spec no longer names is drawn anew.
  Checked in headless Edge on stand-ins.

## 0.40.0 (2026-11-26)

What each plugin needs of this machine (Monday list item 19, part two, release 1; the user, 2026-11-18: every plugin
has a "needs" requirement, the operating system, the hardware platform, GPUs, the internet; a plugin whose needs this
machine cannot meet is not shown in the left-most list; the Connections view gets a tab of all of the app's plugins,
red for those that could but do not meet current conditions, shaded for those that never can here). Built on
liminal-libs 1.103.0: a plugin says it in `NEEDS`, `needs.py` judges it against this machine's facts, which `facts.py`
reads without sending anything. The plan's revision 2 of 2026-11-24, with your twenty answers of 2026-11-25.

- **The state "unmet".** Each plugin's needs are judged before its status, from the facts in hand, the plugin asked
  nothing but its `not_for_here()` (by contract it asks nothing). One whose required needs are unmet is in the state
  `unmet` (`needs.state_of`): `valid` false with its needs' `why`, out of the tray, never attached while unmet (item
  38). Not for this machine (another system, another processor), it is asked its status only when its
  `not_for_here()` gives words, for the Admin and Firewall bases' tables of elsewhere, and its status says `applies:
  false`, so a page from before draws it as it did. Not met now (a Windows feature off, the internet gone, an older
  build), nothing is asked: `{"present": null, "summary": "not met now: ..."}`. A status that says `applies: false` is
  one more need of the machine. A need that cannot be read never hides a plugin (your answer 10).
- **Asked nothing new.** `ask`, `rpc`, `check`, a setup, a job and a login terminal answer 409 in its needs' words. A
  job under way runs to its end.
- **Let go only once nothing of it runs.** A plugin attached that is no longer active is let go only after its job has
  ended and nothing it started is in this process's ledger (`lifecycle.mine`), at the first status read after both,
  since a detach ends what it started. That holds for one not valid too. One whose needs are unmet by the internet
  alone is held, never let go for it (your answer 19, "Held"): out of the list and the tray, asked nothing new, its own
  background work going on; active again at the first reading that finds the internet. The switch and the stop let go
  at once, as before.
- **The attach.** The Windows features the plugins' rows name are read first, in the reader's own thread (about
  0.7 s); a plugin whose rows name one is attached once they are read, or after `FEATURES_WAIT_S` (2 s), the feature
  then unknown; the others meanwhile. The overview, the tray's assistants not asked yet, Connections' quiet nodes
  (their `sort`) and `plugin_state` say the needs; This machine's architecture (`x86-64`, `arm64`) and memory (usable,
  and `memoryInstalledMb`) come from the same reading.
- **`GET /api/needs`** (the frame's route, the platform's report): this machine's facts and every plugin, attached or
  not, with its needs judged and its state; `?plugin=NAME` one, `?fresh=1` this machine read again. `held` and
  `switch` are true here.
- **The internet switch** (your answer 3): `POST /api/needs/internet {"rule": "system" | "there"}`, "as this system
  judges it" (Windows' NCSI, NetworkManager) or "taken as there". Held in memory, read from there at each judgement;
  kept as the preference pair `platform-internet` in the signed-in person's own store when their login keeps settings
  (`kept: true`), and brought back once, when their page first asks `GET /api/needs` after a start. With the
  platform's own login, which keeps nothing here, it holds until the platform restarts. No file. Refused (401) when the
  login says you are not at the page. `LIMINAL_OFFLINE` and `LIMINAL_READONLY` make every internet need unmet, whatever
  the switch (your answer 5).
- **The page.** The list, the tray and This machine's tables leave out every plugin whose needs say `met: false`,
  switch on or off (your answer 6); under the sections, "Not listed: N not for this machine, M not met now.
  Connections, Plugins lists them all."; one shown by its address at the foot, dimmed. A plugin's Main says why, with
  its needs' table (the library's `needs.js`); its switch is held ("Disabled: not met now"); its check is not asked
  while its needs are unmet; the right column has its Needs list. Connections gets two tabs beside its title (your
  answer 8): Who talks to whom (`#connections`) and Plugins (`#connections/plugins`), every plugin by section, shaded
  only for "not for this machine", red and said for "not met now", with the counts, Read again, the switch and how the
  internet is read; a plugin picked fills the right column with its needs. This machine's page says what the needs
  are read against. `GET api/needs` is asked every 30 s while the page is shown, every 15 s on the Plugins tab.
- **Older mixes.** This page with a platform or a liminal-libs from before: `GET /api/needs` answers 404, the list
  leaves out what a status says is not for this machine, and the page says to start the platform again (and asks no
  more until a reload). With a platform process from before 0.40.0 on liminal-libs 1.103.0 (`held: false`): the list
  filtered by the route, no switch, and the words "does not hold them by them yet". A page from before draws the new
  state as not valid. Each was looked at in headless Edge over stand-in answers, with and without `needs.js`.
- `liminal-platform status` says "not for this machine: ..." or "not met now: ...", and `liminal-platform machine
  NAME setup` (and its other actions) refuse such a plugin before asking it.
- `PLATFORM_KINDS = ("database",)` in place of `PLATFORM_NEEDS` (your "Rename it": "needs" is what a plugin needs of
  the machine); liminal-libs reads the old name one release more for the apps that still set it. CALLS says
  `not_for_here` and "while its needs are met"; ATTRIBUTES `NEEDS`.
- The floor is liminal-libs>=1.103.0 (its needs.py, facts.py and PLATFORM_KINDS).
- Not in this release: the External API cards of what `facts.py` reads (WMI's classes through `_wmi`, the Network List
  Manager, kernel32's calls, the registry keys, NetworkManager through nmcli, the Linux files), whose makers' pages are
  to be read first. And until it is agreed with the library's owner, `liminal-signal ASK --plugin NAME needs` finds a
  plugin only where an app holds it attached; for any other it may start the plugin's node, which attaches it with the
  environment's login and judges nothing.

## 0.39.1 (2026-11-25)

The page's own routes ask the login too (the review of the sweep after PLT-H1, 2026-11-25: its findings on the
platform, rated high). 0.34.0 asks its login before a hook a plugin says only its page asks (`PAGE_ONLY_HOOKS`), on
`POST /api/machines/{name}/ask` and `/job {action: hook}`. The page's other routes ask no hook by name, so no plugin's
word reached them, and any program on this PC sent them with the two headers PLT-H1 named and no sign-in:
- `POST /api/machines/{name}/terminal` and `/terminal/input` opened a login terminal and typed into it: a shell in a
  WSL distribution, though the library's WSL base says `terminal` is its page's alone (the route calls `terminal()`
  itself and never read the word). `GET .../terminal` read what the shell printed.
- `POST /api/machines/{name}/setup` and `/job {action: install | update}` ran a plugin's setup and its packages'
  update (`update_packages`: the WSL base's word names it too).
- `POST /api/plugins/{name}/settings` kept or forgot a plugin's settings: a cloud plugin's Dynamic DNS hosts, which
  its own background then writes as records with your token (what its page-only `ddns_update` was to stop), its token
  forgotten, the ports hw-stats lists.
- `POST /api/plugins/{name}/enabled`, `/api/machines/{name}/enabled` and `/api/plugins/{name}/hidden` switched a
  plugin off or out of the dock: a model server's plugin switched off stops every server a click started and cancels
  its install. `POST /api/machines/{name}/job/cancel` stopped a job.
- `POST /api/databases/instances` made, connected, shared, moved and forgot a database's instance: its `confirm` and
  `accept_remote` are arguments the asker sets.

Each now answers 401 when the login says you are not at the page (`App.present` False: today, a browser not signed in
to the platform), before the request is read any further: nothing is looked up, changed, started, typed or logged.
Each is answered as before when the login says you are there, or when the platform holds no login. The page sends them
from a signed-in browser, so it works as it did; a refusal is said on the plugin's page, in the route's own words.
- Asked by anyone, as before: every read (the status, the overview, a job's lines, a check), an instance's `test` in
  the Databases section, and a hook asked by name, which its plugin's own words hold (0.34.0). The command line calls
  a plugin's setup in its own process, not through a route.
- **What this does not close.** The login's word is that a browser is signed in, and a local login signs `secret` and
  `default` in with no password, so a program on this PC can sign itself in and send them still, in two requests where
  one did: a speed bump, as README.md says of the hooks. A proof that a program cannot make is the login's and the
  platform's to give.
- routes.py says it of each route (`AT_THE_PAGE`), so the platform's Internal API tab lists it.
- Tests: `tests/test_page_routes.py`, the app asked as its server asks it, over a stand-in plugin that says neither
  word, a stand-in shell and a login kept in a dict: each of the nineteen requests refused (401) when the login says
  you are not there, the login shown each request once, nothing kept, switched, started, typed, read, closed or
  logged; each answered as before when it says you are there and when the platform holds no login; the reads answered
  and the login asked nothing for them; the routes table saying it of each and of no other. The check taken out of any
  one route fails it.

## 0.39.0 (2026-11-25)

The Source Control section (Monday list item 35; the user, 2026-11-22: "another class of plugins for platform,
classified source control"). Its plugins are Git, GitHub, GitLab, Subversion and Mercurial 0.1.0: each client's
version and the repositories under the folders you name; GitHub and GitLab's hosted services; the Git server, GitLab
CE, svnserve and hg serve on liminal-libs 1.94.0's ContainedService (in containers alone, through the container
plugin you pick).
- `SECTIONS` gains `"scm"` after Continuous Integration, in app.py and platform.js ("Source Control plugins", with
  its line on this machine's page). Each plugin names its maker's mark as its ICON (git, github, gitlab, subversion,
  mercurial): the library's icons.js draws none of the five yet, so the tray shows no mark for them until it does.
  A server or a library older than this keeps them under Machine plugins, as an unknown section.
- Tests: test_sections.py (a stand-in source control plugin's section, the page's order and line), test_ai_page.py
  and test_ai_section.py (the six sections).

## 0.38.0 (2026-11-25)

The Continuous Integration section (Monday list item 34; the user, 2026-11-22: "we will classify them as continuous
integration", "the top 3 continous integration services that are open source"). Its plugins are Jenkins, GoCD and
Buildbot 0.2.0, on liminal-libs 1.94.0's ContainedService (their servers in containers, through the container plugin
you pick, each plan approved in 0.37.0's dialog).
- `SECTIONS` gains `"ci"` after Cloud, in app.py and platform.js ("Continuous Integration plugins", with its line on
  this machine's page). Each plugin is drawn with its maker's mark (its ICON: the library's icons.js draws jenkins,
  gocd and buildbot). A server or a library older than this keeps them under Machine plugins, as an unknown section.
- Tests: test_sections.py (a stand-in CI plugin's section, the page's order and line), test_ai_page.py and
  test_ai_section.py (the five sections).

## 0.37.0 (2026-11-25)

The approval dialog for a service's plans (Monday list items 34 and 35's foundation; liminal-libs 1.93.0's one "run a
service" interface; service-containers-design §3.10 and the networking design's §8.5; the user, 2026-11-23: "please more
approvals"). Nothing needs it to work: on 0.36.0 a plan is approved on the container plugin's own page.
- **The dialog.** A form's answer holding `approve` (the plans to approve, in order: a container plugin's, then a
  firewall's) and `then` (the job of the plugin that answered) is not done yet. For each plan the page asks its plugin's
  `plan_words`, draws "<its title> asks you to confirm" in that plugin's own words and steps, asks each accept the plan
  names in turn (a second confirmation each), then sends `approve_plan` as the page, its accepts in the order
  `plan_words` gives them (`approve_args`). Then it starts `then` as a job, its lines in its panel. Decline… declines that
  plan and the ones left; Not now leaves them waiting on their plugins' pages. Asked only of a plugin whose asks list
  `approve_plan`; any other answer is drawn as its words, as before. A refusal (an expired plan, one used) is said in its
  plugin's words.
- **`plugin_state(name)`**: the platform's last word on a plugin (active, disabled, invalid, unknown, not installed, and
  why), asking it nothing: a service plugin says with it why a container plugin it lists is not active.
- `approve_plan` itself is a hook only its page asks (each container and firewall plugin's PAGE_ONLY_HOOKS): the platform
  refuses it to every plugin (403), as since 0.34.0.
- Tests: `test_approval_dialog.py` (the library's stand-in container plugin, firewall and service plugin on a
  PlatformApp: a plan approved from the page and refused to a plugin; plugin_state; the dialog's script by its text).

## 0.36.0 (2026-11-25)

The platform's Databases section (Monday list item 30, step 2; the user, 2026-11-24: "inheritance bro", "through the
rust interface"; 2026-11-25: the instance forms move to the platform's Databases section, the platform the only writer
of instance settings). Needs liminal-libs 1.90.0.
- **On the platform core.** `PlatformApp` inherits liminal-libs' `Platform` (`apps/platform.py`), the base the charts
  and the integrator inherit in steps 4 and 5. It declares `PLATFORM_NEEDS = ("database",)` (its machine plugins and
  AI assistants stay its own, attached as before) and `PLATFORM_WRITER = True`: it is the one writer of instance
  settings. `attach_plugins()` with the registry's plugins attaches the database plugins too (`attach_needs`).
- **The Databases section.** A heading Database plugins in the list, after the four machine sections and before AI
  plugins, and a table of them on this machine's page. Each plugin's page has its tabs, Main, External API and
  Internal API, as every plugin's; Main has its instances with Test, and the forms New database, Connect, Share, Port,
  Sign-in and Forget. Every change is asked in the page first, and a server off this machine a second time (the
  refusal's `accept`, sent back with the same form), as the charts' Databases view does. What a form holds is kept
  when the page is drawn again. Its specifics on the right; no icon in the tray and no switch (the other apps open
  their databases through these plugins).
- **Its routes.** `GET /api/databases/plugins` and `POST /api/databases/instances`, the platform's own (listed in
  `routes.py`), answered by `liminal_libs.apps.databases`. Each plugin's row says its kind and section, its plugin API,
  its hooks and its Internal API (`internal_card`). A refusal naming what accepts it answers 400 with `accept` (the
  frame alone would drop it).
- **Its node.** `liminal-platform serve` serves the section as the liminal-net node `platform-databases`
  (`cli.serve_databases`: `Platform.serve_databases`), which ends with the platform's page; one that cannot be served
  is logged and the page is served all the same.
- **Its Internal API.** `CALLS` and `ATTRIBUTES` say what the platform calls and reads on a database plugin (through
  the library's section), `call_words` how one is asked (its forms, never a hook by name), `known_plugins` lists those
  attached, and a note says the one-writer rule.
- Tests: `test_databases_section.py` (two stand-in engines and a stand-in node: the routes, the confirmations, a server
  off this machine asked twice, the login the only place a setting is kept, the node served and ended, the page by its
  text); the internal tab's and the serve command's tests know the database plugins and the node.

## 0.35.0 (2026-11-24)

The platform ends within its deadline (Monday list item 38; the shutdown audit of 2026-11-24: it told its plugins one
after another, about 54 s and more, and an ordinary end told each twice), on liminal-libs 1.87.0's lifecycle:
- **Its plugins are told together, once.** `stop()` ends its page, then runs the library's `App.terminate` once within
  `stop_timeout` (10 s): its login, then its parts (`parts()`: the job runner, then the plugins), then what it
  started. The plugins are told through `lifecycle.deliver_all`: under one deadline (`PLUGINS_DEADLINE_S`, 10 s at the
  most, no later than the stop's) and the library's grace (`App.STOP_GRACE_S`, 2.5 s); one attached here through its
  own `signal` (its `app_stopping`, then what the library started for it), any other through its `app_stopping`,
  enabled or not, as before. One still at it then is logged as late and what was started for it is killed with its
  trees; one that raises is logged as before, the log in the registry's order.
- **Its job runner is a part.** The jobs that take a cancel are asked to stop and, with the asks under way, waited
  for (`STOP_WAIT_S`, and no later than the stop's deadline) before any plugin is told, as the frame's first part.
- **Once.** A second stop finds the first's end and tells nobody again; `cmd_serve` stops it only when serve's own end
  did not (until now the serve's stop and the command's both told every plugin).
- The Internal API names `signal` among what the platform's code has called on a machine plugin (through
  `lifecycle.deliver_all`).
- Left: the plugins' own executors (Docker's and Kubernetes' reads: `ThreadPoolExecutor` workers, which the
  interpreter joins at exit) are theirs to make daemon threads; the platform owns none.
- Tests: `test_stop_deadline.py` (two stand-ins that meet only when told together, a third that ignores the stop with a
  stand-in process killed at the deadline, the whole stop within it; a second stop telling nobody); the stop hook's,
  the signals' and the Internal API's tests say "together" and "once".

## 0.34.4 (2026-11-24)

The plugins switched off and hidden from the dock are a preference of the platform's signed-in user (Monday list item
21; the user, 2026-11-19: "preferences, keys, licenses all get stored in the individual's login db"; liminal-libs
1.88.0): the pair `platform-plugins` of their login's store when the platform's login keeps them, read once and kept
there whole under the lock as before. With an EnvironmentLogin (today's), or a store that refuses or cannot be
reached, plugins.json as before. A store holding none yet is given plugins.json's switches the first time, once, and
the file is left as it was. They are the platform's login's, not a browser's: a plugin switched off is off for the
whole process. With a library before 1.88.0, plugins.json alone. The UI's theme the Preferences plugin sets from the
page is the asking browser's user's through the library (its frame names the asking person's login).

## 0.34.3 (2026-11-24)

The review of 2026-11-21 (Monday list item 26), a P3. Enabling or disabling plugins, or hiding them from the dock, at
the same time could lose a change: plugins.json was read, changed and written outside the lock, through one shared
plugins.json.part, so the second write could undo the first or find the part file renamed away. The whole
read-change-write is now one step under the lock (`_keep` takes the change), through a part file of the process's own,
then renamed into place. A pause forgotten on restart is not the platform's: the paused services are held in memory by
liminal-libs' `machines/wsl.py`, and the platform keeps none of its own.

## 0.34.2 (2026-11-24)

The review of 2026-11-21 (Monday list item 26), two P2s. A closed terminal tab left its login shell running: idle
terminals (TERMINAL_IDLE_S, 120 s unread) were closed only when another terminal request came, and a page whose tab
was closed stops reading without closing its terminal. While the platform is served, a light sweep now closes them
every TERMINAL_SWEEP_S (15 s) with no request; it ends with the stop and is waited for, and a one-shot app begins
none. At a stop, a setup, a packages' update or a hook's job that takes no cancel runs on, as before, and is now named
in the log as running on: what it started (behind `wsl.exe` or `sudo`) may outlive the platform until liminal-libs'
jobs take a cancel and end what they start.

## 0.34.1 (2026-11-24)

The review of 2026-11-21 (Monday list item 26), a P1: `POST /api/machines/<name>/run` is gone. It handed any list of
words to the plugin's `run` (as root in the Linux firewall's, into PowerShell unquoted in the Windows admin's and
firewall's), checked only that the request came from this machine with the write header, and asked for no sign-in
and no confirmation: any program or account on this PC could empty the firewall or read the platform's environment.
No page and no app used it. The command line keeps `liminal-platform machine NAME run`, in its own process. The
route now answers 404 and says so.

## 0.34.0 (2026-11-19)

The platform's side of the MCP plugin, and a fourth group of AI plugins. The user, 2026-11-18: "now i need an MCP
plugin for platform, basically a protocol plugin that mediates MCP connections to resources by local AI agents"; "top
4 inference engines, top 4 agentic harnesses (open source)"; "all platform"; "both linux and windows compatibility".
The protocol plugin's base, the two words of who may ask a hook, the asker and the proof that you are there are
liminal-libs 1.66.0's (`machines/protocol.py`, `internal.py`, `apps/asking.py`, `App.present`). The plugins are built
on this release.

- **Protocols**, after Harnesses under AI plugins: a machine plugin whose `SECTION` is "ai" and whose `GROUP` is
  "protocol" (liminal-libs 1.66.0's `ProtocolPlugin`, MCP's first). The list, the overview, each status and the tray
  follow `AI_GROUPS`; in the tray the protocols come after the harnesses.
- **An agent's route**: `POST`, `GET` and `DELETE /api/machines/{name}/rpc`, on the platform's own port (no new one),
  for a plugin whose `RPC_HOOK` names one of the hooks it answers. The hook is handed the request whole, through the
  plugin's own ask: its method, the headers of an allow-list named in lowercase (the bearer token, MCP's session,
  version, method and name, `accept`, `content-type`, `user-agent`, `last-event-id`, and up to 16 `mcp-param-*`; each
  at most 4,096 characters), its JSON body and `gone()`, whether the agent has closed its connection, read without
  waiting (a select, poll where the system has it, then a one-byte peek). Its answer is sent as it is: a status from
  200 to 599, a JSON object or nothing, and five headers at the most (`Mcp-Session-Id`, `MCP-Protocol-Version`,
  `WWW-Authenticate`, `Allow`, `Retry-After`), each one line of plain text. Refused: 404, 409 while the plugin is
  disabled, 503 while the platform stops, 431 past the headers' bounds, 400 for a body holding NaN or Infinity (JSON
  has neither), 502 for a hook that fails (its words kept out) or answers what cannot be sent: a body that is not JSON,
  a 204 with a body, a 205 or a 304. So the agent always reads an answer (the review found that such a body left it
  none: the frame's send failed after the route returned). The request is no one's ask, the plugin finding the agent
  by its token; it is not counted as under way (a call held for your answer never holds up the stop: the plugin's
  `app_stopping` ends it), and it leaves no line in the platform's log. It is noted as an ask (`classify`), and listed
  in `routes.py`.
- **Who may ask a hook.** The page is the asker of `POST .../ask` and `.../job`, inside the job's own thread too (a job
  records its asker where it is started and sets it in its thread: never what the thread inherits). A plugin asking
  through the platform is that call's asker, named by the platform. A hook a plugin's `PLUGIN_ONLY_HOOKS` names is
  refused over HTTP (403) and never offered to its page (left out of `asks`, as the RPC hook is); another plugin asks
  it, its own plugin does not. The word only narrows who asks: one of `NOT_ASKED` (setup, settings, scan, run) or the
  RPC hook stays refused to every plugin even when the word names it (the review found that it let every plugin ask
  them by name). A hook its `PAGE_ONLY_HOOKS` names is refused to a plugin (403, noted in Connections as
  an ask that failed), and over HTTP asked when the login says you are there (`App.present`: today a browser signed in
  to the platform's login, which any program can open as the passwordless user: a speed bump), refused (401) when it
  says you are not, and asked when the platform holds no login. A plugin whose words cannot be read is asked nothing by
  name. A plugin that says neither word is asked exactly as before.
- **What a plugin says is drawn as text, every space and line kept**: an answer's lines and a refusal's words, so a
  call waiting for your answer shows its arguments exactly (the MCP plugin's Open…), and so does an ask-twice call's
  second confirmation.
- Its Internal API: `CALLS` says `rpc` (the route), `ATTRIBUTES` the three words it reads (`RPC_HOOK`,
  `PLUGIN_ONLY_HOOKS`, `PAGE_ONLY_HOOKS`), `ASK_TERMS` the gates, and four notes the route and the gates.
- With a liminal-libs before 1.66.0 the platform reads the two words from the plugin itself and holds them the same:
  there is no proof to ask, and no asker is handed over. The floor stays liminal-libs>=1.54.0: every new name is read
  with getattr.

Tests: test_rpc_route.py (each method handed over whole, both allow-lists, the bounds, gone() on a stand-in
connection with select and with poll, the answers, 404, 409, 503, never asked by name, no one's ask, nothing logged, a
held request that never holds the stop, and the library's own ProtocolPlugin through the routes: a token shown once,
an agent found by it, a harness's agent and launch token, each gate held); test_page_only.py and test_plugin_only.py
(refused to a plugin, over HTTP by the login's word or always, the asker named, a job's thread handed the page, a
thread handed nothing refused, words that cannot be read, a plugin named "page", an older library); the pinned groups,
the routes' rows, `rpc` and the three words in CALLS and ATTRIBUTES, and the page's text drawn as text. Each fix undone
on a scratch copy fails a test (31 of 31). The review's four (an answer that is not JSON, a request holding NaN or
Infinity, a body on a 204 and a 205 or a 304, held by tests that drive the frame's own handler in memory as an agent
reads it, no socket made; and PLUGIN_ONLY_HOOKS opening a hook asked by no name) each fail with their fix undone (7 of
7).

## 0.33.0 (2026-11-18)

The firewalls' globe loads its layers. The user, 2026-11-16: "the globe-firewall should allow filtering, so i can view
apps connected to hosts all across the globe, or ports talking to all hosts. The globe should have the same kind of
geography associated with the exchanges globe, but the firewall globe should instead of exchanges, have all the
backbones,ibones, major internet infrastructure, (as many as possible) datacenter locations." The Netstat tab, the
hosts database, the globe's filters and its internet infrastructure are liminal-libs 1.65.0's Firewall base's, and the
firewall plugins name the data sets (plugin-platform-firewall-windows 0.7.0, plugin-platform-firewall-linux 0.9.0):
the platform gives the globe its way to a layer and draws the Netstat tab's table.

- **A layer's geometry through the platform.** The globe asks its page for a layer once a version, while that layer
  is on and drawn. The page asks the plugin the hook the globe names (`layer_hook`: the firewalls' `world_layer`, a
  file on this machine read back, nothing downloaded) with the layer's id, `POST /api/machines/NAME/ask`, and hands
  the answer to the globe; a refusal is said in the plugin's own words. Where the globe names no hook, or the plugin
  offers none, its layers stay off and their switches say why.
- `world_layer` is asked as a read (`READS`, beside `wanted`): noted as one in Connections, never logged.
- **The layers' switches are remembered in this browser**, under the plugin's name and the tab's
  (`liminal-globe-layers:NAME/world`). A globe left open while the platform starts again on a library whose
  firewalls name a hook is given its loader then, drawn again in the same element; one whose way is gone is made anew
  without it.
- **The Netstat tab's table** (the library's flows): a **Since** column, drawn as the plugin sends it ("15 Nov
  21:01", "20:59:23") with the whole moment in its tooltip; **Up for** says the days past a day ("3 d 0 h", as the
  library does); and **Flagged only** is drawn only where a page's filters name it, so a table that flags nothing
  (Netstat) has no switch that would only empty it. What an ask that failed says is one expression for a tab's page
  and a globe's layer (`refusalWords`).
- With a liminal-libs before 1.65.0 nothing changes: the firewalls have neither the Netstat tab nor layers. The floor
  stays liminal-libs>=1.54.0.

Tests: tests/conftest.py's autouse `no_real_hosts` (as the library's: the recording setting `shown`, the socket
table's reader refused, the hosts database, the layers and the GeoIP folder in the test's own folder, and a stand-in
socket table for the test's firewall) and `_none_of_this_users_saved_variables` (an app built with no login reads
none of this user's saved variables, so no test opens the registry); test_no_outside.py tests both. test_plugin_tabs.py:
a layer asked as a read and never logged; the Netstat tab and the layers through the platform on 1.65.0, the
library's own refusal words; the page's loader, key, way, Flagged only and Since pinned. The page-pin test reads the
page's script and no longer serves.

## 0.32.0 (2026-11-18)

External API and Internal API on every plugin's page, and the platform's own two views. The user, 2026-11-16: "for all
apps, and all plugins, there should be an external api tab, and an internal api tab, the internal api is for
interfaces the plugin shares with the rest of the app, the external should be all the SDKs/APIs the plugin associates
with"; 2026-11-17: "all plugins are middleware". The Internal API is made and drawn by liminal-libs 1.63.0
(`internal.py`, `internal.js`, the frame's `GET /api/app/apis`). The platform is the first app to show both; the
charts, the integrator and the login follow.

- Every machine plugin's and AI assistant's page has **Main**, **External API** and **Internal API** beside its title,
  then its own tabs. External API is the old API tab's cards: `#name/api` opens it and is written again as
  `#name/external`. No plugin's own tab takes the ids main, api, external or internal.
- **Internal API** is made by the library from the plugin itself, asking it nothing: the base it is built on, and so
  the standard interface it implements; the standard hooks it answers, layer by layer, and those it leaves to the
  contract; then its own hooks, each with its call, its line, its whole docstring, read or change, and who uses it
  (the platform's code: `CALLS`; other plugins: `SERVICE_HOOKS`, with the plugins whose `ASKS` name it; its page: the
  hooks its status names, `pageAsks`; or anything asking it by name); how it is called (`self.app.ask(NAME, hook,
  [arguments])`, `POST /api/machines/NAME/ask` with the header `X-Liminal-Charts: 1` from this machine, or as a job);
  its settings through the login, and what it asks of other plugins.
- Every status carries `internal`. When the library cannot read a plugin, the status carries `internal: null` and
  `internalError` in words: its tab says so, not to restart the platform, and why is logged once.
- A hook a plugin lists in `READ_HOOKS` is asked as a read: noted as one in Connections and not logged, as a tab's hook
  is.
- **The platform's own entry**, under This machine after Codebase, has two views, both from `GET /api/app/apis` and
  asked only while shown. External API (`#app`): what its own code calls that Liminal does not make (Docker's and
  WSL's command lines, git, svn and hg, Python's platform and os modules, GlobalMemoryStatusEx), declared in `apis.py`
  as links for people, never fetched. Internal API (`#app/internal`): what it calls and reads on its plugins of each
  kind (`CALLS` and `ATTRIBUTES`, 0.31.0's `app_stopping`, `GROUP` and `CANCEL_HOOKS` among them), what it offers its
  plugins, its routes beside the frame's, the login it includes, and its plugins (those it knows, and how many are
  attached).
- `routes.py` lists the 23 routes of `api()`, 0.31.0's job/cancel among them, each with what it is, its class and who
  asks it; `GET /api/status` is a client's.
- The platform's Internal API says what a job's hook is handed (`INTERNAL_NOTES`): `log=` and `log.cancelled`.
- The platform's External API names the signals `serve` handles on POSIX: SIGTERM and SIGHUP (the `signal` module).
- On a phone's width the tabs wrap.
- With a liminal-libs before 1.63.0 the page shows Main and External API, and no entry of its own; with a platform
  process from before, the Internal API tab and the entry say to restart it. The floor stays liminal-libs>=1.54.0.

Tests: test_internal_tab.py (`CALLS` and `ATTRIBUTES` held to the platform's source by ast, calls told from reads),
test_internal_page.py, test_own_apis.py (no other `.py` of the platform names an outside host), test_routes.py (the
table held to the code) and test_no_outside.py (the shared guard in tests/conftest.py); test_tabs.py reads the page's
files from the package and no longer serves.

## 0.31.0 (2026-11-18)

The AI plugins' section, a job's Cancel, and a stop that ends what the plugins started. The user, 2026-11-16, asking
for llama.cpp, Ollama, vLLM, OpenCode, Aider and Continue: "they will be classified as AI plugins"; "the other
plugins are strictly proprietary service plugins".

- The list has one **AI plugins** heading with three groups: Proprietary services (the AI assistants, as before),
  Inference and Harnesses. A machine plugin goes there when its `SECTION` is "ai" and its `GROUP` "inference" or
  "harness"; another group falls under Machine plugins. The tray follows the same order. A server before 0.31.0 sends
  no group: its plugins are drawn as before.
- **Cancel**: `POST /api/machines/NAME/job/cancel` answers 202 with the job's state, for a hook the plugin names in
  its `CANCEL_HOOKS`, with liminal-libs 1.62.0's `Output.cancel`. An optional `{"startedAt"}` names the job meant, so a
  stale page never stops the next one. 409 when no job runs or the named one has ended; 400 for a hook that runs to
  its end, or a library that cannot cancel. A job's state says `cancels`, `cancelling` and `cancelled`; its panel has
  a Cancel button (one click). A cancel is counted as no failure.
- **Stopping**: once the platform stops, asks, jobs, login terminals and commands answer 503 ("the platform is
  stopping"); each plugin is told `app_stopping()` once per stop (a second stop is safe), jobs that cancel are asked
  to, and what was under way is waited for a few seconds. `serve` ends on SIGTERM and SIGHUP on POSIX as on Ctrl+C,
  so a closed terminal tab no longer leaves the servers a plugin started running.
- `serving` counts as a read and is not logged; a plugin asking another through the platform is noted in
  Connections as the one asking.
- **Passwords**: a password field's value is never shown ("(given)" in a confirmation), never put back in its field,
  let go of as soon as it is sent, and typed again at a second confirmation. A job lets go of its hook's arguments, a
  sudo password among them, as soon as it has run.
- The floor stays liminal-libs>=1.54.0: Cancel says what an older library lacks.

## 0.30.0 (2026-11-16)

Codebase, under This machine beside Connections (the user: "i want to add another functional class called codebase,
which has the associated repositories (git/svn/,,,) if there are, also the code base, and stats like how much is rust
%, javascript %, etc..."; "this class will be added to all the 'apps' just like connections"; "it will also say how
far it is behind the remote"). The class and its drawing are the library's (liminal-libs 1.59.0: `apps/codebase.py`,
answered by every app at `GET /api/codebase`; `ui/static/codebase.js`), so the platform's part is small.

- The list has **Codebase** under This machine. Its page shows the workspace's code by language as one bar (the share
  of each of the bytes of code and markup), the same for what the platform itself runs from, every repository (its
  kind, branch, commit, how far it is behind and ahead of its remote and when that remote was last asked, what is not
  committed, its lines) with filters for the ones behind, the ones with changes and the platform's own, and every
  language with its lines and files. A repository picked shows its details beside.
- **Read again** reads everything anew. **Ask the remotes** runs `git fetch` in every repository that has a remote,
  after a confirmation, and counts what is behind anew; nothing reaches a remote without that click.
- With a library from before 1.59.0 the entry is not listed.

## 0.29.0 (2026-11-16)

A plugin not valid yet shows what it needs. The user: "still need linux firewall". Inside WSL's Ubuntu the Linux firewall
could not be read (sudo asks for a password there, and no firewall tool is installed), and its page said only that.

- A plugin that is not valid yet now has its own tables drawn under the reason, as one not for this machine has them.
- They are read only: the server sends such a plugin no asks, so the page draws neither an ask's button nor a form's.
- The Linux firewall 0.8.1 puts "What the firewall needs here" there, and inside WSL its "Under WSL" table.

Tests: the branch, and that what it draws is read only.

## 0.28.0 (2026-11-16)

A job refused before it begins is offered as a second confirmation, as an ask's refusal is. liminal-libs 1.55.0's GeoIP
install (the firewalls' World Wide Web tab) runs as a job, a 60 MB download with its progress in the plugin's panel, and
refuses until its licence is accepted, naming the argument that accepts it (`accept_licence`).

- `start_hook_job` waits up to `JOB_REFUSAL_S` (1 s) for the job's first line or its end. A refusal before the first
  line that names an accepting argument comes back as an ask's refusal does: 400, with the plugin's words and `accept`.
  The page then offers its second confirmation and asks the job again with that argument true; platform.js needed no
  change, since its accept step resends the same job form. The refused job is forgotten, and the one before it kept.
- Every other refusal still ends as the job's error, in its panel, as before.
- A job's end now wakes a panel's read waiting on its lines (`Setup._run` ends with `output.finish()`).
- A job hook that prints nothing in its first second (Docker's pull, while it checks the engine) gets its 202 up to
  1 s later.

Tests: a job refused before its first line answers 400 with the plugin's words and what accepts it, leaving no job to
follow; asked again, accepted, it runs as a job, one at a time, its lines followed to its answer; refused once more,
the last job is what the page still shows.

## 0.27.0 (2026-11-15)

A plugin's own tabs. The user, 2026-11-14: "so for the firewall's both are going to get a 'world wide web view'"; "there
needs to be a way to 'filter' (another tab)".

The tabs a plugin declares (liminal-libs 1.54.0's `MachinePlugin.TABS`) come after Main and API, each at #name/<id>.

**When a tab is asked.** The page asks a tab's hook every `every` seconds: a POST to api/machines/NAME/ask, with no
arguments. It asks only while all of these hold:
- the tab is shown;
- the page is visible;
- when the charts app shows the platform in its bound frame, that frame is drawn.
So a capture behind a tab stops when nobody looks: the user's decision, "only while you look".

There is one ask at a time per tab, kept across leaving and coming back, and a late one is said.

**What the page draws.** Whatever the hook answers:
- a globe (liminal-globe.js);
- charts, forgotten once no longer drawn;
- connections with their filters (direction, flagged, labels, search), flagged rows first, read by own keys only;
- tables, forms and actions.
The parts are not announced again on every redraw.

**The server.**
- It sends each plugin's `tabs`: at most 8, and never Main or API, setup, settings, scan, run or a job hook.
- A tab's hook is a read: noted as such in Connections, and kept out of the log.
- A server before 0.27.0 sends no tabs, and the page then shows Main and API as before.

Needs liminal-libs 1.54.0.

## 0.26.0 (2026-11-15)

Two more sections in the list on the left, built the way Cloud plugins is (the user: "platform needs a virtualization
plugins section"; "just like cloud plugins"; "then OS plugins"). The list is now This machine, Machine plugins,
Virtualization plugins, OS plugins, Cloud plugins, AI assistants. Each plugin names its own section with liminal-libs
1.51.0's `MachinePlugin.SECTION`, and the server now knows two more words for it:
- "virtualization": a hypervisor's or a container engine's plugin (Hyper-V, libvirt, LXD, Docker, Kubernetes, Windows
  containers);
- "os": an operating system's plugin (WSL's distributions, and the Windows and Linux administration and firewalls).

The machine's own page draws a table for each section that has plugins, each with a line saying what it holds. A section
is drawn only when it has plugins, and with no plugin at all Machine plugins says so. A server older than 0.26.0 says
"machine" for these plugins, so they stay under Machine plugins there, as before.

## 0.25.0 (2026-11-14)

The cloud plugins have their own section in the list on the left (the user: "classify the cloud plugins under the 'cloud plugins' section which should be on the far left"). The list is now This machine, Machine plugins,
Cloud plugins, AI assistants. Each machine plugin's overview row and status carry its `section`, from liminal-libs
1.51.0's `MachinePlugin.SECTION`: "machine" unless the plugin says "cloud". The machine's own page lists the cloud plugins
in a Cloud plugins table of their own. A server older than 0.25.0 sends no section, and the page then draws every plugin
under Machine plugins, as before.

## 0.24.3 (2026-11-11)

A plugin's tabs are as they first were (the user, after three other looks: "lets go back to the original tab layout";
asked which, the first): the plugin's title, then Main and API (APIs for several) as two small words beside it, the one
shown in the accent on a line of it. 0.24.0's bordered buttons, 0.24.1's lines with a rising stroke and 0.24.2's
address are gone.

## 0.24.2 (2026-11-11)

A plugin's tabs read as an address (the user: "the tabs for the plugins should mirror the format of a URI address
[plugin] : /  / module1 / module2 / module3"): the plugin's name, a colon and two strokes, then its modules with a
stroke between two: `Windows Firewall : / / API`. The name is the main page and the page's heading still; the one shown
is in the accent, on a line of it. 0.24.1's line and rising stroke under each tab are gone. The strokes are drawn, not
read out: a screen reader hears the tabs alone.

## 0.24.1 (2026-11-11)

A plugin's tabs as the user drew them ("tabs should look more like this \"Windows Firewall___/: API___/: MISC\""): the
plugin's own name is the first tab, its main page (and the page's heading still); then the others, in capitals. Each
tab is a label on a line that ends in a rising stroke, with a colon before every tab but the first; the one shown has
its line and stroke in the accent. 0.24.0's bordered buttons and the tab called Main are gone; the API tab says API
whether a plugin attaches to one or to several.

## 0.24.0 (2026-11-11)

Connections' sphere comes nearer and goes farther (the user: "i need to be able to zoom in and out the connections").
The wheel over the sphere, about the pointer (what is under it stays under it); a pinch of two fingers; − and + at the
head, with the sphere's measure between them, which is the way back to the whole sphere; the keys + and −, and 0 for
the whole sphere, when the picture has the focus. From half its size to six times. Nearer, a drag still turns the
sphere and Shift and a drag moves the picture; the parts grow a little with it, so their names stay readable; a part
picked comes to the middle of what is shown. What is outside the picture is cut off, not drawn over the page. The
wheel scrolls the page as before anywhere but over the sphere. The page's files alone changed: a platform already
running serves them at its next reload.

A plugin's tabs look like tabs (the user, of 0.22.0's two small grey words with a thin line under one: "also i don't
see tabs"): each a button with its own border and ground beside the title, the one shown filled in the accent.

## 0.23.0 (2026-11-11)

Connections is a sphere (the user: "for the #connections, lets treat the plugins like a peripheral interface, and have
them on the outer periphery, which is a sphere, objects insantiated using the plugin, orbit the plugin on the
peripheral, the login/platform object is at the center, logic and intermediary interfaces (abstractions) are on the
middle periphery, which talk to the plugins and the primary application (platform/integrator/charts)"). Three shells
round one centre. At the centre the platform, with its login and who asks it (this page, a program) close by. On the
middle periphery the library's interfaces the plugins are built on (`Firewall`, `WslDistribution`, `Admin`,
`MachinePlugin`, `AssistantPlugin`): `GET /api/traffic` names each plugin's (`interface`, the nearest class of its line
that liminal-libs defines; listed in `interfaces`), and what the platform or the login and a plugin say to each other
is drawn through the plugin's interface. On the outer periphery, a sphere, every plugin, those of one interface
together; the ones nothing was said to are drawn too, dimmed (`quiet` in the answer). Round a plugin, in orbit, what
was made or reached with it: the programs it ran, the hosts and apps it reached, the Docker instances it gives (what
the platform itself reached orbits the centre).

The sphere turns slowly by itself and is turned by a drag, a finger moved sideways or the arrow keys; it rests under
the pointer and while a part is picked, which is brought to the front, beside the centre. An interface picked lights
its plugins and what goes through it. The far side is fainter and its names are left out. Nothing moves by itself for a
reader who asked for reduced motion. The lines' classes, widths, movement and dots, the legend, Pause and the table are
as they were, and **Columns**, beside **Sphere** at the head, draws the picture as it was (the choice is kept in this
browser). A platform started before this release names no interfaces: its plugins are grouped as machine plugins and
AI assistants.

## 0.22.0 (2026-11-11)

A plugin's page has tabs, and its APIs a tab of their own (the user: "now i need tabs for the main page of each plugin,
each plugin has a tab for the API, and on the APIs organize each API description so that they can expand and contract
so they take up less space, kind of like the firewall"). Beside a plugin's title: **Main**, what its page showed until
now but the APIs, and **API** ("APIs" when it attaches to several), what it attaches to. The switches stay at the
right. The tab is in the address after the plugin's name (`#wsl-gentoo/api`), so a reload or a link keeps it; another
plugin picked opens on its Main; the machine plugins and the AI assistants have them alike, whatever their state. On
the API tab each API is one line with a round (+), as the firewall's groups have: its maker, name, form and version
and how much of it is used here; opened, its description, and its parts and its calls as two more such lines (the
library's folded cards, liminal-libs 1.50.0; with an older library the cards are drawn whole). Closed at first, but a
plugin's only API; what was opened stays open across the page's refreshes and in this browser. While the API tab is
shown the plugin is still asked at its interval, and only its cards are drawn again when what it learned changed, the
line or link that had the focus keeping it. The tabs are a list in the page's script (`TABS`), for the next one.

## 0.21.0 (2026-11-11)

The page shows at once and the plugins pop in as each answers (the user: "when starting platform there is a long pause
before anything is visible, there needs instead to be a way that all plugins pop in to existance after loading, and that
perhaps the main icon/page should show loading status"). The pause was not the start (under a second) but the page's
first question: it asked the whole status, which asks every plugin one after another, and drew nothing until the last
had answered (nine seconds on the user's PC with 22 machine plugins, the Windows firewall alone almost five). Now the
page asks `GET /api/overview` first, which asks no plugin anything: the app, this machine and every plugin by its name,
title and icon, enabled or not, hidden or not. It draws from that at once, every plugin in its place in the list,
dimmed, "loading"; then it asks each plugin for its status on its own, all at the same time (`GET /api/machines/NAME`,
and the new `GET /api/assistants` and `GET /api/docker` beside `GET /api/instances`), and each comes alive as its answer
arrives: its row in the list, its line in this machine's table, its icon popping into the tray. A slow plugin holds no
other back, and one picked before its answer is in says it is being asked. The loading status: a ring round the chip
(the platform's own icon) filling with the answers, its tooltip counting them, and a line at the list's head ("Loading
plugins: 7 of 27") while the page fills for the first time. When everything is asked again later (a switch thrown, a
setup ended) what the page holds stays as it is until each new answer comes, the chip's ring alone showing it; that
takes as long as the slowest plugin now, not as long as all of them together. The tray follows a plugin asked on its
own at once (it followed only a whole status, else a minute later). A platform started before this release has no
overview: the page asks it the whole status, as before. `GET /api/status` is as it was (the command line's status).
Nothing moves for a reader who asked for reduced motion.

## 0.20.1 (2026-11-11)

What the audit before any cloud key went in found here: a change asked of a plugin is logged by its name and how many
arguments it had, never their values. A private key pasted into a cloud plugin's SSH-key form had reached platform.log
before the plugin refused it. A disabled plugin is no longer asked what it learned of its APIs (its card is still drawn). The command line's status
and machine commands make a one-shot app (`PlatformApp.once`): a plugin they attach starts no background work of its
own (a cloud's account reads, a Dynamic DNS pass); serve's app is not one.

## 0.20.0 (2026-11-11)

Each plugin's page shows the API it attaches to (the user: "each plugin should reflect the the API its attached to, and
present links that provide documentation, the plugin interface should more or less contain what it already has, BUT, it
should also expose more of what the API is about"; liminal-libs 1.49.0, plugin API 2.2). After what the page already
shows, a card for each API the plugin declares: its maker, its form and version, the maker's pages as links (each in a
tab of its own: the documentation, the reference, the limits, pricing, the status page, changes, the specification, the
console), what the API is about, where it is reached, how a caller proves who it is, its limits and what costs money,
the day those facts were read, what the plugin learned of it while it ran, then the API's parts and calls: the ones the
plugin uses first, the rest behind "more of the API". The machines' and the AI assistants' JSON carry `apis`,
`apiFacts` and `pluginApi`; a plugin written for an older plugin API says it does not say yet what it attaches to. A
refresh draws the card again only when it changed, so a box opened stays open.

## 0.19.1 (2026-11-11)

A plugin not for this machine shows what it would do where it applies (the user: "the administration plugins don't seem to
work right especially linux which doesn't say anything about startup"): beside its reason, its own tables (the Linux admin
plugin's sections and the unit it installs at boot, liminal-libs 1.48.0 and plugin-platform-admin-linux 0.6.0), read
only: it is asked nothing here, so no button is drawn.

## 0.19.0 (2026-11-11)

A plugin's hook asked as a job, and a table's search box (for the Docker plugin's image search; the user: "lets roll in a
way to import docker images (from various docker repos) with a search that can find things like nginx webserver or
postfix secure file server w/ all the anti-spam+++").
- A plugin names the hooks the page may run as a job (`JOB_HOOKS`); a form with `job` is posted as one (`POST
  api/machines/<name>/job {action: "hook", hook, args}`): the hook runs in a thread with the job's output as its `log`,
  each line in the job's panel as it comes, its answer (or its refusal, in its own words) said at the end; the dialog
  closes onto the panel. Only a hook the page may ask and the plugin names; one job at a time per plugin.
- A status table's `search` ({form, field, value, placeholder}): its form's text field drawn above the table as a search
  box, the form's choices beside it, asked at once on Enter or Search (such a form changes nothing: its confirm is false),
  the plugin's word beside it; what is typed kept while the table is drawn again, the caret where it was.
- A form with nothing to fill and nothing to confirm (a row's Details) is asked as it opens.
- Mended with it: a job's thread starts before the busy check's lock is let go (two asks at once could start two jobs,
  installs and updates too); a hook job's answer is kept as JSON can say it (it is shown with the plugin's status); its
  panel is brought into view and keeps its title after a reload; its end draws that plugin's tables alone, the focus kept;
  a plugin page's refresh asked while another is shown leaves that one's timer alone (a search answered after you moved
  on had stopped it); the search box gives the keyboard back after a search, its last word goes with Clear, and only a
  form whose confirm is false is drawn as one.

## 0.18.1 (2026-11-10)

The open page keeps its login in touch (the user, of being signed out after ten quiet minutes: "Yes, fix both"). The
login app started for the platform ends once no page has been in touch with it for ten minutes (LIMINAL_QUIET_SECONDS),
and the platform's page was in touch only as it opened, so a reload or your account after that found you signed out
while you were using the platform. While a page is open, shown or not, it asks the login every minute whether you are
still signed in (`login/api/status`, passed on with your cookie), which keeps the login in touch; the login ends ten
minutes after the platform's last page closes. Signed out meanwhile (in another page, or the session over), or a login
that ended anyway and was started again (every session lost): the sign-in again; coming back to the page asks at once;
no answer (the platform stopped, or its login could not be started): asked again a minute later, the page left as it is.
On liminal-libs 1.46.1, whose sign-in covers the page by its file's own name too (a page opened at /index.html while
signed out would otherwise reload into itself every minute).
- Your account takes a theme chosen after it opened: painted again in place (it kept the theme it first opened in, and
  with the login drawing no colour of its own round it, liminal-login 0.15.3, the old theme showed inside the new);
  one not loaded yet and out of sight is made again when next opened.
- With liminal-login 0.15.3 the sign-in, your account and the charts' bound view show no box of the login's own round
  it, in every theme.

## 0.18.0 (2026-11-10)

The platform inherits the login app (the user: "we need to shift over to platform, but make sure that the platform
inherits the login app so we can login to platform"; "using secret user"), on liminal-libs 1.46.0:
- Its own login at LIMINAL_PLATFORM_LOGIN_URL (http://127.0.0.1:8796; "none": none), started for it when nothing
  answers, as its superclass: the platform's users apart from the charts app's (the login's folder `platform/`), the
  pairs the platform's plugins ask for asked of the platform.
- The page opens on the sign-in (the login app's page; type secret and click the lambda) until the browser is signed in;
  then the platform.
- The login's lambda after a divider at the rail's end: your account (who you are, your keys, the pairs the platform's
  plugins ask for, sign out) over the main area; the rail's own icons take you back. Signing out there brings the
  sign-in again.
- The tests never reach or start a login app (LIMINAL_PLATFORM_LOGIN_URL=none; one test plays it).

## 0.17.0 (2026-11-10)

Touch screens and the on-screen keyboard (the user: "let's do an update. I want to support touch as well as mouse
clicking on the interface ... We'll make sure it works across all apps"; "Support for virtual keyboard on tablets and
phones"), on liminal-libs 1.42.0's touch.js, which the page loads right after theme.js, and the viewport's
`interactive-widget=resizes-content` (Chrome on Android makes room above its keyboard). A mouse and a hardware keyboard
work as before. A long press on a plugin's icon in the tray opens its menu (Hide, Disable) on every device, an iPad's
too, through the library's menu, headed by the plugin's name; a long press on anything with a tooltip shows its words in
a bubble. On a touch screen the words no finger can hover are on the page: why a rule is in its group, under its name;
the note of the group picked in Move to, beside it; a disabled button's reason, beside it; what a tap on a row of a
table chosen from does, above it. A tap beside a rule's box chooses it, a box in Connections is picked anywhere in its
row, targets are about 40 px (liminal.css) with room between a row's buttons, and no hover highlight sticks after a tap.

The login terminal is kept alive across the page's redraws: its panel stays where it is and the page is drawn around it,
so a redraw never closes the keyboard nor drops a word being typed (nor scrolls the terminal back to its end); it stays
while this PC's check is asked again, and when the platform does not answer a refresh for a moment, which is said at the
head of the plugin's page rather than in place of it. Its lines keep following their end while the keyboard makes them
shorter (and while a phone's bars come and go): a scroll up lets the end go, a scroll back to it takes it again. On a
touch screen a row of the keys a phone's keyboard lacks sits under its lines: Esc, Tab, Ctrl (held for the next key: a
letter typed then is its control code, an arrow a word over), the four arrows, ^C, ^D and Paste (what is copied, read
through the clipboard, which a page on localhost may read once the browser allows it). An Android keyboard's typing
reaches the shell: the word it composes shows at the cursor until it is done, then is sent, and a key of the row sends
it first, as typed (Tab completes it; Ctrl applies to the next character, not to it); its Backspace always arrives (the
box keeps one unseen character to delete). A hardware keyboard's own composing (an IME, a dead key) shows nothing new. A
tap on the terminal brings the keyboard back, even after it was put away, and leaves it as it is while it is up (a word
being composed goes on); it lets go of a word pressed and held to copy; a pen's drag selects to copy as a mouse's does.
Opening or showing a terminal by a tap brings it into view without calling up the keyboard; on a touch screen the cursor
is kept in view sideways, and the head says "tap, then type; press and hold to copy" (beside the mouse's words on a
computer whose touch screen sits beside its mouse, alone on a phone or a tablet).

A plugin's form, opened by a tap, shows its heading first, so no keyboard covers the dialog before a field is tapped (a
mouse or a keyboard still finds the first field focused), and a field to fix after Review is brought into view rather
than focused. The dialog fits what the keyboard leaves (at the top of what is seen where the keyboard lies over the page,
as on an iPhone), the field typed in is kept in view with its label and note, and its buttons are held at its foot on a
phone or while the keyboard is up. Each field calls up its keyboard: a number its digits (with a minus where it may be
below 0), a text typed as it is (no capitals, no corrections), a secret kept out of password managers (no longer offered
a new password). A form's field may name its own with `keyboard`, one of the library's kinds its type takes: plain,
text, name, search, email, url, number, decimal, ticker, username or code for a text; number or signed for a number
(signed is a number's alone: its minus is the number field's keyboard's); secret, key or password for a password. The
keyboard's Enter says Next on every field shown but the last and moves there; the last one's sends the form, as Enter
does.

Below 700 px wide the panes are one column (liminal.css); here a plugin's head wraps, Connections' picture scrolls
sideways at a size its words can be read, and a terminal is at most 45% of the height. The library at 1.42.0 or later.

## 0.16.0 (2026-11-09)

The firewalls' System and Application grouped again (the user: "lets group by application under apps or system, try
best to organize under system and applications. Like system has 'core networking' or WSD or UPnP or RA Server or Remote
Assistance or network discovery or ... applications has like starcraft or edge"; "try to group the system by
'services'"; "also rules that are turned off should be shown as well"): an open System shows a heading per service (Core
Networking, Network Discovery, Remote Assistance...) and an open Application a heading per application (StarCraft II,
Microsoft Edge...). Each heading is indented under its group on a paler band, its title smaller than the group's, with
its own (+) to open it and (−) to close it, a box choosing every rule it lists, how many rules it holds and, when not
every one is listed, how many are. A heading is closed at first and kept open in this browser as a group is; while its
group lists 30 rules or fewer (after a Find, or a narrow choice of the rules shown) it is open at first, and one closed
then is kept closed in this browser. An open heading lists its rules under it, indented as it is; the group's rules with
no service or application follow the headings, flush with the group, a line above them. Rules moved into System or
Application open the heading they go under. A group's box still chooses every rule it lists, those under its headings
too; Other and the labels stay single lists, and Move to is as it was. A rule turned off is listed dimmed and says so,
over its name and to a screen reader; it is chosen and moved as any other. While the tables are drawn again every 30 s,
the focus stays on the (+), (−), box or Move to it was on, and this browser keeps up to 2000 groups and headings open
(200 before). The headings come with liminal-libs 1.41.0's firewall tables; a table without them is drawn as before.

## 0.15.0 (2026-11-09)

A plugin's settings as entries on its page (the user: "the namecheap plugin is very sparse, it should have entries for
login credentials api key etc.."): every setting a plugin declares (its keys: the Namecheap plugin's API user, API key,
account acted on, whitelisted address, sandbox, Dynamic DNS password, hosts and minutes; an AI assistant's key and
account) is a row under "Settings": its label and variable, set (✓), not set or optional, where to get it (its hint),
Enter… or Change… opening the settings dialog with that one field, and Forget… for one set (confirmed; it is removed
from where it is kept). All settings… opens them all at once, as Settings… did. A value is never shown back.

## 0.14.0 (2026-11-09)

Update packages among the tasks (the user: "move the update packages on to the TASK"): a task `{job: "update"}` draws the
packages' update button in the Task bar (busy while a job runs), its terminal panel titled by the install it updates;
the row above the installs keeps neither Update packages nor the terminal for a plugin with installs to choose from. The
update job of such a plugin (one with `chosen`) is not held back by its own install's check: it updates the one chosen
and says itself when that is not there.

## 0.13.0 (2026-11-09)

A table chosen from by a click on a row, its tasks above it (the user: "instead of chosen, put task and for the tasks lets
do terminal, start, pause, stop, allow selection of the linux install by clicking on the list"; "tasks also include
uninstall"): a table with `select` {hook, value} (liminal-libs 1.37.0: a WSL plugin's installs) draws its rows to click,
the chosen one marked, its name a button for the keyboard; a click asks the hook with the row's key and draws the plugin
again. Its `tasks` {title, subject, actions} sit above it: "Task  Ubuntu  Terminal  Start  Pause  Stop…  Uninstall…". A
button (an ask, a form's, the terminal's) is drawn `disabled` where its task does not apply now (Pause while stopped).

## 0.12.0 (2026-11-08)

The terminal into the install chosen (the user: "for the WSL plugins, they need to list all the 'operating systems' that
are installed under the plugin's regime"; "also the ability to uninstall and select which one to terminal in to";
"basically a selector for different installs"): a WSL plugin's status says which install its terminal opens into
(`terminalInto`: liminal-libs 1.36.0's selector), so its button says "Open a terminal in Ubuntu", and a table's action
`{terminal, title}` draws that button under the installs. Open while a terminal into another install is open, the page
closes that one and opens the chosen one's; the platform does the same when the plugin's terminal command changed
(`open_terminal` asks the plugin first), and titles it with the plugin's `terminal_title()` when it has one.

## 0.11.0 (2026-11-08)

A plugin's table in groups (the user: "for both firewalls, i need to have groups, like system or application and then
unassociated rules not tied to a specific application or system process can be in an other, i can create labels, like
system or application, as well and move the rules in to that"; "just use basic expansion like a (+) to open and close
labels"): a table with `groups` (liminal-libs 1.35.0's rulegroups: the firewall plugins' Rules) is drawn as a heading per
group (its title, how many rules, what it holds, a label's Rename… and Remove…) with (+) to open it and (−) to close it,
closed at first and kept open in this browser; a box to choose each rule, the heading's box choosing every rule the group
lists; under the table, Move to with the groups and labels and Its own group, asking the plugin's move hook with the
keys chosen. A rule moved shows where it came from; why a rule is in its group shows over its name. The choice, the
groups open and the group picked last hold while the tables are asked again every 30 s.
`LIMINAL_PLATFORM_LOGIN=memory`: a scratch preview's login, a copy of the process's environment keeping what the page
saves (a setting, a label) in the process alone, never the user's environment.

## 0.10.3 (2026-11-08)

The dock switch says just Visible or Hidden (the user: "the dock hidden visible switch literally needs to say hidden (not
lit) and visible (lit)"; "don't say 'from the dock'"; "just hidden / visible"): lit, the plugin's icon is on the right
(once it is active); not lit, hidden. The tray's right click offers Hide beside Disable; the log says "hidden" or
"visible".

## 0.10.2 (2026-11-08)

A hide switch beside enable (the user: "all plugins need a hide switch next to enable for the dock on the right"): on
every plugin's page, machine plugin or AI assistant, a second switch hides its icon from the dock on the right while the
plugin stays as it was (enabled or not, attached, asked); off, the icon is back in its place once the plugin is active.
The tray's right click offers Hide from the dock beside Disable. Kept in the platform's plugins.json beside the disabled
ones (`hidden`); `POST /api/plugins/<name>/hidden {on}` answers with the tray as it is now; each status says `hidden`.
The dock now holds the active AI assistants too, after the machine plugins, each by its maker's mark.

## 0.10.1 (2026-11-08)

Each plugin by its maker's mark (the user: "for the AI icons, lets use the respective mascot/icon from the business,
logo, etc.."; and for the WSL distributions, the firewalls, Namecheap, Docker, Kubernetes, LXD and Hyper-V the same): the
AI assistants are drawn with their own icons (`icon` in their status, from the plugin's ICON; the chart when one has
none) in the list, on their page and in Connections, as the machine plugins were. The marks themselves are liminal-libs
1.33.0's icons. Needs liminal-libs>=1.33.0.

## 0.10.0 (2026-11-08)

Connections (the user: "the root plugin (platform) will need to visually illustrate how plugins are connected to each
other or to the main app/plugin/icon via IPC, all requests and interactions should be classified and give the user a
way to understand how the app and it's plugins communicate, visually"): a view of its own under This machine, drawing
who talks to whom as it happens. On the left who asks the platform (this page, a program); in the middle the platform
and its login; its plugins (each in its state); on the right what they reach (programs, hosts, the framework's other
apps on this machine). A line for each link and class (read, change, ask, stream, attach, login, process, network) in
the class's colour, its width how often; it moves while it carried something in the last seconds and a dot runs along
it for each new interaction (still, with reduced motion). A box picked shows its own links and rows (Its page opens a
plugin's); the legend's classes switch off and on; Pause holds the picture. The latest interactions under it, the same
one said again within 30 s one row, counted, with how long each took and whether it failed. Never a value: a setting by
its name, no hook's arguments, a program by its name alone, a host by its name and port.

- `GET /api/traffic` (liminal-libs 1.32.0's `App.connections`): every platform plugin in its state, attached or not;
  one disabled or not valid that nothing was said to is left out and named in `hidden`.
- Noted: the page's requests in their class (a terminal's and a job's output streams, a hook asked by name an ask), each
  plugin's presence, status, check, validity and hooks asked (the reads apart), a setup started and ended, a
  terminal opened, typed into and closed, a command run, what the platform and each plugin read and keep through the
  login (each plugin lent a login noting it: `TRACE_LOGIN`), the programs and hosts the platform and its plugins reach
  (`WATCH_OUTSIDE`: one audit hook, the calling code naming who).
- Needs liminal-libs>=1.32.0.

## 0.9.0 (2026-11-08)

A plugin's settings entered on its page (the user: "i need a way to put my credentials in to the namecheap plugin and
allow it to function"): **Settings…** on a plugin's page (a machine plugin, valid or not yet; an AI assistant) asks for
each key it declares (KeyVar), a secret typed hidden; a field left empty keeps its value and no value is ever shown
back or logged. `POST /api/plugins/<name>/settings {values, forget}` keeps them through the platform's login
(liminal-libs 1.31.0's `Login.save`: the user's environment variables until the login app holds them), only the
plugin's own keys, then tells the plugin (`settings_changed`, when it has one); `GET /api/machines/<name>` says each
setting set or not. The platform's login reads the variables saved after it started too (`EnvironmentLogin(saved=
saved_variables)`), and is lent to a plugin not yet attached, so its settings make it valid. An assistant's missing key
now points to its Settings.

## 0.8.0 (2026-11-08)

A plugin's paths (the user, on the hw-stats plugin's port checks: "the check needs to validate the computer, the
router/gateway to the computer, then the internet to the computer, and graphically show traffic moving between the
three different checks"): a plugin's status may hold `paths`, each its hops in a row (`nodes`: id, title, sub, state)
and the links between them (`links`: from, to, title, state), drawn as a picture: the internet a globe, a router a box
with its antennas, a computer a screen; each in its state (idle, checking, done, ok, warn, fail, unknown) in the
theme's colours. Traffic moves along a link being checked (and, slower, one it got through); a link that stopped it
is crossed; beneath, the conclusion (`said`) and what each hop showed (`lines`). A path is drawn again only when it
changed, so the moving traffic is not restarted by every refresh, and the plugin is asked again every second while a
path is checked (`running`). Moving traffic stays still for those who ask for reduced motion.
A confirmation's title fills its `{field}`s too ("Check the way in to port 8795?").

## 0.7.0 (2026-11-08)

A table's own choices and buttons (the user, on the hw-stats plugin's Ports table: "there needs to be a refresh button
and port selector for PORTS"): a plugin table's `options` (a choice group, as status.options: a hook asked with the
value chosen) are drawn above its rows, and its `actions` may ask a hook by name (`{hook, args, title, note}`, as
status.actions) beside the buttons opening forms. A form whose `confirm` is false changes nothing on the machine (the
ports a table lists): it is asked as soon as it is filled. One choice-group and one ask-button maker serve the plugin's
own options and actions and its tables'.

## 0.6.0 (2026-11-08)

A plugin's forms: its status's `forms` are drawn as forms for one of its hooks, so the page can change what a plugin
manages with a confirmation instead of the command line (the Namecheap plugin's records set and removed:
plugin-platform-namecheap 0.2.0). A form names the hook, its fields in the order of the hook's arguments (a label,
text, a number, a choice with its notes, a fixed value, a default, a field shown only for some choices) and the words of
its confirmation. A button opens it: one of the actions, a button under a table (a table's `actions`), or a button in a
row's cell (`{form, title, values}`, the values filling its fields: a row's Remove). The page's one dialog holds the
form, then the confirmation naming the exact change (the plugin's words with the values filled in, and each value by its
label), then the plugin's answer in words (`said`, `lines`, a fault when `ok` is false); a refusal or a failure is said
in the plugin's own words. A form with nothing to fill goes straight to its confirmation. The dialog sits outside what
is drawn again, so the tables asked every 30 s leave what is typed as it is; a table button focused is focused again
after they are drawn. A plugin table's long words (a DKIM record's host name, a long address) wrap in their cells, so a
row's buttons stay in the column instead of behind a sideways scroll.

A refusal can name the argument that accepts it (the exception's `accept`; the error answer of `POST
api/machines/<name>/ask` carries it, and the plugin's own `words`, since this release): when the form has that argument
as a field of type accept, the page offers it as a second, explicit confirmation (the field's own words) that sends the
same arguments with it true, never before (the Namecheap plugin's `accept_ddns_reset`, for zones with Dynamic DNS hosts).
An acceptance holds for the one change confirmed: a change made again (Back, Change it) is asked to be accepted again.

## 0.5.0 (2026-11-08)

A plugin's actions: its status's `actions` ({hook, args, title, note}) are drawn as buttons at the head of its page, each
asking one of its hooks by name with its arguments, as a table's buttons do (the Namecheap plugin's Refresh and Update DNS
now: plugin-platform-namecheap 0.1.0). Only the actions the platform may ask of it now are drawn. A button asked is busy
until the answer comes (a plugin's action may take seconds), then the page is drawn again; a refusal shows at the head
of the page and the button is free again.

## 0.4.3 (2026-11-08)

A shown plugin's tables are asked again every 30 s while it is on the page (the user: "Yes, do it" to the page
refreshing a WSL distribution's services table on its own): a WSL plugin's services (also while its distribution is
stopped, so the table shows once it runs), an admin's services and startups, a firewall's rules. Only the tables are
drawn again: a terminal or a job's panel beside them is left as it is. The day's figures are asked of a charted plugin
only. Nothing is asked while the page is hidden.

## 0.4.2 (2026-11-08)

A plugin not for this machine at all (its status says `applies` False: Linux administration on Windows or in WSL; the
user: "the scope of linux administration is only on native linux O/S") is shown as such: disabled, "Not for this
machine" and its reason on its page, in the list, in this machine's table and on its switch, and no setup offered,
since none can make it valid here. A plugin not valid yet keeps its setup or install as before.

## 0.4.1 (2026-11-08)

The terminal's typing (the user: "in the terminal, characters repeat"; "the character entry is not great for the term"):
the page keeps one read open, held by the platform until the shell prints (`?wait=`, at most five seconds), so the echo
shows at once and nothing is drawn twice (two reads at once had drawn the same output twice); the keys go through a
hidden text box, as web terminals do, so composed characters, other layouts and a paste arrive whole; a terminal open
again shows its last lines. A job's panel is read the same way.

## 0.4.0 (2026-11-07)

A plugin that installs a system shows its check of this PC and unlocks the install only when every criterion is met (the
user: "each plugin should have a scheme for checking the environment to see if it supports installing the operating system
it has in its name, if the criteria are met according to the O/S, then the install method should be not locked out"):
`GET /api/machines/<name>/check`, the page's list of criteria with Install and Check again; the setup's own install steps
locked the same way, the steps that prepare this PC (wsl, update, version) never. A job (the install, a step, the
packages' update) pops up a terminal panel that shows what it prints as it comes ("after the install is run a terminal
pops up in the plugin and shows the install progress"): `POST /api/machines/<name>/job {action: install|update}`, `GET
/api/machines/<name>/job?since=N`. Once installed, Update packages ("the user can use the plugin to update the
environment's packages") and Open a terminal ("the plugin also allows for a user to login through a terminal in to the
environment"): `POST /api/machines/<name>/terminal`, its `input` and `close`, `GET ...?since=N`; a terminal no page reads
for two minutes is closed. `terminal.js` draws a shell's output (colours, progress lines, readline's editing) and sends
the keys typed.

## 0.3.0 (2026-11-07)

A plugin not in a valid state is disabled until it is (the user: "if a plugin is not in a valid state it has to be
disabled, and thus shaded out on the left side"; "there are no WSL-liminally scoped installs, so all three WSL plugins
are invalid"; "only hardware stats and preferences seem valid atm"): its state is active, disabled (the user's) or
invalid, with why (the plugin's own word, liminal-libs 1.24.0, else not present); not valid, it is shaded in the list,
out of the tray, detached, offered no asks, its switch held off with the reason; its setup stays, being what makes it
valid, and it is active again by itself once valid. The AI assistants have the switch too ("theres also no disable or
enable on the AI assistants"): valid with a key set and a plan with API access, attached while active; `POST
/api/plugins/<name>/enabled` for any platform plugin.

## 0.2.2 (2026-11-07)

A plugin disabled or enabled shows at once in every view: the tray, this machine's table and its lists, the list on
the left, the plugin's page and switch (the user: "when i right click disable on icon menu it doesn't reflect in 'this
machine' state or plugin on/off": the page waited for every plugin's status, 5 to 8 s, and a refresh of the shown
plugin asked before the change could bring the old state back). The platform's answer for the plugin follows, then
the rest; answers asked before a change are dropped. The tray's list follows a change without asking every plugin
again. A disabled plugin is shaded darker in the list ("on the left hand side, shade darker the plugins that are not
enabled"), brighter while pointed at, focused or selected.

## 0.2.1 (2026-11-07)

A theme chosen is applied to the page at once (it waited for every plugin's status, 5 to 8 s with the WSL plugins);
the choice shows at once; each choice has its name for a screen reader. A platform that stopped answering is said in
words ("The platform is not answering ...") rather than the browser's "Failed to fetch" (the user, 2026-11-07:
"says failed to fetch when i click on a theme": the preview had been stopped under the open page).

## 0.2.0 (2026-11-07)

A plugin disabled and enabled (the user: "allow me to right click on the icons to disable them on the right icon
menu, also allow for enable disable switch (left to right) on the plugin description when selected in the left
menu"): a right click on a plugin's icon in the tray offers Disable (the library's menu.js), and a switch at the
head of its page enables or disables it. Disabled, the platform asks it nothing, runs nothing on it, leaves its
icon out of the tray and detaches it (a plugin that samples stops); kept in the platform's folder
(LIMINAL_PLATFORM_DIR, else the data folder's platform/, `plugins.json`) across restarts. `POST
/api/machines/<name>/enabled {on}`, `liminal-platform machine NAME enable|disable`. A plugin's own figures drawn
in the middle: its status's `charts` (the library's charts.js, asked again at its interval while shown, the last
ten minutes or the last day), `tables` and `options` (choices, such as the Preferences plugin's themes). Every
page painted in the UI's theme (the library's theme.js, `GET /api/ui`). Asks that only read are not logged.

## 0.1.2 (2026-11-07)

The page as the user laid it out: "the specifics are on the right hand side before the icons on the very
right, and the larger window from the left to right is used to describe or display data"; "plugins are
better described as a list of details w/ the specifics in the right hand column, just like the charts had a
right hand column"; "active plugins, will be part of the tray on the very right side"; "use the black
boundary (around the icon) to serve as the tray border, it can stretch vertically to include more icons or
plugins". The list (this machine, its machine plugins, the AI assistants) | the selected one's data (the
plugins table and the Docker instances; a plugin's rules, services, startups, processes and setup log) | its
specifics (its state, facts and setup steps) | the tray: the chip, a divider, an icon per active plugin, in
the one box (`items()`: the machine plugins present, asked once a minute; `/api/tray`). The selection is the
address's `#name`. `/api/status` adds `active`, `assistants` and each plugin's `icon`. liminal-libs 1.21.0
(the shared three-column layout, the shield, wrench and terminal icons).

## 0.1.1 (2026-11-07)

The page takes each machine plugin as it is (the firewall and admin plugins next to the WSL ones): its own
setup steps (`steps`) and one-line `summary`; its tables, Liminal's rules (a firewall), the services, the
startups and the processes (the admin), with buttons asking the plugin by name: remove a rule, start, stop
or restart a service, start an app at logon, run, end or remove its startup. `POST /api/machines/<name>/ask`
(`{"hook", "args"}`): one of the plugin's hooks (`asks`: what its interface lists but the setup, the
settings, the scan and a command), its answer as JSON. The library at 1.20.1 or later.

## 0.1.0 (2026-11-07)

The first release: the platform app of the frame (the chip icon, port 8775): the machine's facts, Docker on
this machine, the machine plugins with their status and their setup from the page (a thread, its lines as
they come) or the command line, a command on one, the Docker instances, the platform plugins attached.
The library at 1.19.0 or later.
