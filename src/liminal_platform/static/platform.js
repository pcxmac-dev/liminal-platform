// The platform's page (the user, 2026-11-07: "the specifics are on the right hand side before the icons on the very
// right, and the larger window from the left to right is used to describe or display data"; "plugins are better
// described as a list of details w/ the specifics in the right hand column, just like the charts had a right hand
// column"; "active plugins, will be part of the tray on the very right side"; "use the black boundary (around the
// icon) to serve as the tray border, it can stretch vertically to include more icons or plugins"):
//   the list (this machine, its machine plugins, the virtualization, OS and cloud plugins, the database plugins (0.36.0),
//   the AI plugins) | the
//   selected one's data | its specifics | the tray
// The tray is the platform's chip, a divider, then an icon per active plugin, all in the one dark box. A right click
// on a plugin's icon offers to disable it ("allow me to right click on the icons to disable them on the right icon
// menu"); the switch at the head of a plugin's page enables or disables it ("enable disable switch (left to right) on
// the plugin description when selected in the left menu"). A plugin's own figures are drawn in the middle: its
// status's `charts` (the library's charts.js, asked again at the plugin's interval while shown), `tables`,
// `options` (choices it is asked to make: the Preferences plugin's themes, applied to this page at once), `actions`
// (buttons asking one of its hooks by name: the Namecheap plugin's Refresh and Update DNS now) and `forms` (one of
// its hooks asked with what the user fills in, once the user has confirmed the exact change: the Namecheap plugin's
// records set and removed). The selection is the address's #name (#wsl-ubuntu), so a reload or a link keeps it. API
// paths are relative, so the page works under a super app's prefix too.
// 0.17.0 (the user, 2026-11-10: "let's do an update. I want to support touch as well as mouse clicking on the interface
// ... We'll make sure it works across all apps"; "Support for virtual keyboard on tablets and phones"): a finger, a pen and
// the on-screen keyboard through the library's touch.js (LiminalTouch): the tray's menu by a long press (menu.js), words a
// finger needs shown on a touch screen, every field's keyboard, no keyboard called up before a field is tapped, the
// login terminal kept alive across redraws with a row of the keys a phone's keyboard lacks. A mouse and a hardware
// keyboard work as they did.
(() => {
  'use strict';

  const WRITE = { 'Content-Type': 'application/json', 'X-Liminal-Charts': '1' };
  const $ = (id) => document.getElementById(id);
  const esc = window.LiminalIcons.esc;
  // -- the API a plugin attaches to (0.20.0, plugin API 2.2; the user, 2026-11-11: "each plugin should reflect the the API
  // its attached to, and present links that provide documentation ... it should also expose more of what the API is
  // about"): its cards after what it already shows, drawn by the library's apis.js, in a box of its own that a refresh
  // draws again only when it changed (a "more of the API" box opened stays open) -----------------------------------------
  const drawnApis = {};
  function apiInner(p) {
    // a server from before 0.20.0 sends no `apis` (the page's files are read from the checkout at each request): no card
    if (!window.LiminalApis || !Array.isArray(p.apis)) return '';
    const older = `Written for plugin API ${p.pluginApi || 'before 2.2'}: it does not say yet what it attaches to.`;
    return window.LiminalApis.html(p.apis, p.apiFacts, { owner: p.name, empty: (p.apis || []).length ? '' : older, fold: true });
  }
  function apiCard(p) {
    drawnApis[p.name] = apiInner(p);
    return `<div class="plugin-apis" id="api-${esc(p.name)}">${drawnApis[p.name]}</div>`;
  }
  // -- what a plugin shares with the rest of the app (0.32.0, liminal-libs 1.63.0; the user, 2026-11-16: "for all
  // apps, and all plugins, there should be an external api tab, and an internal api tab, the internal api is for
  // interfaces the plugin shares with the rest of the app, the external should be all the SDKs/APIs the plugin
  // associates with"; 2026-11-17: "all plugins are middleware", "even for other plugins", "and then the app object
  // code"): its status's `internal`, made by the library from the plugin itself (internal.py) and drawn by the
  // library's internal.js on its Internal API tab, in a box of its own that a refresh draws again only when it
  // changed, as the cards' box is. A library without internal.js has no such tab (OWN_TABS, below); a platform started
  // before it could say (or one on an older liminal-libs) sends no `internal`: the page says so in its own words, and
  // never hands the drawing nothing. One that has the library but could not read this plugin sends `internalError`
  // (its words; why is in its log), which no restart mends: said in their place -------------------------------------
  const drawnInternal = {};
  const pickOf = (n) => `data-select="${esc(n)}"`;  // a plugin's name drawn as a button: its page
  function internalInner(p) {
    if (!window.LiminalInternal) return '';
    const hooks = Array.isArray(p.hooks) ? p.hooks.map(String) : [];  // a machine plugin's (an assistant has none)
    const named = hooks.length ? ` Its hooks, by name: ${hooks.join(', ')}.` : '';
    if (typeof p.internalError === 'string' && p.internalError) {
      return `<p class="error">${esc(p.internalError.slice(0, 400) + named)}</p>`;
    }
    if (!p.internal || typeof p.internal !== 'object') {
      const older = `This platform was started before it could say what ${p.title} shares with it, or runs on an older `
        + 'liminal-libs: restart the platform to see it.';
      return `<p class="muted">${esc(older + named)}</p>`;
    }
    const app = (st && st.app && st.app.title) || 'the platform';
    const opts = { owner: p.name, title: p.title, app, seen: '#connections', pick: pickOf };
    try {
      return window.LiminalInternal.html(p.internal, opts);
    } catch (e) {  // a shape it cannot draw: said in its place, the rest of the page drawn
      return `<p class="error">${esc(`Its Internal API could not be drawn: ${e.message}`)}</p>`;
    }
  }
  function internalCard(p) {
    drawnInternal[p.name] = internalInner(p);
    return `<div class="plugin-internal" id="internal-${esc(p.name)}">${drawnInternal[p.name]}</div>`;
  }
  const icon = window.LiminalIcons.icon;
  const Charts = window.LiminalCharts;
  const list = $('list'), data = $('data'), side = $('side'), rail = $('rail');
  // 0.39.2 (Monday list item 31; the library's docs/PAGES.md: "the right hand menu holds the 'tool' selected on the left
  // hand menu in the top portion of it's menu", and what is picked in the middle "underneath"): the right-hand menu is
  // the library's side.js panel, the tool picked on the left at its top and the row, place or part picked in the middle
  // told in full under it. A library without side.js: the side drawn whole, as before
  const Side = window.LiminalSide || null;
  const sidePanel = Side ? Side.panel(side, { app: 'platform', onPick: (p) => sidePicked(p) }) : null;
  const pickSpecs = new Map();  // what each row drawn tells when picked: its table's details, by the row's key
  if (new URLSearchParams(location.search).get('embedded') === '1') document.body.classList.add('embedded');
  let st = null;  // what the platform said last: the overview (GET api/overview), then each part's own answer (0.21.0)
  let tray = null;  // the last GET api/tray
  // 0.21.0 (the user, 2026-11-11: "when starting platform there is a long pause before anything is visible, there needs
  // instead to be a way that all plugins pop in to existance after loading, and that perhaps the main icon/page should
  // show loading status"): the page asked the whole status at once and drew nothing until the slowest plugin had answered
  // (the plugins are asked one after another: nine seconds on the user's PC). Now it draws at once from the overview, which
  // asks no plugin anything: every plugin in its place, dimmed, "loading"; then each is asked on its own, all at the same
  // time, and comes alive as its answer arrives (its row in the list, its icon popping into the tray). The chip, the
  // platform's own icon, carries a ring filling with the answers, and the list's head says how many are in.
  let loading = null;  // while the plugins are being asked: {first, total, done}; first: nothing was drawn before
  // the plugins whose answer just came in, active, by when: their rows and icons drawn popping in, once. A row or an icon
  // drawn again while it pops (the next answer in) goes on from where it was, not from its start
  const POP_MS = 340;  // platform.css's pop-in
  const poppedAt = {};
  const popOf = (name) => {  // ' pop' and where its animation is, or nothing
    const at = poppedAt[name], gone = at === undefined ? POP_MS : performance.now() - at;
    if (gone >= POP_MS) { delete poppedAt[name]; return null; }
    return { cls: ' pop', style: ` style="animation-delay:-${Math.round(gone)}ms"` };
  };
  let asking = 0;  // the number of the latest ask of everything (render): an older one changed under never asks again
  const pending = (m) => !!(m && m.pending);  // known by its name alone: asked for its status, the answer not in yet
  // the login app the platform inherits (0.18.0; the user: "make sure that the platform inherits the login app so we can
  // login to platform"): its tray after a divider at the rail's end (GET api/trays), your account over the main area
  let trays = [], loginOpen = false;
  let span = 'recent';  // the charts' range: the last ten minutes, or the last day
  const day = {};  // a plugin's charts of the last day, by name (asked apart: they move every 30 s)
  let live = null;  // the timer asking the shown plugin again
  let gen = 0;  // bumped by every change of what the page holds: an answer asked before it is dropped
  const checks = {};  // a plugin's check of this PC, by name: {at, data} | {at, loading} | {at, error}
  const jobs = {};  // a plugin's job panel (an install, an update), by name: {term, offset, open, action, running, ok, timer}
  // (0.31.0: and cancels, cancelling, cancelled as the platform says them; asked: its Cancel was clicked on this page)
  const shells = {};  // a plugin's login terminal, by name: {term, offset, alive, title, queue, timer, sending}
  const PREPARING = ['wsl', 'update', 'version'];  // setup steps that prepare this PC: never locked by its check
  const enc = encodeURIComponent;
  const hasHook = (m, h) => (m.hooks || []).includes(h);
  // 0.22.0 (the user, 2026-11-11: "now i need tabs for the main page of each plugin, each plugin has a tab for the API,
  // and on the APIs organize each API description so that they can expand and contract so they take up less space, kind
  // of like the firewall"): a plugin's page has tabs beside its title: Main (what it showed until now, but the APIs) and
  // API (what it attaches to, each API a line with a (+) that opens to its description: the library's folded cards,
  // liminal-libs 1.50.0). The tab is in the address after the plugin's name (#wsl-gentoo/api), so a reload or a link
  // keeps it; another plugin picked opens on its Main. A plugin's own tabs come after these two (tabsOf, 0.27.0).
  const hashParts = () => decodeURIComponent(location.hash.slice(1)).split('/');
  const selected = () => hashParts()[0] || 'machine';
  // 0.24.3 (the user, 2026-11-11, after the tabs were tried as bordered buttons, as labels on a line with a rising
  // stroke and as an address: "lets go back to the original tab layout"; asked which: the first): Main and API (APIs for
  // several) beside the title, as in 0.22.0
  // 0.32.0 (the user, 2026-11-16: "for all apps, and all plugins, there should be an external api tab, and an internal
  // api tab"; 2026-11-17: "i asked for a second tab for all plugins which describe the internal API like structure that
  // the app code can work with", "all plugins all apps"): Main, External API (the API tab's cards: what it sits on) and
  // Internal API (what it shares with the platform and its other plugins: internalCard). A library without internal.js
  // (before 1.63.0): Main and External API. An address that names the API tab (#name/api) opens External API (tabOf),
  // and is written again as #name/external (oldAddress, in draw)
  const OWN_TABS = [{ id: 'main', title: () => 'Main' }, { id: 'external', title: () => 'External API' },
    { id: 'internal', title: () => 'Internal API' }];
  if (!window.LiminalInternal) OWN_TABS.pop();  // a liminal-libs without internal.js: Main and External API
  // 0.27.0, a plugin's own tabs after them (the user, 2026-11-14: "so for the firewall's both are going to get a 'world
  // wide web view' that shows the globe and the routes incoming all traffic, as well as monitoring port traffic stats"; "on
  // top of the monitoring there needs to be a way to 'filter' (another tab)"): those its status declares (`tabs`,
  // liminal-libs apps/tabs.py's Tab: {id, title, hook, every}), each at its own address (#name/<id>); while one is shown
  // its hook is asked every `every` seconds and the page it answers is drawn (below, "a plugin's own tabs"). A server that
  // sends no tabs (before 0.27.0): Main and API, as before.
  const TAB_ID = /^[A-Za-z0-9_-]{1,40}$/;  // url-safe, as the address carries it (apps/tabs.py's)
  const MAX_TABS = 8;
  function declaredTabs(p) {
    // the page's own ids, in any case, and the old API tab's: never a plugin's (an older server's tabs_of lets them by)
    const seen = new Set([...OWN_TABS.map((o) => o.id), 'api', 'external', 'internal']), out = [];
    (Array.isArray(p && p.tabs) ? p.tabs : []).forEach((t) => {
      if (out.length >= MAX_TABS || !t || typeof t.id !== 'string' || !TAB_ID.test(t.id) || seen.has(t.id.toLowerCase())) return;
      if (typeof t.hook !== 'string' || !t.hook) return;
      seen.add(t.id.toLowerCase());
      const every = Math.min(3600, Math.max(1, Number(t.every) || 5)), words = String(t.title || t.id);
      out.push({ id: t.id, title: () => words, hook: t.hook, every });
    });
    return out;
  }
  const tabsOf = (p) => [...OWN_TABS, ...declaredTabs(p)];
  const hasTabs = (p) => !!p && !pending(p) && !!window.LiminalApis && Array.isArray(p.apis);  // a server from before 0.20.0 sends no apis: no tabs
  const tabOf = (p) => {  // the tab shown: the address's, when it is one of its tabs (the old API tab's: External API)
    const h = hashParts()[1], t = h === 'api' ? 'external' : h;
    return hasTabs(p) && tabsOf(p).some((x) => x.id === t) ? t : 'main';
  };
  const ownTabOf = (p) => { const id = tabOf(p); return OWN_TABS.some((o) => o.id === id) ? null : declaredTabs(p).find((t) => t.id === id) || null; };
  const tabsRow = (p) => (!hasTabs(p) ? '' : `<nav class="tabs" role="tablist" aria-label="${esc(p.title)}: its pages">`
    + tabsOf(p).map((t) => `<button type="button" role="tab" class="tab" aria-selected="${tabOf(p) === t.id}" data-tab="${t.id}" data-machine="${esc(p.name)}">${esc(t.title(p))}</button>`).join('')
    + '</nav>');
  let tabPicked = false;  // a tab was just picked: the one now shown takes the focus once the page is drawn
  const label = (k) => k.replace(/([A-Z])/g, ' $1').toLowerCase();
  // a finger, a pen and the on-screen keyboard (0.17.0, liminal-libs 1.42.0's touch.js, loaded before this file); without
  // it, the page as a mouse and a keyboard have it
  const T = window.LiminalTouch || null;
  const fingered = () => !!T && (T.lastInput === 'touch' || T.lastInput === 'pen');  // the user's last move was a finger's
  const mayFocus = () => !T || T.mayFocus();  // a field focused by code calls up no keyboard unasked
  const autofocus = (el, options) => { if (!el) return false; if (T) return T.autofocus(el, options); el.focus(options); return true; };
  const kb = (kind, more) => (T ? T.keyboard(kind, more) : 'autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"');  // a field's keyboard

  async function api(method, path, body) {
    let r;
    try { r = await fetch(path, { method, headers: method === 'GET' ? {} : WRITE, body: body === undefined ? undefined : JSON.stringify(body), credentials: 'same-origin' }); }
    catch (e) { throw new Error(`The platform is not answering at ${location.host}: it may have stopped. Start it again, then reload this page.`); }
    let out = null;
    try { out = await r.json(); } catch (e) { out = null; }
    if (!r.ok) {  // the answer kept: a hook's refusal holds the plugin's words and what accepts it (a form's)
      const e = new Error((out && out.error) || `the platform answered ${r.status}`);
      e.status = r.status;
      e.answer = out;
      throw e;
    }
    return out;
  }
  // 0.33.0: what an ask that failed says, one way for a tab's page and a globe's layer: the plugin's own words (its
  // refusal, the answer api() keeps), else the error's, else that it did not answer
  const refusalWords = (e) => String((e.answer && e.answer.words) || e.message || 'it did not answer');

  // a plugin's state (the user: "if a plugin is not in a valid state it has to be disabled, and thus shaded out on the left
  // side"): disabled by the user (the switch, the tray's right click), or not valid (set up for Liminal: its own word, why),
  // disabled until it is; both shaded in the list and out of the tray
  // -- what the plugins need of this machine (0.40.0; Monday list item 19, part two, release 1; the user, 2026-11-18: "a
  // plugin whose needs this machine cannot meet is not shown in the left-most list", and Connections gets a tab of all of
  // the plugins, "red for those that could but do not meet current conditions, shaded for those that never can here"):
  // each plugin's needs as the platform judged them, its status's own (`needs`) or GET api/needs's (liminal-libs 1.103.0's
  // frame route, the platform's report: asked every NEEDS_EVERY s while the page is shown, NEEDS_TAB_EVERY s while the
  // Plugins tab is), drawn with the library's needs.js where it is there and plainly where it is not. One whose needs say
  // met: false is out of the list and the tray, switch on or off (the user's answer 6). The older mixes: a platform or a
  // liminal-libs from before it answers 404 (the list then leaves out what its status says is not for this machine, the
  // page says to start it again and asks no more until a reload); a platform process from before 0.40.0 on the new
  // library answers with held: false (the list filtered by the route, no switch drawn, the words under the list); an
  // older page draws this server's new state as not valid (valid: false; of the machine, applies: false) ---------------
  const NEEDS_EVERY = 30, NEEDS_TAB_EVERY = 15;
  const NEEDS_OLDER = 'This platform, or the liminal-libs it runs on, was started before it judged its plugins’ needs: start it again to see them.';
  const NEEDS_UNHELD = 'This platform judges its plugins’ needs but does not hold them by them yet: start it again.';
  const NEEDS_NO_SWITCH = 'This platform does not take the internet switch yet: start it again.';
  let needsAnswer = null, needsGone = false, needsTimer = null, needsAsking = false, needsAt = 0, needsPicked = '';
  const ND = () => window.LiminalNeeds || null;  // the library's drawing (needs.js); without it, the plain one below
  const needsRow = (name) => ((needsAnswer && Array.isArray(needsAnswer.plugins) ? needsAnswer.plugins : []).find((p) => p && p.name === name)) || null;
  const needsOf = (m) => (m && m.needs && typeof m.needs === 'object' ? m.needs : ((m && needsRow(m.name)) || {}).needs) || null;
  const unmetMachine = (m) => { const n = needsOf(m); return !!n && n.met === false && n.sort === 'machine'; };
  const unmetNow = (m) => { const n = needsOf(m); return !!n && n.met === false && n.sort !== 'machine'; };
  const unlisted = (m) => !!m && (unmetMachine(m) || unmetNow(m) || notHere(m));  // out of the list, the tray and This machine's tables
  const userOff = (m) => m.enabled === false;
  const invalid = (m) => !userOff(m) && (m.state === 'invalid' || m.state === 'unmet' || m.valid === false);
  const off = (m) => userOff(m) || invalid(m);
  const whyOf = (m) => m.why || (unmetMachine(m) || unmetNow(m) ? needsOf(m).why : '') || 'not valid';
  // not for this machine at all: no setup offered (0.40.0: its needs say so too, before its status is in)
  const notHere = (m) => (invalid(m) && !!(m.status && m.status.applies === false)) || (!userOff(m) && unmetMachine(m));
  const chipOf = (m) => (pending(m) ? '<span class="chip wait">loading</span>' : !userOff(m) && unmetNow(m) ? '<span class="chip">not met now</span>' : off(m) ? '<span class="chip">disabled</span>' : '<span class="chip up">active</span>');
  const stateLine = (m) => (pending(m) && !unmetMachine(m) && !unmetNow(m) ? 'loading…' : userOff(m) ? 'disabled' : notHere(m) ? `not for this machine: ${whyOf(m)}` : unmetNow(m) ? `not met now: ${whyOf(m)}` : invalid(m) ? `disabled: ${whyOf(m)}` : (m.status && m.status.summary) || 'active');
  function say(name, text) {  // a plugin's trouble, at the head of its page
    const el = $(`err-${name}`);
    if (el) el.textContent = text || '';
  }

  // -- the tray: the chip, a divider, an icon per active plugin, in the one dark box ------------------------
  // the active plugins, none hidden, in the platform's order (0.10.2: the machine plugins, then the AI assistants;
  // 0.31.0: then the machine plugins of the AI section, the inference plugins before the harnesses; 0.34.0: then the
  // protocols)
  function drawRail() {
    const sel = selected();
    const items = ((tray && tray.items) || []).filter((i) => { const p = i.kind === 'plugin' && st ? pluginOf(i.id) : null; return i.kind === 'plugin' && !(p && (off(p) || p.hidden || unlisted(p))); });
    // a plugin's icon: its name and the right click in its tooltip; a long press (menu.js, 0.17.0) opens the same menu,
    // headed by its name alone (its data-tip)
    rail.innerHTML = `<button type="button" id="railChip" class="master${sel === 'machine' ? ' active' : ''}" data-select="machine" title="${esc((tray && tray.title) || 'Platform')}: this machine">${icon('chip', 30)}</button>`
      + (items.length ? '<hr>' + items.map((i) => `<button type="button" class="${sel === i.id ? 'active' : ''}${(popOf(i.id) || { cls: '' }).cls}"${(popOf(i.id) || { style: '' }).style} data-select="${esc(i.id)}" title="${esc(i.title)} (right click: hide or disable)" data-tip="${esc(i.title)}">${icon(i.icon || 'chip', 24)}</button>`).join('') : '')
      + (trays.length ? '<hr>' + trays.map((t) => `<button type="button" class="bound${loginOpen ? ' active' : ''}" data-bound="${esc(t.app)}" title="${esc(t.title)}: who you are, your keys and accounts" data-tip="${esc(t.title)}">${icon(t.icon || 'lambda', 26)}</button>`).join('') : '');
    progress();
  }

  // -- the loading status (0.21.0): a ring round the chip filling as the plugins answer, and while the page is drawn for
  // the first time a line at the list's head saying how many are in; both set in place, nothing drawn again for them --
  const loadingWords = () => (!loading ? '' : `${loading.first ? 'Loading plugins' : 'Asking the plugins again'}: ${loading.done} of ${loading.total}`);
  const loadingLine = () => (!loading || !loading.first ? '' : `<div class="loading-line" id="loading-line" role="status"><span class="bar"><span style="width:${loading.total ? Math.round(100 * loading.done / loading.total) : 0}%"></span></span><span class="words">${esc(loadingWords())}</span></div>`);
  function progress() {
    const chip = $('railChip'), line = $('loading-line');
    const name = `${(tray && tray.title) || 'Platform'}: this machine`;
    if (chip) {
      chip.classList.toggle('loading', !!loading);
      chip.style.setProperty('--p', loading && loading.total ? String(Math.round(100 * loading.done / loading.total)) : '0');
      chip.title = loading ? `${name} (${loadingWords().toLowerCase()})` : name;
    }
    if (line && !loading) line.remove();
    else if (line) {
      line.querySelector('.bar > span').style.width = `${loading.total ? Math.round(100 * loading.done / loading.total) : 0}%`;
      line.querySelector('.words').textContent = loadingWords();
    }
  }

  // your account painted again in the page's theme once it changes (0.18.1): its page was made in the theme of the
  // moment it first opened and kept it, and since the login draws no colour of its own round it (liminal-login 0.15.3)
  // its old theme showed inside the new. In place (the same origin), as the charts' bound view does it; not loaded yet
  // and out of sight: made again in the new theme when you next open it
  function retheme() {
    const view = $('loginView');
    if (!view) return;
    const w = view.querySelector('iframe').contentWindow;
    try { if (w && w.LiminalTheme) { w.LiminalTheme.apply(document.body.dataset.theme); return; } } catch (e) { /* not reachable */ }
    if (view.hidden) view.remove();
  }

  // your account: the login app's page (embedded) over the main area, the rail's own icons taking you back
  function openLogin(on) {
    loginOpen = on;
    let view = $('loginView');
    if (on && !view) {
      view = document.createElement('div');
      view.id = 'loginView';
      view.className = 'bound-view';
      const theme = document.body.dataset.theme;
      view.innerHTML = `<iframe title="Your account" src="login/?embedded=1${theme ? `&theme=${encodeURIComponent(theme)}` : ''}"></iframe>`;
      $('main').after(view);
    }
    if (view) view.hidden = !on;
    $('main').hidden = on;
    drawRail();
    syncTab();  // 0.27.0: a plugin's own tab under your account is not asked meanwhile
  }

  // the tray as the platform will say it once it answers: the active plugins not hidden, machines then assistants, then
  // (0.31.0) the machine plugins of the AI section, inference before harnesses (0.34.0: then the protocols): the AI
  // plugins' icons sit together
  function trayFollows(name, present) {
    if (!tray || !st) return;
    const p = pluginOf(name);
    const names = Object.keys(st.machines), ofAi = (n) => isAi(st.machines[n]);
    const order = [...names.filter((n) => !ofAi(n)), ...(st.assistants || []).map((a) => a.name),
      ...AI_GROUPS.flatMap(([g]) => names.filter((n) => ofAi(n) && st.machines[n].group === g))];
    const own = tray.items.filter((i) => i.kind !== 'plugin');
    const plugins = tray.items.filter((i) => i.kind === 'plugin' && i.id !== name);
    if (present && p && !p.hidden) plugins.push({ id: name, icon: p.icon || 'chip', title: p.title, kind: 'plugin', app: tray.app });
    plugins.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    tray = { ...tray, items: [...own, ...plugins] };
  }

  // -- the list: this machine, its machine plugins, the virtualization, OS and cloud plugins, the AI plugins ----------
  // A machine plugin's section (0.25.0; the user, 2026-11-14: "classify the cloud plugins under the 'cloud plugins' section
  // which should be on the far left"; 0.26.0, 2026-11-15: "platform needs a virtualization plugins section"; "just like
  // cloud plugins"; "then OS plugins"): "virtualization" for a hypervisor's or a container engine's, "os" for an operating
  // system's (WSL's distributions, the administration and the firewalls), "cloud" for a cloud provider's account. Each
  // section is drawn when it has plugins, in this order. A server older than 0.25.0 sends no section, and one older than
  // 0.26.0 says "machine" for the virtualization and OS plugins: they stay under Machine plugins there, as before.
  // 0.38.0 (Monday list item 34; the user, 2026-11-22: "we will classify them as continuous integration"): after Cloud,
  // the Continuous Integration servers (Jenkins, GoCD, Buildbot), each drawn with its maker's mark (the library's icons)
  // 0.39.0 (Monday list item 35; the user, 2026-11-22: "another class of plugins for platform, classified source
  // control"): after it, the source control plugins (Git, GitHub, GitLab, Subversion, Mercurial), with their makers' marks
  const SECTIONS = [['machine', 'Machine plugins'], ['virtualization', 'Virtualization plugins'], ['os', 'OS plugins'], ['cloud', 'Cloud plugins'], ['ci', 'Continuous Integration plugins'], ['scm', 'Source Control plugins']];
  // 0.31.0 (the user, 2026-11-16: "i need 3 plugins for inference serving local models on the platform"; "i also need 3
  // harness plugins for the platform"; "they will be classified as AI plugins"; "the other plugins are strictly
  // proprietary service plugins"): a machine plugin whose section is "ai" and whose group is one of these is drawn
  // under AI plugins, in its group, after the assistants (the proprietary services). A server older than 0.31.0 sends
  // no group (and "machine" for such a plugin's section): it stays under Machine plugins there, as an unknown section
  // does. 0.34.0 (2026-11-18: "basically a protocol plugin that mediates MCP connections to resources by local AI
  // agents"): Protocols after the harnesses, MCP's first; a server older than 0.34.0 sends no such group
  const AI_GROUPS = [['inference', 'Inference'], ['harness', 'Harnesses'], ['protocol', 'Protocols']];
  const isAi = (m) => m.section === 'ai' && AI_GROUPS.some(([g]) => g === m.group);
  const sectionOf = (m) => (isAi(m) ? 'ai' : SECTIONS.some(([s]) => s === m.section) ? m.section : 'machine');
  const inSection = (all, s) => all.filter((m) => sectionOf(m) === s);
  function drawList() {
    const sel = selected();
    const item = (id, ic, title, sub, cls = '', more = '') => `<button type="button" class="item${sel === id ? ' active' : ''}${cls}"${more} data-select="${esc(id)}">${icon(ic, 20)}
      <span class="what"><span>${esc(title)}</span><span class="sub">${esc(sub)}</span></span></button>`;
    const f = st.machine;
    const everyone = Object.values(st.machines), all = everyone.filter((m) => !unlisted(m));  // 0.40.0: what can run here
    // one not answered yet (0.21.0) keeps its place, dimmed; the one whose answer just came pops in
    const cls = (p) => (pending(p) ? ' pending' : off(p) ? ' off' : '') + (popOf(p.name) || { cls: '' }).cls;
    const more = (p) => (popOf(p.name) || { style: '' }).style;
    const drawn = (m) => item(m.name, m.icon || 'chip', m.title, stateLine(m), cls(m), more(m));
    // 0.31.0: every AI plugin under the one heading, each in its group: the assistants (a vendor's service each), then
    // the machine plugins that serve local models, then the harnesses, then (0.34.0) the protocols. A group is drawn
    // when it has plugins
    const assistants = (st.assistants || []).filter((a) => !unlisted(a)), ai = all.filter(isAi);
    const assistant = (a) => item(a.name, a.icon || 'analysis', a.title,
      pending(a) || off(a) ? stateLine(a) : (a.vendor || a.about), cls(a), more(a));
    list.innerHTML = `<h2>Platform</h2><div class="muted small">the software and hardware under the framework</div>${loadingLine()}`
      + `<h4>This machine</h4>${item('machine', 'chip', f.host, `${f.system} ${f.release} · ${f.cpus} cpus`)}`
      + item(CONNECTIONS, 'plug', 'Connections', 'who talks to whom, as it happens')
      + (window.LiminalCodebase ? item(CODEBASE, 'branch', 'Codebase', 'its repositories, its code, by language') : '')
      + (window.LiminalInternal ? item(OWN, 'sort', st.app.title || 'Platform', 'its own External and Internal API')
        : '')
      // the four sections' plugins; none but AI plugins (0.31.0: drawn below), the line saying that none is installed
      + (everyone.some((m) => !isAi(m)) ? SECTIONS.map(([s, title]) => {
        const mine = inSection(all, s);
        return mine.length ? `<h4>${title}</h4>` + mine.map(drawn).join('') : '';
      }).join('')
        : '<h4>Machine plugins</h4><div class="muted small">None installed: WSL, firewall and admin plugins set this machine up.</div>')
      + dbList(item, (p) => (popOf(p.name) || { cls: '' }).cls)  // 0.36.0: the Databases section
      + (assistants.length || ai.length ? '<h4>AI plugins</h4>'
        + (assistants.length ? '<h5 class="group">Proprietary services</h5>' + assistants.map(assistant).join('') : '')
        + AI_GROUPS.map(([g, title]) => {
          const mine = ai.filter((m) => m.group === g);
          return mine.length ? `<h5 class="group">${title}</h5>` + mine.map(drawn).join('') : '';
        }).join('') : '')
      + notListed(item);  // 0.40.0: how many are not listed, and the one shown by its address
  }

  // 0.40.0: under the sections, how many plugins the list leaves out and where all of them are; a platform from before
  // it said in so many words; and the one shown by its address that is not listed, at the foot, dimmed, while shown
  function notListed(item) {
    const out = [...Object.values(st.machines), ...(st.assistants || [])].filter(unlisted);
    const cannot = out.filter((p) => unmetMachine(p) || notHere(p)).length, now = out.length - cannot;
    const parts = [cannot ? `${cannot} not for this machine` : '', now ? `${now} not met now` : ''].filter(Boolean);
    const older = needsGone ? NEEDS_OLDER : needsAnswer && needsAnswer.held === false ? NEEDS_UNHELD : '';
    const here = out.find((p) => p.name === selected());
    return (parts.length ? `<div class="muted small not-listed">Not listed: ${parts.join(', ')}. <button type="button" class="linklike" data-select="${CONNECTIONS}/plugins">Connections, Plugins</button> lists them all.</div>` : '')
      + (older ? `<div class="muted small not-listed">${esc(older)}</div>` : '')
      + (here ? item(here.name, here.icon || 'chip', here.title, stateLine(here), ' off unlisted') : '');
  }

  // -- the Databases section (0.36.0; Monday list item 30, step 2; the user, 2026-11-25: the instance forms move to the
  // platform's Databases section, the platform the only writer of instance settings): the database plugins (SQLite's,
  // DuckDB's, MongoDB's), each with its instances, as GET api/databases/plugins says them (liminal-libs 1.90.0's
  // platform core, liminal_libs.apps.databases), asked once the overview is drawn, on its own. A plugin's page has its
  // tabs as every plugin's: Main (its instances, Test and the forms: New database, Connect, Share, Port, Sign-in,
  // Forget), External API and Internal API. A change is asked in the page first (Yes / No under the form: a native
  // confirm is no question a touch screen or a test can answer), and asked a second time when the plugin's refusal
  // names what accepts it (a server off this machine); only then POST api/databases/instances with confirm: true. The
  // same rules as the charts' Databases view (liminal-charts' databases.js). A platform from before 0.36.0 answers 404:
  // no section is drawn. -------------------------------------------------------------------------------------------------
  const dbs = () => (st && st.databases && Array.isArray(st.databases.plugins) ? st.databases.plugins : []);
  const dbOf = (name) => dbs().find((p) => p && p.name === name) || null;
  let dbForm = null;  // the form open on a plugin's page: {plugin, kind, name}
  let dbPending = null;  // a change waiting for a yes here: {plugin, body, words, second}
  let dbSaid = null;  // what the last form's answer said: {plugin, ok, said, lines}
  let dbBusy = false;  // a form is being answered
  const dbCount = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
  function dbState(p) {
    if (p.error) return 'not read';
    if (p.driver && !p.driver.ok) return 'no driver';
    return dbCount((p.instances || []).length, 'instance');
  }
  function dbList(item, cls) {
    const d = st.databases;
    if (!d || d.absent) return '';  // a platform from before 0.36.0: no Databases section
    const head = '<h4>Database plugins</h4>';
    if (d.pending) return `${head}<div class="muted small">Loading…</div>`;
    if (d.failed) return `${head}<div class="muted small">${esc(d.failed)}</div>`;
    const left = (d.errors || []).map((why) => `<div class="small error">${esc(why)}</div>`).join('');
    if (!dbs().length) return `${head}${left}<div class="muted small">None installed: the SQLite, DuckDB and MongoDB plugins hold the databases.</div>`;
    return head + left + dbs().map((p) => item(p.name, p.icon || 'database', p.title || p.name, dbState(p), cls(p))).join('');
  }
  function dbTable() {  // this machine's page: the Databases section's plugins, as the other sections have theirs
    if (!dbs().length) return '';
    return '<h4>Database plugins</h4><div class="muted small">the database engines: the instances each holds, made, connected and shared from here</div>'
      + '<table class="list"><thead><tr><th></th><th>Plugin</th><th>Version</th><th>Engine</th><th>What it holds</th></tr></thead><tbody>'
      + dbs().map((p) => `<tr class="pick" data-select="${esc(p.name)}"><td>${icon(p.icon || 'database', 18)}</td><td>${esc(p.title || p.name)}</td>`
        + `<td class="muted">${esc(p.version || '')}</td><td>${esc(p.engineTitle || p.engine || '')}</td><td>${esc(dbState(p))}</td></tr>`).join('')
      + '</tbody></table>';
  }
  const dbStateHtml = (i) => {
    const size = i.bytes != null ? ` · ${esc(i.bytes)} bytes${i.files != null ? ` in ${esc(dbCount(i.files, 'file'))}` : ''}` : '';
    if (i.state === 'ready') return `ready${size}`;
    if (i.state === 'listening') return `running${i.serverVersion ? ` (${esc(i.serverVersion)})` : ''}${size}`;
    const soft = ['not running', 'not asked', 'empty', 'elsewhere'].includes(i.state);
    return `<span${soft ? '' : ' class="error"'}>${esc(i.state || 'unknown')}</span>${size}${i.why ? `<div class="sub">${esc(i.why)}</div>` : ''}`;
  };
  const dbCan = (p, what) => !!(p.can && p.can[what]);
  function dbRow(p, i) {
    const kind = i.builtin ? 'its own' : i.made ? 'made here' : 'connected';
    const how = [esc(i.methodTitle || i.method || ''), i.tls ? 'TLS' : '', i.remote ? 'off this machine' : '',
      i.auth ? `signs in${i.role ? ` as ${esc(i.role)}` : ''}${i.signsIn === false ? ' <span class="error">(its sign-in is missing)</span>' : ''}` : '']
      .filter(Boolean).join(' · ');
    const act = (what, words, title) => `<button type="button" class="db-do" data-db-do="${what}" data-db="${esc(p.name)}" data-db-inst="${esc(i.name)}" title="${esc(title)}"${dbBusy ? ' disabled' : ''}>${words}</button>`;
    const acts = [act('test', 'Test', 'Open it for reading and ask what it is')];
    if (dbCan(p, 'share')) acts.push(act('share', 'Share…', 'Who else may attach to it, and how far'));
    if (p.server && i.method === 'tcp' && dbCan(p, 'forget')) acts.push(act('port', 'Port…', 'Its port, its own'));
    if (p.server && !i.builtin && dbCan(p, 'forget')) acts.push(act('signin', 'Sign-in…', 'The name and password it signs in with, kept through the login'));
    if (!i.builtin && dbCan(p, 'forget')) acts.push(act('forget', 'Forget', 'Forget this instance: what it holds stays where it is'));
    return `<tr><td><b>${esc(i.title || i.name)}</b><div class="sub">${esc(i.name)} · ${kind}</div></td>`
      + `<td class="small">${(i.holds || []).map((h) => esc(h.name || h)).join(', ') || '<span class="muted">nothing yet</span>'}</td>`
      + `<td class="small"><span class="mono">${esc(i.place || i.where || '')}</span><div class="sub">${how}</div></td>`
      + `<td class="small">${esc(i.sharedWords || '')}</td><td class="small">${dbStateHtml(i)}</td><td class="db-acts">${acts.join('')}</td></tr>`;
  }
  const dbField = (words, input, note) => `<label class="db-field"><span>${words}</span>${input}${note ? `<small class="muted">${note}</small>` : ''}</label>`;
  const dbText = (name, attrs = '', kind = 'plain') => `<input name="${name}" ${kb(kind)} ${attrs}>`;
  const dbSecret = (name) => `<input name="${name}" type="password" ${kb('secret', { autocomplete: 'new-password' })}>`;
  const dbPort = (value, required) => `<input name="port" type="number" min="1" max="65535"${required ? ' required' : ''} value="${esc(value ?? '')}" ${kb('number')}>`;
  const dbHolds = (p) => `<fieldset class="db-field"><legend>Holds</legend>${(p.holds || []).map((h) => `<label class="db-check">`
    + `<input type="checkbox" name="holds" value="${esc(h.name)}"> ${esc(h.title || h.name)}</label>`).join('')}</fieldset>`;
  // a form's markup depends on which form is open, never on what is typed in it: drawn again, what was typed is put
  // back (dbTyped, dbRetype in drawData)
  function dbFormHtml(p) {
    if (!dbForm || dbForm.plugin !== p.name) return '';
    const i = (p.instances || []).find((x) => x.name === dbForm.name);
    const open = (title, note) => `<form class="db-form" data-kind="${dbForm.kind}" data-db="${esc(p.name)}" autocomplete="off"><h4>${title}</h4><div class="muted small">${note}</div>`;
    const end = (go) => `<div class="db-form-acts"><button type="submit" class="accent"${dbBusy ? ' disabled' : ''}>${go}</button><button type="button" class="db-do" data-db-do="cancel" data-db="${esc(p.name)}">Cancel</button></div></form>`;
    const engine = esc(p.engineTitle || p.engine || '');
    if (dbForm.kind === 'new' || dbForm.kind === 'connect') {
      const making = dbForm.kind === 'new';
      const name = dbField('Name', dbText('name', 'maxlength="32" required placeholder="archive"'), 'lowercase letters, digits and dashes');
      const title = dbField('Title', dbText('title', 'maxlength="60"', 'name'), 'what the page calls it (it may be left empty)');
      if (!p.server) {
        const where = making
          ? dbField('File', dbText('where', 'placeholder="left empty: instances/ in the data folder"'), 'or a whole path, in a folder that is there; never over a file')
          : dbField('File', dbText('where', 'required placeholder="backups/…, or a whole path"'), 'a file that exists: its path in the data folder, or its whole path');
        return `${open(making ? 'New database' : 'Connect a database', making ? `A new ${engine} file, made by the platform.` : `A ${engine} file that exists: kept only when it answers.`)}`
          + `${name}${where}${title}${dbHolds(p)}${end(making ? 'Make it' : 'Connect it')}`;
      }
      const host = dbField('Server', dbText('where', 'value="127.0.0.1" required'), 'its host; off this machine only when you say so twice, over TLS and signed in');
      const port = dbField('Port', dbPort(p.defaultPort, false), '');
      const database = dbField('Database', dbText('database', making ? 'placeholder="left empty: its name"' : 'required'), making ? '' : 'the database on that server');
      const tls = '<label class="db-check"><input type="checkbox" name="tls"> over TLS</label>';
      const sign = making
        ? dbField("The server's administrator", dbText('admin_user', '', 'username'), 'only where the server signs in: a role of its own is then made for this database')
          + dbField("The administrator's password", dbSecret('admin_password'), 'asked once, not kept')
        : dbField('Signs in as', dbText('user', '', 'username'), 'left empty where the server takes no sign-in')
          + dbField('Password', dbSecret('password'), 'kept through the login, never shown again');
      return `${open(making ? 'New database' : 'Connect a database', making ? `A new database on a ${engine} server that runs.` : `A database on a ${engine} server: kept only when it answers.`)}`
        + `${name}${host}${port}${database}${sign}${title}${tls}${dbHolds(p)}${end(making ? 'Make it' : 'Connect it')}`;
    }
    if (!i) return '';
    const d = st.databases || {};
    if (dbForm.kind === 'share') {
      const others = (d.suites || []).filter((s) => s !== d.me);
      return `${open(`Share ${esc(i.name)}`, `Who else may attach to it, by the name its suite has on a database (this one is ${esc(d.me || '')}). Once a share is set on an instance, no other suite attaches to it.`)}`
        + dbField('Suite', `${dbText('who', 'required list="dbSuites" placeholder="linux::Ubuntu"')}<datalist id="dbSuites">${others.map((s) => `<option value="${esc(s)}">`).join('')}</datalist>`, '')
        + dbField('May', '<select name="access"><option value="read">read only</option><option value="write">read and write</option><option value="none">not attach (its share taken away)</option></select>', '')
        + end('Set it');
    }
    if (dbForm.kind === 'port') {
      return `${open(`${esc(i.name)}'s port`, i.builtin ? 'The server here: changed while it is stopped; each app reads it when it starts.' : 'Kept only when the server answers at the new port.')}`
        + `${dbField('Port', dbPort(i.port, true), '')}${end('Change it')}`;
    }
    if (dbForm.kind === 'signin') {
      return `${open(`${esc(i.name)}'s sign-in`, 'Its name and password, kept through the login and never shown again. Both left empty: forgotten.')}`
        + `${dbField('Signs in as', dbText('user', '', 'username'), '')}${dbField('Password', dbSecret('password'), '')}${end('Keep it')}`;
    }
    return '';
  }
  function dbAskHtml(p) {  // the change waiting for a yes here; a second time for a server off this machine
    if (!dbPending || dbPending.plugin !== p.name) return '';
    const busy = dbBusy ? ' disabled' : '';
    return `<div class="db-ask${dbPending.second ? ' second' : ''}" role="alertdialog" aria-label="Confirm the change"><span>${esc(dbPending.words)}</span>`
      + `<button type="button" class="db-do accent" data-db-do="yes" data-db="${esc(p.name)}"${busy}>${dbPending.second ? 'Yes, all the same' : 'Yes'}</button>`
      + `<button type="button" class="db-do" data-db-do="no" data-db="${esc(p.name)}"${busy}>No</button></div>`;
  }
  function dbSaidHtml(p) {
    if (!dbSaid || dbSaid.plugin !== p.name) return '';
    return `<div class="db-said${dbSaid.ok ? '' : ' failed'}" role="status"><b>${esc(dbSaid.said)}</b>${(dbSaid.lines || []).length
      ? `<ul>${dbSaid.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}</div>`;
  }
  function dbMain(p) {
    if (p.error) return `<p class="error">Not read: ${esc(p.error)}</p>`;
    const lacks = p.driver && !p.driver.ok;
    const notes = [p.problem, lacks ? p.driver.why : '', !lacks && p.can && p.can.why ? p.can.why : ''].filter(Boolean);
    const add = [dbCan(p, 'new') ? `<button type="button" class="db-do" data-db-do="new" data-db="${esc(p.name)}">New database…</button>` : '',
      dbCan(p, 'connect') ? `<button type="button" class="db-do" data-db-do="connect" data-db="${esc(p.name)}">Connect…</button>` : ''].join('');
    return notes.map((n) => `<p class="error small">${esc(n)}</p>`).join('')
      + '<h4>Instances</h4><table class="list db-instances"><thead><tr><th>Instance</th><th>Holds</th><th>Where</th><th>Shared with</th><th>State</th><th></th></tr></thead>'
      + `<tbody>${(p.instances || []).map((i) => dbRow(p, i)).join('')}</tbody></table>`
      + `<div class="db-add">${add}</div>${dbFormHtml(p)}${dbAskHtml(p)}${dbSaidHtml(p)}`;
  }
  function dbData(p) {
    const head = `<div class="data-head"><h2>${esc(p.title || p.name)}</h2>${tabsRow(p)}</div><div class="muted small">${esc(p.about || '')}</div><p class="error" id="err-${esc(p.name)}"></p>`;
    if (tabOf(p) === 'external') return head + apiCard(p);  // what it attaches to, as every plugin's
    if (tabOf(p) === 'internal') return head + internalCard(p);  // what it shares with the platform, as every plugin's
    return head + dbMain(p);
  }
  function dbSide(p) {
    const d = st.databases || {};
    const pairs = [['Engine', esc(p.engineTitle || p.engine || '')], ['Plugin', `${esc(p.name)}${p.version ? ` ${esc(p.version)}` : ''}`],
      ['From', p.origin ? esc(p.origin) : ''], ['Contract', p.api ? `plugin API ${esc(p.api)}` : ''],
      ['Driver', p.driver ? (!p.driver.name ? "Python's own" : p.driver.ok ? `${esc(p.driver.name)}, installed` : `<span class="error">${esc(p.driver.why)}</span>`) : ''],
      ['Reached by', (p.methods || []).map((m) => `<b>${esc(m.title)}</b>: ${esc(m.about)}`).join('<br>')],
      ['Can hold', (p.holds || []).map((h) => esc(h.title || h.name)).join('; ')],
      ['Shares', p.shares ? 'kept to by the helper: a suite on another system attaches as its share says' : esc(p.sharedNote || '')],
      ['Usual port', p.server && p.defaultPort ? esc(p.defaultPort) : ''],
      ['What you add', p.variable ? `kept through the platform's login, as <span class="mono">${esc(p.variable)}</span>` : ''],
      ['Data folder', p.dataFolder ? `<span class="mono">${esc(p.dataFolder)}</span>` : ''],
      ['Changed', d.writer === false ? "on the platform's Databases section" : 'here: the platform is the one writer of instance settings']];
    return `<h3>${icon(p.icon || 'database', 20)} ${esc(p.title || p.name)}</h3><div class="muted small">${esc(p.name)}${p.version ? ` · ${esc(p.version)}` : ''}</div>`
      + `<p class="summary">${esc(dbState(p))}</p><dl class="facts">${pairs.filter(([, v]) => v).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`
      + '<h4>How it is asked</h4><div class="muted small">Its instances are listed without opening them: a file\'s presence and size, and on this machine '
      + 'alone whether a server listens. Test opens one for reading and asks what it is. A server is never started to be asked, and another machine is '
      + 'asked only by a test you start. A change is made once you say yes to it here; a server off this machine once you say yes twice. Forgetting an '
      + 'instance removes nothing of what it holds. The other apps (the charts, the integrator) ask the platform for a change.</div>';
  }
  function dbQuestion(body) {
    const n = body.name;
    if (body.action === 'new') return `Make the database ${n}${body.where ? ` at ${body.where}` : ''}?`;
    if (body.action === 'connect') return `Keep ${body.where} as the instance ${n}?`;
    if (body.action === 'share') {
      return body.access === 'none' ? `Take ${body.who}'s share of ${n} away?`
        : `Let ${body.who} ${body.access === 'write' ? 'read and write' : 'read'} ${n}? No suite without a share of it will attach to it.`;
    }
    if (body.action === 'port') return `Change ${n}'s port to ${body.port}?`;
    if (body.action === 'credentials') return body.user ? `Keep this sign-in for ${n}?` : `Forget ${n}'s sign-in?`;
    return `Forget ${n}? What it holds stays where it is.`;
  }
  function dbTyped() {  // what the open form holds, to put back once the page is drawn again
    const f = data.querySelector('form.db-form');
    if (!f) return null;
    const els = [...f.elements].filter((x) => x.name);
    const at = els.indexOf(document.activeElement);
    return { kind: f.dataset.kind, values: els.map((x) => [x.name, x.value, x.checked]), focus: at };
  }
  function dbRetype(t) {
    const f = t && data.querySelector(`form.db-form[data-kind="${t.kind}"]`);
    if (!f) return;
    const els = [...f.elements].filter((x) => x.name);
    t.values.forEach(([name, value, checked]) => {
      const x = els.find((y) => y.name === name && (y.type !== 'checkbox' || y.value === value));
      if (!x) return;
      if (x.type === 'checkbox') x.checked = checked; else x.value = value;
    });
    if (t.focus >= 0 && els[t.focus]) els[t.focus].focus({ preventScroll: true });
  }
  function dbLeft() {  // another page shown: the form, the question and the answer of the plugin left let go
    const sel = selected();
    if (dbForm && dbForm.plugin !== sel) dbForm = null;
    if (dbPending && dbPending.plugin !== sel) dbPending = null;
    if (dbSaid && dbSaid.plugin !== sel) dbSaid = null;
  }
  function dbRedraw() {
    if (!st) return;
    drawList();
    if (dbOf(selected()) || selected() === 'machine') { drawData(); drawSide(); }
  }
  async function loadDatabases() {  // the section asked (GET api/databases/plugins); 404: a platform from before it
    let got;
    try { got = await api('GET', 'api/databases/plugins'); }
    catch (e) { got = e.status === 404 ? { absent: true } : { failed: `The Databases section did not answer: ${e.message}` }; }
    if (!st) return;
    st.databases = got && typeof got === 'object' ? got : { failed: 'The Databases section said nothing.' };
    dbRedraw();
  }
  // one form's answer: what the plugin said, shown under the instances; a refusal that names what accepts it becomes the
  // page's second question (the same form sent again with that said); after a change the section is asked again
  async function dbAnswer(p, body) {
    dbBusy = true;
    dbRedraw();
    let out = null, err = null;
    try { out = await api('POST', 'api/databases/instances', body); } catch (e) { err = e; }
    dbBusy = false;
    const accept = err && err.answer && err.answer.accept;
    if (!err) {
      dbSaid = { plugin: p.name, ok: !!out && out.ok !== false, said: (out && out.said) || 'Done.', lines: (out && out.lines) || [] };
      dbPending = null;
      if (body.action !== 'test') { dbForm = null; await loadDatabases(); return; }
    } else if (dbPending && !dbPending.second && typeof accept === 'string' && /^[a-z_]+$/.test(accept)) {
      dbPending = { plugin: p.name, body: { ...body, [accept]: true }, words: err.message || 'Refused. All the same?', second: true };
    } else {
      dbPending = null;
      dbSaid = { plugin: p.name, ok: false, said: err.message || 'Refused.', lines: [] };
    }
    dbRedraw();
  }
  function dbDo(b) {  // a button of a database plugin's page
    const p = dbOf(b.dataset.db);
    if (!p || dbBusy) return;
    const what = b.dataset.dbDo, name = b.dataset.dbInst || null;
    if (what === 'yes') { if (dbPending) dbAnswer(p, { ...dbPending.body, confirm: true }); return; }
    if (what === 'test') { dbSaid = null; dbPending = null; dbAnswer(p, { plugin: p.name, action: 'test', name }); return; }
    if (what === 'cancel') { dbForm = null; dbPending = null; }
    else if (what === 'no') dbPending = null;
    else if (what === 'forget') {
      const body = { plugin: p.name, action: 'forget', name };
      dbForm = null; dbSaid = null;
      dbPending = { plugin: p.name, body, words: dbQuestion(body) };
    } else {  // a form opened: new, connect, share, port, signin
      dbForm = { plugin: p.name, kind: what, name };
      dbPending = null; dbSaid = null;
    }
    dbRedraw();
    const f = data.querySelector('form.db-form');
    if (f && what !== 'cancel' && what !== 'no') autofocus(f.querySelector('input, select'), { preventScroll: true });
  }
  // a form sent: what it holds becomes the change waiting for a yes (its question under the form); nothing is sent yet
  function dbSubmit(f) {
    const p = dbOf(f.dataset.db);
    if (!p || !dbForm || dbForm.plugin !== p.name || dbBusy) return;
    const fd = new FormData(f);
    const v = (k) => String(fd.get(k) ?? '').trim();
    const typed = (k) => String(fd.get(k) ?? '');  // a password as typed
    const kind = dbForm.kind;
    const body = { plugin: p.name, action: kind === 'signin' ? 'credentials' : kind, name: dbForm.name || v('name') };
    if (kind === 'new' || kind === 'connect') {
      Object.assign(body, { where: v('where'), title: v('title'), holds: fd.getAll('holds').map(String) });
      if (p.server) Object.assign(body, { port: v('port') || null, database: v('database'), tls: fd.get('tls') === 'on' });
      if (p.server && kind === 'connect' && v('user')) Object.assign(body, { user: v('user'), password: typed('password') });
      if (p.server && kind === 'new' && v('admin_user')) Object.assign(body, { admin_user: v('admin_user'), admin_password: typed('admin_password') });
    } else if (kind === 'share') Object.assign(body, { who: v('who'), access: v('access') });
    else if (kind === 'port') body.port = v('port');
    else if (kind === 'signin') Object.assign(body, { user: v('user'), password: typed('password') });
    dbSaid = null;
    dbPending = { plugin: p.name, body, words: dbQuestion(body) };
    dbRedraw();
  }
  document.addEventListener('submit', (e) => {
    const f = e.target.closest && e.target.closest('form.db-form[data-db]');
    if (!f) return;
    e.preventDefault();
    dbSubmit(f);
  });

  // -- the middle: the selected one's data ------------------------------------------------------------
  function instancesTable() {
    if (st.instancesPending) return `<h4>Docker instances</h4><div class="muted small">Loading…</div>`;  // 0.21.0: asked, not in yet
    if (!st.instances.length) return `<h4>Docker instances</h4><div class="muted small">None yet: Docker here, a context, or a machine plugin with Docker inside.</div>`;
    return `<h4>Docker instances</h4><table class="list"><thead><tr><th>Name</th><th>Where</th><th>Command</th><th>From</th></tr></thead><tbody>`
      + st.instances.map((i) => `<tr><td class="mono">${esc(i.name)}</td><td>${esc(i.where)}</td><td class="mono">${esc(i.command)}</td><td>${esc(i.source)}</td></tr>`).join('') + `</tbody></table>`;
  }

  function machineData() {
    const all = Object.values(st.machines).filter((m) => !unlisted(m));  // 0.40.0: what the list lists
    const rows = (list) => list.map((m) => `<tr class="pick" data-select="${esc(m.name)}"><td>${icon(m.icon || 'chip', 18)}</td>
      <td>${esc(m.title)}</td><td class="muted">${esc(m.version || '')}</td><td>${chipOf(m)}</td><td>${esc(stateLine(m))}</td></tr>`).join('');
    const table = (list) => `<table class="list"><thead><tr><th></th><th>Plugin</th><th>Version</th><th>State</th><th>What it says</th></tr></thead><tbody>${rows(list)}</tbody></table>`;
    const notes = {  // a section's line under its heading (0.26.0); Machine plugins is drawn even with none
      virtualization: 'the hypervisors and container engines: their virtual machines, containers and clusters',
      os: "the operating systems: WSL's distributions, and this machine's own administration and firewall",
      cloud: 'the cloud accounts the platform reads, each with its own key',
      ci: 'the Continuous Integration servers, each run in a container through the plugin you pick',
      scm: 'the version control systems: their clients and repositories here, the hosted services, and servers run in a container' };
    const sections = SECTIONS.map(([s, title]) => {
      const mine = inSection(all, s);
      if (s === 'machine') return `<h4>${title}</h4>${mine.length ? table(mine) : '<div class="muted small">None installed.</div>'}`;
      return mine.length ? `<h4>${title}</h4><div class="muted small">${esc(notes[s])}</div>${table(mine)}` : '';
    }).join('');
    return `<h2>${esc(st.machine.host)}</h2><div class="muted small">this machine, and the plugins that set it up for the framework</div>
      ${sections}${dbTable()}
      ${instancesTable()}${needsFacts()}`;
  }

  // 0.40.0: what the plugins' needs are read against, this machine as the platform read it (GET api/needs's facts)
  function needsFacts() {
    if (needsGone) return '';
    const head = '<h4>What the plugins’ needs are read against</h4><div class="muted small">this machine as the platform read it, nothing sent '
      + '<button type="button" data-needs="again">Read again</button></div><p class="error" id="err-needs-facts"></p>';
    const f = needsAnswer && needsAnswer.facts;
    if (!f || typeof f !== 'object') return `${head}<div class="muted small">Asking the platform…</div>`;
    const o = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
    const yes = (v) => (v === true ? 'yes' : v === false ? 'no' : 'not known here');
    const gib = (n) => (typeof n === 'number' && n > 0 ? `${(n / 2 ** 30).toFixed(n >= 10 * 2 ** 30 ? 0 : 1)} GiB` : 'not known here');
    const k = o(f.kernel), w = o(f.windows), v = o(f.virtualization), mem = o(f.memory), net = o(f.internet), disk = o(f.disk);
    const feats = Object.entries(o(w.features)).map(([n, s]) => `${n} ${s === 1 ? 'on' : s === 2 ? 'off' : s === 3 ? 'absent' : String(s)}`);
    const flags = Object.entries(o(f.cpu)).filter(([, x]) => x === true).map(([n]) => n);
    const rows = [['Kernel', k.words || [k.name, k.release].filter(Boolean).join(' ')], ['Architecture', f.architecture],
      ...(f.system === 'windows' ? [['Windows', [w.product, w.display, w.build ? `build ${w.build}${w.ubr ? `.${w.ubr}` : ''}` : ''].filter(Boolean).join(' · ')],
        ['Windows features', feats.join(', ') || (w.featuresRead ? 'none asked' : 'being read')]] : []),
      ['Virtualization', `extensions ${yes(v.extensions)}, SLAT ${yes(v.slat)}, firmware ${yes(v.firmware)}, hypervisor ${yes(v.hypervisor)}${v.vm ? `; a virtual machine (${v.vm})` : ''}`],
      ['Processor features', flags.join(', ') || 'none read'], ['Memory', `${gib(mem.installed)} installed, ${gib(mem.usable)} usable`],
      ...(f.system === 'linux' ? [['WSL', f.wsl], ['Init', f.init || 'not known here'], ['Container', f.container || 'none']] : []),
      ['The internet', `${net.state || 'not known here'}${net.by ? ` (${net.by})` : ''}${net.why ? `: ${net.why}` : ''}`],
      ['Free on the data folder', disk.free ? `${gib(disk.free)} (${disk.path || ''})` : 'not read'], ['Read', f.read || '']];
    const unknown = Object.entries(o(f.why)).map(([n, why]) => `<dt>${esc(n)}</dt><dd class="muted">${esc(why)}</dd>`).join('');
    return `${head}<dl class="facts">${rows.filter(([, x]) => x !== undefined && x !== '').map(([n, x]) => `<dt>${esc(n)}</dt><dd>${esc(x)}</dd>`).join('')}</dl>`
      + (unknown ? `<h5 class="group">Not known here</h5><dl class="facts">${unknown}</dl>` : '');
  }

  const mainPick = (key) => (sidePanel ? ` data-pick="${esc(key)}"` : '');  // 0.39.2: a row of the Main tab's own tables
  function tables(m) {
    // what a plugin's status lists: Liminal's rules (a firewall), services, startups, processes (the admin)
    const s = m.status || {}, can = new Set(m.asks || []), out = [];
    const btn = (hook, args, text) => (can.has(hook) ? `<button type="button" class="ask" data-machine="${esc(m.name)}" data-hook="${esc(hook)}" data-args='${esc(JSON.stringify(args))}'>${esc(text)}</button>` : '');
    if (Array.isArray(s.rules)) {
      out.push(`<h4>Liminal's rules</h4>` + (s.rules.length ? `<table class="list"><thead><tr><th>Rule</th><th>Ports</th><th>Direction</th><th>From</th><th></th></tr></thead><tbody>` + s.rules.map((r) =>
        `<tr${mainPick(`rule|${r.name}`)}><td>${esc(r.label)}</td><td class="mono">${esc((r.ports || []).join(', ') || 'every')}/${esc(r.protocol)}</td><td>${esc(r.direction)} ${esc(r.action)}</td><td>${esc(r.remote)}</td>`
        + `<td>${r.owned ? btn('remove', [r.name], 'Remove') : ''}</td></tr>`).join('') + `</tbody></table>` : '<div class="muted small">None: its setup adds what the framework\'s services need.</div>'));
    }
    if (Array.isArray(s.services) && s.services.length) {
      out.push(`<h4>Services</h4><table class="list"><thead><tr><th>Service</th><th>State</th><th>Start</th><th>For</th><th></th></tr></thead><tbody>` + s.services.map((v) =>
        `<tr${mainPick(`service|${v.name}`)}><td class="mono">${esc(v.name)}</td><td>${esc(v.state)}</td><td>${esc(v.startup)}</td><td class="muted">${esc(v.usedFor)}</td><td>`
        + (v.state === 'absent' ? '' : v.state === 'running' ? btn('service', [v.name, 'restart'], 'Restart') + btn('service', [v.name, 'stop'], 'Stop') : btn('service', [v.name, 'start'], 'Start'))
        + `</td></tr>`).join('') + `</tbody></table>`);
    }
    if (Array.isArray(s.startups) && s.startups.length) {
      out.push(`<h4>Startups</h4><table class="list"><thead><tr><th>App</th><th>Startup</th><th>State</th><th></th></tr></thead><tbody>` + s.startups.map((v) =>
        `<tr${mainPick(`startup|${v.app}`)}><td>${esc(v.app)}</td><td class="mono">${esc(v.name)}</td><td>${esc(v.state)}</td><td>`
        + (v.state === 'absent' ? btn('register', [v.app], 'Start at logon') : btn('startup', [v.app, 'run'], 'Run') + btn('startup', [v.app, 'end'], 'End') + btn('unregister', [v.app], 'Remove'))
        + `</td></tr>`).join('') + `</tbody></table>`);
    }
    if (Array.isArray(s.processes)) {
      out.push(`<h4>The framework's processes</h4>` + (s.processes.length ? `<table class="list"><thead><tr><th>Process</th><th>App</th><th>Memory</th><th>Command</th></tr></thead><tbody>` + s.processes.map((p) =>
        `<tr${mainPick(`process|${p.pid}`)}><td class="mono">${esc(p.pid)}</td><td>${esc(p.app)}</td><td>${esc(p.memoryMb)} MB</td><td class="mono muted small">${esc(p.command)}</td></tr>`).join('') + `</tbody></table>` : '<div class="muted small">None running.</div>'));
    }
    return out.join('');
  }

  // a plugin's own tables (status.tables: a title, the columns, the rows; a cell its text or {text, sub}, or a button
  // opening one of its forms, {form, title, values, label}). Under a table, its `actions`: buttons opening forms
  // ({form, title, values}) or asking a hook by name ({hook, args, title, note}: the hw-stats plugin's Refresh); above
  // its rows, its own `options` (a choice group, as status.options: the hw-stats plugin's ports listed) (0.7.0)
  const cellHtml = (c, m, forms) => (c && typeof c === 'object' ? (c.form ? formButton(m, c, forms)
    : `${esc(c.text)}${c.sub ? `<div class="sub">${esc(c.sub)}</div>` : ''}`) : esc(c));
  const longWord = (c) => String(c && typeof c === 'object' ? c.text ?? '' : c ?? '').split(/\s+/).some((w) => w.length > 16);  // may break

  // -- a table in groups (0.11.0: a firewall's rules, liminal-libs 1.35.0's rulegroups; the user: "for both firewalls, i
  // need to have groups, like system or application and then unassociated rules not tied to a specific application or
  // system process can be in an other, i can create labels, like system or application, as well and move the rules in to
  // that"; "just use basic expansion like a (+) to open and close labels"). t.groups: [{id, title, kind (auto | label),
  // count, listed, note, actions}]; each row {cells, key, group, own, why, moved}; t.move: {hook, title, choices}. Each
  // group a heading with (+) to open it and (−) to close it (closed at first; kept while the page lives, and in this
  // browser), a box to choose each rule (the heading's box choosing every rule the group lists), and under the table
  // Move to: the hook asked with the keys chosen and the group picked.
  // 0.16.0 (liminal-libs 1.41.0; the user: "lets group by application under apps or system"; "try to group the system by
  // 'services'"; "also rules that are turned off should be shown as well"): a group may hold `children` [{id, title,
  // count, listed, note}], one per name (a service in System, an application in Application), each drawn under the open
  // group as a heading of its own, indented and on a lighter band, with its (+) and (−) (kept open as a group is, under
  // its own id; closed at first, but open at first while its group lists FEW rules or fewer, as after a Find, until the
  // user closes it) and its box (choosing the rules whose `sub` is its id); its rules under it once open, indented as
  // it is; then the group's rules with no name, flush with the group and set apart by a line. A group with no children
  // is drawn as before. A row with `off` (a rule turned off) is dimmed and says so in words (over its name, to a screen
  // reader, by its box), chosen and moved as any. Rules moved into System or Application open the headings they went under.
  const OPEN_KEY = 'liminal-platform-open-groups', SHUT_KEY = 'liminal-platform-closed-headings';
  const openGroups = (() => { try { return new Set(JSON.parse(localStorage.getItem(OPEN_KEY) || '[]')); } catch (e) { return new Set(); } })();
  // closed by the user (0.16.0), `${plugin}|${table}|${id}`: a heading open at first (FEW) stays closed, in this browser too
  const shut = (() => { try { return new Set(JSON.parse(localStorage.getItem(SHUT_KEY) || '[]')); } catch (e) { return new Set(); } })();
  const keepOpen = () => {
    try { localStorage.setItem(OPEN_KEY, JSON.stringify([...openGroups].slice(-2000))); localStorage.setItem(SHUT_KEY, JSON.stringify([...shut].slice(-2000))); }
    catch (e) { /* this page only */ }
  };
  const FEW = 30;  // a group listing this many rules or fewer (a Find's, a narrow choice's): its headings open at first (0.16.0)
  const went = {};  // `${plugin}|${table}` -> {keys, to}: rules just moved into a group, until drawn there (0.16.0)
  const chosenRows = {};  // `${plugin}|${table}` -> the keys of the rules chosen
  const moveTargets = {};  // `${plugin}|${table}` -> the group last picked in Move to
  const tableKey = (name, title) => `${name}|${title}`;
  const chosenOf = (name, title) => chosenRows[tableKey(name, title)] || (chosenRows[tableKey(name, title)] = new Set());
  const textOf = (c) => String(c && typeof c === 'object' ? c.text ?? c.title ?? '' : c ?? '');
  const tablesOf = (name) => {  // the tables drawn now: the plugin's status's, or the page one of its own tabs answered (0.27.0)
    const p = pluginOf(name), on = tabOn(name);
    return on ? pageTables(pageOf(on.v) || {}) : (p && p.status && p.status.tables) || [];
  };
  const tableOf = (name, title) => tablesOf(name).find((t) => t && t.title === title);
  const tablesBox = (name) => (tabOn(name) ? $(`tab-tables-${name}`) : $(`tables-${name}`));
  const rowsOf = (t) => (Array.isArray(t.rows) ? t.rows.filter((r) => r && typeof r === 'object' && Array.isArray(r.cells)) : []);
  function groupedTable(m, t, forms, can) {
    const rows = rowsOf(t), chosen = chosenOf(m.name, t.title), listed = new Set(rows.map((r) => r.key));
    [...chosen].forEach((k) => { if (!listed.has(k)) chosen.delete(k); });  // a rule no longer listed is no longer chosen
    const movable = !!(t.move && can.has(t.move.hook) && Array.isArray(t.move.choices));
    const at = (extra) => `data-machine="${esc(m.name)}" data-table="${esc(t.title)}"${extra || ''}`;
    const titles = Object.fromEntries(t.groups.filter(Boolean).map((g) => [g.id, g.title]));
    const span = t.columns.length;
    const came = went[tableKey(m.name, t.title)];  // rules just moved into a group: the headings they went under, open (0.16.0)
    if (came) { rows.forEach((r) => { if (came.keys.has(r.key) && r.sub && r.group === came.to) openGroups.add(`${tableKey(m.name, t.title)}|${r.sub}`); }); keepOpen(); }
    const isOpen = (id) => openGroups.has(`${tableKey(m.name, t.title)}|${id}`);
    const heading = (g, mine, open, cls, tail) => {  // a group's heading, or a name's under it (0.16.0): its box, (+) or (−), title, count, note
      const all = mine.length > 0 && mine.every((r) => chosen.has(r.key)), some = !all && mine.some((r) => chosen.has(r.key));
      const box = movable ? `<td class="pick"><input type="checkbox" class="pick-group" ${at(` data-group="${esc(g.id)}"`)}${all ? ' checked' : ''}`
        + `${some ? ' data-some="1"' : ''}${mine.length ? '' : ' disabled'} aria-label="Choose every rule ${esc(g.title)} lists"></td>` : '';
      return `<tr class="${cls}">${box}<td colspan="${span}"><div class="group-line">`
        + `<button type="button" class="expander" ${at(` data-group="${esc(g.id)}"`)} aria-expanded="${open}" aria-label="${open ? 'Close' : 'Open'} ${esc(g.title)}" title="${open ? 'Close' : 'Open'}">${open ? '−' : '+'}</button>`
        + `<span class="group-title">${esc(g.title)}</span><span class="muted small">${esc(String(g.count ?? mine.length))} rule${(g.count ?? mine.length) === 1 ? '' : 's'}</span>`
        + (g.note ? `<span class="muted small group-note">${esc(g.note)}</span>` : '') + (tail || '') + '</div></td></tr>';
    };
    const ruleLine = (r, place) => {  // place (0.16.0): 'under' a heading, indented as it is; 'first-own', a group's first rule after its headings
      const turned = r.off ? ' (turned off)' : '';  // a rule turned off: dimmed, and said so over its name, to a screen reader and by its box (0.16.0)
      const pick = movable ? `<td class="pick"><input type="checkbox" class="pick-row" ${at(` data-key="${esc(r.key)}"`)}${chosen.has(r.key) ? ' checked' : ''} aria-label="Choose ${esc(textOf(r.cells[0]) + turned)}"></td>` : '';
      const moved = r.moved ? `<div class="sub moved-note">moved here · its own group: ${esc(titles[r.own] || r.own || '')}</div>` : '';
      const why = [r.why, r.off && 'turned off'].filter(Boolean).join(' · ');
      // why it is in its group, in words under its name on a touch screen (0.17.0: no finger hovers the tooltip over it)
      const said = why ? `<div class="sub why-here touch-only" aria-hidden="true">${esc(why)}</div>` : '';
      const cls = [place, r.moved && 'moved', r.off && 'off'].filter(Boolean).join(' ');
      return `<tr${cls ? ` class="${cls}"` : ''}>${pick}` + r.cells.map((c, i) => `<td${t.columns[i] && t.columns[i].num ? ' class="num"' : longWord(c) ? ' class="long"' : ''}`
        + `${i === 0 && why ? ` title="${esc(why)}"` : ''}>${cellHtml(c, m, forms)}${i === 0 ? (turned ? '<span class="sr-only">turned off</span>' : '') + moved + said : ''}</td>`).join('') + '</tr>';
    };
    const body = t.groups.filter(Boolean).map((g) => {
      const open = isOpen(g.id), mine = rows.filter((r) => r.group === g.id);
      const buttons = (Array.isArray(g.actions) ? g.actions : []).map((a) => formButton(m, a, forms)).join('');
      const head = heading(g, mine, open, `group-head${g.kind === 'label' ? ' label' : ''}`, buttons ? `<span class="group-actions">${buttons}</span>` : '');
      const kids = Array.isArray(g.children) ? g.children.filter((c) => c && c.id) : [], ids = new Set(kids.map((c) => c.id));
      const few = mine.length <= FEW;  // few listed (a Find's): its headings open at first, until closed
      const lines = open ? kids.map((c) => {  // its names first, each a heading of its own, its rules under it once open
        const theirs = mine.filter((r) => r.sub === c.id), on = isOpen(c.id) || (few && !shut.has(`${tableKey(m.name, t.title)}|${c.id}`));
        return heading(c, theirs, on, 'sub-head') + (on ? theirs.map((r) => ruleLine(r, 'under')).join('') : '');
      }).join('') + mine.filter((r) => !ids.has(r.sub)).map((r, i) => ruleLine(r, kids.length && !i ? 'first-own' : '')).join('') : '';  // then those with no name, set apart
      return `<tbody class="group" data-group="${esc(g.id)}">${head}${lines}</tbody>`;
    }).join('');
    const thead = `<thead><tr>${movable ? '<th class="pick"></th>' : ''}${t.columns.map((c) => `<th${c.num ? ' class="num"' : ''}>${esc(c.title)}</th>`).join('')}</tr></thead>`;
    const target = moveTargets[tableKey(m.name, t.title)];
    const options = movable ? t.move.choices.filter(Boolean).map((c) => `<option value="${esc(c.value)}"${c.value === target ? ' selected' : ''}${c.note ? ` title="${esc(c.note)}"` : ''}>${esc(c.title)}</option>`).join('') : '';
    // the note of the group picked, in words beside it on a touch screen (0.17.0: a phone's picker never shows an option's
    // tooltip), kept as the pick changes
    const picked = movable ? t.move.choices.filter(Boolean).find((c) => c.value === target) || t.move.choices.filter(Boolean)[0] : null;
    const bar = movable ? `<div class="row move-bar"><span class="muted small" role="status">${chosen.size ? `${chosen.size} rule${chosen.size === 1 ? '' : 's'} chosen` : 'Choose rules by their boxes to move them'}</span>`
      + `<label class="small">${esc(t.move.title || 'Move to')} <select class="move-to" ${at()}>${options}</select></label>`
      + `<span class="muted small move-note touch-only">${esc((picked && picked.note) || '')}</span>`
      + `<button type="button" class="move-go" ${at()}${chosen.size ? '' : ' disabled'}>Move</button>`
      + (chosen.size ? `<button type="button" class="move-clear" ${at()}>Clear the choice</button>` : '') + '</div>' : '';
    return `<table class="list stats grouped">${thead}${body}</table>${rows.length ? '' : `<div class="muted small">${esc(t.empty || 'None.')}</div>`}${bar}`;
  }
  // -- a table chosen from by a click on a row (0.13.0: a WSL plugin's installs; the user: "instead of chosen, put task and
  // for the tasks lets do terminal, start, pause, stop, allow selection of the linux install by clicking on the list";
  // "tasks also include uninstall"). t.select {hook, value, title}: each row {cells, key}; the row whose key is the value
  // is the one chosen, a click on another (or its name, a button for the keyboard) asks the hook with its key. t.tasks
  // {title, subject, actions}: the chosen one's buttons above the table ("Task  Ubuntu  Terminal Start Pause Stop…
  // Uninstall…"), one whose task does not apply now `disabled`.
  function tasksBar(m, t, forms, can) {
    const k = t.tasks;
    if (!k || !Array.isArray(k.actions)) return '';
    const buttons = k.actions.map((b) => (b && b.form ? formButton(m, b, forms) : b && b.terminal ? shellButton(m, b.title, b)
      : b && b.job === 'update' ? updateButton(m, b) : askButton(m, b, can))).join('');
    return `<div class="row tasks" role="group" aria-label="${esc(`${k.title || 'Task'} ${k.subject || ''}`.trim())}"><span class="tasks-title">${esc(k.title || 'Task')}</span>`
      + `${k.subject ? `<span class="tasks-subject">${esc(k.subject)}</span>` : ''}${buttons}</div>`;
  }
  function updateButton(m, b) {  // the packages' update of the install chosen: a job, its output in the terminal panel (0.14.0)
    if (!hasHook(m, 'update_packages')) return '';
    const busy = !!(jobs[m.name] && jobs[m.name].running) || !!(m.setup && m.setup.running);
    return `<button type="button" class="update" data-machine="${esc(m.name)}"${busy || (b && b.disabled) ? ' disabled' : ''}${b && b.note ? ` title="${esc(b.note)}"` : ''}>`
      + `${esc((b && b.title) || 'Update packages')}</button>${offWhy(b)}`;
  }
  // why a button is disabled (its note), in words beside it on a touch screen (0.17.0): no finger hovers its tooltip, and a
  // disabled button answers no press
  const offWhy = (b) => (b && b.disabled && b.note ? `<span class="muted small off-why touch-only">${esc(b.note)}</span>` : '');
  function selectTable(m, t, forms, can) {
    const rows = rowsOf(t), s = t.select, pick = can.has(s.hook);
    const at = (r) => `data-machine="${esc(m.name)}" data-hook="${esc(s.hook)}" data-key="${esc(r.key)}"`;
    const first = (r, on) => {
      const c = r.cells[0], text = c && typeof c === 'object' ? c.text : c, sub = c && typeof c === 'object' ? c.sub : '';
      const inner = `<span class="row-name">${esc(text)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}`;
      return pick ? `<button type="button" class="row-pick" ${at(r)} aria-pressed="${on}" title="${esc(s.title || 'Choose it')}">${inner}</button>` : inner;
    };
    const body = rows.map((r) => {
      const on = r.key === s.value;
      return `<tr class="pickable${on ? ' picked' : ''}"${pick ? ` data-pick-row ${at(r)}` : ''}>` + r.cells.map((c, i) => `<td${t.columns[i] && t.columns[i].num ? ' class="num"'
        : longWord(c) ? ' class="long"' : ''}>${i === 0 ? first(r, on) : cellHtml(c, m, forms)}</td>`).join('') + '</tr>';
    }).join('');
    // what a row's tap does, in words above the rows on a touch screen (0.17.0: its name's tooltip says it to a mouse)
    const how = pick && s.title && rows.length ? `<div class="muted small touch-only">${esc(s.title)}</div>` : '';
    return tasksBar(m, t, forms, can) + how + (rows.length ? `<table class="list stats selectable"><thead><tr>${t.columns.map((c) => `<th${c.num ? ' class="num"' : ''}>${esc(c.title)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`
      : `<div class="muted small">${esc(t.empty || 'None.')}</div>`);
  }
  async function pickRow(el) {  // the row chosen at once on the page, then the plugin asked and drawn again
    const name = el.dataset.machine, hook = el.dataset.hook, key = el.dataset.key;
    const table = el.closest('table');
    if (table) table.querySelectorAll('tr.pickable').forEach((tr) => {
      const on = tr.dataset.key === key;
      tr.classList.toggle('picked', on);
      const b = tr.querySelector('button.row-pick');
      if (b) b.setAttribute('aria-pressed', String(on));
    });
    try { await api('POST', `api/machines/${encodeURIComponent(name)}/ask`, { hook, args: [key] }); say(name, ''); }
    catch (err) { say(name, err.message); }
    askTabNow(name);  // 0.27.0: the row of one of its own tabs: that tab's page asked again too
    await refresh(name);
    const again = data.querySelector(`button.row-pick[data-machine="${CSS.escape(name)}"][data-key="${CSS.escape(key)}"]`);
    if (again && el.matches('button')) again.focus({ preventScroll: true });
  }

  function redrawTables(name, focus) {  // a plugin's tables drawn again (a group opened or closed, rules chosen), the focus kept
    const m = pluginOf(name), box = tablesBox(name), on = tabOn(name);
    if (!m || !box) return;
    if (on) { const html = partOf(on.m, on.t, on.v, 'tables'); box.innerHTML = html; on.v.drawn.tables = html; }  // 0.27.0: a tab's own
    else box.innerHTML = tables(m) + statTables(m);
    const again = focus ? box.querySelector(focus) : null;
    if (again) again.focus({ preventScroll: true });
    sideRows();  // 0.39.2: the rows drawn again marked, the pick told anew
  }
  const pickSel = (cls, el, extra) => `${cls}[data-table="${CSS.escape(el.dataset.table)}"]${extra || ''}`;
  function toggleGroup(el) {  // as drawn: an open one closed, a closed one opened (a heading open at first, closed: kept closed)
    const k = `${tableKey(el.dataset.machine, el.dataset.table)}|${el.dataset.group}`;
    if (el.getAttribute('aria-expanded') === 'true') { openGroups.delete(k); shut.add(k); } else { openGroups.add(k); shut.delete(k); }
    keepOpen();
    redrawTables(el.dataset.machine, pickSel('button.expander', el, `[data-group="${CSS.escape(el.dataset.group)}"]`));
  }
  function pickRows(el, keys, on, focus) {
    const chosen = chosenOf(el.dataset.machine, el.dataset.table);
    keys.forEach((k) => (on ? chosen.add(k) : chosen.delete(k)));
    redrawTables(el.dataset.machine, focus);
  }
  async function moveChosen(el) {
    const name = el.dataset.machine, t = tableOf(name, el.dataset.table), chosen = chosenOf(name, el.dataset.table);
    const box = tablesBox(name), pick = box && box.querySelector(pickSel('select.move-to', el));
    if (!t || !t.move || !chosen.size || !pick) return;
    const keys = [...chosen], to = pick.value;
    moveTargets[tableKey(name, t.title)] = to;
    chosen.clear();
    if (to !== 'own') { openGroups.add(`${tableKey(name, t.title)}|${to}`); keepOpen(); }  // where they went, open
    el.disabled = true;
    try { await api('POST', `api/machines/${encodeURIComponent(name)}/ask`, { hook: t.move.hook, args: [keys, to] }); say(name, ''); }
    catch (e) {  // refused: chosen as they were, the plugin's words at the head of its page
      keys.forEach((k) => chosen.add(k));
      say(name, e.message);
      redrawTables(name, pickSel('button.move-go', el));
      return;
    }
    if (to !== 'own') went[tableKey(name, t.title)] = { keys: new Set(keys), to };  // and the headings they go under, once drawn there
    askTabNow(name);  // 0.27.0: moved on one of its own tabs: that tab's page asked again too
    await refresh(name);  // this plugin alone asked again: the rules where they went at once
    delete went[tableKey(name, t.title)];
  }
  // a group's box half chosen: shown as such once drawn
  new MutationObserver(() => document.querySelectorAll('input.pick-group[data-some]').forEach((x) => { x.indeterminate = true; }))
    .observe(document.body, { childList: true, subtree: true });
  document.addEventListener('change', (e) => {
    const s = e.target.closest && e.target.closest('select.move-to[data-table]');
    if (!s) return;
    moveTargets[tableKey(s.dataset.machine, s.dataset.table)] = s.value;
    const note = s.closest('.move-bar') && s.closest('.move-bar').querySelector('.move-note');  // its note in words (0.17.0)
    const o = s.options[s.selectedIndex];
    if (note) note.textContent = (o && o.getAttribute('title')) || '';
  });
  // a table's search box (0.19.0, a status table's `search`: {form, field, value, placeholder}; the Docker plugin's image
  // search, the user: "lets roll in a way to import docker images ... with a search"): the form's text field above the
  // table, its choices beside it, asked at once on Enter or Search (the form changes nothing: its confirm is false), the
  // plugin's answer said beside it; what is typed kept while the table is drawn again every 30 s
  const drafts = {}, searching = {}, searchSaid = {};  // by plugin and form: the text being typed, asked now, the last word
  function searchBox(m, t, forms) {
    const s = t.search, f = s && typeof s.form === 'string' && forms[s.form];
    const field = f && (f.fields.find((x) => x && x.name === s.field) || f.fields.find((x) => x && x.type === 'text'));
    if (!field || f.confirm !== false) return '';  // only a form that changes nothing is asked without its dialog
    const key = `${m.name}|${s.form}`, busy = !!searching[key], id = `ts-${m.name}-${s.form}`;
    const value = Object.prototype.hasOwnProperty.call(drafts, key) ? drafts[key] : (s.value ?? field.value ?? '');
    const attrs = `data-machine="${esc(m.name)}" data-form="${esc(s.form)}"${busy ? ' disabled' : ''}`;
    const selects = f.fields.filter((x) => x && x !== field && x.type === 'choice' && Array.isArray(x.choices)).map((x) => {
      const now = drafts[`${key}|${x.name}`] ?? x.value;
      return `<label class="sr-only" for="${esc(id)}-${esc(x.name)}">${esc(x.label || x.name)}</label>`
        + `<select id="${esc(id)}-${esc(x.name)}" name="${esc(x.name)}" class="table-search-choice" ${attrs}>`
        + x.choices.map((c) => `<option value="${esc(c.value)}"${String(c.value) === String(now) ? ' selected' : ''}${c.note ? ` title="${esc(c.note)}"` : ''}>${esc(c.title ?? c.value)}</option>`).join('')
        + '</select>';
    }).join('');
    return `<form class="table-search" role="search" data-machine="${esc(m.name)}" data-form="${esc(s.form)}" novalidate>`
      + `<label class="sr-only" for="${esc(id)}">${esc(field.label || f.title || 'Search')}</label>`
      + `<input type="search" id="${esc(id)}" name="${esc(field.name)}" class="table-search-input" value="${esc(value)}" placeholder="${esc(s.placeholder || field.placeholder || '')}" ${kb('search')} ${attrs}>`
      + selects + `<button type="submit" class="accent table-search-go" ${attrs}>${busy ? 'Searching…' : esc(f.submit || 'Search')}</button>`
      // the last search's word while the plugin still holds it (after Clear its value is empty: nothing said)
      + `<span class="muted small table-search-said" role="status">${esc(busy || s.value ? (searchSaid[key] || '') : '')}</span></form>`;
  }
  document.addEventListener('submit', async (e) => {
    const fm = e.target.closest && e.target.closest('form.table-search');
    if (!fm) return;
    e.preventDefault();
    const name = fm.dataset.machine, id = fm.dataset.form, key = `${name}|${id}`;
    const m = pluginOf(name), f = m && formsOf(m)[id];
    if (!f || searching[key]) return;
    const values = {};
    f.fields.forEach((x) => { if (x && typeof x.name === 'string') values[x.name] = x.value ?? null; });
    fm.querySelectorAll('[name]').forEach((c) => { values[c.name] = String(c.value || '').trim(); });
    const text = fm.querySelector('input.table-search-input');
    if (text && !values[text.name]) { searchSaid[key] = 'Type what to search for first.'; redrawShown(m); return; }
    const had = fm.contains(document.activeElement);  // the box (or its button) had the keyboard: it gets it back after
    searching[key] = true;
    searchSaid[key] = '';
    redrawShown(m);
    try {
      const out = await api('POST', `api/machines/${enc(name)}/ask`, { hook: f.hook, args: argsOf(f, values, []) });
      searchSaid[key] = out && out.answer && out.answer.said ? cap(String(out.answer.said)) : '';
      delete drafts[key];
    } catch (err) {
      searchSaid[key] = (err.answer && err.answer.words) || err.message;
    }
    searching[key] = false;
    if (selected() !== name) return;  // moved on meanwhile: that page's refresh is left alone; this one's comes on return
    askTabNow(name);  // 0.27.0: a search on one of its own tabs: that tab's page asked again too
    await refresh(name);
    const box = $(`ts-${name}-${id}`);
    if (box && had && mayFocus()) box.focus({ preventScroll: true });  // a keyboard's: back in the box (a finger's: no keyboard called up)
  });
  document.addEventListener('input', (e) => {
    const c = e.target.closest && e.target.closest('form.table-search [name]');
    if (!c) return;
    const fm = c.closest('form.table-search'), key = `${fm.dataset.machine}|${fm.dataset.form}`;
    if (c.matches('input')) drafts[key] = c.value; else drafts[`${key}|${c.name}`] = c.value;
  });
  document.addEventListener('change', (e) => {
    const c = e.target.closest && e.target.closest('form.table-search select[name]');
    if (c) drafts[`${c.closest('form.table-search').dataset.machine}|${c.closest('form.table-search').dataset.form}|${c.name}`] = c.value;
  });

  function statTables(m) {
    const forms = formsOf(m), can = new Set(m.asks || []);
    pickSpecs.clear();  // the tables drawn now are what a pick is told from
    const pickAttr = (t, r, i) => {  // 0.39.2: a plain table's row picked into the right-hand menu (not where pick: false)
      if (!sidePanel || t.pick === false) return '';
      const key = rowKey(t, r, i), d = Array.isArray(t.details) ? t.details[i] : null;
      if (d && typeof d === 'object') pickSpecs.set(key, d);
      return ` data-pick="${esc(key)}"`;
    };
    const under = (t) => {
      const buttons = (Array.isArray(t.actions) ? t.actions : []).map((b) => (b && b.form ? formButton(m, b, forms)
        : b && b.terminal ? shellButton(m, b.title, b) : askButton(m, b, can))).join('');  // {terminal, title}: its terminal (0.12.0)
      return buttons ? `<div class="row table-actions">${buttons}</div>` : '';
    };
    const picks = (t) => groupsOf(t.options, can).map((o) => choicesHtml(m, o, `<div class="muted small choices-title">${esc(o.title)}</div>`)).join('');
    return ((m.status && m.status.tables) || []).map((t) => `<h4>${esc(t.title)}</h4>${searchBox(m, t, forms)}${t.note ? `<div class="muted small mono note">${esc(t.note)}</div>` : ''}${picks(t)}`
      + (Array.isArray(t.groups) && Array.isArray(t.columns) ? groupedTable(m, t, forms, can)
        : t.select && Array.isArray(t.columns) ? selectTable(m, t, forms, can) : (t.rows || []).length ? `<table class="list stats"><thead><tr>${t.columns.map((c) => `<th${c.num ? ' class="num"' : ''}>${esc(c.title)}</th>`).join('')}</tr></thead><tbody>`
        + t.rows.map((r, ri) => `<tr${pickAttr(t, r, ri)}>${r.map((c, i) => `<td${t.columns[i] && t.columns[i].num ? ' class="num"' : longWord(c) ? ' class="long"' : ''}>${cellHtml(c, m, forms)}</td>`).join('')}</tr>`).join('') + '</tbody></table>'
        : `<div class="muted small">${esc(t.empty || 'None.')}</div>`) + under(t)).join('');
  }

  // -- a plugin's paths (0.8.0, status.paths: the hw-stats plugin's way in to a port): its hops in a row and the links
  // between them ({id, title, running, said, lines, at, nodes: [{id, title, sub, state}], links: [{from, to, state,
  // title}]}), each in its state: idle, checking, done, ok, warn, fail, unknown. Traffic moves along a link being
  // checked (and, slower, one it got through); a link that stopped it is crossed. Drawn again only when it changed, so
  // the moving traffic is not restarted by every refresh; asked again every second while a path is checked.
  const PATH_STATES = new Set(['idle', 'checking', 'done', 'ok', 'warn', 'fail', 'unknown']);
  const PATH_WORDS = { idle: 'not checked yet', checking: 'being checked', done: 'checked', ok: 'passes', warn: 'in doubt',
    fail: 'stops it', unknown: 'not known' };
  const pathState = (s) => (PATH_STATES.has(s) ? s : 'unknown');
  const drawnPaths = {};  // the paths drawn last, by plugin
  const pathsOf = (m) => (m.status && Array.isArray(m.status.paths) ? m.status.paths : []).filter((p) => p && Array.isArray(p.nodes) && p.nodes.length);
  const pathRunning = (m) => pathsOf(m).some((p) => p.running);
  function hopGlyph(id, x, y) {  // the internet a globe, a router a box with its antennas, anything else a screen
    if (id === 'internet') {
      return `<circle cx="${x}" cy="${y}" r="20" class="glyph"/><ellipse cx="${x}" cy="${y}" rx="8" ry="20" class="glyph"/>`
        + `<line x1="${x - 20}" y1="${y}" x2="${x + 20}" y2="${y}" class="glyph"/>`;
    }
    if (id === 'router') {
      return `<rect x="${x - 22}" y="${y - 6}" width="44" height="18" rx="4" class="glyph"/><line x1="${x - 12}" y1="${y - 6}" x2="${x - 17}" y2="${y - 21}" class="glyph"/>`
        + `<line x1="${x + 12}" y1="${y - 6}" x2="${x + 17}" y2="${y - 21}" class="glyph"/><circle cx="${x - 9}" cy="${y + 3}" r="2" class="led"/><circle cx="${x}" cy="${y + 3}" r="2" class="led"/>`;
    }
    return `<rect x="${x - 22}" y="${y - 18}" width="44" height="28" rx="3" class="glyph"/><line x1="${x}" y1="${y + 10}" x2="${x}" y2="${y + 17}" class="glyph"/>`
      + `<line x1="${x - 12}" y1="${y + 18}" x2="${x + 12}" y2="${y + 18}" class="glyph"/>`;
  }
  function pathHtml(p) {
    const W = 640, Y = 34, xs = p.nodes.map((_, i) => Math.round(80 + i * ((W - 160) / Math.max(1, p.nodes.length - 1))));
    const at = {};
    p.nodes.forEach((n, i) => { if (n && typeof n.id === 'string') at[n.id] = xs[i]; });
    const links = (Array.isArray(p.links) ? p.links : []).filter((l) => l && at[l.from] !== undefined && at[l.to] !== undefined).map((l) => {
      const s = pathState(l.state), x1 = at[l.from] + 34, x2 = at[l.to] - 34, mid = (x1 + x2) / 2;
      return `<g class="link ${s}"><title>${esc(l.title || '')}: ${esc(PATH_WORDS[s])}</title><line x1="${x1}" y1="${Y}" x2="${x2}" y2="${Y}" class="wire"/>`
        + (s === 'checking' || s === 'ok' ? `<line x1="${x1}" y1="${Y}" x2="${x2}" y2="${Y}" class="traffic"/>` : '')
        + (s === 'fail' ? `<path d="M${mid - 7} ${Y - 7} L${mid + 7} ${Y + 7} M${mid + 7} ${Y - 7} L${mid - 7} ${Y + 7}" class="cross"/>` : '')
        + `<path d="M${x2 - 8} ${Y - 5} L${x2} ${Y} L${x2 - 8} ${Y + 5}" class="arrow"/></g>`;
    }).join('');
    const hops = p.nodes.map((n, i) => `<g class="hop ${pathState(n.state)}"><title>${esc(n.title)}: ${esc(PATH_WORDS[pathState(n.state)])}</title>${hopGlyph(n.id, xs[i], Y)}</g>`).join('');
    const labels = p.nodes.map((n, i) => `<div class="hop-label ${pathState(n.state)}" style="left:${(xs[i] / W * 100).toFixed(2)}%"><strong>${esc(n.title)}</strong>`
      + `<span class="state">${esc(PATH_WORDS[pathState(n.state)])}</span>${n.sub ? `<span class="sub">${esc(n.sub)}</span>` : ''}</div>`).join('');
    const lines = (Array.isArray(p.lines) ? p.lines : []).filter((l) => typeof l === 'string' && l);
    return `<section class="path${p.running ? ' running' : ''}"><h4>${esc(p.title || 'A path')}</h4>`
      + `<div class="path-picture"><svg viewBox="0 0 ${W} ${Y * 2}" role="img" aria-label="${esc(p.said || p.title || '')}">${links}${hops}</svg>`
      + `<div class="hop-labels">${labels}</div></div>`
      + (p.said ? `<p class="said${p.running ? ' muted' : ''}" role="status">${esc(cap(String(p.said)))}</p>` : '')
      + (lines.length ? `<details open><summary class="muted small">What each hop showed${p.at ? ` · ${esc(p.at)}` : ''}</summary><ul class="lines">${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></details>` : '')
      + '</section>';
  }
  const pathsHtml = (m) => pathsOf(m).map(pathHtml).join('');

  // a choice group: a hook asked with the value chosen ({title, hook, value, choices: [{value, title, note, swatch}]}),
  // those the platform may ask of the plugin now; drawn under `head`
  const groupsOf = (groups, can) => (Array.isArray(groups) ? groups : []).filter((o) => o && can.has(o.hook) && Array.isArray(o.choices));
  function choicesHtml(m, o, head) {
    return head + `<div class="choices" role="radiogroup" aria-label="${esc(o.title)}">${o.choices.filter(Boolean).map((c) => `<button type="button" class="choice${c.value === o.value ? ' active' : ''}" role="radio"
          aria-checked="${c.value === o.value}" aria-label="${esc(c.title)}${c.note ? `, ${esc(c.note)}` : ''}" tabindex="${c.value === o.value ? 0 : -1}" data-machine="${esc(m.name)}" data-hook="${esc(o.hook)}" data-value="${esc(c.value)}">`
        + `<span class="swatch" aria-hidden="true">${(c.swatch || []).map((s) => `<span style="background:${/^#[0-9a-fA-F]{3,8}$/.test(s) ? s : 'transparent'}"></span>`).join('')}</span>`
        + `<span class="what"><span>${esc(c.title)}</span>${c.note ? `<span class="sub">${esc(c.note)}</span>` : ''}</span></button>`).join('')}</div>`;
  }

  // a plugin's choices (status.options: the Preferences plugin's themes)
  function optionsHtml(m) {
    return groupsOf(m.status && m.status.options, new Set(m.asks || [])).map((o) => choicesHtml(m, o, `<h4>${esc(o.title)}</h4>`)).join('');
  }

  // a button asking one of a plugin's hooks by name ({hook, args, title, note}), when the platform may ask it now
  function askButton(m, a, can) {
    return a && can.has(a.hook) && Array.isArray(a.args || []) ? `<button type="button" class="ask" data-machine="${esc(m.name)}" `
      + `data-hook="${esc(a.hook)}" data-args='${esc(JSON.stringify(a.args || []))}'${a.note ? ` title="${esc(a.note)}"` : ''}${a.disabled ? ' disabled' : ''}>${esc(a.title || a.hook)}</button>${offWhy(a)}` : '';
  }

  // a plugin's actions (status.actions: {hook, args, title, note}: one of its hooks asked by name from a button, the
  // Namecheap plugin's Refresh and Update DNS now; {form, title, values}: a button opening one of its forms): those the
  // platform may ask of it now, the rest left out
  function actionsHtml(m) {
    const can = new Set(m.asks || []), forms = formsOf(m);
    const items = ((m.status && m.status.actions) || []).map((a) => (a && a.form ? formButton(m, a, forms) : askButton(m, a, can))).filter(Boolean);
    return items.length ? `<div class="row actions">${items.join('')}</div>` : '';
  }

  // -- a plugin's forms (0.6.0, status.forms): one of its hooks asked with what the user fills in, once the user has
  // confirmed the exact change; its answer said in words. A form: {id, hook, title, note, fields, submit, confirm: {title,
  // words, yes, danger}}; a field: {name, label, type: text | number | choice | fixed | accept, value, choices: [{value,
  // title, note}], placeholder, note, required, min, max, empty, when: {field: [values]}, keyboard (0.17.0, optional: the
  // on-screen keyboard it calls up, one of the library's kinds its type takes: see keyboardOf)}, the fields in the order of the
  // hook's arguments (a field whose `when` is unmet, or left empty, is sent as null: the hook's default). A button names
  // a form: an action ({form, title, values}), a table's `actions` under it, a cell ({form, title, values, label}); its
  // `values` fill the fields by name, and a form with nothing to fill goes straight to its confirmation, where `{name}` in
  // the words is that field's value. A refusal naming a field of type accept (the error answer's `accept`) is offered as
  // a second, explicit confirmation (the field's title, words and yes) that sends the same arguments with that field
  // true (the Namecheap plugin's accept_ddns_reset); never before it. The page's one <dialog> holds the form, its
  // confirmation and the answer, outside what is drawn again, so the tables asked again leave it as it is. A form
  // whose `confirm` is false changes nothing on the machine (the ports a table lists): it is asked once filled (0.7.0).
  const EDITABLE = ['text', 'number', 'choice', 'password'];
  // a plugin's settings (0.9.0: its keys, from the platform: m.settings), entered in the same dialog and kept through
  // the platform's login: a secret typed hidden, a value never shown back, a field left empty keeping its value
  const SETTINGS = '__settings', FORGET = '__forget';
  function settingsForm(m, only) {  // every setting, or `only` the one named (0.15.0: an entry's Enter… or Change…)
    const all = m.settings || [], set = all.filter((s) => s.set).length;
    const shown = only ? all.filter((s) => s.variable === only) : all;
    if (!shown.length) return null;
    return { id: only ? `${SETTINGS}:${only}` : SETTINGS, hook: '', route: 'settings', confirm: false,
      title: only ? `${m.title}: ${shown[0].label || shown[0].variable}` : `${m.title}: settings`, submit: only ? 'Keep it' : 'Keep them',
      note: (only ? '' : `${set} of ${all.length} set. `) + 'Kept with you: your user environment variables today, the login app once it holds them. '
        + (only ? 'Left empty, it keeps its value; a key is never shown back.' : 'A field left empty keeps its value; a key is never shown back.'),
      fields: shown.map((s) => ({ name: s.variable, label: s.label || s.variable, type: s.secret ? 'password' : 'text',
        required: Boolean(only) && !s.set && !optionalSetting(s),  // one needed and not set yet: typed, or the dialog cancelled
        placeholder: s.set ? 'set: type to replace it' : 'not set', note: [s.variable, s.hint].filter(Boolean).join(' · ') })) };
  }
  function forgetForm(m, variable) {  // one setting forgotten: kept nowhere any more, once confirmed
    const s = (m.settings || []).find((x) => x.variable === variable && x.set);
    if (!s) return null;
    return { id: `${FORGET}:${variable}`, hook: '', route: 'settings-forget', title: `Forget ${s.label || s.variable}`,
      fields: [{ name: 'variable', label: 'Variable', type: 'fixed' }, { name: 'label', label: 'Setting', type: 'fixed' }],
      confirm: { title: `Forget ${s.label || s.variable}?`, words: `${s.variable} is removed from where it is kept (your user environment variables); `
        + `${m.title} no longer has it until it is entered again.`, yes: 'Forget it', danger: true } };
  }
  // a plugin's settings as entries on its page (0.15.0; the user: "the namecheap plugin is very sparse, it should have
  // entries for login credentials api key etc.."): each it declares with its variable, set or not (never its value),
  // optional or needed, where to get it (its hint), Enter… or Change… (that one field) and Forget… for one set; All
  // settings… for every one at once
  const optionalSetting = (s) => /^optional\b/i.test(s.hint || '');
  function settingsButton(m) {
    const all = m.settings || [];
    if (!all.length) return '';
    const set = all.filter((s) => s.set).length;
    const rows = all.map((s) => {
      const state = s.set ? '<span class="setting-set">✓ set</span>' : optionalSetting(s) ? '<span class="muted">optional</span>' : '<span class="setting-unset">not set</span>';
      return `<tr><td><span class="setting-name">${esc(s.label || s.variable)}</span><div class="sub mono">${esc(s.variable)}${s.secret ? ' · hidden' : ''}</div></td>`
        + `<td>${state}</td><td class="muted small setting-hint">${esc(String(s.hint || '').replace(/^optional:\s*/i, ''))}</td>`
        + `<td class="setting-buttons"><button type="button" class="settings-open" data-machine="${esc(m.name)}" data-variable="${esc(s.variable)}">${s.set ? 'Change…' : 'Enter…'}</button>`
        + (s.set ? `<button type="button" class="settings-forget" data-machine="${esc(m.name)}" data-variable="${esc(s.variable)}" data-label="${esc(s.label || s.variable)}">Forget…</button>` : '')
        + '</td></tr>';
    }).join('');
    return `<h4>Settings</h4><div class="muted small note">${set} of ${all.length} set. Kept with you through the platform's login: your user environment `
      + `variables today, the login app once it holds them. A value is never shown back.</div>`
      + `<table class="list settings-table"><thead><tr><th>Setting</th><th>State</th><th>Where to get it</th><th></th></tr></thead><tbody>${rows}</tbody></table>`
      + `<div class="row actions"><button type="button" class="settings-open" data-machine="${esc(m.name)}">All settings…</button></div>`;
  }
  const pluginOf = (name) => st && (st.machines[name] || (st.assistants || []).find((a) => a.name === name));
  let dlg = null;  // the form open: {name, plugin, form, values, step, busy, accepted, accept, answer, words, opener, key}

  function formsOf(m) {  // a plugin's forms by id: those whose hook the platform may ask of it now; while one of its own
    // tabs is shown (0.27.0), the forms of the page it answered too
    const can = new Set(m.asks || []), out = {};
    const on = m && typeof m.name === 'string' ? tabOn(m.name) : null, page = on ? pageOf(on.v) : null;
    [...listOf(m.status && m.status.forms), ...(page ? listOf(page.forms) : [])].forEach((f) => {
      if (f && typeof f.id === 'string' && typeof f.hook === 'string' && can.has(f.hook) && Array.isArray(f.fields)) out[f.id] = f;
    });
    return out;
  }
  function formButton(m, b, forms) {  // a button opening one of its forms, with the values it fills in
    const f = b && typeof b.form === 'string' && (forms || formsOf(m))[b.form];
    if (!f) return '';
    return `<button type="button" class="form-open" data-machine="${esc(m.name)}" data-form="${esc(b.form)}" data-values='${esc(JSON.stringify(b.values || {}))}'`
      + `${b.label ? ` aria-label="${esc(b.label)}"` : ''}${b.note ? ` title="${esc(b.note)}"` : ''}${b.disabled ? ' disabled' : ''}>${esc(b.title || f.title || f.hook)}</button>${offWhy(b)}`;
  }

  const given = (v) => v !== undefined && v !== null && v !== '';
  const editableOf = (f) => f.fields.some((x) => x && EDITABLE.includes(x.type));
  const whenMet = (values, x) => !x.when || typeof x.when !== 'object'
    || Object.entries(x.when).every(([k, vs]) => (Array.isArray(vs) ? vs : [vs]).map(String).includes(String(values[k] ?? '')));
  const choiceOf = (x, v) => (Array.isArray(x.choices) ? x.choices.find((c) => c && String(c.value) === String(v)) : null) || null;
  // a password typed (a field of type password: sudo's, for a Linux plugin's Root access and changes; the user,
  // 2026-11-17: used for that one action, "never kept, logged, written, shown"): never shown, "(given)" where the
  // dialog says what is sent; never put back in its field when the dialog is drawn again (Back, Change it); let go of
  // once it is asked or the dialog closes (forgetSecrets), so a second confirmation has it typed again
  const GIVEN = '(given)';
  function shownValue(x, v) {  // a field's value in words: a choice by its title, nothing by the field's `empty`
    if (!given(v)) return x.empty || '–';
    if (x.type === 'password') return GIVEN;
    const c = choiceOf(x, v);
    return String(c && c.title !== undefined ? c.title : v);
  }
  function filled(text, f, values) {  // `{name}` in a form's words: that field's value as shown (one pass: a value is never read again)
    const by = {};
    f.fields.forEach((x) => { if (x && typeof x.name === 'string') by[x.name] = shownValue(x, values[x.name]); });
    return String(text || '').replace(/\{(\w+)\}/g, (all, k) => (Object.prototype.hasOwnProperty.call(by, k) ? by[k] : all));
  }
  function argsOf(f, values, accepted) {  // the hook's arguments, the fields' values in order
    return f.fields.map((x) => {
      if (!x) return null;
      if (x.type === 'accept') return accepted.includes(x.name);  // true only through its own confirmation
      if (!whenMet(values, x) || !given(values[x.name])) return null;  // not shown, or left empty: the hook's default
      return x.type === 'number' ? Number(values[x.name]) : values[x.name];
    });
  }

  function openForm(name, id, values, opener) {
    const m = pluginOf(name), f = m && (id === SETTINGS ? settingsForm(m) : id.startsWith(`${SETTINGS}:`) ? settingsForm(m, id.slice(SETTINGS.length + 1))
      : id.startsWith(`${FORGET}:`) ? forgetForm(m, id.slice(FORGET.length + 1)) : formsOf(m)[id]);
    if (!f) return;
    const start = {};
    f.fields.forEach((x) => {
      if (!x || typeof x.name !== 'string') return;
      const v = values && Object.prototype.hasOwnProperty.call(values, x.name) ? values[x.name] : x.value;
      start[x.name] = v !== undefined ? v : x.type === 'choice' && Array.isArray(x.choices) && x.choices[0] ? x.choices[0].value : null;
    });
    forgetSecrets(dlg);  // a form opened over another: what was typed in that one let go of
    dlg = { name, plugin: m.title, form: f, values: start, step: editableOf(f) ? 'fill' : 'confirm', busy: false, accepted: [],
      accept: null, answer: null, words: '', opener, key: opener ? `${opener.dataset.form}|${opener.dataset.values}` : '' };
    const el = dialogEl();
    drawDialog();
    if (!el.open) {
      // opened by a finger (0.17.0): on its heading, so no keyboard covers the dialog before a field is tapped (the
      // browser's own opening focuses the first field it can reach by Tab: the heading is that one meanwhile)
      const head = mayFocus() ? null : $('formDialogTitle');
      if (head) { head.tabIndex = 0; head.setAttribute('autofocus', ''); }
      el.showModal();
      if (head) { head.tabIndex = -1; head.removeAttribute('autofocus'); }
    }
    focusStep();
    // 0.19.0: nothing to fill and nothing to confirm (a row's Details, its image given): asked at once, its answer shown
    if (dlg.step === 'confirm' && f.confirm === false) send();
  }

  function dialogEl() {
    let el = $('formDialog');
    if (el) return el;
    el = document.createElement('dialog');
    el.id = 'formDialog';
    el.className = 'form-dialog';
    el.setAttribute('aria-labelledby', 'formDialogTitle');
    el.addEventListener('cancel', (e) => { if (dlg && dlg.busy) e.preventDefault(); });  // Escape: not while it is asked
    el.addEventListener('close', closed);
    el.addEventListener('submit', (e) => { e.preventDefault(); review(); });
    el.addEventListener('change', (e) => { if (e.target.matches('select, input')) syncFill(); });
    el.addEventListener('input', (e) => {  // a field changed: its complaint goes
      if (!e.target.matches('input')) return;
      e.target.removeAttribute('aria-invalid');
      const bad = $(`${e.target.id}-bad`);
      if (bad) bad.textContent = '';
    });
    // an on-screen keyboard's Next (0.17.0): the next field shown, the form not sent yet (Safari sends it otherwise); a
    // hardware keyboard's Enter sends it from any field, as before
    el.addEventListener('keydown', (e) => {
      const c = e.target;
      if (e.key !== 'Enter' || e.isComposing || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || !fingered()) return;
      if (!c.matches || !c.matches('form input') || c.getAttribute('enterkeyhint') !== 'next') return;
      const shown = shownControls(el), next = shown[shown.indexOf(c) + 1];
      if (!next) return;
      e.preventDefault();
      next.focus({ preventScroll: true });  // touch.js brings it into view above the keyboard
    });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-do]');
      if (!b || b.disabled || !dlg) return;
      const what = b.dataset.do;
      if (what === 'close') el.close();
      else if (what === 'back') { dlg.step = 'fill'; dlg.accepted = []; drawDialog(); focusStep(); }  // a changed change: accepted again
      else if (what === 'yes') send();
      else if (what === 'accept') { if (typedAgain()) { dlg.accepted.push(dlg.accept); send(); } }  // a password again
      else if (what === 'plan-yes') planYes(dlg);  // 0.37.0: the plan approved, or its next accept asked
      else if (what === 'plan-decline') planDecline(dlg);
    });
    document.body.appendChild(el);
    return el;
  }

  // the keyboard a field calls up on a phone or a tablet (0.17.0, the library's kinds): the one its plugin names in
  // `keyboard` when its type takes it (a host name's url, an address's email), else its type's own: a number the digits
  // pad (the keyboard with a minus where it may be below 0), a secret kept out of password managers (not a new password),
  // a text typed as it is (no capitals, no corrections). Signed is a number's alone: its minus is type=number's keyboard's
  const KEYBOARDS_OF = { text: ['plain', 'text', 'name', 'search', 'email', 'url', 'number', 'decimal', 'ticker', 'username', 'code'],
    number: ['number', 'signed'], password: ['secret', 'key', 'password'] };
  function keyboardOf(x) {
    if (typeof x.keyboard === 'string' && (KEYBOARDS_OF[x.type] || []).includes(x.keyboard)) return x.keyboard;
    if (x.type === 'number') return given(x.min) && Number(x.min) >= 0 ? 'number' : 'signed';
    return x.type === 'password' ? 'secret' : 'plain';
  }
  function fieldHtml(x, i, values) {
    if (!x || !EDITABLE.includes(x.type) || typeof x.name !== 'string') return '';
    const id = `fd-${i}`, v = values[x.name], c = x.type === 'choice' ? choiceOf(x, v) : null;
    const attrs = `id="${id}" name="${esc(x.name)}" aria-describedby="${id}-note ${id}-bad"${x.required ? ' aria-required="true"' : ''}`;
    const hint = x.placeholder ? ` placeholder="${esc(x.placeholder)}"` : '';
    const keys = x.type === 'choice' ? '' : kb(keyboardOf(x));  // its Enter's word is set by its place (syncFill)
    const control = x.type === 'choice'
      ? `<select ${attrs}>${(x.choices || []).filter(Boolean).map((o) => `<option value="${esc(o.value)}"${String(o.value) === String(v) ? ' selected' : ''}>${esc(o.title !== undefined ? o.title : o.value)}</option>`).join('')}</select>`
      : x.type === 'number'
        ? `<input type="number" step="1" ${keys} ${attrs}${x.min !== undefined ? ` min="${esc(x.min)}"` : ''}${x.max !== undefined ? ` max="${esc(x.max)}"` : ''} value="${given(v) ? esc(v) : ''}"${hint}>`
        : x.type === 'password'  // drawn empty, whatever was typed: never its value in the page
          ? `<input type="password" ${keys} ${attrs}${hint}>`
          : `<input type="text" ${keys} ${attrs} value="${given(v) ? esc(v) : ''}"${hint}>`;
    const optional = !x.required && x.type !== 'choice' ? ' <span class="muted">(optional)</span>' : '';
    return `<div class="field" data-field="${esc(x.name)}"><label for="${id}">${esc(x.label || x.name)}${optional}</label>${control}`
      + `<span class="sub" id="${id}-note">${esc((c && c.note) || x.note || '')}</span><span class="bad" id="${id}-bad"></span></div>`;
  }
  // the change asked: each field shown or fixed, by its label (a choice with its note, a password "(given)"); `again`:
  // the second confirmation's, where a password is not listed but typed again under the list (secretFields)
  function valuesList(f, values, again) {
    const rows = f.fields.filter((x) => x && (x.type === 'fixed' || EDITABLE.includes(x.type)) && whenMet(values, x)
      && !(again && x.type === 'password')).map((x) => {
      const c = choiceOf(x, values[x.name]);
      return `<dt>${esc(x.label || x.name)}</dt><dd>${esc(shownValue(x, values[x.name]))}${c && c.note ? `<span class="sub">${esc(c.note)}</span>` : ''}</dd>`;
    });
    return rows.length ? `<dl class="facts change">${rows.join('')}</dl>` : '';
  }
  // the second confirmation's password fields, empty: the first ask let go of what was typed, so it is typed again for
  // this one, as sudo asks again for a command run again (typedAgain reads them at its click)
  const secretFields = (f, values) => f.fields.map((x, i) => (x && x.type === 'password' && whenMet(values, x)
    ? fieldHtml(x, i, values) : '')).join('');
  function typedAgain() {  // checked as review() checks a fill; false, its complaint said, when one is left empty
    let ok = true, first = null;
    dlg.form.fields.forEach((x, i) => {
      if (!x || x.type !== 'password' || !whenMet(dlg.values, x)) return;
      const c = $(`fd-${i}`);
      if (checkField(x, i, c, String((c && c.value) || ''), null)) { ok = false; first = first || c; }
    });
    showFirst(first);
    return ok;
  }
  // a password typed, let go of: the dialog's values hold it no longer. The names of the fields that held one (never
  // a value), for the dialog to say "(given)" while what was sent is answered (send)
  function forgetSecrets(d) {
    if (!d || !d.values || !d.form) return [];
    const gone = [];
    d.form.fields.forEach((x) => {
      if (!x || x.type !== 'password' || typeof x.name !== 'string') return;
      if (given(d.values[x.name])) gone.push(x.name);
      d.values[x.name] = null;
    });
    return gone;
  }
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
  function answerHtml(a) {  // a hook's answer in words: its `said` and `lines` (a fault when `ok` is false), else what it holds
    if (a && typeof a === 'object' && !Array.isArray(a) && (a.said || Array.isArray(a.lines))) {
      const lines = (Array.isArray(a.lines) ? a.lines : []).filter((l) => typeof l === 'string' && l);
      return (a.said ? `<p class="said${a.ok === false ? ' fault' : ''}">${esc(cap(String(a.said)))}</p>` : '')
        + (lines.length ? `<ul class="lines">${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : '');
    }
    if (typeof a === 'string' && a) return `<p class="said">${esc(a)}</p>`;
    return (a && typeof a === 'object' && !Array.isArray(a) && facts(a)) || '<p class="said">Done.</p>';
  }

  function drawDialog() {
    const el = $('formDialog');
    if (!el || !dlg) return;
    const { form: f, step } = dlg, c = f.confirm || {};
    // the values as the dialog says them: while what was sent is answered (0.31.0), a password it carried is said
    // "(given)", though the dialog holds it no more (forgetSecrets)
    const values = dlg.busy && (dlg.sent || []).length
      ? { ...dlg.values, ...Object.fromEntries(dlg.sent.map((n) => [n, GIVEN])) } : dlg.values;
    const head = (title) => `<h3 id="formDialogTitle" tabindex="-1">${esc(title)}</h3><div class="muted small">${esc(dlg.plugin)}</div>`;
    const btn = (what, text, cls = '') => `<button type="button" data-do="${what}"${cls ? ` class="${cls}"` : ''}>${esc(text)}</button>`;
    const back = editableOf(f) ? btn('back', 'Back') : '';
    const asking = `<p class="muted small" role="status">${dlg.busy ? `Asked: waiting for ${esc(dlg.plugin)}…` : ''}</p>`;
    const refusal = `<p>${esc(dlg.plugin)} refused it:</p><blockquote class="words">${esc(dlg.words)}</blockquote>`;
    let html;
    if (step === 'fill') {
      html = `<form novalidate>${head(f.title || f.hook)}${f.note ? `<p class="muted small note">${esc(f.note)}</p>` : ''}`
        + valuesList({ fields: f.fields.filter((x) => x && x.type === 'fixed') }, values) + f.fields.map((x, i) => fieldHtml(x, i, values)).join('')
        + `<div class="row end buttons">${btn('close', 'Cancel')}<button type="submit" class="accent">${esc(f.submit || 'Review')}</button></div></form>`;
    } else if (step === 'confirm') {
      html = head(filled(c.title || f.title || f.hook, f, values)) + (c.words ? `<p class="words">${esc(filled(c.words, f, values))}</p>` : '') + valuesList(f, values)
        + asking + `<div class="row end buttons">${btn('close', 'Cancel')}${back}${btn('yes', c.yes || 'Yes', c.danger ? 'danger' : 'accent')}</div>`;
    } else if (step === 'accept') {  // the second confirmation: the plugin's refusal, then what accepting it means
      const x = f.fields.find((y) => y && y.name === dlg.accept) || {};
      html = head(x.title || 'Go on anyway?') + refusal
        + (x.words ? `<p class="words">${esc(filled(x.words, f, values))}</p>` : '')
        // what is sent, a password typed again under it; while that is asked, the password said "(given)" in it
        + (dlg.busy ? valuesList(f, values) : valuesList(f, values, true) + secretFields(f, values)) + asking
        + `<div class="row end buttons">${btn('close', 'Cancel')}${back}`
        + `${btn('accept', x.yes || 'Go on anyway', 'danger')}</div>`;
    } else if (step === 'approve') {  // 0.37.0: a plan in its own plugin's words, then each accept it needs in turn
      html = approvalHtml(head, btn);
    } else if (step === 'done') {
      const fault = !!(dlg.answer && typeof dlg.answer === 'object' && dlg.answer.ok === false);
      html = head(fault ? 'Done, with a fault' : 'Done') + answerHtml(dlg.answer) + `<div class="row end buttons">${btn('close', 'Done', 'accent')}</div>`;
    } else if (step === 'refused') {
      html = head('Refused') + refusal + `<div class="row end buttons">${btn('close', 'Close')}${editableOf(f) ? btn('back', 'Change it', 'accent') : ''}</div>`;
    } else {  // failed: the plugin's words (it may have done part of it: the page is drawn again)
      html = head('It failed') + `<p>${esc(dlg.plugin)} could not do it:</p><blockquote class="words">${esc(dlg.words)}</blockquote>`
        + `<div class="row end buttons">${btn('close', 'Close', 'accent')}</div>`;
    }
    el.innerHTML = html;
    if (dlg.busy) el.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    el.setAttribute('aria-busy', String(!!dlg.busy));
    if (step === 'fill') syncFill();
  }

  function focusStep() {  // the fill's first field; else the step's heading, so Enter confirms nothing by itself (after a
    // finger's tap, the heading too: the keyboard comes up when a field is tapped, 0.17.0)
    const el = $('formDialog');
    if (!el || !dlg) return;
    const target = (dlg.step === 'fill' && mayFocus() && el.querySelector('form input, form select')) || $('formDialogTitle');
    if (target) target.focus({ preventScroll: true });
  }

  // the form's fields shown (a field whose `when` is unmet is not), in order
  const shownControls = (el) => [...el.querySelectorAll('form .field[data-field]')].filter((d) => !d.hidden)
    .map((d) => d.querySelector('input, select')).filter(Boolean);
  function syncFill() {  // what the form holds kept; a field whose `when` is unmet hidden; a choice's note under it
    const el = $('formDialog');
    if (!el || !dlg || dlg.step !== 'fill') return;
    el.querySelectorAll('form [name]').forEach((c) => { dlg.values[c.name] = c.value; });
    el.querySelectorAll('.field[data-field]').forEach((div) => {
      const x = dlg.form.fields.find((y) => y && y.name === div.dataset.field);
      if (!x) return;
      div.hidden = !whenMet(dlg.values, x);
      const note = div.querySelector('.sub');
      if (x.type === 'choice' && note) note.textContent = ((choiceOf(x, dlg.values[x.name]) || {}).note) || x.note || '';
    });
    // the on-screen keyboard's Enter (0.17.0): Next on every field shown but the last, the last its kind's own word
    const shown = shownControls(el);
    shown.forEach((c, i) => {
      if (c.localName !== 'input') return;
      const own = ((T && T.KEYBOARDS[c.dataset.keyboard]) || {}).enterkeyhint || 'done';
      c.setAttribute('enterkeyhint', i < shown.length - 1 ? 'next' : own === 'next' ? 'done' : own);
    });
  }

  // field i (`typed`: what it holds) checked as its type says (the plugin checks again), its complaint said at `c`, and
  // kept: trimmed, a password as typed (0.31.0: sudo's, its spaces its own; a key in one is trimmed where it is kept),
  // `empty` when nothing is typed (spaces alone are none). Its complaint's words, '' for none
  function checkField(x, i, c, typed, empty) {
    const v = typed.trim(), bad = $(`fd-${i}-bad`);
    const range = `a whole number${x.min !== undefined && x.max !== undefined ? `, ${x.min} to ${x.max}` : ''}`;
    let why = '';
    if (x.type === 'number' && c && c.validity && c.validity.badInput) why = range;
    else if (!v) why = x.required ? `${x.label || x.name} is needed` : '';
    else if (x.type === 'number') {
      const n = Number(v);
      if (!Number.isInteger(n) || (x.min !== undefined && n < x.min) || (x.max !== undefined && n > x.max)) why = range;
    } else if (x.type === 'choice' && !choiceOf(x, v)) why = 'one of its choices';
    dlg.values[x.name] = !v ? empty : x.type === 'password' ? typed : v;
    if (c) { if (why) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid'); }
    if (bad) bad.textContent = why;
    return why;
  }
  // the first field to change: focused, or after a finger's tap brought into view with its complaint (0.17.0: no
  // keyboard called up before it is tapped)
  function showFirst(first) {
    if (!first) return;
    if (!autofocus(first)) (first.closest('.field') || first).scrollIntoView({ block: 'nearest' });
  }

  function review() {  // the fill checked as its fields say (the plugin checks again), then the confirmation
    if (!dlg || dlg.step !== 'fill') return;
    syncFill();
    let first = null;
    dlg.form.fields.forEach((x, i) => {
      const c = $(`fd-${i}`);
      if (!x || !c || !EDITABLE.includes(x.type) || !whenMet(dlg.values, x)) return;
      if (checkField(x, i, c, String(dlg.values[x.name] ?? ''), '') && !first) first = c;
    });
    if (first) { showFirst(first); return; }
    if (dlg.form.confirm === false) { send(); return; }  // a choice changing nothing on the machine (0.7.0): asked at once
    dlg.step = 'confirm';
    drawDialog();
    focusStep();
  }

  async function send() {  // the hook asked with the fields' values; its answer, refusal or failure said in words
    const d = dlg;
    if (!d || d.busy) return;
    d.busy = true;
    let out = null, err = null, asked = null;
    try {  // the request made from the values typed before the dialog is drawn again (its fields are drawn empty)
      const settings = `api/plugins/${enc(d.name)}/settings`, machine = `api/machines/${enc(d.name)}`;
      asked = d.form.route === 'settings'  // a plugin's settings: kept by the platform, the values typed only
        ? api('POST', settings, { values: Object.fromEntries(Object.entries(d.values).filter(([, v]) => given(v))) })
          .then((answer) => ({ answer }))
        : d.form.route === 'settings-forget'  // one setting forgotten (0.15.0)
          ? api('POST', settings, { values: {}, forget: [d.values.variable] }).then((answer) => ({ answer }))
          : d.form.job  // 0.19.0: a hook asked as a job (a pull: minutes), its lines followed in the job's panel
            ? api('POST', `${machine}/job`,
              { action: 'hook', hook: d.form.hook, args: argsOf(d.form, d.values, d.accepted) })
              .then((job) => ({ job }))
            : api('POST', `${machine}/ask`, { hook: d.form.hook, args: argsOf(d.form, d.values, d.accepted) });
    }
    catch (e) { err = e; }
    // asked: a password typed is in the request alone from here, not kept while it is answered; the names of the
    // fields that held one are, so the dialog drawn meanwhile says it was given (drawDialog)
    d.sent = forgetSecrets(d);
    drawDialog();
    focusStep();
    if (!err) {
      try { out = await asked; }
      catch (e) { err = e; }
    }
    d.busy = false;
    d.sent = [];
    if (dlg !== d) return;
    if (!err && out && out.job) {  // the job runs: the dialog closes, its panel follows it (its end said there)
      const what = filled((d.form.confirm && d.form.confirm.title) || d.form.title || d.form.hook, d.form, d.values).replace(/\?$/, '');
      const el = $('formDialog');
      if (el && el.open) el.close();
      follow(d.name, 'hook', [], what, out.job.startedAt);  // 0.31.0: the job it began, which its Cancel names
      return;
    }
    if (!err && await approvableNow(out && out.answer)) {  // 0.37.0: a plan waits for your approval first
      if (dlg !== d) return;  // 0.42.4: closed while its plans' plugins were read again
      approvals(d, out.answer);
      return;
    }
    if (!err) {
      d.step = 'done';
      d.answer = out && out.answer;
    } else {
      const a = err.answer || {}, refused = err.status >= 400 && err.status < 500;
      d.words = a.words || err.message;
      if (refused && typeof a.accept === 'string' && !d.accepted.includes(a.accept)
          && d.form.fields.some((x) => x && x.type === 'accept' && x.name === a.accept)) {
        d.step = 'accept';
        d.accept = a.accept;
      } else d.step = refused ? 'refused' : 'failed';
    }
    drawDialog();
    focusStep();
    if (d.step === 'done' || d.step === 'failed') {  // what the plugin holds now: its tables drawn again
      askTabNow(d.name);  // 0.27.0: a form of one of its own tabs: that tab's page asked again at once
      render();
    }
  }

  // 0.37.0, the approval dialog (liminal-libs 1.93.0's one "run a service" interface; the user, 2026-11-23: "please more
  // approvals"): a form's answer holding `approve` (the plans to approve, in order: a container plugin's, then a
  // firewall's) and `then` (the job of the plugin that answered, which carries them out once approved) is not done yet.
  // For each plan the page asks its plugin's plan_words, draws "<its title> asks you to confirm" in that plugin's own
  // words, asks each accept the plan names in turn (a second confirmation each), then sends approve_plan as the page,
  // its accepts in the order its plan_words says (approve_args). Then it starts `then` as a job, its lines in its panel.
  // Decline… declines that plan and the ones left. Asked only of a plugin whose asks list approve_plan (a hook only its
  // page asks: the platform refuses it to every plugin); any other answer is drawn as words, its `said`, as before.
  const arrayOf = (x) => (Array.isArray(x) ? x : []);  // a list as it came (strings too), [] for anything else
  const approvable = (a) => !!a && typeof a === 'object' && Array.isArray(a.approve) && a.approve.length > 0
    && a.approve.every((x) => x && typeof x.plugin === 'string' && typeof x.plan === 'string'
      && arrayOf((pluginOf(x.plugin) || {}).asks).includes('approve_plan'));
  // 0.42.4 (Monday list item 11, a gap the live checks of 2026-11-26 found): a plan's plugin is judged by the page's
  // last read of it, and the page reads a plugin again only while its own page is shown. A container plugin that could
  // not be read as the page loaded (not valid then: nothing the page may ask it) stayed so here, so a service change
  // planned later from the service's page got its plans' words in place of the approval dialog. Now each plugin a
  // plan names whose last read gives no approve_plan is read again first; still none: words, as before.
  async function approvableNow(answer) {
    if (approvable(answer)) return true;
    if (!answer || typeof answer !== 'object' || !Array.isArray(answer.approve) || !answer.approve.length) return false;
    const stale = [...new Set(answer.approve.filter((x) => x && typeof x.plugin === 'string' && st.machines[x.plugin]
      && !arrayOf(st.machines[x.plugin].asks).includes('approve_plan')).map((x) => x.plugin))];
    if (!stale.length) return false;
    await Promise.all(stale.map((name) => api('GET', `api/machines/${encodeURIComponent(name)}`)
      .then((m) => { if (m && typeof m === 'object' && st.machines[name]) st.machines[name] = m; }, () => null)));
    return approvable(answer);
  }
  async function approvals(d, answer) {
    d.approval = { items: answer.approve.map((x) => ({ plugin: x.plugin, plan: x.plan })), i: 0, words: null, k: -1,
      accepted: [], then: answer.then && typeof answer.then === 'object' ? answer.then : null, done: [] };
    await planWords(d);
  }
  async function planWords(d) {  // the plan's own words, asked of its plugin as the page
    const a = d.approval, item = a.items[a.i];
    d.busy = true;
    drawDialog();
    try {
      const got = await api('POST', `api/machines/${enc(item.plugin)}/ask`, { hook: 'plan_words', args: [item.plan] });
      a.words = (got && got.answer) || {};
      a.k = -1;
      a.accepted = [];
      d.step = Array.isArray(a.words.approve_args) ? 'approve' : 'refused';
      d.words = d.step === 'refused' ? `${item.plugin} says no order for its approval's accepts: approve it on its own page` : '';
    } catch (e) {  // expired, used, or declined since: said in its words
      d.step = 'refused';
      d.words = refusalWords(e);
    }
    d.busy = false;
    if (dlg !== d) return;
    drawDialog();
    focusStep();
  }
  function approvalHtml(head, btn) {
    // 0.42.1: once the last plan is approved a.i is past the list while the job is begun (planThen draws the dialog busy):
    // the last plan stays shown; reading the plan at a.i there threw, and the job was never begun (first live install)
    const a = dlg.approval, w = a.words || {}, item = a.items[Math.min(a.i, a.items.length - 1)];
    const who = (pluginOf(item.plugin) || {}).title || item.plugin;
    const accepts = listOf(w.accepts).filter((x) => x && typeof x.name === 'string');
    const many = a.items.length > 1 ? ` <span class="muted small">(${a.i + 1} of ${a.items.length})</span>` : '';
    const asking = `<p class="muted small" role="status">${dlg.busy ? `Asked: waiting for ${esc(who)}…` : ''}</p>`;
    const buttons = (yes, danger) => `<div class="row end buttons">${btn('close', 'Not now')}${btn('plan-decline', 'Decline…')}`
      + `${btn('plan-yes', yes, danger ? 'danger' : 'accent')}</div>`;
    if (a.k >= 0 && a.k < accepts.length) {  // a second confirmation: one accept the plan needs
      const x = accepts[a.k];
      return head(x.title || 'Accept it?') + `<p class="muted small">${esc(who)} · ${esc(w.title || '')}${many}</p>`
        + `<p class="words">${esc(x.words || '')}</p>` + asking + buttons(x.yes || 'Accept', true);
    }
    const steps = arrayOf(w.steps).filter((s) => typeof s === 'string' && s);
    return head(`${who} asks you to confirm`) + `<p class="said">${esc(w.title || item.plan)}${many}</p>`
      + `<p class="words">${esc(w.words || '')}</p>`
      + (steps.length ? `<ul class="lines">${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '')
      + (accepts.length ? `<p class="muted small">Then ${accepts.length} more confirmation${accepts.length === 1 ? '' : 's'}: `
        + `${esc(accepts.map((x) => x.title || x.name).join('; '))}</p>` : '')
      + `<p class="muted small">Approved once, for ten minutes: it is carried out by the plugin that asked for it.</p>`
      + asking + buttons(accepts.length ? 'Go on' : 'Approve', !!w.danger);
  }
  async function planYes(d) {  // the next accept asked, or the plan approved as the page
    const a = d.approval, w = a.words || {}, accepts = listOf(w.accepts).filter((x) => x && typeof x.name === 'string');
    if (a.k < accepts.length) {
      if (a.k >= 0) a.accepted.push(accepts[a.k].name);
      a.k += 1;
      if (a.k < accepts.length) { drawDialog(); focusStep(); return; }
    }
    const item = a.items[a.i];
    const args = [item.plan, ...arrayOf(w.approve_args).map((n) => a.accepted.includes(n))];
    d.busy = true;
    drawDialog();
    try {
      await api('POST', `api/machines/${enc(item.plugin)}/ask`, { hook: 'approve_plan', args });
      a.done.push(item);
    } catch (e) {
      d.busy = false;
      d.step = 'refused';
      d.words = refusalWords(e);
      if (dlg === d) { drawDialog(); focusStep(); }
      return;
    }
    d.busy = false;
    a.i += 1;
    if (a.i < a.items.length) { await planWords(d); return; }
    await planThen(d);
  }
  async function planThen(d) {  // every plan approved: the job that carries them out, begun
    const a = d.approval, then = a.then;
    if (!then || typeof then.hook !== 'string' || !then.hook) {
      d.step = 'done';
      d.answer = { said: 'approved: its plugin carries it out', ok: true };
      if (dlg === d) { drawDialog(); focusStep(); }
      return;
    }
    d.busy = true;
    drawDialog();
    try {
      const job = await api('POST', `api/machines/${enc(d.name)}/job`, { action: 'hook', hook: then.hook, args: arrayOf(then.args) });
      const what = (a.words && a.words.title) || then.hook;
      const el = $('formDialog');
      if (el && el.open) el.close();
      follow(d.name, 'hook', [], what, job && job.startedAt);
    } catch (e) {
      d.busy = false;
      d.step = 'refused';
      d.words = refusalWords(e);
      if (dlg === d) { drawDialog(); focusStep(); }
    }
  }
  async function planDecline(d) {  // this plan and the ones left declined: nothing is done
    const a = d.approval;
    d.busy = true;
    drawDialog();
    for (const item of a.items.slice(a.i)) {
      try { await api('POST', `api/machines/${enc(item.plugin)}/ask`, { hook: 'decline_plan', args: [item.plan] }); }
      catch (e) { /* expired already: nothing to decline */ }
    }
    d.busy = false;
    d.step = 'done';
    d.answer = { said: 'declined: nothing was done', ok: true };
    if (dlg === d) { drawDialog(); focusStep(); }
  }

  function closed() {  // the focus back on the button that opened it, or the same one drawn again
    const d = dlg;
    dlg = null;
    forgetSecrets(d);  // a password typed and never asked: let go of with the dialog
    const el = $('formDialog');
    if (el) el.innerHTML = '';
    if (!d) return;
    const back = (d.opener && d.opener.isConnected && d.opener)
      || [...data.querySelectorAll('button.form-open')].find((b) => `${b.dataset.form}|${b.dataset.values}` === d.key);
    if (back) back.focus({ preventScroll: true });
  }

  const chartsOf = (m) => (span === 'day' && day[m.name]) || (m.status && m.status.charts);
  function chartsBlock(m) {
    if (!m.status || !m.status.charts) return '';
    const btn = (v, text) => `<button type="button" data-span="${v}" aria-pressed="${span === v}">${text}</button>`;
    const drawn = Charts.cards(chartsOf(m), { id: m.name });
    return `<div class="stats-head"><div class="spans" role="group" aria-label="The charts' range">${btn('recent', 'Last 10 minutes')}${btn('day', 'Last day')}</div></div>`
      + `<div class="charts${span === 'day' && !day[m.name] ? ' loading' : ''}" id="charts-${esc(m.name)}">${drawn || '<div class="muted small">The charts begin with the second sample.</div>'}</div>`;
  }

  function switchRow(m) {
    // not valid: off until it is, whatever the switch says; 0.40.0: its needs unmet, held too (switch on or off), its
    // kept value unchanged
    const on = !off(m) && !unlisted(m), held = invalid(m) || unlisted(m), now = !notHere(m) && unmetNow(m);
    const enable = `<label class="switch-row"${held ? ` title="${esc(notHere(m) ? `Not for this machine: ${whyOf(m)}` : now ? `Not met now: ${whyOf(m)}` : `Disabled while not valid: ${whyOf(m)}`)}"` : ''}><button type="button" class="switch" role="switch" aria-checked="${on}" aria-label="${esc(m.title)}" data-toggle="${esc(m.name)}"${held ? ' disabled' : ''}></button>${on ? 'Enabled' : held ? (notHere(m) ? 'Disabled: not for this machine' : now ? 'Disabled: not met now' : 'Disabled: not valid') : 'Disabled'}</label>`;
    // 0.10.2 (the user: "all plugins need a hide switch next to enable for the dock on the right"); 0.10.3 (the user: "the
    // dock hidden visible switch literally needs to say hidden (not lit) and visible (lit)"; "just hidden / visible"): lit,
    // its icon is on the right once the plugin is active; not lit, hidden while the plugin is as it was
    const hide = `<label class="switch-row" title="Hidden: its icon is not on the right, the plugin still works as before"><button type="button" class="switch" role="switch" aria-checked="${!m.hidden}" aria-label="${m.hidden ? 'Hidden' : 'Visible'}" data-hide="${esc(m.name)}"></button>${m.hidden ? 'Hidden' : 'Visible'}</label>`;
    return `<span class="switches">${enable}${hide}</span>`;
  }

  // a job's terminal panel: what an install or an update prints, as it comes (the user: "after the install is run a
  // terminal pops up in the plugin and shows the install progress")
  function jobState(j) {
    if (j.unread) return 'not followed here';  // 0.42.2: its lines were refused this page (no one signed in)
    if (j.running) return j.cancelling ? 'cancelling…' : 'running…';  // 0.31.0: asked to stop, said until it has ended
    if (j.cancelled && !j.ok) return 'cancelled';  // ended by it (one that ended well all the same is done)
    return j.ok ? 'done' : j.ok === false ? 'ended with a failure' : '';
  }
  // 0.31.0, a job's Cancel (a model's download runs for a long time, and until now a job ran to its end whatever the
  // page did): a button in the panel's head, shown only while a job runs that the platform says can be cancelled
  // (`cancels`: one of the hooks its plugin names in CANCEL_HOOKS), disabled once it is asked to stop. One click, no
  // dialog: what the job had done is its plugin's to keep for the next try. A platform before 0.31.0 has no route for
  // it and never says `cancels`: no button shows there
  const cancelButton = (m, j) => `<button type="button" class="job-cancel" data-machine="${esc(m.name)}"`
    + `${j.cancels && j.running ? '' : ' hidden'}${j.cancelling ? ' disabled' : ''}>Cancel</button>`;
  function syncJob(name) {  // the panel's head as the job is now, set in place: its state's words and its Cancel
    const j = jobs[name], head = document.querySelector(`[data-panel="job-${CSS.escape(name)}"] .term-head`);
    if (!j || !head) return;
    const state = head.querySelector('.state'), b = head.querySelector('button.job-cancel');
    if (state) state.textContent = jobState(j);
    if (!b) return;
    const had = document.activeElement === b;
    b.hidden = !(j.cancels && j.running);
    b.disabled = !!j.cancelling;
    // the focus it had goes to the job's lines, where its end is said: never lost with a button that is gone
    const lines = had && (b.hidden || b.disabled) ? $(`job-term-${name}`) : null;
    if (lines) lines.focus({ preventScroll: true });
  }
  function jobTitle(m, j) {
    // a hook asked as a job (0.19.0): its confirmation's words; picked up after a reload, by the hook's name
    if (!['setup', 'update'].includes(j.action)) return j.what || `${m.title}: ${j.action === 'hook' ? 'a job' : j.action}`;
    const what = (j.action === 'update' && j.what) || (checks[m.name] && checks[m.name].data && checks[m.name].data.distribution) || m.title;
    return j.action === 'update' ? `Updating ${what}'s packages` : PREPARING.includes((j.steps || [])[0]) && j.steps.length === 1
      ? `${m.title}: ${j.steps[0]}` : `Installing ${what}`;
  }
  function setupLog(m) {
    const j = jobs[m.name];
    if (j && j.open) {
      return `<div class="term-panel" data-panel="job-${esc(m.name)}"><div class="term-head"><span>${esc(jobTitle(m, j))}</span>`
        + `<span class="muted small state">${esc(jobState(j))}</span>${cancelButton(m, j)}`
        + `<button type="button" class="term-hide" data-machine="${esc(m.name)}" `
        + `aria-label="Hide the panel (the job goes on)">×</button></div><pre class="term" id="job-term-${esc(m.name)}" tabindex="0"></pre></div>`;
    }
    return (m.steps || []).length ? '<h4>Setup log</h4><div class="muted small">Nothing run here yet: a step\'s output shows in a terminal panel as it runs.</div>' : '';
  }

  // a plugin's check of this PC for what it installs, its Install (locked until every criterion is met), its packages'
  // update and its login terminal once installed
  function installHtml(m) {
    if (!hasHook(m, 'check')) return '';
    const c = checks[m.name], busy = m.setup && m.setup.running || (jobs[m.name] && jobs[m.name].running);
    const what = m.title.replace(/^WSL /, '');
    const again = `<button type="button" class="recheck" data-machine="${esc(m.name)}">Check again</button>`;
    // a terminal open stays while the check is asked again (0.17.0: the keyboard typing into it stays up)
    if (!c || c.loading) return `<h4>This PC for ${esc(what)}</h4><div class="muted small">Checking this PC…</div>${shellPanel(m)}`;
    if (c.error) return `<h4>This PC for ${esc(what)}</h4><p class="error">${esc(c.error)}</p>${again}${shellPanel(m)}`;
    const d = c.data;
    const items = d.criteria.map((x) => `<li class="${x.ok ? 'met' : 'unmet'}"><span class="mark" aria-hidden="true">${x.ok ? '✓' : '✗'}</span>`
      + `<span class="what"><span>${esc(x.title)}<span class="sr-only">: ${x.ok ? 'met' : 'not met'}</span></span><span class="sub">${esc(x.detail)}</span></span></li>`).join('');
    const install = d.installed ? '' : `<button type="button" class="install accent" data-machine="${esc(m.name)}" ${d.ready && !busy ? '' : 'disabled'}>Install ${esc(d.distribution || what)}</button>`;
    // a plugin with installs to choose from: its Terminal (0.13.0) and Update packages (0.14.0) are tasks of the one chosen
    const tools = !d.installed || shellInto(m) ? '' : `<button type="button" class="update" data-machine="${esc(m.name)}" ${busy ? 'disabled' : ''}>Update packages</button>`
      + shellButton(m);
    const said = d.installed ? `${d.distribution} is installed` : d.ready ? (busy ? 'Installing…' : 'Every criterion is met: the install is unlocked.') : `Locked: ${d.why}`;
    return `<h4>This PC for ${esc(what)}</h4><ul class="criteria">${items}</ul>`
      + `<div class="row install-row">${install}${tools}${again}<span class="muted small">${esc(said)}</span></div>${shellPanel(m)}`;
  }

  // the terminal's button: into the install chosen (0.12.0, status.terminalInto: the user, "select which one to terminal
  // in to"; "basically a selector for different installs"), Show when the one open is into it already
  const shellInto = (m) => (m.status && m.status.terminalInto) || '';
  function shellButton(m, title, b) {
    if (!hasHook(m, 'terminal')) return '';
    const into = shellInto(m), sh = shells[m.name], same = sh && (!into || !sh.into || sh.into === into);
    return `<button type="button" class="shell-open" data-machine="${esc(m.name)}"${b && b.disabled ? ' disabled' : ''}${b && b.note ? ` title="${esc(b.note)}"` : ''}>`
      + `${esc(same ? 'Show the terminal' : title || (into ? `Open a terminal in ${into}` : 'Open a terminal'))}</button>${offWhy(b)}`;
  }

  // A login terminal's panel (0.17.0): one element per terminal, kept alive across the page's redraws (the page draws a slot
  // where it goes, and drawData draws the pane anew around it), so a redraw never closes the on-screen keyboard nor drops a
  // word being typed. Under its lines, on a touch screen, the keys a phone's keyboard lacks: Esc, Tab, Ctrl (held for the
  // next key), the arrows, ^C, ^D and Paste.
  const shellPanel = (m) => (shells[m.name] ? `<div class="term-slot" data-shell-slot="${esc(m.name)}"></div>` : '');
  // how to type into it: a mouse's words as before, a finger's added on a touch screen, a phone's or a tablet's alone where
  // a finger is the only pointer (platform.css: a computer with a touch screen beside its mouse shows both)
  const HOW_TO_TYPE = '<span class="how-mouse">click, then type; Ctrl+Shift+C copies</span><span class="how-touch touch-only">tap, then type; press and hold to copy</span>';
  const TERM_KEYS = [['Escape', 'Esc', 'Escape'], ['Tab', 'Tab', 'Tab'], ['Ctrl', 'Ctrl', 'Control, held for the next key'],
    ['ArrowUp', '↑', 'Up'], ['ArrowDown', '↓', 'Down'], ['ArrowLeft', '←', 'Left'], ['ArrowRight', '→', 'Right'],
    ['^C', '^C', 'Control C: interrupt'], ['^D', '^D', 'Control D: end of input'], ['Paste', 'Paste', 'Paste what is copied']];
  function shellPanelEl(name) {  // made once, its words kept current
    const sh = shells[name];
    if (!sh) return null;
    if (!sh.panel) {
      const n = esc(name), wrap = document.createElement('div');
      wrap.innerHTML = `<div class="term-panel shell" data-panel="shell-${n}" data-touch-own><div class="term-head"><span class="term-title"></span>`
        + `<span class="muted small state"></span><button type="button" class="shell-close" data-machine="${n}" aria-label="Close the terminal">×</button></div>`
        + `<pre class="term interactive" id="shell-term-${n}" data-machine="${n}" aria-hidden="true"></pre>`
        + `<div class="term-keys touch-only" role="toolbar" aria-label="Keys a phone's keyboard lacks">`
        + TERM_KEYS.map(([k, text, words]) => `<button type="button" tabindex="-1" data-term-key="${k}" data-machine="${n}" aria-label="${words}"`
          + `${k === 'Ctrl' ? ' aria-pressed="false"' : ''}>${text}</button>`).join('')
        + '<span class="term-said" role="status"></span></div>'
        + `<textarea class="term-input" id="shell-in-${n}" data-machine="${n}" rows="1" ${kb('terminal')}></textarea>`
        + '<span class="term-composing" aria-hidden="true" hidden></span></div>';
      sh.panel = wrap.firstElementChild;
      keepBox(sh.panel.querySelector('textarea.term-input'));
      sh.panel.querySelector('pre.term').addEventListener('click', tapTerminal);  // on the lines themselves: Safari makes a click of a tap there only so
    }
    syncShellPanel(name);
    return sh.panel;
  }
  function syncShellPanel(name) {  // its words as the terminal is now: its title, how to type into it, or that it ended
    const sh = shells[name], p = sh && sh.panel;
    if (!p) return;
    p.querySelector('.term-title').textContent = sh.title || 'Terminal';
    const state = p.querySelector('.term-head .state'), alive = String(!!sh.alive);
    if (state.dataset.alive !== alive) { state.dataset.alive = alive; state.innerHTML = sh.alive ? HOW_TO_TYPE : 'ended'; }
    p.querySelector('textarea.term-input').setAttribute('aria-label', `Type into ${sh.title || 'the terminal'}`);
    p.querySelector('.term-keys').hidden = !sh.alive;
  }

  // one picked before its answer is in (0.21.0): who it is, and that it is being asked; its page once it has answered
  const pendingData = (p) => `<div class="data-head"><h2>${esc(p.title)}</h2></div><div class="muted small">${esc(p.about || '')}</div><p class="error" id="err-${esc(p.name)}"></p>
    <p class="muted loading-words" role="status">Loading: ${esc(p.title)} is being asked for its status. Its page shows here as soon as it answers.</p>`;
  const pendingSide = (p, ic) => `<h3>${icon(p.icon || ic, 20)} ${esc(p.title)} ${chipOf(p)}</h3><div class="muted small">${esc(p.name)}${p.version ? ` · ${esc(p.version)}` : ''}</div><p class="summary">loading…</p>`;

  function pluginData(m) {
    if (pending(m)) return pendingData(m);
    const head = `<div class="data-head"><h2>${esc(m.title)}</h2>${tabsRow(m)}${switchRow(m)}</div><div class="muted small">${esc(m.about)}</div><p class="error" id="err-${esc(m.name)}"></p>`;
    if (tabOf(m) === 'external') return head + apiCard(m);  // its External API tab (0.22.0's API), whatever its state
    if (tabOf(m) === 'internal') return head + internalCard(m);  // 0.32.0: its Internal API tab, whatever its state
    const own = ownTabOf(m);  // 0.27.0: one of its own tabs, the page its hook answers (asked while it is shown)
    if (own) return head + tabFrame(m, own);
    if (userOff(m)) return `${head}${settingsButton(m)}<p class="muted">Disabled: the platform asks it nothing, it runs nothing here, and its icon is out of the tray. The switch enables it again.</p>`;
    const logged = (m.steps || []).length || m.setup;
    if (notHere(m)) {
      // 0.19.1 (the user: "the administration plugins don't seem to work right especially linux which doesn't say anything
      // about startup"): what it would do where it applies, in its own tables (the Linux admin plugin's sections, the unit it
      // installs at boot), read only: a plugin not valid here is asked nothing, so no button is drawn
      return `${head}<p class="muted">Not for this machine: ${esc(whyOf(m))}. It stays disabled here; no setup is offered, since none can make it valid on this machine.</p>`
        + needsTable(m) + `<div id="tables-${esc(m.name)}">${statTables(m)}</div>` + (m.setup || jobs[m.name] ? setupLog(m) : '');
    }
    if (unmetNow(m)) {  // 0.40.0: a need of the moment: asked nothing until it is met, each unmet one with what would meet it
      return `${head}<p class="muted">Not met now: ${esc(whyOf(m))}. It is asked again once its needs are met.</p>`
        + needsTable(m) + (m.setup || jobs[m.name] ? setupLog(m) : '');
    }
    if (invalid(m)) {
      // 0.29.0 (the user: "still need linux firewall"): its own tables too, read only, as one not for this machine has
      // them: what it needs before it is valid (the Linux firewall's root for its read and a firewall tool; inside WSL,
      // what WSL changes), said where it is read
      return `${head}${settingsButton(m)}<p class="muted">Disabled while it is not valid: ${esc(whyOf(m))}. ${(m.settings || []).length ? 'Its settings, above, can make it valid. '
        : hasHook(m, 'check') ? 'Its install, below, can make it valid. '
        : (m.steps || []).length ? 'Its setup, on the right, can make it valid. ' : ''}It is enabled again by itself once it is valid.</p>`
        + `<div id="tables-${esc(m.name)}">${statTables(m)}</div>` + installHtml(m) + (logged || jobs[m.name] ? setupLog(m) : '');
    }
    drawnPaths[m.name] = pathsHtml(m);
    return head + settingsButton(m) + actionsHtml(m) + optionsHtml(m) + chartsBlock(m) + installHtml(m) + `<div id="paths-${esc(m.name)}">${drawnPaths[m.name]}</div>`
      + `<div id="tables-${esc(m.name)}">${tables(m)}${statTables(m)}</div>` + (logged || jobs[m.name] ? setupLog(m) : '');
  }

  // 0.40.0: a plugin's needs on its Main: the library's table (needs.js), else its unmet ones plainly, each with its words
  function needsTable(m) {
    const n = needsOf(m);
    if (!n) return '';
    if (ND()) return `<div class="plugin-needs">${ND().table(n)}</div>`;
    const rows = (Array.isArray(n.rows) ? n.rows : []).filter((r) => r && r.state === 'unmet');
    return `<ul class="needs-list">${rows.map((r) => `<li class="${r.sort === 'machine' ? 'nd-cannot' : 'nd-now'}">${esc(r.sort === 'machine' ? 'not for this machine' : 'not met now')}: ${esc(r.said || '')}${r.words ? ` (${esc(r.words)})` : ''}${r.how ? `; ${esc(r.how)}` : ''}</li>`).join('')}</ul>`;
  }

  // 0.40.0: the right column's Needs list: each required one ✓, ✗ or ? with its words, then its parts' and what it
  // prefers; or that it needs nothing, or has not said
  function needsList(m) {
    const n = needsOf(m);
    if (!n) return '';
    const rows = (Array.isArray(n.rows) ? n.rows : []).filter((r) => r && typeof r === 'object');
    const marks = { met: ['✓', 'met'], unmet: ['✗', ''], unknown: ['?', 'not known here'], na: ['–', 'not this system’s'] };
    const li = (r) => {
      const [mark, said] = marks[r.state] || marks.unknown;
      const state = r.state === 'unmet' ? (r.sort === 'machine' ? 'not for this machine' : 'not met now') : said;
      return `<li class="${r.state === 'unmet' ? (r.sort === 'machine' ? 'nd-cannot' : 'nd-now') : `nd-${esc(r.state || 'unknown')}`}"><span class="mark" aria-hidden="true">${mark}</span> `
        + `${esc(r.words || [r.attribute, r.value].filter(Boolean).join(' ') || 'its own check')} <span class="muted">(${esc(state)}${r.state === 'unmet' && r.said ? `: ${esc(r.said)}` : ''}${r.state === 'unmet' && r.how ? `; ${esc(r.how)}` : ''})</span></li>`;
    };
    const group = (title, s) => { const mine = rows.filter((r) => (r.strength || 'required') === s); return mine.length ? `<h5 class="group">${title}</h5><ul class="needs-list">${mine.map(li).join('')}</ul>` : ''; };
    const body = rows.length ? group('It needs', 'required') + group('For its parts', 'part') + group('It prefers', 'preferred')
      : `<div class="small muted">${esc(n.declared === false ? 'It has not said what it needs yet' : 'It needs nothing of this machine')}</div>`;
    return `<h4>Needs</h4>${body}`;
  }

  function assistantData(a) {
    if (pending(a)) return pendingData(a);
    const head = `<div class="data-head"><h2>${esc(a.title)}</h2>${tabsRow(a)}${switchRow(a)}</div><div class="muted small">${esc(a.about)}</div><p class="error" id="err-${esc(a.name)}"></p>`;
    if (tabOf(a) === 'external') return head + apiCard(a);
    if (tabOf(a) === 'internal') return head + internalCard(a);
    const said = userOff(a) ? '<p class="muted">Disabled: the platform does not host it. The switch enables it again.</p>'
      : invalid(a) ? `<p class="muted">Disabled while it is not valid: ${esc(whyOf(a))}. It is enabled again by itself once it is valid.</p>` : '';
    return `${head}${settingsButton(a)}${said}<h4>Where it is set up</h4><div class="small">Its key and account are its settings, above; its plan and model are set on the charts app's Plugins view. The platform hosts it.</div>`;
  }

  // -- a plugin's own tabs (0.27.0; the user, 2026-11-14: "so for the firewall's both are going to get a 'world wide web
  // view' that shows the globe and the routes incoming all traffic, as well as monitoring port traffic stats"; "on top of
  // the monitoring there needs to be a way to 'filter' (another tab) that allows you to monitor send and receive traffic,
  // especially traffic that is out of the ordinary"). While one is shown its hook is asked every `every` seconds (POST
  // api/machines/NAME/ask with no arguments: a read, which the platform notes as one and never logs), one ask at a time,
  // and none while the page is hidden, another view is shown or your account covers the page. What it answers is a page
  // (liminal-libs apps/tabs.py): its title and note, its actions, its globe (the library's liminal-globe.js), its charts
  // (charts.js, their ids the tab's own), its connections with their filters, its tables and its forms, drawn as the Main
  // tab draws them; each part drawn again only when it changed, the globe made once and given each answer. Left (another
  // tab, another plugin, this machine), its timer is cleared, its globe destroyed and what it answered dropped: only the
  // filters chosen are kept while the page lives. --------------------------------------------------------------------------
  const TAB_PARTS = ['head', 'actions', 'globe', 'charts', 'flows', 'tables'];
  const SHOWN_PARTS = ['title', 'note', 'globe', 'flows', 'charts', 'tables', 'actions'];  // a page with none: nothing to show yet
  let tabView = null;  // the tab shown: {key, name, id, hook, every, timer, asking, again, page, error, at (its last answer's
  // time), late (an ask unanswered for long), slow (the timer saying so), drawn, globe, globeEl, globeSpec, globeWay
  // (0.33.0: the hook its globe's layers are loaded through, "" for none)}
  let tabFramed = '';  // what framed the tab drawn last (frameKey): a status that changes it draws the pane anew
  const viewKey = (m, t) => `${m.name}/${t.id}`;
  const viewOf = (m, t) => (tabView && tabView.key === viewKey(m, t) ? tabView : null);
  const tabAsked = (m, t) => !off(m) && (m.asks || []).includes(t.hook);  // the platform may ask its hook now
  const pageOf = (v) => (v && v.page && typeof v.page === 'object' && !Array.isArray(v.page) ? v.page : null);
  const listOf = (x) => (Array.isArray(x) ? x.filter((y) => y && typeof y === 'object') : []);
  const themeNow = () => (document.body && document.body.dataset.theme) || '';
  // Shown only where it is drawn. In the charts app this page is framed (its bound view, ?embedded=1), and a frame hidden
  // there (display:none, once another view is picked) keeps its page "visible", since a framed page's visibility is its top
  // page's: no visibilitychange comes, and a tab's asks would go on unseen, keeping a plugin's watching (a capture) alive. So a
  // tab is asked only while the page is visible and has a size, its frame has boxes in the page round it (read through the
  // same origin the charts front gives it) and its pane is in sight (what an IntersectionObserver last said of it). That is
  // looked at before every ask, again as the page resizes or the observer speaks, and every second while a tab waits for its
  // frame to be drawn again (asking nothing meanwhile)
  let paneSeen = true;  // what the IntersectionObserver last said of the pane (#data): true until it says, and without one
  let unseen = 0;  // the timer looking again while a tab waits for its frame
  const SEEN_AGAIN_MS = 1000;
  function frameShown() {
    if (!(window.innerWidth > 0 && window.innerHeight > 0) || !paneSeen) return false;  // a frame of no size, a pane out of sight
    let f = null;
    try { f = window.frameElement; } catch (e) { f = null; }
    if (!f) return true;  // the page itself, or framed by another origin: its own size and the observer are all it can read
    try {
      if (!f.isConnected || !f.getClientRects().length) return false;  // display:none, on the frame or on what holds it
      const r = f.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    } catch (e) { return true; }
  }
  const pageShown = () => !document.hidden && frameShown();
  const askable = () => pageShown() && !loginOpen;
  function waitShown() {  // a tab paused while the page is visible but not drawn: looked at again every second, asking nothing
    clearTimeout(unseen);
    unseen = 0;
    if (!tabView || document.hidden || loginOpen || frameShown()) return;  // hidden or covered: the page's own events bring it back
    unseen = setTimeout(() => { unseen = 0; if (frameShown()) syncTab(); else waitShown(); }, SEEN_AGAIN_MS);
  }
  const seenAgain = () => { if (tabView) syncTab(); };  // drawn or hidden since: the tab shown paused, or asked again at once
  window.addEventListener('resize', seenAgain);
  if (window.IntersectionObserver) {
    try { new IntersectionObserver((entries) => { paneSeen = entries[entries.length - 1].isIntersecting; seenAgain(); }).observe(data); }
    catch (e) { paneSeen = true; }
  }
  function tabOn(name) {  // a plugin's own tab shown now, with what it holds: {m, t, v}; null when none is
    const m = st && st.machines[name], t = m && selected() === name ? ownTabOf(m) : null, v = t ? viewOf(m, t) : null;
    return v ? { m, t, v } : null;
  }
  const frameKey = (m, t) => JSON.stringify([m.name, m.title, m.about, m.enabled, m.hidden, m.state, m.valid, whyOf(m), notHere(m),
    tabsOf(m).map((x) => [x.id, x.title(m)]), t.id, t.hook, tabAsked(m, t)]);
  // the tab's state in words: asked for the first time; an answer late (an ask is never given up: its hook would be asked again
  // while the platform still runs it, in a thread of its own each time); what is shown, when an ask failed, from its last answer
  const lateAfter = (v) => Math.max(10, 3 * v.every) * 1000;  // an ask unanswered this long is said to be late
  const clockAt = (ms) => new Date(ms).toLocaleTimeString();  // a time in ms (Connections' clockOf takes seconds)
  function saidOf(m, t, v) {
    const what = `${m.title} for its ${t.title(m)}`;
    if (v && v.late) {
      return `Still asking ${what}: no answer in over ${lasted(lateAfter(v) / 1000)}`
        + `${pageOf(v) && v.at ? `; what is shown is from ${clockAt(v.at)}` : ''}. It is asked again once it answers.`;
    }
    if (!v || (!pageOf(v) && !v.error)) return `Asking ${what}…`;
    return v.error && pageOf(v) && v.at ? `What is shown is from ${clockAt(v.at)}, its last answer.` : '';
  }

  function tabFrame(m, t) {  // the tab's place on the plugin's page: why it is not asked, or its parts (empty until it answers)
    const n = esc(m.name), title = esc(t.title(m));
    tabFramed = frameKey(m, t);
    if (userOff(m)) return `<p class="muted">Disabled: the platform asks it nothing, so its ${title} is not asked either. The switch enables it again.</p>`;
    if (notHere(m)) return `<p class="muted">Not for this machine: ${esc(whyOf(m))}. Its ${title} is not asked here.</p>`;
    if (invalid(m)) return `<p class="muted">Disabled while it is not valid: ${esc(whyOf(m))}. Its ${title} is asked once it is valid; its Main tab says what makes it so.</p>`;
    if (!tabAsked(m, t)) return `<p class="muted">The platform may not ask ${esc(m.title)} for ${esc(t.hook)}, the hook of its ${title}: nothing to show.</p>`;
    const v = viewOf(m, t), page = pageOf(v);
    if (v) v.drawn = {};
    // its parts move with every answer: out of the polite announcements of the page's main area (index.html), as Connections'
    // moving parts are; the line saying the tab's state, its error and the connections' count are what speak
    const parts = TAB_PARTS.map((part) => {
      const html = page ? partOf(m, t, v, part) : '';
      if (v) v.drawn[part] = html;
      return `<div class="tab-part" id="tab-${part}-${n}" aria-live="off">${html}</div>`;
    }).join('');
    return `<section class="tab-page" id="tab-page-${n}" data-tab="${esc(t.id)}" aria-label="${title}">`
      + `<p class="muted small tab-said" id="tab-said-${n}" role="status">${esc(saidOf(m, t, v))}</p>`
      + `<p class="error" id="tab-error-${n}">${esc((v && v.error) || '')}</p>${parts}</section>`
      + (jobs[m.name] && jobs[m.name].open ? setupLog(m) : '');  // a job one of its forms started: its lines as they come
  }

  function partOf(m, t, v, part) {  // one part of the page the tab's hook answered, as HTML (the globe: its slot)
    const p = pageOf(v) || {};
    try {
      return part === 'head' ? tabHead(m, t, p) : part === 'actions' ? actionsHtml(pagePlugin(m, p)) : part === 'globe' ? globeSlot(m, p)
        : part === 'charts' ? tabChartsHtml(m, t, p) : part === 'flows' ? flowsHtml(m, t, v) : part === 'tables' ? statTables(pagePlugin(m, p)) : '';
    } catch (e) {  // a part it cannot draw: said in its place, the rest drawn
      return `<p class="error">Its ${esc(part)} could not be drawn: ${esc(e.message)}</p>`;
    }
  }
  function tabHead(m, t, p) {
    const empty = !SHOWN_PARTS.some((k) => p[k] !== undefined && p[k] !== null && p[k] !== '' && !(Array.isArray(p[k]) && !p[k].length));
    return (p.title ? `<h3 class="tab-title">${esc(p.title)}</h3>` : '') + (p.note ? `<p class="muted small note">${esc(p.note)}</p>` : '')
      + (empty ? `<p class="muted">${esc(m.title)} has nothing to show in its ${esc(t.title(m))} yet.</p>` : '');
  }
  // the page's tables (their own choices, buttons and search boxes with them), forms and actions, in a status's shapes:
  // drawn by the Main tab's drawers (statTables, actionsHtml, formsOf), given the plugin with them as its status. A table
  // they cannot draw (one without columns) is left out, and so is a plain table's row that is not a list of cells
  function pageTables(p) {
    return listOf(p.tables).filter((t) => Array.isArray(t.columns)).map((t) => {
      if (Array.isArray(t.groups) || t.select) return t;
      const rows = Array.isArray(t.rows) ? t.rows : [], details = Array.isArray(t.details) ? t.details : [];
      const kept = rows.map((r, i) => [r, details[i] || null]).filter(([r]) => Array.isArray(r));  // 0.39.2: each row's details with it
      return { ...t, rows: kept.map(([r]) => r), details: kept.map(([, d]) => d) };
    });
  }
  const pagePlugin = (m, p) => ({ ...m, status: { tables: pageTables(p), forms: listOf(p.forms), actions: listOf(p.actions) } });

  // its globe (page.globe: what liminal-globe.js draws): made once, into an element of its own kept across the pane's
  // redraws (a slot drawn where it goes, as a terminal's), given each answer; destroyed when the tab is left
  const globeSlot = (m, p) => (!p.globe || typeof p.globe !== 'object' ? ''
    : window.LiminalGlobe ? `<div class="tab-globe-slot" data-globe-slot="${esc(m.name)}"></div>`
      : '<p class="muted small">The globe is drawn by the library\'s liminal-globe.js, which this page could not load.</p>');
  // 0.33.0 (the user, 2026-11-16: the firewall globe should "have all the backbones,ibones, major internet
  // infrastructure, (as many as possible) datacenter locations"): the globe's way to a layer's geometry
  // (liminal-libs 1.65.0's globe asks it once a layer's version, while the layer is on and drawn): the spec's
  // layer_hook (the firewalls' world_layer, a read: files on this machine), asked through the platform with the
  // layer's id, its answer the geometry and a refusal the plugin's own words. None where the spec names no hook or the
  // platform may not ask the plugin for it: the globe then keeps its layers off and says why. An older globe ignores it.
  // 0.41.0 (liminal-libs 1.104.0's globe, now the World Wide Web plugin's tab): the globe asks a layer's whole coarse copy
  // with {zoom} and, past 6x where the spec says layer_area, the view's area with {area: [w, s, e, n], zoom}; passed on
  // as the hook's second and third arguments (world_layer(layer, area, zoom); null read as not given). The globe asks
  // by area only of a loader that declares both its parameters (load.length 2): no default value or rest on `more`
  const layerLoader = (m, spec) => {
    const hook = typeof spec.layer_hook === 'string' ? spec.layer_hook : '', name = m.name;
    return hook && (m.asks || []).includes(hook)
      ? (id, more) => api('POST', `api/machines/${enc(name)}/ask`, { hook, args: more && typeof more === 'object'
        ? [String(id), Array.isArray(more.area) ? more.area.slice(0, 4).map(Number) : null,
          Number.isFinite(more.zoom) ? more.zoom : null]
        : [String(id)] })
        .then((out) => (out ? out.answer : null), (e) => { throw new Error(refusalWords(e)); })
      : null;
  };
  // 0.41.0 (liminal-libs 1.104.0, Monday list item 32): the globe's way to the satellites' places, the spec's sky.hook
  // (the World Wide Web plugin's world_sky, a read), asked through the platform with the moment shown (seconds since
  // 1970); none where the spec names no sky or the platform may not ask it: the globe then draws nothing of the sky
  const skyLoader = (m, spec) => {
    const hook = spec.sky && typeof spec.sky.hook === 'string' ? spec.sky.hook : '', name = m.name;
    return hook && (m.asks || []).includes(hook)
      ? (t) => api('POST', `api/machines/${enc(name)}/ask`, { hook, args: [Number(t)] })
        .then((out) => (out ? out.answer : null), (e) => { throw new Error(refusalWords(e)); })
      : null;
  };
  function placeGlobe(on) {
    const { m, v } = on, p = pageOf(v) || {}, box = $(`tab-globe-${m.name}`);
    const spec = p.globe && typeof p.globe === 'object' && window.LiminalGlobe ? p.globe : null;
    if (!spec) {
      dropGlobe(v);
      const html = globeSlot(m, p);
      if (box && v.drawn.globe !== html) box.innerHTML = html;
      v.drawn.globe = html;
      return;
    }
    if (!box) return;  // its place not drawn: never drawn into an element off the page
    // 0.33.0: its layers' switches remembered in this browser under the plugin's name and the tab's, and their loader
    // given again (drawn into the same element: the same globe, updated in place) when the way to them changed since
    // (a platform started again on a library whose firewalls name one, the page left open meanwhile). The library's
    // draw takes a new loader but keeps the one it has when given none, so a globe whose way is gone is made anew
    // 0.41.0: and the sky's loader beside the layers', each a part of the way (either gone: the globe made anew)
    const load = layerLoader(m, spec), sky = skyLoader(m, spec);
    const way = load || sky ? `${load ? spec.layer_hook : ''}|${sky ? spec.sky.hook : ''}` : '';
    const [wasLoad = '', wasSky = ''] = String(v.globeWay || '').split('|');
    if (v.globe && ((wasLoad && !load) || (wasSky && !sky))) dropGlobe(v);  // its way gone: made anew, with none
    if (!v.globeEl) { v.globeEl = document.createElement('div'); v.globeEl.className = 'tab-globe'; }
    const slot = box && box.querySelector('[data-globe-slot]');
    if (slot) slot.replaceWith(v.globeEl);
    else if (box && v.globeEl.parentNode !== box) { box.textContent = ''; box.appendChild(v.globeEl); }
    if (!v.globe || v.globeWay !== way) {
      v.globe = window.LiminalGlobe.draw(v.globeEl, spec, { theme: themeNow(), key: `${m.name}/${v.id}`, load, sky,
        onPick: (item) => globePicked(item) });  // 0.39.2: a place, home, a router or a feature told in the right-hand menu
      v.globeWay = way;
    } else if (v.globeSpec !== spec) v.globe.update(spec, { load, sky });  // 0.41.0: an older globe takes the spec alone
    v.globeSpec = spec;
    v.drawn.globe = 'drawn';
  }
  // the globe's pick: told in the panel, sharing the one pick with the tables' rows (one or none); its own let go: the
  // panel's too, when it was the globe's
  function globePicked(item) {
    if (!sidePanel) return;
    if (item) sidePanel.pick(window.LiminalGlobe.describe ? window.LiminalGlobe.describe(item) : item);
    else if (sidePanel.picked && String(sidePanel.picked.key).startsWith('globe:')) sidePanel.unpick();
  }
  function dropGlobe(v) {
    if (v.globe) { try { v.globe.destroy(); } catch (e) { /* gone with its element */ } }
    if (v.globeEl) v.globeEl.remove();
    v.globe = null;
    v.globeEl = null;
    v.globeSpec = null;
    v.globeWay = '';
  }

  // its charts (page.charts: a LiminalCharts spec, {span, t, charts}, as a status's, or a list of them): each apart from
  // the Main tab's (charts.js keys a chart by its id: here the tab's), in place when they are the same charts
  const specsOf = (p) => (Array.isArray(p.charts) ? p.charts : p.charts ? [p.charts] : [])
    .filter((s) => s && typeof s === 'object' && Array.isArray(s.charts) && s.charts.length).slice(0, 12);
  const chartsId = (m, t, i) => `${t.id}-${m.name}-${i}`;
  // charts.js keeps every chart it is given (its samples, for its redraws, its tooltip and its keys) until it is told to forget
  // it, and a tab's charts may be keyed by what changes from answer to answer (a port, a peer): they would pile up while the
  // page lives. So the tab's charts drawn before are let go whenever they are drawn whole, and when the tab is left (by a
  // library without forget: kept, as before)
  const forgetTabCharts = (name, id) => { if (Charts && typeof Charts.forget === 'function') Charts.forget(`${id}-${name}-`); };
  const tabChartsHtml = (m, t, p) => {
    forgetTabCharts(m.name, t.id);
    return specsOf(p).map((s, i) => `<div class="charts" data-spec="${i}">${Charts.cards(s, { id: chartsId(m, t, i) })}</div>`).join('');
  };
  function drawTabCharts(on, box) {
    const { m, t } = on, p = pageOf(on.v) || {}, specs = specsOf(p), groups = [...box.children].filter((c) => c.matches('.charts[data-spec]'));
    if (specs.length && specs.length === groups.length && specs.every((s, i) => Charts.update(groups[i], s, { id: chartsId(m, t, i) }))) return;
    if (!specs.length && !groups.length) return;
    box.innerHTML = tabChartsHtml(m, t, p);
    Charts.draw(data);
  }

  // its connections (page.flows: {title, columns, rows, filters, note, empty}; the user, 2026-11-14: "the filter allows
  // (uses ebpf) tracking one off connections"; "classifying traffic as potential advert/monitoring sites that track users,
  // etc"): a table with its filters (the direction, flagged only, the labels' kinds, a search), the flagged rows first,
  // each flag and each label a chip with its words (a flag's are the plugin's: unusual for this machine while Liminal was
  // watching, never a verdict). The filters start as the page says (filters: the directions and the kinds offered, flagged
  // only, the search) and are kept per tab while the page lives; the rows are drawn again with each answer and each
  // choice, the filters only when what they offer changes, so a search being typed goes on
  const FLOW_COLUMNS = { time: 'Time', dir: 'Direction', proto: 'Protocol', local: 'Local', remote: 'Remote', name: 'Name',
    program: 'Program', labels: 'Labels', flags: 'Flags', bytes: 'Bytes', packets: 'Packets', duration: 'Duration',
    since: 'Since' };
  const FLOW_NUM = new Set(['bytes', 'packets', 'duration']);
  const FLOW_SHOWN = ['time', 'dir', 'remote', 'name', 'program', 'labels', 'flags', 'bytes'];  // when the page names no columns
  // a direction's word, from the page's own three alone (a Map: a row's "constructor" or "__proto__" is no direction), and a
  // row's or a column's own value alone, never one an object inherits
  const DIRS = new Map([['in', 'In'], ['out', 'Out'], ['local', 'Local']]);
  const dirWord = (d) => (typeof d === 'string' ? DIRS.get(d) : undefined);
  const ownOf = (o, k) => (o && typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);
  const MAX_FLOWS = 400;  // rows drawn at once: the count says how many more match
  const MAX_FLOWS_READ = 5000;  // rows of one answer looked at
  const flowFilters = {};  // `${plugin}/${tab}` -> {dir, flagged, kinds: Set, search}: what is chosen, while the page lives
  const flowsOf = (p) => (p && p.flows && typeof p.flows === 'object' && !Array.isArray(p.flows) ? p.flows : null);
  const flowRows = (f) => listOf(Array.isArray(f.rows) ? f.rows.slice(0, MAX_FLOWS_READ) : []);
  const flagsOf = (r) => listOf(r.flags);
  // 0.33.0 (B-critique M13): "Flagged only" is drawn only where the page's filters name it (`flagged`, the Filter
  // tab's): a table that flags nothing (the firewalls' Netstat) gets no switch that would only empty it, nor holds one
  const flaggable = (f) => !!f.filters && typeof f.filters === 'object' && ownOf(f.filters, 'flagged') !== undefined;
  const labelsOf = (r) => listOf(r.labels).filter((l) => typeof l.kind === 'string' && l.kind);
  function flowColumns(f) {  // {key, title, num}: the page's own (a key, or {key, title, num}), else the usual ones
    const given = (Array.isArray(f.columns) ? f.columns : []).map((c) => (typeof c === 'string' ? { key: c } : c && typeof c.key === 'string' ? c : null)).filter(Boolean);
    return (given.length ? given : FLOW_SHOWN.map((key) => ({ key }))).slice(0, 16)
      .map((c) => ({ key: c.key, title: String(c.title || ownOf(FLOW_COLUMNS, c.key) || c.key), num: c.num !== undefined ? !!c.num : FLOW_NUM.has(c.key) }));
  }
  function filterOf(key, f) {  // what is chosen for a tab's connections: the page's first word, until the user's
    if (!flowFilters[key]) {
      const given = f.filters && typeof f.filters === 'object' ? f.filters : {};
      flowFilters[key] = { dir: '', flagged: given.flagged === true, kinds: new Set(), search: typeof given.search === 'string' ? given.search : '' };
    }
    if (!flaggable(f)) flowFilters[key].flagged = false;  // its switch not drawn now: nothing it held filters the rows
    return flowFilters[key];
  }
  function dirsOf(f, x) {  // the directions offered: the page's, else in and out; the one chosen stays offered
    const given = f.filters && Array.isArray(f.filters.dir) ? f.filters.dir.filter((d) => dirWord(d)) : [];
    return [...new Set([...(given.length ? given : ['in', 'out']), ...(x.dir ? [x.dir] : [])])];
  }
  function kindsOf(f, rows, x) {  // the labels' kinds offered: the page's, else those its rows carry (the most first); those chosen stay offered
    const given = f.filters && Array.isArray(f.filters.labels) ? f.filters.labels.filter((k) => typeof k === 'string' && k) : [];
    let kinds = given;
    if (!given.length) {
      const n = new Map();
      rows.forEach((r) => labelsOf(r).forEach((l) => n.set(l.kind, (n.get(l.kind) || 0) + 1)));
      kinds = [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k]) => k);
    }
    return [...new Set([...kinds.slice(0, 16), ...x.kinds])];
  }
  const flowText = (r) => [r.remote, r.local, r.name, r.program, r.proto, r.dir, ...labelsOf(r).flatMap((l) => [l.kind, l.company, l.source]),
    ...flagsOf(r).flatMap((g) => [g.id, g.words])].filter((s) => s !== undefined && s !== null && s !== '').join(' ').toLowerCase();
  function flowsMatching(rows, x) {  // the rows the filters let through, the flagged first (each in the plugin's order)
    const words = x.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const kept = rows.filter((r) => (!x.dir || r.dir === x.dir) && (!x.flagged || flagsOf(r).length > 0)
      && (!x.kinds.size || labelsOf(r).some((l) => x.kinds.has(l.kind))) && (!words.length || words.every((w) => flowText(r).includes(w))));
    return [...kept.filter((r) => flagsOf(r).length), ...kept.filter((r) => !flagsOf(r).length)];
  }
  const wordsOf = (id) => String(id ?? '').replace(/[-_]+/g, ' ').trim();
  function momentOf(v) {  // a row's time (epoch seconds or milliseconds, or ISO) as a Date; null when it says none
    const ms = typeof v === 'number' ? (v > 1e12 ? v : v * 1000) : typeof v === 'string' && v ? Date.parse(v) : NaN;
    const d = new Date(Number.isFinite(ms) ? ms : NaN);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  function flowTime(v) {  // a time as this browser's clock says it, the whole of it in its tooltip
    const d = momentOf(v);
    if (!d) return esc(v ?? '');  // not a time this browser can say: as it came
    return `<time datetime="${esc(d.toISOString())}" title="${esc(d.toLocaleString())}">${esc(d.toLocaleTimeString())}</time>`;
  }
  // 0.33.0 (B-critique M13): since when, in the words the plugin sends (liminal-libs 1.65.0's Netstat: the time of day
  // when it is today, else with its date, "14 Nov 14:03"), drawn as sent; the whole moment in its tooltip where the
  // row's own time says it
  function flowSince(r, v) {
    const words = v === undefined || v === null ? '' : String(typeof v === 'object' ? (v.text ?? '') : v);
    const d = words ? momentOf(ownOf(r, 'time')) : null;
    if (!d) return esc(words);
    return `<time datetime="${esc(d.toISOString())}" title="${esc(d.toLocaleString())}">${esc(words)}</time>`;
  }
  function lasted(v) {  // a duration in words (0.33.0: past a day its days and hours, "3 d 0 h", as the library's own)
    const s = Number(v);
    if (v === null || v === undefined || v === '' || !Number.isFinite(s) || s < 0) return '–';
    if (s >= 86400) return `${Math.floor(s / 86400).toLocaleString()} d ${Math.floor((s % 86400) / 3600)} h`;
    return s < 1 ? 'under 1 s' : s < 90 ? `${Math.round(s)} s` : s < 5400 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1)} h`;
  }
  // a flag: its id in words on the chip, the plugin's words in its tooltip, to a screen reader and, on a touch screen, under it
  const flagChip = (g) => `<span class="chip flow-flag" title="${esc(g.words || '')}">${esc(wordsOf(g.id) || 'flagged')}</span>`
    + (g.words ? `<span class="sr-only">: ${esc(g.words)}.</span>` : '');
  // a label: its kind and the company the list names on the chip, the list it is from in its tooltip and to a screen reader
  const labelChip = (l) => {
    const from = l.source ? `listed in ${l.source}` : '';
    return `<span class="chip flow-label" title="${esc(from)}">${esc(l.kind)}${l.company ? ` · ${esc(l.company)}` : ''}</span>`
      + (from ? `<span class="sr-only"> (${esc(from)})</span>` : '');
  };
  function flowCell(r, c) {
    const v = ownOf(r, c.key), none = v === undefined || v === null || v === '';
    if (c.key === 'time') return flowTime(v);
    if (c.key === 'since') return flowSince(r, v);
    if (c.key === 'dir') {
      const w = dirWord(v);
      return w ? `<span class="flow-arrow" aria-hidden="true">${v === 'in' ? '↓' : v === 'out' ? '↑' : '↔'}</span> ${w.toLowerCase()}` : esc(v ?? '');
    }
    if (c.key === 'labels') return labelsOf(r).map(labelChip).join('') || '<span class="muted">–</span>';
    if (c.key === 'flags') {
      const flags = flagsOf(r), said = flags.map((g) => g.words).filter(Boolean).join('; ');
      return flags.map(flagChip).join('') + (said ? `<div class="sub flow-words touch-only" aria-hidden="true">${esc(said)}</div>` : '');
    }
    if (c.key === 'bytes') return none ? '–' : esc(Charts.bytes(Number(v)));
    if (c.key === 'duration') return esc(lasted(v));
    if (typeof v === 'number') return esc(v.toLocaleString());
    return esc(v && typeof v === 'object' ? (v.text ?? '') : (v ?? ''));
  }
  function flowParts(m, t, f, x) {  // the connections' parts: their head, the directions, the kinds, the rows and their count
    const rows = flowRows(f), cols = flowColumns(f), kept = flowsMatching(rows, x), shown = kept.slice(0, MAX_FLOWS);
    const at = `data-machine="${esc(m.name)}" data-tab="${esc(t.id)}"`, hidden = !cols.some((c) => c.key === 'flags');
    const flagged = rows.filter((r) => flagsOf(r).length).length, n = (k) => k.toLocaleString();
    const head = `<h4>${esc(f.title || 'Connections')}</h4>${f.note ? `<p class="muted small note">${esc(f.note)}</p>` : ''}`;
    const dirs = `<option value=""${x.dir ? '' : ' selected'}>All</option>`
      + dirsOf(f, x).map((d) => `<option value="${d}"${x.dir === d ? ' selected' : ''}>${dirWord(d)}</option>`).join('');
    const kinds = kindsOf(f, rows, x).map((k) => `<button type="button" class="flow-kind" ${at} data-key="${esc(k)}" aria-pressed="${x.kinds.has(k)}">${esc(k)}</button>`).join('');
    const count = !rows.length ? '' : (kept.length === rows.length ? `${n(rows.length)} connection${rows.length === 1 ? '' : 's'}` : `${n(kept.length)} of ${n(rows.length)} connections`)
      + (kept.length > shown.length ? `, the first ${n(shown.length)} shown` : '') + (flagged ? ` · ${n(flagged)} flagged` : '');
    const table = shown.length ? `<table class="list stats flows" aria-label="${esc(f.title || 'Connections')}"><thead><tr>`
      + cols.map((c) => `<th scope="col"${c.num ? ' class="num"' : ''}>${esc(c.title)}</th>`).join('') + '</tr></thead><tbody>'
      + shown.map((r) => {
        const marked = flagsOf(r).length > 0;
        return `<tr${marked ? ' class="flagged"' : ''}>` + cols.map((c, i) => `<td${c.num ? ' class="num"' : c.key === 'remote' || c.key === 'local' ? ' class="mono long"' : ''}>`
          + `${i === 0 && marked && hidden ? '<span class="sr-only">Flagged: </span>' : ''}${flowCell(r, c)}</td>`).join('') + '</tr>';
      }).join('') + '</tbody></table>'
      : `<p class="muted small">${esc(rows.length ? 'None of them matches the filters.' : f.empty || 'No connections yet.')}</p>`;
    return { head, dirs, kinds, rows: table, count };
  }
  function flowsHtml(m, t, v) {
    const f = flowsOf(pageOf(v));
    if (!f) return '';
    const x = filterOf(v.key, f), p = flowParts(m, t, f, x), at = `data-machine="${esc(m.name)}" data-tab="${esc(t.id)}"`;
    const id = `flow-search-${m.name}-${t.id}`;
    const flagged = !flaggable(f) ? ''  // 0.33.0 (M13): only where the page's filters name it
      : `<label><input type="checkbox" class="flow-flagged" ${at}${x.flagged ? ' checked' : ''}> Flagged only</label>`;
    Object.assign(v.drawn, { flowHead: p.head, flowDirs: p.dirs, flowKinds: p.kinds, flowRows: p.rows });
    return `<section class="flows-box" aria-label="${esc(f.title || 'Connections')}"><div class="flow-head">${p.head}</div>`
      + `<div class="flow-bar" role="group" aria-label="Filter the ${esc(String(f.title || 'connections').toLowerCase())}">`
      + `<label>Direction <select class="flow-dir" ${at}>${p.dirs}</select></label>`
      + flagged
      + `<span class="flow-kinds" role="group" aria-label="Only these labels"${p.kinds ? '' : ' hidden'}>${p.kinds}</span>`
      + `<label class="sr-only" for="${esc(id)}">Search the ${esc(String(f.title || 'connections').toLowerCase())}</label>`
      + `<input type="search" id="${esc(id)}" class="flow-search" ${at} value="${esc(x.search)}" placeholder="Search: an address, a name, a program, a label" ${kb('search')}>`
      + `<span class="muted small flow-count" role="status">${esc(p.count)}</span></div><div class="flow-rows">${p.rows}</div></section>`;
  }
  function drawFlows(on, box) {  // in place: the bar made once (a search being typed goes on), its parts and the rows when they changed
    const { m, t, v } = on, f = flowsOf(pageOf(v)), bar = box.querySelector('.flow-bar');
    // none, none drawn yet, or its "Flagged only" offered now and not then (or the other way): drawn whole
    if (!f || !bar || !bar.querySelector('input.flow-flagged') !== !flaggable(f)) {
      const html = flowsHtml(m, t, v);
      if (f || v.drawn.flows !== html) box.innerHTML = html;
      v.drawn.flows = html;
      return;
    }
    const p = flowParts(m, t, f, filterOf(v.key, f));
    const put = (sel, what, html) => { const el = box.querySelector(sel); if (el && v.drawn[what] !== html) el.innerHTML = html; v.drawn[what] = html; };
    put('.flow-head', 'flowHead', p.head);
    put('select.flow-dir', 'flowDirs', p.dirs);
    put('.flow-kinds', 'flowKinds', p.kinds);
    put('.flow-rows', 'flowRows', p.rows);
    const kinds = box.querySelector('.flow-kinds'), count = box.querySelector('.flow-count');
    if (kinds) kinds.hidden = !p.kinds;
    if (count && count.textContent !== p.count) count.textContent = p.count;
  }
  function refilter(el) {  // a filter chosen: the rows drawn again from what the tab last answered, nothing asked
    const on = tabOn(el.dataset.machine), box = on && $(`tab-flows-${on.m.name}`), f = on && flowsOf(pageOf(on.v));
    if (!on || on.t.id !== el.dataset.tab || !box || !f) return;
    const x = filterOf(on.v.key, f);
    if (el.matches('select.flow-dir')) x.dir = dirWord(el.value) ? el.value : '';
    else if (el.matches('input.flow-flagged')) x.flagged = el.checked;
    else if (el.matches('input.flow-search')) x.search = el.value;
    else if (el.matches('button.flow-kind')) { const k = el.dataset.key; if (x.kinds.has(k)) x.kinds.delete(k); else x.kinds.add(k); }
    keepFocus(() => drawFlows(on, box));
  }
  data.addEventListener('input', (e) => { const el = e.target.closest && e.target.closest('input.flow-search[data-tab]'); if (el) refilter(el); });
  data.addEventListener('change', (e) => { const el = e.target.closest && e.target.closest('select.flow-dir[data-tab], input.flow-flagged[data-tab]'); if (el) refilter(el); });

  // what the tab's hook answered, drawn in place: each part again only when it changed, what had the focus keeping it
  function drawTab(name) {
    const on = tabOn(name);
    if (!on || !$(`tab-page-${name}`)) return;
    const { m, t, v } = on, said = $(`tab-said-${name}`), err = $(`tab-error-${name}`), words = saidOf(m, t, v);
    if (said && said.textContent !== words) said.textContent = words;
    if (err && err.textContent !== (v.error || '')) err.textContent = v.error || '';
    if (!pageOf(v)) return;
    keepFocus(() => TAB_PARTS.forEach((part) => {
      const box = $(`tab-${part}-${name}`);
      if (!box) return;
      try {
        if (part === 'globe') placeGlobe(on);
        else if (part === 'charts') drawTabCharts(on, box);
        else if (part === 'flows') drawFlows(on, box);
        else {
          const html = partOf(m, t, v, part);
          if (v.drawn[part] !== html) box.innerHTML = html;
          v.drawn[part] = html;
        }
      } catch (e) { box.innerHTML = `<p class="error">Its ${esc(part)} could not be drawn: ${esc(e.message)}</p>`; v.drawn[part] = ''; }
    }));
    sideRows();  // 0.39.2: the pick told anew from this answer (kept, marked, when its row is gone)
  }

  // the tab shown asked, the one left let go: after every draw of the pane, as the page is shown or hidden again (its frame
  // too), and as your account opens or closes
  function syncTab() {
    const sel = selected(), m = st && st.machines[sel], t = m && !pending(m) ? ownTabOf(m) : null;
    const want = t && tabAsked(m, t) ? viewKey(m, t) : null;
    if (tabView && tabView.key !== want) leaveTab();
    if (!want) return;
    if (!tabView) {
      tabView = { key: want, name: m.name, id: t.id, hook: t.hook, every: t.every, timer: 0, asking: false, again: false, page: null,
        error: '', at: 0, late: false, slow: 0, drawn: {}, globe: null, globeEl: null, globeSpec: null, globeWay: '' };
    }
    tabView.hook = t.hook;  // as its status says them now
    tabView.every = t.every;
    const on = tabOn(m.name);
    if (on && $(`tab-page-${m.name}`)) {  // drawn anew: its globe back in its slot
      try { placeGlobe(on); } catch (e) { tabView.error = `Its globe could not be drawn: ${e.message}`; }
    }
    if (!askable()) { pauseTab(); waitShown(); return; }
    clearTimeout(unseen);  // drawn again: no more looking
    unseen = 0;
    if (!tabView.asking && !tabView.timer) askTab();
  }
  function pauseTab() {  // nothing asked while the page is hidden or covered: asked again at once once it is shown
    if (tabView) { clearTimeout(tabView.timer); tabView.timer = 0; }
  }
  function leaveTab() {  // the tab left: its timers cleared, its globe destroyed, its charts let go, what it answered dropped
    const v = tabView;
    if (!v) return;
    tabView = null;
    clearTimeout(v.timer);
    v.timer = 0;
    clearTimeout(v.slow);
    v.slow = 0;
    clearTimeout(unseen);
    unseen = 0;
    dropGlobe(v);
    forgetTabCharts(v.name, v.id);
    v.page = null;
    v.drawn = {};
  }
  // a tab's ask under way, by its key: {at, answer}, the answer settling to {page, error}. One at a time for each tab, also
  // across leaving it and coming back while one is under way: that one's answer is awaited then, nothing asked again
  const tabAsks = new Map();
  function askOf(v) {
    const was = tabAsks.get(v.key);
    if (was) return was;
    const under = { at: Date.now(), answer: null };
    under.answer = api('POST', `api/machines/${enc(v.name)}/ask`, { hook: v.hook, args: [] })
      .then((out) => ({ page: out ? out.answer : null, error: '' }),
        (e) => ({ page: null, error: refusalWords(e) }))  // its own words
      .finally(() => { if (tabAsks.get(v.key) === under) tabAsks.delete(v.key); });
    tabAsks.set(v.key, under);
    return under;
  }
  async function askTab() {  // its hook asked (one ask at a time), its page drawn, the next ask in `every` seconds
    const v = tabView;
    if (!v || v.asking) return;
    clearTimeout(v.timer);
    v.timer = 0;
    const under = tabAsks.get(v.key);  // asked before it was left and come back to: that answer awaited, nothing asked again
    if (!under && !askable()) { waitShown(); return; }
    v.asking = true;
    v.again = false;
    const ask = under || askOf(v);
    clearTimeout(v.slow);  // unanswered for long: said to be late, what is shown said to be from its last answer
    v.slow = setTimeout(() => {
      if (tabView !== v || !v.asking) return;
      v.late = true;
      try { drawTab(v.name); } catch (e) { /* said once it answers */ }
    }, Math.max(0, lateAfter(v) - (Date.now() - ask.at)));
    const { page, error } = await ask.answer;  // a refusal or a failure: the page it drew last stays
    clearTimeout(v.slow);
    v.slow = 0;
    v.late = false;
    v.asking = false;
    if (tabView !== v) return;  // left meanwhile: what it answered is dropped
    v.error = error ? cap(error) : '';
    if (!error) {
      v.page = page && typeof page === 'object' && !Array.isArray(page) ? page
        : { note: page === null || page === undefined ? '' : String(page).slice(0, 2000) };
      v.at = Date.now();
    }
    try { drawTab(v.name); } catch (e) { v.error = `Its page could not be drawn: ${e.message}`; }
    if (tabView !== v) return;
    if (askable()) v.timer = setTimeout(askTab, v.again ? 0 : (error ? Math.max(v.every, 5) : v.every) * 1000);
    else waitShown();  // hidden meanwhile (its frame too): asked again once it is drawn
  }
  function askTabNow(name) {  // after a change asked through the page: the tab shown asked again at once (after one under way)
    const v = tabView;
    if (!v || v.name !== name) return;
    if (v.asking) { v.again = true; return; }
    askTab();
  }
  function redrawTabFrame(m) {  // its status asked again while one of its own tabs is shown: the tab's page as it is, unless
    // what frames it changed (its state, its switches, its tabs): then the pane drawn anew round what the tab holds
    const t = ownTabOf(m);
    if (!t || frameKey(m, t) !== tabFramed) drawData();
    else drawTab(m.name);
    drawSide();
    const sub = list.querySelector(`.item[data-select="${CSS.escape(m.name)}"] .sub`);
    if (sub) sub.textContent = stateLine(m);
  }

  // the tabs' own styles (0.27.0), on the themes' variables: one <style> added once (a mouse's hover alone where it hovers)
  const TAB_STYLE = `
.tab-page .tab-title{margin:12px 0 2px;font-size:14px;font-weight:600}
.tab-page .tab-said:empty{display:none}
.tab-page .tab-part:empty{display:none}
.tab-globe{margin:10px 0 4px;min-width:0}
.flow-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;margin:4px 0 8px}
.flow-bar label{display:inline-flex;align-items:center;gap:6px;font-size:12px}
.flow-kinds{display:inline-flex;flex-wrap:wrap;gap:4px}
.flow-kinds[hidden]{display:none}
.flow-kind{padding:2px 9px;border-radius:10px;font-size:11px}
.flow-kind[aria-pressed="true"]{color:var(--accent);border-color:var(--accent);background:var(--hover)}
.flow-search{flex:1 1 240px;min-width:0}
.flow-count{flex-basis:100%}
.flow-count:empty{display:none}
table.flows td{vertical-align:top}
table.flows tr.flagged td:first-child{box-shadow:inset 3px 0 0 var(--accent)}
table.flows .chip{margin:0 4px 2px 0}
.chip.flow-flag{color:var(--accent);border-color:var(--accent)}
table.flows .flow-words{color:var(--muted);font-size:11px;overflow-wrap:anywhere}
.flow-arrow{color:var(--muted)}
@media (any-pointer: coarse){.flow-kind{min-height:36px;padding:4px 12px}}
@media (max-width: 700px){.flow-search{flex-basis:100%}}
`;
  (() => {
    if (document.getElementById('platform-tabs-style')) return;
    const s = document.createElement('style');
    s.id = 'platform-tabs-style';
    s.textContent = TAB_STYLE;
    (document.head || document.documentElement).appendChild(s);
  })();

  // -- Connections (0.10.0; the user, 2026-11-08: "the root plugin (platform) will need to visually illustrate how
  // plugins are connected to each other or to the main app/plugin/icon via IPC, all requests and interactions should be
  // classified and give the user a way to understand how the app and it's plugins communicate, visually"): who asks the
  // platform on the left (this page, a program), the platform and its login in the middle, its plugins, then what they
  // reach on the right (programs, hosts, the framework's other apps). A line per link and class: its colour the class,
  // its width how often, moving while it carried something in the last seconds, a dot running along it for each new
  // interaction. A box picked shows its own links and rows; a class switched off leaves the picture and the table.
  const CONNECTIONS = 'connections';
  // -- Codebase (0.30.0; the user, 2026-11-16: "i want to add another functional class called codebase, which has the
  // associated repositories (git/svn/,,,) if there are, also the code base, and stats like how much is rust %,
  // javascript %, etc..."; "this class will be added to all the 'apps' just like connections"; "it will also say how far
  // it is behind the remote"): the library's own object in every app (apps/codebase.py, GET api/codebase) and the
  // library's drawing of it (codebase.js). While it is the one selected the two panes are its own: asked once, again
  // only while a reading or an asking of the remotes is under way; the page's other redraws leave them alone. A library
  // from before 1.59.0 has no codebase.js: no entry in the list.
  const CODEBASE = 'codebase';
  let codebaseShown = false;
  function showCodebase() {
    if (codebaseShown) return;
    codebaseShown = true;
    window.LiminalCodebase.mount(data, side, { get: (path) => api('GET', path), send: (path, body) => api('POST', path, body),
      panel: sidePanel, scope: 'codebase' });  // 0.39.2: the side the panel's top, the repository picked under it (a library before 1.105.0 ignores both)
  }
  function leaveCodebase() {
    if (!codebaseShown) return;
    codebaseShown = false;
    window.LiminalCodebase.unmount();
  }
  // -- the platform's own two views (0.32.0; the user, 2026-11-16: "for all apps, and all plugins, there should be an
  // external api tab, and an internal api tab"; 2026-11-17: "all plugins all apps"): an entry under This machine after
  // Codebase, its two tabs beside its title. External API, at the entry's own address (#app): what the platform's own
  // code calls that Liminal does not make, drawn by apis.js. Internal API (#app/internal): what its code calls on its
  // plugins and what it offers them and other apps, its routes, the login it includes, its plugins, drawn by
  // internal.js. Both from GET api/app/apis (liminal-libs 1.63.0's frame), asked when the entry is shown and its last
  // answer is a minute old, never while it is not; a platform started before it could answer (or one on an older
  // liminal-libs) is said so. A library without internal.js lists no entry. The entry is tested before a plugin of the
  // same name, which it shadows, as Connections and Codebase shadow theirs.
  const OWN = 'app';
  const ownShown = () => selected() === OWN && !!window.LiminalInternal;
  const OWN_LINE = 'the platform itself: what it attaches to, and what it offers its plugins and other apps';
  const OWN_OLDER = 'This platform was started before it could show its own APIs, or runs on an older liminal-libs: '
    + 'restart the platform to see them.';
  const OWN_AGAIN_MS = 60000;
  let ownApis = { at: 0, data: null, error: '', asking: false };  // GET api/app/apis' last answer, while the page lives
  async function loadOwn() {
    const was = ownApis;
    if (was.asking || (was.at && Date.now() - was.at < OWN_AGAIN_MS)) return;
    was.asking = true;
    let data = null, error = '', older = false;
    try {
      data = await api('GET', 'api/app/apis');
    } catch (e) {  // a 404: a process from before, until it is started again; else asked at the next draw
      older = e.status === 404;
      error = older ? OWN_OLDER : e.message;
    }
    const good = !!data && typeof data === 'object' && !Array.isArray(data);
    ownApis = { at: good || older ? Date.now() : 0, data: good ? data : was.data, error: good ? '' : error || OWN_OLDER,
      asking: false };
    if (ownShown() && st) { drawData(); drawSide(); }
  }
  function ownData() {
    const title = (st.app && st.app.title) || 'Platform', got = ownApis;
    const tab = hashParts()[1] === 'internal' ? 'internal' : 'external';  // anything else: External API
    // External's button is the entry's own address (#app: data-tab "main"), Internal's #app/internal (the click's)
    const button = (id, words, on) => '<button type="button" role="tab" class="tab"'
      + ` aria-selected="${on}" data-tab="${id}" data-machine="${OWN}">${words}</button>`;
    const head = `<div class="data-head"><h2>${esc(title)}</h2>`
      + `<nav class="tabs" role="tablist" aria-label="${esc(title)}: its own APIs">`
      + button('main', 'External API', tab === 'external') + button('internal', 'Internal API', tab === 'internal')
      + `</nav></div><div class="muted small">${OWN_LINE}</div>`
      + `<p class="error" id="err-${OWN}">${esc(got.data ? got.error : '')}</p>`;
    if (!got.data) return `${head}<p class="muted" role="status">${esc(got.error || 'Asking the platform…')}</p>`;
    const d = got.data, inner = d.internal && typeof d.internal === 'object' ? d.internal : null;
    const opts = { owner: 'app:platform', title, pick: pickOf, seen: '#connections' };
    let body;
    try {
      body = tab === 'internal'
        ? (inner ? window.LiminalInternal.html(inner, opts)
          : '<p class="muted">Its answer says nothing of what it offers its plugins and other apps.</p>')
        : window.LiminalApis.html(d.apis, d.apiFacts, { owner: 'app:platform', fold: true,
          title: 'The APIs and SDKs it associates with', empty: 'It declares no outside API or SDK.' });
    } catch (e) {  // a shape it cannot draw: said in its place
      const which = tab === 'internal' ? 'Internal' : 'External';
      body = `<p class="error">${esc(`Its ${which} API could not be drawn: ${e.message}`)}</p>`;
    }
    return `${head}<div class="platform-own" id="own-${tab}">${body}</div>`;
  }
  function ownSide() {
    const app = st.app || {}, got = ownApis, d = got.data || {};
    const i = d.internal && typeof d.internal === 'object' ? d.internal : {};
    const routes = Array.isArray(i.routes) ? i.routes : [], mine = routes.filter((r) => r && r.own).length;
    const login = i.login && typeof i.login === 'object' ? i.login : null, port = app.port || i.port;
    let signed = '';
    if (login && typeof login.signedIn === 'boolean') signed = login.signedIn ? ', signed in' : ', signed out';
    const loginWords = login ? `${[login.kind, login.namespace].filter(Boolean).join(', ') || 'one'}${signed}`
      : got.data && 'login' in i ? 'none' : '';
    // its plugins as the library's drawing counts them: those it knows (a disabled or not valid one too), and how
    // many of them are attached now
    const known = Array.isArray(i.plugins) ? i.plugins.filter((p) => p && typeof p.name === 'string' && p.name) : null;
    const attached = known ? known.filter((p) => p.attached !== false).length : 0;
    const plugins = !known ? '' : !known.length ? 'none' : attached === known.length ? `${attached} attached`
      : `${known.length}, ${attached} attached`;
    const rows = [
      ['API', app.api || i.api],
      ['Address', app.url || i.url],
      ['Port', port ? `${port}${i.portVar ? ` (${i.portVar})` : ''}` : ''],
      ['Plugin API', i.pluginApi ? `${i.pluginApi}, offered to its plugins` : ''],
      ['Login', loginWords],
      ['Routes', routes.length ? `${routes.length} (${mine} its own)` : ''],
      ['Plugins', plugins],
      ['Outside APIs', Array.isArray(d.apis) ? String(d.apis.length) : ''],
    ].filter(([, v]) => v !== undefined && v !== null && v !== '');
    const dl = rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    return `<h3>${icon('sort', 20)} ${esc(app.title || 'Platform')}</h3><div class="muted small">its own APIs</div>`
      + (dl ? `<dl class="facts">${dl}</dl>` : '')
      + (got.data ? '' : `<p class="summary">${esc(got.error || 'Asking the platform…')}</p>`);
  }
  const CLASS_ORDER = ['read', 'change', 'ask', 'stream', 'attach', 'login', 'process', 'network'];
  const COLS = { caller: [64, 112], app: [236, 150], plugin: [478, 180], outside: [704, 176] };  // x and width, of 800
  let traffic = null;  // the last GET api/traffic
  let trafficTimer = null;
  let trafficGen = 0;  // the latest ask of it: an older one's answer is dropped
  let trafficPaused = false;
  let trafficSeq = -1;  // the newest interaction drawn: newer ones run along their line
  let connShape = '';  // the parts and links drawn: the picture is built again only when they change
  let focusNode = null;  // a box picked: its own links and rows alone
  const kindsOff = new Set();  // classes switched off in the legend
  const still = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const ago = (s) => (s < 1.5 ? 'just now' : s < 90 ? `${Math.round(s)} s ago` : s < 5400 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago`);
  const clockOf = (t) => new Date(t * 1000).toLocaleTimeString();
  const cut = (s, n) => (s.length > n ? `${s.slice(0, Math.max(1, n - 1))}…` : s);
  const linkKey = (l) => `${l.from}|${l.to}|${l.kind}`;
  const nodeTitle = (t, id) => { const n = ((t && t.nodes) || []).find((x) => x.id === id); return n ? n.title : id; };
  const nodeTip = (n) => `${n.title}${n.sub ? ` (${n.sub})` : ''}${n.role === 'plugin' && n.state ? `: ${n.state}` : ''}`;
  const linkTip = (t, l) => `${nodeTitle(t, l.from)} → ${nodeTitle(t, l.to)}: ${l.kind}, ${l.count} time${l.count === 1 ? '' : 's'}`
    + `${l.failed ? ` (${l.failed} failed)` : ''}${l.ms ? `, ${l.ms} ms on average` : ''}; the last ${ago(t.now - l.last)}: ${l.what}`;

  function connectionsModel(t) {  // the parts in their columns, the links between parts drawn
    const nodes = (t.nodes || []).map((n) => ({ ...n, title: String(n.title || n.id) }));
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const links = (t.links || []).filter((l) => !kindsOff.has(l.kind) && byId.has(l.from) && byId.has(l.to));
    const lastOf = new Map();
    links.forEach((l) => [l.from, l.to].forEach((id) => lastOf.set(id, Math.max(lastOf.get(id) || 0, l.last))));
    let outside = nodes.filter((n) => n.role === 'outside');
    const more = Math.max(0, outside.length - 16);  // the 16 reached last are drawn; the table names every one
    if (more) {
      const keep = new Set([...outside].sort((a, b) => (lastOf.get(b.id) || 0) - (lastOf.get(a.id) || 0)).slice(0, 16).map((n) => n.id));
      outside = outside.filter((n) => keep.has(n.id));
    }
    const KIND = { app: 0, process: 1, host: 2 }, STATE = { active: 0, attached: 0, unknown: 1, invalid: 2, unmet: 3, disabled: 4 };
    outside.sort((a, b) => (KIND[a.kind] ?? 3) - (KIND[b.kind] ?? 3) || a.title.localeCompare(b.title));
    const plugins = nodes.filter((n) => n.role === 'plugin').sort((a, b) => (STATE[a.state] ?? 1) - (STATE[b.state] ?? 1) || a.title.localeCompare(b.title));
    const callers = nodes.filter((n) => n.role === 'caller').sort((a, b) => (a.id === 'page' ? -1 : b.id === 'page' ? 1 : a.title.localeCompare(b.title)));
    const app = nodes.find((n) => n.role === 'app'), login = nodes.find((n) => n.role === 'login');
    const ROW = 34, TOP = 30;
    const rows = Math.max(plugins.length, outside.length, callers.length, 4);
    const mid = TOP + (rows * ROW) / 2;
    const column = (list, role, c) => list.forEach((n, i) => Object.assign(n, { x: COLS[role][0], w: COLS[role][1], col: c, y: mid + (i - (list.length - 1) / 2) * ROW }));
    column(callers, 'caller', 0);
    column(plugins, 'plugin', 2);
    column(outside, 'outside', 3);
    if (app) Object.assign(app, { x: COLS.app[0], w: COLS.app[1], col: 1, y: login ? mid - 34 : mid });
    if (login) Object.assign(login, { x: COLS.app[0], w: COLS.app[1], col: 1, y: mid + 34 });
    const drawn = [...callers, ...(app ? [app] : []), ...(login ? [login] : []), ...plugins, ...outside];
    const ids = new Set(drawn.map((n) => n.id));
    return { nodes: drawn, byId, links: links.filter((l) => ids.has(l.from) && ids.has(l.to)), H: TOP + rows * ROW + 10, more };
  }
  const shapeOf = (m) => `${m.nodes.map((n) => `${n.id}:${n.state || ''}`).join(',')}/${m.links.map(linkKey).sort().join(',')}`;

  function edgeD(a, b, off) {  // a line from a to b; `off` sets apart several classes between the same two parts
    if (a.col === 1 && b.col === 1) {  // the platform and its login, one above the other
      const down = b.y > a.y;
      return `M${a.x + off} ${a.y + (down ? 13 : -13)}L${b.x + off} ${b.y + (down ? -13 : 13)}`;
    }
    if (a.col === b.col) {  // one plugin asking another: an arc on their right
      const x1 = a.x + a.w / 2, x2 = b.x + b.w / 2, r = 26 + Math.abs(a.y - b.y) / 3;
      return `M${x1} ${a.y + off}C${x1 + r} ${a.y + off} ${x2 + r} ${b.y + off} ${x2} ${b.y + off}`;
    }
    const fwd = b.x > a.x;
    const sx = fwd ? a.x + a.w / 2 : a.x - a.w / 2, tx = fwd ? b.x - b.w / 2 : b.x + b.w / 2, dx = (tx - sx) / 2;
    return `M${sx} ${a.y + off}C${sx + dx} ${a.y + off} ${tx - dx} ${b.y + off} ${tx} ${b.y + off}`;
  }

  function nodeSvg(n) {
    const w = n.w, ic = icon(n.icon || 'plug', 15).replace('<svg ', `<svg x="${-w / 2 + 8}" y="-7.5" `);
    const dot = n.role === 'plugin' ? `<circle class="dot" cx="${w / 2 - 10}" cy="0" r="3.5"/>` : '';
    // its row's whole height (34) a finger's to pick on a touch screen (0.17.0: rect.hit, unseen), the box drawn 26 high
    return `<g class="node role-${esc(n.role)} state-${esc(n.state || 'none')}" data-node="${esc(n.id)}" transform="translate(${n.x} ${n.y})"`
      + ` tabindex="0" role="button" aria-pressed="false" aria-label="${esc(nodeTip(n))}"><title>${esc(nodeTip(n))}</title>`
      + `<rect class="hit" x="${-w / 2}" y="-17" width="${w}" height="34" rx="7"/>`
      + `<rect x="${-w / 2}" y="-13" width="${w}" height="26" rx="7"/>${ic}<text x="${-w / 2 + 29}" y="4" data-room="${w - 29 - (dot ? 20 : 8)}">${esc(n.title)}</text>${dot}</g>`;
  }

  function fitLabels(svg) {  // a label longer than its box cut to fit as drawn (its whole name in the box's tooltip)
    svg.querySelectorAll('g.node text[data-room]').forEach((t) => {
      const room = Number(t.dataset.room), full = t.textContent;
      if (!room || t.getComputedTextLength() <= room) return;
      let lo = 1, hi = full.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        t.textContent = cut(full, mid + 1);
        if (t.getComputedTextLength() <= room) lo = mid; else hi = mid - 1;
      }
      t.textContent = cut(full, lo + 1);
    });
  }

  function connectionsSvg(m) {
    const pairs = new Map();
    m.links.forEach((l) => { const k = `${l.from}|${l.to}`; if (!pairs.has(k)) pairs.set(k, []); pairs.get(k).push(l.kind); });
    pairs.forEach((kinds) => kinds.sort((a, b) => CLASS_ORDER.indexOf(a) - CLASS_ORDER.indexOf(b)));
    const edges = m.links.map((l) => {
      const kinds = pairs.get(`${l.from}|${l.to}`), off = (kinds.indexOf(l.kind) - (kinds.length - 1) / 2) * 3.2;
      return `<path class="edge k-${esc(l.kind)}" data-link="${esc(linkKey(l))}" d="${edgeD(m.byId.get(l.from), m.byId.get(l.to), off)}"><title></title></path>`;
    }).join('');
    const heads = [['Asking', COLS.caller[0]], ['The platform', COLS.app[0]], ['Plugins', COLS.plugin[0]], ['Reached', COLS.outside[0]]]
      .map(([s, x]) => `<text class="col-head" x="${x}" y="14" text-anchor="middle">${s}</text>`).join('');
    return `<svg id="conn-svg" viewBox="0 0 800 ${m.H}" role="group" aria-label="Who talks to whom: ${m.nodes.length} parts, ${m.links.length} links">`
      + `${heads}<g class="edges">${edges}</g><g class="pulses" id="conn-pulses"></g><g class="nodes">${m.nodes.map(nodeSvg).join('')}</g></svg>`;
  }

  // 0.23.0: on the sphere an interface picked holds its plugins and what goes through it; a plugin, what orbits it
  const focusMembers = () => { const n = connView === 'sphere' && sphere.model && focusNode ? sphere.model.byId.get(focusNode) : null; return n && n.role === 'interface' ? new Set(n.members.map((p) => p.id)) : null; };
  const touchesFocus = (l, members) => l.from === focusNode || l.to === focusNode || (!!members && (members.has(l.from) || members.has(l.to)) && sphereVia(l) === focusNode);

  function paintLinks(t) {  // each line's width, whether it moves, its words; the box picked and what it talks to
    const svg = $('conn-svg');
    if (!svg) return;
    const byKey = new Map((t.links || []).map((l) => [linkKey(l), l]));
    const near = new Set(), members = focusMembers(), sph = connView === 'sphere' ? sphere.model : null;
    (t.links || []).forEach((l) => {
      if (!focusNode || !touchesFocus(l, members)) return;
      near.add(l.from); near.add(l.to);
      const via = sph ? sphereVia(l) : '';
      if (via) near.add(via);
    });
    if (members) members.forEach((id) => near.add(id));
    if (sph && focusNode) sph.nodes.forEach((n) => { if (n.owner === focusNode) near.add(n.id); if (n.id === focusNode && n.owner) near.add(n.owner); });
    svg.querySelectorAll('path.edge').forEach((p) => {
      const l = byKey.get(p.dataset.link);
      if (!l) return;
      p.setAttribute('stroke-width', (1.2 + Math.min(3.6, Math.log10(l.count + 1) * 1.3)).toFixed(2));
      p.classList.toggle('busy', t.now - l.last < 4);
      p.classList.toggle('on', !!focusNode && touchesFocus(l, members));
      p.firstElementChild.textContent = linkTip(t, l);
    });
    svg.classList.toggle('focused', !!focusNode);
    svg.querySelectorAll('g.node').forEach((g) => {
      const id = g.dataset.node;
      g.classList.toggle('on', near.has(id));
      g.classList.toggle('picked', id === focusNode);
      g.setAttribute('aria-pressed', String(id === focusNode));
    });
  }

  function pulses(t, since) {  // a dot along its line for each interaction newer than the last drawn
    const g = $('conn-pulses');
    if (!g || since < 0 || still()) return;
    (t.recent || []).filter((r) => r.seq > since && !kindsOff.has(r.kind)).slice(0, 24).forEach((r, i) => {
      const p = document.querySelector(`#conn-svg path.edge[data-link="${CSS.escape(linkKey(r))}"]`);
      if (!p) return;
      setTimeout(() => {
        if (!p.isConnected) return;
        g.insertAdjacentHTML('beforeend', `<circle class="pulse k-${esc(r.kind)}" r="3.4"><animateMotion dur="0.9s" fill="freeze" begin="indefinite" path="${p.getAttribute('d')}"/></circle>`);
        const c = g.lastElementChild, a = c && c.firstElementChild;
        if (a && a.beginElement) a.beginElement();
        setTimeout(() => { if (c) c.remove(); }, 1000);
      }, i * 70);
    });
  }

  // -- Connections as a sphere (0.23.0; the user, 2026-11-11: "for the #connections, lets treat the plugins like a
  // peripheral interface, and have them on the outer periphery, which is a sphere, objects insantiated using the plugin,
  // orbit the plugin on the peripheral, the login/platform object is at the center, logic and intermediary interfaces
  // (abstractions) are on the middle periphery, which talk to the plugins and the primary application
  // (platform/integrator/charts)"). Three shells round one centre:
  //   the centre: the platform, with its login and who asks it (this page, a program) close by;
  //   the middle periphery: the library's interfaces the plugins are built on (Firewall, WslDistribution, Admin,
  //     MachinePlugin, AssistantPlugin: the platform's answer names each plugin's), each under its own plugins; what the
  //     platform or the login and a plugin say to each other is drawn through the plugin's interface;
  //   the outer periphery, a sphere: every plugin, the ones of one interface together, the quiet ones dimmed;
  //   round a plugin, in orbit: what was made or reached with it (the programs it ran, the hosts and apps it reached, the
  //     Docker instances it gives).
  // The sphere turns slowly by itself and is turned by a drag, a finger or the arrow keys; it rests under the pointer,
  // while a part is picked (which is brought to the front) and for a reader who asked for no motion. The lines, their
  // classes, widths, movement and dots, the picking, the legend and the table are the columns' own; "Columns" draws the
  // picture as it was.
  const VIEW_KEY = 'liminal:platform:conn-view';
  let connView = (() => { try { return localStorage.getItem(VIEW_KEY) === 'columns' ? 'columns' : 'sphere'; } catch (e) { return 'sphere'; } })();
  const SPH = { W: 800, H: 590, cx: 400, cy: 296, R: 226, D: 3.4, MID: 0.52, CORE: 0.2, OUT: 1.07, ORBIT: 8 };
  const sphere = { yaw: 0.55, pitch: -0.3, t: 0, model: null, raf: 0, last: 0, drag: null, dragged: false, hover: false, aim: null, dirty: true, frame: 0,
    zoom: 1, ox: 0, oy: 0, fingers: new Map(), pinch: null };
  // 0.24.0 (the user, 2026-11-11: "i need to be able to zoom in and out the connections"): the sphere nearer or farther by
  // the wheel (what is under the pointer stays under it), a pinch, the head's − and + and the keys + and −; its measure
  // between them is the way back to the whole sphere (so is 0). Nearer, Shift and a drag moves the picture, a drag still
  // turns the sphere, and a part picked comes to the middle of what is shown.
  const ZOOM = [0.5, 6];
  function svgBox() {  // where the picture's own 800 by 590 lies on the screen
    const svg = $('conn-svg');
    if (!svg) return null;
    const r = svg.getBoundingClientRect(), k = Math.min(r.width / SPH.W, r.height / SPH.H) || 1;
    return { k, x: r.left + (r.width - SPH.W * k) / 2, y: r.top + (r.height - SPH.H * k) / 2 };
  }
  const svgPoint = (x, y) => { const b = svgBox(); return b ? [(x - b.x) / b.k, (y - b.y) / b.k] : [SPH.cx, SPH.cy]; };
  function zoomSaid() {
    const el = $('conn-zoom-level');
    if (el) el.textContent = `${Math.round(sphere.zoom * 100)}%`;
    data.querySelectorAll('button.conn-zoom[data-zoom]').forEach((b) => {
      b.disabled = (b.dataset.zoom === 'in' && sphere.zoom >= ZOOM[1]) || (b.dataset.zoom === 'out' && sphere.zoom <= ZOOM[0]);
    });
  }
  function keepInSight() {  // the sphere never moved wholly out of the picture
    const reach = SPH.R * sphere.zoom;
    sphere.ox = Math.max(-reach, Math.min(reach, sphere.ox));
    sphere.oy = Math.max(-reach, Math.min(reach, sphere.oy));
  }
  function sphereZoom(factor, px = SPH.cx, py = SPH.cy) {
    const was = sphere.zoom, now = Math.max(ZOOM[0], Math.min(ZOOM[1], was * factor)), k = now / was;
    if (now === was) return;
    sphere.zoom = now;
    sphere.ox = now <= 1 ? 0 : px - SPH.cx - k * (px - SPH.cx - sphere.ox);  // the point under the pointer stays there
    sphere.oy = now <= 1 ? 0 : py - SPH.cy - k * (py - SPH.cy - sphere.oy);
    keepInSight();
    zoomSaid();
    sphereRun();
  }
  function sphereWhole() { sphere.zoom = 1; sphere.ox = 0; sphere.oy = 0; zoomSaid(); sphereRun(); }
  const vAdd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const vMul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vCross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const vDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const vNorm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const GOLDEN = Math.PI * (3 - Math.sqrt(5));
  const fib = (i, n) => { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(Math.max(0, 1 - y * y)); return [Math.cos(GOLDEN * i) * r, y, Math.sin(GOLDEN * i) * r]; };
  // a point at the angle `r` from the direction `c`, round it by `phi`
  function around(c, r, phi) {
    const u = vNorm(vCross(Math.abs(c[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], c)), v = vCross(c, u);
    return vNorm(vAdd(vMul(c, Math.cos(r)), vMul(vAdd(vMul(u, Math.cos(phi)), vMul(v, Math.sin(phi))), Math.sin(r))));
  }

  function sphereModel(t) {  // every part in its place on its shell, the links between the parts drawn
    const STATE = { active: 0, attached: 0, unknown: 1, invalid: 2, unmet: 3, disabled: 4 };
    const all = [...(t.nodes || []), ...(t.quiet || []).map((n) => ({ ...n, quiet: true }))].map((n) => ({ ...n, title: String(n.title || n.id) }));
    const byId = new Map(all.map((n) => [n.id, n]));
    const app = all.find((n) => n.role === 'app'), login = all.find((n) => n.role === 'login');
    const callers = all.filter((n) => n.role === 'caller').sort((a, b) => (a.id === 'page' ? -1 : b.id === 'page' ? 1 : a.title.localeCompare(b.title)));
    const plugins = all.filter((n) => n.role === 'plugin');
    const links = (t.links || []).filter((l) => !kindsOff.has(l.kind));
    // the middle periphery: an interface for the plugins built on it (a platform from before 0.23.0 names none: by kind)
    const named = new Map((t.interfaces || []).map((f) => [f.id, f])), faces = new Map();
    plugins.forEach((p) => {
      p.interface = p.interface || `interface:${p.kind === 'assistant' ? 'AssistantPlugin' : 'MachinePlugin'}`;
      if (!faces.has(p.interface)) {
        const f = named.get(p.interface) || {};
        faces.set(p.interface, { id: p.interface, role: 'interface', title: String(f.title || p.interface.split(':')[1]), members: [],
          sub: String(f.sub || 'an interface of the library: what its plugins are built on') });
      }
      faces.get(p.interface).members.push(p);
    });
    const groups = [...faces.values()].sort((a, b) => b.members.length - a.members.length || a.title.localeCompare(b.title));
    // each interface's direction, apart from the others by the room its plugins take on the sphere
    const N = Math.max(1, plugins.length);
    groups.forEach((g, i) => { g.dir = groups.length === 1 ? [0, 0.25, 1] : fib(i, groups.length); g.cap = Math.acos(Math.max(-0.6, 1 - (1.3 * g.members.length) / N)); });
    for (let pass = 0; pass < 90; pass += 1) {
      for (let i = 0; i < groups.length; i += 1) {
        for (let j = i + 1; j < groups.length; j += 1) {
          const a = groups[i], b = groups[j], gap = Math.acos(Math.max(-1, Math.min(1, vDot(a.dir, b.dir)))), want = (a.cap + b.cap) * 0.82;
          if (gap >= want) continue;
          const k = (want - gap) * 0.18, da = a.dir, db = b.dir;
          a.dir = vNorm(vAdd(da, vMul(db, -k)));
          b.dir = vNorm(vAdd(db, vMul(da, -k)));
        }
      }
    }
    groups.forEach((g) => {
      g.dir = vNorm(g.dir);
      g.p = vMul(g.dir, SPH.MID);
      g.members.sort((a, b) => (STATE[a.state] ?? 1) - (STATE[b.state] ?? 1) || a.title.localeCompare(b.title));
      g.members.forEach((p, k) => { p.p = g.members.length === 1 ? g.dir : around(g.dir, g.cap * 0.9 * Math.sqrt((k + 0.5) / g.members.length), k * GOLDEN); });
      byId.set(g.id, g);
    });
    // the centre: the platform, its login and who asks it close by
    const close = [...(login ? [login] : []), ...callers];
    if (app) app.p = [0, 0, 0];
    close.forEach((n, i) => { n.p = vMul(fib(i, Math.max(3, close.length)), SPH.CORE); });
    // in orbit round a plugin: what was made or reached with it (round the centre: what the platform itself reached)
    const lastOf = new Map(), talk = new Map();
    links.forEach((l) => {
      [l.from, l.to].forEach((id) => lastOf.set(id, Math.max(lastOf.get(id) || 0, l.last)));
      const a = byId.get(l.from), b = byId.get(l.to);
      const out = a && a.role === 'outside' ? [a, b] : b && b.role === 'outside' ? [b, a] : null;
      if (!out || !out[1] || out[1].role === 'outside') return;
      const m = talk.get(out[0].id) || new Map();
      m.set(out[1].id, (m.get(out[1].id) || 0) + l.count + (out[1].role === 'plugin' ? 1e6 : 0));  // a plugin first, then whoever says most
      talk.set(out[0].id, m);
    });
    const objects = all.filter((n) => n.role === 'outside');
    objects.forEach((o) => { const m = talk.get(o.id); o.owner = m ? [...m].sort((x, y) => y[1] - x[1])[0][0] : (app ? app.id : ''); });
    ((st && st.instances) || []).forEach((i) => {  // the Docker instances a plugin gives
      const id = `instance:${i.name}`;
      if (!byId.has(i.source) || byId.has(id)) return;
      const o = { id, role: 'outside', kind: 'instance', title: i.name, sub: `a Docker instance: ${i.where}`, icon: 'docker', owner: i.source, made: true };
      objects.push(o);
      byId.set(id, o);
    });
    const owned = new Map();
    objects.forEach((o) => { if (!owned.has(o.owner)) owned.set(o.owner, []); owned.get(o.owner).push(o); });
    let more = 0;
    const orbiting = [];
    owned.forEach((list) => {
      list.sort((a, b) => (b.made ? 1 : 0) - (a.made ? 1 : 0) || (lastOf.get(b.id) || 0) - (lastOf.get(a.id) || 0));
      more += Math.max(0, list.length - SPH.ORBIT * 2);
      const kept = list.slice(0, SPH.ORBIT * 2).sort((a, b) => a.title.localeCompare(b.title));
      kept.forEach((o, k) => { o.slot = k % SPH.ORBIT; o.tier = Math.floor(k / SPH.ORBIT); o.of = Math.min(SPH.ORBIT, kept.length - o.tier * SPH.ORBIT); orbiting.push(o); });
    });
    const drawn = [...(app ? [app] : []), ...close, ...groups, ...plugins, ...orbiting];
    const ids = new Set(drawn.map((n) => n.id));
    return { nodes: drawn, byId, links: links.filter((l) => ids.has(l.from) && ids.has(l.to)), more, app, tethers: orbiting.filter((o) => o.made), H: SPH.H };
  }

  // how a link is drawn: through its plugin's interface (the platform or the login with a plugin), an arc over the sphere
  // (two parts of the periphery), else straight (the centre's own, a plugin and what orbits it)
  function sphereRoute(m, l) {
    const a = m.byId.get(l.from), b = m.byId.get(l.to);
    const inner = (n) => n.role === 'app' || n.role === 'login' || n.role === 'caller';
    const plugin = a.role === 'plugin' && inner(b) ? a : b.role === 'plugin' && inner(a) ? b : null;
    if (plugin) return { via: m.byId.get(plugin.interface) || null };
    const outer = (n) => n.role === 'plugin' || (n.role === 'outside' && n.owner !== (m.app && m.app.id));
    return { arc: outer(a) && outer(b) && a.owner !== b.id && b.owner !== a.id };
  }
  const sphereVia = (l) => { const m = sphere.model; if (!m || !m.byId.has(l.from) || !m.byId.has(l.to)) return ''; const r = sphereRoute(m, l); return r.via ? r.via.id : ''; };

  function sphereNodeSvg(n) {
    const tip = n.role === 'interface' ? `${n.title}: ${n.sub} (${n.members.length} plugin${n.members.length === 1 ? '' : 's'})` : nodeTip(n);
    const open = `<g class="node role-${esc(n.role)} state-${esc(n.state || 'none')}${n.quiet ? ' quiet' : ''}${n.owner !== undefined ? ` object kind-${esc(n.kind || 'process')}` : ''}" data-node="${esc(n.id)}"`
      + ` tabindex="0" role="button" aria-pressed="false" aria-label="${esc(tip)}"><title>${esc(tip)}</title>`;
    const ic = (size) => icon(n.icon || 'plug', size).replace('<svg ', `<svg x="${-size / 2}" y="${-size / 2}" `);
    if (n.role === 'interface') {
      const w = Math.round(18 + n.title.length * 6.3);
      return `${open}<rect class="hit" x="${-w / 2}" y="-17" width="${w}" height="34" rx="7"/><rect x="${-w / 2}" y="-10" width="${w}" height="20" rx="10"/><text class="name" y="3.6" text-anchor="middle">${esc(n.title)}</text></g>`;
    }
    if (n.owner !== undefined) return `${open}<circle class="hit" r="11"/><circle r="4.4"/><text class="label" x="8" y="3.5">${esc(cut(n.title, 26))}</text></g>`;
    const r = n.role === 'app' ? 21 : n.role === 'plugin' ? 13 : 12, size = n.role === 'app' ? 22 : 15;
    const dot = n.role === 'plugin' ? `<circle class="dot" cx="${r * 0.72}" cy="${-r * 0.72}" r="3.3"/>` : '';
    return `${open}<circle class="hit" r="${r + 5}"/><circle r="${r}"/>${ic(size)}${dot}<text class="label" y="${r + 12}" text-anchor="middle">${esc(cut(n.title, 22))}</text></g>`;
  }

  function sphereSvg(m) {
    const pairs = new Map();
    m.links.forEach((l) => { const k = `${l.from}|${l.to}`; if (!pairs.has(k)) pairs.set(k, []); pairs.get(k).push(l.kind); });
    pairs.forEach((kinds) => kinds.sort((a, b) => CLASS_ORDER.indexOf(a) - CLASS_ORDER.indexOf(b)));
    m.offs = new Map(m.links.map((l) => { const kinds = pairs.get(`${l.from}|${l.to}`); return [linkKey(l), (kinds.indexOf(l.kind) - (kinds.length - 1) / 2) * 3]; }));
    const edges = m.links.map((l) => `<path class="edge k-${esc(l.kind)}" data-link="${esc(linkKey(l))}" d="M0 0"><title></title></path>`).join('');
    const rim = (r) => (SPH.R * r * SPH.D) / Math.sqrt(SPH.D * SPH.D - r * r);  // a shell's outline as it is seen
    const wires = Array.from({ length: 8 }, (_, i) => `<path class="wire${i > 5 ? ' mid' : ''}" d="M0 0"/>`).join('');
    return `<svg id="conn-svg" class="sphere" viewBox="0 0 ${SPH.W} ${SPH.H}" role="group" aria-label="Who talks to whom, on a sphere: the platform at the centre, `
      + `${m.nodes.filter((n) => n.role === 'interface').length} interfaces on the middle periphery, ${m.nodes.filter((n) => n.role === 'plugin').length} plugins on the outer one, ${m.links.length} links. Drag it, or use the arrow keys, to turn it.">`
      + `<circle class="shell" cx="${SPH.cx}" cy="${SPH.cy}" r="${rim(1).toFixed(1)}"/><circle class="shell mid" cx="${SPH.cx}" cy="${SPH.cy}" r="${rim(SPH.MID).toFixed(1)}"/>`
      + `<g class="wires">${wires}</g><g class="tethers">${m.tethers.map((o) => `<line class="tether" data-of="${esc(o.id)}"/>`).join('')}</g>`
      + `<g class="edges">${edges}</g><g class="pulses" id="conn-pulses"></g><g class="nodes">${m.nodes.map(sphereNodeSvg).join('')}</g></svg>`;
  }

  // the picture's elements found once it is built: each part's, each line's and how it is drawn
  function sphereBind(m) {
    const svg = $('conn-svg');
    m.nodes.forEach((n) => { n.el = svg.querySelector(`g.node[data-node="${CSS.escape(n.id)}"]`); });
    m.edges = m.links.map((l) => ({ l, a: m.byId.get(l.from), b: m.byId.get(l.to), off: m.offs.get(linkKey(l)) || 0, ...sphereRoute(m, l),
      el: svg.querySelector(`path.edge[data-link="${CSS.escape(linkKey(l))}"]`) }));
    m.wires = [...svg.querySelectorAll('path.wire')];
    m.shells = [...svg.querySelectorAll('circle.shell')];
    m.lines = m.tethers.map((o) => ({ o, owner: m.byId.get(o.owner), el: svg.querySelector(`line.tether[data-of="${CSS.escape(o.id)}"]`) }));
  }

  function sphereDraw() {  // every part and line where the sphere's turn puts it now
    const m = sphere.model, svg = $('conn-svg');
    if (!m || !m.edges || !svg || !svg.classList.contains('sphere')) return;
    const cy = Math.cos(sphere.yaw), sy = Math.sin(sphere.yaw), cp = Math.cos(sphere.pitch), sp = Math.sin(sphere.pitch);
    const R = SPH.R * sphere.zoom, mx = SPH.cx + sphere.ox, my = SPH.cy + sphere.oy, grow = Math.pow(sphere.zoom, 0.3);  // 0.24.0: nearer or farther
    const proj = (p) => {
      const x = p[0] * cy + p[2] * sy, z0 = -p[0] * sy + p[2] * cy, y = p[1] * cp - z0 * sp, z = p[1] * sp + z0 * cp, s = SPH.D / (SPH.D - z);
      return [mx + R * x * s, my - R * y * s, z, s];
    };
    const f = (v) => v.toFixed(1);
    const depth = (z) => (z < 0 ? 0.34 + 0.4 * (z + 1) : 0.78 + 0.22 * z).toFixed(2);  // the far side fainter
    m.nodes.forEach((n) => {
      if (n.owner !== undefined) {  // in orbit: round its plugin on the periphery, or round the centre
        const owner = m.byId.get(n.owner), turn = (2 * Math.PI * n.slot) / Math.max(1, n.of) + sphere.t * (n.tier % 2 ? -0.32 : 0.42);
        n.p = owner && owner.role === 'plugin' ? vMul(around(owner.p, 0.115 + 0.055 * n.tier, turn), SPH.OUT)
          : vMul(vNorm([Math.cos(turn), 0.42 * Math.sin(turn + 1), Math.sin(turn)]), 0.33 + 0.07 * n.tier);
      }
      n.q = proj(n.p);
      if (!n.el) return;
      n.el.setAttribute('transform', `translate(${f(n.q[0])} ${f(n.q[1])}) scale(${((0.62 + 0.38 * n.q[3]) * grow).toFixed(3)})`);
      n.el.style.setProperty('--depth', depth(n.q[2]));
      n.el.classList.toggle('far', n.q[2] < 0.08);
    });
    m.edges.forEach((e) => {
      if (!e.el || !e.a.q || !e.b.q) return;
      const A = e.a.q, B = e.b.q, len = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ox = (-(B[1] - A[1]) / len) * e.off, oy = ((B[0] - A[0]) / len) * e.off;
      const at = (q) => `${f(q[0] + ox)} ${f(q[1] + oy)}`;
      let d = `M${at(A)}L${at(B)}`, z = (A[2] + B[2]) / 2;
      if (e.via && e.via.q) { d = `M${at(A)}L${at(e.via.q)}L${at(B)}`; z = (A[2] + B[2] + e.via.q[2]) / 3; } else if (e.arc) {
        const mid = vAdd(e.a.p, e.b.p), high = Math.hypot(mid[0], mid[1], mid[2]) < 0.2 ? around(vNorm(e.a.p), Math.PI / 2, 0) : vNorm(mid);
        d = `M${at(A)}Q${at(proj(vMul(high, 1.34)))} ${at(B)}`;
      }
      e.el.setAttribute('d', d);
      e.el.style.setProperty('--depth', depth(z));
    });
    m.lines.forEach((t) => {
      if (!t.el || !t.owner || !t.owner.q) return;
      t.el.setAttribute('x1', f(t.owner.q[0])); t.el.setAttribute('y1', f(t.owner.q[1])); t.el.setAttribute('x2', f(t.o.q[0])); t.el.setAttribute('y2', f(t.o.q[1]));
      t.el.style.setProperty('--depth', depth(t.o.q[2]));
    });
    // the sphere's own lines: three meridians, the equator and two parallels; the middle periphery's equator and a meridian
    const ring = (r, lift, tilt) => {
      const flat = Math.sqrt(Math.max(0, 1 - lift * lift)), pts = [];
      for (let i = 0; i <= 40; i += 1) {
        const a = (2 * Math.PI * i) / 40, q = tilt === null ? proj([r * flat * Math.cos(a), r * lift, r * flat * Math.sin(a)])
          : proj([r * Math.sin(a) * Math.cos(tilt), r * Math.cos(a), r * Math.sin(a) * Math.sin(tilt)]);
        pts.push(`${f(q[0])} ${f(q[1])}`);
      }
      return `M${pts.join('L')}`;
    };
    const shapes = [[1, 0, 0], [1, 0, Math.PI / 3], [1, 0, (2 * Math.PI) / 3], [1, 0, null], [1, 0.57, null], [1, -0.57, null], [SPH.MID, 0, null], [SPH.MID, 0, 0]];
    m.wires.forEach((w, i) => w.setAttribute('d', ring(...shapes[i])));
    m.shells.forEach((c, i) => {  // the shells' outlines, as near as the sphere is
      const r = i ? SPH.MID : 1;
      c.setAttribute('cx', f(mx)); c.setAttribute('cy', f(my)); c.setAttribute('r', f((R * r * SPH.D) / Math.sqrt(SPH.D * SPH.D - r * r)));
    });
    sphere.frame += 1;
    if (sphere.frame % 14 === 1) {  // the nearer parts over the farther ones (now and then: the order changes slowly)
      const layer = svg.querySelector('g.nodes');
      [...m.nodes].filter((n) => n.el).sort((a, b) => a.q[2] - b.q[2]).forEach((n) => { if (n.el !== document.activeElement && !n.el.contains(document.activeElement)) layer.appendChild(n.el); });
    }
  }

  function sphereTick(now) {
    sphere.raf = 0;
    const svg = $('conn-svg');
    if (!svg || !svg.classList.contains('sphere') || selected() !== CONNECTIONS || document.hidden) return;  // started again when it is shown
    const dt = sphere.last ? Math.min(0.1, (now - sphere.last) / 1000) : 0;
    sphere.last = now;
    const calm = still();
    let moved = sphere.dirty;
    if (sphere.aim) {  // a part picked: brought to the front
      const k = calm ? 1 : 1 - Math.pow(0.002, dt), dy = sphere.aim.yaw - sphere.yaw, dp = sphere.aim.pitch - sphere.pitch;
      sphere.yaw += dy * k; sphere.pitch += dp * k; moved = true;
      sphere.ox -= sphere.ox * k; sphere.oy -= sphere.oy * k;  // 0.24.0: and the picture back to its middle
      if (Math.abs(dy) + Math.abs(dp) < 0.004 && Math.abs(sphere.ox) + Math.abs(sphere.oy) < 0.5) { sphere.aim = null; sphere.ox = 0; sphere.oy = 0; }
    } else if (!calm && !sphere.drag && !sphere.hover && !focusNode) { sphere.yaw += dt * 0.075; moved = true; }
    if (!calm && sphere.model && sphere.model.nodes.some((n) => n.owner !== undefined)) { sphere.t += dt; moved = true; }
    if (moved) { sphereDraw(); sphere.dirty = false; }
    sphere.raf = requestAnimationFrame(sphereTick);
  }
  function sphereRun() { sphere.dirty = true; if (!sphere.raf) { sphere.last = 0; sphere.raf = requestAnimationFrame(sphereTick); } }
  function sphereAim(id) {  // the turn that brings a part of a periphery to the front
    const n = sphere.model && sphere.model.byId.get(id);
    if (!n || !n.p || Math.hypot(n.p[0], n.p[1], n.p[2]) < 0.3) return;
    // to the front, but right of the centre and above it: straight in front it would cover its interface and the centre
    const near = Math.max(1, sphere.zoom);  // 0.24.0: nearer, less beside the centre, so it stays in what is shown
    const d = vNorm(n.p), yaw = Math.atan2(-d[0], d[2]) + 0.6 / near, turns = Math.round((sphere.yaw - yaw) / (2 * Math.PI));
    sphere.aim = { yaw: yaw + turns * 2 * Math.PI, pitch: Math.max(-1.2, Math.min(1.2, Math.atan2(d[1], Math.hypot(d[0], d[2])) - 0.32 / near)) };
    sphereRun();
  }
  function sphereTurn(dyaw, dpitch) {
    sphere.aim = null;
    sphere.yaw += dyaw;
    sphere.pitch = Math.max(-1.35, Math.min(1.35, sphere.pitch + dpitch));
    sphereRun();
  }
  function setConnView(v) {
    if (v === connView || !['sphere', 'columns'].includes(v)) return;
    connView = v;
    try { localStorage.setItem(VIEW_KEY, v); } catch (e) { /* while the page lives */ }
    connShape = '';
    drawData();
    const again = data.querySelector(`button.conn-view[data-view="${v}"]`);
    if (again) again.focus({ preventScroll: true });
  }

  function summaryOf(t) {
    const total = (t.links || []).reduce((s, l) => s + l.count, 0), failed = (t.links || []).reduce((s, l) => s + l.failed, 0);
    return `since ${clockOf(t.since)} · ${total} interaction${total === 1 ? '' : 's'} on ${(t.links || []).length} link${(t.links || []).length === 1 ? '' : 's'}`
      + ` · ${failed} failed · ${trafficPaused ? 'paused' : 'asked every 2 s'}`;
  }

  function rowsHtml(t, since) {
    const members = focusMembers();
    const rows = (t.recent || []).filter((r) => !kindsOff.has(r.kind) && (!focusNode || touchesFocus(r, members))).slice(0, 60);
    if (!rows.length) return `<tr><td colspan="6" class="muted">${focusNode ? 'Nothing said to it or by it yet.' : 'Nothing yet.'}</td></tr>`;
    return rows.map((r) => `<tr class="${since >= 0 && r.seq > since ? 'new' : ''}${r.ok ? '' : ' failed'}"><td class="mono small">${esc(clockOf(r.at))}</td>`
      + `<td>${esc(nodeTitle(t, r.from))} → ${esc(nodeTitle(t, r.to))}</td><td><span class="kind k-${esc(r.kind)}">${esc(r.kind)}</span></td>`
      + `<td class="mono small what">${esc(r.what)}</td><td class="num">${r.times > 1 ? `×${r.times}` : ''}</td>`
      + `<td class="num">${r.ms ? `${r.ms} ms` : ''}${r.failed ? ` <span class="bad">${r.failed} failed</span>` : ''}</td></tr>`).join('');
  }

  function connectionsData() {
    const view = (v, words, tip) => `<button type="button" class="conn-view" data-view="${v}" aria-pressed="${connView === v}" title="${tip}">${words}</button>`;
    const zoom = connView !== 'sphere' ? '' : `<span class="conn-zoom-tools" role="group" aria-label="How near the sphere is">`
      + `<button type="button" class="conn-zoom" data-zoom="out" title="Farther (the − key, or the wheel)" aria-label="Zoom out"${sphere.zoom <= ZOOM[0] ? ' disabled' : ''}>−</button>`
      + `<button type="button" class="conn-zoom level" data-zoom="whole" id="conn-zoom-level" title="The whole sphere again (the 0 key)" aria-label="The whole sphere again">${Math.round(sphere.zoom * 100)}%</button>`
      + `<button type="button" class="conn-zoom" data-zoom="in" title="Nearer (the + key, or the wheel)" aria-label="Zoom in"${sphere.zoom >= ZOOM[1] ? ' disabled' : ''}>+</button></span>`;
    if (connTab() === 'plugins') return pluginsTab();  // 0.40.0: its second tab
    return `<div class="data-head"><h2>Connections</h2>${connTabs()}<span class="conn-tools">${zoom}<span class="conn-views" role="group" aria-label="How the picture is drawn">`
      + `${view('sphere', 'Sphere', 'The platform at the centre, the interfaces round it, the plugins on the sphere')}${view('columns', 'Columns', 'Who asks, the platform, its plugins, what they reach: in four columns')}</span>`
      + `<button type="button" class="conn-pause" aria-pressed="${trafficPaused}">${trafficPaused ? 'Resume' : 'Pause'}</button></span></div>
      <div class="muted small">who talks to whom on this platform, as it happens: a line for each kind of interaction between two parts</div>
      <p class="error" id="err-connections"></p>
      <div class="muted small" id="conn-summary" aria-live="off">${traffic ? esc(summaryOf(traffic)) : 'Asking the platform…'}</div>
      <div class="conn-picture" id="conn-graph" aria-live="off"></div>
      <div class="muted small" id="conn-note" aria-live="off"></div>
      <h4>Latest</h4><div class="muted small">the newest first; the same thing said again within 30 s is one row, counted</div>
      <table class="list conn-rows"><thead><tr><th>At</th><th>From → to</th><th>Class</th><th>What</th><th class="num">Times</th><th class="num">Took</th></tr></thead>
      <tbody id="conn-rows" aria-live="off"></tbody></table>`;
  }

  // 0.40.0 (the user's answer 8, 2026-11-25: "Two tabs"): Connections' two tabs beside its title, each at its address:
  // Who talks to whom (#connections, Sphere and Columns inside) and Plugins (#connections/plugins)
  const connTab = () => (selected() === CONNECTIONS && hashParts()[1] === 'plugins' ? 'plugins' : 'who');
  const onPluginsTab = () => connTab() === 'plugins';
  const connTabs = () => '<nav class="tabs" role="tablist" aria-label="Connections: its views">'
    + [['who', 'Who talks to whom', CONNECTIONS], ['plugins', 'Plugins', `${CONNECTIONS}/plugins`]].map(([id, words, to]) =>
      `<button type="button" role="tab" class="tab conn-tab" aria-selected="${connTab() === id}" data-select="${to}">${words}</button>`).join('') + '</nav>';
  const NEEDS_SECTIONS = [...SECTIONS, ['databases', 'Database plugins'], ['ai', 'AI plugins']];
  const needsSection = (p) => (p.kind === 'assistant' || p.section === 'ai' ? 'ai' : NEEDS_SECTIONS.some(([s]) => s === p.section) ? p.section : 'machine');
  function needsStateWords(p) {
    const n = p.needs || {};
    if (p.state === 'disabled') return 'disabled';
    if (n.met === false) return n.sort === 'machine' ? 'not for this machine' : 'not met now';
    if (p.state === 'invalid') return `not valid${p.why ? `: ${p.why}` : ''}`;
    return p.state === 'active' || p.state === 'attached' ? 'active' : p.state || 'not asked yet';
  }
  function needsLine(n) {
    if (ND()) return ND().line(n);
    const words = !n || n.declared === false ? 'It has not said what it needs yet' : n.met === false ? `${n.sort === 'machine' ? 'Not for this machine' : 'Not met now'}: ${n.why || ''}`
      : n.met === true ? ((n.rows || []).length ? 'Every need met' : 'It needs nothing of this machine') : 'Some of its needs are not known here';
    return `<p class="nd-line">${esc(words)}</p>`;
  }
  function needsCounts() {
    const all = (needsAnswer && Array.isArray(needsAnswer.plugins) ? needsAnswer.plugins : []).filter((p) => p && typeof p === 'object');
    const cannot = all.filter((p) => p.needs && p.needs.met === false && p.needs.sort === 'machine').length;
    const now = all.filter((p) => p.needs && p.needs.met === false && p.needs.sort !== 'machine').length;
    return { all, cannot, now, listed: all.length - cannot - now };
  }
  // the Plugins tab (r2 3.7; S10): every plugin of the platform by section, the AI ones included; shading means "not for
  // this machine" only (nd-cannot), red "not met now" (nd-now, said in words too); disabled and not valid at full strength,
  // their chip muted
  function pluginsTab() {
    const head = `<div class="data-head"><h2>Connections</h2>${connTabs()}</div><div class="muted small">every plugin of the platform and what it needs of this machine: red, not met now; shaded, not for this machine</div><p class="error" id="err-needs"></p>`;
    if (needsGone) return `${head}<p class="muted">${esc(NEEDS_OLDER)}</p>`;
    if (!needsAnswer) return `${head}<p class="muted loading-words" role="status">Asking the platform…</p>`;
    const c = needsCounts(), net = needsAnswer.internet && typeof needsAnswer.internet === 'object' ? needsAnswer.internet : {};
    const rule = net.rule === 'there' ? 'there' : 'system';
    const sw = needsAnswer.switch ? `<span class="needs-switch" role="group" aria-label="The internet">The internet: `
      + `<button type="button" data-needs="system" aria-pressed="${rule === 'system'}">as this system judges it</button>`
      + `<button type="button" data-needs="there" aria-pressed="${rule === 'there'}">taken as there</button></span>`
      + `<span class="muted small"> ${net.kept ? 'kept in your login' : 'held until the platform restarts'}</span>` : '';
    const how = net.offline ? `Liminal is set offline (${net.offline}): nothing is sent, every internet need is unmet`
      : `Read on this machine, nothing sent: the internet ${net.by ? `as ${net.by} judges it` : 'is not known here'}`;
    const row = (p) => {
      const n = p.needs || {}, cls = n.met === false ? (n.sort === 'machine' ? 'nd-cannot' : 'nd-now') : '';
      const unmet = (Array.isArray(n.rows) ? n.rows : []).filter((r) => r && r.state === 'unmet' && (r.strength || 'required') === 'required');
      const detail = unmet.map((r) => `<div class="small">${esc(r.said || '')}${r.words && r.words !== r.said ? `: ${esc(r.words)}` : ''}${r.how ? ` <span class="muted">(${esc(r.how)})</span>` : ''}</div>`).join('');
      const unknown = (Array.isArray(n.rows) ? n.rows : []).filter((r) => r && r.state === 'unknown').length;
      return `<tr class="needs-row ${cls}${needsPicked === p.name ? ' picked' : ''}"><td class="needs-icon">${icon(p.icon || 'chip', 18)}</td>`
        + `<td><button type="button" class="linklike" data-needs-pick="${esc(p.name)}">${esc(p.title || p.name)}</button></td>`
        + `<td><span class="chip${needsStateWords(p) === 'active' ? ' up' : ''}">${esc(needsStateWords(p))}</span></td>`
        + `<td>${n.met === false ? detail || needsLine(n) : needsLine(n)}${unknown && n.met !== false ? `<div class="small muted">${unknown} not known here</div>` : ''}</td>`
        + `<td><button type="button" data-select="${esc(p.name)}">Its page</button></td></tr>`;
    };
    const sections = NEEDS_SECTIONS.map(([s, title]) => {
      const mine = c.all.filter((p) => needsSection(p) === s);
      return mine.length ? `<h4>${title}</h4><table class="list needs-table"><thead><tr><th></th><th>Plugin</th><th>State</th><th>Its needs</th><th></th></tr></thead><tbody>${mine.map(row).join('')}</tbody></table>` : '';
    }).join('');
    return `${head}<div class="needs-head"><span>${c.listed} listed · ${c.now} not met now · ${c.cannot} not for this machine</span>`
      + `<button type="button" data-needs="again">Read again</button>${sw}</div>`
      + `<div class="muted small">${esc(how)}.${needsAnswer.held === false ? ` ${esc(NEEDS_UNHELD)}` : ''}</div>${sections}`;
  }
  function pluginsSide() {  // M28: the picked row's Needs list; none picked, the counts and what red and shading mean
    const p = needsPicked ? needsRow(needsPicked) : null;
    if (p) {
      return `<h3>${icon(p.icon || 'chip', 20)} ${esc(p.title || p.name)}</h3><div class="muted small">${esc(p.name)} · ${esc(needsStateWords(p))}</div>`
        + `${needsList({ name: p.name, needs: p.needs })}<div class="row"><button type="button" data-select="${esc(p.name)}">Its page</button> `
        + '<button type="button" data-needs-pick="">Every plugin</button></div>';
    }
    const c = needsCounts();
    return `<h3>${icon('plug', 20)} Plugins</h3><div class="muted small">what each plugin needs of this machine</div>`
      + (needsAnswer ? `<dl class="facts"><dt>Listed</dt><dd>${c.listed}</dd><dt>Not met now</dt><dd>${c.now}</dd><dt>Not for this machine</dt><dd>${c.cannot}</dd></dl>` : '')
      + '<h4>Reading it</h4><p class="small">A row in red, said “not met now”, is a plugin this machine could run once something changes: a Windows feature turned on, the internet back, a newer Windows. '
      + 'A shaded row, “not for this machine”, never can here: another system, another processor. Neither is in the list on the left or in the tray; '
      + 'each one’s page says why and what would meet it. A need that cannot be read never hides a plugin: it is “not known here”. Pick a plugin to see its needs.</p>';
  }

  function connectionsSide(t) {
    const counts = {}, classes = (t && t.classes) || {};
    ((t && t.links) || []).forEach((l) => { counts[l.kind] = (counts[l.kind] || 0) + l.count; });
    const legend = CLASS_ORDER.filter((k) => classes[k]).map((k) => `<button type="button" class="legend-item k-${k}" data-kind="${k}" aria-pressed="${!kindsOff.has(k)}">`
      + `<span class="swatch-line" aria-hidden="true"></span><span class="what"><span>${k} <span class="muted">${counts[k] || 0}</span></span><span class="sub">${esc(classes[k])}</span></span></button>`).join('');
    const n = focusNode && t ? ((t.nodes || []).find((x) => x.id === focusNode) || (connView === 'sphere' && sphere.model && sphere.model.byId.get(focusNode)) || null) : null;
    let picked = '';
    if (n && !sidePanel) {  // 0.39.2: with the panel, told under the tool (nodePick)
      const members = focusMembers();
      const mine = (t.links || []).filter((l) => touchesFocus(l, members));
      const rows = mine.map((l) => `<tr><td>${l.from === n.id ? `→ ${esc(nodeTitle(t, l.to))}` : l.to === n.id ? `← ${esc(nodeTitle(t, l.from))}` : `${esc(nodeTitle(t, l.from))} → ${esc(nodeTitle(t, l.to))}`}</td><td><span class="kind k-${esc(l.kind)}">${esc(l.kind)}</span></td>`
        + `<td class="num">${l.count}${l.failed ? ` <span class="bad">(${l.failed} failed)</span>` : ''}</td><td class="num">${l.ms ? `${l.ms} ms` : ''}</td></tr>`).join('');
      picked = `<h4>${esc(n.title)}</h4><div class="muted small">${esc(n.sub || n.role)}${n.role === 'plugin' && n.state ? ` · ${esc(n.state)}` : ''}${members ? ` · built on it: ${esc(n.members.map((p) => p.title).join(', '))}` : ''}</div>
        <div class="row">${n.role === 'plugin' && pluginOf(n.id) ? `<button type="button" data-select="${esc(n.id)}">Its page</button> ` : ''}<button type="button" class="conn-unpick">Every part</button></div>
        ${rows ? `<table class="list conn-links"><thead><tr><th>With</th><th>Class</th><th class="num">Times</th><th class="num">Mean</th></tr></thead><tbody>${rows}</tbody></table>` : '<div class="small muted">Nothing said to it or by it yet.</div>'}`;
    }
    return `<h3>${icon('plug', 20)} Connections</h3><div class="muted small">the platform, its page, its login, its plugins and what they reach</div>${picked}
      <h4>Classes</h4><div class="legend">${legend}</div><div class="muted small">A class switched off leaves the picture and the table.</div>
      <h4>Reading it</h4>${connView === 'sphere' ? `<p class="small">The platform is at the centre, with its login and who asks it (this page, a program) close by.
      Round it, on the middle periphery, the library's interfaces the plugins are built on: what the platform or the login and a plugin say
      to each other is drawn through the plugin's interface. The plugins are on the outer periphery, a sphere, those of one interface
      together, the quiet ones dimmed. What was made or reached with a plugin orbits it: the programs it ran, the hosts and apps it
      reached, the Docker instances it gives. A line's colour is its class and its width how often; it moves while it carried something
      in the last seconds, and a dot runs along it for each new interaction. Drag the sphere, or use the arrow keys, to turn it; it rests
      under the pointer. The wheel, a pinch, + and − bring it nearer or farther (0: the whole sphere again); nearer, Shift and a drag
      moves the picture. Pick a part to bring it to the front and see its own links.</p>` : ''}<p class="small"${connView === 'sphere' ? ' hidden' : ''}>Who asks is on the left: this page, or a program. The platform asks its plugins; the platform and its plugins
      read and keep their settings through the login, under the platform; on the right, what they reach: programs, hosts, the framework's
      other apps. A line's colour is its class and its width how often; it moves while it carried something in the last seconds, and a dot
      runs along it for each new interaction. Pick a box to see its own links.</p>`;
  }

  // 0.39.2: the part picked in the picture, told under the tool: what it is, who it is built on, its links
  function nodePick(t, n) {
    const members = focusMembers();
    const mine = ((t && t.links) || []).filter((l) => touchesFocus(l, members));
    const withWhom = (l) => (l.from === n.id ? `→ ${nodeTitle(t, l.to)}` : l.to === n.id ? `← ${nodeTitle(t, l.from)}` : `${nodeTitle(t, l.from)} → ${nodeTitle(t, l.to)}`);
    return { key: `node:${n.id}`, title: n.title, sub: n.sub || n.role,
      facts: [['Part', n.role], ['State', n.role === 'plugin' ? n.state : ''], ['Built on it', members ? n.members.map((p) => p.title).join(', ') : '']].filter(([, v]) => v),
      sections: [{ title: 'Its links', facts: mine.map((l) => [withWhom(l), `${l.kind} · ${l.count} times${l.failed ? ` (${l.failed} failed)` : ''}${l.ms ? ` · ${l.ms} ms mean` : ''}`]) }],
      note: mine.length ? '' : 'Nothing said to it or by it yet.' };
  }
  function drawConnectionsSide() {  // drawn again with every answer; the legend's button that had the focus keeps it
    if (onPluginsTab()) return;  // 0.40.0: the Plugins tab's own
    const a = document.activeElement, kind = a && side.contains(a) ? a.dataset.kind || (a.classList.contains('conn-unpick') ? '*' : '') : '';
    setSide('connections', connectionsSide(traffic));
    if (sidePanel) {  // 0.39.2: the part picked, under the tool
      const t = traffic, n = focusNode && t ? ((t.nodes || []).find((x) => x.id === focusNode) || (connView === 'sphere' && sphere.model && sphere.model.byId.get(focusNode)) || null) : null;
      if (n) sidePanel.pick(nodePick(t, n));
      else if (sidePanel.picked) sidePanel.unpick();
    }
    const again = kind === '*' ? side.querySelector('.conn-unpick') : kind ? side.querySelector(`[data-kind="${kind}"]`) : null;
    if (again) again.focus({ preventScroll: true });
  }

  function updateConnections(rebuild) {
    const t = traffic, graph = $('conn-graph');
    if (!t || !graph || selected() !== CONNECTIONS) return;
    const sph = connView === 'sphere';  // 0.23.0
    const m = sph ? sphereModel(t) : connectionsModel(t), shape = `${connView}/${shapeOf(m)}`;
    if (rebuild || shape !== connShape || !$('conn-svg')) {
      graph.innerHTML = sph ? sphereSvg(m) : connectionsSvg(m);
      if (sph) { sphere.model = m; sphereBind(m); sphereDraw(); } else { sphere.model = null; fitLabels($('conn-svg')); }
      connShape = shape;
    }
    if (sph) sphereRun();
    paintLinks(t);
    const since = trafficSeq;
    pulses(t, since);
    $('conn-summary').textContent = summaryOf(t);
    $('conn-note').textContent = (m.more ? `${m.more} more reached are not drawn (the table names them). ` : '')
      + ((t.hidden || []).length ? `Not drawn: ${t.hidden.join(', ')} (disabled or not valid, and nothing said to them).` : '');
    $('conn-rows').innerHTML = rowsHtml(t, since);
    trafficSeq = t.seq;
    drawConnectionsSide();
  }

  async function loadTraffic() {  // asked every 2 s while Connections is shown (one ask at a time)
    clearTimeout(trafficTimer);
    const g = ++trafficGen;
    if (selected() !== CONNECTIONS || trafficPaused || document.hidden || onPluginsTab()) return;  // 0.40.0: not while Plugins is shown
    try {
      const t = await api('GET', 'api/traffic?last=200');
      if (g !== trafficGen || selected() !== CONNECTIONS) return;
      traffic = t;
      const err = $('err-connections');
      if (err) err.textContent = '';
      updateConnections(false);
    } catch (e) {
      if (g !== trafficGen) return;
      const err = $('err-connections');
      if (err) err.textContent = e.message;
    }
    if (g === trafficGen && selected() === CONNECTIONS && !trafficPaused && !document.hidden && !onPluginsTab()) trafficTimer = setTimeout(loadTraffic, 2000);
  }

  function pickNode(id) {
    focusNode = focusNode === id ? null : id;
    if (focusNode && connView === 'sphere') sphereAim(focusNode);  // brought to the front
    updateConnections(false);
  }

  function drawData() {
    const sel = selected();
    if (sel === CODEBASE && window.LiminalCodebase) { showCodebase(); return; }  // its panes are the library's while shown
    leaveCodebase();
    const mine = ownShown();  // 0.32.0: the platform's own two views, before a plugin (one named so is shadowed)
    const m = mine ? null : st.machines[sel], a = mine ? null : (st.assistants || []).find((x) => x.name === sel);
    const scrolled = data.scrollTop;
    const own = m && !pending(m) ? ownTabOf(m) : null;  // 0.27.0: one of its own tabs shown
    if (m && hasHook(m, 'check') && !userOff(m) && !unlisted(m) && !own) {  // its check of this PC: asked when shown, again after a minute (0.40.0: not while its needs are unmet)
      const c = checks[m.name];
      if (!c || (!c.loading && Date.now() - c.at > 60000)) setTimeout(() => loadCheck(m.name), 0);
    }
    const db = mine || m || a ? null : dbOf(sel);  // 0.36.0: a database plugin's page (the Databases section)
    const typed = dbTyped();  // a form of a database plugin's being filled: what it holds put back after
    const html = sel === 'machine' ? machineData() : sel === CONNECTIONS ? connectionsData() : mine ? ownData()
      : m ? pluginData(m) : a ? assistantData(a) : db ? dbData(db)
        : st.databases && st.databases.pending ? '<p class="muted loading-words" role="status">Loading the Databases section…</p>'
          : `<p class="muted">Nothing named ${esc(sel)} here.</p>`;
    // a terminal's panel shown stays where it is, the pane drawn anew around it (0.17.0): its box keeps the focus, the
    // on-screen keyboard stays up and a word being composed goes on; else the pane drawn anew and the panel put in its slot
    const panel = m && shells[m.name] ? shells[m.name].panel : null;
    const put = () => {
      if (!(panel && panel.parentNode === data && drawAround(panel, html, m.name))) {
        const typing = !!panel && panel.contains(document.activeElement);
        data.innerHTML = html;
        placeShells(typing);
      }
    };
    if (own) keepFocus(put); else put();  // on one of its own tabs, a filter or a search being typed keeps the focus
    if (db) dbRetype(typed);
    if (sel === CONNECTIONS && !onPluginsTab()) updateConnections(true);
    Charts.draw(data);
    Object.entries(jobs).forEach(([name, j]) => { if (j.open) j.term.attach($(`job-term-${name}`)); });
    Object.values(shells).forEach((sh) => { if (sh.panel && !sh.panel.isConnected) sh.term.attach(null); });  // not shown: not drawn
    syncTab();  // 0.27.0: the tab shown asked (its globe back in its place), one left let go
    sideRows();  // 0.39.2
    data.scrollTop = scrolled;
    if (tabPicked) {  // 0.22.0: the tab now shown keeps the focus a click or a key gave its button
      tabPicked = false;
      const on = data.querySelector('button.tab[aria-selected="true"]');
      if (on) on.focus({ preventScroll: true });
    }
  }
  function drawAround(panel, html, name) {  // the pane's other parts replaced, the panel never taken out (false: no slot for it)
    const t = document.createElement('template');
    t.innerHTML = html;
    const parts = [...t.content.childNodes], at = parts.findIndex((n) => n.nodeType === 1 && n.getAttribute('data-shell-slot') === name);
    if (at < 0) return false;
    [...data.childNodes].forEach((n) => { if (n !== panel) n.remove(); });
    panel.before(...parts.slice(0, at));
    panel.after(...parts.slice(at + 1));
    syncShellPanel(name);
    return true;
  }
  function placeShells(refocus) {  // each terminal's panel in its slot (made, or put back after another view), drawn at its end
    data.querySelectorAll('[data-shell-slot]').forEach((slot) => {
      const name = slot.getAttribute('data-shell-slot'), panel = shellPanelEl(name);
      if (!panel) { slot.remove(); return; }
      slot.replaceWith(panel);
      shells[name].term.attach(panel.querySelector('pre.term'));
      if (refocus) panel.querySelector('textarea.term-input').focus({ preventScroll: true });  // typed in before: typed in still
    });
  }

  // -- the right: the selected one's specifics ----------------------------------------------------------
  function facts(s) {
    // a status's own facts: neither its lists, its charts, its choices nor its summary
    const skip = new Set(['rules', 'services', 'startups', 'processes', 'tables', 'charts', 'options', 'actions', 'forms', 'paths', 'summary', 'present', 'problem', 'valid', 'why', 'onOpen']);
    const flat = Object.entries(s || {}).filter(([k, v]) => !skip.has(k) && v !== '' && v !== null && typeof v !== 'object');
    const nested = Object.entries(s || {}).filter(([k, v]) => !skip.has(k) && v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length);
    const show = (v) => (v === true ? 'yes' : v === false ? 'no' : typeof v === 'object' ? Object.entries(v).map(([a, b]) => `${a} ${b}`).join(', ') : v);
    const rows = [...flat, ...nested].map(([k, v]) => `<dt>${esc(label(k))}</dt><dd>${esc(typeof v === 'object' ? Object.entries(v).map(([a, b]) => `${a}: ${show(b)}`).join('; ') : show(v))}</dd>`);
    return rows.length ? `<dl class="facts">${rows.join('')}</dl>` : '';
  }

  function machineSide() {
    const f = st.machine, d = st.docker;
    return `<h3>${icon('chip', 20)} ${esc(f.host)}</h3><div class="muted small">this machine</div>
      <dl class="facts">
        <dt>System</dt><dd>${esc(f.system)} ${esc(f.release)} on ${esc(f.machine)}</dd>
        <dt>Processor</dt><dd>${esc(f.cpus)} cpus${f.processor ? ` · ${esc(f.processor)}` : ''}</dd>
        <dt>Memory</dt><dd>${esc(f.memoryMb)} MB</dd>
        <dt>Python</dt><dd>${esc(f.python)}</dd>
        <dt>Docker here</dt><dd>${d.pending ? 'loading…' : d.available ? `engine ${esc(d.engine)} (${esc(d.command)})` : esc(d.problem || 'not installed')}${d.wsl ? ` · WSL 2 ${d.wsl.present ? 'present' : 'absent'}` : ''}</dd>
      </dl>
      <h4>Active plugins</h4><div class="small">${(st.active || []).length ? st.active.map(esc).join(', ') : 'none'}</div>
      ${(st.disabled || []).length ? `<h4>Disabled</h4><div class="small">${st.disabled.map(esc).join(', ')}</div>` : ''}
      <h4>Platform</h4><div class="small">${esc(st.app.title)} ${esc(st.app.api ? 'API ' + st.app.api : '')} at ${esc(st.app.url)}</div>`;
  }

  function pluginSide(m) {
    if (pending(m)) return pendingSide(m, 'chip');
    const head = `<h3>${icon(m.icon || 'chip', 20)} ${esc(m.title)} ${chipOf(m)}</h3><div class="muted small">${esc(m.name)}${m.version ? ` · ${esc(m.version)}` : ''}</div>`;
    if (userOff(m)) return `${head}<p class="summary">Disabled: enable it with the switch on its page.</p>${needsList(m)}`;
    const running = m.setup && m.setup.running;
    const steps = unlisted(m) ? [] : m.steps || [];  // not for this machine (0.40.0: or not met now): nothing to set up
    const said = notHere(m) ? `Not for this machine: ${whyOf(m)}` : unmetNow(m) ? `Not met now: ${whyOf(m)}` : invalid(m) ? `Disabled while not valid: ${whyOf(m)}` : stateLine(m);
    const c = hasHook(m, 'check') ? checks[m.name] : null;  // a plugin that checks this PC: its install locked until it passes
    const locked = c !== null && !(c && c.data && (c.data.ready || c.data.installed));
    const off_ = (s) => running || (locked && !PREPARING.includes(s));
    return `${head}<p class="summary">${esc(said)}</p>${m.status && m.status.problem && !invalid(m) ? `<p class="error">${esc(m.status.problem)}</p>` : ''}
      ${unlisted(m) ? '' : facts(m.status)}${needsList(m)}
      ${steps.length ? `<h4>Set up</h4><div class="steps"><button type="button" class="setup accent" data-machine="${esc(m.name)}" ${off_('everything') ? 'disabled' : ''}>Everything</button>
        ${steps.map((s) => `<button type="button" class="step" data-machine="${esc(m.name)}" data-step="${esc(s)}" ${off_(s) ? 'disabled' : ''}>${esc(s)}</button>`).join('')}</div>
        <div class="muted small">${running ? 'Running: its output is in the middle.' : locked ? `The install is locked until this PC meets what it needs (${PREPARING.join(', ')} prepare it).` : 'Each step\'s output shows in the middle as it runs.'}</div>` : ''}`;
  }

  function assistantSide(a) {
    if (pending(a)) return pendingSide(a, 'analysis');
    return `<h3>${icon(a.icon || 'analysis', 20)} ${esc(a.title)} ${chipOf(a)}</h3><div class="muted small">${esc(a.name)}${a.version ? ` · ${esc(a.version)}` : ''}</div>
      <p class="summary">${esc(userOff(a) ? 'Disabled: enable it with the switch on its page.' : unmetNow(a) ? `Not met now: ${whyOf(a)}` : notHere(a) ? `Not for this machine: ${whyOf(a)}` : invalid(a) ? `Disabled while not valid: ${whyOf(a)}` : 'active')}</p>
      <dl class="facts"><dt>vendor</dt><dd>${esc(a.vendor || '')}</dd><dt>model</dt><dd>${esc(a.model || '')}</dd></dl>${needsList(a)}`;
  }

  function drawSide() {
    const sel = selected();
    const m = st.machines[sel], a = (st.assistants || []).find((x) => x.name === sel);
    // 0.41.0: Connections' Plugins tab (0.40.0) draws its side, its row's Needs list among it, as the panel's top
    if (sel === CONNECTIONS) { if (onPluginsTab()) setSide(sideScope(), pluginsSide()); else drawConnectionsSide(); return; }
    if (sel === CODEBASE && window.LiminalCodebase) return;  // drawn with its data (codebase.js)
    if (ownShown()) { setSide(sideScope(), ownSide()); return; }  // 0.32.0: before a plugin of its name, which it shadows
    const db = m || a ? null : dbOf(sel);  // 0.36.0: a database plugin's specifics
    setSide(sideScope(), sel === 'machine' ? machineSide() : m ? pluginSide(m) : a ? assistantSide(a) : db ? dbSide(db) : '');
  }
  // 0.39.2: the right-hand menu's top, the tool picked on the left, in its scope (the tool and its view: another one lets
  // the pick go, the standard's "a pick belongs to one tool and one view"); without side.js, the side whole
  function setSide(scope, html) {
    if (sidePanel) sidePanel.tool(scope, html);
    else side.innerHTML = html;
  }
  // the tool and its view, as the library's standard.json names the platform's tools: machine, plugin, assistant,
  // database, connections, codebase, own; the tab after a plugin's, a database's and the own entry's name
  function sideScope() {
    const sel = selected(), tab = hashParts()[1] || 'main';
    if (sel === CONNECTIONS && onPluginsTab()) return 'connections/plugins';  // 0.41.0: its Plugins tab (0.40.0)
    if (sel === CONNECTIONS) return 'connections';
    if (sel === CODEBASE) return 'codebase';
    if (ownShown()) return `own:${tab}`;
    if (sel === 'machine') return 'machine';
    if (st && st.machines[sel]) return `plugin:${sel}/${tab}`;
    if (st && (st.assistants || []).some((x) => x.name === sel)) return `assistant:${sel}`;
    return `database:${sel}/${tab}`;
  }
  // a row's key: what its table's details name it, else its table and the words of its first cells that are not
  // counts (a count changes from answer to answer, what the row is does not); where those words are another row's
  // too (two programs listening on one address, told apart by their ports), every cell's words, the counts with them
  const cellWords = (c) => (c && typeof c === 'object' ? String(c.text ?? c.title ?? '') : String(c ?? ''));
  const wordsKey = (t, r) => r.filter((c, j) => !(t.columns[j] && t.columns[j].num)).slice(0, 3).map(cellWords).join('|');
  const sharedWords = new WeakMap();  // a table answered: the word keys more than one of its rows has
  function wordsShared(t) {
    let s = sharedWords.get(t);
    if (!s) {
      const seen = new Set();
      s = new Set();
      (t.rows || []).forEach((r) => { const w = wordsKey(t, r); if (seen.has(w)) s.add(w); seen.add(w); });
      sharedWords.set(t, s);
    }
    return s;
  }
  function rowKey(t, r, i) {
    const d = Array.isArray(t.details) ? t.details[i] : null;
    if (d && typeof d === 'object' && d.key) return `${t.title || ''}|${d.key}`;
    const w = wordsKey(t, r);
    return `${t.title || ''}|${wordsShared(t).has(w) ? r.map(cellWords).join('|') : w}`;
  }
  // what the middle picked tells: a globe's item from the globe drawn now, a row from its table's details, else its cells
  function pickFind(key) {
    if (String(key).startsWith('globe:')) {
      const v = tabView;
      return v && v.globe && typeof v.globe.describe === 'function' ? v.globe.describe(key) : null;
    }
    if (String(key).startsWith('node:')) {  // Connections' part: told while it is the one in focus
      const t = traffic, n = focusNode && t && `node:${focusNode}` === key ? ((t.nodes || []).find((x) => x.id === focusNode)
        || (connView === 'sphere' && sphere.model && sphere.model.byId.get(focusNode)) || null) : null;
      return n ? nodePick(t, n) : null;
    }
    if (pickSpecs.has(key)) return pickSpecs.get(key);
    const tr = [...data.querySelectorAll('tr[data-pick]')].find((x) => x.dataset.pick === key);
    return tr ? Side.fromRow(tr) : null;
  }
  // after the middle is drawn: its rows picked into the panel (one set of listeners on the pane), the pick told anew
  function sideRows() {
    if (!sidePanel) return;
    Side.rows(data, { selector: 'tr[data-pick]', panel: sidePanel, describe: (tr, key) => pickSpecs.get(key) || Side.fromRow(tr) });
    sidePanel.refresh(pickFind);
  }
  // the panel's pick changed (a row, the globe, Unpick, Escape): the globe forgets its own, and Connections its part
  function sidePicked(p) {
    const key = p ? String(p.key) : '';
    if (tabView && tabView.globe && typeof tabView.globe.unpick === 'function' && !key.startsWith('globe:')) tabView.globe.unpick();
    if (!p && focusNode && selected() === CONNECTIONS) { focusNode = null; updateConnections(false); }
  }

  // 0.32.0: an address written before names the API tab (#name/api). It opens External API (tabOf) and is written
  // again in place as #name/external, so the address says what is shown (decision C3); the platform's own entry has
  // External API at its own address, so #app/api and #app/external are written again as #app
  // 0.39.2 (Monday list item 33): the World Wide Web tab left the firewalls for a plugin of its own,
  // plugin-platform-worldwideweb (liminal-libs 1.105.0): an address of a firewall's tab (a link, a bookmark, a page left
  // open) goes to that plugin's, once it is listed and the firewall, loaded, declares no such tab. A firewall that still
  // has the tab (an older library) keeps its address.
  const WWW = 'worldwideweb', OLD_WWW = /^firewall-(windows|linux)$/;
  function wwwMoved(name, tab) {
    const fw = st && st.machines && st.machines[name];
    return tab === 'world' && OLD_WWW.test(name || '') && !!fw && !!st.machines[WWW]
      && !declaredTabs(fw).some((t) => t.id === 'world');
  }

  function oldAddress() {
    const [name, tab] = hashParts(), mine = name === OWN && !!window.LiminalInternal;
    const again = mine && (tab === 'api' || tab === 'external') ? `#${OWN}`
      : name && tab === 'api' ? `#${enc(name)}/external`
      : wwwMoved(name, tab) ? `#${WWW}/world` : '';
    try {
      if (again) history.replaceState(null, '', again);
    } catch (e) { /* a page that may not: tabOf reads #name/api as External API all the same */ }
  }

  function draw() {
    oldAddress();
    if (!st) return;
    dbLeft();  // 0.36.0: a database plugin's form, question and answer go with its page
    drawRail();
    drawList();
    drawData();
    drawSide();
    schedule();
    if (selected() === CONNECTIONS && !onPluginsTab()) loadTraffic();
    else { clearTimeout(trafficTimer); trafficGen += 1; }
    if (onPluginsTab() && !needsGone && Date.now() - needsAt > NEEDS_TAB_EVERY * 1000) loadNeeds(false);  // 0.40.0
    if (ownShown()) loadOwn();  // 0.32.0: the platform's own two views, asked while shown (again once a minute old)
    askOnOpen();  // 0.42.2
  }

  // 0.42.2 (the user, 2026-11-27: "GitHub, GitLab, Jenkins, GoCD, Buildbot read when you open their page, signed in
  // (the page asks once)"): a plugin's `onOpen`, the hook its status names for it, is asked once each time its page is
  // opened (picked in the list, its address followed) or this page is loaded again; never on the redraws that follow,
  // on another of its tabs, for the list's lines, or while the ask is under way. The platform gives it beside the
  // status, only to the page a person is signed in at and only for a hook the page may ask (`asks`); a platform before
  // 0.42.2 gives none, and nothing is asked. Its answer is drawn by asking the plugin again at once; a refusal is said
  // at the head of its page, and is not asked again until the page is opened again.
  let opened = '';  // the plugin whose page is open and whose onOpen was asked
  function askOnOpen() {
    const name = selected(), m = st && st.machines ? st.machines[name] : null;
    if (opened && opened !== name) opened = '';  // its page left: asked again once it is opened again
    if (!m || opened === name || off(m) || typeof m.onOpen !== 'string' || !m.onOpen || !(m.asks || []).includes(m.onOpen)) return;
    opened = name;
    api('POST', `api/machines/${enc(name)}/ask`, { hook: m.onOpen, args: [] })
      .then(() => { say(name, ''); refresh(name); })
      .catch((e) => { say(name, e.message); });
  }

  // the platform not answering, said: a terminal on the page stays where it is, typed into still (0.17.0: a view never
  // replaces the field typed in): the trouble said at the head of its plugin's page, the next answer drawing it all
  // again; else the pane says it
  function sayTrouble(e) {
    const line = st && data.querySelector('.term-panel.shell') ? $(`err-${selected()}`) : null;
    if (line) line.textContent = e.message; else data.innerHTML = `<p class="error">${esc(e.message)}</p>`;
  }
  // a job the status says runs is followed (one begun from another page, or before a reload), unless this page follows
  // it already, or was refused its lines (0.42.2: `unread`, set by pollJob for a 401)
  const followJobs = () => Object.values(st.machines).forEach((m) => { if (m.setup && m.setup.running && !(jobs[m.name] && (jobs[m.name].running || jobs[m.name].unread))) follow(m.name, m.setup.action, m.setup.steps); });

  // a platform started before 0.21.0 (the page's files are read from its checkout at each request, its routes are those it
  // started with): the whole status at once, as the page asked it until then
  async function renderWhole(g) {
    let fresh;
    try { fresh = await Promise.all([api('GET', 'api/status'), api('GET', 'api/tray')]); }
    catch (e) { if (g === gen) sayTrouble(e); return; }
    if (g !== gen) return;  // something changed meanwhile: a newer answer is on its way
    [st, tray] = fresh;
    draw();
    followJobs();
  }

  // -- everything asked (0.21.0): the overview at once, then every plugin on its own, each drawn as it answers ----------
  // what the page holds, made of the overview: a plugin it holds already stays as it is until its new answer comes (nothing
  // flickers when everything is asked again); one it does not is known by its name alone, pending
  function held(ov) {
    const was = st || { machines: {}, assistants: [] };
    const blank = (p) => ({ name: p.name, title: p.title, about: p.about, version: p.version, icon: p.icon,
      section: p.section, group: p.group, enabled: p.enabled, hidden: p.hidden,  // 0.31.0: its group under AI plugins
      needs: p.needs || null,  // 0.40.0: its needs, judged by the overview: one unmet leaves the list before its status comes
      state: p.enabled ? 'loading' : 'disabled', valid: null, why: '', pending: true, status: {}, hooks: [], asks: [], steps: [], settings: [], setup: null });
    const machines = {};
    ov.plugins.filter((p) => p.kind === 'machine').forEach((p) => { machines[p.name] = was.machines[p.name] || blank(p); });
    const assistants = ov.plugins.filter((p) => p.kind === 'assistant').map((p) => (was.assistants || []).find((a) => a.name === p.name) || blank(p));
    return { app: ov.app, machine: ov.machine, machines, assistants, disabled: ov.disabled || [], active: (was.active || []).filter((n) => machines[n]),
      docker: was.docker || { pending: true }, instances: was.instances || [], instancesPending: !was.instances || !!was.instancesPending,
      databases: was.databases || { pending: true } };  // 0.36.0: the Databases section, as it was last said
  }
  const unanswered = () => !!st && (Object.values(st.machines).some(pending) || (st.assistants || []).some(pending) || !!st.instancesPending || !!(st.docker && st.docker.pending));
  const unanswering = (p, e) => ({ ...p, pending: false, state: 'invalid', valid: false, why: e.message, status: { present: false, problem: e.message } });

  // some answers in (`names`): counted; while the page is being filled for the first time, drawn at once: the list and the
  // tray (those now active popping in), and the middle and the right when they show this machine or one of them
  function arrived(job, names, count = names.length) {
    job.done += count;
    if (!job.first) { progress(); return; }
    names.forEach((n) => { const p = pluginOf(n); if (p && !off(p)) poppedAt[n] = performance.now(); });
    drawRail();
    drawList();
    const sel = selected();
    if (sel === 'machine' || names.includes(sel)) { drawData(); drawSide(); schedule(); }
  }

  async function render() {
    const g = ++gen, mine = ++asking;
    let job = null;
    // changed under it (a switch thrown meanwhile): what it was told is dropped, as ever; asked again only while the page
    // still waits for a plugin's first answer and no newer ask is on its way
    const dropped = () => {
      if (mine !== asking) return undefined;
      if (unanswered()) return render();
      if (loading === job) { loading = null; progress(); }
      return undefined;
    };
    let ov;
    try { ov = await api('GET', 'api/overview'); }
    catch (e) {
      if (e.status === 404) return renderWhole(g);
      if (g === gen) sayTrouble(e);
      return undefined;
    }
    if (g !== gen) return dropped();
    st = held(ov);
    if (!needsAsking && !needsGone && Date.now() - needsAt > 5000) loadNeeds(false);  // 0.40.0: on its own, beside the plugins
    if (!tray) tray = { app: ov.app.app, icon: ov.app.icon, title: ov.app.title, items: [] };  // the server's once every answer is in
    const names = Object.keys(st.machines);
    job = { first: unanswered(), total: names.length + st.assistants.length, done: 0 };
    loading = job;
    if (job.first) draw(); else progress();
    const asks = names.map(async (name) => {
      let m;
      try { m = await api('GET', `api/machines/${enc(name)}`); }
      catch (e) {  // not answered: said in its place when the page holds nothing of it; what it holds stays otherwise
        if (g !== gen) return;
        if (!pending(st.machines[name])) { arrived(job, [], 1); return; }
        m = unanswering(st.machines[name], e);
      }
      if (g !== gen) return;
      st.machines[name] = m;
      st.active = Object.values(st.machines).filter((x) => !pending(x) && x.state === 'active').map((x) => x.name);
      trayFollows(name, !off(m));
      arrived(job, [name]);
    });
    asks.push((async () => {
      const count = st.assistants.length;
      let got;
      try { got = (await api('GET', 'api/assistants')).assistants || []; }
      catch (e) { if (g !== gen) return; got = st.assistants.map((a) => (pending(a) ? unanswering(a, e) : a)); }
      if (g !== gen) return;
      st.assistants = got;
      got.forEach((a) => trayFollows(a.name, !off(a)));
      arrived(job, got.map((a) => a.name), count);
    })());
    const rest = async (path, keep) => {  // Docker here and the Docker instances: this machine's page
      let got = null;
      try { got = await api('GET', path); } catch (e) { got = null; }
      if (g !== gen) return;
      keep(got);
      if (job.first && selected() === 'machine') { drawData(); drawSide(); }
    };
    asks.push(rest('api/docker', (d) => { if (d) st.docker = d; else if (st.docker.pending) st.docker = { available: false, problem: 'the platform did not say' }; }));
    asks.push(rest('api/instances', (d) => { if (d) st.instances = d.instances || []; st.instancesPending = false; }));
    asks.push(loadDatabases());  // 0.36.0: the Databases section, on its own (a form open keeps what is typed in it)
    await Promise.all(asks);
    if (g !== gen) return dropped();
    try { const t = await api('GET', 'api/tray'); if (g === gen) tray = t; } catch (e) { /* the tray as the answers made it */ }
    if (g !== gen) return dropped();
    if (loading === job) loading = null;
    draw();
    followJobs();
    return undefined;
  }

  // -- the shown plugin asked again while it is on the page, drawn in place: its figures at their interval (the day's
  // every 30 s), its tables every TABLES_EVERY s (a WSL distribution's services, also while it is stopped, so they show once
  // it runs; an admin's services and startups; a firewall's rules) -------------------------------------------------------
  const TABLES_EVERY = 30;
  const tabled = (m) => {
    const s = m.status || {};
    return (s.tables || []).length > 0 || ['rules', 'services', 'startups', 'processes'].some((k) => s[k] && typeof s[k] === 'object');
  };
  function shown() {
    const m = st && st.machines[selected()];
    return m && !off(m) && m.status && (m.status.charts || tabled(m) || pathsOf(m).length) ? m : null;
  }
  function schedule() {
    clearTimeout(live);
    const m = shown();
    if (!m || document.hidden) return;
    // on one of its own tabs (0.27.0) the tab's page is asked on its own: the status only now and then, for its state
    const every = ownTabOf(m) ? TABLES_EVERY : pathRunning(m) ? 1 : !m.status.charts ? TABLES_EVERY : span === 'day' ? 30 : Math.max(1, Number(m.status.charts.interval) || 2);
    live = setTimeout(() => refresh(m.name), every * 1000);
  }
  async function refresh(name) {
    if (selected() !== name) return;  // 0.19.0: one not shown (a search answered after you moved on) leaves the shown one's timer
    clearTimeout(live);
    const g = gen;
    try {
      const was = st.machines[name], charted = !!(was && was.status && was.status.charts);  // the day's figures: a charted plugin's
      const [m, d] = await Promise.all([api('GET', `api/machines/${encodeURIComponent(name)}`),  // (not drawn on one of its own tabs)
        span === 'day' && charted && !ownTabOf(was) ? api('POST', `api/machines/${encodeURIComponent(name)}/ask`, { hook: 'charts', args: ['day'] }) : null]);
      if (g === gen) {  // nothing changed meanwhile (a plugin disabled or enabled, the page asked again)
        if (d) day[name] = d.answer;
        st.machines[name] = m;
        if (selected() === name) redrawShown(m);
        askOnOpen();  // 0.42.2: its onOpen, when this is the first answer that gives it since its page was opened
      }
    } catch (e) { if (g === gen) say(name, e.message); }
    schedule();
  }
  // a button or a box focused in what is drawn again (a row's Remove, a service's Start; a group's or a heading's (+) or
  // (−), a rule's box, Move to: by its table, group and key, 0.16.0) is focused again after: the same one
  const FOCUSED = 'button[data-machine], input[data-machine], select[data-machine]';
  const keyOf = (b) => [b.className, b.dataset.machine, b.dataset.form || b.dataset.hook || '', b.dataset.values || b.dataset.args || '',
    b.dataset.table, b.dataset.group, b.dataset.key].join('|');
  function keepFocus(draw) {
    const a = document.activeElement;
    const key = a && data.contains(a) && a.matches && a.matches(FOCUSED) ? keyOf(a) : null;
    const caret = key && a.matches('input[type="search"], input[type="text"]') ? [a.selectionStart, a.selectionEnd] : null;  // 0.19.0
    draw();
    if (!key || data.contains(a)) return;
    const again = [...data.querySelectorAll(FOCUSED)].find((b) => keyOf(b) === key);
    if (again) again.focus({ preventScroll: true });
    if (again && caret && again.setSelectionRange) again.setSelectionRange(caret[0], caret[1]);  // typing goes on where it was
  }
  // a box of its own (the External API cards, 0.22.0; the Internal API, 0.32.0) drawn again only when its HTML changed
  // (`drawn`, by the plugin's name): a line, a link or a box that had the focus in it has it again (what a plugin
  // learned of its API moves with every answer while its tab is shown)
  function redrawKept(box, html, drawn, name) {
    if (html === drawn[name]) return;
    const parts = () => [...box.querySelectorAll('summary, a[href], button')];
    const at = box.contains(document.activeElement) ? parts().indexOf(document.activeElement) : -1;
    box.innerHTML = html;
    drawn[name] = html;
    if (at >= 0 && parts()[at]) parts()[at].focus({ preventScroll: true });
  }
  function redrawShown(m) {
    if (ownTabOf(m)) { redrawTabFrame(m); return; }  // 0.27.0: one of its own tabs shown, its page asked on its own
    const box = $(`charts-${m.name}`), t = $(`tables-${m.name}`), pz = $(`paths-${m.name}`);
    // its External API tab shown (0.22.0's API tab): its cards alone, below; its Internal API tab (0.32.0): its box
    const onApi = (tabOf(m) === 'external' && !!$(`api-${m.name}`))
      || (tabOf(m) === 'internal' && !!$(`internal-${m.name}`));
    if (pz && !off(m)) {  // its paths drawn again only when they changed: the moving traffic goes on
      const html = pathsHtml(m);
      if (html !== drawnPaths[m.name]) { pz.innerHTML = html; drawnPaths[m.name] = html; }
    }
    if (!onApi) keepFocus(() => {
      if (!off(m) && !m.status.charts && t) {
        t.innerHTML = tables(m) + statTables(m);  // its tables alone: a terminal or a job's panel beside them stays as it is
      } else if (off(m) || !box || !Charts.update(box, chartsOf(m), { id: m.name })) { drawData(); }  // other charts: drawn anew
      else {
        box.classList.remove('loading');
        if (t) t.innerHTML = tables(m) + statTables(m);
      }
    });
    const ac = $(`api-${m.name}`), ic = $(`internal-${m.name}`);
    if (ac) redrawKept(ac, apiInner(m), drawnApis, m.name);  // what it learned of its APIs
    if (ic) redrawKept(ic, internalInner(m), drawnInternal, m.name);  // 0.32.0: what it shares (its page's asks follow)
    drawSide();
    sideRows();  // 0.39.2: the tables drawn again from this answer: their rows marked, the pick told anew
    const sub = list.querySelector(`.item[data-select="${CSS.escape(m.name)}"] .sub`);
    if (sub) sub.textContent = stateLine(m);
  }
  function setSpan(v) {
    if (v === span) return;
    span = v;
    drawData();  // the frame kept, faded while the day is asked
    const m = shown();
    if (m) refresh(m.name);
  }

  // -- what the page asks -------------------------------------------------------------------------------
  async function ask(name, hook, args) {
    try { await api('POST', `api/machines/${encodeURIComponent(name)}/ask`, { hook, args }); }
    catch (e) { say(name, e.message); return false; }
    askTabNow(name);  // 0.27.0: asked from one of its own tabs: that tab's page asked again at once
    await render();
    return true;
  }

  async function choose(name, hook, value) {
    // the choice shows at once, and a UI preference (the theme) is applied to this page as soon as the plugin has
    // it; the rest (its facts, the list) follows once the platform has asked every plugin again (a few seconds)
    const had = document.activeElement && document.activeElement.matches && document.activeElement.matches('button.choice');
    data.querySelectorAll(`button.choice[data-hook="${CSS.escape(hook)}"]`).forEach((b) => {
      const on = b.dataset.value === value;
      b.setAttribute('aria-checked', String(on));
      b.classList.toggle('active', on);
      b.tabIndex = on ? 0 : -1;
    });
    try { await api('POST', `api/machines/${encodeURIComponent(name)}/ask`, { hook, args: [value] }); }
    catch (e) { say(name, e.message); return; }
    say(name, '');
    askTabNow(name);  // 0.27.0: chosen on one of its own tabs: that tab's page asked again at once
    if (window.LiminalTheme) { await window.LiminalTheme.load(); retheme(); }
    await render();
    const again = data.querySelector(`button.choice[data-hook="${CSS.escape(hook)}"][data-value="${CSS.escape(value)}"]`);
    if (again && had) again.focus({ preventScroll: true });
  }

  // a plugin's state in what the page holds (this machine's table, the list, its page and switch, the tray): `answer`
  // is the platform's word on it; without one, the state expected until the platform answers
  function mark(name, on, answer) {
    if (!st.machines[name]) {  // an AI assistant: its row in the list, its icon in the dock (0.10.2)
      st.assistants = (st.assistants || []).map((a) => (a.name !== name ? a : answer
        || { ...a, enabled: on, valid: on ? a.valid : null, why: on ? a.why : '', state: on ? (a.valid === false ? 'invalid' : 'active') : 'disabled' }));
      const a = pluginOf(name);
      trayFollows(name, !!a && !off(a));
      return;
    }
    const m = st.machines[name];
    st.machines[name] = answer || { ...m, enabled: on, valid: on ? true : null, why: '', state: on ? 'active' : 'disabled', asks: on ? m.asks : [],
      status: on ? { ...(m.status || {}), present: true, summary: 'enabling…' } : { present: null, summary: 'disabled: the platform asks it nothing' } };
    const order = Object.keys(st.machines);
    const present = !off(st.machines[name]);
    st.disabled = order.filter((n) => (n === name ? !on : (st.disabled || []).includes(n)));
    st.active = order.filter((n) => (n === name ? present : (st.active || []).includes(n)));
    trayFollows(name, present);
  }

  // a plugin hidden, or visible again: at once on the page, then the platform's tray (0.10.2)
  async function setHidden(name, on, refocus) {
    const p = st && pluginOf(name);
    if (!p) return;
    const was = !!p.hidden;
    const focusHide = () => { const b = data.querySelector(`button.switch[data-hide="${CSS.escape(name)}"]`); if (b) b.focus({ preventScroll: true }); };
    p.hidden = on;
    trayFollows(name, !off(p));
    gen++;
    draw();
    if (refocus) focusHide();
    try {
      const answer = await api('POST', `api/plugins/${encodeURIComponent(name)}/hidden`, { on });
      if (answer && answer.tray) tray = answer.tray;
    } catch (e) {  // put back as it was
      p.hidden = was;
      trayFollows(name, !off(p));
      gen++;
      draw();
      say(name, e.message);
      return;
    }
    gen++;
    const focused = refocus || (document.activeElement && document.activeElement.matches && document.activeElement.matches('button.switch[data-hide]'));
    draw();
    if (focused) focusHide();
  }

  function focusSwitch(name) {
    const again = data.querySelector(`button.switch[data-toggle="${CSS.escape(name)}"]`);
    if (again) again.focus({ preventScroll: true });
  }

  async function setEnabled(name, on, refocus) {
    // every view shows it at once (the tray, this machine's table, the list, the plugin's page and switch), then
    // the platform's answer for the plugin; the rest (the Docker instances a machine runs) once the platform has
    // asked every plugin again, which takes a few seconds with the WSL plugins
    if (!st || !(st.machines[name] || (st.assistants || []).some((a) => a.name === name))) return;
    const before = { machine: st.machines[name], assistants: st.assistants, active: st.active, disabled: st.disabled, tray };
    gen++;
    mark(name, on);
    delete day[name];
    draw();
    if (refocus) focusSwitch(name);
    let answer;
    try { answer = await api('POST', `api/plugins/${encodeURIComponent(name)}/enabled`, { on }); }
    catch (e) {  // put back as it was
      gen++;
      if (before.machine) st.machines[name] = before.machine;
      st.assistants = before.assistants;
      st.active = before.active;
      st.disabled = before.disabled;
      tray = before.tray;
      draw();
      say(name, e.message);
      return;
    }
    gen++;
    mark(name, on, answer);
    const focused = refocus || (document.activeElement && document.activeElement.matches && document.activeElement.matches('button.switch'));
    draw();
    if (focused) focusSwitch(name);
    render();
  }

  // -- jobs: a setup (its steps, everything, the install) or the packages' update, followed in a terminal panel ------------
  async function setup(name, steps) {
    try { await api('POST', `api/machines/${enc(name)}/setup`, steps ? { steps } : {}); }
    catch (e) { say(name, e.message); return; }
    follow(name, 'setup', steps || []);
  }

  async function runJob(name, action) {  // the Install (everything) or the packages' update
    const what = action === 'update' ? shellInto(pluginOf(name) || {}) : '';  // the install chosen, which it updates (0.14.0)
    try { await api('POST', `api/machines/${enc(name)}/job`, { action }); }
    catch (e) { say(name, e.message); return; }
    follow(name, action === 'update' ? 'update' : 'setup', [], what);
  }

  // the panel pops up and follows the job from its start; `startedAt` (0.31.0): the job's own, as its answer said it
  // (else its first read says it): the job this panel follows, which its Cancel names
  function follow(name, action, steps, what, startedAt) {
    const was = jobs[name];
    if (was) { clearTimeout(was.timer); was.term.attach(null); }  // the last job's lines no longer followed (0.17.0)
    jobs[name] = { term: LiminalTerminal.create(null), offset: 0, open: true, action, steps: steps || [], running: true,
      ok: null, timer: null, what: what || '', startedAt: typeof startedAt === 'number' ? startedAt : null };
    say(name, '');
    if (st.machines[name]) st.machines[name].setup = { running: true, action };
    if (selected() === name) { drawData(); drawSide(); }
    if (action === 'hook') {  // 0.19.0: its panel brought into view (the form that started it may be far above it)
      const panel = document.querySelector(`[data-panel="job-${CSS.escape(name)}"]`);
      if (panel) panel.scrollIntoView({ block: 'nearest' });
    }
    pollJob(name);
  }

  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  // what came after `offset`, never what was drawn already (two answers can overlap): the text to draw, the new offset
  function fresh(offset, got) {
    const skip = Math.max(0, offset - (got.from ?? offset));
    return [got.text && got.text.length > skip ? got.text.slice(skip) : '', Math.max(offset, got.offset ?? offset)];
  }

  async function pollJob(name) {  // one read at a time, held by the platform until the job prints more (or 2 s)
    const j = jobs[name];
    if (!j || j.reading) return;
    j.reading = true;
    while (jobs[name] === j) {
      try {
        const got = await api('GET', `api/machines/${enc(name)}/job?since=${j.offset}&wait=2`);
        // 0.31.0: the platform answers with the job its plugin runs now: one begun at another time is not this
        // panel's (this one ended, then another began: from another page, a quick second form) and is followed in a
        // panel of its own, none of its lines in this one, its Cancel naming it
        if (typeof got.startedAt === 'number' && typeof j.startedAt === 'number' && got.startedAt !== j.startedAt) {
          follow(name, got.action || j.action, got.steps, '', got.startedAt);
          break;
        }
        if (typeof got.startedAt === 'number') j.startedAt = got.startedAt;
        const [text, offset] = fresh(j.offset, got);
        j.term.write(text);
        j.offset = offset;
        j.running = !!got.running;
        j.ok = got.ok;
        // 0.31.0: whether it can be cancelled, was asked to stop, has ended so (a platform before it says none of them)
        j.cancels = !!got.cancels;
        j.cancelling = !!got.cancelling || !!j.asked;  // asked on this page: said at once, the platform's word after it
        j.cancelled = !!got.cancelled;
        if (!j.running && got.error) j.term.write(`\n${got.error}\n`);
        else if (!j.running && got.hook && got.answer && got.answer.said) j.term.write(`\n${String(got.answer.said)}\n`);  // 0.19.0: as said (an image's name keeps its case)
      } catch (e) {
        j.term.write(`\n${e.message}\n`);
        j.running = false;
        // 0.42.2: a job's lines and its answer are read from the page alone (GET .../job asks the login, as a
        // terminal's read does). Refused for it (signed out meanwhile, or a platform that holds no login): its words
        // are said here, the job is not followed again from this page while its status still says it runs
        // (followJobs: each try would be refused, and a setup's end draws the page again), and the login is asked at
        // once (signed out: the sign-in, which follows the job again once you are in)
        if (e.status === 401) { j.unread = true; if (trays.length) keepSignedIn(0); }
      }
      syncJob(name);  // its state's words and (0.31.0) its Cancel, in place
      if (!j.running) break;
      if (document.hidden) await pause(1000);
    }
    j.reading = false;
    if (jobs[name] !== j) return;
    askTabNow(name);  // 0.27.0: a job asked from one of its own tabs: that tab's page asked again once it ends
    if (!['setup', 'update'].includes(j.action) && selected() === name) { await refresh(name); return; }  // a hook's: its tables, the focus kept (0.19.0)
    delete checks[name];  // installed now, perhaps: asked again
    await render();
  }

  // 0.31.0: the job asked to stop by its panel's Cancel (POST api/machines/NAME/job/cancel), named by when it began
  // (its startedAt), so a Cancel from a page not told yet that its job has ended never stops the next one. The panel
  // says "cancelling…" at once; the job's lines go on until its hook has seen it and ended, and its end is said there
  // as every job's is. Refused (no job any more, the one named ended and another runs, one that runs to its end, a
  // liminal-libs that cannot cancel): said at the head of its page
  async function cancelJob(name) {
    const j = jobs[name];
    if (!j || !j.running || !j.cancels || j.asked) return;
    j.asked = true;
    j.cancelling = true;
    say(name, '');
    syncJob(name);
    const meant = typeof j.startedAt === 'number' ? { startedAt: j.startedAt } : {};  // none said: the one under way
    try { await api('POST', `api/machines/${enc(name)}/job/cancel`, meant); }
    catch (e) {
      j.asked = false;
      j.cancelling = false;
      if (jobs[name] === j) { syncJob(name); say(name, e.message); }
    }
  }

  // 0.40.0: GET api/needs, every NEEDS_EVERY s while the page is shown (NEEDS_TAB_EVERY s while the Plugins tab is),
  // one ask at a time; `fresh`: this machine read again (Read again). A 404 (a platform or a liminal-libs from before it)
  // stops the asks until a reload. A plugin whose needs changed is asked its status at once
  async function loadNeeds(fresh) {
    clearTimeout(needsTimer);
    if (needsGone) return;
    const again = () => { if (!needsGone) needsTimer = setTimeout(() => loadNeeds(false), (onPluginsTab() ? NEEDS_TAB_EVERY : NEEDS_EVERY) * 1000); };
    if (!fresh && !pageShown()) { again(); return; }
    if (needsAsking) return;
    needsAsking = true;
    const before = needsAnswer, err = (words) => ['err-needs', 'err-needs-facts'].forEach((id) => { const el = $(id); if (el) el.textContent = words; });
    try {
      needsAnswer = await api('GET', `api/needs${fresh ? '?fresh=1' : ''}`);
      err('');
    } catch (e) {
      if (e.status === 404) { needsGone = true; needsAnswer = null; } else err(e.message);
    } finally {
      needsAsking = false;
      needsAt = Date.now();
    }
    if (st) {
      needsChanged(before);
      drawRail();
      drawList();
      const sel = selected();
      if (sel === 'machine' || sel === CONNECTIONS) { drawData(); drawSide(); }
    }
    again();
  }
  function needsChanged(before) {
    if (!before || !needsAnswer || !st) return;
    const was = (name) => { const r = (Array.isArray(before.plugins) ? before.plugins : []).find((p) => p && p.name === name); return r && r.needs ? `${r.needs.met}/${r.needs.sort}` : null; };
    const moved = (Array.isArray(needsAnswer.plugins) ? needsAnswer.plugins : []).filter((p) => p && p.needs && was(p.name) !== null && was(p.name) !== `${p.needs.met}/${p.needs.sort}`);
    const g = gen;
    moved.forEach((p) => {
      if (st.machines[p.name]) {
        api('GET', `api/machines/${enc(p.name)}`).then((m) => {
          if (g !== gen || !st.machines[p.name]) return;
          st.machines[p.name] = m;
          trayFollows(p.name, !off(m) && !unlisted(m));
          drawRail();
          drawList();
          if (selected() === p.name) { drawData(); drawSide(); }
        }).catch(() => { /* asked again with the next */ });
      }
    });
    if (moved.some((p) => (st.assistants || []).some((a) => a.name === p.name))) {
      api('GET', 'api/assistants').then((got) => {
        if (g !== gen) return;
        st.assistants = got.assistants || st.assistants;
        drawRail();
        drawList();
      }).catch(() => { /* asked again with the next */ });
    }
  }
  async function setInternet(rule) {  // the switch at the Plugins tab's head (the user's answer 3)
    try {
      await api('POST', 'api/needs/internet', { rule });
    } catch (e) {
      const el = $('err-needs');
      if (el) el.textContent = e.status === 404 ? NEEDS_NO_SWITCH : e.message;
      return;
    }
    await loadNeeds(false);
  }

  async function loadCheck(name, fresh) {
    const c = checks[name];
    if (c && (c.loading || (!fresh && Date.now() - c.at < 60000))) return;
    checks[name] = { loading: true, at: Date.now() };
    try { checks[name] = { data: await api('GET', `api/machines/${enc(name)}/check`), at: Date.now() }; }
    catch (e) { checks[name] = { error: e.message, at: Date.now() }; }
    if (selected() === name) { drawData(); drawSide(); }
  }

  // -- a login terminal (the user: "the plugin also allows for a user to login through a terminal in to the environment")
  async function openShell(name) {
    const into = shellInto(pluginOf(name) || {});
    if (shells[name] && (!into || !shells[name].into || shells[name].into === into)) { showShell(name); return; }
    if (shells[name]) await closeShell(name);  // another install chosen: its terminal instead
    let got;
    try { got = await api('POST', `api/machines/${enc(name)}/terminal`, {}); }
    catch (e) { say(name, e.message); return; }
    // its panel made once and kept (0.17.0), the cursor followed sideways on a touch screen; a Ctrl held from its key row
    const sh = { term: LiminalTerminal.create(null, { cursor: true, followCursor: () => !!(T && T.touch) }), offset: got.offset, alive: got.alive,
      title: got.title, into, queue: '', sending: null, reading: false, panel: null, ctrl: false };
    shells[name] = sh;
    sh.term.write(got.text);
    drawData();
    showShell(name);
    readShell(name);
  }
  function showShell(name) {  // typed into at once with a mouse or a keyboard; after a finger's tap only brought into view,
    // its keyboard called up by a tap on its lines (0.17.0: none unasked)
    const el = $(`shell-in-${name}`);
    if (el && !autofocus(el)) el.closest('.term-panel').scrollIntoView({ block: 'nearest' });
  }

  // one read at a time, held open by the platform until the shell prints (its echo at once), nothing drawn twice
  async function readShell(name) {
    const sh = shells[name];
    if (!sh || sh.reading) return;
    sh.reading = true;
    while (shells[name] === sh && sh.alive) {
      try {
        const got = await api('GET', `api/machines/${enc(name)}/terminal?since=${sh.offset}&wait=2`);
        const [text, offset] = fresh(sh.offset, got);
        sh.term.write(text);
        sh.offset = offset;
        if (!got.alive) sh.alive = false;
      } catch (e) {
        sh.alive = false;
      }
      if (document.hidden) await pause(1000);
    }
    sh.reading = false;
    if (shells[name] === sh) syncShellPanel(name);  // ended: said so, its key row put away
  }

  function type(name, keys) {  // the keys typed, sent in small batches; the echo comes back through the read held open
    const sh = shells[name];
    if (!sh || !sh.alive || !keys) return;
    sh.queue += keys;
    if (sh.sending) return;
    sh.sending = setTimeout(async () => {
      const out = sh.queue;
      sh.queue = '';
      sh.sending = null;
      try { await api('POST', `api/machines/${enc(name)}/terminal/input`, { data: out }); }
      catch (e) { sh.term.write(`\r\n${e.message}\r\n`); }
    }, 8);
  }

  async function closeShell(name) {
    const sh = shells[name];
    if (!sh) return;
    delete shells[name];  // its read ends with it
    sh.term.attach(null);  // its lines' scrolls and size no longer followed (0.17.0)
    try { await api('POST', `api/machines/${enc(name)}/terminal/close`, {}); } catch (e) { /* gone already */ }
    drawData();
  }

  document.addEventListener('click', (e) => {
    const lb = e.target.closest('#rail button[data-bound]');  // the login's lambda: your account, or back (0.18.0)
    if (lb) { openLogin(!loginOpen); return; }
    if (loginOpen && e.target.closest('#rail [data-select]')) openLogin(false);  // the rail's own icons take you back
    if (sphere.dragged && e.target.closest('#conn-svg')) { sphere.dragged = false; return; }  // the end of a drag picks nothing
    const zb = e.target.closest('button.conn-zoom[data-zoom]');  // Connections: the sphere nearer, farther, whole again (0.24.0)
    if (zb) { if (zb.dataset.zoom === 'whole') sphereWhole(); else sphereZoom(zb.dataset.zoom === 'in' ? 1.3 : 1 / 1.3); return; }
    const cv = e.target.closest('button.conn-view[data-view]');  // Connections: the sphere or the columns
    if (cv) { setConnView(cv.dataset.view); return; }
    const pz = e.target.closest('button.conn-pause');  // Connections: pause or resume the asking
    if (pz) {
      trafficPaused = !trafficPaused;
      pz.setAttribute('aria-pressed', String(trafficPaused));
      pz.textContent = trafficPaused ? 'Resume' : 'Pause';
      if (traffic) $('conn-summary').textContent = summaryOf(traffic);
      if (trafficPaused) { clearTimeout(trafficTimer); trafficGen += 1; } else loadTraffic();
      return;
    }
    const lg = e.target.closest('button.legend-item[data-kind]');  // a class switched off or on
    if (lg) { const k = lg.dataset.kind; if (kindsOff.has(k)) kindsOff.delete(k); else kindsOff.add(k); updateConnections(true); return; }
    if (e.target.closest('button.conn-unpick')) { focusNode = null; updateConnections(false); return; }
    const nd = e.target.closest('#conn-svg [data-node]');  // a box picked, or picked again to let it go
    if (nd) { pickNode(nd.dataset.node); return; }
    if (e.target.closest('#conn-svg')) { if (focusNode) { focusNode = null; updateConnections(false); } return; }
    const sw = e.target.closest('button.switch[data-toggle]');
    if (sw) { setEnabled(sw.dataset.toggle, sw.getAttribute('aria-checked') !== 'true', document.activeElement === sw || e.detail === 0); return; }
    const hs = e.target.closest('button.switch[data-hide]');  // lit: visible, so a click hides it; not lit: shown again
    if (hs) { setHidden(hs.dataset.hide, hs.getAttribute('aria-checked') === 'true', document.activeElement === hs || e.detail === 0); return; }
    const tk = e.target.closest('button[data-term-key]');  // a key of a terminal's key row (0.17.0)
    if (tk) { termKey(tk); return; }
    const cell = fingered() && e.target.matches('table.grouped td.pick') ? e.target : null;  // a finger's tap beside a rule's box: the box's (0.17.0)
    if (cell) { const x = cell.querySelector('input[type="checkbox"]'); if (x && !x.disabled) x.click(); return; }
    const rp = e.target.closest('button.row-pick[data-key], tr[data-pick-row]');  // an install chosen by a click on its row (0.13.0)
    if (rp && (e.target.closest('button.row-pick') || !e.target.closest('button, a, input, select, label'))) { pickRow(rp); return; }
    const ex = e.target.closest('button.expander[data-group]');  // a group opened (+) or closed (−), or a name under it
    if (ex) { toggleGroup(ex); return; }
    const pr = e.target.closest('input.pick-row[data-key]');  // a rule chosen, or not
    if (pr) { pickRows(pr, [pr.dataset.key], pr.checked, pickSel('input.pick-row', pr, `[data-key="${CSS.escape(pr.dataset.key)}"]`)); return; }
    const pg = e.target.closest('input.pick-group[data-group]');  // every rule a group lists chosen, or none; a name's box: its own (0.16.0)
    if (pg) {
      const t = tableOf(pg.dataset.machine, pg.dataset.table), id = pg.dataset.group;
      pickRows(pg, t ? rowsOf(t).filter((r) => r.group === id || r.sub === id).map((r) => r.key) : [], pg.checked,
        pickSel('input.pick-group', pg, `[data-group="${CSS.escape(id)}"]`));
      return;
    }
    const mg = e.target.closest('button.move-go[data-table]');
    if (mg) { if (!mg.disabled) moveChosen(mg); return; }
    const mc = e.target.closest('button.move-clear[data-table]');
    if (mc) { chosenOf(mc.dataset.machine, mc.dataset.table).clear(); redrawTables(mc.dataset.machine, pickSel('select.move-to', mc)); return; }
    const fk = e.target.closest('button.flow-kind[data-tab]');  // 0.27.0: a label's kind on a tab's connections, chosen or not
    if (fk) { refilter(fk); return; }
    const tb = e.target.closest('button.tab[data-tab]');  // 0.22.0: a plugin's tab: Main is the plugin's own address
    if (tb) {
      if (tb.getAttribute('aria-selected') === 'true') return;
      tabPicked = true;
      data.scrollTop = 0;
      location.hash = tb.dataset.tab === 'main' ? tb.dataset.machine : `${tb.dataset.machine}/${tb.dataset.tab}`;
      return;
    }
    const needsAsk = e.target.closest('button[data-needs]');  // 0.40.0: Read again, the internet switch
    if (needsAsk) { if (needsAsk.dataset.needs === 'again') loadNeeds(true); else setInternet(needsAsk.dataset.needs); return; }
    const needsPick = e.target.closest('button[data-needs-pick]');  // a plugin of the Plugins tab picked: its needs on the right
    if (needsPick) { needsPicked = needsPicked === needsPick.dataset.needsPick ? '' : needsPick.dataset.needsPick; drawData(); drawSide(); return; }
    const dd = e.target.closest('button.db-do[data-db-do]');  // 0.36.0: a database plugin's instance, form or question
    if (dd) { if (!dd.disabled) dbDo(dd); return; }
    const pick = e.target.closest('[data-select]');
    if (pick) { location.hash = pick.dataset.select === 'machine' ? '' : pick.dataset.select; return; }
    const sp = e.target.closest('button[data-span]');
    if (sp) { setSpan(sp.dataset.span); return; }
    const c = e.target.closest('button.choice[data-hook]');
    if (c) { if (c.getAttribute('aria-checked') !== 'true') choose(c.dataset.machine, c.dataset.hook, c.dataset.value); return; }
    const ins = e.target.closest('button.install[data-machine]');
    if (ins) { runJob(ins.dataset.machine, 'install'); return; }
    const upd = e.target.closest('button.update[data-machine]');
    if (upd) { runJob(upd.dataset.machine, 'update'); return; }
    const rc = e.target.closest('button.recheck[data-machine]');
    if (rc) { loadCheck(rc.dataset.machine, true); return; }
    const hide = e.target.closest('button.term-hide[data-machine]');
    if (hide) { const j = jobs[hide.dataset.machine]; if (j) j.open = false; drawData(); return; }
    const jc = e.target.closest('button.job-cancel[data-machine]');  // 0.31.0: the job asked to stop, by the one click
    if (jc) { cancelJob(jc.dataset.machine); return; }
    const so = e.target.closest('button.shell-open[data-machine]');
    if (so) { openShell(so.dataset.machine); return; }
    const sc = e.target.closest('button.shell-close[data-machine]');
    if (sc) { closeShell(sc.dataset.machine); return; }
    const go = e.target.closest('button.setup, button.step');
    if (go) { setup(go.dataset.machine, go.dataset.step ? [go.dataset.step] : null); return; }
    const se = e.target.closest('button.settings-open[data-machine]');  // every setting, or the one an entry names (0.15.0)
    if (se) { openForm(se.dataset.machine, se.dataset.variable ? `${SETTINGS}:${se.dataset.variable}` : SETTINGS, {}, se); return; }
    const sf = e.target.closest('button.settings-forget[data-machine]');
    if (sf) { openForm(sf.dataset.machine, `${FORGET}:${sf.dataset.variable}`, { variable: sf.dataset.variable, label: sf.dataset.label }, sf); return; }
    const fo = e.target.closest('button.form-open[data-form]');
    if (fo) {  // one of a plugin's forms, filled with the button's values: asked only once confirmed
      let values = {};
      try { values = JSON.parse(fo.dataset.values || '{}') || {}; } catch (err) { values = {}; }
      openForm(fo.dataset.machine, fo.dataset.form, values, fo);
      return;
    }
    const a = e.target.closest('button.ask');
    if (a && !a.disabled) {  // busy while it is asked (an action may take seconds); the page is drawn again once answered
      a.disabled = true;
      a.setAttribute('aria-busy', 'true');
      ask(a.dataset.machine, a.dataset.hook, JSON.parse(a.dataset.args)).then((ok) => { if (!ok) { a.disabled = false; a.removeAttribute('aria-busy'); } });
    }
  });

  // a right click on a plugin's icon in the tray: hide it, or disable it (the platform's own icon keeps the
  // browser's menu); an AI assistant's too (0.10.2)
  rail.addEventListener('contextmenu', (e) => {
    const b = e.target.closest('button[data-select]');
    const m = b && st && b.dataset.select !== 'machine' ? pluginOf(b.dataset.select) : null;
    if (!m || !window.LiminalMenu) return;
    e.preventDefault();
    const r = b.getBoundingClientRect();
    const keyboard = e.clientX === 0 && e.clientY === 0;  // the menu key, or Shift+F10: beside the icon
    window.LiminalMenu.open({ x: keyboard ? r.left - 170 : e.clientX, y: keyboard ? r.top : e.clientY, title: m.title,
      items: [{ label: 'Hide', run: () => setHidden(m.name, true, false) }, { label: 'Disable', run: () => setEnabled(m.name, false, false) }], from: b });
  });

  // typing into a login terminal, through its hidden text box (as web terminals do): the keys a terminal sends for
  // Enter, the arrows, Tab, Backspace and Ctrl+letter at keydown; text from the box's input, so composed characters
  // (dead keys, other layouts) and a paste arrive whole (Ctrl+Shift+C copies, Ctrl+Shift+V pastes).
  // 0.17.0, a phone's or a tablet's keyboard too: the box keeps one unseen character (KEEP), so a Backspace always has
  // something to delete and reaches the shell (Gboard and others send it as a deletion, not as a key); the word such a
  // keyboard composes is shown at the cursor until it is done, then sent; a Ctrl held from the key row makes the next
  // character typed its control code
  const KEEP = String.fromCharCode(0x200b);  // a zero-width space: unseen, yet a character to delete
  const termBox = (t) => (t && t.closest ? t.closest('.term-input[data-machine]') : null);
  const typedIn = (box) => box.value.split(KEEP).join('');  // what a keyboard put in the box
  function keepBox(box) {  // back to its one character, the caret after it
    if (!box) return;
    if (box.value !== KEEP) box.value = KEEP;
    try { box.setSelectionRange(KEEP.length, KEEP.length); } catch (e) { /* not on the page yet */ }
  }
  function setCtrl(name, on) {  // the key row's Ctrl, held for the next key or let go
    const sh = shells[name];
    if (!sh) return;
    sh.ctrl = on;
    const b = sh.panel && sh.panel.querySelector('[data-term-key="Ctrl"]');
    if (b) b.setAttribute('aria-pressed', String(on));
  }
  function typeKey(name, keys) {  // a key that is not text; under a held Ctrl, an arrow is a word over (as xterm sends it)
    const sh = shells[name];
    if (sh && sh.ctrl) {
      setCtrl(name, false);
      const arrow = /^\x1b\[([ABCD])$/.exec(keys);
      if (arrow) keys = `\x1b[1;5${arrow[1]}`;
    }
    type(name, keys);
  }
  function typeText(name, text) {  // text a keyboard typed; under a held Ctrl, its first character as its control code
    const sh = shells[name];
    if (!sh || !text) return;
    if (sh.ctrl) {
      setCtrl(name, false);
      const code = LiminalTerminal.ctrl(text[0]);
      if (code) text = code + text.slice(1);
    }
    type(name, text.replace(/\r?\n/g, '\r'));
  }
  function composing(box, on) {  // the word a phone's keyboard composes, shown at the terminal's cursor until it is sent
    // (a hardware keyboard's own composing, an IME's or a dead key's, shows nothing new: as before)
    const p = box.closest('.term-panel'), w = p && p.querySelector('.term-composing'), pre = p && p.querySelector('pre.term');
    const text = on && fingered() ? typedIn(box) : '';
    if (!w || !pre) return;
    w.hidden = !text;
    if (!text) return;
    w.textContent = text;
    const c = pre.querySelector('.t-cursor'), panel = p.getBoundingClientRect(), view = pre.getBoundingClientRect();
    const at = c ? c.getBoundingClientRect() : { left: view.left + 10, top: view.bottom - 24 };
    w.style.left = `${Math.round(Math.max(view.left, Math.min(at.left, view.right - w.offsetWidth)) - panel.left)}px`;
    w.style.top = `${Math.round(Math.max(view.top, Math.min(at.top, view.bottom - w.offsetHeight)) - panel.top)}px`;
  }
  data.addEventListener('keydown', (e) => {
    const box = termBox(e.target);
    if (!box || e.isComposing) return;
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) return;  // a character: the input brings it
    if (e.ctrlKey && e.shiftKey && (e.key === 'C' || e.key === 'V' || e.key === 'c' || e.key === 'v')) return;  // copy, paste
    const keys = LiminalTerminal.keys(e);
    if (keys) { e.preventDefault(); typeKey(box.dataset.machine, keys); }
  });
  data.addEventListener('beforeinput', (e) => {  // a keyboard's Backspace as a deletion (0.17.0): sent, the box kept as it is
    const box = termBox(e.target);
    if (!box || e.isComposing || !e.cancelable || !/^delete.*Backward$/.test(e.inputType || '')) return;
    e.preventDefault();
    typeKey(box.dataset.machine, '\x7f');
  });
  data.addEventListener('input', (e) => {
    const box = termBox(e.target);
    if (!box) return;
    const name = box.dataset.machine, sh = shells[name];
    // a word being composed: shown, sent once done; under a held Ctrl, sent at once, its first character the control code
    // (the key row's Ctrl sent the word composed before it, so this one began after it)
    if (e.isComposing) {
      const text = typedIn(box);
      if (sh && sh.ctrl && text) { keepBox(box); composing(box, false); typeText(name, text); return; }
      composing(box, true);
      return;
    }
    const text = typedIn(box), gone = !text && !box.value.includes(KEEP);  // the kept character deleted: a Backspace
    keepBox(box);
    if (text) typeText(name, text);
    else if (gone) typeKey(name, '\x7f');
  });
  data.addEventListener('compositionend', (e) => {
    const box = termBox(e.target);
    if (!box) return;
    composing(box, false);
    const text = typedIn(box);
    keepBox(box);
    if (text) typeText(box.dataset.machine, text);
  });
  data.addEventListener('focusin', (e) => keepBox(termBox(e.target)));
  data.addEventListener('focusout', (e) => { const box = termBox(e.target); if (box) composing(box, false); });
  data.addEventListener('mouseup', (e) => {  // a click in the terminal types into it (a selection made is left to copy)
    if (fingered()) return;  // a finger's tap: tapTerminal, at its click (0.17.0)
    const t = e.target.closest && e.target.closest('.term.interactive[data-machine]');
    if (!t || String(window.getSelection() || '')) return;
    const box = $(`shell-in-${t.dataset.machine}`);
    if (box) box.focus({ preventScroll: true });
  });
  // the window's height with no on-screen keyboard up (0.17.0): as it is while no field is typed in, the tallest since one
  // is (at the same width). Chrome on Android makes the page itself shorter above its keyboard (resizes-content), which
  // LiminalTouch.keyboardOpen does not count
  let roomy = { w: innerWidth, h: innerHeight };
  window.addEventListener('resize', () => {
    if (innerWidth !== roomy.w || !(T && T.isTextField(document.activeElement))) roomy = { w: innerWidth, h: innerHeight };
    else if (innerHeight > roomy.h) roomy.h = innerHeight;
  });
  const keyboardUp = () => !!T && (T.keyboardOpen || innerHeight < roomy.h - 120);
  // a finger's tap on a terminal's lines (0.17.0): its keyboard comes up, even when it was put away with the box still
  // focused (Android's back gesture), and is left as it is when it is up (a word being composed goes on). A word a
  // finger pressed and held there to copy is let go by the next tap (its press keeps the focus in the box, so it
  // collapses nothing); a pen's drag selects to copy as a mouse's does, and is left to copy
  function tapTerminal(e) {
    if (!fingered()) return;
    const t = e.currentTarget, sh = shells[t.dataset.machine], s = window.getSelection();
    if (!sh || !sh.alive) return;
    if (s && !s.isCollapsed && t.contains(s.anchorNode)) {
      if (T.lastInput !== 'touch') return;
      s.removeAllRanges();
    }
    const box = $(`shell-in-${t.dataset.machine}`);
    if (box && !(document.activeElement === box && keyboardUp())) T.raiseKeyboard(box, { preventScroll: true });
  }
  // the key row under a terminal (0.17.0): a key sent as the terminal's. A press on it, or a finger's tap on the lines,
  // leaves the focus in the box (the tap's mouse press would take it to the page), so the keyboard stays up; a pen's
  // press on the lines is a mouse's (it selects to copy)
  data.addEventListener('mousedown', (e) => {
    const t = e.target.closest ? e.target : null;
    if (t && (t.closest('.term-keys button') || (T && T.lastInput === 'touch' && t.closest('.term.interactive[data-machine]')))) e.preventDefault();
  });
  // the word a phone's keyboard is still composing in the box, sent as typed before a key of the key row (0.17.0): Tab
  // completes it, an arrow or ^C comes after it, Ctrl applies to the next character typed and not to it
  function flushBox(name) {
    const sh = shells[name], box = sh && sh.panel && sh.panel.querySelector('textarea.term-input');
    const word = box ? typedIn(box) : '';
    if (!word) return;
    keepBox(box);
    composing(box, false);
    type(name, word.replace(/\r?\n/g, '\r'));
  }
  function termKey(b) {
    const name = b.dataset.machine, sh = shells[name], k = b.dataset.termKey;
    if (!sh || !sh.alive) return;
    flushBox(name);
    if (k === 'Ctrl') { setCtrl(name, !sh.ctrl); return; }
    if (k === 'Paste') { pasteInto(name); return; }
    typeKey(name, k === '^C' ? '\x03' : k === '^D' ? '\x04' : LiminalTerminal.seq(k));
  }
  async function pasteInto(name) {  // what is copied, typed into the shell (this page is on localhost: the browser may let it read it)
    setCtrl(name, false);
    let text = '';
    try { text = await navigator.clipboard.readText(); }
    catch (e) { termSaid(name, 'Paste: the browser did not let this page read what is copied.'); return; }
    if (text) type(name, text.replace(/\r?\n/g, '\r'));
  }
  function termSaid(name, words) {  // a word beside the key row, for a while
    const sh = shells[name], el = sh && sh.panel && sh.panel.querySelector('.term-said');
    if (!el) return;
    el.textContent = words;
    clearTimeout(sh.saidTimer);
    sh.saidTimer = setTimeout(() => { el.textContent = ''; }, 6000);
  }

  // a plugin's tabs (0.27.0: Main, API and its own): the arrow keys, Home and End move to the tab beside, the first or the
  // last and show it, as a tab list's do (Enter and Space as a button's)
  data.addEventListener('keydown', (e) => {
    const tb = e.target.closest && e.target.closest('button.tab[data-tab]');
    if (!tb || e.altKey || e.ctrlKey || e.metaKey || !['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    const all = [...tb.parentElement.querySelectorAll('button.tab[data-tab]')], at = all.indexOf(tb);
    const next = all[e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : (at + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length];
    e.preventDefault();
    if (next && next !== tb) next.click();
  });

  // the radio group's arrow keys move the choice, as a radio group's do
  data.addEventListener('keydown', (e) => {
    const c = e.target.closest && e.target.closest('button.choice[data-hook]');
    if (!c || !['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) return;
    const all = [...c.parentElement.querySelectorAll('button.choice')];
    const next = all[(all.indexOf(c) + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length];
    e.preventDefault();
    next.focus();
    choose(next.dataset.machine, next.dataset.hook, next.dataset.value);
  });

  // Connections: a box picked with Enter or Space too
  data.addEventListener('keydown', (e) => {
    const turn = { ArrowLeft: [-0.14, 0], ArrowRight: [0.14, 0], ArrowUp: [0, -0.14], ArrowDown: [0, 0.14] }[e.key];
    if (turn && e.target.closest && e.target.closest('#conn-svg.sphere')) { e.preventDefault(); sphereTurn(turn[0], turn[1]); return; }
    const nearer = { '+': 1.3, '=': 1.3, '-': 1 / 1.3, _: 1 / 1.3 }[e.key];  // 0.24.0: + and − nearer and farther, 0 the whole sphere
    if ((nearer || e.key === '0') && !e.ctrlKey && !e.metaKey && !e.altKey && e.target.closest && e.target.closest('#conn-svg.sphere')) {
      e.preventDefault();
      if (nearer) sphereZoom(nearer); else sphereWhole();
      return;
    }
    const nd = e.target.closest && e.target.closest('#conn-svg [data-node]');
    if (!nd || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    pickNode(nd.dataset.node);
  });

  // the sphere turned by a drag (a mouse, a pen, a finger sideways: up and down is the page's scroll), resting under a mouse
  data.addEventListener('pointerdown', (e) => {
    if (e.button || !e.target.closest || !e.target.closest('#conn-svg.sphere')) return;
    sphere.fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (sphere.fingers.size === 2) {  // 0.24.0: a second finger: a pinch, nearer or farther
      const [a, b] = [...sphere.fingers.values()];
      sphere.pinch = { gap: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, zoom: sphere.zoom };
      sphere.drag = null;
      return;
    }
    sphere.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: sphere.yaw, pitch: sphere.pitch, ox: sphere.ox, oy: sphere.oy, pan: e.shiftKey, moved: false };
  });
  data.addEventListener('wheel', (e) => {  // 0.24.0: the wheel over the sphere: nearer or farther, about the pointer
    if (!e.target.closest || !e.target.closest('#conn-svg.sphere')) return;
    e.preventDefault();
    const at = svgPoint(e.clientX, e.clientY), by = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    sphereZoom(Math.exp(-by * (e.ctrlKey ? 0.01 : 0.0016)), at[0], at[1]);
  }, { passive: false });
  window.addEventListener('pointermove', (e) => {
    if (sphere.fingers.has(e.pointerId)) sphere.fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (sphere.pinch && sphere.fingers.size >= 2) {  // the fingers apart: nearer; together: farther; about their middle
      const [a, b] = [...sphere.fingers.values()], at = svgPoint((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      sphereZoom((sphere.pinch.zoom * (Math.hypot(a[0] - b[0], a[1] - b[1]) / sphere.pinch.gap)) / sphere.zoom, at[0], at[1]);
      return;
    }
    const d = sphere.drag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 5) return;
    d.moved = true;
    sphere.aim = null;
    if (d.pan) {  // Shift: the picture moved, the sphere as it is turned
      const k = (svgBox() || { k: 1 }).k;
      sphere.ox = d.ox + dx / k;
      sphere.oy = d.oy + dy / k;
      keepInSight();
    } else {
      sphere.yaw = d.yaw + dx * 0.0085;
      sphere.pitch = Math.max(-1.35, Math.min(1.35, d.pitch + dy * 0.0085));
    }
    sphereRun();
  });
  const dragEnd = (e) => {
    sphere.fingers.delete(e.pointerId);
    if (sphere.pinch && sphere.fingers.size < 2) {  // a pinch over: the click that follows picks nothing
      sphere.pinch = null;
      sphere.dragged = true;
      setTimeout(() => { sphere.dragged = false; }, 300);
    }
    const d = sphere.drag;
    if (!d || e.pointerId !== d.id) return;
    sphere.drag = null;
    if (d.moved) { sphere.dragged = true; setTimeout(() => { sphere.dragged = false; }, 300); }  // the click that follows picks nothing
  };
  window.addEventListener('pointerup', dragEnd);
  window.addEventListener('pointercancel', dragEnd);
  data.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && e.target.closest && e.target.closest('#conn-svg.sphere')) sphere.hover = true; });
  data.addEventListener('pointerout', (e) => { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('#conn-svg.sphere')) sphere.hover = false; });
  data.addEventListener('pointerleave', () => { sphere.hover = false; });

  window.addEventListener('hashchange', draw);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { clearTimeout(live); clearTimeout(trafficTimer); pauseTab(); return; }
    syncTab();  // 0.27.0: one of its own tabs shown: asked again at once
    const m = shown();
    if (m) refresh(m.name);
    if (selected() === CONNECTIONS) loadTraffic();
    if (trays.length) keepSignedIn(0);  // back on the page: the login asked at once (signed out meanwhile: the sign-in)
  });

  // the login app the platform inherits (0.18.0): its tray at the rail's end; signed out in your account (the login page
  // held there says so), the platform's sign-in again
  api('GET', 'api/trays').then((d) => { trays = (d && d.trays) || []; drawRail(); if (trays.length) keepSignedIn(); }).catch(() => { trays = []; });
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || !e.data || e.data.liminal !== 'login') return;
    if (!e.data.signedIn) location.reload();
  });

  // 0.18.1 (the user, of being signed out after ten quiet minutes: "Yes, fix both"): the login app started for the
  // platform ends once no page has been in touch with it for ten minutes (LIMINAL_QUIET_SECONDS), and this page was in
  // touch only as it opened, so a reload or your account after that found you signed out while you were using the
  // platform. While the page is open, shown or not, it asks the login every minute whether you are still signed in,
  // which keeps the login in touch (any quiet period over a minute); it ends ten minutes after the platform's last page
  // closes. Signed out meanwhile (in another page, or the session over): the sign-in again. A login that ended anyway
  // (and so lost every session) is started again by the platform and says signed out: the sign-in too. No answer (the
  // platform stopped, or its login could not be started): asked again a minute later, the page left as it is.
  const KEEP_SECONDS = 60;
  let keeping = null;
  function keepSignedIn(after = KEEP_SECONDS) {
    clearTimeout(keeping);
    keeping = setTimeout(async () => {
      let said = null;
      try { said = await api('GET', 'login/api/status'); } catch (e) { said = null; }
      if (said && said.signedIn === false) { location.reload(); return; }
      keepSignedIn();
    }, after * 1000);
  }

  render();
})();
