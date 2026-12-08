/* app/00_head.js — Opening of the UI closure, engine/i18n handles, optional services.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
/* Oman Project Feasibility Checker — UI (v2) */
(function () {
  'use strict';
  const E = window.OFCEngine, T = window.OFCi18n, G = window.OFCGlossary || {};
  const { num } = E._util;
  /* optional outside services (AI, cloud, save prompt) — see services.js; the app works fully without them */
  const SV = window.OFCServices || { get: () => Promise.resolve(undefined), env: () => 'standalone', offered: () => false };

  const SECTORS = ['manufacturing', 'food', 'agriculture', 'fisheries', 'tourism', 'logistics', 'mining', 'energy', 'ict', 'retail', 'health', 'education', 'realestate', 'services', 'other'];
  const GOVS = ['muscat', 'dhofar', 'musandam', 'buraimi', 'dakhiliyah', 'batinahN', 'batinahS', 'sharqiyahN', 'sharqiyahS', 'dhahirah', 'wusta'];
  const PTYPES = ['new', 'expansion', 'upgrade', 'acquisition', 'franchise'];
  const UNITS = ['units', 'tonnes', 'kg', 'litres', 'm3', 'rooms', 'beds', 'seats', 'mwh', 'customers', 'hours', 'yearOutput'];
  const COLORS = { c1: '#00856a', c2: '#3a5ca8', c3: '#b84a2b', c4: '#8a4a96', c5: '#94701f', navy: '#1E4A3C', grid: '#E7DCC8', muted: '#5C5446', good: '#00745C', bad: '#A3321C', ink: '#334155', border: '#CBD5E1', zero: '#8C8273' };
  function chartTheme() { const d = document.documentElement.dataset.theme === 'dark'; Object.assign(COLORS, d ? { grid: '#2F3A35', muted: '#B9B2A4', ink: '#E6E1D6', border: '#4A564F', zero: '#9AA39C' } : { grid: '#E7DCC8', muted: '#5C5446', ink: '#334155', border: '#CBD5E1', zero: '#8C8273' }); if (window.Chart) Chart.defaults.color = COLORS.muted; }
  const SOURCES = {
    pwcCit: { label: 'PwC Worldwide Tax Summaries — Oman, Corporate: Taxes on corporate income (last reviewed 28 Dec 2025)', url: 'https://taxsummaries.pwc.com/oman/corporate/taxes-on-corporate-income' },
    pwcOther: { label: 'PwC Worldwide Tax Summaries — Oman, Corporate: Other taxes (last reviewed 11 Jul 2024)', url: 'https://taxsummaries.pwc.com/oman/corporate/other-taxes' },
    pwcCorp: { label: 'PwC Worldwide Tax Summaries — Oman, Corporate summary (accessed Nov 2026)', url: 'https://taxsummaries.pwc.com/oman/corporate' },
    pwcDed: { label: 'PwC Worldwide Tax Summaries — Oman, Corporate: Deductions (last reviewed 07 Jul 2026)', url: 'https://taxsummaries.pwc.com/oman/corporate/deductions' },
    zonesLaw: { label: 'Royal Decree 38/2025 — Law of Special Economic Zones and Free Zones, in force 14 Apr 2025 (EY tax alert, 7 May 2025; OPAZ Executive Regulations, Decision 81/2026)', url: 'https://www.ey.com/en_gl/technical/tax-alerts/oman-issues-law-on-special-economic-zones-and-free-zones' },
    vatLaw: { label: 'Oman VAT Law, Royal Decree 121/2020 (in force 16 Apr 2021): 5% standard rate; input tax deductible for standard- and zero-rated supplies, not for exempt supplies (PwC Oman summary, last reviewed 11 Jul 2024; PwC taxpayer manual 2021)', url: 'https://taxsummaries.pwc.com/oman/corporate/other-taxes' },
    customsOm: { label: 'Oman Customs — customs exemptions (licensed industries: machinery, equipment, spare parts, raw materials, packaging); GCC common tariff 5% of CIF value', url: 'https://www.customs.gov.om/en/business-services/procedural_services/customs-exemptions/' },
    landMadayn: { label: 'OPAZ — Industrial Estates (Madayn): industrial land at OMR 1 per m² a year for the first five years; rate after year five not stated', url: 'https://opaz.gov.om/en/zones/industrial-estates-madayn' },
    opazZones: { label: 'OPAZ FAQ — standard VAT does not apply in special economic and free zones; customs exemption for exported products', url: 'https://opaz.gov.om/en/support/faq' },
    pwcInd: { label: 'PwC Worldwide Tax Summaries — Oman, Individual: Other taxes (last reviewed 07 Jul 2026)', url: 'https://taxsummaries.pwc.com/oman/individual/other-taxes' }
  };
  const AUTHORITIES = [
    ['au_moc', 'https://www.tejarah.gov.om'], ['au_invest', 'https://investoman.om'], ['au_tax', 'https://www.taxoman.gov.om'], ['au_mol', 'https://www.mol.gov.om'],
    ['au_sme', 'https://gov.om/en/the-authority-for-the-development-of-small-and-medium-enterprises'], ['au_opaz', 'https://www.opaz.gov.om/en'],
    ['au_cbo', 'https://cbo.gov.om'], ['au_ncsi', 'https://www.ncsi.gov.om'], ['au_gov', 'https://gov.om']
  ];

/* app/01_state.js — Application state and local storage.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- state ---------- */
  const KEY = 'ofc.projects.v1', LKEY = 'ofc.lang';
  const S = { lang: 'en', projects: [], currentId: null, step: 1, compare: [], whatIf: zeroWI(), tab: 'cf', storageOk: true, charts: {}, quickForm: null, view: 'home', radv: !!(typeof window !== 'undefined' && window.__advDefault),
    cloud: { status: 'local', db: null, user: null, uid: null }, dirty: new Set(), myShared: [], shared: { items: [], loaded: false }, viewShared: null,
    mc: null, ai: { messages: [], busy: false, text: '', abort: null, task: null }, showMonthly: false, comments: { pid: null, items: [], unsub: null }, glossQ: '' };
  const PREFS_DEF = { theme: 'light', discHidden: false, pview: 'auto', rail: 'auto' };
  const railMini = () => S.prefs.rail === 'mini' || (S.prefs.rail !== 'full' && window.innerWidth < 1280);
  S.prefs = Object.assign({}, PREFS_DEF);
  S.navOpen = false;
  function savePrefs() { lsSet('ofc.prefs', JSON.stringify(S.prefs)); applyTheme(); }
  function applyTheme() {
    let th = S.prefs.theme;
    if (th === 'system') { try { th = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch (e) { th = 'light'; } }
    document.documentElement.dataset.theme = th;
    chartTheme();
  }
  const isDark = () => document.documentElement.dataset.theme === 'dark';
  function zeroWI() { return { price: 0, volume: 0, capex: 0, opex: 0, utilization: 0, rate: 0, delay: 0 }; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { S.storageOk = false; return null; } }
  /** Write to localStorage. When the browser's storage is full, old version snapshots are trimmed (projects are never dropped) and the write retried. */
  function lsSet(k, v) {
    try { localStorage.setItem(k, v); S.storageOk = true; return true; }
    catch (e) {
      const full = e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014);
      if (full && !k.startsWith('ofc.ver.') && trimVersions()) { try { localStorage.setItem(k, v); S.storageOk = true; return true; } catch (e2) { } }
      S.storageOk = false;
      if (!S._storeWarned) { S._storeWarned = true; setTimeout(() => { try { toast(t(full ? 'pm_storeFull' : 'storageOff'), 'error'); } catch (x) { } }, 0); }
      return false;
    }
  }
  /** Halve every project's version history (oldest first). Returns true if anything was removed. */
  function trimVersions() {
    let freed = false;
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i); if (!key || !key.startsWith('ofc.ver.')) continue;
        let list = []; try { list = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { list = []; }
        if (list.length > 1) { localStorage.setItem(key, JSON.stringify(list.slice(0, Math.ceil(list.length / 2)))); freed = true; }
        else if (list.length === 1) { localStorage.removeItem(key); freed = true; }
      }
    } catch (e) { }
    return freed;
  }
  function load() {
    S.lang = lsGet(LKEY) === 'ar' ? 'ar' : 'en';
    try { const pr = JSON.parse(lsGet('ofc.prefs') || 'null'); if (pr && typeof pr === 'object') S.prefs = Object.assign({}, PREFS_DEF, pr); } catch (e) { }
    applyTheme();
    { const raw = lsGet(KEY);
      if (raw) {
        let arr = null; try { arr = JSON.parse(raw); } catch (e) { arr = null; }
        if (!Array.isArray(arr)) { lsSet('ofc.projects.unreadable.' + Date.now(), raw); S.loadWarn = 'pm_storeCorrupt'; S.projects = []; }  // keep the unreadable copy instead of overwriting it
        else { S.projects = []; const skipped = []; for (const x of arr) { try { if (!E.looksLikeProject(x)) throw 0; S.projects.push(E.normalize(E.sanitizeData(x))); } catch (e) { skipped.push(x); } } if (skipped.length) { S.loadWarn = 'pm_storePartial'; lsSet('ofc.projects.skipped.' + Date.now(), JSON.stringify(skipped)); } }
      } }
    try { const c = lsGet('ofc.current'); if (c && S.projects.some(p => p.id === c)) S.currentId = c; } catch (e) { }
  }
  const saveLocal = () => { lsSet(KEY, JSON.stringify(S.projects)); if (S.currentId && !isReadOnly()) lsSet('ofc.current', S.currentId); };
  const saveNow = () => { saveLocal(); flushCloud(); };
  let saveT = null; const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(() => { saveT = null; saveNow(); }, 600); };
  const cur = () => (S.viewShared && S.currentId === S.viewShared.project.id) ? S.viewShared.project : (S.projects.find(p => p.id === S.currentId) || null);
  const isReadOnly = () => !!(S.viewShared && S.currentId === S.viewShared.project.id);
  function touch(p) { if (isReadOnly()) return; p.updatedAt = new Date().toISOString(); S.dirty.add(p.id); saveSoon(); }
  /* undo history (per project, this session only) */
  S.hist = {}; let _histAt = 0, _histPath = '';
  function pushHist(p, path) {
    if (!p || isReadOnly()) return; const now = Date.now();
    if (path && path === _histPath && now - _histAt < 1500) { _histAt = now; return; }  // one step per burst of typing in a field
    _histAt = now; _histPath = path || '';
    const h = S.hist[p.id] || (S.hist[p.id] = []); const snap = JSON.stringify(p);
    if (h[h.length - 1] !== snap) h.push(snap); if (h.length > 40) h.shift();
    const ub = document.querySelectorAll('[data-action=undo]'); ub.forEach(b => { b.disabled = false; });
  }
  const canUndo = p => !!(p && S.hist[p.id] && S.hist[p.id].length);
  function undo() {
    const p = cur(); if (!canUndo(p) || isReadOnly()) return;
    const prev = JSON.parse(S.hist[p.id].pop()); _histPath = '';
    Object.keys(p).forEach(k => { if (!(k in prev)) delete p[k]; }); Object.assign(p, prev); touch(p); { const y = window.scrollY; render(); window.scrollTo({ top: y }); } toast(t('undone'));
  }
  const STEP_SECS = { 1: ['info'], 2: ['capex', 'costEst'], 3: ['revenue'], 4: ['opex', 'staff'], 5: ['fin'], 6: ['impact'], 8: ['market'], 9: ['tech'], 10: ['reg'] };

/* app/02_format.js — Translation and number formatting, path helpers, cached analysis.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- i18n & formatting ---------- */
  function t(k, x) {
    const e = T[k]; let s = e ? e[S.lang === 'ar' ? 1 : 0] : k;
    if (x) for (const key in x) s = s.split('{' + key + '}').join(x[key]);
    return s;
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 0 });
  const nf2 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  function compact(v) { v = Math.round(v) === 0 ? 0 : v; const a = Math.abs(v); if (a >= 1e6) return (v / 1e6).toFixed(2) + 'M'; if (a >= 1e4) return (v / 1e3).toFixed(1) + 'k'; return nf0.format(Math.round(v)); }
  /** The open project's currency (a 'stated' problem may be in USD) and whether small amounts keep their cents, as textbook answers do. */
  function curInfo() { const c = typeof cur === 'function' ? cur() : null; const code = String((c && c.info && c.info.currency) || 'OMR').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3) || 'OMR'; return { code, cents: !!(c && c.simple && c.simple.basis === 'stated') }; }
  function moneyTxt(v, c) {
    if (v == null || !Number.isFinite(v)) return t('na');
    const k = curInfo(), small = k.cents && Math.abs(v) < 1e5;
    const s = small ? nf2.format(Math.round(v * 100) / 100 || 0) : c ? compact(v) : nf0.format(Math.round(v) || 0);
    if (S.lang === 'ar') return s + ' ' + ({ OMR: 'ر.ع.', USD: 'دولار', EUR: 'يورو', SAR: 'ر.س.', AED: 'د.إ.' }[k.code] || k.code);
    return k.code === 'USD' ? (s[0] === '-' ? '-$' + s.slice(1) : '$' + s) : k.code + ' ' + s;
  }
  const N = s => `<span class="num" dir="ltr">${s}</span>`;
  const money = (v, c) => N(esc(moneyTxt(v, c)));
  const pctTxt = (v, d = 1) => v == null || !Number.isFinite(v) ? t('na') : (v * 100).toFixed(d) + '%';
  const pctH = (v, d) => N(pctTxt(v, d));
  function irrH(r) { if (!r || r.value == null) return esc(t(r && r.status === 'error' ? 'irrError' : 'undefinedIrr')); if (r.status === 'multiple') return N(r.roots.map(x => pctTxt(x)).join(' / ')) + ` <span class="small">(${esc(t('irrAmbig'))})</span>`; return N(pctTxt(r.value)) + (r.status === 'repeated' ? ` <span class="small">(${esc(t('irrRepeated'))})</span>` : ''); }
  const yrsH = v => v == null ? esc(t('never')) : N(esc(t('years', { n: nf1.format(v) })));
  const numH = (v, d = 0) => v == null || !Number.isFinite(v) ? t('na') : N(d ? nf2.format(v) : nf0.format(Math.round(v) || 0));
  const unitLabel = u => UNITS.includes(u) ? t('u_' + u) : (u || t('u_units'));
  /** One unit, for “per …” text: tonne, unit, litre (Arabic is the same word). */
  const unitOne = u => (S.lang === 'ar' ? unitLabel(u) : ({ tonnes: 'tonne', units: 'unit', litres: 'litre' }[u] || unitLabel(u)));
  const pname = p => (p && p.info.name && p.info.name.trim()) || t('untitled');
  const prodName = (q, i) => (q && q.name && q.name.trim()) || t('productN', { n: i + 1 });

  /** Only http(s) links may come from data; anything else (javascript:, data:, …) is shown as text. */
  const safeUrl = u => { const v = String(u == null ? '' : u).trim(); return /^https?:\/\/[^\s"'<>]+$/i.test(v) ? v : ''; };
  /* ---------- path helpers ---------- */
  function getPath(o, path) { return path.split('.').reduce((a, k) => a == null ? a : a[k], o); }
  function setPath(o, path, v) { const ks = path.split('.'); let a = o; for (let i = 0; i < ks.length - 1; i++) { if (a[ks[i]] == null) a[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {}; a = a[ks[i]]; } a[ks[ks.length - 1]] = v; }

  /* ---------- analysis (cached) ---------- */
  const cache = new Map();
  function analysis(p, full) {
    const key = JSON.stringify(p) + (full ? '|f' : '');
    if (cache.has(key)) return cache.get(key);
    const res = E.compute(p), val = E.validate(p), adverse = E.adverseNpv(p);
    const dec = E.decide(res, adverse), conf = E.confidence(p, val);
    const a = { res, val, adverse, dec, conf, m: res.metrics };
    if (full) { a.sc = E.scenarios(p); a.sens = E.sensitivity(p); a.torn = E.tornado(p); a.bec = E.breakEvenCurve(res); a.impact = E.impact(res); a.monthly = E.monthly(res); }
    if (cache.size > 60) cache.clear();
    cache.set(key, a);
    return a;
  }
  const mcFresh = p => S.mc && S.mc.summary && S.mc.key === mcKey(p) ? S.mc.summary : null;
  function mcKey(p) { const c = JSON.parse(JSON.stringify(p)); delete c.updatedAt; delete c.share; delete c.riskUi; delete c.stress; return JSON.stringify(c); }
  window.OFC = { S, analysis, t, E, moneyTxt, pctTxt, pname, prodName, unitLabel, SOURCES, AUTHORITIES, getCharts: () => S.charts, mcFresh, explainText, lang: () => S.lang };

/* app/03_ui_primitives.js — Form fields, chips, icons.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- UI primitives ---------- */
  function toast(msg, type) {
    const d = document.createElement('div'); d.className = 'toast ' + (type || ''); d.textContent = msg; d.setAttribute('role', 'status');
    document.body.appendChild(d); setTimeout(() => d.remove(), 3800);
  }
  /** Keyboard behaviour shared by dialogs: Escape closes, Tab stays inside, focus returns to the control that opened it. */
  function dialogKeys(bg) {
    const opener = document.activeElement;
    const close = () => { if (!bg.isConnected) return; bg.remove(); if (opener && opener.isConnected && typeof opener.focus === 'function') opener.focus(); };
    bg.addEventListener('keydown', ev => {
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); return; }
      if (ev.key !== 'Tab') return;
      const f = [...bg.querySelectorAll('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (!bg.contains(a)) { ev.preventDefault(); first.focus(); }
      else if (ev.shiftKey && a === first) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && a === last) { ev.preventDefault(); first.focus(); }
    });
    return close;
  }
  let _dlgN = 0;
  function modal(title, body, okLabel, onOk) {
    const bg = document.createElement('div'); bg.className = 'modal-bg'; const id = 'dlg' + (++_dlgN);
    bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="${id}t" aria-describedby="${id}d"><h3 id="${id}t">${esc(title)}</h3><p class="small" id="${id}d">${esc(body)}</p><div class="btns" style="justify-content:flex-end;margin-top:16px"><button class="btn" data-m="c">${t('cancel')}</button><button class="btn pri" data-m="o">${esc(okLabel || t('confirm'))}</button></div></div>`;
    const close = dialogKeys(bg);
    bg.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (e.target === bg || (b && b.dataset.m === 'c')) close(); else if (b && b.dataset.m === 'o') { bg.remove(); onOk(); } });
    document.body.appendChild(bg); bg.querySelector('[data-m=o]').focus();
  }
  const opt = (v, label, sel) => `<option value="${esc(v)}"${String(sel) === String(v) ? ' selected' : ''}>${esc(label)}</option>`;
  const gl = k => G[k] ? `<button type="button" class="gl" data-gl="${k}" aria-label="${esc(S.lang === 'ar' ? 'ما معنى هذا؟' : 'What is this?')}" title="${esc(G[k][S.lang === 'ar' ? 3 : 2])}">?</button>` : '';

  function fld(path, o = {}) {
    const p = o.obj || cur();
    const v = getPath(p, path);
    const id = 'f_' + path.replace(/\./g, '_');
    const key = path.split('.').pop();
    const label = o.label ? t(o.label) : t('f_' + key);
    const dis = o.disabled || isReadOnly() ? ' disabled' : '';
    const attrs = `id="${id}" data-path="${path}" data-kind="${o.type || 'number'}"${o.rerender ? ' data-rerender="1"' : ''}${o.sec ? ` data-sec="${o.sec}"` : ''}${dis}`;
    let c;
    if (o.type === 'text') c = `<input type="text" ${attrs} maxlength="${o.maxlength || 200}" value="${esc(v)}" placeholder="${esc(o.ph || '')}">`;
    else if (o.type === 'textarea') c = `<textarea ${attrs} maxlength="${o.maxlength || 4000}">${esc(v)}</textarea>`;
    else if (o.type === 'select') c = `<select ${attrs}>${o.options.map(([val, lab]) => opt(val, lab, v)).join('')}</select>`;
    else if (o.type === 'checkbox') return `<div class="field ${o.cls || ''}" data-field="${path}"><label class="check"><input type="checkbox" ${attrs}${v ? ' checked' : ''}> ${esc(label)}${o.gl ? gl(o.gl) : ''}</label>${o.help ? `<div class="help">${esc(t(o.help))}</div>` : ''}</div>`;
    else c = `<input type="number" inputmode="decimal" step="${o.step || 'any'}" ${o.min != null ? `min="${o.min}"` : ''} ${o.max != null ? `max="${o.max}"` : ''} ${attrs} value="${v === '' || v == null ? '' : esc(v)}"${o.ph != null ? ` placeholder="${esc(o.ph)}"` : ''}>`;
    if (o.unit) c = `<div class="inp">${c}<span>${esc(o.unit)}</span></div>`;
    return `<div class="field ${o.cls || ''}" data-field="${path}"><label for="${id}">${esc(label)}${o.gl ? gl(o.gl) : ''}${o.badge || ''}</label>${c}${o.help ? `<div class="help">${esc(t(o.help))}</div>` : ''}${o.helpTxt ? `<div class="help"${o.helpId ? ` id="${o.helpId}"` : ''}>${o.helpTxt}</div>` : ''}<div class="err" data-err-for="${path}"></div></div>`;
  }
  /** compact cell input for tables */
  function cin(path, o = {}) {
    const p = cur(); const v = getPath(p, path); const dis = o.disabled || isReadOnly() ? ' disabled' : '';
    const base = `data-path="${path}" data-kind="${o.type || 'number'}"${o.rerender ? ' data-rerender="1"' : ''}${o.sec ? ` data-sec="${o.sec}"` : ''}${dis} aria-label="${esc(o.aria || path)}"`;
    if (o.type === 'select') return `<select ${base}>${o.options.map(([a, b]) => opt(a, b, v)).join('')}</select>`;
    if (o.type === 'checkbox') return `<input type="checkbox" ${base}${v ? ' checked' : ''}>`;
    if (o.type === 'text') return `<input type="text" ${base} maxlength="${o.maxlength || 200}" value="${esc(v)}" placeholder="${esc(o.ph || '')}">`;
    return `<input type="number" step="any" ${o.min != null ? `min="${o.min}"` : ''} ${base} value="${v === '' || v == null ? '' : esc(v)}" style="${o.w ? 'width:' + o.w : ''}">`;
  }
  const OMR = () => S.lang === 'ar' ? 'ر.ع.' : 'OMR';
  const YRS = () => S.lang === 'ar' ? 'سنة' : 'yrs';
  const srcBadge = (key) => `<span class="badge src" title="${esc(SOURCES[key].label)}">${S.lang === 'ar' ? 'مصدر' : 'Sourced'}</span>`;
  const isIllus = (path, v) => ILLUS[path] !== undefined && Number(v) === ILLUS[path];
  const illBadge = (path) => `<span class="badge ill" data-ill="${path}" title="${esc(t('illTip'))}"${path && !isIllus(path, getPath(cur(), path)) ? ' hidden' : ''}>${esc(t('illLabel'))}</span>`;

/* app/04_layout.js — Page layout, navigation, routing and render.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- layout ---------- */
  const VIEWS = ['home', 'projects', 'step', 'validate', 'wizard', 'results', 'compare', 'data', 'sources', 'help'];
  function cloudBadge() {
    const st = S.cloud.status;
    const txt = st === 'on' ? t(SV.env() === 'claude' ? 'cloudOn' : 'cloudOnCfg') : st === 'syncing' ? t('cloudSyncing') : st === 'error' ? t('cloudErr') : t('cloudLocal');
    return `<span class="cloud ${st}" id="cloudBadge" title="${esc(txt)}"><i></i>${esc(txt)}</span>`;
  }
  function updateCloudBadge() { const b = document.getElementById('cloudBadge'); if (b) b.outerHTML = cloudBadge(); }
  const NAVI = { list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
    home: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    project: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
    compare: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    help: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M9 8h6"/>',
    data: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', collapse: '<path d="M4 4v16M20 12H9M13 8l-4 4 4 4"/>', expand: '<path d="M4 4v16M9 12h11M16 8l4 4-4 4"/>', bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', sample: '<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/><path d="M7.5 15h9"/>'
  };
  const navIcon = n => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NAVI[n]}</svg>`;
  function shell() {
    document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
    document.title = t('appName');
    const pc = cur();
    const nav = [['home', 'navHome', 'home', S.view === 'home' || S.view === 'quick']];
    if (pc) nav.push([pc && (() => { try { return analysis(pc).val.ok; } catch (e) { return false; } })() ? 'results' : 'wizard', 'navProject', 'project', S.view === 'wizard' || S.view === 'results']);
    nav.push(['projects', 'navProjects', 'list', S.view === 'projects'], ['compare', 'navCompare', 'compare', S.view === 'compare'], ['data', 'navData', 'data', S.view === 'data'], ['help', 'navHelp', 'help', S.view === 'help' || S.view === 'sources']);
    const navLinks = nav.map(([v, k, ic, on]) => `<a href="#${v}" class="${on ? 'on' : ''}"${on ? ' aria-current="page"' : ''} title="${esc(t(k) + (k === 'navProject' && pc ? ': ' + pname(pc) : ''))}">${navIcon(ic)}<span class="nl"><span>${esc(t(k))}</span>${k === 'navProject' && pc ? `<small>${esc(pname(pc))}</small>` : ''}</span></a>`).join('');
    document.getElementById('app').innerHTML = `
      <a class="skip" href="#main" data-action="skip">${esc(t('skipMain'))}</a>
      <header class="top"><div class="top-in">
        <a class="brand" href="#home">${logo()}<span class="bt"><b>${esc(S.lang === 'ar' ? 'مدقق الجدوى للمشاريع' : 'Oman Feasibility Checker')}</b><small>${esc(S.lang === 'ar' ? 'Oman Feasibility Checker' : 'مدقق الجدوى للمشاريع في عُمان')}</small></span></a>
        <span class="top-sp"></span>${cloudBadge()}
        <button class="iconbtn" data-action="theme" aria-pressed="${isDark() ? 'true' : 'false'}" aria-label="${esc(t(isDark() ? 'toLight' : 'toDark'))}" title="${esc(t(isDark() ? 'toLight' : 'toDark'))}">${isDark() ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'}</button>
        <button class="lang" data-action="lang" lang="${S.lang === 'ar' ? 'en' : 'ar'}">${esc(t('lang'))}</button>
        <button class="menuBtn" data-action="navToggle" aria-expanded="${S.navOpen ? 'true' : 'false'}" aria-controls="mainNav">${esc(t('menu'))}</button>
      </div>${band()}</header>
      <div class="frame${S.prefs.rail === 'mini' ? ' mini' : S.prefs.rail === 'full' ? ' full' : ''}">
        <div class="railcol"><nav class="nav rail${S.navOpen ? ' open' : ''}" id="mainNav" aria-label="${esc(t('navLabel'))}">
          ${navLinks}
          <div class="rail-sec" role="group" aria-label="${esc(t('railStart'))}"><span class="rail-h">${esc(t('railStart'))}</span>
            <button class="rail-btn pri" data-action="new" title="${esc(t('railNew'))}">${navIcon('plus')}<span class="nl"><span>${esc(t('railNew'))}</span></span></button>
            <button class="rail-btn" data-action="caseMenu" title="${esc(t('railCases'))}">${navIcon('sample')}<span class="nl"><span>${esc(t('railCases'))}</span></span></button>
          </div>
          <button class="rail-btn rail-toggle" data-action="railMini" aria-pressed="${railMini() ? 'true' : 'false'}" title="${esc(t(railMini() ? 'railExpand' : 'railCollapse'))}">${navIcon(railMini() ? 'expand' : 'collapse')}<span class="nl"><span>${esc(t(railMini() ? 'railExpand' : 'railCollapse'))}</span></span></button>
        </nav></div>
        <div class="frame-main">
          ${S.prefs.discHidden ? '' : `<aside class="disc" aria-label="${esc(t('noticeLabel'))}"><div>${icon('info')}<span>${esc(t('disclaimer'))}</span><button class="discX" data-action="discClose" aria-label="${esc(t('hideNotice'))}">×</button></div></aside>`}
          <main id="main" tabindex="-1"></main>
        </div>
      </div>`;
  }
  function band() { return `<svg class="band" width="100%" height="22" aria-hidden="true"><defs><pattern id="omStar" width="24" height="22" patternUnits="userSpaceOnUse"><path d="M12 2.5l2.8 6.2 6.2 2.3-6.2 2.3L12 19.5l-2.8-6.2L3 11l6.2-2.3z" fill="none" stroke="#D9A441" stroke-width="1.1"/><rect x="8.5" y="7.5" width="7" height="7" transform="rotate(45 12 11)" fill="none" stroke="#B85A3C" stroke-width="0.9"/></pattern></defs><rect width="100%" height="22" fill="url(#omStar)"/></svg>`; }
  function logo() { return `<svg width="34" height="40" viewBox="0 0 38 44" aria-hidden="true"><path d="M2 43V19C2 9 9.5 2 19 2s17 7 17 17v24" fill="none" stroke="#D9A441" stroke-width="2.6"/><path d="M10 43V22c0-5 4-9 9-9s9 4 9 9v21" fill="none" stroke="#F3EADB" stroke-width="2"/><path d="M15 32l3-4 3 2.5 4-6" fill="none" stroke="#F3EADB" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
  function icon(n) {
    const p = { info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>', warn: '<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17h.01"/>', bad: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>', spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>' }[n];
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;margin-top:2px">${p}</svg>`;
  }
  const statusIcon = s => icon(s === 'attractive' ? 'ok' : s === 'borderline' ? 'warn' : 'bad');
  const chip = (st) => `<span class="chip ${st}">${statusIcon(st)}${esc(t('st_' + st))}</span>`;

  function route() {
    const h = (location.hash || '#home').slice(1);
    S.view = VIEWS.includes(h) ? h : 'home'; S.navOpen = false;
    if ((S.view === 'wizard' || S.view === 'results') && !cur()) {
      if (S.view === 'wizard') newProject(false); else S.view = 'home';
    }
    if (S.view === 'wizard' && isReadOnly()) S.view = 'results';
    render();
  }
  function go(v) { if (location.hash === '#' + v) route(); else location.hash = v; }
  function render() {
    destroyCharts(); closeGloss();
    if (S.comments.unsub) { try { S.comments.unsub(); } catch (e) { } S.comments = { pid: null, items: [], unsub: null }; }
    shell();
    
    const m = document.getElementById('main');
    try {
      m.innerHTML = ({ home: vHome, projects: vProjects, step: vStepPage, validate: vValidate, quick: vQuick, wizard: vWizard, results: vResults, compare: vCompare, data: vData, sources: vMethods, help: vMethods }[S.view])();
      if (S.view === 'wizard' || (S.view === 'results' && S.drawer)) updateLive();
      if (S.view === 'sources') { const ss = document.getElementById('sourcesSec'); if (ss) setTimeout(() => ss.scrollIntoView(), 0); }
      if (S.view === 'results' && cur()) { snapshot(cur()); afterResults(); subscribeComments(); }
      if (S.view === 'compare') drawCompare();
      if (S.view === 'quick') renderQuickResults();
      if (S._railApply) S._railApply();
    } catch (err) {
      // never leave a blank page: show what happened and the ways out; the saved projects are untouched
      console.error(err);
      m.innerHTML = `<div class="card err-card" role="alert"><h1 class="h3">${esc(t('er_title'))}</h1><p>${esc(t('er_text'))}</p><p class="small" dir="ltr">${esc(String(err && err.message || err).slice(0, 300))}</p>
        <div class="btns"><a class="btn pri" href="#home">${esc(t('er_home'))}</a><button class="btn" data-action="backup">${esc(t('er_backup'))}</button></div></div>`;
    }
    window.scrollTo({ top: 0 });
    maybeTour();
  }

/* app/05_projects.js — Project management: open, duplicate, delete.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- project management ---------- */
  function newProject(navigate = true, kind) {
    S.viewShared = null;
    const p = E.defaultProject(); p.simple = E.defaultSimple(); if (kind === 'saving') p.simple.kind = 'saving'; E.applySimple(p, S.lang); S.projects.unshift(p); S.currentId = p.id; S.step = 1; S.whatIf = zeroWI(); S.dirty.add(p.id); saveNow();
    if (navigate) go('wizard');
  }
  function openProject(id, view) {
    S.viewShared = null; S.currentId = id; S.whatIf = zeroWI(); S.mc = null; S.rtab = 'overview'; S.radv = !!window.__advDefault; S.drawer = 0; S.ai = { messages: [], busy: false, text: '', abort: null, task: null };
    lsSet('ofc.current', id); const p = cur(); if (!p) return;
    if (view === 'edit') { S.step = 1; go('wizard'); } else go('results');
  }
  function duplicate(id) {
    const src = id === (S.viewShared && S.viewShared.project.id) ? S.viewShared.project : S.projects.find(p => p.id === id); if (!src) return;
    const c = JSON.parse(JSON.stringify(src)); c.id = E.uid(); c.info.name = pname(src) + (S.lang === 'ar' ? ' (نسخة)' : ' (copy)'); c.createdAt = c.updatedAt = new Date().toISOString(); c.share = { enabled: false }; delete c.archived;
    S.projects.unshift(c); S.dirty.add(c.id); saveNow(); return c;
  }
  function del(id) {
    modal(t('del'), t('confirmDelete'), t('del'), () => {
      S.projects = S.projects.filter(p => p.id !== id); S.compare = S.compare.filter(x => x !== id); if (S.currentId === id) S.currentId = null; S.dirty.add(id); try { localStorage.removeItem(VKEY(id)); } catch (e) { } saveNow(); render(); toast(t('pm_deleted'));
    });
  }
  const SAMPLE_AR = { 'Date paste': 'معجون التمر', 'Date syrup (dibs)': 'دبس التمر', 'Dates for paste': 'تمور للمعجون', 'Packaging (illustrative)': 'التغليف (توضيحي)', 'Dates for syrup': 'تمور للدبس',
    'Plant manager': 'مدير المصنع', 'Production supervisors': 'مشرفو الإنتاج', 'Machine operators (Omani)': 'مشغلو الآلات (عُمانيون)', 'Machine operators (expatriate)': 'مشغلو الآلات (وافدون)', 'Quality control': 'مراقبة الجودة',
    'Sales & export': 'المبيعات والتصدير', 'Accounts & admin': 'الحسابات والإدارة', 'Drivers & helpers (expatriate)': 'سائقون ومساعدون (وافدون)', 'Term loan': 'قرض لأجل', 'Equipment murabaha': 'مرابحة المعدات' };
  function localizeSample(p) {
    if (S.lang !== 'ar') return p;
    p.info.name = 'مشروع تجريبي خيالي — مصنع الواحة لمنتجات التمور'; p.info.description = 'مشروع اختبار خيالي بأرقام توضيحية. ليست بيانات سوقية حقيقية.';
    const tr = (o, k) => { if (o && SAMPLE_AR[o[k]]) o[k] = SAMPLE_AR[o[k]]; };
    p.revenue.products.forEach(x => tr(x, 'name')); p.opex.lines.forEach(x => tr(x, 'name')); p.staff.rows.forEach(x => tr(x, 'role')); p.fin.facilities.forEach(x => tr(x, 'name'));
    const MKA = { 'Food manufacturers and retailers in Oman and the GCC (fictional).': 'مصنعو الأغذية وتجار التجزئة في عُمان ودول الخليج (خيالي).', 'Fictional sample figure': 'رقم خيالي للمثال',
      'Bakery group (fictional)': 'مجموعة مخابز (خيالية)', 'GCC distributor (fictional)': 'موزّع خليجي (خيالي)', 'Retail chain (fictional)': 'سلسلة تجزئة (خيالية)',
      'Bakeries and confectioners': 'المخابز ومصانع الحلويات', 'Retail': 'التجزئة', 'Export distributors': 'موزعو التصدير',
      'Washing, pitting, pulping and pasteurising line with syrup evaporator (fictional).': 'خط غسل ونزع النوى وهرس وبسترة مع مبخر للدبس (خيالي).' };
    const tm = (o, k) => { if (o && MKA[o[k]]) o[k] = MKA[o[k]]; };
    if (p.market) { tm(p.market, 'target'); Object.values(p.market.products || {}).forEach(x => tm(x, 'source')); (p.market.offtakes || []).forEach(x => tm(x, 'customer')); (p.market.segments || []).forEach(x => tm(x, 'name')); }
    if (p.tech) tm(p.tech, 'technology');
    return p;
  }
  function loadCase(k) { const p = E.caseStudy(k); if (!p) return; if (S.lang === 'ar' && p.caseAr) { p.info.name = p.caseAr.name; p.info.description = p.caseAr.description; if (p.simple) p.simple.product = p.caseAr.product; else p.revenue.products[0].name = p.caseAr.product; } if (p.simple) E.applySimple(p, S.lang); S.viewShared = null; S.projects.unshift(p); S.currentId = p.id; S.dirty.add(p.id); S.mc = null; S.radv = !!window.__advDefault; saveNow(); go('results'); toast(t('cs_opened')); }
  /** A lecture problem opened as a project of its own ('stated' figures), to see it the way a user's project is shown. */
  function loadLecture(id) { const c = E.LECTURE_CASES.find(x => x.id === id); if (!c) return; const p = E.statedProject(c.f, S.lang); p.info.name = t('lp_' + id); p.simple.desc = t('lp_' + id + 'D'); p.simple.descRead = p.simple.desc;
    S.viewShared = null; S.projects.unshift(p); S.currentId = p.id; S.dirty.add(p.id); S.mc = null; S.radv = false; saveNow(); go('results'); toast(t('cs_opened')); }
  // the fictional sample is no longer offered in the interface; kept only as a fixture for the automated browser tests
  window.OFC._loadSample = () => loadSample();
  function loadSample() { S.viewShared = null; const p = localizeSample(E.sampleProject()); S.projects.unshift(p); S.currentId = p.id; S.dirty.add(p.id); S.mc = null; S.radv = !!window.__advDefault; saveNow(); go('results'); }

/* app/06_home.js — Home dashboard and project list.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- HOME ---------- */
  function projRows() {
    const q = (S.pq || '').trim().toLowerCase();
    const rows = S.projects.map(p => { let a; try { a = analysis(p); } catch (e) { a = null; } return { p, a }; })
      .filter(({ p }) => !q || [pname(p), t('sec_' + p.info.sector), t('gov_' + p.info.governorate), E.wilayatName(p.info.governorate, p.info.location, S.lang)].join(' ').toLowerCase().includes(q))
      .filter(({ p }) => (S.pfArch === 'all' || (S.pfArch === 'archived' ? !!p.archived : !p.archived)) && (!S.pfSec || p.info.sector === S.pfSec) && (!S.pfGov || p.info.governorate === S.pfGov) && (!S.pfSt || pstat(analysisSafe(p)) === S.pfSt));
    const srt = S.psort || 'updated';
    rows.sort((x, y) => srt === 'name' ? pname(x.p).localeCompare(pname(y.p)) : srt === 'npv' ? ((y.a && y.a.val.ok ? y.a.m.npv : -Infinity) - (x.a && x.a.val.ok ? x.a.m.npv : -Infinity)) : String(y.p.updatedAt).localeCompare(String(x.p.updatedAt)));
    return rows;
  }
  const pview = () => S.prefs.pview === 'cards' || S.prefs.pview === 'table' ? S.prefs.pview : (window.innerWidth >= 760 ? 'table' : 'cards');
  const pstat = a => a && a.val.ok ? a.dec.status : 'invalid';
  const analysisSafe = p => { try { return analysis(p); } catch (e) { return null; } };
  const pchip = st => st === 'invalid' ? `<span class="chip invalid">${esc(t('incomplete'))}</span>` : chip(st);
  const pbadges = p => `${p.archived ? `<span class="badge arch">${esc(t('pm_archivedBadge'))}</span>` : ''}${p.sample ? `<span class="badge sample">${t('sampleBadge')}</span>` : ''} ${p.mode === 'quick' ? `<span class="badge quick">${t('quickBadge')}</span>` : ''} ${p.share && p.share.enabled ? `<span class="badge src">${esc(S.lang === 'ar' ? 'مُشارك' : 'Shared')}</span>` : ''}`;
  const pmenu = p => `<details class="menu pmenu"><summary class="btn sm" aria-label="${esc(t('moreActions') + ': ' + pname(p))}">⋯</summary><div class="menu-list" role="menu"><button role="menuitem" data-action="dup" data-id="${p.id}">${esc(t('duplicate'))}</button><button role="menuitem" data-action="verOpen" data-id="${p.id}">${esc(t('versionsBtn'))}</button><button role="menuitem" data-action="pjson" data-id="${p.id}">${esc(t('pm_exportOne'))}</button><button role="menuitem" data-action="archive" data-id="${p.id}">${esc(t(p.archived ? 'pm_unarchive' : 'pm_archive'))}</button><button role="menuitem" class="danger" data-action="del" data-id="${p.id}">${esc(t('del'))}</button></div></details>`;
  const pdate = p => N(esc(new Date(p.updatedAt).toLocaleDateString('en-GB')));
  function projCards() {
    const rows = projRows();
    if (!rows.length) return `<div class="empty">${esc(t('noMatch'))}</div>`;
    if (pview() === 'table') {
      return `<div class="tbl-wrap ptable" tabindex="0" role="region" aria-label="${esc(t('myProjects'))}"><table><thead><tr><th>${esc(t('colName'))}</th><th>${esc(t('colDecision'))}</th><th class="n">${esc(t('k_npv'))}</th><th class="n">${esc(t('k_irr'))}</th><th class="n">${esc(t('colInvest'))}</th><th>${esc(t('colCompare'))}</th><th><span class="sr">${esc(t('colActions'))}</span></th></tr></thead><tbody>
        ${rows.map(({ p, a }) => { const st = pstat(a); const ok = st !== 'invalid';
          return `<tr class="prow"><td><button class="linkbtn pname" data-action="${ok ? 'open' : 'edit'}" data-id="${p.id}">${esc(pname(p))}</button><div class="pmeta">${esc(t('sec_' + p.info.sector))} · ${esc(t('gov_' + p.info.governorate))} · ${esc(t('updated'))} ${pdate(p)} ${pbadges(p)}</div></td>
            <td>${pchip(st)}</td><td class="n">${ok ? money(a.m.npv, true) : '–'}</td><td class="n">${ok ? irrH(a.m.irr) : '–'}</td><td class="n">${a ? money(a.m.initialInvestment, true) : '–'}</td>
            <td><input type="checkbox" data-action="cmpToggle" data-id="${p.id}" aria-label="${esc(t('compareSel') + ': ' + pname(p))}"${S.compare.includes(p.id) ? ' checked' : ''}></td>
            <td><div class="btns nowrap"><button class="btn sm" data-action="edit" data-id="${p.id}">${esc(t('edit'))}</button>${pmenu(p)}</div></td></tr>`; }).join('')}
        </tbody></table></div>`;
    }
    return `<div class="plist">${rows.map(({ p, a }) => {
      const st = pstat(a);
      return `<div class="pcard">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><h3>${esc(pname(p))}</h3>${pchip(st)}</div>
        <div class="pmeta">${esc(t('sec_' + p.info.sector))} · ${esc(t('gov_' + p.info.governorate))} ${pbadges(p)}</div>
        ${a && st !== 'invalid' ? `<div class="pkpi"><div>${esc(t('k_npv'))}<b>${money(a.m.npv, true)}</b></div><div>${esc(t('k_irr'))}<b>${irrH(a.m.irr)}</b></div><div>${esc(t('colInvest'))}<b>${money(a.m.initialInvestment, true)}</b></div></div>` : ''}
        <div class="pmeta">${t('updated')}: ${pdate(p)}</div>
        <label class="check small"><input type="checkbox" data-action="cmpToggle" data-id="${p.id}"${S.compare.includes(p.id) ? ' checked' : ''}> ${esc(t('compareSel'))}</label>
        <div class="btns"><button class="btn sm pri" data-action="open" data-id="${p.id}">${esc(t('open'))}</button><button class="btn sm" data-action="edit" data-id="${p.id}">${esc(t('edit'))}</button>${pmenu(p)}</div>
      </div>`;
    }).join('')}</div>`;
  }
  function dashTiles() {
    const all = S.projects.filter(p => !p.archived).map(p => { let a; try { a = analysis(p); } catch (e) { a = null; } return { p, a }; });
    const done = all.filter(x => pstat(x.a) !== 'invalid');
    const cnt = st => done.filter(x => x.a.dec.status === st).length;
    const inv = done.reduce((s, x) => s + x.a.m.initialInvestment, 0);
    const best = done.slice().sort((x, y) => y.a.m.npv - x.a.m.npv)[0];
    return `<div class="tiles" role="list">
      <div class="tile" role="listitem"><span class="tl">${esc(t('tl_projects'))}</span><b>${N(String(all.length))}</b><span class="small">${esc(t('tl_complete', { n: done.length, m: all.length - done.length }))}</span></div>
      <div class="tile" role="listitem"><span class="tl">${esc(t('tl_mix'))}</span><div class="mix">${['attractive', 'borderline', 'unattractive'].map(st => `<span class="chip ${st}">${statusIcon(st)}${esc(t('st_' + st))} <b dir="ltr">${cnt(st)}</b></span>`).join('')}</div></div>
      <div class="tile" role="listitem"><span class="tl">${esc(t('tl_invest'))}</span><b>${done.length ? money(inv, true) : '–'}</b><span class="small">${esc(t('tl_investNote'))}</span></div>
      <div class="tile" role="listitem"><span class="tl">${esc(t('tl_best'))}</span>${best ? `<b>${money(best.a.m.npv, true)}</b><button class="linkbtn small" data-action="open" data-id="${best.p.id}">${esc(pname(best.p))}</button>` : '<b>–</b>'}</div>
    </div>`;
  }
  function tplMenu() {
    return `<details class="menu tplmenu"><summary class="btn">${esc(t('fromTemplate'))}</summary><div class="menu-list" role="menu">${Object.keys(E.TEMPLATES).map(k => `<button role="menuitem" data-action="newTpl" data-k="${k}">${esc(t('tpl_' + k))}</button>`).join('')}<p class="small menu-note">${esc(t('fromTemplateNote'))}</p></div></details>`;
  }
  /** Home: only the decision — what kind of project to check, or an example to try. Saved projects live on their own page. */
  function vHome() {
    const n = S.projects.filter(x => !x.archived).length;
    const last = S.projects.filter(x => !x.archived).slice().sort((x, y) => String(y.updatedAt).localeCompare(String(x.updatedAt)))[0];
    const ex = k => `<button class="linkbtn" data-action="caseOpen" data-k="${k}">${esc(t('cs_' + k))}</button>`;
    return `
      <section class="dash-head"><div><h1>${esc(t('dashTitle'))}</h1><p>${esc(t('heroText2'))}</p></div>
        <div class="btns"><button class="btn ghost" data-action="tour">${esc(t('tourStart'))}</button></div></section>
      <section class="card check-hero" aria-labelledby="chkT"><div><h2 id="chkT">${esc(t('chk_title'))}</h2><p class="small" style="margin:4px 0 0">${esc(t('chk_sub'))}</p></div>
        <div class="chk-opts chk3"><button class="chk-opt" data-action="new" data-kind="product"><b>${esc(t('si_kProduct'))}</b><span>${esc(t('si_kProductSub'))}</span></button>
        <button class="chk-opt" data-action="new" data-kind="saving"><b>${esc(t('si_kSaving'))}</b><span>${esc(t('si_kSavingSub'))}</span></button>
        <div class="chk-opt chk-example" id="cases" tabindex="-1"><b>${esc(t('chk_example'))}</b><span>${esc(t('chk_exampleSub'))}</span><span class="chk-ex">${ex('meohSalalah')}${ex('h2duqm')}${ex('pvRusayl')}</span></div></div></section>
      <div id="aiHintHome">${S.aiProbe === 'none' ? aiConnectHtml(true) : ''}</div>
      ${S.storageOk || S.cloud.status === 'on' ? '' : `<div class="alert warn">${icon('warn')}<span>${esc(t('storageOff'))}</span></div>`}
      ${last ? `<p class="home-recent small">${esc(t('home_recent'))} <button class="linkbtn" data-action="${(() => { try { return analysis(last).val.ok; } catch (e) { return false; } })() ? 'open' : 'edit'}" data-id="${last.id}">${esc(pname(last))}</button> · <a href="#projects">${esc(t('home_all', { n }))}</a></p>` : ''}`;
  }
  /** My projects: the list, search and filters, import and backup. */
  function vProjects() {
    const n = S.projects.length; const pv = pview();
    return `
      <section class="dash-head"><div><h1>${esc(t('myProjects'))}</h1><p>${esc(t('proj_sub'))}</p></div>
        <div class="btns"><button class="btn pri" data-action="new" data-kind="product">${esc(t('chk_title'))}</button></div></section>
      ${n ? dashTiles() : ''}
      <div class="dash-main">
        <div class="sec-title"><h2 class="sr">${esc(t('myProjects'))}</h2><div class="btns">
          ${S.compare.length >= 2 ? `<a class="btn sm navy" href="#compare">${esc(t('navCompare'))} (${S.compare.length})</a>` : ''}
          <label class="btn sm" title="${esc(t('pm_importHelp'))}">${esc(t('pm_import'))}<input type="file" accept=".json,application/json,.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" data-action="import" hidden></label>
          <button class="btn sm" data-action="backup"${n ? '' : ' disabled'}>${esc(t('exportJson'))}</button></div></div>
        ${n > 1 || S.projects.some(x => x.archived) ? `<div class="ptools"><div class="field"><label for="projSearch" class="sr">${esc(t('searchProjects'))}</label><input id="projSearch" type="search" placeholder="${esc(t('searchProjects'))}" value="${esc(S.pq || '')}"></div>
          ${(() => { const secs = [...new Set(S.projects.map(x => x.info.sector))], govs = [...new Set(S.projects.map(x => x.info.governorate))];
            return `<div class="field"><label for="projSec" class="sr">${esc(t('fSector'))}</label><select id="projSec">${opt('', t('fAllSectors'), S.pfSec || '')}${secs.map(k => opt(k, t('sec_' + k), S.pfSec || '')).join('')}</select></div>
            <div class="field"><label for="projGov" class="sr">${esc(t('fGov'))}</label><select id="projGov">${opt('', t('fAllGovs'), S.pfGov || '')}${govs.map(k => opt(k, t('gov_' + k), S.pfGov || '')).join('')}</select></div>
            <div class="field"><label for="projSt" class="sr">${esc(t('colDecision'))}</label><select id="projSt">${opt('', t('fAllDecisions'), S.pfSt || '')}${['attractive', 'borderline', 'unattractive', 'invalid'].map(k => opt(k, k === 'invalid' ? t('incomplete') : t('st_' + k), S.pfSt || '')).join('')}</select></div>`; })()}
          <div class="field"><label for="projArch" class="sr">${esc(t('pm_show'))}</label><select id="projArch">${[['', 'pm_showActive'], ['archived', 'pm_showArchived'], ['all', 'pm_showAll']].map(([v, k]) => opt(v, t(k) + (v === 'archived' ? ' (' + S.projects.filter(x => x.archived).length + ')' : ''), S.pfArch || '')).join('')}</select></div>
          <div class="field"><label for="projSort" class="sr">${esc(t('sortBy'))}</label><select id="projSort">${[['updated', t('sortUpdated')], ['name', t('sortName')], ['npv', t('sortNpv')]].map(([v, l]) => opt(v, t('sortBy') + ': ' + l, S.psort || 'updated')).join('')}</select></div>
          <div class="seg" role="group" aria-label="${esc(t('viewLabel'))}"><button class="btn sm${pv === 'table' ? ' on' : ''}" data-action="pview" data-v="table" aria-pressed="${pv === 'table'}">${esc(t('viewTable'))}</button><button class="btn sm${pv === 'cards' ? ' on' : ''}" data-action="pview" data-v="cards" aria-pressed="${pv === 'cards'}">${esc(t('viewCards'))}</button></div></div>` : ''}
        ${n ? `<div id="plist">${projCards()}</div>` : `<div class="card empty-start" id="plist"><p class="small" style="margin:0">${esc(t('emptyNone'))} <button class="linkbtn" data-action="caseMenu">${esc(t('emptyOpenCase'))}</button></p></div>`}
        ${S.cloud.status === 'on' ? `<div class="sec-title"><h2>${esc(t('sharedWithMe'))}</h2></div><div id="sharedBox">${sharedList()}</div>` : ''}
      </div>
      `;
  }
  function sharedList() {
    if (!S.shared.loaded) return `<div class="empty small">${esc(t('cloudSyncing'))}</div>`;
    if (!S.shared.items.length) return `<div class="empty small">${esc(t('noShared'))}</div>`;
    return `<div class="plist">${S.shared.items.map(it => `<div class="pcard"><h3>${esc(it.name || t('untitled'))}</h3>
      <div class="pmeta">${esc(t('sec_' + (it.sector || 'other')))} · ${esc(t('gov_' + (it.governorate || 'muscat')))}</div>
      <div class="pmeta" data-owner="${esc(it.ownerId)}">${esc(t('sharedBy', { n: it.ownerName || t('someone') }))}</div>
      <div class="pmeta">${t('updated')}: ${N(esc(new Date(it.updatedAt).toLocaleDateString('en-GB')))}</div>
      <div class="btns"><button class="btn sm pri" data-action="openShared" data-owner="${esc(it.ownerId)}" data-id="${esc(it.pid)}">${esc(t('open'))}</button></div></div>`).join('')}</div>`;
  }
  function caseCard() {
    const it = (k, ico) => `<button class="start" data-action="caseOpen" data-k="${k}">${navIcon(ico)}<b>${esc(t('cs_' + k))}</b><span>${esc(t('cs_' + k + 'Sub'))}</span></button>`;
    return `<section class="card casecard" id="cases" tabindex="-1"><div class="eyebrow">${esc(t('cs_eyebrow'))}</div><h2 class="h3">${esc(t('cs_title'))}</h2><p class="small">${esc(t('cs_what'))}</p>
      <div class="starts">${it('meohSalalah', 'sample')}${it('h2duqm', 'sample')}${it('pvRusayl', 'sample')}</div></section>`;
  }

/* app/07_wizard.js — Step-by-step input wizard.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- WIZARD ---------- */
  // step ids stay stable for saved links and code; ORDER sets what users see (market and technical follow the project step)
  const ORDER = [1, 8, 9, 2, 3, 4, 5, 6, 10];
  const stepNo = id => id === 7 ? ORDER.length + 1 : ORDER.indexOf(id) + 1;
  const STEP_BODY = () => ({ 1: wStep1, 2: wStep2, 3: wStep3, 4: wStep4, 5: wStep5, 6: wStep6, 8: wMarket, 9: wTech, 10: wReg });
  const SEC_STEP = { info: 1, capex: 2, costEst: 2, revenue: 3, opex: 4, staff: 4, fin: 5, impact: 6, market: 8, tech: 9, reg: 10, general: 1 };
  const stepOfPath = path => SEC_STEP[path.split('.')[0]] || 1;
  const undoBtn = p => `<button class="btn sm" data-action="undo"${canUndo(p) ? '' : ' disabled'} title="${esc(t('undoKey'))}">↶ ${esc(t('undo'))}</button>`;
  /* ---------- ONE-PAGE INPUTS: a few required facts, everything else estimated and changeable ---------- */
  function vWizard() {
    const p = cur();
    if (p && p.simple) return vInputs(p);
    return legacyBanner(p) + vWizardLegacy();
  }
  function legacyBanner(p) {
    if (isReadOnly()) return '';
    return `<div class="alert info" style="margin-bottom:16px">${icon('info')}<span>${esc(t('si_legacy'))} <button class="btn sm pri" data-action="toSimple">${esc(t('si_convert'))}</button></span></div>`;
  }
  const hasV = E._util.hasV;
  const SI_UNITS = ['tonnes', 'kg', 'm3', 'litres', 'units', 'mwh'];
  const siPath = k => 'simple.' + k;
  /** an optional input: empty box = the estimate shown in grey; typed value = the user's */
  function siOpt(k, o = {}) {
    const p = cur(), s = p.simple, est = E.simpleEstimates(s)[k];
    const set = s[k] !== '' && s[k] != null;
    const ph = est ? fmtEst(est.value, o.dec) : '';
    const fromD = set && s.descSet && s.descSet[k];
    const tag = `<span class="badge${fromD ? ' good' : set ? '' : ' ill'}" id="sitag_${k}"${fromD && s.descQuotes && s.descQuotes[k] ? ` title="${esc('“' + s.descQuotes[k] + '”')}"` : ''}>${esc(t(fromD ? 'st_fromDesc' : set ? 'youSet' : 'si_est'))}</span>`;
    const basis = est ? esc(t(est.basis)) : esc(t('si_yourValue'));
    const { help, ...rest } = o;
    return fld(siPath(k), Object.assign({ min: 0, label: 'si_' + k, ph, badge: tag, helpId: 'sih_' + k,
      helpTxt: (help ? esc(t(help)) + ' ' : '') + `<span class="si-basis">${set ? esc(t('si_clear')) : (esc(t('si_estIs', { v: ph })) + ' — ' + basis)}</span>` }, rest));
  }
  const fmtEst = (v, dec) => v == null ? '' : String(Math.round(v * Math.pow(10, dec || 0)) / Math.pow(10, dec || 0));
  function vInputs(p) {
    const s = p.simple, ro = isReadOnly(), o = OMR(), sav = s.kind === 'saving';
    const F = E.simpleFci(s), miss = E.simpleMissing(s);
    const inv = s.inv || {};
    const unitOpts = SI_UNITS.map(u => [u, t('u_' + u)]);
    const locOpts = E.SIMPLE_PRESETS.map(k => [k, k === 'other' ? t('si_locOther') : t('lp_' + k)]);
    const typeOpts = Object.keys(E.PLANT_TYPES).map(k => [k, t('si_pt_' + k)]);
    const methodOpts = sav ? [['ai', t('si_mAi')], ['total', t('si_mTotal')], ['lang', t('si_mLang')]] : [['ai', t('si_mAi')], ['total', t('si_mTotal')], ['scale', t('si_mScale')], ['lang', t('si_mLang')]];
    const method = F.method;
    const perU = (S.lang === 'ar' ? 'ر.ع. / ' : 'OMR / ') + unitOne(s.unit);
    const perYr = o + (S.lang === 'ar' ? ' / سنة' : ' / yr');
    const req = k => ` <span id="sireq_${k}" class="badge ${miss.includes(k) ? 'bad' : 'good'}">${miss.includes(k) ? esc(t('si_needed')) : '✓'}</span>`;
    const refOpts = Object.keys(E.REF_PLANTS).map(k => [k, L2(E.REF_PLANTS[k].name)]).concat([['custom', t('si_refCustom')]]);
    const langKey = E.simpleLangKey(s);
    const invBody = method === 'scale' ? `
        ${fld('simple.inv.ref', { type: 'select', rerender: true, label: 'si_ref', options: refOpts })}
        ${inv.ref === 'custom' ? fld('simple.inv.refCost', { min: 0, label: 'si_refCost' }) + fld('simple.inv.refCur', { type: 'select', rerender: true, label: 'si_cur', options: [['USD', 'USD'], ['OMR', OMR()]] })
          + fld('simple.inv.refCap', { min: 0, label: 'si_refCap', unit: unitLabel(s.unit) + (S.lang === 'ar' ? ' / سنة' : ' / yr') }) + fld('simple.inv.refYear', { min: 2001, max: E.CEPCI_NOW, step: 1, label: 'si_refYear' }) : ''}
        ${fld('simple.inv.exp', { min: 0.3, max: 1, step: 0.05, label: 'si_exp', ph: inv.ref && inv.ref !== 'custom' ? String(E.REF_PLANTS[inv.ref].exp) : '0.6', help: 'si_expHelp' })}`
      : method === 'lang' ? `
        ${fld('simple.inv.pec', { min: 0, label: 'si_pec', help: 'si_pecHelp' })}
        ${fld('simple.inv.pecCur', { type: 'select', rerender: true, label: 'si_cur', options: [['USD', 'USD'], ['OMR', OMR()]] })}
        ${fld('simple.inv.lang', { type: 'select', rerender: true, label: 'si_lang', options: [['', t('si_lAuto', { f: E.LANG[(E.PLANT_TYPES[s.plantType] || E.PLANT_TYPES.fluid).lang] })], ['fluid', t('si_lFluid')], ['mixed', t('si_lMixed')], ['solid', t('si_lSolid')]] })}`
      : method === 'ai' ? `<div class="field full"><p class="small" style="margin:0 0 8px">${esc(t(sav ? 'si_aiInvHelpSav' : 'si_aiInvHelp'))}</p>${aiAskHtml(s)}${s.aiAsk ? '' : aiBtn(['investment'], inv.ai ? 'ai_again' : 'ai_estInv', !inv.ai)}${aiInvHtml(s)}<div id="siRange">${aiRangeHtml(p)}</div></div>`
      : `${fld('simple.inv.total', { min: 0, label: sav ? 'si_totalSav' : 'si_total', unit: o, help: sav ? 'si_totalSavHelp' : 'si_totalHelp' })}`;
    const sums = siSums(s);
    const sec = (id, title, body) => `<details class="card si-opt" id="${id}"${S['_si_' + id] ? ' open' : ''} data-si-sec="${id}"><summary><b>${esc(t(title))}</b><span class="small" id="sisum_${id}">${esc(sums[id] || '')}</span></summary><div class="form">${body}</div></details>`;
    const kindCard = (k, title, sub) => `<label class="si-kcard${(s.kind || 'product') === k ? ' on' : ''}"><input type="radio" name="sikind" value="${k}" data-path="simple.kind" data-kind="text" data-rerender="1"${(s.kind || 'product') === k ? ' checked' : ''}${ro ? ' disabled' : ''}><span><b>${esc(t(title))}</b><span class="small">${esc(t(sub))}</span></span></label>`;
    const aiTag = k => s.descSet && s.descSet[k] ? ` <span class="badge good"${s.descQuotes && s.descQuotes[k] ? ` title="${esc('“' + s.descQuotes[k] + '”')}"` : ''}>${esc(t('st_fromDesc'))}</span>` : s.aiSet && s.aiSet[k] ? ` <span class="badge ill" title="${esc(t('ai_tagTitle'))}">${esc(t('ai_tag'))}${(s.aiAssumed || []).includes(k) ? ' · ' + esc(t('ai_assumedTag')) : ''}</span>` : '';
    const typeFld = fld('simple.plantType', { type: 'select', rerender: true, label: 'si_plantType', options: typeOpts, help: 'si_plantTypeHelp', badge: aiTag('plantType') });
    const busy = S.ai.busy;
    /* 1. describe: the description comes first, and one button estimates the whole project from it */
    const estBtn = `<button type="button" class="btn pri ai-btn" data-action="aiFill" data-k="all"${busy || ro ? ' disabled' : ''}>${icon('spark')} ${esc(busy ? t('aiBusy') : t(s.aiRan ? 'ai_estAgain' : 'ai_estProject'))}</button>`;
    const describe = `
      <section class="card si-describe"><h2 class="h3">${esc(t(sav ? 'si_d1sav' : 'si_d1'))}</h2><div class="form">
        ${fld('simple.desc', { type: 'textarea', label: sav ? 'si_descSavL' : 'si_descL', ph: t(sav ? 'si_descSavPh' : 'si_descPh'), help: sav ? 'si_descSavHelp2' : 'si_descHelp2', cls: 'full', maxlength: 1500 })}
        ${fld('info.name', { type: 'text', label: sav ? 'si_nameSav' : 'si_name', ph: t(sav ? 'si_nameSavPh' : 'si_productPh'), help: 'si_nameOpt', badge: aiTag('name') })}
        <div class="field full">${aiAskHtml(s)}${s.aiAsk ? '' : `<div class="btns si-estrow">${estBtn}<span class="small">${esc(t(s.aiRan ? 'ai_ranOn' : 'ai_estHelp', { d: s.aiRan || '' }))}</span></div>`}<div id="aiHintWiz">${aiConnectHtml(true)}</div></div>
      </div></section>`;
    /* 2. review: the few numbers the answer rests on, filled from the description and changeable */
    const U0 = E.simpleUtil(s), NU = s.aiNotes && s.aiNotes.util;
    const utilLine = sav || !(U0.v > 0) ? '' : `<div class="alert info full" style="margin:0" id="siUtilLine">${icon('info')}<span>${esc(U0.from === 'direct' ? t('si_utilLineD', { u: unitOne(s.unit), v: moneyTxt(U0.v) }) : t('si_utilLine', { k: nf2.format(num(s.kwh)), w: nf2.format(num(s.water)), u: unitOne(s.unit), v: moneyTxt(U0.v) }))}${NU && s.aiSet && s.aiSet.kwh ? ' <span class="badge ill">' + esc(t('ai_tag')) + '</span>' : ''} <span class="small">${esc(t('si_utilWhere'))}</span></span></div>`;
    const invBlock = `
      <div class="field full si-invhead"><h3 class="h4" style="margin:6px 0 0">${esc(t('si_s3'))}${req('inv')}</h3></div>
      ${method === 'ai' ? `<div class="field full">${inv.ai ? '' : `<p class="small" style="margin:0">${esc(t(sav ? 'si_aiInvWaitSav' : 'si_aiInvWait'))}</p>`}${aiInvHtml(s)}<div id="siRange">${aiRangeHtml(p)}</div></div>
        <details class="si-other full"${S._si_Other ? ' open' : ''} data-si-sec="Other"><summary>${esc(t('si_otherWays'))}</summary>${fld('simple.inv.method', { type: 'select', rerender: true, label: 'si_method', options: methodOpts })}</details>`
        : `${fld('simple.inv.method', { type: 'select', rerender: true, label: 'si_method', options: methodOpts, cls: 'full' })}${invBody}`}
      ${inv.rule === 'turnover' && method === 'total' ? `<div class="alert warn full" style="margin:0">${icon('warn')}<span>${esc(t('rl_invRule', { w: moneyTxt(inv.was), v: moneyTxt(num(inv.total)) }))}</span></div>` : ''}
      ${(s.realFix || []).length ? `<div class="alert info full" style="margin:0" id="siRealFix">${icon('info')}<span>${esc(t('rl_fixedList', { l: s.realFix.map(k => t('rl_c_' + k)).join(' · ') }))}</span></div>` : ''}
      <div class="alert ${F.ok ? 'good' : 'info'} full" style="margin:0" id="siFci">${fciText(s, F)}</div>`;
    const where = `
        ${fld('simple.location', { type: 'select', rerender: true, label: 'si_location', options: locOpts, badge: aiTag('location') })}
        ${fld('simple.marr', { min: 0, max: 50, label: 'si_marr', unit: '%', badge: req('marr') + aiTag('marr') + ` <span class="badge ill" id="siMarrIll"${num(s.marr) === 8 && !(s.descSet && s.descSet.marr) && !(s.userSet && s.userSet.marr) ? '' : ' hidden'}>${esc(t('si_marrIllus'))}</span>`, help: 'si_marrHelp', gl: 'npv' })}
        <div class="alert info full" style="margin:0">${icon('info')}<span>${esc(s.location === 'other' ? t('si_locOtherNote') : t('lpn_' + s.location))}</span></div>`;
    const stated = s.basis === 'stated';
    const askBox = (s.descAsk || []).filter(x => (stated ? E.statedMissing(s) : miss).includes(x.key) || !hasV(s[x.key])).length ? `<div class="alert warn full st-ask" style="margin:0">${icon('warn')}<span><b>${esc(t('st_askTitle'))}</b><ul class="ai-items">${(s.descAsk || []).filter(x => !hasV(s[x.key])).map(x => `<li><button type="button" class="linkbtn" data-action="siFocus" data-k="${esc(x.key)}">${esc(x.question)}</button></li>`).join('')}</ul></span></div>` : '';
    const basisFld = `${fld('simple.basis', { type: 'select', rerender: true, label: 'st_basis', options: [['model', t('st_bModel')], ['stated', t('st_bStated')]], help: 'st_basisHelp', cls: 'full' })}
        ${s.descWhy ? `<p class="small full" style="margin:-6px 0 0">${icon('spark')} ${esc(s.descWhy)}${s.descEstWhy && !stated ? ' ' + esc(s.descEstWhy) : ''}</p>` : ''}${askBox}`;
    const reviewHead = `<h2 class="h3">${esc(t('si_d2'))}</h2><p class="small" style="margin:-4px 0 12px">${esc(t(s.aiRan ? 'si_d2After' : 'si_d2Before', { d: s.aiRan || '' }))}${stated ? '' : ' ' + esc(t('si_favEnd'))}</p>`;
    const inclQ = `<fieldset class="field full si-incl" data-field="simple.afterIncl"><legend>${esc(t(s.savMode === 'compare' ? 'si_inclQ' : 'si_inclQd'))} <span id="sireq_afterIncl" class="badge ${miss.includes('afterIncl') ? 'bad' : 'good'}">${miss.includes('afterIncl') ? esc(t('si_needed')) : '✓'}</span></legend>
        ${[['yes', s.savMode === 'compare' ? 'si_inclYes' : 'si_inclYesD'], ['no', s.savMode === 'compare' ? 'si_inclNo' : 'si_inclNoD']].map(([v, k]) => `<label class="check"><input type="radio" name="siIncl" value="${v}" data-path="simple.afterIncl" data-kind="text" data-rerender="1"${s.afterIncl === v ? ' checked' : ''}${ro ? ' disabled' : ''}> ${esc(t(k))}</label>`).join('')}
        <div class="help">${esc(t('si_inclHelp'))}</div></fieldset>`;
    const sMiss = stated ? E.statedMissing(s) : [];
    const sreq = k => ` <span id="sireq_${k}" class="badge ${sMiss.includes(k) ? 'bad' : 'good'}">${sMiss.includes(k) ? esc(t('si_needed')) : '✓'}</span>`;
    const cy = (p.info.currency || 'OMR'), cyU = cy === 'OMR' ? o : cy, cyYr = cyU + (S.lang === 'ar' ? ' / سنة' : ' / yr');
    const curOpts = ['OMR', 'USD', 'EUR', 'SAR', 'AED', 'GBP'].map(c => [c, c === 'OMR' ? o : c]);
    const sf = (k, lab, unit, extra = {}) => fld(siPath(k), Object.assign({ min: 0, label: lab, unit, badge: (['invTotal', 'annualBenefit', 'life', 'marr'].includes(k) ? sreq(k) : '') + aiTag(k), help: lab + 'Help' }, extra));
    const statedReview = `
      <section class="card si-review" id="siReview">${reviewHead}<div class="form">
        ${basisFld}
        ${fld('info.currency', { type: 'select', rerender: true, label: 'st_currency', options: curOpts, help: 'st_currencyHelp', badge: s.descSet && s.descSet.currency ? aiTag('currency') : '' })}
        ${sf('marr', 'st_marr', '%', { max: 100 })}
        ${sf('invTotal', sav ? 'st_invSav' : 'st_inv', cyU)}
        ${sf('annualBenefit', sav ? 'st_benefitSav' : 'st_benefit', cyYr)}
        ${sf('annualCost', 'st_cost', cyYr)}
        ${sf('salvage', 'st_salvage', cyU)}
        ${sf('life', 'st_life', t('si_yrs'), { step: 1, min: 1 })}
        ${sf('buildYears', 'st_build', t('si_yrs'), { step: 1, min: 1, max: 10, ph: '1' })}
        ${sf('taxRate', 'st_tax', '%', { max: 60, ph: '0' })}
        <div class="alert info full" style="margin:0">${icon('info')}<span>${esc(t('st_onlyStated'))}</span></div>
      </div></section>`;
    const review = stated ? statedReview : sav ? `
      <section class="card si-review" id="siReview">${reviewHead}<div class="form">
        ${basisFld}
        ${fld('simple.savMode', { type: 'select', rerender: true, label: 'si_savMode', options: [['compare', t('si_savCompare')], ['direct', t('si_savDirect')]], cls: 'full' })}
        ${s.savMode === 'compare' ? fld('simple.costNow', { min: 0, label: 'si_costNow', unit: perYr, badge: req('saving'), help: 'si_costNowHelp' }) + fld('simple.costAfter', { min: 0, label: 'si_costAfter', unit: perYr, help: 'si_costAfterHelp' }) + `<div class="full" id="siSavingBox">${savLineHtml(s)}</div>`
          : fld('simple.saving', { min: 0, label: 'si_saving', unit: perYr, badge: req('saving') + aiTag('saving'), help: 'si_savingHelp' }) + `<div class="field full"><span id="sinote_saving">${aiNoteHtml(s, 'saving')}</span></div>`}
        ${inclQ}
        ${where}
        ${invBlock}
      </div></section>` : `
      <section class="card si-review" id="siReview">${reviewHead}<div class="form">
        ${basisFld}
        <div class="field" data-field="simple.capacity"><label for="f_simple_capacity">${esc(t('si_capacity'))}${req('capacity')}${aiTag('capacity')}</label><div class="si-pair"><div class="inp"><input type="number" inputmode="decimal" step="any" min="0" id="f_simple_capacity" data-path="simple.capacity" data-kind="number" value="${esc(s.capacity)}"${ro ? ' disabled' : ''}><span>${esc(t('si_perYr'))}</span></div>
          <select id="f_simple_unit" data-path="simple.unit" data-kind="text" data-rerender="1" aria-label="${esc(t('f_unit'))}"${ro ? ' disabled' : ''}>${unitOpts.map(([v, l]) => opt(v, l, s.unit)).join('')}</select></div><div class="help">${esc(t('si_capHelp'))}</div></div>
        ${where}
        ${fld('simple.price', { min: 0, label: 'si_price', unit: perU, badge: req('price') + aiTag('price'), help: 'si_priceHelp' })}
        <div class="field"><span id="sinote_price">${aiNoteHtml(s, 'price')}</span></div>
        ${fld('simple.raw', { min: 0, label: 'si_raw', unit: perU, badge: req('raw') + aiTag('raw'), help: 'si_rawHelp' })}
        <div class="field"><span id="sinote_raw">${aiNoteHtml(s, 'raw')}</span></div>
        ${utilLine}
        ${invBlock}
      </div></section>`;
    /* 3. advanced assumptions: kind of plant, utilities, labour, cost factors, financing — estimated, changeable, closed by default */
    const s4 = sav ? '' : fld('simple.util', { min: 0, label: 'si_util', unit: perU, ph: '', help: 'si_utilHelp' })
      + (hasV(s.util) ? '' : fld('simple.kwh', { min: 0, label: 'si_kwh', unit: 'kWh / ' + unitOne(s.unit), help: 'si_kwhHelp' }) + fld('simple.water', { min: 0, label: 'si_water', unit: 'm³ / ' + unitOne(s.unit), help: 'si_waterHelp' }));
    const o0 = stated ? '' : sec('o0', sav ? 'si_o0sav' : 'si_o0', typeFld + s4);
    const opts = stated ? `
      ${sec('o1', 'st_adv', sf('wcPct', 'st_wc', '%', { max: 100, ph: '0' }) + sf('benefitEsc', 'st_benEsc', '%', { min: -20, ph: '0' }) + sf('costEsc', 'st_costEsc', '%', { min: -20, ph: '0' })
        + sf('loanPct', 'st_loan', '%', { max: 95, ph: '0' }) + (num(s.loanPct) > 0 ? sf('loanRate', 'st_loanRate', '%', { ph: '7' }) + sf('loanYears', 'st_loanYears', t('si_yrs'), { step: 1, ph: '10' }) : ''))}` : sav ? `
      ${sec('o1', 'si_o1sav', siOpt('buildYears', { step: 1, unit: t('si_yrs') }) + siOpt('life', { step: 1, unit: t('si_yrs') }))}
      ${sec('o3', 'si_o3sav', siOpt('maintPct', { unit: '%', dec: 2 }) + siOpt('insPct', { unit: '%', dec: 2 }) + siOpt('operators', { step: 1, help: 'si_opsSavHelp' }) + siOpt('salary', { unit: (S.lang === 'ar' ? 'ر.ع. / شهر' : 'OMR / month') }) + siOpt('other', { unit: perYr, help: 'si_otherSavHelp' }) + siOpt('contPct', { unit: '%', dec: 1 }))}
      ${sec('o5', 'si_o5', siOpt('loanPct', { max: 95, unit: '%' }) + siOpt('loanRate', { unit: '%', dec: 2 }) + siOpt('loanYears', { step: 1, unit: t('si_yrs') }))}
      ${sec('o6', 'si_o6sav', fld('simple.vatRecovery', { type: 'select', rerender: true, label: 'f_vatRecovery', help: 'h_vatRecovery', options: [['full', t('vr_full')], ['none', t('vr_none')]] })
        + siOpt('importPct', { max: 100, unit: '%' }) + siOpt('priceEsc', { unit: '%', min: -20, dec: 1, label: 'si_savEsc' }) + siOpt('costEsc', { unit: '%', min: -20, dec: 1 }))}` : `
      ${sec('o1', 'si_o1',
        siOpt('utilization', { max: 100, unit: '%' }) + siOpt('firstYear', { max: 100, unit: '%' }) + siOpt('buildYears', { step: 1, unit: t('si_yrs') }) + siOpt('life', { step: 1, unit: t('si_yrs') })
        + siOpt('days', { max: 366, unit: t('daysYr') }) + siOpt('hours', { max: 24, unit: 'h' }))}
      ${sec('o2', 'si_o2',
        siOpt('operators', { step: 1 }) + siOpt('npEquip', { step: 1, help: 'si_npHelp' }) + siOpt('solidsSteps', { step: 1, help: 'si_solidsHelp' }) + siOpt('salary', { unit: (S.lang === 'ar' ? 'ر.ع. / شهر' : 'OMR / month') }))}
      ${sec('o3', 'si_o3',
        siOpt('maintPct', { unit: '%', dec: 2 }) + siOpt('insPct', { unit: '%', dec: 2 }) + siOpt('ovhPct', { unit: '%', dec: 2, help: 'si_ovhHelp' }) + siOpt('genPct', { unit: '%', max: 60, dec: 1 }) + siOpt('other', { unit: perYr })
        + siOpt('landArea', { unit: 'm²' }) + siOpt('landRate', { unit: S.lang === 'ar' ? 'ر.ع./م²/سنة' : 'OMR/m²/yr', dec: 3 }))}
      ${sec('o4', 'si_o4', siOpt('wcPct', { unit: '%', dec: 1 }) + siOpt('contPct', { unit: '%', dec: 1 }))}
      ${sec('o5', 'si_o5', siOpt('loanPct', { max: 95, unit: '%' }) + siOpt('loanRate', { unit: '%', dec: 2 }) + siOpt('loanYears', { step: 1, unit: t('si_yrs') }))}
      ${sec('o6', 'si_o6',
        fld('simple.vatRecovery', { type: 'select', rerender: true, label: 'f_vatRecovery', help: 'h_vatRecovery', options: [['full', t('vr_full')], ['none', t('vr_none')]] })
        + siOpt('importPct', { max: 100, unit: '%' }) + siOpt('rawImportPct', { max: 100, unit: '%' }) + siOpt('exportPct', { max: 100, unit: '%' })
        + siOpt('priceEsc', { unit: '%', min: -20, dec: 1 }) + siOpt('costEsc', { unit: '%', min: -20, dec: 1 }))}`;
    return `
      <div class="si-head"><div><h1>${esc(t('si_title'))}</h1><p class="sub">${esc(t(sav ? 'si_introSav' : 'si_intro'))}</p></div>
        <div class="btns">${undoBtn(p)}<button class="btn pri" data-action="results">${esc(t('seeResults'))}</button></div></div>
      <div class="si-kinds" role="radiogroup" aria-label="${esc(t('si_kindLabel'))}">${kindCard('product', 'si_kProduct', 'si_kProductSub')}${kindCard('saving', 'si_kSaving', 'si_kSavingSub')}</div>
      <div class="wiz si"><div>
      ${describe}
      ${review}
      <h2 class="si-opt-title">${esc(t('si_advTitle'))}</h2><p class="small">${esc(t('si_advIntro'))}</p>
      ${o0}
      ${opts}
      </div>
      <aside class="side"><div class="card prev" id="siOut">${siOut(p)}</div></aside></div>`;
  }
  /** The line under the two costs: the saving, or — if the expected cost is higher — the yearly cost increase. */
  function savLineHtml(s) {
    const up = E.simpleCostUp(s), v = E.simpleSaving(s);
    if (up > 0) return `<div class="alert bad" style="margin:0" id="siSaving">${icon('warn')}<span><b>${esc(t('si_costUp', { v: moneyTxt(up, true) }))}</b> ${esc(t('si_costUpHelp'))}</span></div>`;
    return `<div class="alert ${v > 0 ? 'good' : 'info'}" style="margin:0" id="siSaving">${v > 0 ? icon('check') : icon('info')}<span>${esc(v > 0 ? t('si_savCalc', { v: moneyTxt(v, true) }) : t('si_savNeed'))}</span></div>`;
  }
  function siSums(s) {
    if (s.basis === 'stated') return { o1: [num(s.wcPct) ? t('st_sWc', { w: num(s.wcPct) }) : t('st_sNoWc'), num(s.benefitEsc) || num(s.costEsc) ? t('si_escal') : t('si_flat'), num(s.loanPct) > 0 ? t('si_o5s', { l: num(s.loanPct), r: num(s.loanRate, 7) }) : t('si_o5none')].join(' · ') };
    const Lb = E.simpleLabour(s);
    const o0 = s.kind === 'saving' ? t('si_pt_' + (s.plantType || 'fluid')) : t('si_pt_' + (s.plantType || 'fluid')) + ' · ' + (E.simpleUtil(s).v > 0 ? t('si_o0util', { v: moneyTxt(E.simpleUtil(s).v), u: unitOne(s.unit) }) : t('si_o0noUtil'));
    if (s.kind === 'saving') return { o0, o1: t('si_o1savS', { b: pick0(s, 'buildYears'), l: pick0(s, 'life') }), o3: s.afterIncl === 'yes' ? t('si_o3savIncl') : t('si_o3savS', { m: pick0(s, 'maintPct'), n: Lb.operators }),
      o5: pick0(s, 'loanPct') > 0 ? t('si_o5s', { l: pick0(s, 'loanPct'), r: pick0(s, 'loanRate') }) : t('si_o5none'),
      o6: [t(s.vatRecovery === 'none' ? 'si_vatNo' : 'si_vatYes'), pick0(s, 'priceEsc') || pick0(s, 'costEsc') ? t('si_escal') : t('si_flat')].join(' · ') };
    return { o0, o1: t('si_o1s', { u: pick0(s, 'utilization'), l: pick0(s, 'life') }), o2: t('si_o2s', { n: Lb.operators, c: moneyTxt(Lb.col, true) }),
      o3: t('si_o3s', { m: pick0(s, 'maintPct'), g: pick0(s, 'genPct') }), o4: t('si_o4s', { w: pick0(s, 'wcPct'), c: pick0(s, 'contPct') }),
      o5: pick0(s, 'loanPct') > 0 ? t('si_o5s', { l: pick0(s, 'loanPct'), r: pick0(s, 'loanRate') }) : t('si_o5none'),
      o6: [t(s.vatRecovery === 'none' ? 'si_vatNo' : 'si_vatYes'), pick0(s, 'importPct') > 0 || pick0(s, 'rawImportPct') > 0 ? t('si_imports') : t('si_noImports'), pick0(s, 'priceEsc') || pick0(s, 'costEsc') ? t('si_escal') : t('si_flat')].join(' · ') };
  }
  const pick0 = (s, k) => (s[k] !== '' && s[k] != null) ? +s[k] : E.simpleDefault(s, k)[0];
  function fciText(s, F) {
    if (F.problem === 'unit') return `${icon('warn')}<span>${esc(t('si_refBadUnit', { r: unitLabel(F.refUnit), u: unitLabel(s.unit) }))}</span>`;
    if (F.problem === 'type') return `${icon('warn')}<span>${esc(t('si_refBadType', { r: t('si_pt_' + F.refType), u: t('si_pt_' + (s.plantType || 'fluid')) }))}</span>`;
    if (!F.ok) return `${icon('info')}<span>${esc(t('si_fciMissing_' + F.method))}</span>`;
    const r = ` (${esc(t('si_range'))} ${esc(moneyTxt(F.low, true))} – ${esc(moneyTxt(F.high, true))})`;
    const how = F.method === 'ai' ? (F.direct ? t('si_fciAiDirect', { c: moneyTxt(F.refCostOmr, true), y: F.refYear, a: F.iNow, b: F.iThen }) : t('si_fciScale', { c: moneyTxt(F.refCostOmr, true), q: nf2.format(F.ratio), n: F.exp, a: F.iNow, b: F.iThen, y: F.refYear }))
      : F.method === 'scale' ? t('si_fciScale', { c: moneyTxt(F.refCostOmr, true), q: nf2.format(F.ratio), n: F.exp, a: F.iNow, b: F.iThen, y: F.refYear })
      : F.method === 'lang' ? t('si_fciLang', { e: moneyTxt(F.pec, true), f: F.factor }) : t('si_fciTotal');
    return `${icon('check')}<span><b>${esc(t('si_fci', { v: moneyTxt(F.fci, true) }))}</b>${r}<br><b>${esc(t('si_fund', { v: moneyTxt(siTotal(s, F.fci), true), w: moneyTxt(F.fci * pick0(s, 'wcPct') / 100, true) }))}</b><br><span class="small">${esc(how)}</span>${F.outOfRange ? `<br><b class="small">${esc(t('si_refRange', { q: nf2.format(F.ratio) }))}</b>` : ''}</span>`;
  }
  /** The investment reference: a published plant from the library (with its links), or the AI's own benchmark marked as not traceable, with what would firm it up. */
  function aiInvHtml(s) {
    const A = (s.inv || {}).ai; if (!A) return '';
    const R = A.refKey && E.REF_PLANTS[A.refKey];
    const capTxt = A.cap ? `${nf0.format(A.cap)} ${unitLabel(A.unit)}${S.lang === 'ar' ? '/سنة' : '/yr'}` : '';
    const lists = [['ai_excludes', A.excludes], ['ai_assumptions', A.assumptions]].filter(x => x[1] && x[1].length).map(([k, l]) => `<p class="small" style="margin:6px 0 0"><b>${esc(t(k))}</b> ${l.map(esc).join(' · ')}</p>`).join('');
    const need = (A.neededInfo && A.neededInfo.length ? A.neededInfo : [t('ai_needGeneric')]);
    if (R) {
      const links = [safeUrl(R.url), safeUrl(R.url2)].filter(Boolean).map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t(i ? 'ai_srcMore' : 'ai_srcLink'))}</a>`).join(' · ');
      return `<div class="ai-note ref-ok"><span class="badge good">${esc(t('ai_refLib'))}</span> <span class="small">${esc(t('ai_refLibHelp'))}</span>
        <p class="small" style="margin:6px 0 0"><b>${esc(L2(R.name))}</b><br>${esc(t('ai_refCost', { c: nf0.format(R.cost) + ' ' + R.cur, y: R.year, q: capTxt }))}<br>${esc(L2(R.scope))}<br>${esc(R.src)}${links ? ' — ' + links : ''}</p>${lists}</div>`;
    }
    return `<div class="ai-note ref-no"><span class="badge warn">${esc(t('ai_refNone'))}</span> <span class="small">${esc(t('ai_conf_' + A.confidence))} · ${esc(t('ai_badge', { d: A.at }))}</span>
      <p class="small" style="margin:6px 0 0"><b>${esc(A.basis || t('ai_ref'))}</b>${capTxt ? ' — ' + esc(capTxt) : ''} · ${esc(nf0.format(A.cost))} ${esc(A.cur)} (${A.year})${A.exp && A.cap ? ` · ${esc(t('si_exp'))} ${A.exp}` : ''}${A.source ? `<br>${esc(t('ai_source'))} ${esc(A.source)}` : ''}${A.notes ? `<br>${esc(A.notes)}` : ''}</p>
      ${A.items && A.items.length ? `<ul class="ai-items">${A.items.map(x => `<li>${esc(x.item)}: ${esc(nf0.format(x.cost))} ${esc(A.cur)}</li>`).join('')}</ul>` : ''}${lists}
      <p class="small" style="margin:6px 0 0"><b>${esc(t('ai_needTitle'))}</b></p><ul class="ai-items">${need.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  }
  /** Claude's follow-up question, with quick answers and a box for your own. */
  function aiAskHtml(s) {
    const Q = s.aiAsk; if (!Q) return '';
    return `<div class="ai-ask" role="group" aria-labelledby="aiAskQ"><p style="margin:0"><b id="aiAskQ">${icon('spark')} ${esc(Q.question)}</b></p>${Q.why ? `<p class="small" style="margin:4px 0 8px">${esc(Q.why)}</p>` : ''}
      ${Q.options.length ? `<div class="btns">${Q.options.map(o => `<button type="button" class="btn sm" data-action="aiAnswer" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>` : ''}
      <form class="ai-form" data-form="aiAnswer" style="margin-top:8px"><input type="text" id="aiAnswer" maxlength="300" placeholder="${esc(t('ai_answerPh'))}" aria-label="${esc(t('ai_answerPh'))}"><button class="btn sm pri" type="submit">${esc(t('ai_answer'))}</button><button class="btn sm ghost" type="button" data-action="aiSkipQ">${esc(t('ai_skipQ'))}</button></form></div>`;
  }
  /** Money to fund at the start: fixed capital (with contingency) plus starting working capital. */
  const siTotal = (s, fci) => fci * (1 + pick0(s, 'contPct') / 100) + fci * pick0(s, 'wcPct') / 100;
  /** Low / base / high investment and what each does to NPV at the MARR, with the one used in the analysis marked. */
  function aiRangeHtml(p) {
    const s = p.simple, F = E.simpleFci(s); if (F.method !== 'ai' || !F.ok) return '';
    const pick = (s.inv && s.inv.pick) || 'base', ready = !E.simpleMissing(Object.assign({}, s, { inv: s.inv })).length;
    let pass = 0, done = 0;
    const rows = ['low', 'base', 'high'].map(k => { let v = null; if (ready) { try { v = E.simpleVariant(p, { pick: k }, S.lang); } catch (e) { v = null; } }
      const f = F.fciBase * E.aiPickFactor(F.ai, k); if (v) { done++; if (v.npv >= 0) pass++; }
      return `<tr class="${k === pick ? 'on' : ''}"><th scope="row">${esc(t('ai_' + k))}</th><td class="n" dir="ltr">${esc(moneyTxt(f, true))}</td><td class="n" dir="ltr">${esc(moneyTxt(v ? v.total : siTotal(s, f), true))}</td>
        <td class="n" dir="ltr">${v ? `<span class="${v.npv >= 0 ? 'good' : 'bad'}">${esc(moneyTxt(v.npv, true))}</span>` : '–'}</td><td class="n" dir="ltr">${v && v.irr != null ? esc(pctTxt(v.irr)) : '–'}</td>
        <td>${k === pick ? `<span class="badge good">${esc(t('ai_used'))}</span>` : `<button type="button" class="btn sm" data-action="invPick" data-v="${k}">${esc(t('ai_use'))}</button>`}</td></tr>`; }).join('');
    const A = F.ai || {}, okRef = !!(A.refKey && E.REF_PLANTS[A.refKey]);
    return `<div class="ai-range"><h3 class="h4" style="margin:12px 0 6px">${esc(t('ai_rangeTitle', { r: pctTxt(num(s.marr) / 100) }))} <span class="badge ${okRef ? 'good' : 'warn'}" id="benchBadge">${esc(t(okRef ? 'bench_okShort' : 'bench_prelim'))}</span></h3>
      <div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('ai_rangeTitle', { r: pctTxt(num(s.marr) / 100) }))}"><table><thead><tr><th></th><th class="n">${esc(t('si_fciShort'))}</th><th class="n">${esc(t('si_totalFund'))}</th><th class="n">${esc(t('k_npv'))}</th><th class="n">${esc(t('k_irr'))}</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
      ${done ? `<p style="margin:8px 0 0"><b>${esc(t(pass === 3 ? 'ai_passAll' : pass === 0 ? 'ai_passNone' : 'ai_passSome', { n: pass }))}</b></p>` : ''}
      <p class="small" style="margin:6px 0 0">${F.ai && F.ai.basis ? esc(t('ai_benchmark', { b: F.ai.basis, y: F.ai.year })) + ' ' : ''}${esc(ready ? t('ai_rangeNote', { l: Math.round((F.lowF - 1) * 100) + '%', h: '+' + Math.round((F.highF - 1) * 100) + '%' }) : t('ai_rangeWait'))}${F.ai && F.ai.rangeWhy ? ' ' + esc(F.ai.rangeWhy) : ''}</p></div>`;
  }
  function siOut(p) {
    const s = p.simple, miss = E.simpleMissing(s);
    const aiCan = miss.some(k => ['inv', 'price', 'raw', 'capacity'].includes(k) || (k === 'saving' && !E.simpleCostUp(s))) && (hasV(s.desc) || hasV(cur().info.name));
    const mTxt = k => k === 'saving' && E.simpleCostUp(s) > 0 ? t('si_m_savingUp', { v: moneyTxt(E.simpleCostUp(s), true) }) : t('si_m_' + k);
    if (miss.length) return `<h2 class="h3">${esc(t('si_outTitle'))}</h2><p class="small">${esc(t('si_missing'))}</p><ul class="si-miss">${miss.map(k => `<li><button type="button" class="linkbtn" data-action="siFocus" data-k="${k}">${esc(mTxt(k))}</button></li>`).join('')}</ul>${aiCan ? `<div class="ai-fillall"><p class="small">${esc(t('ai_fillAllHelp'))}</p>${aiBtn(['all'], 'ai_fillAll', true)}</div>` : ''}`;
    let a; try { a = analysis(p); } catch (e) { return ''; }
    const m = a.m; let ms = null; try { ms = E.msp(p); } catch (e) { ms = null; }
    const marr = num(s.marr);
    if (s.basis === 'stated') { const tb = E.textbook(a.res, marr / 100), ok2 = tb.pw >= 0;
      return `<h2 class="h3">${esc(t('si_outTitle'))}</h2><div class="si-verdict ${ok2 ? 'good' : 'bad'}">${esc(ok2 ? t('si_ok', { m: marr }) : t('si_notOk', { m: marr }))}</div>
        <dl class="si-kpi"><dt>PW @ MARR ${marr}%</dt><dd>${money(tb.pw)}</dd><dt>${esc(t('k_irr'))}</dt><dd>${tb.irr == null ? '–' : esc(pctTxt(tb.irr, 2))}</dd>
        <dt>ERR (ε = MARR)</dt><dd>${tb.err == null ? '–' : esc(pctTxt(tb.err, 2))}</dd><dt>${esc(t('tb_theta'))}</dt><dd>${tb.theta == null ? esc(t('never')) : esc(t('years', { n: nf2.format(tb.theta) }))}</dd></dl>
        <button class="btn pri" style="width:100%;margin-top:12px" data-action="results">${esc(t('seeResults'))}</button>`; }
    const irr = m.irr && m.irr.value != null ? m.irr.value : null;
    const ok = m.npv >= 0;
    const errs = a.val.errors.length ? `<div class="alert bad" style="margin-top:10px">${icon('warn')}<span>${a.val.errors.map(e => esc(msgFor(e))).join('<br>')}</span></div>` : '';
    return `<h2 class="h3">${esc(t('si_outTitle'))}</h2>
      ${(Q => Q.ok ? `<div class="si-verdict ${ok ? 'good' : 'bad'}">${esc(ok ? t('si_ok', { m: marr }) : t('si_notOk', { m: marr }))}</div>` : `<div class="si-verdict bad" id="siUnreal">${esc(t('rl_verdict'))}: ${esc(t('rl_short'))}</div>`)(E.simpleRealism(p, a.res))}
      <dl class="si-kpi">
        <dt>${esc(t('k_npv'))} @ MARR ${marr}%</dt><dd>${money(m.npv, true)}</dd>
        <dt>${esc(t('k_irr'))}</dt><dd>${irr == null ? '–' : esc(pctTxt(irr))} <span class="small">${esc(irr != null && irr * 100 >= marr ? t('si_aboveMarr') : t('si_belowMarr'))}</span></dd>
        <dt>${esc(t('si_fciShort'))}</dt><dd>${money(m.fixedInvestment, true)}</dd>
        ${s.kind === 'saving' ? `<dt>${esc(t('k_pb'))}</dt><dd>${yrsH(m.paybackSimple)}</dd>
        <dt>${esc(t('si_minSaving'))}</dt><dd>${ms ? esc(moneyTxt(ms.prices[0].price)) + esc(S.lang === 'ar' ? ' / سنة' : ' / yr') : esc(t('never'))}</dd>` : `<dt>${esc(t('k_unitCost'))}</dt><dd>${m.unitCost ? esc(moneyTxt(m.unitCost.full)) + ' / ' + esc(unitOne(s.unit)) : '–'}</dd>
        <dt>${esc(t('k_msp'))}</dt><dd>${ms ? esc(moneyTxt(ms.prices[0].price)) + ' / ' + esc(unitOne(s.unit)) : esc(t('never'))}</dd>`}
      </dl>${errs}
      <button class="btn pri" style="width:100%;margin-top:12px" data-action="results">${esc(t('seeResults'))}</button>`;
  }
  function refreshSimple(p) {
    const o = document.getElementById('siOut'); if (o) o.innerHTML = siOut(p);
    const f = document.getElementById('siFci'); if (f) { const F = E.simpleFci(p.simple); f.innerHTML = fciText(p.simple, F); f.className = 'alert ' + (F.ok ? 'good' : 'info') + ' full'; }
    const s = p.simple, miss = E.simpleMissing(s), sums = siSums(s);
    { const el = document.getElementById('siSavingBox'); if (el) el.innerHTML = savLineHtml(s); }
    for (const k of ['price', 'raw', 'saving']) { const el = document.getElementById('sinote_' + k); if (el) el.innerHTML = aiNoteHtml(s, k); }
    { const el = document.getElementById('siMarrIll'); if (el) el.hidden = num(s.marr) !== 8 || !!(s.userSet && s.userSet.marr); }
    { const el = document.getElementById('siRange'); if (el) el.innerHTML = aiRangeHtml(p); }
    for (const id of Object.keys(sums)) { const el = document.getElementById('sisum_' + id); if (el) el.textContent = sums[id]; }
    for (const k of ['capacity', 'price', 'raw', 'saving', 'inv', 'marr', 'afterIncl', 'invTotal', 'annualBenefit', 'life']) { const el = document.getElementById('sireq_' + k); if (el) { const m = miss.includes(k); el.className = 'badge ' + (m ? 'bad' : 'good'); el.textContent = m ? t('si_needed') : '✓'; } }
    for (const k of Object.keys(E.SIMPLE_EST).concat(['operators'])) { const el = document.getElementById('sitag_' + k); if (!el) continue; const set = s[k] !== '' && s[k] != null;
      const fd = set && s.descSet && s.descSet[k]; el.className = 'badge' + (fd ? ' good' : set ? '' : ' ill'); el.textContent = t(fd ? 'st_fromDesc' : set ? 'youSet' : 'si_est'); const h = document.querySelector('#sih_' + k + ' .si-basis'); if (h && set) h.textContent = t('si_clear'); }
    const est = E.simpleEstimates(p.simple);
    for (const k of Object.keys(est)) { const el = document.getElementById('f_simple_' + k); if (el) el.placeholder = fmtEst(est[k].value, el.step && el.step !== 'any' && +el.step < 1 ? 2 : 0);
      const h = document.querySelector('#sih_' + k + ' .si-basis'); if (h && (p.simple[k] === '' || p.simple[k] == null)) h.textContent = t('si_estIs', { v: el ? el.placeholder : fmtEst(est[k].value) }) + ' — ' + t(est[k].basis); }
  }
  function vWizardLegacy() {
    const p = cur();
    const a = analysis(p);
    const errSteps = new Set(a.val.errors.map(e => stepOfPath(e.path)));
    const cur0 = stepNo(S.step);
    const steps = ORDER.concat([7]).map(id => { const n = stepNo(id); return `<button data-action="step" data-step="${id}"${S.step === id ? ' aria-current="step"' : ''} class="${S.step === id ? 'on' : ''} ${n < cur0 ? 'done' : ''} ${errSteps.has(id) ? 'haserr' : ''}"><i>${n}</i>${esc(t('step' + id))}</button>`; }).join('');
    const body = (STEP_BODY()[S.step] || wStep1)();
    return `
      <h1>${esc(pname(p))} ${p.sample ? `<span class="badge sample">${t('sampleBadge')}</span>` : ''}</h1>
      <p class="sub">${esc(t('stepOf', { a: cur0, b: ORDER.length + 1 }))}</p>
      <nav class="stepper" aria-label="${esc(t('stepsLabel'))}">${steps}</nav>
      <div class="progress" aria-hidden="true"><div style="width:${(cur0 / (ORDER.length + 1)) * 100}%"></div></div>
      <div class="wiz"><div class="card">${body}
        <div class="wtools">${undoBtn(p)}<button class="btn sm ghost" data-action="resetStep" data-step="${S.step}">${esc(t('resetStep'))}</button></div>
        <div class="wnav"><button class="btn" data-action="prev"${S.step === ORDER[0] ? ' disabled' : ''}>${S.lang === 'ar' ? '→' : '←'} ${esc(t('back'))}</button>
        ${S.step !== ORDER[ORDER.length - 1] ? `<button class="btn pri" data-action="next">${esc(t('next'))} ${S.lang === 'ar' ? '←' : '→'}</button>` : `<button class="btn pri" data-action="results">${esc(t('seeResults'))} ${S.lang === 'ar' ? '←' : '→'}</button>`}</div></div>
        <aside class="side"><div class="card prev" id="livePrev"></div><div class="card" id="liveIssues"></div></aside></div>`;
  }
  const ZONES = { duqm: 'z_duqm', sohar: 'z_sohar', salalah: 'z_salalah', mazyunah: 'z_mazunah', seeb: 'z_mct', ibri: 'z_dhahirah' };
  function landHint(p) {
    // land area turns a purchase price into OMR per m², and a lease rate into a yearly rent the user can put in operating costs
    const K = p.capex || {}, area = +K.landArea || 0, rate = +K.landRentRate || 0, land = +K.land || 0;
    if (!(area > 0)) return '';
    const rent = Math.round(area * rate * 1000) / 1000;
    const line = (p.opex.lines || []).find(l => l.key === 'rent');
    const inOpex = line && line.basis === 'annual' && Math.abs((+line.amount || 0) - rent) < 0.0005;
    const parts = [];
    if (land > 0) parts.push(t('la_perM2', { v: moneyTxt(land / area) }));
    if (rate > 0) parts.push(t('la_rent', { v: moneyTxt(rent) }) + ' ' + (inOpex ? t('la_inOpex') : ''));
    if (!parts.length) parts.push(t('la_none'));
    return `<div class="alert info full" style="margin:0">${icon('info')}<span>${esc(parts.join(' '))}${rate > 0 && !inOpex && !isReadOnly() ? ` <button class="btn sm" data-action="landRentApply">${esc(t('la_apply', { v: moneyTxt(rent) }))}</button>` : ''}</span></div>`;
  }
  function itHint(p) {
    let m; try { m = analysis(p).m; } catch (e) { return ''; } const it = m.indirect || {};
    const parts = [];
    if (p.fin.vatRecovery === 'none' && m.revenue > 38500) parts.push(t('it_regHint'));
    if (it.active) parts.push(t('it_effect', { c: moneyTxt(it.capexDuty + it.capexVat, true), o: moneyTxt(it.opexDuty + it.opexVat, true) }));
    else parts.push(t('it_none'));
    return `<div class="alert info full" style="margin:0">${icon('info')}<span>${esc(parts.join(' '))}</span></div>`;
  }
  function opHoursNote(p) {
    const d = num(p.info.operatingDays), h = num(p.info.hoursPerDay); if (!(d > 0 && h > 0)) return '';
    const q = p.revenue.products[0] || {}; const hrs = d * h; const cap = num(q.capacity);
    return `<div class="small full" style="margin-top:-4px">${esc(t('opHoursNote', { h: nf0.format(hrs) }))}${cap > 0 ? ' ' + esc(t('opRateNote', { r: nf1.format(cap / hrs), u: unitLabel(q.unit) })) : ''}</div>`;
  }
  function zoneHint(p) {
    const z = ZONES[p.info.location]; if (!z || p.fin.taxExempt !== 'none') return '';
    return `<div class="alert info full" style="margin:0">${icon('info')}<span>${esc(t('zoneHint', { w: E.wilayatName(p.info.governorate, p.info.location, S.lang), z: t(z) }))}</span></div>`;
  }
  function relPicker(sec) {
    const p = cur(); const v = p.reliability[sec];
    return `<div class="rel"><span>${esc(t('reliabilityQ'))}</span>${['verified', 'research', 'estimate'].map(k => `<label><input type="radio" name="rel_${sec}" data-path="reliability.${sec}" data-kind="text" value="${k}"${v === k ? ' checked' : ''}> ${esc(t('rel' + k[0].toUpperCase() + k.slice(1)))}</label>`).join('')}<div class="help" style="flex-basis:100%;margin:0">${esc(t('relNote'))}</div></div>`;
  }
  function wStep1() {
    const p = cur(); const q = p.revenue.products[0];
    const tpls = Object.keys(E.TEMPLATES);
    return `<h2>${esc(t('s1Title'))}</h2><p class="sub">${esc(t('s1Help'))}</p>
      <div class="tplbox"><label for="tplSel"><b>${esc(t('tplTitle'))}</b></label><div class="btns" style="margin-top:6px"><select id="tplSel" style="max-width:320px">${opt('', t('tplNone'), p.template || '')}${tpls.map(k => opt(k, t('tpl_' + k), p.template || '')).join('')}</select><button class="btn sm" data-action="tplApply">${esc(t('tplApply'))}</button></div><div class="help">${esc(t('tplHelp'))}</div></div>
      <div class="form">
      ${fld('info.name', { type: 'text', cls: 'full' })}
      ${fld('info.sector', { type: 'select', options: SECTORS.map(s => [s, t('sec_' + s)]) })}
      ${fld('info.projectType', { type: 'select', options: PTYPES.map(s => [s, t('pt_' + s)]) })}
      ${fld('info.governorate', { type: 'select', rerender: true, options: GOVS.map(s => [s, t('gov_' + s)]) })}
      ${fld('info.location', { type: 'select', help: 'h_location', options: [['', t('wilPick')]].concat((E.WILAYATS[p.info.governorate] || []).map(w => [w[0], w[S.lang === 'ar' ? 2 : 1]])) })}
      ${fld('info.description', { type: 'textarea', cls: 'full' })}
      <p class="small full" style="margin:0">${esc(t('capInRevenue'))} <a href="#" data-action="step" data-step="3">${esc(t('step3'))}</a></p>
      ${fld('info.operatingDays', { min: 0, max: 366, help: 'h_operatingDays' })}
      ${fld('info.hoursPerDay', { min: 0, max: 24, step: 0.5, help: 'h_hoursPerDay', unit: S.lang === 'ar' ? 'ساعة/يوم' : 'h / day' })}
      ${opHoursNote(p)}
      ${fld('info.constructionYears', { min: 1, max: 10, step: 1, help: 'h_constructionYears' })}
      ${fld('info.operatingYears', { min: 1, max: 50, step: 1 })}
    </div>${p.revenue.products.length > 1 ? `<p class="small">${esc(t('mainProduct'))}: ${esc(prodName(q, 0))} — ${esc(t('productsHelp'))}</p>` : ''}`;
  }
  function wStep2() {
    const p = cur(); const o = OMR();
    const mny = ['land', 'building', 'equipment', 'installation', 'infrastructure', 'engineering', 'licenses', 'preOperating'];
    const wc = p.capex.wcMode;
    return `<h2>${esc(t('s2Title'))}</h2><p class="sub">${esc(t('s2Help'))}</p><div class="form">
      ${fld('capex.land', { min: 0, unit: o })}
      ${fld('capex.landArea', { rerender: true, min: 0, unit: S.lang === 'ar' ? 'م²' : 'm²', help: 'h_landArea' })}
      ${fld('capex.landRentRate', { rerender: true, min: 0, unit: S.lang === 'ar' ? 'ر.ع./م²/سنة' : 'OMR/m²/yr', help: 'h_landRentRate', badge: srcBadge('landMadayn') })}
      ${landHint(p)}
      ${mny.filter(k => k !== 'land').map(k => fld('capex.' + k, { min: 0, unit: o, gl: k === 'equipment' ? 'capex' : null })).join('')}
      ${fld('capex.contingencyPct', { min: 0, max: 100, unit: '%', badge: illBadge('capex.contingencyPct'), gl: 'contingency' })}
      ${fld('capex.importPct', { min: 0, max: 100, unit: '%', help: 'h_importPct', badge: srcBadge('customsOm') })}
      ${fld('capex.capexVatPct', { min: 0, max: 100, unit: '%', help: 'h_capexVatPct' })}
      ${fld('capex.wcMode', { type: 'select', rerender: true, gl: 'wc', options: [['pctRevenue', t('wcPct')], ['amount', t('wcAmount')], ['days', t('wcDays')]] })}
      ${wc === 'amount' ? fld('capex.wcAmount', { min: 0, unit: o }) : wc === 'days' ? '<div></div>' : fld('capex.wcPct', { min: 0, max: 100, unit: '%', badge: illBadge('capex.wcPct') })}
      <p class="small full" style="margin:4px 0 0">${esc(t(wc === 'days' ? 'termsHelpDays' : 'termsHelp'))}</p>
      ${fld('capex.recvDays', { min: 0, unit: S.lang === 'ar' ? 'يوم' : 'days' }) + fld('capex.invDays', { min: 0, unit: S.lang === 'ar' ? 'يوم' : 'days' }) + fld('capex.payDays', { min: 0, unit: S.lang === 'ar' ? 'يوم' : 'days' })}
    </div>
    <div class="sumbox" id="capexSum"></div>${phasingBox(p)}${costEstBox(p)}
    <details class="adv"><summary>${esc(t('advancedFields'))}</summary><div class="form">
      ${fld('capex.buildingLife', { min: 1, step: 1, badge: illBadge('capex.buildingLife') })}${fld('capex.infraLife', { min: 1, step: 1, badge: illBadge('capex.infraLife') })}
      ${fld('capex.equipmentLife', { min: 1, step: 1, badge: illBadge('capex.equipmentLife') })}${fld('capex.amortYears', { min: 1, step: 1 })}
      ${fld('capex.replaceEquipment', { type: 'checkbox', cls: 'full' })}
      ${fld('capex.residualMode', { type: 'select', rerender: true, gl: 'residual', options: [['book', t('resBook')], ['pct', t('resPct')]] })}
      ${p.capex.residualMode === 'pct' ? fld('capex.residualPct', { min: 0, max: 100, unit: '%' }) : '<div></div>'}
      ${fld('capex.landResidualPct', { min: 0, max: 100, unit: '%' })}
      ${fld('capex.decommission', { min: 0, unit: OMR(), help: 'h_decommission' })}
    </div></details>${relPicker('capex')}`;
  }
/* app/08_data_library.js — Oman data library page.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- Oman data library page ---------- */
  const UKEY = 'ofc.data.user';
  function userData() { try { const v = JSON.parse(lsGet(UKEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function saveUserData(list) { lsSet(UKEY, JSON.stringify(list)); }
  const L2 = a => Array.isArray(a) ? a[S.lang === 'ar' ? 1 : 0] : (a || '');
  const STATUS_CH = { official: 'attractive', secondary: 'borderline', unavailable: 'invalid', user: 'quickb' };
  function dataCard(d, user) {
    const st = user ? 'user' : d.status; const ro = isReadOnly();
    const applyBtn = !user && ['elecNonRes', 'waterNonRes'].includes(d.id) && cur() && !ro ? `<button class="btn sm" data-action="dataApply" data-id="${d.id}">${esc(t('db_apply'))}</button>` : '';
    return `<article class="dcard"><div class="dhead"><h3 class="h4">${esc(user ? d.label : L2(d.label))}</h3><span class="chip ${STATUS_CH[st] || ''}">${esc(t('ds_' + st))}</span></div>
      <div class="dval">${d.value != null && d.value !== '' ? `<b dir="ltr">${esc(String(d.value))}</b> <span class="small">${esc(user ? d.unit || '' : L2(d.unit))}</span>` : `<span class="small">${esc(t('db_noValue'))}</span>`}</div>
      ${user ? (d.note ? `<p class="small">${esc(d.note)}</p>` : '') : `<p class="small">${esc(L2(d.text))}</p>`}
      <dl class="dmeta"><dt>${esc(t('db_industry'))}</dt><dd>${esc(user ? d.industry || '—' : L2(d.industry))}</dd><dt>${esc(t('db_location'))}</dt><dd>${esc(user ? d.location || '—' : L2(d.location))}</dd>
        <dt>${esc(t('db_effective'))}</dt><dd dir="ltr">${esc(d.effective || '—')}</dd><dt>${esc(t('db_source'))}</dt><dd>${safeUrl(d.url) ? `<a href="${esc(safeUrl(d.url))}" target="_blank" rel="noopener noreferrer">${esc(user ? d.org || d.url : L2(d.org))}</a>` : esc((user ? d.org : L2(d.org)) || '—')}</dd></dl>
      ${!user && L2(d.cond) ? `<p class="small dcond">${esc(L2(d.cond))}</p>` : ''}
      <div class="btns">${applyBtn}${!user && d.status === 'unavailable' && !ro ? `<button class="btn sm" data-action="dataEstimate" data-id="${d.id}">${esc(t('db_addEstimate'))}</button>` : ''}${user ? `<button class="btn sm ghost danger" data-action="dataDel" data-id="${esc(d.id)}">${esc(t('del'))}</button>` : ''}</div></article>`;
  }
  function vData() {
    const q = (S.dq || '').toLowerCase(), tp = S.dtopic || '', ss = S.dstatus || '';
    const match = d => (!tp || d.topic === tp) && (!ss || d.status === ss) && (!q || [L2(d.label), L2(d.text), d.org, L2(d.location)].join(' ').toLowerCase().includes(q));
    const groups = E.DATA_TOPICS.map(k => [k, E.OMAN_DATA.filter(d => d.topic === k && match(d))]).filter(g => g[1].length);
    const mine = userData().filter(d => !q || [d.label, d.note, d.org].join(' ').toLowerCase().includes(q));
    const cnt = k => E.OMAN_DATA.filter(d => d.status === k).length;
    return `<section class="dash-head"><div><h1>${esc(t('db_title'))}</h1><p>${esc(t('db_help'))}</p></div></section>
      <div class="tiles" role="list">${['official', 'secondary', 'unavailable'].map(k => `<div class="tile" role="listitem"><span class="tl">${esc(t('ds_' + k))}</span><b>${cnt(k)}</b><span class="small">${esc(t('dsh_' + k))}</span></div>`).join('')}
        <div class="tile" role="listitem"><span class="tl">${esc(t('ds_user'))}</span><b>${userData().length}</b><span class="small">${esc(t('dsh_user'))}</span></div></div>
      <div class="ptools"><div class="field"><label for="dataQ" class="sr">${esc(t('db_search'))}</label><input id="dataQ" type="search" placeholder="${esc(t('db_search'))}" value="${esc(S.dq || '')}"></div>
        <div class="field"><label for="dataTopic" class="sr">${esc(t('db_topic'))}</label><select id="dataTopic">${opt('', t('db_allTopics'), tp)}${E.DATA_TOPICS.map(k => opt(k, t('dt_' + k), tp)).join('')}</select></div>
        <div class="field"><label for="dataStatus" class="sr">${esc(t('db_status'))}</label><select id="dataStatus">${opt('', t('db_allStatus'), ss)}${['official', 'secondary', 'unavailable'].map(k => opt(k, t('ds_' + k), ss)).join('')}</select></div></div>
      <div id="dataList">${groups.map(([k, list]) => `<h2 class="h3 dtopic">${esc(t('dt_' + k))}</h2><div class="dgrid">${list.map(d => dataCard(d, false)).join('')}</div>`).join('') || `<div class="empty">${esc(t('noMatch'))}</div>`}</div>
      <div class="sec-title"><h2>${esc(t('db_mine'))}</h2></div><p class="small" style="margin-top:-6px">${esc(t('db_mineHelp'))}</p>
      ${mine.length ? `<div class="dgrid">${mine.map(d => dataCard(d, true)).join('')}</div>` : ''}
      <form class="card dform" id="dataForm" data-form="data"><h3 class="h4" style="margin-top:0">${esc(t('db_addTitle'))}</h3><div class="form">
        ${['label', 'value', 'unit', 'industry', 'location', 'effective', 'org', 'url', 'note'].map(k => `<div class="field${k === 'note' || k === 'label' ? ' full' : ''}"><label for="du_${k}">${esc(t('du_' + k))}</label><input id="du_${k}" name="${k}" type="${k === 'effective' ? 'date' : k === 'url' ? 'url' : 'text'}"${k === 'label' ? ' required' : ''} maxlength="${k === 'note' ? 1000 : k === 'url' ? 500 : 200}" value="${esc((S.dPrefill || {})[k] || '')}"></div>`).join('')}
      </div><button class="btn pri" type="submit">${esc(t('db_save'))}</button></form>`;
  }

/* app/09_regulatory_benefits.js — Regulatory step and benefits to Oman.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- step: regulatory feasibility ---------- */
  function wReg() {
    const p = cur(); const a = analysis(p); const rs = E.regStatus(p, a.res); const ro = isReadOnly();
    const stOpts = [['todo', t('rs_todo')], ['progress', t('rs_progress')], ['done', t('rs_done')], ['na', t('rs_na')]];
    const rows = rs.items.map(x => `<tr class="${x.status === 'done' ? 'regdone' : ''}"><td><b>${esc(t('rg_' + x.key))}</b><div class="small">${safeUrl(x.url) ? `<a href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener noreferrer">${esc(L2(x.org))}</a>` : esc(L2(x.org))}</div></td>
      <td><span class="chip ${x.need === 'yes' ? 'borderline' : 'invalid'}">${esc(t(x.need === 'yes' ? 'rn_yes' : 'rn_check'))}</span><div class="small">${esc(t(x.why))}</div></td>
      <td>${cin('reg.items.' + x.key + '.status', { type: 'select', aria: t('rg_' + x.key) + ' — ' + t('rs_status'), options: stOpts, rerender: true })}</td>
      <td>${cin('reg.items.' + x.key + '.note', { type: 'text', aria: t('rg_' + x.key) + ' — ' + t('mk_notes'), ph: t('rg_notePh') })}</td></tr>`).join('');
    return `<h2>${esc(t('s10Title'))}</h2><p class="sub">${esc(t('s10Help'))}</p>
      <div class="alert warn">${icon('warn')}<span>${esc(t('rg_disclaimer'))}</span></div>
      <div class="regsum"><b>${esc(t('rg_progress', { a: rs.done, b: rs.required }))}</b><div class="meter" role="img" aria-label="${esc(t('rg_progress', { a: rs.done, b: rs.required }))}"><div style="width:${Math.round(rs.share * 100)}%"></div></div></div>
      ${rs.zonePending ? `<div class="alert info">${icon('info')}<span>${esc(t('rg_zoneWarn'))}</span></div>` : ''}
      <div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('s10Title'))}"><table class="opex reg"><thead><tr><th>${esc(t('rg_item'))}</th><th>${esc(t('rg_need'))}</th><th>${esc(t('rs_status'))}</th><th>${esc(t('mk_notes'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="small">${esc(t('rg_note'))} <a href="#data">${esc(t('navData'))}</a></p>`;
  }

  /* ---------- one-page projects: the checklist, market, technical and Oman-benefit steps open as their own page ---------- */
  function vStepPage() {
    const p = cur(); if (!p) return vHome();
    const st = [6, 8, 9, 10].includes(S.pageStep) ? S.pageStep : 10, body = STEP_BODY()[st];
    return `<div class="si-head"><div><button class="btn ghost sm" data-action="results">← ${esc(t('backResults'))}</button></div></div>
      <section class="card step-page">${body()}</section>
      <div class="btns" style="margin-top:12px"><button class="btn pri" data-action="results">${esc(t('backResults'))}</button></div>`;
  }
  /* ---------- benefits to Oman (results) ---------- */
  function vNational(p, a) {
    const ni = E.nationalImpact(a.res); const ro = isReadOnly(); const I = p.impact; const M0 = v => v == null ? '–' : money(v, true);
    const use = Object.entries(ni.use).map(([k, v]) => `<li>${esc(t('uk_' + k))}: <b dir="ltr">${esc(nf0.format(Math.round(v)))} ${esc(E.UTIL_KINDS[k] || '')}</b> / ${esc(t('perYr'))}</li>`).join('');
    const vis = E.VISION.filter(k => (I.vision || {})[k]);
    const rs = E.regStatus(p, a.res);
    return `<div class="sec-title"><h2>${esc(t('ni_title'))}</h2></div>
      <p class="small" style="margin-top:-6px">${esc(t('ni_help'))}</p>
      <section class="card"><h3 class="h4" style="margin-top:0">${esc(t('ni_people'))}</h3><div class="kpis" style="margin:0">
        ${kpi(t('i_jobs'), numH(ni.jobs), '')}${kpi(t('i_omani'), numH(ni.omaniJobs), pctH(ni.omaniPct / 100, 0), '', 'omanization')}
        ${kpi(t('ni_omaniWages'), M0(ni.omaniWages), ni.wageApprox ? esc(t('ni_wageApprox')) : esc(t('ni_steady')))}${kpi(t('i_invJob'), ni.jobs > 0 ? M0(a.m.initialInvestment / ni.jobs) : t('na'), '')}</div>
        <h3 class="h4">${esc(t('ni_economy'))}</h3><div class="kpis" style="margin:0">
        ${kpi(t('ni_gva'), M0(ni.gva), esc(t('ni_gvaSub')))}${kpi(t('i_local'), M0(ni.localProc), esc(t('ni_steady')))}${kpi(t('ni_tax'), M0(ni.avgTax), esc(t('ni_taxSub')))}
        ${kpi(t('i_export'), M0(ni.exportRev), esc(t('ni_steady')))}${kpi(t('ni_importSub'), ni.importSub == null ? esc(t('ni_needMarket')) : M0(ni.importSub), esc(t('ni_importSubSub')))}
        ${kpi(t('ni_retained'), ni.retainedProfit == null ? esc(t('ni_needOwn')) : M0(ni.retainedProfit), esc(t('ni_retainedSub')))}${kpi(t('ni_capexLocal'), ni.capexLocal == null ? esc(t('ni_needCapexLocal')) : M0(ni.capexLocal), esc(t('ni_once')))}</div>
        <p class="small">${esc(t('ni_noSum'))}</p>
        <h3 class="h4">${esc(t('ni_resources'))}</h3>${use ? `<ul class="method">${use}</ul>` : `<p class="small">${esc(t('ni_noUse'))}</p>`}
        ${ni.co2 != null ? `<p class="small">${esc(t('ni_co2', { v: nf0.format(Math.round(ni.co2)) }))}</p>` : ''}
        ${ni.econ ? `<h3 class="h4">${esc(t('ni_econTitle'))}</h3><div class="kpis" style="margin:0">${kpi(t('ni_enpv'), money(ni.econ.enpv, true), esc(t('ni_atSdr', { r: (ni.econ.sdr * 100).toFixed(1) + '%' })), ni.econ.enpv >= 0 ? 'hl' : 'warnk')}${kpi(t('ni_eirr'), ni.econ.eirr == null ? esc(t('undefinedIrr')) : N(pctTxt(ni.econ.eirr)), esc(t('ni_swfSub', { f: ni.econ.swf })))}</div><p class="small">${esc(t('ni_econNote'))}</p>` : `<p class="small">${esc(t('ni_econOff'))}</p>`}
        <h3 class="h4">${esc(t('ni_vision'))}</h3>${vis.length ? `<ul class="method">${vis.map(k => `<li>${esc(t('vs_' + k))}</li>`).join('')}</ul>` : `<p class="small">${esc(t('ni_visionNone'))}</p>`}
        <p class="small">${esc(t('ni_visionNote'))}</p>
        ${ro ? '' : `<button class="btn sm" data-action="drawer" data-step="6">${esc(t('ni_edit'))}</button>`}</section>
      <div class="sec-title"><h2>${esc(t('s10Title'))}</h2></div><section class="card"><p style="margin-top:0"><b>${esc(t('rg_progress', { a: rs.done, b: rs.required }))}</b></p>
        <div class="meter" role="img" aria-label="${esc(t('rg_progress', { a: rs.done, b: rs.required }))}"><div style="width:${Math.round(rs.share * 100)}%"></div></div>
        ${rs.zonePending ? `<p class="small">${esc(t('rg_zoneWarn'))}</p>` : ''}${ro ? '' : `<button class="btn sm" data-action="drawer" data-step="10" style="margin-top:10px">${esc(t('rg_open'))}</button>`}</section>`;
  }

/* app/10_rows.js — Generic editable row tables.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- generic editable rows ---------- */
  const ROW_TPL = {
    segment: () => ({ name: '', share: '', evidence: 'estimated' }),
    competitor: () => ({ name: '', capacity: '', price: '', notes: '' }),
    offtake: p => ({ customer: '', product: (p.revenue.products[0] || {}).id || '', volume: '', years: '', status: 'discussion' }),
    material: p => ({ id: 'm' + Math.random().toString(36).slice(2, 8), name: '', product: (p.revenue.products[0] || {}).id || '', qty: '', unit: '', price: '', source: 'local' }),
    utility: p => ({ id: 'u' + Math.random().toString(36).slice(2, 8), kind: 'electricity', name: '', product: (p.revenue.products[0] || {}).id || '', qty: '', tariff: '' }),
    risk: () => ({ risk: '', likelihood: 'medium', impact: 'medium', mitigation: '' }),
    costItem: () => E.newCostItem()
  };
  function rowsTable(p, list, tpl, cols, title) {
    const rows = getPath(p, list) || []; const ro = isReadOnly();
    const cell = (c, i) => { const path = `${list}.${i}.${c.k}`; const aria = title + ' ' + (i + 1) + ' — ' + c.label;
      if (c.type === 'select') return cin(path, { type: 'select', options: c.options, aria, rerender: c.rerender });
      if (c.type === 'text') return cin(path, { type: 'text', aria, ph: c.ph });
      if (c.type === 'static') return `<span class="small">${esc(c.val(rows[i]))}</span>`;
      return cin(path, { aria, w: c.w || '96px', min: c.min }); };
    return `<div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(title)}"><table class="opex rows"><thead><tr>${cols.map(c => `<th>${esc(c.label)}</th>`).join('')}<th><span class="sr">${esc(t('remove'))}</span></th></tr></thead><tbody>
      ${rows.length ? rows.map((r, i) => `<tr>${cols.map(c => `<td>${cell(c, i)}</td>`).join('')}<td>${ro ? '' : `<button class="x" data-action="rowDel" data-list="${list}" data-i="${i}" aria-label="${esc(t('remove') + ': ' + title + ' ' + (i + 1))}">×</button>`}</td></tr>`).join('')
        : `<tr><td colspan="${cols.length + 1}" class="small">${esc(t('noRowsYet'))}</td></tr>`}</tbody></table></div>
      ${ro ? '' : `<button class="btn sm" data-action="rowAdd" data-list="${list}" data-tpl="${tpl}" style="margin-top:8px">+ ${esc(t('addRow'))}</button>`}`;
  }
  const prodOpts = p => p.revenue.products.map((q, i) => [q.id, prodName(q, i)]);
  const EVID_OPTS = () => [['confirmed', t('ev_confirmed')], ['estimated', t('ev_estimated')], ['speculative', t('ev_speculative')]];

/* app/11_market.js — Market feasibility step.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- step: market feasibility ---------- */
  function wMarket() {
    const p = cur(); const U = q => (q.unit || 'units');
    const prodCards = p.revenue.products.map((q, i) => { const b = `market.products.${q.id}`; const u = U(q);
      return `<section class="subcard"><h3 class="h4">${esc(prodName(q, i))} <span class="small">(${esc(t('mk_inUnit', { u }))})</span></h3><div class="form">
        ${fld(b + '.domestic', { label: 'mk_domestic', unit: u + ' / ' + t('perYr'), min: 0 })}${fld(b + '.export', { label: 'mk_export', unit: u + ' / ' + t('perYr'), min: 0 })}
        ${fld(b + '.supply', { label: 'mk_supply', unit: u + ' / ' + t('perYr'), min: 0, help: 'mk_supplyHelp' })}${fld(b + '.imports', { label: 'mk_imports', unit: u + ' / ' + t('perYr'), min: 0 })}
        ${fld(b + '.growth', { label: 'mk_growth', unit: '% / ' + t('perYr') })}${fld(b + '.sizeEvidence', { label: 'mk_sizeEvidence', type: 'select', options: EVID_OPTS() })}
        ${fld(b + '.priceLow', { label: 'mk_priceLow', unit: OMR() + ' / ' + u, min: 0 })}${fld(b + '.priceHigh', { label: 'mk_priceHigh', unit: OMR() + ' / ' + u, min: 0 })}
        ${fld(b + '.source', { label: 'mk_source', type: 'text', cls: 'full', ph: t('mk_sourcePh') })}</div></section>`; }).join('');
    const ch = E.MK_CHANNELS.map(k => `<label class="check"><input type="checkbox" data-path="market.channels.${k}" data-kind="checkbox"${(p.market.channels || {})[k] ? ' checked' : ''}${isReadOnly() ? ' disabled' : ''}> ${esc(t('mkc_' + k))}</label>`).join('');
    const br = E.MK_BARRIERS.map(k => `<label class="check"><input type="checkbox" data-path="market.barriers.${k}" data-kind="checkbox"${(p.market.barriers || {})[k] ? ' checked' : ''}${isReadOnly() ? ' disabled' : ''}> ${esc(t('mkb_' + k))}</label>`).join('');
    return `<h2>${esc(t('s8Title'))}</h2><p class="sub">${esc(t('s8Help'))}</p>
      <div class="form">${fld('market.target', { type: 'textarea', label: 'mk_target', cls: 'full' })}</div>
      <h3>${esc(t('mk_products'))}</h3><p class="small" style="margin-top:-4px">${esc(t('mk_productsHelp'))} <button class="linkbtn" data-action="step" data-step="3">${esc(t('step3'))}</button></p>
      ${prodCards}
      <h3>${esc(t('mk_offtakes'))}</h3><p class="small" style="margin-top:-4px">${esc(t('mk_offtakesHelp'))}</p>
      ${rowsTable(p, 'market.offtakes', 'offtake', [{ k: 'customer', label: t('mk_customer'), type: 'text' }, { k: 'product', label: t('colProduct'), type: 'select', options: prodOpts(p) }, { k: 'volume', label: t('mk_volume'), min: 0 }, { k: 'years', label: t('mk_years'), min: 0, w: '70px' }, { k: 'status', label: t('mk_status'), type: 'select', options: [['signed', t('os_signed')], ['loi', t('os_loi')], ['discussion', t('os_discussion')]] }], t('mk_offtakes'))}
      <div class="form" style="margin-top:12px">${fld('market.topCustomerPct', { label: 'mk_top', unit: '%', min: 0, max: 100, help: 'mk_topHelp' })}</div>
      <div id="mkOut">${mkOut(p)}</div>
      <details class="adv"${(p.market.segments || []).length || (p.market.competitors || []).length ? ' open' : ''}><summary>${esc(t('mk_more'))}</summary>
        <h3>${esc(t('mk_segments'))}</h3>${rowsTable(p, 'market.segments', 'segment', [{ k: 'name', label: t('colName'), type: 'text' }, { k: 'share', label: t('mk_segShare'), min: 0, w: '80px' }, { k: 'evidence', label: t('mk_evidence'), type: 'select', options: EVID_OPTS() }], t('mk_segments'))}
        <h3>${esc(t('mk_competitors'))}</h3>${rowsTable(p, 'market.competitors', 'competitor', [{ k: 'name', label: t('colName'), type: 'text' }, { k: 'capacity', label: t('mk_compCap'), type: 'text' }, { k: 'price', label: t('mk_compPrice'), min: 0 }, { k: 'notes', label: t('mk_notes'), type: 'text' }], t('mk_competitors'))}
        <h3>${esc(t('mk_channels'))}</h3><div class="checks">${ch}</div>
        <h3>${esc(t('mk_barriers'))}</h3><div class="checks">${br}</div>
        <div class="form">${fld('market.barrierNotes', { type: 'textarea', label: 'mk_barrierNotes', cls: 'full' })}</div></details>`;
  }
  function mkOut(p) {
    let mk; try { mk = E.marketCheck(analysis(p).res); } catch (e) { return ''; }
    const P0 = v => v == null ? '–' : N(Math.round(v * 100) + '%'), Q = v => v == null ? '–' : N(nf0.format(Math.round(v)));
    const rows = mk.prods.map(x => `<tr><td>${esc(x.name || x.id)}</td><td class="n">${Q(x.sold)} <span class="small">${esc(x.unit)}</span></td><td class="n">${Q(x.total)}</td><td class="n">${P0(x.share)}</td><td class="n">${x.gap == null ? '–' : x.gap < 0 ? `<span class="small">${esc(t('mk_oversupplied', { q: nf0.format(Math.round(-x.gap)) }))}</span>` : Q(x.gap)}</td><td class="n">${Q(x.importSub)}</td>
      <td>${x.priceFlag ? `<span class="chip ${x.priceFlag === 'within' ? 'attractive' : 'borderline'}">${esc(t('pf_' + x.priceFlag))}</span>` : '–'}</td></tr>`).join('');
    const ev = mk.evidence; const seg = (k, v) => `<i class="ev-${k}" style="width:${Math.max(0, v * 100)}%"></i>`;
    return `<section class="card mkcheck"><h3 class="h4" style="margin-top:0">${esc(t('mk_check'))}</h3>
      <div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('mk_check'))}"><table><thead><tr><th>${esc(t('colProduct'))}</th><th class="n">${esc(t('mk_planned'))}</th><th class="n">${esc(t('mk_market'))}</th><th class="n">${esc(t('mk_share'))}</th><th class="n">${esc(t('mk_gap'))}</th><th class="n">${esc(t('mk_importSub'))}</th><th>${esc(t('mk_priceCheck'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="small" style="margin:12px 0 4px;font-weight:600">${esc(t('mk_evidenceTitle'))}</div>
      <div class="evbar" role="img" aria-label="${esc(t('mk_evidenceAria', { c: Math.round(ev.confirmed * 100), e: Math.round(ev.estimated * 100), s: Math.round(ev.speculative * 100) }))}">${seg('c', ev.confirmed)}${seg('e', ev.estimated)}${seg('s', ev.speculative)}</div>
      <div class="evleg small"><span><i class="ev-c"></i>${esc(t('ev_confirmed'))} <b dir="ltr">${Math.round(ev.confirmed * 100)}%</b></span><span><i class="ev-e"></i>${esc(t('ev_estimated'))} <b dir="ltr">${Math.round(ev.estimated * 100)}%</b></span><span><i class="ev-s"></i>${esc(t('ev_speculative'))} <b dir="ltr">${Math.round(ev.speculative * 100)}%</b></span></div>
      <p class="small">${esc(t('mk_evidenceHelp'))}</p>
      ${mk.reasons.length ? `<div class="alert warn">${icon('warn')}<div><b>${esc(t('mk_holds'))}</b><ul class="issues">${mk.reasons.map(r => `<li>${esc(msgFor(r))}</li>`).join('')}</ul></div></div>` : `<div class="alert ok">${icon('ok')}<span>${esc(t('mk_ok'))}</span></div>`}</section>`;
  }

/* app/12_technical.js — Technical feasibility step.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- step: technical feasibility ---------- */
  function wTech() {
    const p = cur(); const T = p.tech; const ro = isReadOnly();
    const lvl = ['low', 'medium', 'high'].map(k => [k, t('lv_' + k)]);
    const infra = E.TECH_INFRA.map(k => `<tr><td>${esc(t('inf_' + k))}</td><td>${cin('tech.infra.' + k, { type: 'select', aria: t('inf_' + k), options: [['', '—'], ['available', t('ia_available')], ['connect', t('ia_connect')], ['none', t('ia_none')], ['notNeeded', t('ia_notNeeded')]] })}</td></tr>`).join('');
    const uOpts = Object.keys(E.UTIL_KINDS).map(k => [k, t('uk_' + k)]);
    return `<h2>${esc(t('s9Title'))}</h2><p class="sub">${esc(t('s9Help'))}</p>
      <div class="alert info">${icon('info')}<span>${esc(t('tc_prelim'))}</span></div>
      ${ro ? '' : `<div class="btns" style="margin:6px 0 10px"><button class="btn sm" data-action="techTpl">${esc(t('tc_tpl', { s: t('sec_' + p.info.sector) }))}</button></div>`}
      <div class="form">${fld('tech.technology', { type: 'textarea', label: 'tc_technology', cls: 'full' })}
        ${fld('tech.maturity', { type: 'select', label: 'tc_maturity', options: [['', '—']].concat(E.TECH_MATURITY.map(k => [k, t('tm_' + k)])) })}
        ${fld('tech.complexity', { type: 'select', label: 'tc_complexity', options: [['', '—']].concat(lvl) })}
        ${fld('tech.workforce', { type: 'select', label: 'tc_workforce', options: [['', '—'], ['available', t('wf_available')], ['limited', t('wf_limited')], ['scarce', t('wf_scarce')]] })}
        ${fld('tech.yieldPct', { label: 'tc_yield', unit: '%', min: 1, max: 100, help: 'tc_yieldHelp' })}
      </div><p class="small">${esc(t('tc_elsewhere'))}</p>
      <h3>${esc(t('tc_materials'))}</h3><p class="small" style="margin-top:-4px">${esc(t('tc_materialsHelp'))}</p>
      ${rowsTable(p, 'tech.materials', 'material', [{ k: 'name', label: t('colName'), type: 'text' }, { k: 'product', label: t('colProduct'), type: 'select', options: prodOpts(p) }, { k: 'qty', label: t('tc_qty'), min: 0 }, { k: 'unit', label: t('tc_unit'), type: 'text', ph: 'kg' }, { k: 'price', label: t('tc_price'), min: 0 }, { k: 'source', label: t('tc_source'), type: 'select', options: [['local', t('src_local')], ['imported', t('src_imported')], ['uncertain', t('src_uncertain')]] }], t('tc_materials'))}
      <h3>${esc(t('tc_utilities'))}</h3><p class="small" style="margin-top:-4px">${esc(t('tc_utilitiesHelp'))}</p>
      ${rowsTable(p, 'tech.utilities', 'utility', [{ k: 'kind', label: t('tc_kind'), type: 'select', options: uOpts, rerender: true }, { k: 'name', label: t('colName'), type: 'text' }, { k: 'product', label: t('colProduct'), type: 'select', options: prodOpts(p) }, { k: 'qty', label: t('tc_uqty'), min: 0 }, { k: 'unitShow', label: t('tc_unit'), type: 'static', val: r => E.UTIL_KINDS[r.kind] || '' }, { k: 'tariff', label: t('tc_tariff'), min: 0 }], t('tc_utilities'))}
      <div id="techOut">${techOut(p)}</div>
      <h3>${esc(t('tc_infra'))}</h3><div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('tc_infra'))}"><table class="opex"><tbody>${infra}</tbody></table></div>
      <h3>${esc(t('tc_risks'))}</h3>${rowsTable(p, 'tech.risks', 'risk', [{ k: 'risk', label: t('tc_risk'), type: 'text' }, { k: 'likelihood', label: t('tc_likelihood'), type: 'select', options: lvl }, { k: 'impact', label: t('tc_impact'), type: 'select', options: lvl }, { k: 'mitigation', label: t('tc_mitigation'), type: 'text' }], t('tc_risks'))}
      <div class="form">${fld('tech.notes', { type: 'textarea', label: 'tc_notes', cls: 'full' })}</div>`;
  }
  function techOut(p) {
    let L; try { L = E.techLinks(p); } catch (e) { return ''; }
    const a = analysis(p); const s = a.m.steadyPeriod; const ro = isReadOnly();
    const sold = id => { const q = a.res.products.find(z => z.id === id); return q ? q.production[s] : 0; };
    const pn = id => { const i = p.revenue.products.findIndex(q => q.id === id); return i >= 0 ? prodName(p.revenue.products[i], i) : ''; };
    const applied = p.opex.lines.some(l => l.src && l.src.startsWith('tech:'));
    const warn = [];
    if ((p.tech.materials || []).some(m => m.source === 'uncertain')) warn.push(t('tc_uncertainFeed'));
    if (['pilot', 'lab'].includes(p.tech.maturity)) warn.push(t('tc_immature'));
    return `<section class="card techout"><h3 class="h4" style="margin-top:0">${esc(t('tc_costs'))}</h3>
      ${L.perUnit.length || L.maint ? `<div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('tc_costs'))}"><table><thead><tr><th>${esc(t('colName'))}</th><th>${esc(t('colProduct'))}</th><th class="n">${esc(t('tc_perUnit'))}</th><th class="n">${esc(t('tc_steady'))}</th></tr></thead><tbody>
        ${L.perUnit.map(x => `<tr><td>${esc(x.name)}</td><td>${esc(pn(x.product))}</td><td class="n">${money(x.amount)}</td><td class="n">${money(x.amount * sold(x.product), true)}</td></tr>`).join('')}
        ${L.maint ? `<tr><td>${esc(t('tc_maintLine'))}</td><td>–</td><td class="n">–</td><td class="n">${money(L.maint.amount, true)}</td></tr>` : ''}</tbody></table></div>
        <p class="small">${esc(t('tc_yieldNote', { y: nf0.format(L.yield * 100) }))}</p>
        ${ro ? '' : `<button class="btn sm pri" data-action="techApply">${esc(t(applied ? 'tc_update' : 'tc_apply'))}</button>`}${applied ? ` <span class="small">${esc(t('tc_applied'))}</span>` : ''}`
      : `<p class="small" style="margin:0">${esc(t('tc_noCosts'))}</p>`}
      ${warn.length ? `<div class="alert warn" style="margin-top:10px">${icon('warn')}<div><ul class="issues">${warn.map(w => `<li>${esc(w)}</li>`).join('')}</ul></div></div>` : ''}</section>`;
  }

/* app/13_steps.js — Investment, revenue, costs, financing and impact steps.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- investment: preliminary cost estimate ---------- */
  function costEstBox(p) {
    const ce = p.costEst; const ro = isReadOnly(); const lang = ce.method === 'lang';
    const items = (ce.items || []).map((it, i) => { const b = `costEst.items.${i}`;
      return `<section class="subcard"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h4 class="h4" style="margin:0">${esc(it.name || t('ce_item') + ' ' + (i + 1))}</h4>${ro ? '' : `<button class="x" data-action="rowDel" data-list="costEst.items" data-i="${i}" aria-label="${esc(t('remove') + ': ' + (it.name || t('ce_item') + ' ' + (i + 1)))}">×</button>`}</div>
        <div class="form">${fld(b + '.name', { type: 'text', label: 'colName' })}${fld(b + '.capUnit', { type: 'text', label: 'ce_capUnit', ph: 't/yr' })}
        ${fld(b + '.refCost', { label: 'ce_refCost', min: 0 })}${fld(b + '.currency', { type: 'select', label: 'ce_cur', rerender: true, options: [['OMR', 'OMR'], ['USD', 'USD'], ['EUR', 'EUR'], ['other', t('ce_curOther')]] })}
        ${it.currency && it.currency !== 'OMR' ? fld(b + '.fx', { label: 'ce_fxFull', min: 0, ph: it.currency === 'USD' ? String(E.USD_OMR) : '', help: it.currency === 'USD' ? 'ce_fxUsd' : null }) : ''}
        ${fld(b + '.refCap', { label: 'ce_refCap', min: 0 })}${fld(b + '.cap', { label: 'ce_cap', min: 0 })}${fld(b + '.n', { label: 'ce_n', min: 0, step: 0.05 })}
        ${fld(b + '.minCap', { label: 'ce_min', min: 0 })}${fld(b + '.maxCap', { label: 'ce_max', min: 0 })}
        ${fld(b + '.refYear', { label: 'ce_refYear', min: 1900 })}${fld(b + '.refIndex', { label: 'ce_refIdx', min: 0 })}${fld(b + '.curIndex', { label: 'ce_curIdx', min: 0 })}</div></section>`; }).join('')
      + (ro ? '' : `<button class="btn sm" data-action="rowAdd" data-list="costEst.items" data-tpl="costItem">+ ${esc(t('ce_addItem'))}</button>`);
    const pctF = k => fld('costEst.factors.' + k, { label: 'cef_' + k, unit: '%', min: 0 });
    return `<details class="card staffcard ceBox" id="ceCard"${(ce.items || []).length || S._ceOpen ? ' open' : ''}><summary><h3 style="display:inline">${esc(t('ce_title'))}</h3></summary>
      <p class="small" style="margin-top:6px">${esc(t('ce_help'))}</p>
      <div class="form">${fld('costEst.method', { type: 'select', label: 'ce_method', rerender: true, options: [['factors', t('ce_mFactors')], ['lang', t('ce_mLang')]] })}
        ${fld('costEst.estClass', { type: 'select', label: 'ce_class', options: [5, 4, 3, 2, 1].map(c => [String(c), t('ce_cls' + c)]) })}
        ${fld('costEst.locFactor', { label: 'ce_loc', min: 0, help: 'ce_locHelp' })}<p class="small" style="margin:0;align-self:end">${esc(t('ce_contOnce', { c: num(p.capex.contingencyPct) }))}</p></div>
      <h4>${esc(t('ce_items'))}</h4><p class="small" style="margin-top:-4px">${esc(t('ce_itemsHelp'))}</p>${items}
      ${lang ? `<div class="form" style="margin-top:12px">${fld('costEst.lang', { label: 'ce_langF', min: 1, help: 'ce_langHelp' })}</div>${ro ? '' : `<div class="btns">${Object.entries(E.LANG).map(([k, v]) => `<button class="btn sm" data-action="ceLang" data-v="${v}">${esc(t('ce_lang_' + k))} ${v.toFixed(2)}</button>`).join('')}</div>`}`
        : `<h4 style="margin-top:14px">${esc(t('ce_direct'))}</h4><div class="form">${E.CE_DIRECT.map(pctF).join('')}</div><h4>${esc(t('ce_indirect'))}</h4><div class="form">${E.CE_INDIRECT.map(pctF).join('')}</div>`}
      <div id="ceOut">${ceOut(p)}</div></details>`;
  }
  // one contingency for the project: the estimate shows it from the Investment input instead of asking again
  const ceOf = p => Object.assign({}, p.costEst, { contingency: num(p.capex.contingencyPct) });
  function ceOut(p) {
    const r = E.costEstimate(ceOf(p)); const ro = isReadOnly(); const M0 = v => money(v, true);
    const flags = r.items.filter(x => x.flags.length).map(x => `<li><b>${esc(x.name || t('ce_item'))}</b>: ${x.flags.map(f => esc(t('cf_' + f, { r: x.ratio == null ? '' : nf2.format(x.ratio) }))).join(' ')}</li>`).join('');
    if (!r.items.some(x => x.ok)) return `<p class="small">${esc(t('ce_empty'))}</p>${flags ? `<div class="alert warn">${icon('warn')}<div><ul class="issues">${flags}</ul></div></div>` : ''}`;
    const dRows = Object.entries(r.direct).filter(([, v]) => v > 0).map(([k, v]) => `<tr><td>${esc(t(k === 'lang' ? 'ce_langRest' : 'cef_' + k))}</td><td class="n">${M0(v)}</td></tr>`).join('');
    return `<section class="card ceout"><div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('ce_result'))}"><table><tbody>
      ${r.items.filter(x => x.ok).map(x => `<tr><td>${esc(x.name || t('ce_item'))} <span class="small">(${esc(t('ce_scaledNote', { r: nf2.format(x.ratio), n: x.n }))})</span></td><td class="n">${M0(x.cost)}</td></tr>`).join('')}
      <tr class="strong"><td>${esc(t('ce_pec'))}${r.loc !== 1 ? ` <span class="small">× ${r.loc}</span>` : ''}</td><td class="n">${M0(r.pec)}</td></tr>
      ${dRows}${r.indirect > 0 ? `<tr><td>${esc(t('ce_indirect'))}</td><td class="n">${M0(r.indirect)}</td></tr>` : ''}
      <tr class="strong"><td>${esc(t('ce_fixed'))}</td><td class="n">${M0(r.fixed)}</td></tr>
      ${r.cont > 0 ? `<tr><td>${esc(t('ce_cont'))} (${r.contPct}%)</td><td class="n">${M0(r.cont)}</td></tr>` : ''}
      <tr class="strong"><td>${esc(t('ce_total'))}</td><td class="n">${M0(r.total)}</td></tr></tbody></table></div>
      <p class="small"><b>${esc(t('ce_range', { c: r.estClass }))}</b> ${esc(t('ce_rangeTxt', { a: moneyTxt(r.range.low[1], true), b: moneyTxt(r.range.low[0], true), c: moneyTxt(r.range.high[0], true), d: moneyTxt(r.range.high[1], true) }))}</p>
      <p class="small">${esc(t('ce_rangeSrc'))}</p>
      ${flags ? `<div class="alert warn">${icon('warn')}<div><ul class="issues">${flags}</ul></div></div>` : ''}
      ${ro ? '' : `<button class="btn sm pri" data-action="ceApply">${esc(t('ce_apply'))}</button>`}</section>`;
  }
  function phasingBox(p) {
    const C0 = Math.max(1, Math.round(num(p.info.constructionYears))); if (C0 < 2) return '';
    const ph = p.capex.capexPhasing; const custom = Array.isArray(ph) && ph.length === C0;
    const ro = isReadOnly();
    const inner = custom
      ? `<div class="ramp">${ph.map((v, i) => `<span class="rampi">${esc(t('yearN', { n: i + 1 }))}<input type="number" min="0" max="100" step="any" data-path="capex.capexPhasing.${i}" data-kind="number" aria-label="${esc(t('ph_title') + ' — ' + t('yearN', { n: i + 1 }))}" value="${esc(v)}"${ro ? ' disabled' : ''}>%</span>`).join('')}
         <b class="small" id="phaseSum" dir="ltr"${Math.abs(ph.reduce((x, v) => x + num(v), 0) - 100) > 0.5 ? ' style="color:var(--clay-txt, #9C3D24)"' : ''}>${esc(t('ph_sum', { s: Math.round(ph.reduce((x, v) => x + num(v), 0) * 10) / 10 }))}</b>${ro ? '' : `<button class="btn sm ghost" data-action="phaseEven">${esc(t('ph_reset'))}</button>`}</div>`
      : `<div class="btns" style="align-items:center"><span class="small">${esc(t('ph_even', { p: (100 / C0).toFixed(1).replace(/\.0$/, '') }))}</span>${ro ? '' : `<button class="btn sm" data-action="phaseSet">${esc(t('ph_set'))}</button>`}</div>`;
    return `<div class="field full" data-field="capex.capexPhasing" style="margin-top:12px"><label>${esc(t('ph_title'))}</label>${inner}<div class="help">${esc(t('ph_help'))}</div><div class="err" data-err-for="capex.capexPhasing"></div></div>`;
  }
  function prodOverrides(p) {
    const prs = p.revenue.products; const ro = isReadOnly();
    const used = prs.some(q => (q.util !== '' && q.util != null) || (q.priceEsc !== '' && q.priceEsc != null) || (Array.isArray(q.ramp) && q.ramp.length));
    const rows = prs.map((q, i) => {
      const rr = Array.isArray(q.ramp) ? q.ramp : [];
      return `<tr><td>${esc(prodName(q, i))}</td>
        <td><div class="inp">${cin(`revenue.products.${i}.util`, { min: 0, w: '72px', aria: prodName(q, i) + ' — ' + t('po_util') })}<span>%</span></div></td>
        <td><div class="inp">${cin(`revenue.products.${i}.priceEsc`, { w: '72px', aria: prodName(q, i) + ' — ' + t('po_esc') })}<span>%</span></div></td>
        <td><div class="ramp">${rr.map((v, j) => `<span class="rampi">${esc(t('yearN', { n: j + 1 }))}<input type="number" min="0" max="100" step="any" data-path="revenue.products.${i}.ramp.${j}" data-kind="number" aria-label="${esc(prodName(q, i) + ' — ' + t('po_ramp') + ' ' + t('yearN', { n: j + 1 }))}" value="${esc(v)}"${ro ? ' disabled' : ''}>%${ro ? '' : `<button class="x" data-action="prodRampDel" data-i="${i}" data-j="${j}" aria-label="${esc(t('remove'))}">×</button>`}</span>`).join('')}
          ${ro ? '' : `<button class="btn sm ghost" data-action="prodRampAdd" data-i="${i}">${esc(t('addYear'))}</button>`}</div></td></tr>`;
    }).join('');
    return `<details class="adv"${used ? ' open' : ''}><summary>${esc(t('po_title'))}</summary><p class="small" style="margin-top:0">${esc(t('po_help'))}</p>
      <div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('po_title'))}"><table class="opex"><thead><tr><th>${esc(t('colProduct'))}</th><th>${esc(t('po_util'))}</th><th>${esc(t('po_esc'))}</th><th>${esc(t('po_ramp'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
      ${prs.map((q, i) => `<div class="err" data-err-for="revenue.products.${i}.util"></div>`).join('')}</details>`;
  }
  function waccBox(p) {
    const w = E.wacc(p); const W = p.fin.wacc || {}; const ro = isReadOnly();
    const REF = E.WACC_REF; const bref = REF.betaU[p.info.sector] || REF.betaU.other;
    const ph = { debtPct: w.planDebtPct.toFixed(1), kd: w.planKd == null ? '' : w.planKd.toFixed(2), tax: String(num(p.fin.taxRate)) };
    const wf = (k, unit, step) => { const id = 'f_fin_wacc_' + k; const v = W[k];
      return `<div class="field" data-field="fin.wacc.${k}"><label for="${id}">${esc(t('w_' + k))}</label><div class="inp"><input type="number" inputmode="decimal" step="${step || 'any'}" id="${id}" data-path="fin.wacc.${k}" data-kind="number" data-wacc="1" value="${v === '' || v == null ? '' : esc(v)}" placeholder="${esc(ph[k] != null ? ph[k] : '')}"${ro ? ' disabled' : ''}>${unit ? `<span>${esc(unit)}</span>` : ''}</div>${ph[k] != null ? `<div class="help">${esc(t('w_blankPlan'))}</div>` : ''}</div>`; };
    return `<details class="card staffcard wacc" id="waccCard"${(W.rf !== '' && W.rf != null) || S._waccOpen ? ' open' : ''}><summary><h3 style="display:inline">${esc(t('w_title'))}</h3></summary>
      <p class="small" style="margin-top:6px">${esc(t('w_help'))}${gl('discount')}</p>
      ${ro ? '' : `<div class="btns" style="margin:6px 0 4px"><button class="btn sm" data-action="waccRef">${esc(t('w_fill'))}</button></div>`}
      <p class="small" style="margin:0 0 8px">${esc(t('w_fillNote', { ind: bref[0], b: String(bref[1]) }))} <a href="${REF.urls[0]}" target="_blank" rel="noopener">${esc(t('w_src1'))}</a> · <a href="${REF.urls[1]}" target="_blank" rel="noopener">${esc(t('w_src2'))}</a></p>
      <div class="form">${wf('rf', '%')}${wf('betaU', '', '0.01')}${wf('matureErp', '%')}${wf('crp', '%')}${wf('extra', '%')}${wf('debtPct', '%')}${wf('kd', '%')}${wf('tax', '%')}${wf('inflation', '%')}</div>
      <div id="waccOut">${waccOut(p, w)}</div>
      <p class="small">${esc(t('w_formula'))}</p></details>`;
  }
  function waccOut(p, w) {
    w = w || E.wacc(p); const ro = isReadOnly();
    if (!w.ok) return `<div class="alert info">${icon('info')}<span>${esc(t('w_missing', { list: w.missing.map(k => t('w_' + k)).join(' · ') }))}</span></div>`;
    const P2 = v => N(v.toFixed(2) + '%');
    const hol = p.fin.taxExempt !== 'none' && w.wD > 0 ? `<p class="small">${esc(t('w_holiday'))}</p>` : '';
    return `<div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin:10px 0">
        ${kpi(t('w_out_betaL'), N(w.betaL.toFixed(2)), esc(t('w_weights', { e: w.wE.toFixed(0), d: w.wD.toFixed(0) })))}
        ${kpi(t('w_out_ke'), P2(w.ke), w.realKe != null ? esc(t('w_realShort')) + ' ' + P2(w.realKe) : '')}
        ${kpi(t('w_out_kd'), w.wD > 0 ? P2(w.kdAfter) : '–', w.wD > 0 ? esc(t('w_pre')) + ' ' + P2(w.kd) : '')}
        ${kpi(t('w_out_wacc'), P2(w.wacc), w.realWacc != null ? esc(t('w_realShort')) + ' ' + P2(w.realWacc) : esc(t('w_nominal')), 'hl')}</div>${hol}
      ${ro ? '' : `<div class="btns"><button class="btn sm pri" data-action="waccUse">${esc(t('w_use', { r: (Math.round(w.wacc * 100) / 100) + '%' }))}</button><button class="btn sm" data-action="waccUseKe">${esc(t('w_useKe', { r: (Math.round(w.ke * 100) / 100) + '%' }))}</button></div>`}`;
  }
  function wStep3() {
    const p = cur(); const ramp = p.revenue.ramp || []; const prs = p.revenue.products;
    const rows = prs.map((q, i) => `<tr data-err-row="revenue.products.${i}">
      <td>${cin(`revenue.products.${i}.name`, { type: 'text', ph: t('productN', { n: i + 1 }), aria: t('colProduct') })}</td>
      <td>${cin(`revenue.products.${i}.unit`, { type: 'select', rerender: true, options: UNITS.map(u => [u, t('u_' + u)]), aria: t('colUnit') })}</td>
      <td>${cin(`revenue.products.${i}.capacity`, { min: 0, aria: t('colCapacity') })}</td>
      <td>${cin(`revenue.products.${i}.price`, { min: 0, aria: t('colPrice') })}</td>
      <td>${cin(`revenue.products.${i}.salesShare`, { min: 0, aria: t('colSold'), w: '74px' })}</td>
      <td>${cin(`revenue.products.${i}.exportShare`, { min: 0, aria: t('colExport'), w: '74px' })}</td>
      <td>${prs.length > 1 && !isReadOnly() ? `<button class="btn sm ghost danger" data-action="prodDel" data-i="${i}" aria-label="${esc(t('remove'))}">×</button>` : ''}</td></tr>`).join('');
    return `<h2>${esc(t('s3Title'))}</h2><p class="sub">${esc(t('s3Help'))}</p>
      <h3>${esc(t('products'))}${gl('salesshare')}</h3><p class="small" style="margin-top:-4px">${esc(t('productsHelp'))} ${esc(t('h_salesShare'))}</p>
      <div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('products'))}"><table class="opex"><thead><tr><th>${esc(t('colProduct'))}</th><th>${esc(t('colUnit'))}</th><th>${esc(t('colCapacity'))}</th><th>${esc(t('colPrice'))}</th><th>${esc(t('colSold'))}</th><th>${esc(t('colExport'))}</th><th><span class="sr">${esc(t('remove'))}</span></th></tr></thead><tbody>${rows}</tbody></table></div>
      ${prs.map((q, i) => `<div class="err" data-err-for="revenue.products.${i}.capacity"></div><div class="err" data-err-for="revenue.products.${i}.price"></div><div class="err" data-err-for="revenue.products.${i}.salesShare"></div><div class="err" data-err-for="revenue.products.${i}.exportShare"></div>`).join('')}
      ${isReadOnly() ? '' : `<div class="btns" style="margin:10px 0 16px"><button class="btn sm" data-action="prodAdd">${esc(t('addProduct'))}</button></div>`}
      <div class="form">
      ${fld('revenue.utilization', { min: 0, max: 100, unit: '%', gl: 'utilization' })}
      <div class="field full" data-field="revenue.ramp"><label>${esc(t('f_ramp'))}</label><div class="ramp">
        ${ramp.map((v, i) => `<span class="rampi">${esc(t('yearN', { n: i + 1 }))}<input type="number" min="0" max="100" step="any" data-path="revenue.ramp.${i}" data-kind="number" aria-label="${esc(t('f_ramp') + ' — ' + t('yearN', { n: i + 1 }))}" value="${esc(v)}">%<button class="x" data-action="rampDel" data-i="${i}" aria-label="${esc(t('remove'))}">×</button></span>`).join('')}
        <button class="btn sm ghost" data-action="rampAdd">${esc(t('addYear'))}</button></div><div class="help">${esc(t('h_ramp'))}</div><div class="err" data-err-for="revenue.ramp"></div></div>
      ${fld('revenue.priceEsc', { unit: '%', badge: illBadge('revenue.priceEsc'), gl: 'escalation' })}
      ${fld('revenue.otherRevenue', { min: 0, unit: OMR() })}
    </div>${prodOverrides(p)}<div class="sumbox" id="revSum"></div>${relPicker('revenue')}`;
  }
  function wStep4() {
    const p = cur(); const prs = p.revenue.products; const st = p.staff;
    const prodOpts = [['all', t('allProducts')]].concat(prs.map((q, i) => [q.id, prodName(q, i)]));
    const rows = p.opex.lines.map((l, i) => {
      const derived = st.enabled && l.key === 'salaries';
      const fromTech = !!(l.src && l.src.startsWith('tech:m') || l.src && l.src.startsWith('tech:u') || (l.src && l.src.startsWith('tech:') && l.src !== 'tech:maint'));
      const unitTxt = l.basis === 'pctRevenue' ? '%' : l.basis === 'perUnit' ? OMR() + '/' + esc(unitLabel(((prs.find(q => q.id === l.product) || prs[0]) || {}).unit)) : OMR();
      return `<tr data-err-row="opex.${l.id}">
      <td>${l.key && l.key !== 'custom' && !l.custom ? `<b>${esc(l.name || t('op_' + l.key))}</b>` : cin(`opex.lines.${i}.name`, { type: 'text', ph: t('customItem') })}</td>
      <td>${derived ? esc(t('fixed')) : fromTech ? esc(t('variable')) : cin(`opex.lines.${i}.type`, { type: 'select', rerender: true, options: [['fixed', t('fixed')], ['variable', t('variable')]] })}</td>
      <td>${derived ? esc(t('annual')) : fromTech ? esc(t('perUnit')) : cin(`opex.lines.${i}.basis`, { type: 'select', rerender: true, options: [['perUnit', t('perUnit')], ['annual', t('annual')], ['pctRevenue', t('pctRevenue')]] })}</td>
      <td>${fromTech ? esc(prodName(prs.find(q => q.id === l.product) || prs[0], Math.max(0, prs.findIndex(q => q.id === l.product)))) : l.basis === 'perUnit' && !derived ? cin(`opex.lines.${i}.product`, { type: 'select', rerender: true, options: prodOpts }) : '<span class="small">—</span>'}</td>
      <td>${derived ? `<span class="small">${esc(t('fromStaff'))}</span>` : fromTech ? `<span dir="ltr">${esc(String(Math.round(num(l.amount) * 1000) / 1000))} ${unitTxt}</span><br><a class="small" href="#" data-action="step" data-step="9">${esc(t('fromTech'))}</a>` : `<div class="inp">${cin(`opex.lines.${i}.amount`, { min: 0 })}<span>${unitTxt}</span></div>`}</td>
      <td class="n" data-live="opexY1" data-id="${l.id}">–</td>
      <td>${isReadOnly() ? '' : `<button class="btn sm ghost danger" data-action="lineDel" data-i="${i}" aria-label="${esc(t('remove'))}">×</button>`}</td></tr>`;
    }).join('');
    const srows = (st.rows || []).map((r, i) => `<tr data-err-row="staff.rows.${i}">
      <td>${cin(`staff.rows.${i}.role`, { type: 'text', ph: t('colRole') })}</td><td>${cin(`staff.rows.${i}.count`, { min: 0, w: '70px' })}</td>
      <td style="text-align:center">${cin(`staff.rows.${i}.omani`, { type: 'checkbox' })}</td><td>${cin(`staff.rows.${i}.monthlySalary`, { min: 0 })}</td>
      <td class="n" data-live="staffRow" data-i="${i}">–</td><td>${isReadOnly() ? '' : `<button class="btn sm ghost danger" data-action="staffDel" data-i="${i}">×</button>`}</td></tr>`).join('');
    return `<h2>${esc(t('s4Title'))}</h2><p class="sub">${esc(t('s4Help'))}</p>
      <div class="form" style="margin-bottom:14px">${fld('opex.costEsc', { unit: '%', badge: illBadge('opex.costEsc'), gl: 'escalation' })}${fld('opex.rawImportPct', { min: 0, max: 100, unit: '%', help: 'h_rawImportPct', badge: srcBadge('customsOm') })}${fld('opex.opexVatPct', { min: 0, max: 100, unit: '%', help: 'h_opexVatPct' })}</div>
      <div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('s4Title'))}"><table class="opex"><thead><tr><th>${esc(t('colItem'))}</th><th>${esc(t('colType'))}</th><th>${esc(t('colBasis'))}</th><th>${esc(t('colFor'))}</th><th>${esc(t('colAmount'))}</th><th class="n">${esc(t('colY1'))}</th><th><span class="sr">${esc(t('remove'))}</span></th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="help" style="margin-top:8px;font-size:12px;color:var(--muted)">${esc(t('h_annualVar'))}</div>
      ${isReadOnly() ? '' : `<div class="btns" style="margin-top:10px"><button class="btn sm" data-action="lineAdd">${esc(t('addCost'))}</button></div>`}
      <div class="err" data-err-for="opex.lines"></div>
      <div class="sumbox" id="opexSum"></div>
      <div class="card staffcard"><h3>${esc(t('staffTitle'))}${gl('omanization')}</h3><p class="small" style="margin-top:0">${esc(t('staffHelp'))}</p>
        ${fld('staff.enabled', { type: 'checkbox', rerender: true, label: 'f_staffEnabled' })}
        ${st.enabled ? `<div class="tbl-wrap" style="margin-top:10px"><table class="opex"><thead><tr><th>${esc(t('colRole'))}</th><th>${esc(t('colCount'))}</th><th>${esc(t('colOmani'))}</th><th>${esc(t('colMonthly'))}</th><th class="n">${esc(t('colAnnual'))}</th><th><span class="sr">${esc(t('remove'))}</span></th></tr></thead><tbody>${srows}</tbody></table></div>
        ${isReadOnly() ? '' : `<div class="btns" style="margin:10px 0"><button class="btn sm" data-action="staffAdd">${esc(t('addRole'))}</button></div>`}
        <div class="form">${fld('staff.omaniEmployerPct', { min: 0, max: 100, unit: '%', badge: srcBadge('pwcInd') })}${fld('staff.expatEmployerPct', { min: 0, max: 100, unit: '%', badge: srcBadge('pwcInd') })}
        ${fld('staff.otherBenefitsPct', { min: 0, max: 100, unit: '%', help: 'h_otherBenefits' })}<div class="small" style="align-self:end">${esc(t('h_spfCeiling'))}</div></div>
        <div class="sumbox" id="staffSum"></div>` : ''}</div>
      ${relPicker('opex')}`;
  }
  function wStep5() {
    const p = cur(); const F = p.fin; const amt = F.loanMode === 'amount';
    const frows = F.facilities.map((f, i) => `<tr data-err-row="fin.facilities.${i}">
      <td>${cin(`fin.facilities.${i}.name`, { type: 'text', ph: t('ft_short_' + (f.type || 'conventional')) })}</td>
      <td>${cin(`fin.facilities.${i}.type`, { type: 'select', rerender: true, options: [['conventional', t('ft_conventional')], ['murabaha', t('ft_murabaha')], ['ijara', t('ft_ijara')]] })}</td>
      <td>${cin(`fin.facilities.${i}.${amt ? 'amount' : 'share'}`, { min: 0, w: amt ? '110px' : '70px' })}</td>
      <td>${cin(`fin.facilities.${i}.rate`, { min: 0, w: '70px' })}</td><td>${cin(`fin.facilities.${i}.graceYears`, { min: 0, w: '60px' })}</td><td>${cin(`fin.facilities.${i}.repaymentYears`, { min: 1, w: '60px' })}</td>
      <td>${cin(`fin.facilities.${i}.repaymentType`, { type: 'select', options: [['equalPrincipal', t('equalPrincipal')], ['annuity', t('annuity')]] })}</td>
      <td style="text-align:center">${cin(`fin.facilities.${i}.capitalizeIDC`, { type: 'checkbox' })}</td>
      <td>${F.facilities.length > 1 && !isReadOnly() ? `<button class="btn sm ghost danger" data-action="facDel" data-i="${i}">×</button>` : ''}</td></tr>`).join('');
    const isl = F.facilities.some(f => f.type && f.type !== 'conventional');
    return `<h2>${esc(t('s5Title'))}</h2><p class="sub">${esc(t('s5Help'))}</p><div class="form">
      ${fld('fin.loanMode', { type: 'select', rerender: true, options: [['pct', t('byPct')], ['amount', t('byAmount')]] })}
      ${amt ? '<div></div>' : fld('fin.equityPct', { min: 0, max: 100, unit: '%' })}
    </div>
    <h3 style="margin-top:16px">${esc(t('facilities'))}${gl('murabaha')}</h3><p class="small" style="margin-top:-4px">${esc(t('facilitiesHelp'))} ${esc(t('h_interest'))}</p>
    <div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('facilities'))}"><table class="opex"><thead><tr><th>${esc(t('colName'))}</th><th>${esc(t('colFacType'))}</th><th>${esc(amt ? t('colAmount') + ' (' + OMR() + ')' : t('colShare'))}</th><th>${esc(t('colRate'))}</th><th>${esc(t('colGrace'))}${gl('grace')}</th><th>${esc(t('colYears'))}</th><th>${esc(t('colProfile'))}${gl('annuity')}</th><th>${esc(t('colIDC'))}${gl('idc')}</th><th><span class="sr">${esc(t('remove'))}</span></th></tr></thead><tbody>${frows}</tbody></table></div>
    ${F.facilities.map((f, i) => `<div class="err" data-err-for="fin.facilities.${i}.rate"></div><div class="err" data-err-for="fin.facilities.${i}.repaymentYears"></div>`).join('')}<div class="err" data-err-for="fin.facilities"></div>
    ${isReadOnly() ? '' : `<div class="btns" style="margin:10px 0"><button class="btn sm" data-action="facAdd">${esc(t('addFacility'))}</button></div>`}
    ${isl ? `<div class="alert info">${icon('info')}<span>${esc(t('h_islamic'))}</span></div>` : ''}
    <p class="small">${esc(t('h_idc'))}</p>
    <div class="form" style="margin-top:12px">
      ${fld('fin.grant', { min: 0, unit: OMR(), help: 'h_grant', cls: 'full' })}
      ${fld('fin.taxRate', { min: 0, max: 100, unit: '%', badge: srcBadge('pwcCit') })}
      ${fld('fin.lossCarryYears', { min: 0, step: 1, unit: YRS(), badge: srcBadge('pwcCit'), gl: 'losscf' })}
      ${fld('fin.taxExempt', { type: 'select', rerender: true, cls: 'full', badge: srcBadge('zonesLaw'), help: 'h_taxExempt', options: ['none', 'zone10', 'zone30', 'custom'].map(k => [k, t('te_' + k)]) })}
      ${F.taxExempt === 'custom' ? fld('fin.taxHolidayYears', { min: 0, step: 1, help: 'h_taxHoliday', unit: YRS() }) : ''}
      ${zoneHint(cur())}
      <h3 class="h4 full" style="margin:10px 0 0">${esc(t('it_title'))}</h3>
      <p class="small full" style="margin:0">${esc(t('it_help'))}</p>
      ${fld('fin.vatRate', { min: 0, max: 100, unit: '%', badge: srcBadge('vatLaw') })}
      ${fld('fin.vatRecovery', { type: 'select', rerender: true, help: 'h_vatRecovery', options: ['full', 'partial', 'none'].map(k => [k, t('vr_' + k)]) })}
      ${F.vatRecovery === 'partial' ? fld('fin.vatRecoverPct', { min: 0, max: 100, unit: '%' }) : ''}
      ${fld('fin.customsRate', { min: 0, max: 100, unit: '%', badge: srcBadge('customsOm') })}
      ${fld('fin.vatInZone', { type: 'checkbox', cls: 'full', badge: srcBadge('opazZones') })}
      ${fld('fin.customsExempt', { type: 'checkbox', cls: 'full', badge: srcBadge('customsOm') })}
      ${itHint(cur())}
      ${fld('fin.deprMethod', { type: 'select', gl: 'depreciation', options: [['SL', t('sl')], ['DDB', t('ddb')]] })}
      ${fld('fin.discountRate', { unit: '%', help: 'h_discount', badge: illBadge('fin.discountRate'), gl: 'discount' })}
      ${fld('fin.equityReturn', { unit: '%', help: 'h_equityReturn', badge: illBadge('fin.equityReturn'), gl: 'eirr' })}
      ${fld('fin.minDSCR', { min: 0, step: 0.05, help: 'h_dscr', badge: illBadge('fin.minDSCR'), gl: 'dscr' })}
    </div>${waccBox(p)}
    <div class="card staffcard"><h3>${esc(t('taxDepTitle'))}${gl('taxdep')}${srcBadge('pwcDed')}</h3><p class="small" style="margin-top:0">${esc(t('h_taxDep'))}</p><div class="form">
      ${fld('fin.taxDeprMode', { type: 'select', rerender: true, options: [['oman', t('tdOman')], ['book', t('tdBook')]] })}<div></div>
      ${F.taxDeprMode !== 'book' ? fld('capex.taxBuildingClass', { type: 'select', options: ['permanent', 'industrial', 'semi', 'full'].map(k => [k, t('tb_' + k)]) }) + fld('capex.taxInfraClass', { type: 'select', options: [['infra', t('ti_infra')], ['building', t('ti_building')]] }) + fld('capex.taxEquipPool', { type: 'select', cls: 'full', options: [['pool3', t('tp_pool3')], ['pool1', t('tp_pool1')]] }) : ''}
    </div></div>
    <div class="sumbox" id="finSum"></div>${relPicker('fin')}`;
  }
  function wStep6() {
    const p = cur(); const st = E.staffSummary(p);
    return `<h2>${esc(t('s6Title'))}</h2><p class="sub">${esc(t('s6Help'))}</p>
      ${st.enabled ? `<div class="alert info">${icon('info')}<span>${esc(t('fromStaff'))}: ${esc(t('staffTotals', { base: moneyTxt(st.base, true), c: moneyTxt(st.contributions, true), o: moneyTxt(st.other, true), total: moneyTxt(st.total, true), jobs: st.jobs, om: st.omaniPct.toFixed(0) }))}</span></div>` : ''}
      <div class="form">
      ${fld('impact.jobs', { min: 0, step: 1, disabled: st.enabled })}
      ${fld('impact.omaniPct', { min: 0, max: 100, unit: '%', help: 'h_omani', disabled: st.enabled, gl: 'omanization' })}
      ${fld('impact.localProcPct', { min: 0, max: 100, unit: '%' })}
      <div class="field"><label for="f_exportFromRevenue">${esc(t('exportFromRevenue'))}</label><div class="inp"><input id="f_exportFromRevenue" type="text" disabled value="${esc(p.revenue.products.map(q => num(q.exportShare)).join(' / '))}"><span>%</span></div></div>
      <h3 class="full" style="margin-top:8px">${esc(t('envTitle'))}</h3>
      ${fld('impact.envEnergy', { type: 'text' })}${fld('impact.envWater', { type: 'text' })}
      ${fld('impact.envEmissions', { type: 'text' })}${fld('impact.envNotes', { type: 'text' })}
      <h3 class="full" style="margin-top:8px">${esc(t('ni_inputsTitle'))}</h3>
      ${fld('impact.omaniOwnPct', { label: 'ni_own', unit: '%', min: 0, max: 100, help: 'ni_ownHelp' })}${fld('impact.capexLocalPct', { label: 'ni_capexLocalIn', unit: '%', min: 0, max: 100, help: 'ni_capexLocalHelp' })}
      ${fld('impact.co2PerMwh', { label: 'ni_co2Factor', unit: 't CO₂ / MWh', min: 0, help: 'ni_co2FactorHelp' })}${fld('impact.directCo2', { label: 'ni_directCo2', unit: 't CO₂ / ' + t('perYr'), min: 0 })}
      ${fld('impact.extValue', { label: 'ni_ext', unit: OMR() + ' / ' + t('perYr'), help: 'ni_extHelp' })}${fld('impact.extNote', { type: 'text', label: 'ni_extNote' })}
      <h3 class="full" style="margin-top:8px">${esc(t('ni_econTitle'))}</h3>
      <p class="small full" style="margin-top:-6px">${esc(t('ni_econHelp'))}</p>
      ${fld('impact.sdr', { label: 'ni_sdr', unit: '%', min: 0 })}${fld('impact.swf', { label: 'ni_swf', min: 0, step: 0.05, help: 'ni_swfHelp' })}
      <h3 class="full" style="margin-top:8px">${esc(t('ni_vision'))}</h3>
      <div class="checks full">${E.VISION.map(k => `<label class="check"><input type="checkbox" data-path="impact.vision.${k}" data-kind="checkbox"${(p.impact.vision || {})[k] ? ' checked' : ''}${isReadOnly() ? ' disabled' : ''}> ${esc(t('vs_' + k))}</label>`).join('')}</div>
      <p class="small full">${esc(t('ni_visionHelp'))}</p>
    </div>`;
  }
  function msgFor(e) { const x = Object.assign({}, e.x || {}); if (x.v && T['v_' + x.v]) x.v = t('v_' + x.v); if (x.amt != null) x.amt = moneyTxt(x.amt, true); if (x.re != null) x.re = pctTxt(x.re); if (typeof x.pct === 'number') x.pct = Math.round(x.pct * 100) + '%'; return t(e.k, x); }
  function updPhaseSum(p) { const ps = document.getElementById('phaseSum'); const ph = p.capex.capexPhasing; if (ps && Array.isArray(ph)) { const tot = ph.reduce((x, v) => x + num(v), 0); ps.textContent = t('ph_sum', { s: (Math.round(tot * 10) / 10) }); ps.style.color = Math.abs(tot - 100) > 0.5 ? 'var(--clay-txt, #9C3D24)' : ''; } }
  function updateLive() {
    const p = cur(); if (!p) return;
    const a = analysis(p); const m = a.m;
    document.querySelectorAll('[data-field]').forEach(el => el.classList.remove('invalid', 'warn'));
    document.querySelectorAll('[data-err-for]').forEach(el => { el.textContent = ''; el.style.display = ''; });
    document.querySelectorAll('[data-err-row]').forEach(el => el.style.background = '');
    for (const e of a.val.errors) {
      const f = document.querySelector(`[data-field="${e.path}"]`); if (f) f.classList.add('invalid');
      const er = document.querySelector(`[data-err-for="${e.path}"]`); if (er) { er.textContent = msgFor(e); er.style.display = 'block'; }
      const rowKey = e.path.replace(/\.(capacity|price|salesShare|exportShare|rate|repaymentYears|graceYears|amount|share)$/, '');
      const row = document.querySelector(`[data-err-row="${e.path}"]`) || document.querySelector(`[data-err-row="${rowKey}"]`); if (row) row.style.background = 'var(--bad-bg)';
    }
    for (const w of a.val.warnings) { const f = document.querySelector(`[data-field="${w.path}"]`); if (f && !f.classList.contains('invalid')) f.classList.add('warn'); }
    updPhaseSum(p);
    const st = a.val.ok ? a.dec.status : 'invalid';
    const lp = document.getElementById('livePrev');
    if (lp) lp.innerHTML = `<h3>${esc(t('livePreview'))} ${st === 'invalid' ? '' : chip(st)}</h3>
      <div class="kv"><span>${esc(t('k_initial'))}</span><b>${money(m.initialInvestment, true)}</b></div>
      <div class="kv"><span>${esc(t('k_revenue'))}</span><b>${money(m.revenue, true)}</b></div>
      <div class="kv"><span>${esc(t('k_ebitda'))}</span><b>${money(m.ebitda, true)}</b></div>
      <div class="kv"><span>${esc(t('k_npv'))}</span><b>${money(m.npv, true)}</b></div>
      <div class="kv"><span>${esc(t('k_irr'))}</span><b>${irrH(m.irr)}</b></div>
      ${m.hasLoan ? `<div class="kv"><span>${esc(t('k_eirr'))}</span><b>${irrH(m.equityIrr)}</b></div><div class="kv"><span>DSCR min</span><b>${numH(m.minDSCR, 2)}</b></div>` : ''}
      <div class="kv"><span>${esc(t('k_pb'))}</span><b>${yrsH(m.paybackSimple)}</b></div>`;
    const li = document.getElementById('liveIssues');
    if (li) {
      const errs = a.val.errors, warns = a.val.warnings;
      const item = e => `<li><a data-action="step" data-step="${stepOfPath(e.path)}">${esc(t('step' + stepOfPath(e.path)))}</a>: ${esc(msgFor(e))}</li>`;
      li.innerHTML = errs.length || warns.length ? `
        ${errs.length ? `<h3>${esc(t('issues'))}</h3><ul class="issues e">${errs.map(item).join('')}</ul>` : ''}
        ${warns.length ? `<h3 style="margin-top:${errs.length ? 12 : 0}px">${esc(t('warnings'))}</h3><ul class="issues w">${warns.map(item).join('')}</ul>` : ''}`
        : `<div class="small" style="display:flex;gap:6px;color:var(--good)">${icon('ok')}${esc(t('noIssues'))}</div>`;
    }
    const r = a.res, d = r.capexDetail, o = r.opStart;
    const cs = document.getElementById('capexSum');
    if (cs) cs.innerHTML = `<div class="sumrow"><span>${esc(t('contingency'))}</span><b>${money(d.contingency)}</b></div>
      <div class="sumrow"><span>${esc(t('depreciable'))}</span><b>${money(d.depreciable)}</b></div><div class="sumrow"><span>${esc(t('nonDepreciable'))}</span><b>${money(d.nonDepreciable)}</b></div>
      <div class="sumrow"><span>${esc(t('intangibles'))}</span><b>${money(d.intangibles)}</b></div>
      <div class="sumrow tot"><span>${esc(t('totCapex'))}</span><b>${money(m.fixedInvestment)}</b></div><div class="sumrow"><span>${esc(t('initialWC'))}</span><b>${money(m.initialWC)}</b></div>
      <div class="sumrow tot"><span>${esc(t('totInitial'))}</span><b>${money(m.initialInvestment)}</b></div>`;
    const rs = document.getElementById('revSum');
    if (rs) rs.innerHTML = r.products.map((q, i) => `<div class="sumrow"><span>${esc(prodName(p.revenue.products[i], i))} — ${esc(t('unitsSoldY1'))}</span><b>${numH(q.unitsSold[o])} ${esc(unitLabel(q.unit))} · ${money(q.salesRevenue[o])}</b></div>`).join('') + `
      <div class="sumrow tot"><span>${esc(t('revPreview'))}</span><b>${money(r.rows.revenue[o])}</b></div>
      <div class="sumrow"><span>${esc(t('k_revenue'))} — ${esc(t('yearN', { n: m.steadyYear }))}</span><b>${money(m.revenue)}</b></div>`;
    document.querySelectorAll('[data-live="opexY1"]').forEach(el => { const l = r.opexLines.find(x => x.id === el.dataset.id); el.innerHTML = l ? money(l.values[o]) : '–'; });
    document.querySelectorAll('[data-live="staffRow"]').forEach(el => { const s = p.staff.rows[+el.dataset.i]; el.innerHTML = s ? money(num(s.count) * num(s.monthlySalary) * 12) : '–'; });
    const os = document.getElementById('opexSum');
    if (os) os.innerHTML = `<div class="sumrow"><span>${esc(t('row_var'))}</span><b>${money(r.rows.variableCost[o])}</b></div><div class="sumrow"><span>${esc(t('row_fix'))}</span><b>${money(r.rows.fixedCost[o])}</b></div><div class="sumrow tot"><span>${esc(t('totOpexY1'))}</span><b>${money(r.rows.opexTotal[o])}</b></div>`;
    const ss = document.getElementById('staffSum');
    if (ss) { const s2 = m.staff; ss.innerHTML = `<div class="sumrow"><span>${esc(t('staffTitle'))}</span><b>${esc(t('staffTotals', { base: moneyTxt(s2.base, true), c: moneyTxt(s2.contributions, true), o: moneyTxt(s2.other, true), total: moneyTxt(s2.total, true), jobs: s2.jobs, om: s2.omaniPct.toFixed(0) }))}</b></div>`; }
    const fs = document.getElementById('finSum');
    if (fs) fs.innerHTML = `<h3 style="margin:0 0 6px">${esc(t('fundingSplit'))}</h3><div class="sumrow"><span>${esc(t('equityAmt'))}</span><b>${money(m.equityInvested)} (${pctH(m.initialInvestment ? m.equityInvested / m.initialInvestment : 0)})</b></div>
      ${r.facilities.map((f, i) => `<div class="sumrow"><span>${esc(f.name || t('ft_short_' + f.type))} (${esc(t('ft_short_' + f.type))})</span><b>${money(f.amount)} · ${pctH(f.rate)}</b></div>`).join('')}
      <div class="sumrow"><span>${esc(t('totalDebt'))}</span><b>${money(m.loanAmount)} (${pctH(m.initialInvestment ? m.loanAmount / m.initialInvestment : 0)})</b></div><div class="sumrow"><span>${esc(t('grantAmt'))}</span><b>${money(m.grant)}</b></div>
      <div class="sumrow tot"><span>${esc(t('totInitial'))}</span><b>${money(m.initialInvestment)}</b></div>`;
    document.querySelectorAll('.stepper button').forEach(b => { const s = +b.dataset.step; b.classList.toggle('haserr', a.val.errors.some(e => stepOfPath(e.path) === s)); });
  }

/* app/14_results.js — Results page: traceability, data-origin meter, overview.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- RESULTS ---------- */
  function kpi(label, val, sub, cls, g, tr) { tr = tr === undefined ? g : tr; const tv = tr && TRACE_KEYS.includes(tr) && S.view === 'results' ? `<button type="button" class="kv-btn" data-trace="${tr}">${val}<span class="sr"> — ${esc(t('tr_title'))}</span></button>` : val; return `<div class="kpi ${cls || ''}"><div class="l">${esc(label)}${g ? gl(g) : ''}</div><div class="v">${tv}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>`; }
  /* ---------- traceability: how each number is made ---------- */
  const TRACE_KEYS = ['capex', 'revenue', 'opex', 'ebitda', 'ebit', 'netprofit', 'fcf', 'npv', 'irr', 'eirr', 'payback', 'dpb', 'roi', 'breakeven', 'utilization', 'dscr'];
  const ILLUS = { 'fin.discountRate': 10, 'fin.equityReturn': 12, 'fin.minDSCR': 1.25, 'revenue.priceEsc': 2, 'opex.costEsc': 2.5, 'capex.contingencyPct': 5, 'capex.wcPct': 10, 'capex.buildingLife': 25, 'capex.infraLife': 20, 'capex.equipmentLife': 10, 'capex.recvDays': 45, 'capex.invDays': 30, 'capex.payDays': 30 };
  const OMAN = { 'fin.taxRate': [15, 3], 'fin.lossCarryYears': [5], 'staff.omaniEmployerPct': [14.5], 'staff.expatEmployerPct': [3] };
  function originOf(p, path) {
    const v = num(getPath(p, path));
    if (OMAN[path] && OMAN[path].includes(v)) return 'oman';
    if (/^fin\.facilities\.\d+\.rate$/.test(path)) return v === 7 ? 'illus' : 'yours';
    if (ILLUS[path] !== undefined && ILLUS[path] === v) return 'illus';
    return 'yours';
  }
  const oTag = o => `<span class="o o-${o}">${esc(t('o_' + o))}</span>`;
  function traceFor(k, p, a) {
    const m = a.m, r = a.res, R = r.rows, s = m.steadyPeriod;
    const fld = (path, label, val) => [label, val, originOf(p, path)];
    const calc = (label, val) => [label, val, 'calc'];
    const sy = t('yearN', { n: m.steadyYear });
    const rate = fld('fin.discountRate', t('f_discountRate'), pctTxt(m.discountRate));
    const taxR = fld('fin.taxRate', t('f_taxRate'), num(p.fin.taxRate) + '%');
    const taxDep = [t('taxDepTitle'), m.taxMode === 'oman' ? (S.lang === 'ar' ? 'معدلات عُمان' : 'Oman rates') : t('tdBook'), m.taxMode === 'oman' ? 'oman' : 'yours'];
    const sum = arr => arr.reduce((x, y) => x + y, 0);
    const T2 = {
      npv: ['NPV = Σ FCFₜ ÷ (1 + r)ᵗ ,  t = 0…' + (r.N - 1), [rate, calc(t('row_pcf') + ' Y0', moneyTxt(R.projectCF[0], true)), calc(S.lang === 'ar' ? 'القيمة الحالية للسنوات 1…' + (r.N - 1) : 'Present value of years 1…' + (r.N - 1), moneyTxt(m.npv - R.projectCF[0], true)), taxR, taxDep]],
      irr: ['IRR: NPV(r) = 0', [calc(S.lang === 'ar' ? 'عدد التدفقات السنوية' : 'Yearly cash flows', String(r.N)), calc(t('k_initial'), moneyTxt(m.initialInvestment, true)), rate]],
      eirr: ['Equity IRR: Σ ECFₜ ÷ (1 + r)ᵗ = 0', [calc(t('equityAmt'), moneyTxt(m.equityInvested, true)), calc(t('totalDebt'), moneyTxt(m.loanAmount, true)), ...p.fin.facilities.map((f, i) => fld('fin.facilities.' + i + '.rate', (f.name || t('ft_short_' + (f.type || 'conventional'))) + ' — ' + t('colRate'), num(f.rate) + '%')), fld('fin.equityReturn', t('f_equityReturn'), num(p.fin.equityReturn) + '%')]],
      payback: ['min t : Σ FCF₀…ₜ ≥ 0  (interpolated)', [calc(t('k_initial'), moneyTxt(m.initialInvestment, true)), calc(t('k_fcf') + ' — ' + sy, moneyTxt(m.fcf, true))]],
      dpb: ['min t : Σ FCFₜ ÷ (1 + r)ᵗ ≥ 0', [rate, calc(t('k_initial'), moneyTxt(m.initialInvestment, true))]],
      roi: ['ROI = avg(net profit) ÷ initial investment', [calc(S.lang === 'ar' ? 'متوسط صافي الربح' : 'Average net profit', moneyTxt(m.avgNetProfit, true)), calc(t('k_initial'), moneyTxt(m.initialInvestment, true))]],
      capex: ['CAPEX = Σ items + contingency', [...['land', 'building', 'equipment', 'installation', 'infrastructure', 'engineering', 'licenses', 'preOperating'].filter(x => num(p.capex[x]) > 0).map(x => fld('capex.' + x, t('f_' + x), moneyTxt(num(p.capex[x]), true))), fld('capex.contingencyPct', t('contingency'), num(p.capex.contingencyPct) + '%')]],
      revenue: ['Σ capacity × utilization × share sold × price + other', [...p.revenue.products.map((q, i) => fld('revenue.products.' + i + '.price', prodName(q, i), nf0.format(num(q.capacity)) + ' × ' + R.utilization[s].toFixed(0) + '% × ' + num(q.salesShare) + '% × ' + nf2.format(r.products[i].price[s]))), fld('revenue.priceEsc', t('f_priceEsc'), num(p.revenue.priceEsc) + '%')]],
      opex: ['Σ fixed + variable cost lines (' + sy + ')', [calc(t('row_var'), moneyTxt(R.variableCost[s], true)), calc(t('row_fix'), moneyTxt(R.fixedCost[s], true)), fld('opex.costEsc', t('f_costEsc'), num(p.opex.costEsc) + '%'), ...(m.staff.enabled ? [fld('staff.omaniEmployerPct', t('f_omaniEmployerPct'), num(p.staff.omaniEmployerPct) + '%')] : [])]],
      ebitda: ['EBITDA = revenue − operating cost', [calc(t('revenue'), moneyTxt(m.revenue, true)), calc(t('opex'), moneyTxt(m.opex, true))]],
      ebit: ['EBIT = EBITDA − depreciation & amortisation', [calc('EBITDA', moneyTxt(m.ebitda, true)), calc(t('row_da'), moneyTxt(R.da[s], true)), fld('capex.equipmentLife', t('f_equipmentLife'), String(p.capex.equipmentLife))]],
      netprofit: ['EBIT − interest − tax', [calc('EBIT', moneyTxt(m.ebit, true)), calc(t('row_int'), moneyTxt(R.interest[s], true)), calc(t('row_tax'), moneyTxt(R.tax[s], true)), taxR, taxDep]],
      fcf: ['EBITDA − tax on EBIT − capex − ΔWC', [calc('EBITDA', moneyTxt(m.ebitda, true)), calc(t('row_utax'), moneyTxt(R.taxUnlev[s], true)), calc(t('row_capex'), moneyTxt(R.capex[s], true)), calc(t('row_dwc'), moneyTxt(R.dWC[s], true))]],
      breakeven: ['(fixed + D&A − other revenue) ÷ contribution', [calc(t('row_fix'), moneyTxt(R.fixedCost[s], true)), calc(t('row_da'), moneyTxt(R.da[s], true)), calc(S.lang === 'ar' ? 'المساهمة عند التشغيل الحالي' : 'Contribution at planned volume', moneyTxt(m.breakEven.contribution, true))]],
      utilization: ['planned utilization × break-even ratio', [fld('revenue.utilization', t('f_utilization'), R.utilization[s].toFixed(1) + '%'), calc(S.lang === 'ar' ? 'نسبة التعادل' : 'Break-even ratio', m.breakEven.accounting ? m.breakEven.accounting.ratio.toFixed(3) : '—')]],
      dscr: ['(EBITDA − tax − ΔWC − replacements) ÷ (interest + principal)', (() => { let w = null; R.dscr.forEach((v, i) => { if (v != null && (w == null || v < R.dscr[w])) w = i; }); return w == null ? [calc(t('noLoan'), '—')] : [calc(t('row_cfads') + ' Y' + w, moneyTxt(R.cfads[w], true)), calc(t('row_ds') + ' Y' + w, moneyTxt(R.debtService[w], true)), fld('fin.minDSCR', t('f_minDSCR'), String(p.fin.minDSCR))]; })()]
    };
    return T2[k] || null;
  }
  function openTrace(btn) {
    closeGloss();
    const p = cur(); if (!p) return; const a = analysis(p, true); const tr = traceFor(btn.dataset.trace, p, a); if (!tr) return;
    const d = document.createElement('div'); d.className = 'trpop'; d.setAttribute('role', 'dialog');
    d.innerHTML = `<div class="h">${esc(t('tr_title'))}</div><div class="fx">${esc(tr[0])}</div><table>${tr[1].map(([l, v, o]) => `<tr><td>${esc(l)} ${oTag(o)}</td><td class="n" dir="ltr">${esc(v)}</td></tr>`).join('')}</table><div class="small" style="color:#D9C9AA;margin-top:8px">${esc(t('tr_note'))}</div>`;
    document.body.appendChild(d);
    const r = btn.getBoundingClientRect(); const w = Math.min(380, window.innerWidth - 20); d.style.width = w + 'px';
    let left = S.lang === 'ar' ? r.right - w : r.left - 10; left = Math.max(10, Math.min(left, window.innerWidth - w - 10));
    d.style.left = left + window.scrollX + 'px'; d.style.top = r.bottom + window.scrollY + 8 + 'px';
  }
  /* ---------- data-origin meter ---------- */
  function originCounts(p) {
    const paths = [];
    ['land', 'building', 'equipment', 'installation', 'infrastructure', 'engineering', 'licenses', 'preOperating'].forEach(k => { if (num(p.capex[k]) > 0) paths.push('capex.' + k); });
    paths.push('capex.contingencyPct', 'capex.buildingLife', 'capex.infraLife', 'capex.equipmentLife');
    if (p.capex.wcMode === 'days') paths.push('capex.recvDays', 'capex.invDays', 'capex.payDays'); else if (p.capex.wcMode === 'pctRevenue') paths.push('capex.wcPct'); else paths.push('capex.wcAmount');
    p.revenue.products.forEach((q, i) => ['capacity', 'price', 'salesShare'].forEach(f => paths.push('revenue.products.' + i + '.' + f)));
    paths.push('revenue.utilization', 'revenue.priceEsc', 'opex.costEsc');
    p.opex.lines.forEach((l, i) => { if (num(l.amount) > 0) paths.push('opex.lines.' + i + '.amount'); });
    if (p.staff.enabled) { p.staff.rows.forEach((x, i) => paths.push('staff.rows.' + i + '.monthlySalary')); paths.push('staff.omaniEmployerPct', 'staff.expatEmployerPct'); }
    p.fin.facilities.forEach((f, i) => { if (a0(p)) paths.push('fin.facilities.' + i + '.rate'); });
    paths.push('fin.taxRate', 'fin.lossCarryYears', 'fin.discountRate', 'fin.equityReturn', 'fin.minDSCR');
    const c = { yours: 0, illus: 0, oman: 0 }, illus = [];
    for (const pa of paths) { const o = originOf(p, pa); c[o]++; if (o === 'illus') illus.push(pa); }
    if (p.fin.taxDeprMode !== 'book') c.oman++;
    return { c, illus };
  }
  const a0 = p => num(p.fin.equityPct, 100) < 100 || p.fin.loanMode === 'amount';
  function pathLabel(pa) { const k = pa.split('.'); if (k[1] === 'facilities') return t('colRate') + ' — ' + (cur().fin.facilities[+k[2]].name || t('ft_short_' + (cur().fin.facilities[+k[2]].type || 'conventional'))); return t('f_' + k[k.length - 1]); }
  function vOrigin(p) {
    const { c, illus } = originCounts(p); const tot = c.yours + c.illus + c.oman || 1;
    return `<section class="card origin" id="originCard"><h3>${esc(t('orTitle'))}</h3><p class="small" style="margin-top:0">${esc(t('orHelp'))}</p>
      <div class="bar" role="img" aria-label="${esc(t('orTitle'))}"><i class="seg-y" style="width:${c.yours / tot * 100}%"></i><i class="seg-i" style="width:${c.illus / tot * 100}%"></i><i class="seg-o" style="width:${c.oman / tot * 100}%"></i></div>
      <div class="cnt"><div><b>${c.yours}</b>${esc(t('orYours'))}</div><div class="ci"><b>${c.illus}</b>${esc(t('orIllus'))}</div><div class="co"><b>${c.oman}</b>${esc(t('orOman'))}</div></div>
      ${illus.length && !isReadOnly() ? `<div class="small" style="margin-top:12px"><b>${esc(t('orReplace'))}</b></div><ul>${illus.map(pa => `<li><button type="button" class="linkbtn" data-action="drawer" data-step="${stepOfPath(pa)}">${esc(pathLabel(pa))}</button> — ${N(esc(String(getPath(p, pa))))}</li>`).join('')}</ul>` : ''}</section>`;
  }
  const vName = (v, p) => (p && p.simple && p.simple.kind === 'saving' && v === 'price') ? t('si_saving') : t('v_' + v);
  function fmtX(k, x, p) {
    const o = {};
    for (const key in (x || {})) {
      const v = x[key];
      if (['npv', 'lo', 'hi'].includes(key)) o[key] = moneyTxt(v, true);
      else if (['irr', 'r', 'pct', 'mos', 'p'].includes(key)) o[key] = v == null ? t('undefinedIrr') : (v * 100).toFixed(key === 'pct' || key === 'p' || key === 'mos' ? 0 : 1) + '%';
      else if (['be', 'u'].includes(key)) o[key] = Number(v).toFixed(1) + '%';
      else if (key === 'd' || key === 't') o[key] = Number(v).toFixed(2);
      else if (key === 'y') o[key] = k === 'x_payback' ? Number(v).toFixed(1) : v;
      else if (key === 'v') o[key] = vName(v, p);
      else o[key] = v;
    }
    return t(k, o);
  }
  function explainText(p, a) {
    let items = E.explain(p, Object.assign({}, a, { mc: mcFresh(p) }));
    if (p.simple && p.simple.kind === 'saving') {   // a cost reduction has a saving, not a price or a sales volume
      const SW = { x_needPrice: 'x_needSaving', x_cushionPrice: 'x_cushionSaving' };
      items = items.filter(it => !/^x_(needVolume|cushionVolume|breakeven|breakevenOver|noBreakeven)$/.test(it.k)).map(it => SW[it.k] ? Object.assign({}, it, { k: SW[it.k] }) : it);
    }
    return items.map(it => fmtX(it.k, it.x, p));
  }
  const RTABS = [['overview', 'rt_overview'], ['cash', 'rt_cash'], ['risk', 'rt_risk'], ['fin', 'rt_fin'], ['econ', 'rt_econ'], ['tables', 'rt_tables'], ['report', 'rt_report']];
  const chartCard = (id, title, note, extra = '') => `<div class="card"><div class="ch-head"><h2 class="h3">${esc(title)}${extra}</h2><button type="button" class="ch-dl" data-action="chartPng" data-chart="${id}" data-name="${esc(title)}" aria-label="${esc(t('dlChart'))}: ${esc(title)}" title="${esc(t('dlChart'))}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg></button></div><div class="chart-box"><canvas id="${id}" role="img" aria-label="${esc(title)}"></canvas></div>${noteHtml(note)}</div>`;
  function exportMenu(p, errs) {
    if (errs.length) return '';
    return `<details class="menu"><summary class="btn pri">${esc(t('exportMenu'))}</summary><div class="menu-list" role="menu">
      <button role="menuitem" data-action="pdf">${esc(t('exportPdf'))} (${S.lang === 'ar' ? 'عربي' : 'EN'})</button>
      <button role="menuitem" data-action="summaryPdf">${esc(t('exportSummary'))}</button>
      <button role="menuitem" data-action="xlsx">${esc(t('exportXlsx'))}</button>
      <button role="menuitem" data-action="pack">${esc(t('packBtn'))}</button>
      <button role="menuitem" data-action="rtab" data-tab="report">${esc(t('reportOptions'))}</button></div></details>`;
  }
  function kpiAll(p, a) {
    const m = a.m, be = m.breakEven;
    const beVal = !be.accounting ? esc(t('never')) : m.multiProduct ? money(be.accounting.revenue, true) : numH(be.accounting.units) + ' <span class="small">' + esc(unitLabel(p.revenue.products[0].unit)) + '</span>';
    const mo = a.monthly;
    return `<div class="kpis">
      ${kpi(t('k_peak'), money(mo ? mo.peakFunding : m.initialInvestment, true), mo && mo.fundingGap > 1 ? esc(t('c_gap')) + ': ' + money(mo.fundingGap, true) : esc(t('c_noGap')), mo && mo.fundingGap > 1 ? 'warnk' : '', null)}
      ${kpi(t('k_investment'), money(m.fixedInvestment, true), esc(t('k_initial')) + ': ' + money(m.initialInvestment, true), '', 'capex')}
      ${kpi(t('k_revenue'), money(m.revenue, true), '', '', null, 'revenue')}
      ${kpi(t('k_opex'), money(m.opex, true), esc(t('k_opexSplit', { f: moneyTxt(m.fixedCost, true), v: moneyTxt(m.variableCost, true) })), '', 'opex')}
      ${kpi(t('k_unitCost'), m.unitCost ? money(m.unitCost.full) + ' <span class="small">/ ' + esc(unitOne(m.unitCost.unit)) + '</span>' : esc(t('k_unitCostMixed')), m.unitCost ? esc(t('k_unitCostSub', { c: moneyTxt(m.unitCost.cash) })) : '', '', null)}
      ${kpi(t('k_msp'), mspHtml(p), esc(t('k_mspSub')), '', null)}
      ${kpi(t('k_ebitda'), money(m.ebitda, true), esc(t('k_ebitdaMargin')) + ': ' + pctH(m.ebitdaMargin), '', 'ebitda')}
      ${kpi(t('k_ebit'), money(m.ebit, true), '', '', 'ebit')}
      ${kpi(t('k_np'), money(m.netProfit, true), esc(t('k_margin')) + ': ' + pctH(m.profitMargin), '', 'netprofit')}
      ${kpi(t('k_fcf'), money(m.fcf, true), '', '', 'fcf')}
      ${kpi(t('k_eirr'), m.hasLoan ? irrH(m.equityIrr) : esc(t('noLoan')), m.hasLoan ? esc(t('k_enpv')) + ': ' + money(m.equityNpv, true) : '', '', 'eirr')}
      ${kpi(t('k_dpb'), yrsH(m.paybackDiscounted), '', '', 'payback', 'dpb')}
      ${kpi(t('k_roi'), pctH(m.roi), esc(t('roiNote')), '', 'roi')}
      ${kpi(t('k_mirr'), m.mirr == null ? esc(t('undefinedIrr')) : N(pctTxt(m.mirr)), esc(t('mirrNote')), '', null)}
      ${kpi(t('k_pi'), m.pi == null ? '–' : N(nf2.format(m.pi)), esc(t('piNote')), '', null)}
      ${kpi(t('k_llcr'), m.hasLoan && m.llcr != null ? N(nf2.format(m.llcr)) : esc(t('noLoan')), m.hasLoan ? esc(t('llcrNote')) : '', '', null)}
      ${kpi(t('k_roe'), m.roe == null ? '–' : pctH(m.roe), esc(t('roeNote')), '', null)}
      ${kpi(t('k_roic'), m.roic == null ? '–' : pctH(m.roic), esc(t('roicNote')), '', null)}
      ${kpi(t('k_beFin'), be.financial ? money(be.financial.revenue, true) : esc(t('never')), esc(t('beFinNote')), '', null)}
      ${kpi(t('k_be'), beVal, be.cash ? esc(t('cashBE')) + ': ' + (m.multiProduct ? money(be.cash.revenue, true) : numH(be.cash.units)) : esc(t('cashBE')) + ': ' + esc(t('never')), '', 'breakeven')}
      ${kpi(t('k_beu'), be.accounting && be.accounting.utilization != null ? N(be.accounting.utilization.toFixed(1) + '%') : esc(t('never')), esc(t('accounting')), '', 'utilization')}
    </div>`;
  }
  /** Minimum selling price (NPV = 0): uses the price threshold already solved for the threshold card. */
  function caseSrcCard(p) {
    if (!Array.isArray(p.caseSources) || !p.caseSources.length) return '';
    const ar = S.lang === 'ar', L3 = (r, k) => (ar && r[k + 'Ar'] != null ? r[k + 'Ar'] : r[k]);
    const rows = p.caseSources.map(r => `<tr><td><b>${esc(L3(r, 'item'))}</b><br><span class="small">${esc(L3(r, 'value'))}</span>${L3(r, 'note') ? `<br><span class="small muted">${esc(L3(r, 'note'))}</span>` : ''}</td>
      <td class="st"><span class="cs-st ${esc(r.status)}">${esc(t('cs_st_' + r.status))}</span></td><td class="small">${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.src)}</a>` : esc(L3(r, 'src'))}</td></tr>`).join('');
    return `<section class="card" id="csSrc"><h2 class="h3">${esc(t('cs_srcTitle'))}</h2><p class="small">${esc(t('cs_srcHelp'))}</p>
      <div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('cs_srcTitle'))}"><table class="cs-src"><thead><tr><th>${esc(t('cs_input'))}</th><th>${esc(t('cs_basis'))}</th><th>${esc(t('cs_source'))}</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  }
  function siValTxt(r, p) { return r.k === 'fci' ? moneyTxt(r.value, true) : E.simpleValTxt(r, S.lang, unitOne(p.simple.unit)); }
  /** One-page projects: every value the app estimated, with the method or source behind it. */
  function estCard(p) {
    if (!p.simple) return '';
    const rows = E.simpleEstimateRows(p.simple); if (!rows.length) return '';
    const H = E.simpleFciHow(p.simple);
    const how = !H ? '' : H.key === 'si_fciScale' ? t(H.key, { c: moneyTxt(H.c, true), q: nf2.format(H.q), n: H.n, a: H.a, b: H.b, y: H.y }) : H.key === 'si_fciAiDirect' ? t(H.key, { c: moneyTxt(H.c, true), y: H.y, a: H.a, b: H.b }) : t(H.key, { e: moneyTxt(H.e, true), f: H.f });
    const body = rows.map(r => `<tr><td>${esc(t(r.k === 'fci' ? 'si_fciShort' : 'si_' + r.k))}</td><td class="n" dir="ltr">${esc(siValTxt(r, p))}</td><td class="small">${esc(t(r.basis))}${r.k === 'fci' && how ? '<br>' + esc(how) : ''}</td></tr>`).join('');
    return `<section class="card" id="estUsed"><h2 class="h3">${esc(t('eu_title'))}</h2><p class="small">${esc(t('eu_help'))}</p>
      <div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('eu_title'))}"><table><thead><tr><th>${esc(t('cs_input'))}</th><th class="n">${esc(t('eu_value'))}</th><th>${esc(t('eu_basis'))}</th></tr></thead><tbody>${body}</tbody></table></div>
      <p class="small"><a href="#" data-action="edit" data-id="${esc(p.id)}">${esc(t('eu_change'))}</a></p></section>`;
  }
  function mspHtml(p) {
    const th = thresholdsFor(p); if (!th || th.price == null) return esc(t('never'));
    const f = 1 + th.price; return p.revenue.products.map(q => `<span dir="ltr">${esc(moneyTxt(num(q.price) * f))}</span>${p.revenue.products.length > 1 ? ` <span class="small">${esc(prodName(q))}</span>` : ''}`).join('<br>');
  }
  const thrCache = new Map();
  function thresholdsFor(p) {
    const k = mcKey(p); if (thrCache.has(k)) return thrCache.get(k);
    let r = null; try { r = E.thresholds(p); } catch (e) { r = null; }
    if (thrCache.size > 20) thrCache.clear(); thrCache.set(k, r); return r;
  }
  /** Specific actions from the calculation and from missing evidence, most urgent first. */
  function actionList(p, a) {
    const m = a.m, out = [], R = a.dec.reasons.map(x => x.k);
    const mo = a.monthly;
    if (mo && mo.fundingGap > 1) out.push({ k: 'ac_gap', x: { amt: moneyTxt(mo.fundingGap, true) }, step: 5 });
    if (m.hasLoan && m.minDSCR != null && m.minDSCR < m.dscrTarget) out.push({ k: 'ac_dscr', x: { d: nf2.format(m.minDSCR), t: nf2.format(m.dscrTarget) }, step: 5 });
    if (m.hasLoan && m.balloon) out.push({ k: 'ac_balloon', step: 5 });
    if (R.includes('r_equityNeg')) out.push({ k: 'ac_equity', x: { re: pctTxt(m.equityReturn) }, step: 5 });
    const PRI = ['fin.discountRate', 'fin.equityReturn', 'revenue.priceEsc', 'opex.costEsc', 'capex.contingencyPct', 'fin.minDSCR'];
    const illus = originCounts(p).illus.slice().sort((x, y) => (PRI.includes(x) ? PRI.indexOf(x) : 99) - (PRI.includes(y) ? PRI.indexOf(y) : 99));
    if (illus.length) out.push({ k: 'ac_illus', x: { n: illus.length, list: illus.slice(0, 3).map(pa => fieldLabel(pa)).join(', ') }, step: stepOfPath(illus[0]) });
    if (p.reliability.capex !== 'verified') out.push({ k: 'ac_quotes', x: { amt: moneyTxt(m.fixedInvestment, true) }, step: 2 });
    const mkActs = a.dec.reasons.some(r => r.k.startsWith('r_mk'));
    if (p.reliability.revenue !== 'verified' && !mkActs) out.push({ k: 'ac_demand', x: { amt: moneyTxt(m.revenue, true) }, step: 8 });
    const mkMap = { r_mkNone: 'ac_market', r_mkSpec: 'ac_offtake', r_mkExceeds: 'ac_share', r_mkShareHigh: 'ac_share', r_mkConc: 'ac_conc', r_mkPriceAbove: 'ac_price' };
    const seen = new Set();
    for (const r of a.dec.reasons) { const k = mkMap[r.k]; if (k && !seen.has(k)) { seen.add(k); out.push({ k, x: r.x ? { name: r.x.name || '', pct: r.x.pct != null ? Math.round(r.x.pct * 100) + '%' : '' } : {}, step: 8 }); } }
    try { if (E.regStatus(p, a.res).zonePending) out.push({ k: 'ac_zoneConfirm', step: 10 }); } catch (e) { }
    if (p.mode === 'quick') out.push({ k: 'ac_quick', step: 1 });
    // one-page projects have no reliability, market, illustrative-value or quick-estimate inputs to send the user to
    const keep = p.simple ? out.filter(x => !['ac_illus', 'ac_quotes', 'ac_demand', 'ac_market', 'ac_offtake', 'ac_share', 'ac_conc', 'ac_price', 'ac_quick'].includes(x.k)) : out;
    if (!keep.length) keep.push({ k: a.dec.status === 'attractive' ? 'ac_next_ok' : 'ac_next_levers' });
    return keep;
  }
  function fieldLabel(pa) {
    const mm = pa.match(/^revenue\.products\.(\d+)\.(\w+)$/);
    if (mm) { const q = cur() && cur().revenue.products[+mm[1]]; return (q ? prodName(q, +mm[1]) + ' — ' : '') + t('col' + mm[2][0].toUpperCase() + mm[2].slice(1)); }
    const k = 'f_' + pa.split('.').slice(1).join('_'); const v = t(k); return v === k ? pa : v;
  }
  const actText = it => t(it.k, it.x || {});
  /** The one next step shown with the verdict: a project that misses the MARR first needs the price (or saving) it would take, not funding advice. */
  function nextStep(p, a) {
    const first = actionList(p, a)[0];
    if (a.dec.status === 'attractive' || !p.simple) return first;
    let ms = null; try { ms = E.msp(p); } catch (e) { ms = null; }
    if (!ms || !ms.prices || !ms.prices[0]) return first;
    const need = ms.prices[0].price, sav = p.simple.kind === 'saving';
    const now = sav ? E.simpleSaving(p.simple) : num(p.revenue.products[0].price);
    if (now >= need && now > 0) {   // passes, with little room: say how far it may fall
      const room = pctTxt(1 - need / now);
      return sav ? { k: 'ac_thinSaving', x: { p: moneyTxt(need, true), r: room } }
        : { k: 'ac_thinPrice', x: { p: moneyTxt(need), r: room, u: unitOne(p.revenue.products[0].unit) } };
    }
    return sav ? { k: 'ac_needSaving', x: { p: moneyTxt(need, true), c: moneyTxt(E.simpleSaving(p.simple), true) } }
      : { k: 'ac_needPrice', x: { p: moneyTxt(need), c: moneyTxt(num(p.revenue.products[0].price)), u: unitOne(p.revenue.products[0].unit) } };
  }
  function decisionCard(p, a) {
    const st = a.dec.status, conf = a.conf;
    const reasons = a.dec.reasons.map(x => `<li>${esc(msgFor(x))}</li>`).join('');
    const nx = nextStep(p, a);
    const relTxt = { verified: t('relVerified'), research: t('relResearch'), estimate: t('relEstimate') };
    const ev = [['capex', 's2Title'], ['revenue', 's3Title'], ['opex', 's4Title'], ['fin', 's5Title']].map(([k, l]) => { const v = p.reliability[k] || 'estimate';
      return `<div class="sumrow"><span class="small">${esc(t(l))}</span><span class="evb ${v}">${esc(relTxt[v] || relTxt.estimate)}</span></div>`; }).join('');
    return `<section class="card decision ${st}" aria-labelledby="decTitle">
      <div class="dl"><div class="small" id="decTitle">${esc(t('decision'))}</div><div class="dstatus">${statusIcon(st).replace('width="16" height="16"', 'width="26" height="26"')}${esc(t('st_' + st))}</div><ul class="dreasons">${reasons}</ul>
        ${nx ? `<div class="nextstep"><b>${esc(t('nextStep'))}</b> <span>${esc(actText(nx))}</span>${nx.step && !isReadOnly() ? ` <button class="linkbtn" data-action="drawer" data-step="${nx.step}">${esc(t('ac_go'))}</button>` : ''}</div>` : ''}
        <p class="small" style="margin:12px 0 0">${esc(t('disclaimer'))}</p></div>
      <div class="dr"><div class="small" id="confLbl">${esc(t('confidence'))}</div><div class="conf-level">${esc(t('conf_' + conf.level))}</div>
        <div class="sumrow"><span class="small">${esc(t('completeness'))}</span><b dir="ltr">${esc(t('ofN', { a: conf.checksOk, b: conf.checksN }))}</b></div>
        <div class="small" style="margin:10px 0 2px;font-weight:600">${esc(t('evidenceBy'))}</div>${ev}
        ${conf.estimatedCount ? `<div class="small" style="margin-top:6px">${esc(t('estimatedN', { n: conf.estimatedCount }))}</div>` : ''}
        <p class="small" style="margin:8px 0 0">${esc(t('confExplain2'))}</p></div>
    </section>`;
  }
  function kpiHead(p, a) {
    const m = a.m, be = m.breakEven.accounting, plan = num(p.revenue.utilization), mc = mcFresh(p);
    return `<div class="kpis kpis8">
      ${kpi(t('k_inv'), money(m.initialInvestment, true), esc(t('k_invSub')), '', 'capex')}
      ${kpi(t('k_npv'), money(m.npv, true), esc(t('atRate', { r: pctTxt(m.discountRate) })), 'hl', 'npv')}
      ${kpi(t('k_irr'), irrH(m.irr), esc(S.lang === 'ar' ? 'المطلوب' : 'Required') + ': ' + pctH(m.discountRate), 'hl', 'irr')}
      ${kpi(t('k_eirr'), irrH(m.equityIrr), m.hasLoan ? esc(S.lang === 'ar' ? 'المطلوب' : 'Required') + ': ' + pctH(m.equityReturn) : esc(t('k_eirrNoLoan')), '', 'eirr')}
      ${kpi(t('k_pb'), yrsH(m.paybackSimple), S.lang === 'ar' ? 'من السنة 0' : 'from Year 0', '', 'payback')}
      ${kpi(t('k_dscrMin'), m.hasLoan ? numH(m.minDSCR, 2) : esc(t('noLoan')), m.hasLoan ? (S.lang === 'ar' ? 'المطلوب ≥ ' : 'Required ≥ ') + N(nf2.format(m.dscrTarget)) : '', m.hasLoan && m.minDSCR != null && m.minDSCR < m.dscrTarget ? 'warnk' : '', 'dscr')}
      ${kpi(t('k_beUtil'), be ? N(nf1.format(be.utilization) + '%') : esc(t('never')), esc(t('k_beUtilSub', { p: nf0.format(plan) })), be && be.utilization > plan ? 'warnk' : '', 'breakeven')}
      ${kpi(t('k_pneg'), mc ? N(Math.round(mc.probNeg * 100) + '%') : '–', mc ? esc(t('k_pnegSub', { n: mc.n })) : `<button class="linkbtn" data-action="rtab" data-tab="risk" data-sub="sim">${esc(t('k_pnegRun'))}</button>`, mc && mc.probNeg > 0.3 ? 'warnk' : '', null)}
    </div>`;
  }
  function vThresholds(p, a) {
    const th = thresholdsFor(p); if (!th) return '';
    const neg = th.npv < 0; const pc = v => Math.round(Math.abs(v) * 100) + '%';
    const row = (lbl, v, kPos, kNeg, kNone, abs) => `<tr><td>${esc(lbl)}</td><td>${v == null ? esc(t(kNone)) : esc(t(v < 0 ? kPos : kNeg, { x: pc(v), abs: abs ? abs(v) : '' }))}</td></tr>`;
    const w = th.worst, sav = !!(p.simple && p.simple.kind === 'saving');
    return `<div class="sec-title"><h2>${esc(t('th_title'))}</h2></div><section class="card thresholds"><p class="small" style="margin-top:0">${esc(t(neg ? 'th_helpNeg' : 'th_help'))}</p>
      <div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('th_title'))}"><table><tbody>
      ${sav ? row(t('th_saving'), th.price, 'th_savDown', 'th_savUp', 'th_none') : row(t('th_price'), th.price, 'th_priceDown', 'th_priceUp', 'th_none')}
      ${sav ? '' : row(t('th_volume'), th.volume, 'th_volDown', 'th_volUp', 'th_none', v => nf1.format(th.utilization * (1 + v)) + '%')}
      ${th.capex == null ? row(t('th_capex'), null, '', '', 'th_none') : `<tr><td>${esc(t('th_capex'))}</td><td>${esc(t(th.capex >= 0 ? 'th_capexUp' : 'th_capexDown', { x: pc(th.capex), abs: moneyTxt(th.fixedInvestment * (1 + th.capex), true) }))}</td></tr>`}
      <tr><td>${esc(t('th_worst'))}</td><td>${esc(t('th_worstTxt', { npv: moneyTxt(w.npv, true), irr: w.irr == null ? t('undefinedIrr') : pctTxt(w.irr) }))} <span class="small">(${esc(t('th_worstAdj', { p: w.adj.price, v: w.adj.volume, c: w.adj.capex, o: w.adj.opex }))})</span></td></tr>
      </tbody></table></div><p class="small" style="margin:8px 0 0">${esc(t('th_note'))}</p></section>`;
  }
  function vActions(p, a) {
    const acts = actionList(p, a).filter(x => !['ac_next_ok', 'ac_next_levers'].includes(x.k));
    const lev = improveLines(p, a); const im = improveFor(p);
    if (!acts.length && !lev.length) return '';
    return `<section class="card improve actions"><h2 class="h3">${icon('spark')} ${esc(t('ac_title'))}</h2>
      ${acts.length ? `<ol class="whylist">${acts.map(x => `<li>${esc(actText(x))}${x.step && !isReadOnly() ? ` <button class="linkbtn" data-action="drawer" data-step="${x.step}">${esc(t('ac_go'))}</button>` : ''}</li>`).join('')}</ol>` : ''}
      ${lev.length ? `<h3 class="h4" style="margin:12px 0 4px">${esc(t(im && im.status === 'attractive' ? 'imp_titleOk' : 'imp_title'))}</h3><ul class="whylist">${lev.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="small" style="margin:8px 0 0">${esc(t('imp_note'))}</p>` : ''}</section>`;
  }
  /* ---------- Profit maximisation: compare plant capacities at the same MARR ---------- */
  function altCaps(p) {
    const s = p.simple, c = num(s.capacity), A = Array.isArray(s.alts) ? s.alts : [];
    return [num(A[0]) > 0 ? num(A[0]) : c * 0.5, c, num(A[1]) > 0 ? num(A[1]) : c * 2];
  }
  function altsOut(p) {
    const s = p.simple, caps = altCaps(p), u = unitLabel(s.unit);
    let rows = []; try { rows = caps.map(c => Object.assign(E.simpleVariant(p, { capacity: c }, S.lang), { capacity: c })); } catch (e) { return ''; }
    const best = rows.reduce((b, r, i) => (r.npv > rows[b].npv ? i : b), 0);
    const body = rows.map((r, i) => `<tr class="${i === best ? 'on' : ''}"><th scope="row" dir="ltr">${esc(nf0.format(r.capacity))} ${esc(u)}${i === 1 ? ` <span class="small">(${esc(t('alt_yours'))})</span>` : ''}</th>
      <td class="n" dir="ltr">${esc(moneyTxt(r.fci, true))}</td><td class="n" dir="ltr"><b class="${r.npv >= 0 ? 'good' : 'bad'}">${esc(moneyTxt(r.npv, true))}</b></td><td class="n" dir="ltr">${r.irr != null ? esc(pctTxt(r.irr)) : '–'}</td>
      <td>${i === best ? `<span class="badge ${rows[best].npv < 0 ? 'warn' : 'good'}">${esc(t(rows[best].npv < 0 ? 'alt_leastLoss' : 'alt_best'))}</span>` : ''}</td></tr>`).join('');
    const msg = rows[best].npv < 0 ? t('alt_noneGood') : t('alt_bestIs', { c: nf0.format(rows[best].capacity) + ' ' + u, v: moneyTxt(rows[best].npv, true) });
    return `<div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('alt_title'))}"><table><thead><tr><th>${esc(t('alt_cap'))}</th><th class="n">${esc(t('si_fciShort'))}</th><th class="n">${esc(t('k_npv'))}</th><th class="n">${esc(t('k_irr'))}</th><th></th></tr></thead><tbody>${body}</tbody></table></div>
      <p style="margin:8px 0 0"><b>${esc(msg)}</b></p>`;
  }
  function altsCard(p) {
    const s = p.simple; if (!s || s.kind === 'saving' || !(num(s.capacity) > 0)) return '';
    const caps = altCaps(p), u = unitLabel(s.unit);
    const inp = (i, ph) => `<label class="alt-in"><span>${esc(t(i ? 'alt_b' : 'alt_a'))}</span><span class="inp"><input type="number" min="0" step="any" data-path="simple.alts.${i}" data-kind="number" data-sec="alts" value="${esc(s.alts && s.alts[i] != null ? s.alts[i] : '')}" placeholder="${esc(nf0.format(ph))}" aria-label="${esc(t(i ? 'alt_b' : 'alt_a'))}"><span>${esc(u)}</span></span></label>`;
    return `<section class="card alts" id="altsCard"><h2 class="h3">${esc(t('alt_title'))}</h2><p class="small" style="margin-top:0">${esc(t('alt_help', { r: pctTxt(num(s.marr) / 100) }))}</p>
      <div class="alt-ins">${inp(0, caps[0])}${inp(1, caps[2])}</div><div id="altsOut">${altsOut(p)}</div></section>`;
  }
  /** The default results view: verdict against the MARR, the few numbers that decide, two charts, and what would change the answer. */
  /** How firm the investment figure is: a published reference plant, or an AI benchmark that still needs confirming. */
  function benchState(p) {
    const s = p.simple; if (!s || !s.inv || s.inv.method !== 'ai' || !s.inv.ai) return null;
    const A = s.inv.ai; return A.refKey && E.REF_PLANTS[A.refKey] ? { ok: true, name: L2(E.REF_PLANTS[A.refKey].name) } : { ok: false };
  }
  function benchBadge(p) { const b = benchState(p); return b ? `<br><span class="badge ${b.ok ? 'good' : 'warn'}">${esc(t(b.ok ? 'bench_okShort' : 'bench_prelim'))}</span>` : ''; }
  function benchLine(p) {
    const b = benchState(p); if (!b) return '';
    return b.ok ? `<p class="small bench-line"><span class="badge good">${esc(t('bench_ok'))}</span> ${esc(b.name)}</p>`
      : `<p class="small bench-line"><span class="badge warn">${esc(t('bench_prelim'))}</span> ${esc(t('bench_prelimHelp'))}</p>`;
  }
  /** Profit and loss for the first full year and the average year: revenue → EBITDA → depreciation → taxable income → tax → net profit. */
  function plCard(p, a) {
    const R = a.res.rows, res = a.res, sp = a.m.steadyPeriod, ops = res.periods.filter(x => res.isOp[x]), sav = p.simple && p.simple.kind === 'saving';
    if (!R || sp == null || !ops.length) return '';
    const avg = k => ops.reduce((acc, x) => acc + (R[k][x] || 0), 0) / ops.length, at = k => R[k][sp] || 0;
    const rows = [['pl_rev', 'revenue', sav ? 'pl_revSav' : null], ['pl_opex', 'opexTotal', null, -1], ['pl_ebitda', 'ebitda', null, 1, true], ['pl_dep', 'da', null, -1], ['pl_ebit', 'ebit', null, 1, true],
      ['pl_int', 'interest', null, -1], ['pl_taxable', 'taxableLev', null, 1, true], ['pl_tax', 'tax', null, -1], ['pl_net', 'netProfit', null, 1, true], ['pl_cf', 'projectCF', null, 1]];
    const cell = v => `<td class="n" dir="ltr">${esc(moneyTxt(v, true))}</td>`;
    const hol = num(p.fin && p.fin.taxHolidayYears);
    return `<section class="card pl" id="plCard"><h2 class="h3">${esc(t('pl_title'))}</h2>
      <div class="tablewrap"><table class="tbl pl-tbl"><thead><tr><th></th><th class="n">${esc(t('pl_year', { y: a.m.steadyYear }))}</th><th class="n">${esc(t('pl_avg', { n: ops.length }))}</th></tr></thead><tbody>
      ${rows.map(([k, key, alt, sign, strong]) => `<tr class="${strong ? 'sum' : ''}"><th scope="row">${esc(k === 'pl_tax' ? t(k, { r: nf1.format(num(p.fin && p.fin.taxRate)) + '%' }) : t(alt || k))}</th>${cell((sign || 1) * (sign === -1 ? Math.abs(at(key)) : at(key)))}${cell((sign || 1) * (sign === -1 ? Math.abs(avg(key)) : avg(key)))}</tr>`).join('')}
      </tbody></table></div>
      <p class="small">${esc(t('pl_note', { d: t(p.fin && p.fin.taxDeprMode === 'book' ? 'pl_depBook' : 'pl_depTax') }))}${hol > 0 ? ' ' + esc(t('pl_hol', { n: hol })) : ''} <button class="linkbtn" data-action="radv" data-v="1">${esc(t('pl_full'))}</button></p></section>`;
  }
  /** The changes the owner controls that raise NPV, applied and compared side by side with the project as entered. */
  function improveCard(p, a, ro) {
    const s = p.simple; if (!s || (s.kind === 'saving' && E.simpleCostUp(s) > 0)) return '';
    if (s.kind === 'saving') return `<section class="card improve" id="improveCard"><h2 class="h3">${esc(t('im_title0'))}</h2><p>${esc(t('im_sav'))}</p></section>`;
    let I; try { I = E.simpleImprove(p, S.lang); } catch (e) { return ''; }
    const B = I.base, M = I.improved, sav = s.kind === 'saving', u = unitOne(s.unit), marr = a.m.discountRate;
    const verdictOf = v => v.npv >= 0 ? `<span class="badge good">${esc(t('im_meets'))}</span>` : `<span class="badge bad">${esc(t('im_short'))}</span>`;
    const stepTxt = x => x.k === 'location' ? t('im_loc', { a: t('lp_' + x.from), b: t('lp_' + x.to) })
      : t(x.by === 'msp' ? 'im_capMsp' : 'im_cap', { a: nf0.format(x.from), b: nf0.format(x.to), u: unitLabel(s.unit), f: nf2.format(x.f) });
    if (!I.steps.length) return `<section class="card improve" id="improveCard"><h2 class="h3">${esc(t('im_title'))}</h2><p>${esc(t(B.npv >= 0 ? 'im_noneGood' : 'im_noneBad'))}</p></section>`;
    const row = (lbl, f, g) => `<tr><th scope="row">${esc(t(lbl))}</th><td class="n" dir="ltr">${f(B)}</td><td class="n" dir="ltr">${f(M)}</td>${g ? `<td class="n" dir="ltr">${g(B, M)}</td>` : '<td></td>'}</tr>`;
    const dm = (x, y) => esc((y - x >= 0 ? '+' : '') + moneyTxt(y - x, true));
    const msp = v => v.msp == null ? esc(t('never')) : esc(sav ? moneyTxt(v.msp, true) : moneyTxt(v.msp) + ' / ' + u);
    const after = M.npv >= 0 ? t('im_nowMeets', { r: pctTxt(marr) }) : t(sav ? 'im_stillShortSav' : 'im_stillShort', { r: pctTxt(marr), p: M.msp == null ? t('never') : sav ? moneyTxt(M.msp, true) : moneyTxt(M.msp), u });
    return `<section class="card improve" id="improveCard"><h2 class="h3">${icon('spark')} ${esc(t('im_title'))}</h2>
      <p class="small" style="margin:0 0 8px">${esc(t('im_intro'))}</p>
      <ol class="im-steps">${I.steps.map(x => `<li>${esc(stepTxt(x))}</li>`).join('')}</ol>
      <div class="tablewrap"><table class="tbl im-tbl"><thead><tr><th></th><th class="n">${esc(t('im_before'))}</th><th class="n">${esc(t('im_after'))}</th><th class="n">${esc(t('im_change'))}</th></tr></thead><tbody>
        <tr><th scope="row">${esc(t('im_verdict', { r: pctTxt(marr) }))}</th><td class="n">${verdictOf(B)}</td><td class="n">${verdictOf(M)}</td><td></td></tr>
        ${row('k_capex', v => esc(moneyTxt(v.fixed, true)), (x, y) => dm(x.fixed, y.fixed))}
        ${row('k_npv', v => esc(moneyTxt(v.npv, true)), (x, y) => dm(x.npv, y.npv))}
        ${row('k_irr', v => esc(v.irr == null ? '–' : pctTxt(v.irr)))}
        ${row('k_pb', v => esc(v.payback == null ? t('never') : t('years', { n: nf1.format(v.payback) })))}
        ${row('k_pbDiscL', v => esc(v.paybackDisc == null ? t('never') : t('years', { n: nf1.format(v.paybackDisc) })))}
        ${row(sav ? 'si_minSaving' : 'k_msp', msp)}
      </tbody></table></div>
      <p class="im-after"><b>${esc(after)}</b></p>${gapHtml(I, s)}
      <p class="small">${esc(t('im_caveat'))}${I.steps.some(x => x.k === 'capacity') ? ' ' + esc(t('im_capCaveat')) : ''}</p>
      ${ro ? '' : `<div class="btns"><button class="btn pri" data-action="improveApply">${esc(t('im_apply'))}</button><span class="small">${esc(t('im_applyHelp'))}</span></div>`}</section>`;
  }
  /** Several ways to make it feasible, each solved to clear the bar with a margin; the smallest change is recommended; any one can be applied. */
  function simpleOptsCached(p) {
    const key = JSON.stringify(p.simple) + S.lang; if (S._optC && S._optC.key === key) return S._optC.v;
    const v = E.simpleOptions(p, S.lang); S._optC = { key, v }; return v;
  }
  function optionsCard(p, a, ro) {
    const s = p.simple; if (!s || (s.kind === 'saving' && E.simpleCostUp(s) > 0)) return '';
    let O; try { O = simpleOptsCached(p); } catch (e) { return ''; }
    const marr = num(s.marr) / 100, u = unitOne(s.unit);
    if (!O.opts.length) return `<section class="card improve" id="optCard"><h2 class="h3">${esc(t('op_title'))}</h2><p>${esc(t('op_none'))}</p></section>`;
    const chg = c => c.k === 'loan' ? (c.toP === 0 ? t('op_c_loan0', { a: c.fromP, y: c.fromY }) : t('op_c_loan', { a: c.fromP, b: c.toP, y1: c.fromY, y2: c.toY })) : c.k === 'capex' ? t('op_c_capex', { a: moneyTxt(c.from, true), b: moneyTxt(c.to, true), p: pctTxt(c.pct) })
      : t('op_c_' + c.k, { a: moneyTxt(c.from, c.k === 'saving'), b: moneyTxt(c.to, c.k === 'saving'), u, p: (c.pct > 0 ? '+' : '') + pctTxt(c.pct) });
    const setupTxt = O.setup.map(x => x.k === 'location' ? t('op_s_loc', { b: t('lp_' + x.to) }) : t('op_s_cap', { a: nf0.format(x.from), b: nf0.format(x.to), u: unitLabel(s.unit) }));
    const row = o => `<tr class="${o.key === O.best ? 'on' : ''}"><th scope="row">${esc(t('op_' + o.key + (s.kind === 'saving' && o.key === 'rev' ? 'Sav' : '')))}${o.key === O.best ? ` <span class="badge good">${esc(t('op_best'))}</span>` : ''}</th>
      <td>${o.changes.length ? o.changes.map(c => `<div>${esc(chg(c))}</div>`).join('') : esc(t('op_setupOnly'))}${o.flags.length ? `<div class="small warn-t">${o.flags.map(f => esc(t('op_' + f))).join(' · ')}</div>` : ''}</td>
      <td class="n" dir="ltr">${esc(moneyTxt(o.v.npv, true))}</td><td class="n" dir="ltr">${esc(o.v.irr == null ? '–' : pctTxt(o.v.irr))}</td><td class="n" dir="ltr">${esc(o.v.payback == null ? t('neverS') : t('years', { n: nf1.format(o.v.payback) }))}</td>
      <td>${ro ? '' : `<button class="btn sm${o.key === O.best ? ' pri' : ''}" data-action="optApply" data-k="${o.key}">${esc(t('op_apply'))}</button>`}</td></tr>`;
    return `<section class="card improve" id="optCard"><h2 class="h3">${icon('spark')} ${esc(t('op_title'))}</h2>
      <p class="small" style="margin:0 0 8px">${esc(t('op_sub', { r: pctTxt(marr + 0.02) }))}${setupTxt.length ? ' ' + esc(t('op_all', { x: setupTxt.join('; ') })) : ''}</p>
      <div class="tablewrap"><table class="tbl op-tbl"><thead><tr><th>${esc(t('op_opt'))}</th><th>${esc(t('op_what'))}</th><th class="n">${esc(t('k_npv'))}</th><th class="n">${esc(t('k_irr'))}</th><th class="n">${esc(t('k_pb'))}</th><th></th></tr></thead>
      <tbody>${O.opts.map(row).join('')}</tbody></table></div>
      <p class="small" style="margin:6px 0 0">${esc(t('op_now', { n: moneyTxt(a.m.npv, true), i: a.m.irr && a.m.irr.value != null ? pctTxt(a.m.irr.value) : '–' }))}</p></section>`;
  }
  /** What any one input would have to do, at the improved set-up, for the project to reach the MARR. */
  function gapHtml(I, s) {
    const G = I.gap; if (!G || G.ok) return '';
    const u = unitOne(s.unit), pc = x => (x > 0 ? '+' : '−') + pctTxt(Math.abs(x)), li = [];
    if (G.price != null) li.push(t('gap_price', { p: moneyTxt(num(s.price) * (1 + G.price)), u, c: pc(G.price) }));
    if (num(s.raw) > 0) li.push(G.raw == null ? t('gap_rawNo') : t('gap_raw', { p: moneyTxt(num(s.raw) * (1 + G.raw)), u, c: pc(G.raw) }));
    li.push(G.capex == null ? t('gap_capexNo') : t('gap_capex', { p: moneyTxt(I.improved.fixed * (1 + G.capex), true), c: pc(G.capex) }));
    return `<div class="gap"><p style="margin:8px 0 4px"><b>${esc(t('gap_title'))}</b></p><ul>${li.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="small" style="margin:0">${esc(t('gap_note'))}</p></div>`;
  }
  /** Where to build: the same plant at each site — free zones, Duqm SEZ, Madayn industrial cities, mainland. Land rent and the tax holiday change. */
  function locCard(p, ro) {
    const s = p.simple; if (!s || s.kind === 'saving') return '';   // a change to an existing plant cannot move
    let L; try { L = E.simpleLocCompare(p, S.lang); } catch (e) { return ''; }
    const full = v => `<span class="${v < 0 ? 'neg' : ''}">${esc((v < 0 ? '−' : '') + nf0.format(Math.abs(Math.round(v))))}</span>`;
    const rentCell = r => r.rateKind === 'none' ? `<span class="small">${esc(t('lc_noRate'))}</span>`
      : `${r.rent != null ? esc(nf0.format(Math.round(r.rent))) : '–'}<div class="small" dir="ltr">${esc(nf2.format(r.rate))} /m²${r.rateKind === 'reported' ? ' *' : ''}</div>`;
    const rowH = r => `<tr class="${r.key === L.current && !r.conditional ? 'on' : ''}${r.conditional ? ' cond' : ''}">
      <th scope="row">${esc(t('lp_' + (r.conditional ? 'rusayl' : r.key)))}${r.key === L.current && !r.conditional ? ` <span class="badge sel">${esc(t('lc_selected'))}</span>` : ''}${!r.conditional && L.top.includes(r.key) && r.key !== L.current ? ` <span class="badge good">${esc(t('lc_best'))}</span>` : ''}
        <div class="small">${esc(t('lc_reg_' + r.regime))}${r.conditional ? ' — ' + esc(t('lc_cond')) : ''}${r.unranked ? ' — ' + esc(t('lc_unranked')) : ''}</div></th>
      <td class="n" dir="ltr">${rentCell(r)}</td><td>${esc(r.holiday ? t('lc_yrs', { n: r.holiday }) : t('lc_none'))}</td><td class="n" dir="ltr">${full(r.npv)}</td>
      <td>${ro || r.conditional || r.key === L.current ? '' : `<button class="linkbtn" data-action="locUse" data-k="${r.key}">${esc(t('ai_use'))}</button>`}</td></tr>`;
    const same = L.spread < Math.max(1000, Math.abs(L.rows[0].npv) * 0.001);
    const srcs = [...new Map(L.rows.filter(r => r.rateUrl).map(r => [r.rateUrl, r.rateSrc])).entries()];
    return `<section class="card loccmp" id="locCard"><h2 class="h3">${esc(t(L.top.length > 1 ? 'lc_bestTie' : 'lc_bestOne', { b: L.top.map(k => t('lp_' + k)).join(t('lead_and')) }))}</h2>
      <p class="sub" style="margin:0 0 10px">${esc(t('lc_sub'))}</p>
      <div class="lc-area">${fld('simple.landArea', { min: 0, label: 'lc_area', unit: 'm²', help: L.area > 0 ? '' : 'lc_areaHelp', rerender: true, badge: p.simple.aiSet && p.simple.aiSet.landArea ? ` <span class="badge ill">${esc(t('ai_tag'))}</span>` : '' })}</div>
      <div class="tablewrap"><table class="tbl lc-tbl"><thead><tr><th>${esc(t('si_location'))}</th><th class="n">${esc(t('lc_rent'))}</th><th>${esc(t('lc_hol'))}</th><th class="n">${esc(t('lc_npv'))}</th><th></th></tr></thead>
      <tbody>${L.rows.map(rowH).join('')}${rowH(L.cond)}</tbody></table></div>
      ${same ? `<p class="small">${esc(t('lc_same'))}</p>` : ''}
      <p class="small">${esc(t('lc_note2', { a: L.area > 0 ? nf0.format(L.area) : '–' }))}</p>
      <details class="small"><summary>${esc(t('lc_srcT'))}</summary><ul>${srcs.map(([u, x]) => `<li>${esc(x)} — <a href="${esc(u)}" target="_blank" rel="noopener">${esc(t('ai_srcLink'))}</a></li>`).join('')}<li>${esc(t('lc_srcTax'))}</li></ul></details></section>`;
  }
  /** The textbook measures of the project (Sullivan et al., ch. 5): PW, FW, AW, IRR, ERR, B–C (conventional and modified), payback θ and θ′
   * counted from when the investment is in place — fractional and as the end of year the balance turns positive. */
  function tbCard(p, a) {
    const marr = a.m.discountRate, tb = E.textbook(a.res, marr), ok = v => v ? 'good' : 'bad';
    const yr = (v, e) => v == null ? esc(t('never')) : `${esc(t('years', { n: nf2.format(v) }))} <span class="small">(${esc(t('tb_eoy', { n: e }))})</span>`;
    const accept = tb.pw >= -1e-6;
    const rows = [
      ['PW(' + pctTxt(marr) + ')', money(tb.pw), 'tb_pwRule', tb.pw >= -1e-6],
      ['FW(' + pctTxt(marr) + ')', money(tb.fw), 'tb_fwRule', tb.fw >= -1e-6],
      ['AW(' + pctTxt(marr) + ')', money(tb.aw), 'tb_awRule', tb.aw >= -1e-6],
      ['IRR', tb.irr == null ? esc(t('undefinedIrr')) : N(pctTxt(tb.irr, 2)), 'tb_irrRule', tb.irr != null && tb.irr >= marr - 1e-9],
      ['ERR (ε = ' + pctTxt(marr) + ')', tb.err == null ? '–' : N(pctTxt(tb.err, 2)), 'tb_errRule', tb.err != null && tb.err >= marr - 1e-9],
      [t('tb_bc'), tb.bc == null ? '–' : N(nf2.format(tb.bc)), 'tb_bcRule', tb.bc != null && tb.bc >= 1 - 1e-9],
      [t('tb_bcMod'), tb.bcMod == null ? '–' : N(nf2.format(tb.bcMod)), 'tb_bcRule', tb.bcMod != null && tb.bcMod >= 1 - 1e-9],
      [t('tb_theta'), yr(tb.theta, tb.thetaEoy), 'tb_thetaRule', null],
      [t('tb_thetaD'), yr(tb.thetaD, tb.thetaDEoy), 'tb_thetaDRule', null]];
    return `<section class="card tbcard" id="tbCard"><h2 class="h3">${esc(t('tb_title'))}</h2>
      <p class="sub" style="margin:0 0 10px">${esc(t(accept ? 'tb_accept' : 'tb_reject', { r: pctTxt(marr) }))}</p>
      <div class="tablewrap"><table class="tbl tb-tbl"><thead><tr><th>${esc(t('tb_measure'))}</th><th class="n">${esc(t('tb_value'))}</th><th>${esc(t('tb_rule'))}</th></tr></thead><tbody>
      ${rows.map(([l, v, r, g]) => `<tr><th scope="row">${esc(l)}</th><td class="n" dir="ltr">${v}</td><td class="small">${g == null ? '' : `<span class="badge ${ok(g)}">${esc(t(g ? 'tb_ok' : 'tb_no'))}</span> `}${esc(t(r))}</td></tr>`).join('')}</tbody></table></div>
      <p class="small">${esc(t('tb_note', { y: tb.shift }))} <button class="linkbtn" data-action="validate">${esc(t('vc_btn'))}</button></p></section>`;
  }
  /** Results that are outside what a new plant believably earns: said plainly, with what looks wrong and a one-click step back. */
  function realCard(p, Q, ro) {
    if (!Q || Q.ok) return '';
    const line = x => x.k === 'invLow' ? t('rl_invLow', { t: nf1.format(x.turnover), f: moneyTxt(x.fci), n: moneyTxt(x.need) }) : x.k === 'invHigh' ? t('rl_invHigh', { t: nf2.format(x.turnover), f: moneyTxt(x.fci) })
      : x.k === 'marginHigh' ? t('rl_margin', { m: pctTxt(x.margin, 0), c: moneyTxt(x.cash), p: moneyTxt(x.price) }) : t('rl_irr', { i: pctTxt(x.irr, 0) });
    const canFix = !ro && E.simpleMakeRealistic(JSON.parse(JSON.stringify(p)), S.lang).changed.length > 0;
    return `<section class="card" id="realCard" style="border-color:var(--bad, #b42318)"><div class="alert bad" style="margin:0">${icon('warn')}<span><b>${esc(t('rl_title'))}</b>
      <ul class="dreasons" style="margin:6px 0">${Q.issues.map(x => `<li>${esc(line(x))}</li>`).join('')}</ul>${esc(t('rl_note'))}
      ${canFix ? ` <button class="btn pri sm" data-action="realFix">${esc(t('rl_fixBtn'))}</button>` : ''}</span></div></section>`;
  }
  /** One sentence the reader can act on: does it meet the MARR — at each investment estimate when the AI gave a range — and, if not, what it would take. */
  function leadSentence(p, a) {
    const m = a.m, r = pctTxt(m.discountRate), s = p.simple;
    if (s && s.basis === 'stated') { const tb = E.textbook(a.res, m.discountRate);
      return t(tb.pw >= -1e-6 ? 'lead_stOk' : 'lead_stNo', { r, n: moneyTxt(tb.pw), i: tb.irr == null ? '–' : pctTxt(tb.irr, 2) }); }
    if (s && s.kind === 'saving' && E.simpleCostUp(s) > 0) return t('lead_costUp', { v: moneyTxt(E.simpleCostUp(s), true), n: moneyTxt(m.npv, true) });
    let ms = null; try { ms = E.msp(p); } catch (e) { ms = null; }
    const need = ms && ms.prices && ms.prices[0] ? ms.prices[0].price : null, sav = !!(s && s.kind === 'saving');
    const what = need == null ? '' : ' ' + (sav ? t('lead_saving', { p: moneyTxt(need, true), c: moneyTxt(E.simpleSaving(s), true) })
      : t('lead_price', { p: moneyTxt(need), u: unitOne(p.revenue.products[0].unit), c: moneyTxt(num(p.revenue.products[0].price)) }));
    const F = s ? E.simpleFci(s) : null;
    if (F && F.method === 'ai' && F.ok) {
      const res = {}; for (const k of ['low', 'base', 'high']) { try { res[k] = E.simpleVariant(p, { pick: k }, S.lang).npv >= 0; } catch (e) { res[k] = null; } }
      const ok = ['low', 'base', 'high'].filter(k => res[k] === true), no = ['low', 'base', 'high'].filter(k => res[k] === false);
      const words = l => l.map(k => t('pk_' + k)).join(t('lead_and'));
      if (ok.length === 3) return t('lead_all', { r });
      if (!ok.length && no.length) return t('lead_none', { r }) + what;
      if (ok.length && no.length) return t('lead_some', { r, ok: words(ok), no: words(no) }) + (no.includes((s.inv && s.inv.pick) || 'base') ? what : '');
    }
    return m.npv >= 0 ? t('lead_pass', { r, n: moneyTxt(m.npv, true), i: m.irr && m.irr.value != null ? pctTxt(m.irr.value) : '–' }) : t('lead_fail', { r }) + what;
  }
  function vSummary(p, a, ro, errs, notes) {
    const m = a.m, sav = !!(p.simple && p.simple.kind === 'saving'), marr = m.discountRate, stated = !!(p.simple && p.simple.basis === 'stated');
    let ms = null; try { ms = E.msp(p); } catch (e) { ms = null; }
    const tbv = E.textbook(a.res, marr); let verdictS = '';
    const RQ = stated ? null : E.simpleRealism(p, a.res), unreal = !!(RQ && !RQ.ok);
    const irr = m.irr && m.irr.value != null ? m.irr.value : null;
    const st = a.dec.status;
    const reasons = a.dec.reasons.slice(0, 3).map(x => `<li>${esc(msgFor(x))}</li>`).join('');
    let nx = nextStep(p, a);
    if (sav && E.simpleCostUp(p.simple) > 0) nx = { k: 'ac_costUp' };
    if (nx && (nx.k === 'ac_needPrice' || nx.k === 'ac_needSaving')) nx = { k: nx.k + 'S' };   // the lead sentence already gives the number
    const head = `
    ${ro ? `<div class="alert info">${icon('info')}<span><b>${esc(t('readOnly'))}</b> — ${esc(t('sharedBy', { n: S.viewShared.ownerName || t('someone') }))}</span><button class="btn sm pri" data-action="copyShared" style="margin-inline-start:auto">${esc(t('copyToMine'))}</button></div>` : ''}
    <div class="rhead"><div><h1>${esc(pname(p))}</h1>
      <div class="sub" style="margin:0">${esc(t(sav ? 'si_kSaving' : 'si_kProduct'))}${stated ? ' · ' + esc(t('st_bStated')) : (p.simple ? ' · ' + esc(t('si_pt_' + (p.simple.plantType || 'fluid'))) : '') + ' · ' + esc(t('gov_' + p.info.governorate))}</div></div>
      <div class="btns exportBtns">${ro ? '' : `<button class="btn" data-action="drawer" data-step="1">${esc(t('editInputs'))}</button>`}${exportMenu(p, errs)}</div></div>`;
    const caseNote = p.caseStudy ? `<div class="alert info">${icon('info')}<span>${esc(t('cs_banner'))} <button class="linkbtn" data-action="openSrc">${esc(t('cs_seeSrc'))}</button>${p.validationCase ? ` · <button class="linkbtn" data-action="validate">${esc(t('vc_btn'))}</button>` : ''}</span></div>` : '';
    if (stated) {   // a stated problem is judged by the textbook rule, not by the plant screening bands
      const okS = tbv.pw >= -1e-6, rv = num(p.revenue.products[0].price), need = ms && ms.prices && ms.prices[0] ? ms.prices[0].price : null;
      const rs = [t('st_rPw', { n: moneyTxt(tbv.pw) }), tbv.irr == null ? null : t('st_rIrr', { i: pctTxt(tbv.irr, 2), c: t(tbv.irr >= marr ? 'st_above' : 'st_below'), r: pctTxt(marr) }), tbv.bc == null ? null : t('st_rBc', { b: nf2.format(tbv.bc) })].filter(Boolean);
      const nxt = need == null || !(rv > 0) ? '' : okS ? t('st_next', { f: pctTxt(1 - need / rv), v: moneyTxt(need) }) : t('st_nextNeg', { v: moneyTxt(need) });
      verdictS = `<section class="card decision ${okS ? 'attractive' : 'unattractive'} sum-dec" aria-labelledby="decTitle"><div class="dl">
      <p class="verdict-lead" id="verdictLead"><b>${esc(leadSentence(p, a))}</b></p>
      <div class="small" id="decTitle">${esc(t('rs_verdictAt', { r: pctTxt(marr) }))}</div>
      <div class="dstatus">${statusIcon(okS ? 'attractive' : 'unattractive').replace('width="16" height="16"', 'width="26" height="26"')}${esc(t(okS ? 'st_acc' : 'st_rej'))}</div>
      <ul class="dreasons">${rs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      ${nxt ? `<div class="nextstep"><b>${esc(t('nextStep'))}</b> <span>${esc(nxt)}</span></div>` : ''}<p class="small" style="margin:8px 0 0">${esc(t('st_screen'))}</p></div></section>`;
    }
    const stv = unreal ? 'borderline' : st;   // an unbelievable result is never shown as "attractive"
    const verdict = verdictS || realCard(p, RQ, ro) + `<section class="card decision ${stv} sum-dec" aria-labelledby="decTitle"><div class="dl">
      <p class="verdict-lead" id="verdictLead"><b>${esc(unreal ? t('rl_lead') : leadSentence(p, a))}</b></p>${benchLine(p)}
      <div class="small" id="decTitle">${esc(t('rs_verdictAt', { r: pctTxt(marr) }))}</div>
      <div class="dstatus">${statusIcon(stv).replace('width="16" height="16"', 'width="26" height="26"')}${esc(unreal ? t('rl_verdict') : t('st_' + st))}</div>
      ${unreal ? '' : `<ul class="dreasons">${reasons}</ul>`}
      ${nx && !unreal ? `<div class="nextstep"><b>${esc(t('nextStep'))}</b> <span>${esc(actText(nx))}</span></div>` : ''}</div></section>`;
    const kpis = `<div class="kpis sum-kpis">
      ${kpi(t('k_capex'), money(m.fixedInvestment, true), esc(t('k_capexSub', { w: moneyTxt(Math.max(0, m.initialWC), true), v: moneyTxt(m.initialInvestment, true) })) + benchBadge(p), '', 'capex')}
      ${kpi(t('k_npv'), money(m.npv, true), esc(t('atRate', { r: pctTxt(marr) })), unreal ? 'hl warnk' : 'hl ' + (m.npv >= 0 ? 'goodk' : 'warnk'), 'npv')}
      ${kpi(t('k_irr'), irrH(m.irr), esc(irr != null && irr >= marr ? t('si_aboveMarr') : t('si_belowMarr')) + ' ' + pctH(marr), unreal ? 'hl warnk' : 'hl ' + (irr != null && irr >= marr ? 'goodk' : 'warnk'), 'irr')}
      ${kpi(t('k_pb'), yrsH(m.paybackOp), esc(t('k_pbDisc', { v: m.paybackDiscOp == null ? t('never') : t('years', { n: nf1.format(m.paybackDiscOp) }), r: pctTxt(marr) })) + (m.paybackFrom > 0 ? ' ' + esc(t('k_pbFrom', { y: m.paybackFrom })) : ''), '', 'payback')}
      ${stated ? kpi('ERR', tbv.err == null ? '–' : N(pctTxt(tbv.err, 2)), esc(t('tb_errSub', { r: pctTxt(marr) })), '', null) + kpi(t('tb_bc'), tbv.bc == null ? '–' : N(nf2.format(tbv.bc)), esc(t('tb_bcSub')), '', null)
        : sav ? kpi(E.simpleCostUp(p.simple) > 0 ? t('si_costUpK') : t('si_saving'), N(moneyTxt(E.simpleCostUp(p.simple) > 0 ? -E.simpleCostUp(p.simple) : E.simpleSaving(p.simple), true)), esc(S.lang === 'ar' ? 'سنويًا، قبل الضريبة' : 'a year, before tax'), '', null)
          + (E.simpleCostUp(p.simple) > 0 ? kpi(t('si_minSaving'), '–', esc(t('rs_minSavCU')), '', null) : kpi(t('si_minSaving'), ms ? N(moneyTxt(ms.prices[0].price, true)) : esc(t('never')), esc(t('rs_minSavSub')), '', null))
        : kpi(t('k_unitCost'), m.unitCost ? N(moneyTxt(m.unitCost.full)) : '–', esc(t('rs_unitSub', { c: m.unitCost ? moneyTxt(m.unitCost.cash) : '–', u: unitOne(p.revenue.products[0].unit) })), '', null)
          + kpi(t('k_msp'), ms ? N(moneyTxt(ms.prices[0].price)) : esc(t('never')), esc(t('rs_mspSub', { p: moneyTxt(num(p.revenue.products[0].price)), u: unitOne(p.revenue.products[0].unit) })), '', null)}
    </div>`;
    const why = `<section class="card why" id="whyCard"><h2 class="h3">${icon('spark')} ${esc(t('whyTitle'))}</h2><ul class="whylist">${explainText(p, a).slice(0, 4).map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="ai" id="aiBox"></div></section>`;
    const more = (id, title, html) => html ? `<details class="card sum-more" id="${id}"><summary><b>${esc(title)}</b></summary>${html}</details>` : '';
    const adv = `<section class="card sum-adv"><div><h2 class="h3">${esc(t('rs_advTitle'))}</h2><p class="small" style="margin:4px 0 0">${esc(t('rs_advSub'))}</p></div>
      <button class="btn pri" data-action="radv" data-v="1">${esc(t('rs_advBtn'))}</button> <button class="btn" data-action="validate">${icon('check')} ${esc(t('vc_btn'))}</button></section>`;
    if (stated) return head + caseNote + verdict + kpis + tbCard(p, a) + plCard(p, a)
      + `<div class="charts">${chartCard('chCF', t('ch_cf'), notes.chCF)}${chartCard('chTO', t('ch_tornado'), notes.chTO)}</div>`
      + why + (p.caseStudy ? more('csSrcBox', t('cs_srcTitle'), caseSrcCard(p).replace(/^<section class="card" id="csSrc">/, '<div id="csSrc">').replace(/<\/section>$/, '</div>')) : '') + adv + drawerHtml();
    return head + caseNote + verdict + kpis
      + (p.simple && E.simpleFci(p.simple).method === 'ai' && E.simpleFci(p.simple).ok ? `<section class="card" id="invRange">${aiRangeHtml(p)}</section>` : '')
      + (unreal ? '' : a.dec.status === 'attractive' ? improveCard(p, a, ro) : optionsCard(p, a, ro)) + plCard(p, a) + tbCard(p, a)
      + `<div class="charts">${chartCard('chCF', t('ch_cf'), notes.chCF)}${chartCard('chTO', t('ch_tornado'), notes.chTO)}</div>`
      + altsCard(p) + locCard(p, ro) + vThresholds(p, a) + why + studyCard(p)
      + more('estUsedBox', t('eu_title'), estCard(p).replace(/^<section class="card" id="estUsed">/, '<div id="estUsed">').replace(/<\/section>$/, '</div>'))
      + (p.caseStudy ? more('csSrcBox', t('cs_srcTitle'), caseSrcCard(p).replace(/^<section class="card" id="csSrc">/, '<div id="csSrc">').replace(/<\/section>$/, '</div>')) : '')
      + adv + drawerHtml();
  }
  function vResults() {
    const p = cur(); if (!p) return `<div class="empty">${esc(t('noProject'))}</div>`;
    const a = analysis(p, true), m = a.m;
    const errs = a.val.errors;
    const ro = isReadOnly();
    const notes = chartNotes(p, a);
    if (!RTABS.some(x => x[0] === S.rtab)) S.rtab = 'overview';
    const head = `
    ${ro ? `<div class="alert info">${icon('info')}<span><b>${esc(t('readOnly'))}</b> — ${esc(t('sharedBy', { n: S.viewShared.ownerName || t('someone') }))}</span><button class="btn sm pri" data-action="copyShared" style="margin-inline-start:auto">${esc(t('copyToMine'))}</button></div>` : ''}
    <div class="rhead"><div><h1>${esc(pname(p))} ${p.sample ? `<span class="badge sample">${t('sampleBadge')}</span>` : ''} ${p.mode === 'quick' ? `<span class="badge quick">${t('quickBadge')}</span>` : ''}</h1>
      <div class="sub" style="margin:0">${esc(t('sec_' + p.info.sector))} · ${esc(t('gov_' + p.info.governorate))}${p.info.location ? ' · ' + esc(E.wilayatName(p.info.governorate, p.info.location, S.lang)) : ''} · ${esc(t('pt_' + p.info.projectType))}</div></div>
      <div class="btns exportBtns">${ro ? '' : `<button class="btn" data-action="drawer" data-step="1" aria-expanded="${S.drawer ? 'true' : 'false'}">${esc(t('editInputs'))}</button><button class="btn" data-action="versions">${esc(t('versionsBtn'))}${(p.versions || []).length ? ` (${p.versions.length})` : ''}</button><button class="btn" data-action="dupOpen" data-id="${p.id}">${esc(t('duplicate'))}</button>`}
      ${ro ? '' : shareButton(p)}${exportMenu(p, errs)}</div></div>
    ${errs.length ? '' : `<p style="margin:0 0 10px"><button class="linkbtn" data-action="radv" data-v="0">← ${esc(t('rs_backSummary'))}</button> · <button class="linkbtn" data-action="validate">${esc(t('vc_btn'))}</button></p>`}`;
    if (errs.length) return head + `<div class="alert err">${icon('bad')}<div><b>${esc(t('fixErrors'))}</b><ul class="issues">${errs.map(e => `<li>${esc(t('step' + stepOfPath(e.path)))}: ${esc(msgFor(e))}</li>`).join('')}</ul></div></div>
      <section class="card blocked"><h2 class="h3">${esc(t('blockedTitle'))}</h2><p>${esc(t('blockedText'))}</p>${ro ? '' : `<button class="btn pri" data-action="drawer" data-step="${stepOfPath(errs[0].path)}">${esc(t('editInputs'))}</button>`}</section>${vComments(p)}${drawerHtml()}`;
    if (!S.radv) return vSummary(p, a, ro, errs, notes);
    const tabs = `<div class="rtabs" role="tablist" aria-label="${esc(t('rtabsLabel'))}">${RTABS.map(([k, l]) => `<button role="tab" id="rt-${k}" aria-selected="${S.rtab === k}" aria-controls="rpanel" data-action="rtab" data-tab="${k}" class="${S.rtab === k ? 'on' : ''}">${esc(t(l))}</button>`).join('')}</div>`;
    let body = '';
    if (S.rtab === 'overview') body = `
      ${p.sample ? `<div class="alert info">${icon('info')}<span>${S.lang === 'ar' ? 'هذا مشروع خيالي للاختبار بأرقام توضيحية — وليس بيانات سوقية عُمانية موثقة.' : 'This is a fictional test project with illustrative numbers — not verified Oman market data.'}</span></div>` : ''}
      ${p.caseStudy ? `<div class="alert info">${icon('info')}<span>${esc(t('cs_banner'))} <a href="#csSrc">${esc(t('cs_seeSrc'))}</a></span></div>` : ''}
      ${decisionCard(p, a)}
      <p class="small" style="margin:14px 0 0">${esc(t('steadyNote', { y: m.steadyYear }))} ${esc(t('tr_hint'))}</p>
      ${kpiHead(p, a)}
      <details class="more"><summary>${esc(t('moreFigures'))}</summary>${kpiAll(p, a)}</details>
      <div class="charts">${chartCard('chCF', t('ch_cf'), notes.chCF)}${chartCard('chTO', t('ch_tornado'), notes.chTO)}</div>
      ${vThresholds(p, a)}${vActions(p, a)}
      <section class="card why" id="whyCard"><h2 class="h3">${icon('spark')} ${esc(t('whyTitle'))}</h2><ul class="whylist">${explainText(p, a).map(s => `<li>${esc(s)}</li>`).join('')}</ul><div class="ai" id="aiBox"></div></section>
      ${studyCard(p)}
      ${estCard(p)}${caseSrcCard(p)}${p.simple ? '' : vOrigin(p)}`;
    else if (S.rtab === 'cash') body = `
      <div class="charts">${chartCard('chPL', t('ch_pl'), notes.chPL)}${chartCard('chBE', t('ch_be'), notes.chBE, gl('breakeven'))}</div>
      ${vCash()}${vBench(p, a)}`;
    else if (S.rtab === 'risk') {
      const RSUB = [['scen', 'rs_scen'], ['test', 'rs_test'], ['sim', 'rs_sim'], ['loc', 'rs_loc']];
      if (!RSUB.some(x => x[0] === S.rsub)) S.rsub = 'scen';
      const sub = S.rsub;
      const subNav = `<div class="rsubs" role="tablist" aria-label="${esc(t('rs_label'))}">${RSUB.map(([k, l]) => `<button role="tab" id="rs-${k}" aria-selected="${sub === k}" aria-controls="rsPanel" data-action="rsub" data-sub="${k}" class="${sub === k ? 'on' : ''}">${esc(t(l))}</button>`).join('')}</div>
        <p class="small rs-help">${esc(t(RSUB.find(x => x[0] === sub)[1] + 'Help'))}</p>`;
      const panel = sub === 'scen' ? `<div id="scenSec"></div>${vScenarios(a, notes.chSC)}
        <div class="charts">${chartCard('chNS', t('ch_npvSens'), notes.chNS, gl('sensitivity'))}${chartCard('chIS', t('ch_irrSens'), notes.chIS)}</div>${vGrid(p)}${vDelay(a)}`
        : sub === 'test' ? `${vWhatIf()}${vReverse(p)}`
          : sub === 'sim' ? `${vStress(p)}${vRisk()}`
            : `<div id="locSec"></div>${vLocations(p, a)}`;
      body = `${subNav}<div id="rsPanel" role="tabpanel" aria-labelledby="rs-${sub}">${panel}</div>`;
    }
    else if (S.rtab === 'fin') body = `${vFinancing(p, a)}`;
    else if (S.rtab === 'econ') body = `${vNational(p, a)}`;
    else if (S.rtab === 'tables') body = `
      <div class="card"><div class="tabs" role="tablist" aria-label="${esc(t('tables'))}">${[['cf', 't_cf'], ['bs', 't_bs'], ['equity', 't_equity'], ['debt', 't_debt'], ['tax', 't_tax'], ['dep', 't_dep'], ['opex', 't_opex'], ['sens', 't_sens']].map(([k, l]) => `<button role="tab" aria-selected="${S.tab === k}" data-action="tab" data-tab="${k}" class="${S.tab === k ? 'on' : ''}">${esc(t(l))}</button>`).join('')}</div>
      <div id="tblBox">${tableFor(S.tab, a)}</div></div>`;
    else if (S.rtab === 'report') body = `${vReportBuilder(p)}${vComments(p)}`;
    return head + tabs + `<div id="rpanel" role="tabpanel" aria-labelledby="rt-${S.rtab}">${body}</div>${drawerHtml()}`;
  }
  /* ======================= Check the calculations =======================
   * Two independent checks, written separately from the engine so a mistake in one is not repeated in the other:
   * 1) this project recalculated by hand-book formulas — after-tax cash flow built from its parts, (P/F, i, t) factors written out,
   *    IRR by bisection with the textbook interpolation shown, paybacks, AW and FW, depreciation and tax rules;
   * 2) textbook benchmark problems with known answers, run through the website's own functions. */
  const nf4 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 4, minimumFractionDigits: 4 });
  const VC = {
    PF: (i, n) => Math.pow(1 + i, -n),
    FP: (i, n) => Math.pow(1 + i, n),
    PA: (i, n) => (1 - Math.pow(1 + i, -n)) / i,
    AP: (i, n) => i / (1 - Math.pow(1 + i, -n)),
    FA: (i, n) => (Math.pow(1 + i, n) - 1) / i,
    PG: (i, n) => (1 / i) * ((Math.pow(1 + i, n) - 1) / (i * Math.pow(1 + i, n)) - n / Math.pow(1 + i, n)),
    pw: (i, cf) => cf.reduce((a, c, t) => a + c * Math.pow(1 + i, -t), 0),
    irr(cf) { // plain bisection on PW(i) = 0 between −99% and 1000%; null if no sign change
      let lo = -0.99, hi = 10, flo = VC.pw(lo, cf), fhi = VC.pw(hi, cf); if (!(flo * fhi < 0)) return null;
      for (let k = 0; k < 300; k++) { const m = (lo + hi) / 2, fm = VC.pw(m, cf); if (flo * fm <= 0) { hi = m; } else { lo = m; flo = fm; } }
      return (lo + hi) / 2;
    },
    payback(cf, i) { // year in which the cumulative (discounted) cash flow turns positive, interpolated within the year
      let cum = 0, neg = false;
      for (let t = 0; t < cf.length; t++) { const v = i == null ? cf[t] : cf[t] * Math.pow(1 + i, -t), prev = cum; cum += v; if (cum < 0) neg = true; if (neg && prev < 0 && cum >= 0) return t - 1 + -prev / v; }
      return neg ? null : 0;
    },
    tax(taxable, rate, carry, hol) { // 15% of profit after using losses of the last `carry` years; nothing in holiday years (and no losses kept from them)
      let losses = []; return taxable.map((x, t) => {
        losses = losses.filter(l => t - l.y <= carry && l.a > 1e-9);
        if (hol[t]) return 0; if (x < 0) { if (carry > 0) losses.push({ a: -x, y: t }); return 0; }
        let b = x; for (const l of losses) { const u = Math.min(l.a, b); l.a -= u; b -= u; if (b <= 0) break; } return b * rate; });
    }
  };
  const vRel = (a, b) => Math.abs(a - b) / Math.max(1, Math.abs(a), Math.abs(b));
  /** One check: the website's figure, the independent one, and whether they agree. */
  function vCheck(label, site, mine, fmt, tol) {
    const ok = site == null && mine == null ? true : site != null && mine != null && vRel(site, mine) <= (tol || 1e-6);
    return { label, site, mine, ok, fmt: fmt || (v => moneyTxt(v)) };
  }
  function vRun(p) {
    const a = analysis(p, true); if (!a || !a.val.ok) return null;
    const res = a.res, R = res.rows, m = a.m, N = res.periods.length, i = m.discountRate, F = p.fin || {};
    const opStart = res.opStart, hol = res.periods.map(t => t >= opStart && t < opStart + Math.round(num(F.taxHolidayYears)));
    // 1) the cash flow rebuilt from its parts
    const ebitda = res.periods.map(t => R.revenue[t] - R.opexTotal[t]);
    const taxable = res.periods.map(t => ebitda[t] - R.taxDA[t] + R.taxGain[t] - R.decommission[t]);
    const tax = VC.tax(taxable, num(F.taxRate) / 100, Math.round(num(F.lossCarryYears)), hol);
    const cf = res.periods.map(t => ebitda[t] - tax[t] - R.capex[t] - R.dWC[t] + R.wcRecovery[t] + R.residual[t] - R.decommission[t] + R.grant[t]);
    const pw = VC.pw(i, cf), irr = VC.irr(cf), n = N - 1;
    // textbook interpolation between the two whole-percent rates either side of the IRR
    let interp = null; if (irr != null && irr > -0.99) { const i1 = Math.floor(irr * 100) / 100, i2 = i1 + 0.01, p1 = VC.pw(i1, cf), p2 = VC.pw(i2, cf); interp = { i1, i2, p1, p2, i: i1 + (i2 - i1) * p1 / (p1 - p2) }; }
    // depreciation: book depreciation written off plus book value left at the end = the depreciable cost (when nothing is replaced)
    const dep = R.depreciation.reduce((x, y) => x + y, 0), CD = res.capexDetail || {}, groups = CD.groups, C = p.capex || {};
    const replaced = (R.capexReplacement || []).some(x => x > 1e-6);
    const deprTotal = groups && !replaced ? CD.depreciable : null;
    const bookLeft = C.residualMode === 'pct' ? null : R.residual[N - 1] - CD.land * num(C.landResidualPct) / 100;
    const chk = [
      vCheck(t('vc_ebitda'), R.ebitda.reduce((x, y) => x + y, 0), ebitda.reduce((x, y) => x + y, 0)),
      vCheck(t('vc_tax'), R.taxUnlev.reduce((x, y) => x + y, 0), tax.reduce((x, y) => x + y, 0)),
      vCheck(t('vc_cf'), R.projectCF.reduce((x, y) => x + Math.abs(y), 0), cf.reduce((x, y) => x + Math.abs(y), 0)),
      vCheck(t('vc_pw', { r: pctTxt(i) }), m.npv, pw),
      vCheck(t('vc_irr'), m.irr && m.irr.value, irr, v => pctTxt(v), 1e-7),
      vCheck(t('vc_pb'), m.paybackSimple, VC.payback(cf, null), v => t('years', { n: nf2.format(v) })),
      vCheck(t('vc_dpb'), m.paybackDiscounted, VC.payback(cf, i), v => t('years', { n: nf2.format(v) })),
      vCheck(t('vc_aw'), m.npv * VC.AP(i, n), pw * VC.AP(i, n)),
      vCheck(t('vc_fw'), m.npv * VC.FP(i, n), pw * VC.FP(i, n))
    ];
    // break-even price: at the price the website reports, NPV should be zero
    let msp = null; try { msp = E.msp(p); } catch (e) { msp = null; }
    if (msp && msp.prices && msp.prices[0] && p.revenue.products.length === 1 && num(p.revenue.products[0].price) > 0) {
      const q = JSON.parse(JSON.stringify(p)); q.revenue.products[0].price = msp.prices[0].price; const z = E.compute(q).metrics.npv;
      chk.push({ label: t('vc_msp', { p: moneyTxt(msp.prices[0].price) }), site: 0, mine: z, ok: Math.abs(z) <= Math.max(1, 1e-6 * m.initialInvestment), fmt: v => moneyTxt(v, true) });
    }
    // straight-line book depreciation, equipment: cost / life each year
    const eqLife = Math.round(num(C.equipmentLife)), eqDep = R.depEquipment, firstEq = eqDep.findIndex(x => x > 1e-6);
    if (F.deprMethod !== 'DDB' && groups && groups.equipment.cost > 0 && firstEq >= 0 && eqLife > 0 && !replaced)
      chk.push(vCheck(t(C.deprToResidual && C.residualMode === 'amount' && num(C.residualAmount) > 0 ? 'vc_slS' : 'vc_sl', { l: eqLife }), eqDep[firstEq], (groups.equipment.cost - (C.deprToResidual && C.residualMode === 'amount' ? Math.min(groups.equipment.cost, num(C.residualAmount)) : 0)) / eqLife));
    if (deprTotal != null && bookLeft != null) chk.push(vCheck(t('vc_book'), dep + bookLeft, deprTotal));
    // tax depreciation: Oman rates — buildings straight line (4% permanent, 8% industrial…), infrastructure 10%, plant and machinery a 15% (or 33⅓%) declining pool
    if (groups && !replaced) {
      if (F.taxDeprMode === 'book') chk.push(vCheck(t('vc_taxBook'), R.taxDA.reduce((x, y) => x + y, 0), R.da.reduce((x, y) => x + y, 0)));
      else {
        const rb = { permanent: 0.04, industrial: 0.08, semi: 0.15, full: 1 }[C.taxBuildingClass] || 0.04, ri = C.taxInfraClass === 'building' ? rb : 0.10, rp = C.taxEquipPool === 'pool1' ? 1 / 3 : 0.15;
        const sl = (c, r) => res.periods.map(tt => { if (tt < opStart) return 0; const k = tt - opStart; return Math.max(0, Math.min(c * r, c - c * r * k)); });
        let w = groups.equipment.cost; const pool = res.periods.map(tt => { if (tt < opStart) return 0; const x = w * rp; w -= x; return x; });
        const b = sl(groups.building.cost, rb), inf = sl(groups.infrastructure.cost, ri);
        const mine = res.periods.map(tt => b[tt] + inf[tt] + pool[tt] + (R.amort[tt] || 0));
        chk.push(vCheck(t('vc_taxOman', { b: pctTxt(rb), e: pctTxt(rp) }), R.taxDA.reduce((x, y) => x + y, 0), mine.reduce((x, y) => x + y, 0)));
      }
    }
    return { a, cf, pw, irr, interp, chk, i, n, ebitda, taxable, tax, hol };
  }
  /** Textbook problems with known answers, worked by the website's own functions. */
  function vcBench() {
    const r = [], add = (label, site, known, fmt, tol) => r.push({ label, site, mine: known, ok: Math.abs(site - known) <= (tol || 5e-5), fmt });
    const f4 = v => nf4.format(v), money = v => nf2.format(v), pc = v => pctTxt(v), yr = v => t('years', { n: nf2.format(v) });
    const ones = n => [0].concat(Array(n).fill(1));
    add('(P/F, 10%, 10) = 0.3855', E.npv(0.10, Array(10).fill(0).concat([1])), 0.3855, f4);
    add('(P/A, 10%, 10) = 6.1446', E.npv(0.10, ones(10)), 6.1446, f4);
    add('(A/P, 8%, 20) = 0.1019', 1 / E.npv(0.08, ones(20)), 0.1019, f4);
    add('(F/A, 8%, 10) = 14.4866', E.npv(0.08, ones(10)) * Math.pow(1.08, 10), 14.4866, f4);
    add('(P/G, 10%, 5) = 6.8618', E.npv(0.10, [0, 0, 1, 2, 3, 4]), 6.8618, f4);
    add(t('vb_pw'), E.npv(0.20, [-25000, 8000, 8000, 8000, 8000, 13000]), -25000 + 8000 * VC.PA(0.20, 5) + 5000 * VC.PF(0.20, 5), money, 0.01);
    add(t('vb_irr'), E.irr([-10000, 3000, 3000, 3000, 3000, 3000]).value, 0.15238, pc, 5e-5);
    add(t('vb_pb'), E.payback([-10000, 3000, 3000, 3000, 3000, 3000]), 10000 / 3000, yr, 1e-9);
    const sl = E.depreciate(100000, 0, 5, 'SL', 5).dep, ddb = E.depreciate(100000, 0, 5, 'DDB', 5).dep;
    add(t('vb_sl'), sl[0], 20000, money, 1e-6);
    add(t('vb_ddb'), ddb[0] + ddb[1] + ddb[2] + ddb[3] + ddb[4] === 100000 && ddb[0] === 40000 && ddb[1] === 24000 && ddb[2] === 14400 && Math.abs(ddb[3] - 10800) < 1e-6 ? 1 : 0, 1, v => v === 1 ? '40,000 · 24,000 · 14,400 · 10,800 · 10,800' : '✗', 1e-9);
    add(t('vb_err'), E.mirr([-10000, -5000, 5000, 5000, 5000, 5000, 5000], 0.15, 0.15), 0.153, pc, 0.0005);
    add(t('vb_pf5'), 1000 * VC.PF(0.05, 10), 613.90, money, 0.05);
    add(t('vb_pf10'), 1000 * VC.PF(0.10, 10), 385.50, money, 0.05);
    const tx = E.taxSeries([-100000, 60000, 80000], 0.15, 5, null).tax;
    add(t('vb_tax'), tx[2], 0.15 * 40000, money, 1e-9);
    return r;
  }
  /** The lecture's worked examples and problems, each run through the whole website model as a 'stated' project. */
  function vcLecture() {
    const fmt = { pw: v => nf2.format(v), err: v => pctTxt(v, 2), irr: v => pctTxt(v, 2), irrInterp: v => pctTxt(v, 1), bc: v => nf2.format(v), theta: v => t('years', { n: nf2.format(v) }), thetaEoy: v => t('tb_eoy', { n: v }), thetaDEoy: v => t('tb_eoy', { n: v }) };
    const out = [], info = [];
    for (const c of E.LECTURE_CASES) { const R = E.runLecture(c, S.lang);
      for (const x of R.rows) out.push({ id: c.id, label: t('lp_' + c.id) + ' — ' + t('lm_' + x.k, { r: pctTxt(num(c.f.marr) / 100) }), site: x.site, mine: x.known, ok: x.ok, fmt: fmt[x.k] });
      for (const x of R.info) info.push({ id: c.id, label: t('lp_' + c.id) + ' — ' + t('lm_' + x.k), site: x.site, known: x.known, fmt: fmt[x.k] }); }
    return { rows: out, info };
  }
  function vValidate() {
    const p = cur(); if (!p) return vHome();
    const V0 = vRun(p), B = vcBench(), LC = vcLecture();
    const row = c => `<tr class="${c.ok ? '' : 'bad'}"><th scope="row">${esc(c.label)}</th><td class="n" dir="ltr">${c.site == null ? '–' : esc(c.fmt(c.site))}</td><td class="n" dir="ltr">${c.mine == null ? '–' : esc(c.fmt(c.mine))}</td><td>${c.ok ? `<span class="badge good">✓ ${esc(t('vc_ok'))}</span>` : `<span class="badge bad">✗ ${esc(t('vc_no'))}</span>`}</td></tr>`;
    const head = (x, y) => `<thead><tr><th></th><th class="n">${esc(t(x))}</th><th class="n">${esc(t(y))}</th><th></th></tr></thead>`;
    if (!V0) return `<div class="si-head"><div><h1>${esc(t('vc_title'))}</h1></div><div class="btns"><button class="btn" data-action="results">${esc(t('backResults'))}</button></div></div><div class="alert info">${esc(t('vc_needInputs'))}</div>`;
    const all = V0.chk.concat(B, LC.rows), nOk = all.filter(c => c.ok).length;
    const yrs = V0.a.res.periods, lab = t => (V0.a.res.labels ? V0.a.res.labels[t] : t);
    const cell = v => `<td class="n" dir="ltr">${esc(nf0.format(Math.abs(v) < 0.5 ? 0 : Math.round(v)))}</td>`;
    const table = `<div class="tablewrap"><table class="tbl vc-yr"><thead><tr><th>${esc(t('vc_t'))}</th><th class="n">EBITDA</th><th class="n">${esc(t('vc_taxable'))}</th><th class="n">${esc(t('vc_taxT'))}</th><th class="n">CAPEX + ΔWC</th><th class="n">${esc(t('vc_cfT'))}</th><th class="n">(P/F, ${esc(pctTxt(V0.i))}, t)</th><th class="n">PW</th></tr></thead><tbody>
      ${yrs.map(tt => { const R = V0.a.res.rows, pf = VC.PF(V0.i, tt); return `<tr><th scope="row">${tt}${V0.hol[tt] ? ' <span class="small">' + esc(t('vc_holT')) + '</span>' : ''}</th>${cell(V0.ebitda[tt])}${cell(V0.taxable[tt])}${cell(-V0.tax[tt])}${cell(-(R.capex[tt] + R.dWC[tt]))}${cell(V0.cf[tt])}<td class="n" dir="ltr">${nf4.format(pf)}</td>${cell(V0.cf[tt] * pf)}</tr>`; }).join('')}
      <tr class="sum"><th scope="row">Σ</th><td></td><td></td><td></td><td></td><td></td><td></td>${cell(V0.pw)}</tr></tbody></table></div>`;
    const ip = V0.interp;
    return `<div class="si-head"><div><h1>${esc(t('vc_title'))}</h1><p class="sub">${esc(t('vc_sub'))}</p></div>
        <div class="btns"><button class="btn" data-action="results">${esc(t('backResults'))}</button></div></div>
      <div class="alert ${nOk === all.length ? 'good' : 'bad'}">${icon(nOk === all.length ? 'check' : 'warn')}<span><b>${esc(t('vc_score', { a: nOk, b: all.length }))}</b></span></div>
      <section class="card"><h2 class="h3">${esc(t('vc_h1', { n: pname(p) }))}</h2><p class="small">${esc(t('vc_h1sub', { r: pctTxt(num((p.fin || {}).taxRate) / 100, 0) }))}</p>
        <div class="tablewrap"><table class="tbl vc">${head('vc_site', 'vc_mine')}<tbody>${V0.chk.map(row).join('')}</tbody></table></div>
        ${ip ? `<p class="small">${esc(t('vc_interp', { i1: pctTxt(ip.i1), i2: pctTxt(ip.i2), p1: moneyTxt(ip.p1, true), p2: moneyTxt(ip.p2, true), r: pctTxt(ip.i) }))}</p>` : ''}
        <p class="small">${esc(t('vc_awfw', { n: V0.n }))}</p></section>
      <section class="card"><h2 class="h3">${esc(t('vc_h2'))}</h2><p class="small">${esc(t('vc_h2sub', { c: (p.info && p.info.currency) || 'OMR' }))}</p>${table}</section>
      <section class="card" id="vcLecture"><h2 class="h3">${esc(t('vc_h4'))}</h2><p class="small">${esc(t('vc_h4sub'))}</p>
        <div class="tablewrap"><table class="tbl vc">${head('vc_site', 'vc_lecture')}<tbody>${LC.rows.map(row).join('')}</tbody></table></div>
        ${LC.info.map(x => `<p class="small"><b>${esc(x.label)}:</b> ${esc(t('vc_lecInfo', { k: x.fmt(x.known), s: x.fmt(x.site) }))}</p>`).join('')}
        <p class="small">${esc(t('vc_lecOpen'))} ${E.LECTURE_CASES.map(c => `<button class="linkbtn" data-action="lectureOpen" data-k="${c.id}">${esc(t('lp_' + c.id))}</button>`).join(' · ')}</p></section>
      <section class="card"><h2 class="h3">${esc(t('vc_h3'))}</h2><p class="small">${esc(t('vc_h3sub'))}</p>
        <div class="tablewrap"><table class="tbl vc">${head('vc_site', 'vc_known')}<tbody>${B.map(row).join('')}</tbody></table></div></section>`;
  }
/* app/15_results_notes.js — Edit drawer and plain-language chart readings.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- edit-inputs drawer on the results page ---------- */
  function drawerHtml() {
    if (!S.drawer || isReadOnly() || S._noDrawer) return '';
    const st = S.drawer;
    const body = (STEP_BODY()[st] || wStep1)();
    return `<div class="drawer" role="dialog" aria-modal="false" aria-label="${esc(t('editInputs'))}">
      <div class="drawer-head"><b>${esc(t('editInputs'))}</b><span style="display:flex;gap:6px">${undoBtn(cur())}<button class="btn sm" data-action="drawerClose">${esc(t('doneBtn'))}</button></span></div>
      <div class="drawer-steps">${ORDER.map(i => `<button data-action="drawer" data-step="${i}" class="${st === i ? 'on' : ''}"${st === i ? ' aria-current="step"' : ''}>${stepNo(i)}. ${esc(t('step' + i))}</button>`).join('')}</div>
      <p class="small drawer-note">${esc(t('drawerNote'))}</p>
      <div class="drawer-body">${body}</div></div>`;
  }
  /* ---------- plain-language chart readings (what it shows / what is good / what to watch) ---------- */
  function chartNotes(p, a) {
    const AR = S.lang === 'ar'; const L2 = (en, ar) => AR ? ar : en;
    const m = a.m, r = a.res, R = r.rows; const M = v => moneyTxt(v, true), P = v => pctTxt(v);
    const yr = n => AR ? 'السنة ' + n : 'Year ' + n;
    const out = {};
    // cash flow
    { let c = 0, low = 0, lowY = 0; R.projectCF.forEach((v, i) => { c += v; if (c < low) { low = c; lowY = i; } });
      const negOp = r.periods.filter(i => r.isOp[i] && R.projectCF[i] < 0);
      const g = [], b = [];
      if (m.paybackSimple != null) g.push(L2(`The running total turns positive after about ${nf1.format(m.paybackSimple)} years — that is your payback point.`, `يصبح المجموع التراكمي موجبًا بعد نحو ${nf1.format(m.paybackSimple)} سنة — وهذه نقطة الاسترداد.`));
      else b.push(L2('The running total never turns positive within the horizon: the investment is not paid back.', 'لا يصبح المجموع التراكمي موجبًا خلال الأفق: لا يُسترد الاستثمار.'));
      if (c > 0) g.push(L2(`By the last year the project has generated ${M(c)} more cash than it consumed.`, `بنهاية الأفق يكون المشروع قد ولّد نقدًا يزيد بمقدار ${M(c)} عمّا استهلكه.`));
      if (low < 0) b.push(L2(`Deepest point: ${M(low)} in ${yr(lowY)}. This is the most money that must be funded before cash comes back.`, `أدنى نقطة: ${M(low)} في ${yr(lowY)}. هذا أكبر مبلغ يجب تمويله قبل أن يعود النقد.`));
      if (negOp.length) b.push(L2(`${negOp.length} operating year(s) with negative cash flow (${negOp.map(yr).join(', ')}) — usually equipment replacement or working capital.`, `${negOp.length} سنة تشغيل بتدفق نقدي سالب (${negOp.map(yr).join('، ')}) — غالبًا بسبب استبدال المعدات أو رأس المال العامل.`));
      out.chCF = { what: L2('Bars are the cash going out (red) or coming in (green) each year; the blue line is the running total.', 'الأعمدة هي النقد الخارج (أحمر) أو الداخل (أخضر) كل سنة؛ والخط الأزرق هو المجموع التراكمي.'), g, b };
    }
    // P&L
    { const op = r.periods.filter(i => r.isOp[i]); const loss = op.filter(i => R.netProfit[i] < 0); const g = [], b = [];
      const pe = num(p.revenue.priceEsc), ce = num(p.opex.costEsc);
      if (m.ebitdaMargin != null && m.ebitdaMargin > 0) (m.ebitdaMargin >= 0.2 ? g : b).push(L2(`Operating margin (EBITDA) in ${yr(m.steadyYear)} is ${P(m.ebitdaMargin)}${m.ebitdaMargin >= 0.2 ? ' — a healthy cushion over costs.' : ' — a thin cushion; small cost overruns hurt.'}`, `هامش التشغيل (EBITDA) في ${yr(m.steadyYear)} هو ${P(m.ebitdaMargin)}${m.ebitdaMargin >= 0.2 ? ' — هامش جيد فوق التكاليف.' : ' — هامش ضيق؛ أي زيادة صغيرة في التكاليف تؤثر.'}`));
      else b.push(L2('Revenue does not cover operating costs in the steady year.', 'الإيرادات لا تغطي تكاليف التشغيل في سنة الاستقرار.'));
      if (!loss.length) g.push(L2('Net profit is positive in every operating year.', 'صافي الربح موجب في كل سنوات التشغيل.'));
      else b.push(L2(`Net loss in ${loss.length} operating year(s) (${loss.slice(0, 4).map(yr).join(', ')}${loss.length > 4 ? '…' : ''}), typically during ramp-up.`, `خسارة صافية في ${loss.length} سنة تشغيل (${loss.slice(0, 4).map(yr).join('، ')}${loss.length > 4 ? '…' : ''})، عادةً أثناء مرحلة التشغيل التدريجي.`));
      if (ce > pe) b.push(L2(`Costs grow ${ce}% a year but prices only ${pe}% — the gap between the green and red lines narrows over time.`, `تنمو التكاليف ${ce}% سنويًا والأسعار ${pe}% فقط — تضيق الفجوة بين الخطين الأخضر والأحمر مع الوقت.`));
      out.chPL = { what: L2('Yearly revenue against operating costs, and what is left as EBITDA and net profit after depreciation, interest and tax.', 'الإيرادات السنوية مقابل تكاليف التشغيل، وما يتبقى كـ EBITDA وصافي ربح بعد الإهلاك والفوائد والضريبة.'), g, b };
    }
    // sensitivity (NPV + IRR)
    { const adverse = v => (v === 'capex' || v === 'opex') ? 1 : -1;
      const firstBreak = (v, key, lim) => { const s = a.sens[v].filter(x => Math.sign(x.step) === adverse(v)).sort((x, y) => Math.abs(x.step) - Math.abs(y.step)); const h = s.find(x => x[key] == null || x[key] < lim); return h ? h.step : null; };
      const steep = E.SENS_VARS.map(v => { const s = a.sens[v]; return { v, d: Math.abs(s[s.length - 1].npv - s[0].npv) }; }).sort((x, y) => y.d - x.d)[0];
      const brk = E.SENS_VARS.map(v => ({ v, s: firstBreak(v, 'npv', 0) })).filter(x => x.s != null).sort((x, y) => Math.abs(x.s) - Math.abs(y.s));
      const g = [], b = [];
      b.push(L2(`The steepest line is ${t('v_' + steep.v).toLowerCase()} — NPV reacts most to it, so verify it first.`, `الخط الأكثر انحدارًا هو ${t('v_' + steep.v)} — صافي القيمة الحالية يتأثر به أكثر، فتحقق منه أولًا.`));
      if (m.npv < 0) b.push(L2('NPV is already negative in the base case (the 0% point).', 'صافي القيمة الحالية سالب أصلًا في الحالة الأساسية (نقطة 0%).'));
      else if (!brk.length) g.push(L2('NPV stays positive for every tested change of up to 30% in any single input.', 'يبقى صافي القيمة الحالية موجبًا لأي تغيير حتى 30% في أي مدخل منفرد.'));
      else brk.slice(0, 2).forEach(x => b.push(L2(`NPV turns negative if ${t('v_' + x.v).toLowerCase()} moves ${x.s > 0 ? '+' : ''}${x.s}%.`, `يصبح صافي القيمة الحالية سالبًا إذا تغيّر ${t('v_' + x.v)} بنسبة ${x.s > 0 ? '+' : ''}${x.s}%.`)));
      out.chNS = { what: L2('Each line changes one input by −30% to +30% while keeping everything else fixed, and shows the resulting NPV. Above zero = the project creates value.', 'كل خط يغيّر مدخلًا واحدًا من −30% إلى +30% مع تثبيت الباقي، ويُظهر صافي القيمة الحالية الناتج. فوق الصفر = المشروع يخلق قيمة.'), g: g.slice(), b: b.slice() };
      const req = m.discountRate; const ib = E.SENS_VARS.map(v => ({ v, s: firstBreak(v, 'irr', req) })).filter(x => x.s != null).sort((x, y) => Math.abs(x.s) - Math.abs(y.s));
      const g2 = [], b2 = [];
      if (m.irr.value == null || m.irr.value < req) b2.push(L2(`Base-case IRR (${P(m.irr.value)}) is below the required ${P(req)}.`, `معدل العائد الداخلي الأساسي (${P(m.irr.value)}) أقل من المطلوب ${P(req)}.`));
      else { g2.push(L2(`Base-case IRR is ${P(m.irr.value)}, ${((m.irr.value - req) * 100).toFixed(1)} points above the required ${P(req)}.`, `معدل العائد الداخلي الأساسي ${P(m.irr.value)}، أعلى من المطلوب ${P(req)} بـ ${((m.irr.value - req) * 100).toFixed(1)} نقطة.`));
        if (!ib.length) g2.push(L2('IRR stays above the required return in every tested case.', 'يبقى معدل العائد الداخلي فوق العائد المطلوب في كل الحالات المختبرة.'));
        else ib.slice(0, 2).forEach(x => b2.push(L2(`IRR falls below ${P(req)} if ${t('v_' + x.v).toLowerCase()} moves ${x.s > 0 ? '+' : ''}${x.s}%.`, `ينخفض معدل العائد الداخلي تحت ${P(req)} إذا تغيّر ${t('v_' + x.v)} بنسبة ${x.s > 0 ? '+' : ''}${x.s}%.`))); }
      out.chIS = { what: L2('Same test as above, measured as IRR. Compare each line with your required return.', 'نفس الاختبار السابق مقاسًا بمعدل العائد الداخلي. قارن كل خط بالعائد المطلوب.'), g: g2, b: b2 };
    }
    // break-even
    { const be = m.breakEven.accounting; const plan = num(p.revenue.utilization); const g = [], b = [];
      if (!be || be.utilization == null || be.utilization > 100) b.push(L2('Revenue never catches up with total cost, even at 100% capacity.', 'لا تلحق الإيرادات بالتكلفة الكلية حتى عند 100% من الطاقة.'));
      else { const gap = plan - be.utilization;
        (gap >= 15 ? g : b).push(L2(`You break even at ${be.utilization.toFixed(0)}% capacity and plan to run at ${plan}% — a safety margin of ${gap.toFixed(0)} points${gap >= 15 ? '.' : gap > 0 ? ', which is narrow.' : '. The plan is below break-even.'}`, `نقطة التعادل عند ${be.utilization.toFixed(0)}% من الطاقة والخطة ${plan}% — هامش أمان ${gap.toFixed(0)} نقطة${gap >= 15 ? '.' : gap > 0 ? '، وهو ضيق.' : '. الخطة أقل من نقطة التعادل.'}`)); }
      out.chBE = { what: L2('Revenue and total cost at every capacity level. Where the green line crosses the red one is break-even; to the right you make a profit.', 'الإيرادات والتكلفة الكلية عند كل مستوى تشغيل. تقاطع الخط الأخضر مع الأحمر هو نقطة التعادل؛ وما على يمينه ربح.'), g, b };
    }
    // tornado
    { const savP = !!(p.simple && p.simple.kind === 'saving'); const tr = savP ? a.torn.filter(d => !['volume', 'utilization', 'demand'].includes(d.v)) : a.torn; const top = tr[0]; const cross = tr.filter(d => Math.min(d.lo, d.hi) < 0); const g = [], b = [];
      b.push(L2(`${vName(top.v, p)} has the widest bar: a ±20% change moves NPV between ${M(Math.min(top.lo, top.hi))} and ${M(Math.max(top.lo, top.hi))}.`, `${vName(top.v, p)} له أعرض عمود: تغيير ±20% يحرك صافي القيمة الحالية بين ${M(Math.min(top.lo, top.hi))} و${M(Math.max(top.lo, top.hi))}.`));
      if (cross.length) b.push(L2(`Bars crossing zero (${cross.map(d => vName(d.v, p).toLowerCase()).join(', ')}) mean a 20% miss on that input alone can wipe out the value.`, `الأعمدة التي تتجاوز الصفر (${cross.map(d => vName(d.v, p)).join('، ')}) تعني أن خطأ 20% في هذا المدخل وحده قد يمحو القيمة.`));
      else g.push(L2('No bar crosses zero: a 20% miss on any single input still leaves NPV positive.', 'لا يتجاوز أي عمود الصفر: خطأ 20% في أي مدخل منفرد يُبقي صافي القيمة الحالية موجبًا.'));
      out.chTO = { what: L2('Ranks inputs by how much NPV swings when each is 20% worse or better. Longest bars at the top matter most.', 'يرتّب المدخلات حسب تأرجح صافي القيمة الحالية عند تغيّر كل منها 20% للأسوأ أو للأفضل. الأعمدة الأطول في الأعلى هي الأهم.'), g, b };
    }
    // scenarios
    { const sc = a.sc; const g = [], b = []; const pn = sc.pessimistic.metrics.npv, on = sc.optimistic.metrics.npv;
      if (pn >= 0) g.push(L2(`Even the pessimistic case keeps NPV positive (${M(pn)}).`, `حتى الحالة المتشائمة تُبقي صافي القيمة الحالية موجبًا (${M(pn)}).`));
      else b.push(L2(`In the pessimistic case NPV is ${M(pn)}: if several things go wrong together, the project loses value.`, `في الحالة المتشائمة يكون صافي القيمة الحالية ${M(pn)}: إذا ساءت عدة أمور معًا يخسر المشروع قيمته.`));
      if (on > 0) g.push(L2(`Upside: up to ${M(on)} if prices, demand and costs all move in your favour.`, `الجانب الإيجابي: حتى ${M(on)} إذا تحسنت الأسعار والطلب والتكاليف معًا.`));
      b.push(L2(`The spread between best and worst is ${M(on - pn)} — the wider it is, the riskier the project.`, `الفارق بين الأفضل والأسوأ ${M(on - pn)} — كلما اتسع زادت المخاطرة.`));
      out.chSC = { what: L2('NPV when all the adjustments in the table are applied at once.', 'صافي القيمة الحالية عند تطبيق كل تعديلات الجدول معًا.'), g, b };
    }
    return out;
  }
  function noteHtml(n) {
    if (!n) return '';
    const li = (cls, ic, s) => `<li class="${cls}">${icon(ic)}<span>${esc(s)}</span></li>`;
    return `<div class="chnote"><p><b>${esc(S.lang === 'ar' ? 'كيف تقرأه: ' : 'How to read it: ')}</b>${esc(n.what)}</p><ul>${n.g.map(s => li('good', 'ok', s)).join('')}${n.b.map(s => li('watch', 'warn', s)).join('')}</ul></div>`;
  }
/* app/16_results_tabs.js — Results tabs: tables, financing, locations, scenarios.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- results helpers added with the workspace redesign ---------- */
  const impCache = new Map();
  function improveFor(p) {
    const k = mcKey(p); if (impCache.has(k)) return impCache.get(k);
    let r = null; try { r = E.improve(p); } catch (e) { r = null; }
    if (impCache.size > 20) impCache.clear(); impCache.set(k, r); return r;
  }
  const pctAbs = v => Math.abs(v * 100) < 0.95 ? (Math.abs(v * 100)).toFixed(1) + '%' : Math.round(Math.abs(v * 100)) + '%';
  function improveLines(p, a) {
    const im = improveFor(p); if (!im) return [];
    if (im.status === 'attractive') return a && a.dec.status !== 'attractive' ? [] : [t('imp_already')];
    return im.levers.map(l => l.need == null ? t('imp_none_' + l.v) : t('imp_' + l.v, { x: pctAbs(l.need) }));
  }
  function vImprove(p, a) {
    if (isReadOnly() && !a) return '';
    const lines = improveLines(p, a); if (!lines.length) return '';
    const im = improveFor(p);
    return `<section class="card improve"><h2 class="h3">${icon('spark')} ${esc(t(im.status === 'attractive' ? 'imp_titleOk' : 'imp_title'))}</h2>
      <ul class="whylist">${lines.map(s => `<li>${esc(s)}</li>`).join('')}</ul><p class="small" style="margin:8px 0 0">${esc(t('imp_note'))}</p></section>`;
  }
  /* sector reference margins: Damodaran, "Margins by Sector (US)", data as of January 2026 (US-listed companies) */
  const BENCH = {
    manufacturing: ['Machinery', 19.62, 10.58], food: ['Food Processing', 15.25, 2.82], agriculture: ['Farming/Agriculture', 8.04, 3.91],
    fisheries: ['Farming/Agriculture', 8.04, 3.91], tourism: ['Hotel/Gaming', 24.45, 10.38], logistics: ['Trucking', 15.58, 3.79],
    mining: ['Metals & Mining', 29.36, 10.52], energy: ['Power', 35.33, 12.73], ict: ['Information Services', 17.28, 6.53],
    retail: ['Retail (General)', 10.11, 5.61], health: ['Hospitals/Healthcare Facilities', 15.80, 6.30], education: ['Education', 16.57, 8.79],
    realestate: ['Real Estate (Development)', 24.95, 7.01], services: ['Business & Consumer Services', 15.65, 7.03], other: ['Total Market (without financials)', 17.42, 8.56]
  };
  const BENCH_URL = 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/margin.html';
  function vBench(p, a) {
    const b = BENCH[p.info.sector] || BENCH.other, m = a.m;
    const mine = m.ebitdaMargin, net = m.profitMargin;
    const flag = (v, ref) => v == null ? '' : v * 100 > ref * 1.5 ? `<span class="chip borderline">${esc(t('bn_high'))}</span>` : v * 100 < ref * 0.5 ? `<span class="chip borderline">${esc(t('bn_low'))}</span>` : `<span class="chip attractive">${esc(t('bn_in'))}</span>`;
    return `<div class="sec-title"><h2>${esc(t('bn_title'))}</h2></div><section class="card">
      <div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('bn_title'))}"><table><thead><tr><th>${esc(t('metric'))}</th><th class="n">${esc(t('bn_you'))}</th><th class="n">${esc(t('bn_ref'))}</th><th><span class="sr">${esc(t('bn_assess'))}</span></th></tr></thead><tbody>
      <tr><td>${esc(t('k_margin_ebitda'))}</td><td class="n">${pctH(mine)}</td><td class="n">${N(b[1].toFixed(1) + '%')}</td><td>${flag(mine, b[1])}</td></tr>
      <tr><td>${esc(t('k_margin'))}</td><td class="n">${pctH(net)}</td><td class="n">${N(b[2].toFixed(1) + '%')}</td><td>${flag(net, b[2])}</td></tr></tbody></table></div>
      <p class="small" style="margin:10px 0 0">${esc(t('bn_note', { ind: b[0] }))} <a href="${BENCH_URL}" target="_blank" rel="noopener">${esc(t('bn_src'))}</a></p></section>`;
  }
  /* financing structures */
  function vFinancing(p, a) {
    const m = a.m;
    let fc = []; try { fc = E.financingCompare(p); } catch (e) { fc = []; }
    const row = (l, f) => `<tr><td>${esc(l)}</td>${fc.map(x => `<td class="n">${f(x)}</td>`).join('')}</tr>`;
    return `<div class="charts">${chartCard('chCX', t('ch_capex'), null)}${chartCard('chFS', t('ch_funding'), null)}</div>
      ${m.hasLoan ? `<div class="charts one">${chartCard('chDS', t('ch_debt'), null)}</div>` : `<div class="alert info">${icon('info')}<span>${esc(t('fs_noLoan'))}</span></div>`}
      <div class="sec-title"><h2>${esc(t('fs_title'))}</h2></div><section class="card">
      <p class="small" style="margin-top:0">${esc(t('fs_help'))}</p>
      <div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('fs_title'))}"><table><thead><tr><th>${esc(t('metric'))}</th>${fc.map(x => `<th class="n">${esc(t('fs_debt', { x: nf0.format(x.share) }))}${x.current ? ` <span class="badge src">${esc(t('fs_current'))}</span>` : ''}</th>`).join('')}</tr></thead><tbody>
      ${row(t('fs_loan'), x => money(x.loan, true))}${row(t('fs_equity'), x => money(x.equity, true))}
      ${row(t('k_eirr'), x => x.equityIrr == null ? esc(t('undefinedIrr')) : N(pFmt(x.equityIrr)))}${row(t('fs_enpv'), x => money(x.equityNpv, true))}
      ${row(t('k_dscrMin'), x => x.minDSCR == null ? '–' : numH(x.minDSCR, 2))}${row(t('fs_interest'), x => money(x.interest, true))}
      ${row(t('status'), x => chip(x.status))}</tbody></table></div>
      <p class="small" style="margin:10px 0 0">${esc(t('fs_note'))}</p></section>
      <div class="sec-title"><h2>${esc(t('t_debt'))}</h2></div><div class="card">${tableFor('debt', a)}</div>`;
  }
  /* location comparison: only user-entered differences, plus the zone exemption law */
  function vLocations(p, a) {
    const locs = Array.isArray(p.locations) ? p.locations : [];
    const ro = isReadOnly();
    const res = locs.map(l => { try { const q = E.locationVariant(p, l); const r = E.compute(q); return { r, dec: E.decide(r, E.adverseNpv(q)) }; } catch (e) { return null; } });
    const govOpts = g => GOVS.map(x => opt(x, t('gov_' + x), g)).join('');
    const wilOpts = (g, w) => [['', t('wilPick')]].concat((E.WILAYATS[g] || []).map(x => [x[0], x[S.lang === 'ar' ? 2 : 1]])).map(([v, l]) => opt(v, l, w)).join('');
    const zoneOpts = z => [['keep', t('lc_keep')], ['none', t('te_none')], ['zone10', t('te_zone10')], ['zone30', t('te_zone30')]].map(([v, l]) => opt(v, l, z || 'keep')).join('');
    const numIn = (i, k, lbl) => `<div class="field"><label for="lc_${i}_${k}">${esc(lbl)}</label><div class="inp"><input id="lc_${i}_${k}" type="number" step="1000" data-path="locations.${i}.${k}" data-kind="number" data-loc="1" value="${esc(locs[i][k] == null ? '' : locs[i][k])}"${ro ? ' disabled' : ''}><span>${OMR()}</span></div></div>`;
    const presetOpts = v => [['', t('lc_presetNone')]].concat(Object.keys(E.LOC_PRESETS).map(k => [k, t('lp_' + k)])).map(([k, l]) => opt(k, l, v || '')).join('');
    const vatOpts = v => [['keep', t('lc_keep')], ['zone', t('lc_vatZone')], ['mainland', t('lc_vatMain')]].map(([k, l]) => opt(k, l, v || 'keep')).join('');
    const cusOpts = v => [['keep', t('lc_keep')], ['exempt', t('lc_cusEx')], ['duty', t('lc_cusDuty')]].map(([k, l]) => opt(k, l, v || 'keep')).join('');
    const presetNote = l => { const P0 = l.preset && E.LOC_PRESETS[l.preset]; if (!P0) return '';
      const src = P0.src.filter(k => SOURCES[k]).map(k => `<a href="${SOURCES[k].url}" target="_blank" rel="noopener">${esc(SOURCES[k].label.split(' — ')[0].split(',')[0])}</a>`).join(' · ');
      return `<div class="alert info full" style="margin:0">${icon('info')}<span>${esc(t('lpn_' + l.preset))} ${esc(t('lpn_common'))}<br><span class="small">${esc(t('lpn_src'))}: ${src}</span></span></div>`; };
    const cards = locs.map((l, i) => `<div class="loc card"><div class="loc-head"><b>${esc(t('lc_option', { n: i + 1 }))}</b>${ro ? '' : `<button class="btn sm ghost danger" data-action="locDel" data-i="${i}">${esc(t('del'))}</button>`}</div>
      <div class="form">
        <div class="field full"><label for="lc_${i}_preset">${esc(t('lc_preset'))}</label><select id="lc_${i}_preset" data-path="locations.${i}.preset" data-rerender="1"${ro ? ' disabled' : ''}>${presetOpts(l.preset)}</select></div>
        ${presetNote(l)}
        <div class="field"><label for="lc_${i}_gov">${esc(t('f_governorate'))}</label><select id="lc_${i}_gov" data-path="locations.${i}.gov" data-rerender="1"${ro ? ' disabled' : ''}>${govOpts(l.gov)}</select></div>
        <div class="field"><label for="lc_${i}_wil">${esc(t('f_location'))}</label><select id="lc_${i}_wil" data-path="locations.${i}.wil" data-loc="1"${ro ? ' disabled' : ''}>${wilOpts(l.gov, l.wil)}</select></div>
        ${numIn(i, 'landDelta', t('lc_land'))}${numIn(i, 'rentDelta', t('lc_rent'))}${numIn(i, 'utilDelta', t('lc_util'))}
        <div class="field"><label for="lc_${i}_zone">${esc(t('f_taxExempt'))}</label><select id="lc_${i}_zone" data-path="locations.${i}.zone" data-loc="1"${ro ? ' disabled' : ''}>${zoneOpts(l.zone)}</select></div>
        <div class="field"><label for="lc_${i}_vat">${esc(t('lc_vat'))}</label><select id="lc_${i}_vat" data-path="locations.${i}.vat" data-loc="1"${ro ? ' disabled' : ''}>${vatOpts(l.vat)}</select></div>
        <div class="field"><label for="lc_${i}_customs">${esc(t('lc_customs'))}</label><select id="lc_${i}_customs" data-path="locations.${i}.customs" data-loc="1"${ro ? ' disabled' : ''}>${cusOpts(l.customs)}</select></div>
      </div></div>`).join('');
    const lcNote = () => { const all = [{ n: t('lc_current'), v: a.m.npv }].concat(res.map((x, i) => ({ n: locs[i].preset ? t('lp_' + locs[i].preset).split(' (')[0] : t('lc_option', { n: i + 1 }), v: x ? x.r.metrics.npv : null }))).filter(x => x.v != null);
      const best = all.reduce((b, x) => x.v > b.v ? x : b, all[0]); const g = [], b = [];
      if (best && best.v > a.m.npv) g.push(t('lc_best', { n: best.n, d: moneyTxt(best.v - a.m.npv) })); else g.push(t('lc_bestCur'));
      if (all.every(x => x.v < 0)) b.push(t('lc_allNeg'));
      return { what: t('ch_locNote'), g, b }; };
    const tbl = locs.length ? `<div class="charts one">${chartCard('chLC', t('ch_loc'), lcNote())}</div><div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('lc_title'))}"><table><thead><tr><th>${esc(t('metric'))}</th><th class="n">${esc(t('lc_current'))}<br><span class="small">${esc(E.wilayatName(p.info.governorate, p.info.location, S.lang) || t('gov_' + p.info.governorate))}</span></th>${locs.map((l, i) => `<th class="n">${esc(t('lc_option', { n: i + 1 }))}<br><span class="small">${esc(E.wilayatName(l.gov, l.wil, S.lang) || t('gov_' + (l.gov || p.info.governorate)))}</span></th>`).join('')}</tr></thead><tbody>
      <tr><td>${esc(t('k_npv'))}</td><td class="n">${money(a.m.npv, true)}</td>${res.map(x => `<td class="n">${x ? money(x.r.metrics.npv, true) : '–'}</td>`).join('')}</tr>
      <tr><td>${esc(t('k_irr'))}</td><td class="n">${irrH(a.m.irr)}</td>${res.map(x => `<td class="n">${x ? irrH(x.r.metrics.irr) : '–'}</td>`).join('')}</tr>
      <tr><td>${esc(t('k_initial'))}</td><td class="n">${money(a.m.initialInvestment, true)}</td>${res.map(x => `<td class="n">${x ? money(x.r.metrics.initialInvestment, true) : '–'}</td>`).join('')}</tr>
      <tr><td>${esc(t('status'))}</td><td class="n">${chip(a.dec.status)}</td>${res.map(x => `<td class="n">${x ? chip(x.dec.status) : '–'}</td>`).join('')}</tr></tbody></table></div>` : '';
    return `<div class="sec-title"><h2>${esc(t('lc_title'))}</h2>${ro ? '' : `<span class="row" style="gap:8px">${locs.length >= 4 ? '' : `<button class="btn sm" data-action="locAdd">${esc(t('lc_add'))}</button>`}<button class="btn sm ghost" data-action="locPresets">${esc(t('lc_presetAll'))}</button></span>`}</div>
      <section class="card"><p class="small" style="margin-top:0">${esc(t('lc_help'))}</p>${tbl}</section>${cards ? `<div class="locs">${cards}</div>` : ''}${locScoreBox(p)}`;
  }
  const SITE_FACTS = { sez: ['zoneVat', 'zoneOmanisation', 'zonesLaw', 'landZones'], fz: ['zoneVat', 'zonesLaw', 'landZones'], madayn: ['landMadayn', 'madaynIncent'], econCity: ['zonesLaw'], mainland: [] };
  function locOptions(p) {
    const LS = p.locScore || {}; const locs = Array.isArray(p.locations) ? p.locations : [];
    return [{ label: t('lc_current'), sub: E.wilayatName(p.info.governorate, p.info.location, S.lang) || t('gov_' + p.info.governorate), site: LS.currentSite || '', scores: LS.current || {}, base: 'locScore.current', sitePath: 'locScore.currentSite' }]
      .concat(locs.map((l, i) => ({ label: t('lc_option', { n: i + 1 }), sub: t('gov_' + l.gov), site: l.site || '', scores: l.scores || {}, base: `locations.${i}.scores`, sitePath: `locations.${i}.site` })));
  }
  function lsFoot(p) {
    const W = (p.locScore || {}).weights || {}; const ops = locOptions(p).map(o => Object.assign(o, E.locScore(W, o.scores)));
    const ranked = ops.filter(o => o.enough && o.score != null).sort((x, y) => y.score - x.score);
    return `<tr class="strong"><td colspan="2">${esc(t('ls_score'))}</td>${ops.map(o => `<td class="n">${o.score == null ? '–' : `<b dir="ltr">${o.score.toFixed(2)} / 5</b>`}${o.score != null && !o.enough ? `<div class="small">${esc(t('ls_notEnough'))}</div>` : ''}</td>`).join('')}</tr>
      <tr><td colspan="2">${esc(t('ls_coverage'))}</td>${ops.map(o => `<td class="n" dir="ltr">${Math.round(o.coverage * 100)}%</td>`).join('')}</tr>
      <tr><td colspan="2">${esc(t('ls_rank'))}</td>${ops.map(o => { const r = ranked.indexOf(o); return `<td class="n">${r >= 0 ? N(String(r + 1)) : '–'}</td>`; }).join('')}</tr>`;
  }
  function locScoreBox(p) {
    const ro = isReadOnly(); const W = (p.locScore || {}).weights || {}; const ops = locOptions(p);
    const sel = (path, val, opts, aria) => `<select data-path="${path}" data-kind="text" data-lsc="1" aria-label="${esc(aria)}"${ro ? ' disabled' : ''}>${opts.map(([v, l]) => opt(v, l, val == null ? '' : String(val))).join('')}</select>`;
    const scoreOpts = [['', '—'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']];
    const wOpts = [0, 1, 2, 3, 4, 5].map(v => [String(v), String(v)]);
    const siteOpts = [['', t('ls_sitePick')]].concat(Object.keys(E.LOC_SITES).map(k => [k, t('site_' + k)]));
    const facts = o => { const reg = o.site ? E.LOC_SITES[o.site].regime : null; const ids = reg ? SITE_FACTS[reg] : [];
      return ids.length ? `<ul class="lsfacts">${ids.map(id => { const d = E.OMAN_DATA.find(x => x.id === id); return `<li>${esc(L2(d.text))} <a href="${esc(safeUrl(d.url))}" target="_blank" rel="noopener" class="small">${esc(t('ls_src'))}</a></li>`; }).join('')}</ul>` : (o.site ? `<span class="small">${esc(t('ls_noFacts'))}</span>` : ''); };
    const head = ops.map(o => `<th class="n"><div>${esc(o.label)}</div><div class="small">${esc(o.sub)}</div><label class="sr" for="site_${esc(o.sitePath)}">${esc(t('ls_site'))}</label><select id="site_${esc(o.sitePath)}" data-path="${o.sitePath}" data-kind="text" data-rerender="1"${ro ? ' disabled' : ''}>${siteOpts.map(([v, l]) => opt(v, l, o.site)).join('')}</select></th>`).join('');
    const rows = E.LOC_CRITERIA.map(c => `<tr><td><b>${esc(t('lcr_' + c))}</b><div class="small">${esc(t('lch_' + c))}</div></td><td>${sel('locScore.weights.' + c, W[c] == null || W[c] === '' ? '1' : W[c], wOpts, t('ls_weight') + ' — ' + t('lcr_' + c))}</td>
      ${ops.map(o => `<td class="n">${sel(o.base + '.' + c, o.scores[c] == null ? '' : o.scores[c], scoreOpts, o.label + ' — ' + t('lcr_' + c))}</td>`).join('')}</tr>`).join('');
    return `<div class="sec-title"><h2>${esc(t('ls_title'))}</h2></div><section class="card"><p class="small" style="margin-top:0">${esc(t('ls_help'))}</p>
      <div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('ls_title'))}"><table class="opex lstable"><thead><tr><th>${esc(t('ls_criterion'))}</th><th>${esc(t('ls_weight'))}</th>${head}</tr></thead>
      <tbody>${rows}</tbody><tfoot id="lsFoot">${lsFoot(p)}</tfoot></table></div>
      <h3 class="h4">${esc(t('ls_facts'))}</h3><div class="lsfactsgrid">${ops.map(o => `<div><b>${esc(o.label)}</b>${o.site ? ` — ${esc(t('site_' + o.site))}` : ''}${facts(o)}</div>`).join('')}</div>
      <p class="small">${esc(t('ls_note'))}</p>${ops.length < 2 && !ro ? `<p class="small">${esc(t('ls_addHint'))}</p>` : ''}</section>`;
  }
  /* report builder */
  const REPORT_SECS = ['why', 'market', 'inputs', 'charts', 'scenarios', 'risk', 'liquidity', 'tables', 'impact', 'assumptions'];
  function vReportBuilder(p) {
    const ro = isReadOnly(); const secs = Object.assign({}, ...REPORT_SECS.map(k => ({ [k]: true })), (p.report && p.report.sections) || {});
    return `<section class="card"><h2 class="h3">${esc(t('rb_title'))}</h2><p class="small" style="margin-top:0">${esc(t('rb_help'))}</p>
      <div class="rb-grid">${REPORT_SECS.map(k => `<label class="check"><input type="checkbox" data-path="report.sections.${k}" data-rb="1"${secs[k] ? ' checked' : ''}${ro ? ' disabled' : ''}> ${esc(t('rb_' + k))}</label>`).join('')}</div>
      <div class="btns" style="margin-top:14px"><button class="btn navy" data-action="pdf" data-lang="en" lang="en">${esc(t('rp_pdfEn'))}</button><button class="btn navy" data-action="pdf" data-lang="ar" lang="ar">${esc(t('rp_pdfAr'))}</button><button class="btn" data-action="summaryPdf">${esc(t('exportSummary'))}</button><button class="btn" data-action="xlsx">${esc(t('exportXlsx'))}</button><button class="btn pri" data-action="pack" title="${esc(t('packHelp'))}">${esc(t('packBtn'))}</button></div>
      <p class="small" style="margin:10px 0 0">${esc(t('rb_note'))}</p></section>`;
  }
  /* versions: local snapshots per project */
  const VKEY = id => 'ofc.ver.' + id;
  function versionsOf(id) { try { const v = JSON.parse(lsGet(VKEY(id)) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function snapshot(p, label, force) {
    if (!p || isReadOnly()) return false;
    const list = versionsOf(p.id); const data = JSON.parse(JSON.stringify(p)); delete data.share;
    const key = mcKey(data);
    if (!force && list.length && list[0].key === key) return false;
    let a = null; try { a = analysis(p); } catch (e) { }
    list.unshift({ at: new Date().toISOString(), label: label || '', key, npv: a ? a.m.npv : null, status: a && a.val.ok ? a.dec.status : 'invalid', data });
    while (list.length > 20) list.pop();
    lsSet(VKEY(p.id), JSON.stringify(list)); return true;
  }
  function openVersions() {
    const p = cur(); if (!p) return;
    const list = versionsOf(p.id);
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    const rows = list.map((v, i) => `<tr><td>${N(esc(new Date(v.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })))}${v.label ? ` <span class="small">${esc(v.label)}</span>` : ''}</td><td>${v.status === 'invalid' ? '–' : chip(v.status)}</td><td class="n">${v.npv == null ? '–' : money(v.npv, true)}</td><td>${i === 0 && v.key === mcKey(Object.assign({}, p, { share: undefined })) ? `<span class="small">${esc(t('vr_currentV'))}</span>` : `<button class="btn sm" data-v="${i}">${esc(t('vr_restore'))}</button>`}</td></tr>`).join('');
    bg.innerHTML = `<div class="modal wide" role="dialog" aria-modal="true" aria-labelledby="verTitle"><h3 id="verTitle">${esc(t('vr_title'))}</h3><p class="small">${esc(t('vr_help'))}</p>
      ${list.length ? `<div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('vr_title'))}"><table><thead><tr><th>${esc(t('vr_when'))}</th><th>${esc(t('status'))}</th><th class="n">NPV</th><th><span class="sr">${esc(t('remove'))}</span></th></tr></thead><tbody>${rows}</tbody></table></div>` : `<div class="empty small">${esc(t('vr_none'))}</div>`}
      <div class="btns" style="justify-content:space-between;margin-top:16px"><button class="btn" data-vs="1">${esc(t('vr_save'))}</button><button class="btn pri" data-m="c">${esc(t('close'))}</button></div></div>`;
    bg.addEventListener('click', ev => {
      if (ev.target === bg || ev.target.closest('[data-m=c]')) { bg.remove(); return; }
      if (ev.target.closest('[data-vs]')) { snapshot(p, t('vr_manual'), true); bg.remove(); toast(t('vr_saved')); openVersions(); return; }
      const rb = ev.target.closest('[data-v]'); if (!rb) return;
      const v = list[+rb.dataset.v]; if (!v) return;
      bg.remove();
      modal(t('vr_restore'), t('vr_confirm', { d: new Date(v.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) }), t('vr_restore'), () => {
        snapshot(p, t('vr_beforeRestore'), true);
        const i = S.projects.findIndex(x => x.id === p.id); if (i < 0) return;
        const restored = E.normalize(Object.assign(E.sanitizeData(v.data) || {}, { id: p.id, share: p.share, createdAt: p.createdAt }));
        S.projects[i] = restored; touch(restored); cache.clear(); render(); toast(t('vr_restored'));
      });
    });
    dialogKeys(bg);
    document.body.appendChild(bg); const f = bg.querySelector('button'); if (f) f.focus();
  }
  /* refresh only the results panel while the input drawer stays open */
  function refreshResults() {
    if (S.view !== 'results' || !cur()) return;
    const m = document.getElementById('main'); const dr = m.querySelector('.drawer'); const y = window.scrollY;
    S._noDrawer = true; let html; try { html = vResults(); } finally { S._noDrawer = false; }
    destroyCharts();
    [...m.children].forEach(c => { if (c !== dr) c.remove(); });
    const tmp = document.createElement('div'); tmp.innerHTML = html;
    const frag = document.createDocumentFragment(); [...tmp.childNodes].forEach(n => frag.appendChild(n));
    if (dr) m.insertBefore(frag, dr); else m.appendChild(frag);
    if (dr) updateLive();
    afterResults(); window.scrollTo({ top: y });
  }
  function afterResults() { drawResultCharts(); updateWhatIf(); drawCash(); renderRisk(); renderAI(); const ro = document.getElementById('revOut'); if (ro && ro.dataset.metric) setTimeout(() => { const p = cur(); const r2 = document.getElementById('revOut'); if (p && r2 && r2.dataset.metric) { r2.innerHTML = revOut(p, { metric: r2.dataset.metric, value: r2.dataset.value }); delete r2.dataset.metric; } }, 30); }
  async function chartPng(id, name) {
    const ch = S.charts[id]; if (!ch) return;
    const url = ch.toBase64Image('image/png', 1);
    const bin = atob(url.split(',')[1]); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    await saveFile(fileBase(cur()) + '_' + (name || id).replace(/[^\w؀-ۿ -]+/g, '').trim().replace(/\s+/g, '_').slice(0, 40) + '.png', new Blob([u8], { type: 'image/png' }), 'image/png');
  }
  function shareButton(p) {
    if (S.cloud.status !== 'on') return '';
    const on = p.share && p.share.enabled;
    return `<button class="btn ${on ? 'ghost' : ''}" data-action="share" title="${esc(t('shareHelp'))}">${esc(on ? t('unshareBtn') : t('shareBtn'))}</button>`;
  }
  function vScenarios(a, note) {
    const p = cur(); const sc = a.sc;
    const cols = [['optimistic', sc.optimistic], ['base', sc.base], ['pessimistic', sc.pessimistic]];
    const row = (label, f) => `<tr><td>${esc(label)}</td>${cols.map(([, r]) => `<td class="n">${f(r.metrics)}</td>`).join('')}</tr>`;
    const scLbl = k => { const x = p.scenarios && p.scenarios[k]; return x && x.ai && x.label ? `<br><span class="small">${esc(t('aiScenLabel', { n: x.label }))}</span>` : ''; };
    const inRow = (k, label) => `<tr><td>${esc(label)}</td><td class="n scen-in"><input type="number" step="any" aria-label="${esc(t('sc_optimistic') + ' — ' + label)}" data-path="scenarios.optimistic.${k}" data-kind="number" data-scen="1" value="${esc(p.scenarios.optimistic[k])}"> ${k === 'rate' ? 'pp' : k === 'delay' ? YRS() : '%'}</td><td class="n">0</td><td class="n scen-in"><input type="number" step="any" aria-label="${esc(t('sc_pessimistic') + ' — ' + label)}" data-path="scenarios.pessimistic.${k}" data-kind="number" data-scen="1" value="${esc(p.scenarios.pessimistic[k])}"> ${k === 'rate' ? 'pp' : k === 'delay' ? YRS() : '%'}</td></tr>`;
    return `<div class="sec-title"><h2>${esc(t('scenarios'))}${gl('scenario')}</h2></div>
    <div class="card scen"><div class="scen-t"><div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('ch_scen'))}"><table><thead><tr><th>${esc(t('metric'))}</th><th class="n">${esc(t('sc_optimistic'))}${scLbl('optimistic')}</th><th class="n">${esc(t('sc_base'))}</th><th class="n">${esc(t('sc_pessimistic'))}${scLbl('pessimistic')}</th></tr></thead><tbody>
      ${row(t('k_npv'), m => money(m.npv, true))}${row(t('k_irr'), m => irrH(m.irr))}${row(t('k_eirr'), m => m.hasLoan ? irrH(m.equityIrr) : '–')}
      ${row(t('k_pb'), m => yrsH(m.paybackSimple))}${row(t('k_np'), m => money(m.netProfit, true))}${row(S.lang === 'ar' ? 'أدنى DSCR' : 'DSCR min', m => m.hasLoan ? numH(m.minDSCR, 2) : '–')}
      <tr><td colspan="4" class="small" style="background:var(--bg2)">${esc(t('scenEditHelp'))}</td></tr>
      ${inRow('price', t('v_price'))}${inRow('volume', t('v_volume'))}${inRow('capex', t('v_capex'))}${inRow('opex', t('v_opex'))}${inRow('rate', t('v_rate'))}${inRow('delay', t('v_delay'))}
    </tbody></table></div></div>
    <div class="scen-c"><h3>${esc(t('ch_scen'))} — NPV</h3><div class="chart-box"><canvas id="chSC" role="img" aria-label="${esc(t('ch_scen'))}"></canvas></div>${noteHtml(note)}</div></div>`;
  }
  function vDelay(a) {
    const d = a.sens && a.sens.delay; if (!d) return '';
    const hasLoan = a.m.hasLoan;
    return `<div class="sec-title"><h2>${esc(t('dl_title'))}</h2></div><section class="card"><p class="small" style="margin-top:0">${esc(t('dl_help'))}</p>
      <div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('dl_title'))}"><table><thead><tr><th>${esc(t('v_delay'))}</th>${d.map(x => `<th class="n">${x.step ? N('+' + x.step) + ' ' + esc(S.lang === 'ar' ? 'سنة' : x.step === 1 ? 'yr' : 'yrs') : esc(t('sc_base'))}</th>`).join('')}</tr></thead><tbody>
      <tr><td>${esc(t('k_npv'))}</td>${d.map(x => `<td class="n">${money(x.npv, true)}</td>`).join('')}</tr>
      <tr><td>${esc(t('k_irr'))}</td>${d.map(x => `<td class="n">${x.irr == null ? '–' : N(pctTxt(x.irr))}</td>`).join('')}</tr>
      ${hasLoan ? `<tr><td>${esc(t('k_eirr'))}</td>${d.map(x => `<td class="n">${x.equityIrr == null ? '–' : N(pctTxt(x.equityIrr))}</td>`).join('')}</tr>
      <tr><td>${esc(t('k_dscrMin'))}</td>${d.map(x => `<td class="n">${x.minDSCR == null ? '–' : N(nf2.format(x.minDSCR))}</td>`).join('')}</tr>` : ''}
      </tbody></table></div></section>`;
  }
  function vWhatIf() {
    const W = S.whatIf;
    const sl = (k, min, max, stp, unit) => `<div><label for="wi_${k}"><span>${esc(t('v_' + k))}</span><b class="num" dir="ltr" id="wiv_${k}">${W[k] > 0 ? '+' : ''}${W[k]}${unit}</b></label><input type="range" id="wi_${k}" min="${min}" max="${max}" step="${stp}" value="${W[k]}" data-wi="${k}"></div>`;
    return `<div class="sec-title"><h2>${esc(t('whatIf'))}</h2><button class="btn sm" data-action="wiReset">${esc(t('reset'))}</button></div>
    <div class="card"><p class="small" style="margin-top:0">${esc(t('whatIfHelp'))} ${esc(t('rateNote'))}</p>
      <div class="wi">${sl('price', -50, 50, 1, '%')}${sl('volume', -50, 50, 1, '%')}${sl('capex', -50, 50, 1, '%')}${sl('opex', -50, 50, 1, '%')}${sl('utilization', -50, 50, 1, '%')}${sl('rate', -5, 5, 0.25, ' pp')}${sl('delay', 0, 3, 1, ' ' + YRS())}</div>
      <div class="wi-out" id="wiOut"></div></div>`;
  }
  function updateWhatIf() {
    const p = cur(); const out = document.getElementById('wiOut'); if (!p || !out) return;
    const W = S.whatIf;
    const adj = { price: W.price / 100, volume: W.volume / 100, capex: W.capex / 100, opex: W.opex / 100, utilization: W.utilization / 100, rate: W.rate / 100, delay: W.delay || 0 };
    const b = analysis(p).m, rr = E.compute(p, adj), m = rr.metrics;
    const dec = E.decide(rr, null);
    const delta = (x, y, fmt) => { if (x == null || y == null) return ''; const d = x - y; if (Math.abs(d) < 1e-9) return ''; return `<i class="${d > 0 ? 'up' : 'down'}" dir="ltr">${d > 0 ? '▲' : '▼'} ${fmt(Math.abs(d))}</i>`; };
    out.innerHTML = `
      <div>${esc(t('k_npv'))}<b>${money(m.npv, true)}</b>${delta(m.npv, b.npv, v => moneyTxt(v, true))}</div>
      <div>${esc(t('k_irr'))}<b>${irrH(m.irr)}</b>${delta(m.irr.value, b.irr.value, v => (v * 100).toFixed(1) + ' pp')}</div>
      <div>${esc(t('k_eirr'))}<b>${m.hasLoan ? irrH(m.equityIrr) : '–'}</b>${m.hasLoan ? delta(m.equityIrr.value, b.equityIrr.value, v => (v * 100).toFixed(1) + ' pp') : ''}</div>
      <div>${esc(t('k_pb'))}<b>${yrsH(m.paybackSimple)}</b></div>
      <div>${esc(t('k_dscrMin'))}<b>${m.hasLoan ? numH(m.minDSCR, 2) : '–'}</b></div>
      <div>${esc(t('k_np'))}<b>${money(m.netProfit, true)}</b>${delta(m.netProfit, b.netProfit, v => moneyTxt(v, true))}</div>
      <div>${esc(t('status'))}<b style="font-size:13px;margin-top:4px">${chip(dec.status)}</b></div>`;
    for (const k in W) { const el = document.getElementById('wiv_' + k); if (el) el.textContent = (W[k] > 0 ? '+' : '') + W[k] + (k === 'rate' ? ' pp' : k === 'delay' ? ' ' + YRS() : '%'); }
  }

/* app/17_risk.js — Risk tab: stress test, heatmap, reverse feasibility, Monte Carlo.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- risk simulation ---------- */
  const RK_UNIT = k => { const u = E.RISK_DRIVERS[k][0]; return u === 'yr' ? YRS() : u === 'pp' ? 'pp' : '%'; };
  /* ---------- stress test: each driver alone and combined adverse scenarios ---------- */
  function vStress(p) {
    const ST = Object.assign({}, E.STRESS_DEFAULT, p.stress || {}); const sz = Object.assign({}, E.STRESS_DEFAULT.sizes, ST.sizes || {}); const ro = isReadOnly();
    const rows = Object.keys(E.RISK_DRIVERS).map(k => `<tr><td>${esc(t('rd_' + k))}<div class="small">${esc(t('rdh_' + k))}</div></td><td><div class="inp" style="max-width:130px"><input type="number" step="any" data-path="stress.sizes.${k}" data-kind="number" data-sec="stress" aria-label="${esc(t('rd_' + k) + ' — ' + t('st_size'))}" value="${esc(sz[k])}"${ro ? ' disabled' : ''}><span>${esc(RK_UNIT(k))}</span></div></td></tr>`).join('');
    return `<div class="sec-title" id="stressSec"><h2>${esc(t('st_title'))}</h2></div><section class="card"><p class="small" style="margin-top:0">${esc(t('st_help'))}</p>
      <div class="grid g2"><div><div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('st_sizes'))}"><table class="opex"><thead><tr><th>${esc(t('st_driver'))}</th><th>${esc(t('st_size'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
        <div class="form" style="margin-top:10px">${fld('risk.fxCapex', { label: 'st_fxCapex', unit: '%', min: 0, max: 100, sec: 'stress', help: 'st_fxHelp' })}${fld('risk.fxOpex', { label: 'st_fxOpex', unit: '%', min: 0, max: 100, sec: 'stress' })}</div></div>
      <div id="stressOut">${stressOut(p)}</div></div>
      <details class="adv"><summary>${esc(t('st_editCombos'))}</summary>${(ST.combos || []).map((c, i) => `<fieldset class="combo"><legend>${esc(c.name || t('sc_' + c.id) || t('st_combo', { n: i + 1 }))}</legend><div class="checks">${Object.keys(E.RISK_DRIVERS).map(k => `<label class="check"><input type="checkbox" data-action="comboToggle" data-i="${i}" data-k="${k}"${(c.drivers || []).includes(k) ? ' checked' : ''}${ro ? ' disabled' : ''}> ${esc(t('rd_' + k))}</label>`).join('')}</div></fieldset>`).join('')}</details></section>`;
  }
  function stressOut(p) {
    let st; try { st = E.stressTest(p); } catch (e) { return ''; }
    const M0 = v => money(v, true); const P0 = v => v == null ? '–' : N(pctTxt(v));
    const one = st.single.slice(0, 8).map(r => `<tr><td>${esc(t('rd_' + r.k))} <span class="small" dir="ltr">(${r.size > 0 && r.k !== 'delay' ? '+' : ''}${r.size} ${esc(RK_UNIT(r.k))})</span></td><td class="n">${M0(r.dNpv)}</td><td class="n">${r.npv < 0 ? `<span class="chip unattractive">${icon('bad')}${M0(r.npv)}</span>` : M0(r.npv)}</td></tr>`).join('');
    const combos = st.combos.map(c => `<tr><td><b>${esc(c.name || t('sc_' + c.id))}</b><div class="small">${esc(c.drivers.map(k => t('rd_' + k)).join(', '))}</div></td><td class="n">${c.npv < 0 ? `<span class="chip unattractive">${icon('bad')}${M0(c.npv)}</span>` : M0(c.npv)}</td><td class="n">${P0(c.irr)}</td><td class="n">${c.minDSCR == null ? '–' : `${N(nf2.format(c.minDSCR))}${c.dscrFail ? ' ⚠' : ''}`}</td><td class="n">${c.gap > 1 ? M0(c.gap) : '–'}</td></tr>`).join('');
    return `<h3 class="h4" style="margin-top:0">${esc(t('st_single'))}</h3><div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('st_single'))}"><table><thead><tr><th>${esc(t('st_driver'))}</th><th class="n">${esc(t('st_dNpv'))}</th><th class="n">${esc(t('k_npv'))}</th></tr></thead><tbody>${one}</tbody></table></div>
      <h3 class="h4">${esc(t('st_combined'))}</h3><div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('st_combined'))}"><table><thead><tr><th>${esc(t('st_scenario'))}</th><th class="n">${esc(t('k_npv'))}</th><th class="n">${esc(t('k_irr'))}</th><th class="n">${esc(t('k_dscrMin'))}</th><th class="n">${esc(t('c_gap'))}</th></tr></thead><tbody>${combos}</tbody></table></div>
      <p class="small">${esc(t('st_note'))}</p>`;
  }
  /* ---------- two-variable sensitivity heatmap ---------- */
  function vGrid(p) {
    const U = p.riskUi || {}; const pair = U.pair || 'priceVolume', metric = U.metric || 'npv';
    return `<div class="sec-title" id="gridSec"><h2>${esc(t('g2_title'))}</h2></div><section class="card"><p class="small" style="margin-top:0">${esc(t('g2_help'))}</p>
      <div class="form" style="grid-template-columns:repeat(2,minmax(0,280px))">
        <div class="field"><label for="g2pair">${esc(t('g2_pair'))}</label><select id="g2pair" data-path="riskUi.pair" data-kind="text" data-sec="grid">${Object.keys(E.GRID_PAIRS).map(k => opt(k, t('gp_' + k), pair)).join('')}</select></div>
        <div class="field"><label for="g2metric">${esc(t('g2_metric'))}</label><select id="g2metric" data-path="riskUi.metric" data-kind="text" data-sec="grid">${['npv', 'irr', 'eirr', 'dscr'].map(k => opt(k, t('gm_' + k), metric)).join('')}</select></div></div>
      <div id="gridOut">${gridOut(p)}</div></section>`;
  }
  function gridOut(p) {
    const U = p.riskUi || {}; let g; try { g = E.grid2(p, U.pair || 'priceVolume', U.metric || 'npv'); } catch (e) { return ''; }
    const lab = (k, v) => k === 'delay' ? (v ? '+' + v + ' ' + YRS() : '0') : k === 'debt' ? v + '%' : k === 'rate' ? (v > 0 ? '+' : '') + v + ' pp' : (v > 0 ? '+' : '') + v + '%';
    const fmt = v => v == null ? '–' : g.metric === 'npv' ? moneyTxt(v, true) : g.metric === 'dscr' ? nf2.format(v) : pctTxt(v);
    const sym = { good: '✓', mid: '~', bad: '✕', na: '' };
    return `<div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('g2_title'))}"><table class="heat"><thead><tr><th class="corner"><span class="small">${esc(t('g2_rows', { y: t('gv_' + g.vy), x: t('gv_' + g.vx) }))}</span></th>${g.xs.map(x => `<th class="n" dir="ltr">${esc(lab(g.vx, x))}</th>`).join('')}</tr></thead>
      <tbody>${g.cells.map((row, j) => `<tr><th class="n" dir="ltr">${esc(lab(g.vy, g.ys[j]))}</th>${row.map(c => `<td class="hc ${c.band}${g.vx !== 'debt' && g.vy !== 'debt' && c.x === 0 && c.y === 0 ? ' base' : ''}" title="${esc(t('gb_' + c.band))}"><span dir="ltr">${esc(fmt(c.val))}</span><i aria-hidden="true">${sym[c.band]}</i></td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="evleg small heatleg"><span><i class="hc good"></i>✓ ${esc(t('gb_good'))}</span><span><i class="hc mid"></i>~ ${esc(t('gb_mid'))}</span><span><i class="hc bad"></i>✕ ${esc(t('gb_bad'))}</span></div>
      <p class="small">${esc(t('g2_bands_' + g.metric))}${g.vx === 'volume' || g.vy === 'volume' ? ' ' + esc(t('g2_capNote')) : ''}</p>`;
  }
  /* ---------- reverse feasibility ---------- */
  function vReverse(p) {
    const U = p.riskUi || {}; const metric = U.revMetric || 'npv'; const val = U.revValue == null || U.revValue === '' ? (metric === 'npv' ? 0 : metric === 'payback' ? 7 : metric === 'dscr' ? num(p.fin.minDSCR) : metric === 'eirr' ? num(p.fin.equityReturn) : num(p.fin.discountRate)) : U.revValue;
    return `<div class="sec-title" id="revSec"><h2>${esc(t('rv_title'))}</h2></div><section class="card"><p class="small" style="margin-top:0">${esc(t('rv_help'))}</p>
      <div class="form" style="grid-template-columns:repeat(2,minmax(0,280px))">
        <div class="field"><label for="rvMetric">${esc(t('rv_target'))}</label><select id="rvMetric" data-path="riskUi.revMetric" data-kind="text" data-sec="rev">${['npv', 'irr', 'eirr', 'payback', 'dscr'].map(k => opt(k, t('rt2_' + k), metric)).join('')}</select></div>
        <div class="field"><label for="rvValue">${esc(t('rv_value'))}</label><div class="inp"><input id="rvValue" type="number" step="any" data-path="riskUi.revValue" data-kind="number" data-sec="rev" value="${esc(val)}"><span>${esc(metric === 'npv' ? OMR() : metric === 'payback' ? YRS() : metric === 'dscr' ? '×' : '%')}</span></div></div></div>
      <div id="revOut" data-metric="${esc(metric)}" data-value="${esc(val)}"><p class="small">${esc(t('rv_calc'))}</p></div></section>`;
  }
  function revOut(p, tg) {
    let rv; try { rv = E.reverse(p, tg); } catch (e) { return ''; } const c = rv.ctx; const P1 = x => (x > 0 ? '+' : '') + (x * 100).toFixed(1) + '%';
    const B = v => `<bdi>${esc(v)}</bdi>`;
    const absOf = (k, x) => {
      switch (k) {
        case 'price': return c.prices.map(pr => B(moneyTxt(pr * (1 + x)))).join(' / ');
        case 'volume': return esc(t('rv_salesAbs', { v: '\u0001' })).replace('\u0001', B(moneyTxt(c.revenue * (1 + x), true)));
        case 'utilization': return B(nf1.format(c.baseUtil * (1 + x)) + '%');
        case 'capex': return B(moneyTxt(c.fixedInvestment * (1 + x), true));
        case 'opex': return B(moneyTxt(c.opex * (1 + x), true)) + ' / ' + esc(t('perYr'));
        case 'material': return B(P1(x));
        case 'rate': return B(((c.avgRate + x) * 100).toFixed(2) + '%');
        case 'delay': return B(String(x)) + ' ' + esc(YRS());
        case 'grant': return B(moneyTxt(x, true));
      } return '';
    };
    const rows = E.REV_VARS.map(k => { const r = rv.res[k]; let txt;
      if (r.status === 'ok') txt = `<b>${absOf(k, r.x)}</b>${['price', 'volume', 'utilization', 'capex', 'opex', 'rate'].includes(k) ? ` <span class="small" dir="ltr">(${esc(k === 'rate' ? (r.x >= 0 ? '+' : '') + (r.x * 100).toFixed(2) + ' pp' : P1(r.x))})</span>` : ''}`;
      else txt = `<span class="small">${esc(t(k === 'grant' && r.status === 'always' ? 'rvs_noGrant' : 'rvs_' + r.status))}</span>`;
      return `<tr><td>${esc(t('rv_' + k))}</td><td>${txt}</td></tr>`; }).join('');
    return `<p class="small"><b>${esc(t(c.metNow ? 'rv_metNow' : 'rv_notMetNow'))}</b></p><div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('rv_title'))}"><table><thead><tr><th>${esc(t('rv_var'))}</th><th>${esc(t('rv_req'))}</th></tr></thead><tbody>${rows}</tbody></table></div><p class="small">${esc(t('rv_note'))}</p>`;
  }
  const MC_DISTS = ['tri', 'uniform', 'normal', 'lognormal', 'empirical'];
  function vRisk() {
    const p = cur(); const R = p.risk; if (!R.vars) R.vars = E.riskVars(p); if (!Array.isArray(R.corr)) R.corr = [];
    const runs = num(R.runs, 1000);
    return `<div class="sec-title" id="riskSec"><h2>${esc(t('riskTitle'))}${gl('montecarlo')}</h2></div>
    <div class="card"><p class="small" style="margin-top:0">${esc(t('mc_help'))}</p>
      <div id="mcSet">${mcSetHtml(p)}</div>
      <div class="btns" style="margin-top:12px;align-items:flex-end;flex-wrap:wrap;gap:10px">
        <div class="field" style="margin:0"><label for="mcRuns">${esc(t('riskRuns'))}</label><input id="mcRuns" type="number" min="100" max="10000" step="100" style="width:110px" data-path="risk.runs" data-kind="number" data-sec="risk" value="${esc(runs)}"${isReadOnly() ? ' disabled' : ''}></div>
        <div class="field" style="margin:0"><label for="mcSeed">${esc(t('mc_seed'))}</label><input id="mcSeed" type="number" step="1" style="width:110px" data-path="risk.seed" data-kind="number" data-sec="risk" value="${esc(num(R.seed, 7))}"${isReadOnly() ? ' disabled' : ''}></div>
        <button class="btn pri" data-action="mcRun" id="mcBtn">${esc(t('riskRun'))}</button><span class="small" id="mcProg" role="status" aria-live="polite"></span></div>
      <div id="mcMsg"></div>
      <div id="mcOut"></div>
      <div class="charts" id="mcCharts"><div class="card"><h3 class="h3">${esc(t('riskHist'))}</h3><div class="chart-box" style="height:240px"><canvas id="chMC" role="img" aria-label="${esc(t('riskHist'))}"></canvas></div></div>
        <div class="card"><h3 class="h3">${esc(t('mc_irrHist'))}</h3><div class="chart-box" style="height:240px"><canvas id="chMCi" role="img" aria-label="${esc(t('mc_irrHist'))}"></canvas></div></div></div>
      <details class="adv"><summary>${esc(t('mc_limitsT'))}</summary><ul class="small">${['mc_lim1', 'mc_lim2', 'mc_lim3', 'mc_lim4'].map(k => `<li>${esc(t(k))}</li>`).join('')}</ul></details></div>`;
  }
  function mcSetHtml(p) {
    const V = p.risk.vars; const ro = isReadOnly() ? ' disabled' : '';
    const numIn = (k, f, lbl, w) => `<input type="number" step="any" style="width:${w || '72px'}" aria-label="${esc(t('rd_' + k) + ' — ' + lbl)}" data-path="risk.vars.${k}.${f}" data-kind="number" data-sec="mcset" value="${esc(V[k][f] == null ? '' : V[k][f])}"${ro}>`;
    const params = k => { const d = V[k]; const u = RK_UNIT(k);
      switch (d.dist) {
        case 'uniform': return `<span class="mcp">${esc(t('mc_min'))} ${numIn(k, 'a', t('mc_min'))} ${esc(t('mc_max'))} ${numIn(k, 'b', t('mc_max'))} <span class="small">${esc(u)}</span></span>`;
        case 'normal': return `<span class="mcp">${esc(t('mc_mean'))} ${numIn(k, 'm', t('mc_mean'))} ${esc(t('mc_sd'))} ${numIn(k, 'sd', t('mc_sd'))} <span class="small">${esc(u)}</span></span>`;
        case 'lognormal': return `<span class="mcp">${esc(t('mc_median'))} ${numIn(k, 'm', t('mc_median'))} <span class="small">${esc(u)}</span> σ ${numIn(k, 'sd', 'sigma')}</span>`;
        case 'empirical': return `<span class="mcp"><input type="text" maxlength="2000" style="width:220px" aria-label="${esc(t('rd_' + k) + ' — ' + t('mc_values'))}" placeholder="${esc(t('mc_valuesPh'))}" data-path="risk.vars.${k}.values" data-kind="text" data-sec="mcset" value="${esc(d.values || '')}"${ro}> <span class="small">${esc(u)}</span></span>`;
        default: return `<span class="mcp">${esc(t('mc_min'))} ${numIn(k, 'a', t('mc_min'))} ${esc(t('mc_mode'))} ${numIn(k, 'm', t('mc_mode'))} ${esc(t('mc_max'))} ${numIn(k, 'b', t('mc_max'))} <span class="small">${esc(u)}</span></span>`;
      } };
    const rows = Object.keys(E.RISK_DRIVERS).map(k => { const d = V[k];
      return `<tr class="${d.on ? '' : 'off'}"><td><label class="check"><input type="checkbox" data-path="risk.vars.${k}.on" data-kind="bool" data-sec="mcset" data-mcre="1"${d.on ? ' checked' : ''}${ro}> ${esc(t('rd_' + k))}</label></td>
        <td>${d.on ? `<select aria-label="${esc(t('rd_' + k) + ' — ' + t('mc_dist'))}" data-path="risk.vars.${k}.dist" data-kind="text" data-sec="mcset" data-mcre="1"${ro}>${MC_DISTS.map(x => opt(x, t('md_' + x), d.dist)).join('')}</select>` : '<span class="small">–</span>'}</td>
        <td>${d.on ? params(k) : ''}</td></tr>`; }).join('');
    const on = Object.keys(V).filter(k => V[k].on);
    const corr = (p.risk.corr || []).map((c, i) => `<div class="corrrow"><select aria-label="${esc(t('mc_corrA'))}" data-path="risk.corr.${i}.a" data-kind="text" data-sec="mcset"${ro}>${on.concat(on.includes(c.a) ? [] : [c.a]).map(k => opt(k, t('rd_' + k), c.a)).join('')}</select>
      <span aria-hidden="true">↔</span><select aria-label="${esc(t('mc_corrB'))}" data-path="risk.corr.${i}.b" data-kind="text" data-sec="mcset"${ro}>${on.concat(on.includes(c.b) ? [] : [c.b]).map(k => opt(k, t('rd_' + k), c.b)).join('')}</select>
      <label class="small">ρ <input type="number" min="-1" max="1" step="0.05" style="width:80px" aria-label="${esc(t('mc_rho'))}" data-path="risk.corr.${i}.rho" data-kind="number" data-sec="mcset" value="${esc(c.rho)}"${ro}></label>
      ${ro ? '' : `<button class="btn sm ghost" data-action="corrDel" data-i="${i}" aria-label="${esc(t('mc_corrDel'))}">${esc(t('del'))}</button>`}</div>`).join('');
    return `<div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('mc_drivers'))}"><table class="mcset"><thead><tr><th>${esc(t('st_driver'))}</th><th>${esc(t('mc_dist'))}</th><th>${esc(t('mc_params'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="small">${esc(t('mc_paramHelp'))}</p>
      <h3 class="h4">${esc(t('mc_corrT'))}</h3><p class="small" style="margin-top:0">${esc(t('mc_corrHelp'))}</p>${corr || `<p class="small">${esc(t('mc_corrNone'))}</p>`}
      ${ro || on.length < 2 ? '' : `<button class="btn sm" data-action="corrAdd">+ ${esc(t('mc_corrAdd'))}</button>`}`;
  }
  function mcMsg(p) {
    const set = E.mcSetup(p); const box = document.getElementById('mcMsg'); const btn = document.getElementById('mcBtn');
    let msg = '';
    if (!set.keys.length) msg = t('mc_errNone');
    else if (set.error === 'range') msg = t('mc_errRange');
    else if (set.error === 'notPd') msg = t('mc_errPd');
    else if (set.error === 'empirical') msg = t('mc_errEmp', { v: t('rd_' + set.key) });
    const runs = num(p.risk.runs, 1000); if (!msg && (runs < 100 || runs > 10000)) msg = t('mc_errRuns');
    if (box) box.innerHTML = msg ? `<div class="alert warn" role="alert">${icon('warn')}<span>${esc(msg)}</span></div>` : '';
    if (btn && !(S.mc && S.mc.running)) btn.disabled = !!msg;
    return !msg;
  }
  function renderRisk() {
    const p = cur(); const out = document.getElementById('mcOut'); if (!out || !p) return;
    mcMsg(p);
    const s = S.mc && S.mc.summary;
    const stale = s && S.mc.key !== mcKey(p);
    const box = document.getElementById('mcCharts');
    if (!s) { out.innerHTML = `<div class="empty small">${esc(t('riskNone'))}</div>`; if (box) box.style.display = 'none'; return; }
    if (box) box.style.display = '';
    const ci = (v, se, f) => se == null ? N(f(v)) : `${N(f(v))} <span class="small">± ${N(f(1.96 * se))}</span>`;
    const pc = v => N(pctTxt(v, 1)); const tN = (k, v) => esc(t(k, { v: '\u0001' })).replace('\u0001', N(esc(v)));
    const pcts = [['P5', s.p5], ['P10', s.p10], ['P25', s.p25], ['P50', s.p50], ['P75', s.p75], ['P90', s.p90], ['P95', s.p95]];
    const top = (s.contributors || []).filter(c => Math.abs(c.rho) > 0.02).slice(0, 6);
    out.innerHTML = `${stale ? `<div class="alert warn">${icon('warn')}<span>${esc(t('riskStale'))}</span></div>` : ''}
      <div class="kpis" style="margin:0">
      ${kpi(t('riskProbNeg'), ci(s.probNeg, s.seProb, v => pctTxt(v, 1)), esc(t('mc_ciNote', { n: s.n })), s.probNeg > 0.3 ? 'warnk' : 'hl')}
      ${kpi(t('riskMean'), money(s.mean, true) + (s.seMean != null ? ` <span class="small">± ${money(1.96 * s.seMean, true)}</span>` : ''), tN('mc_sdTxt', moneyTxt(s.sd, true)))}
      ${kpi(t('mc_expLoss'), money(s.expLoss, true), s.condLoss != null ? tN('mc_condLoss', moneyTxt(s.condLoss, true)) : esc(t('mc_noLoss')))}
      ${kpi(t('riskIrr'), N([s.irrP10, s.irrP50, s.irrP90].map(v => v == null ? '–' : pctTxt(v)).join(' / ')), s.irrUndefined ? esc(t('mc_irrUndef', { n: s.irrUndefined })) : esc(t('mc_p109')))}
      ${s.dscrBelowTarget != null ? kpi(t('mc_dscrT'), pc(s.dscrBelowTarget), tN('mc_dscr1', pctTxt(s.dscrBelow1, 1)), s.dscrBelowTarget > 0.2 ? 'warnk' : '') : ''}
      ${kpi(t('mc_conv'), esc(t(s.stable ? 'mc_stable' : 'mc_unstable')), esc(t(s.stable ? 'mc_stableSub' : 'mc_unstableSub')), s.stable ? '' : 'warnk')}</div>
      <div class="grid g2" style="margin-top:12px"><div><h3 class="h4">${esc(t('mc_pctT'))}</h3><div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('mc_pctT'))}"><table><thead><tr>${pcts.map(([k]) => `<th class="n">${k}</th>`).join('')}</tr></thead><tbody><tr>${pcts.map(([, v]) => `<td class="n">${money(v, true)}</td>`).join('')}</tr></tbody></table></div></div>
        <div><h3 class="h4">${esc(t('mc_contribT'))}</h3>${top.length ? `<ul class="contrib">${top.map(c => `<li><span>${esc(t('rd_' + c.k))}</span><span class="bar" aria-hidden="true"><i style="width:${Math.round(c.share * 100)}%"></i></span><b dir="ltr">${Math.round(c.share * 100)}%</b><span class="small" dir="ltr">ρ ${c.rho >= 0 ? '+' : ''}${c.rho.toFixed(2)}</span></li>`).join('')}</ul><p class="small">${esc(t('mc_contribNote'))}</p>` : `<p class="small">${esc(t('mc_contribNone'))}</p>`}</div></div>`;
    drawMC(s);
  }
  function drawMC(s) {
    if (!window.Chart || !s) return;
    ['chMC', 'chMCi'].forEach(k => { if (S.charts[k]) { try { S.charts[k].destroy(); } catch (e) { } } });
    const o = baseOpts(v => String(v), { interaction: { mode: 'nearest', intersect: true } }); o.plugins.legend.display = false;
    o.plugins.tooltip.callbacks = { title: it => it.length ? moneyTxt(s.hist[it[0].dataIndex].from, true) + ' … ' + moneyTxt(s.hist[it[0].dataIndex].to, true) : '', label: c => ' ' + c.parsed.y + ' ' + t('riskOutcomes') };
    o.scales.y.title = { display: true, text: t('riskOutcomes'), color: COLORS.muted, font: { size: 11 } }; o.scales.y.ticks.callback = v => v;
    o.scales.x.title = { display: true, text: 'NPV (' + t('omr') + ')', color: COLORS.muted, font: { size: 11 } };
    mk('chMC', { type: 'bar', data: { labels: s.hist.map(h => compact((h.from + h.to) / 2)), datasets: [{ label: 'NPV', data: s.hist.map(h => h.count), backgroundColor: s.hist.map(h => (h.from + h.to) / 2 < 0 ? COLORS.c3 : COLORS.c1), borderRadius: 3, barPercentage: 1, categoryPercentage: .92 }] }, options: o });
    const ih = s.irrHist || []; const cv = document.getElementById('chMCi'); if (!cv) return;
    if (!ih.length) { cv.parentElement.innerHTML = `<div class="empty small">${esc(t('undefinedIrr'))}</div>`; return; }
    const r = (cur() && analysis(cur()).m.discountRate) || 0;
    const o2 = baseOpts(v => String(v), { interaction: { mode: 'nearest', intersect: true } }); o2.plugins.legend.display = false;
    o2.plugins.tooltip.callbacks = { title: it => it.length ? pctTxt(ih[it[0].dataIndex].from) + ' … ' + pctTxt(ih[it[0].dataIndex].to) : '', label: c => ' ' + c.parsed.y + ' ' + t('riskOutcomes') };
    o2.scales.y.title = { display: true, text: t('riskOutcomes'), color: COLORS.muted, font: { size: 11 } }; o2.scales.y.ticks.callback = v => v;
    o2.scales.x.title = { display: true, text: t('k_irr') + ' — ' + t('mc_vsRate', { r: pctTxt(r) }), color: COLORS.muted, font: { size: 11 } };
    mk('chMCi', { type: 'bar', data: { labels: ih.map(h => pctTxt((h.from + h.to) / 2)), datasets: [{ label: 'IRR', data: ih.map(h => h.count), backgroundColor: ih.map(h => (h.from + h.to) / 2 < r ? COLORS.c3 : COLORS.c1), borderRadius: 3, barPercentage: 1, categoryPercentage: .92 }] }, options: o2 });
  }
  /* Monte Carlo runs in a Web Worker when the browser allows it (page stays responsive, can be cancelled);
     otherwise in small slices on the main thread. Both use the same seeded sequence, so results are identical. */
  let mcWorker = null, mcWorkerOk = typeof Worker !== 'undefined';
  function mcRunWorker(p, runs, onProgress) {
    return new Promise((resolve, reject) => {
      try { if (!mcWorker) mcWorker = new Worker('js/mc_worker.js'); } catch (e) { mcWorkerOk = false; reject(e); return; }
      const w = mcWorker; let started = false;
      const timer = setTimeout(() => { if (!started) { cleanup(); mcWorkerOk = false; try { w.terminate(); } catch (e) { } mcWorker = null; reject(new Error('worker-timeout')); } }, 8000);
      const cleanup = () => { clearTimeout(timer); w.onmessage = null; w.onerror = null; };
      w.onmessage = ev => { const d = ev.data || {}; started = true;
        if (d.type === 'progress') onProgress(d.done / d.runs);
        else if (d.type === 'done') { cleanup(); resolve(d.summary); }
        else if (d.type === 'cancelled') { cleanup(); resolve(null); }
        else if (d.type === 'error') { cleanup(); reject(new Error(d.message)); } };
      w.onerror = e => { cleanup(); mcWorkerOk = false; try { w.terminate(); } catch (x) { } mcWorker = null; reject(e && e.message ? new Error(e.message) : new Error('worker')); if (e && e.preventDefault) e.preventDefault(); };
      w.postMessage({ cmd: 'run', project: JSON.parse(JSON.stringify(p)), runs, batch: 200 });
    });
  }
  function mcRunMain(p, runs, onProgress) {
    return new Promise((resolve, reject) => {
      const results = []; let offset = 0;
      const step = () => {
        if (S.mc && S.mc.cancel) { resolve(null); return; }
        try { const n = Math.min(50, runs - results.length); results.push(...E.mcBatch(p, null, n, offset)); offset++; } catch (e) { reject(e); return; }
        onProgress(results.length / runs);
        if (results.length >= runs) resolve(E.mcSummary(results)); else setTimeout(step, 0);
      };
      step();
    });
  }
  async function runMC() {
    const p = cur(); if (!p || (S.mc && S.mc.running)) return;
    if (!mcMsg(p)) return;
    const runs = Math.min(10000, Math.max(100, Math.round(num(p.risk.runs, 1000))));
    const key = mcKey(p); const prevSummary = S.mc && S.mc.summary;
    S.mc = { running: true, key, summary: prevSummary };
    const btn = document.getElementById('mcBtn'); if (btn) { btn.disabled = false; btn.textContent = t('mc_cancel'); btn.dataset.action = 'mcCancel'; }
    const prog = f => { const pr = document.getElementById('mcProg'); if (pr) pr.textContent = t('riskRunning', { n: Math.round(f * 100) }); };
    let summary = null, err = null; const t0 = performance.now();
    try {
      if (mcWorkerOk) { try { summary = await mcRunWorker(p, runs, prog); } catch (e) { if (!mcWorkerOk) summary = await mcRunMain(p, runs, prog); else throw e; } }
      else summary = await mcRunMain(p, runs, prog);
    } catch (e) { err = e; console.error(e); }
    const cancelled = !err && !summary;
    S.mc = { running: false, key: summary ? key : (S.mc && S.mc.key), summary: summary || prevSummary, ms: Math.round(performance.now() - t0), where: mcWorkerOk ? 'worker' : 'main' };
    const b2 = document.getElementById('mcBtn'); if (b2) { b2.textContent = t('riskRun'); b2.dataset.action = 'mcRun'; b2.disabled = false; }
    const pr = document.getElementById('mcProg'); if (pr) pr.textContent = err ? t('mc_failed') : cancelled ? t('mc_cancelled') : t('mc_done', { n: runs });
    renderRisk();
    const why = document.querySelector('#whyCard .whylist'); if (why) why.innerHTML = explainText(p, analysis(p, true)).map(s => `<li>${esc(s)}</li>`).join('');
  }
  function cancelMC() { if (!S.mc || !S.mc.running) return; S.mc.cancel = true; if (mcWorker) mcWorker.postMessage({ cmd: 'cancel' }); }


/* app/18_cash.js — Monthly cash view.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- monthly cash ---------- */
  function vCash() {
    const p = cur();
    const dayU = S.lang === 'ar' ? 'يوم' : 'days';
    return `<div class="sec-title" id="cashSec"><h2>${esc(t('cashTitle'))}${gl('peakfunding')}</h2></div>
    <div class="card"><p class="small" style="margin-top:0">${esc(t('cashHelp'))}</p>
      <p class="small">${esc(t('cashTerms', { r: num(p.capex.recvDays), i: num(p.capex.invDays), p: num(p.capex.payDays) }))} <a href="#" data-action="step" data-step="2">${esc(t('step2'))}</a></p>
      <div class="form" style="grid-template-columns:repeat(4,minmax(0,1fr))">${fld('liquidity.months', { min: 6, max: 60, step: 1, sec: 'cash', label: 'f_months' })}</div>
      <details class="adv"><summary>${esc(t('seasonality'))}</summary><div class="season">${p.liquidity.seasonality.map((v, i) => `<label><span>${N(String(i + 1))}</span>${cin('liquidity.seasonality.' + i, { sec: 'cash', min: 0 })}</label>`).join('')}</div></details>
      <div id="cashBox"></div></div>`;
  }
  function drawCash() {
    const p = cur(); const box = document.getElementById('cashBox'); if (!box || !p) return;
    const a = analysis(p, true); const mo = a.monthly;
    const note = `<p class="small">${esc(t('c_oneModel'))}</p>`;
    box.innerHTML = `<div class="kpis">
      ${kpi(t('c_peak'), money(mo.peakFunding, true), '', 'hl', 'peakfunding')}
      ${kpi(t('c_min'), money(Math.min(0, mo.minBalance) || 0, true), mo.minBalance < -1 && mo.minAt ? N(esc(mo.minAt)) : esc(t('c_noGap')))}
      ${kpi(t('c_gap'), money(mo.fundingGap > 1 ? mo.fundingGap : 0, true), mo.fundingGap > 1 ? esc(t('c_gapAdvice', { g: moneyTxt(mo.fundingGap, true), m: mo.minAt })) : esc(t('c_noGap')), mo.fundingGap > 1 ? 'warnk' : '')}
      ${kpi(t('c_first'), mo.firstPositiveMonth ? N(esc(mo.firstPositiveMonth)) : esc(t('never')))}</div>
      <div class="chart-box"><canvas id="chMO" role="img" aria-label="${esc(t('cashTitle'))}"></canvas></div>
      <p class="small">${esc(t('c_note'))}</p>${note}
      <button class="btn sm" data-action="toggleMonthly">${esc(S.showMonthly ? t('hideTable') : t('showTable'))}</button>
      ${S.showMonthly ? `<div class="tbl-wrap" style="margin-top:10px;max-height:420px;overflow:auto"><table class="big"><thead><tr><th>${esc(t('month'))}</th><th class="n">${esc(t('revenue'))}</th><th class="n">${esc(t('c_costs'))}</th><th class="n">EBITDA</th><th class="n">${esc(t('c_wc'))}</th><th class="n">${esc(t('row_tax'))}</th><th class="n">${esc(t('c_op'))}</th><th class="n">${esc(t('row_capex'))}</th><th class="n">${esc(t('c_fund'))}</th><th class="n">${esc(t('c_debt'))}</th><th class="n">${esc(t('c_pre'))}</th><th class="n">${esc(t('c_bal'))}</th></tr></thead><tbody>
        ${mo.rows.map(r => `<tr><td>${esc(r.label)}</td>${[r.revenue, -r.costs, r.ebitda, -r.wcChange, -r.tax, r.operating, -r.capex, r.funding, -r.debt, r.cumPre, r.balance].map(v => `<td class="n ${v < -0.5 ? 'neg' : ''}">${nf0.format(Math.round(v) || 0)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}`;
    if (!window.Chart) return;
    if (S.charts.chMO) { try { S.charts.chMO.destroy(); } catch (e) { } }
    mk('chMO', { type: 'line', data: { labels: mo.rows.map(r => r.label), datasets: [
      { label: t('c_pre'), data: mo.rows.map(r => r.cumPre), borderColor: COLORS.c3, backgroundColor: COLORS.c3, borderWidth: 2, pointRadius: 0, tension: .15 },
      { label: t('c_bal'), data: mo.rows.map(r => r.balance), borderColor: COLORS.c2, backgroundColor: COLORS.c2, borderWidth: 2, pointRadius: 0, tension: .15 }] }, options: (o => { o.scales.x.ticks.maxTicksLimit = 12; return o; })(baseOpts(mFmt)) });
  }

  function tableFor(tab, a) {
    const r = a.res, R = r.rows, p = r.project;
    const hdr = `<tr><th>${esc(t('year'))}</th>${r.periods.map(i => `<th class="n">${i < r.opStart ? `Y${i} <span class="small">${esc(t('build'))}</span>` : `Y${i} <span class="small">${esc(t('op'))}${r.opYear[i]}</span>`}</th>`).join('')}<th class="n">${esc(t('total'))}</th></tr>`;
    const line = (label, arr, o = {}) => {
      const tot = o.noTotal ? '' : arr.reduce((s, v) => s + (v || 0), 0);
      const cell = v => { if (v == null) return '<td class="n">–</td>'; const s = o.fmt ? o.fmt(v) : nf0.format(Math.round(v) || 0); return `<td class="n ${v < -0.5 ? 'neg' : ''}">${s}</td>`; };
      return `<tr class="${o.strong ? 'strong' : ''}"><td>${esc(label)}</td>${arr.map(cell).join('')}${o.noTotal ? '<td class="n">–</td>' : cell(tot)}</tr>`;
    };
    const cum = arr => { let s = 0; return arr.map(v => s += v); };
    const neg = arr => arr.map(v => -v);
    const multi = r.products.length > 1;
    let body = '';
    if (tab === 'cf') body = [
      line(t('row_util'), R.utilization, { noTotal: true, fmt: v => v.toFixed(1) }),
      ...(multi ? r.products.map((q, i) => line(prodName(p.revenue.products[i], i) + ' — ' + t('row_sold'), q.unitsSold)) : [line(t('row_prod'), R.production), line(t('row_sold'), R.unitsSold), line(t('row_price'), R.price, { noTotal: true, fmt: v => nf2.format(v) })]),
      ...(multi ? r.products.map((q, i) => line(prodName(p.revenue.products[i], i) + ' — ' + t('revenue'), q.salesRevenue)) : []),
      line(t('row_rev'), R.revenue, { strong: true }), line(t('row_var'), neg(R.variableCost)), line(t('row_fix'), neg(R.fixedCost)), line(t('row_opex'), neg(R.opexTotal)),
      line(t('row_ebitda'), R.ebitda, { strong: true }), line(t('row_da'), neg(R.da)), line(t('row_ebit'), R.ebit, { strong: true }), line(t('row_gain'), R.gain), line(t('row_int'), neg(R.interest)),
      line(t('row_tax'), neg(R.tax)), line(t('row_np'), R.netProfit, { strong: true }),
      line(t('row_capex'), neg(R.capex)), line(t('row_dwc'), neg(R.dWC)), line(t('row_wcr'), R.wcRecovery), line(t('row_res'), R.residual), ...(R.decommission && R.decommission.some(v => v > 0) ? [line(t('row_decommission'), neg(R.decommission))] : []), line(t('row_grant'), R.grant), line(t('row_utax'), neg(R.taxUnlev)),
      line(t('row_pcf'), R.projectCF, { strong: true }), line(t('row_cum'), cum(R.projectCF), { noTotal: true })].join('');
    else if (tab === 'equity') body = [line(t('row_pcf'), R.projectCF), line(t('row_utax') + ' (+)', R.taxUnlev), line(t('row_tax'), neg(R.tax)), line(t('row_draw'), R.drawdown), line(t('row_intPaid'), neg(R.interestPaid)),
      line(t('row_prin'), neg(R.principal)), line(t('row_ecf'), R.equityCF, { strong: true }), line(t('row_cum'), cum(R.equityCF), { noTotal: true })].join('');
    else if (tab === 'debt') body = r.metrics.hasLoan ? [
      ...r.facilities.map(f => line((f.name || t('ft_short_' + f.type)) + ' — ' + t('row_close'), f.balance, { noTotal: true })),
      line(t('row_open'), r.periods.map(i => i > 0 ? R.loanBalance[i - 1] : 0), { noTotal: true }), line(t('row_draw'), R.drawdown), line(t('row_int'), R.interest), line(t('row_capInt'), R.capitalizedInterest),
      line(t('row_intPaid'), R.interestPaid), line(t('row_prin'), R.principal),
      line(t('row_ds'), R.debtService, { strong: true }), line(t('row_close'), R.loanBalance, { noTotal: true }), line(t('row_cfads'), R.cfads), line(t('row_dscr'), R.dscr, { noTotal: true, fmt: v => nf2.format(v) })].join('') : `<tr><td>${esc(t('noLoan'))}</td></tr>`;
    else if (tab === 'tax') body = [line(t('row_ebitda'), R.ebitda), line(t('row_depB'), neg(R.taxDepB)), line(t('row_depI'), neg(R.taxDepI)), line(t('row_depE'), neg(R.taxDepE)), line(t('row_amort'), neg(R.amort)),
      line(t('row_taxDA'), neg(R.taxDA), { strong: true }), line(t('row_int'), neg(R.interest)), line(t('row_taxable'), R.taxableLev, { strong: true }), line(t('row_lossBal'), R.lossBal, { noTotal: true }), line(t('row_tax'), neg(R.tax), { strong: true })].join('');
    else if (tab === 'dep') body = [line(t('row_depB'), R.depBuilding), line(t('row_depI'), R.depInfra), line(t('row_depE'), R.depEquipment), line(t('row_amort'), R.amort), line(t('row_dep'), R.da, { strong: true }), line(t('row_capex') + ' (replacement)', R.capexReplacement)].join('');
    else if (tab === 'opex') body = r.opexLines.map(l => line(l.name || t('op_' + l.key), l.values)).join('') + line(t('row_opex'), R.opexTotal, { strong: true });
    else if (tab === 'bs') {
      const bs = E.balanceSheet(r); const col = k => bs.map(x => x[k]); const nt = { noTotal: true };
      body = [line(t('bs_fixed'), col('fixed'), nt), line(t('bs_intang'), col('intang'), nt), line(t('bs_wc'), col('wc'), nt), line(t('bs_cash'), col('cash'), nt), line(t('bs_assets'), col('assets'), { noTotal: true, strong: true }),
        line(t('bs_debt'), col('debt'), nt), line(t('bs_paidIn'), col('paidIn'), nt), line(t('bs_grant'), col('grant'), nt), line(t('bs_retained'), col('retained'), nt), line(t('bs_equity'), col('equity'), { noTotal: true, strong: true }),
        line(t('bs_check'), col('check'), nt)].join('');
      return `<div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('t_bs'))}"><table class="big"><thead>${hdr}</thead><tbody>${body}</tbody></table></div><p class="small">${esc(t('bs_note'))}</p>`;
    }
    else if (tab === 'sens') {
      const s = a.sens; const vars = E.SENS_VARS;
      return `<div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('tblRegion'))}"><table><thead><tr><th>${esc(t('changeAxis'))}</th>${s.price.map(x => `<th class="n" dir="ltr">${x.step > 0 ? '+' : ''}${x.step}%</th>`).join('')}</tr></thead><tbody>
        ${vars.map(v => `<tr><td>${esc(t('v_' + v))} — NPV</td>${s[v].map(x => `<td class="n">${esc(moneyTxt(x.npv, true))}</td>`).join('')}</tr>`).join('')}
        ${vars.map(v => `<tr><td>${esc(t('v_' + v))} — IRR</td>${s[v].map(x => `<td class="n">${x.irr == null ? '–' : pctTxt(x.irr)}</td>`).join('')}</tr>`).join('')}
        </tbody></table></div><h3 style="margin-top:16px">${esc(t('v_rate'))}</h3><div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('v_rate'))}"><table><thead><tr><th>${esc(t('metric'))}</th>${s.rate.map(x => `<th class="n" dir="ltr">${x.step > 0 ? '+' : ''}${x.step} pp</th>`).join('')}</tr></thead><tbody>
        <tr><td>${esc(t('k_eirr'))}</td>${s.rate.map(x => `<td class="n">${x.equityIrr == null ? '–' : pctTxt(x.equityIrr)}</td>`).join('')}</tr>
        <tr><td>${esc(t('k_enpv'))}</td>${s.rate.map(x => `<td class="n">${esc(moneyTxt(x.equityNpv, true))}</td>`).join('')}</tr>
        <tr><td>DSCR min</td>${s.rate.map(x => `<td class="n">${x.minDSCR == null ? '–' : nf2.format(x.minDSCR)}</td>`).join('')}</tr></tbody></table></div>
        ${s.delay ? `<h3 style="margin-top:16px">${esc(t('v_delay'))}</h3><div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('v_delay'))}"><table><thead><tr><th>${esc(t('metric'))}</th>${s.delay.map(x => `<th class="n" dir="ltr">+${x.step} ${esc(S.lang === 'ar' ? 'سنة' : x.step === 1 ? 'yr' : 'yrs')}</th>`).join('')}</tr></thead><tbody>
        <tr><td>NPV</td>${s.delay.map(x => `<td class="n">${esc(moneyTxt(x.npv, true))}</td>`).join('')}</tr>
        <tr><td>IRR</td>${s.delay.map(x => `<td class="n">${x.irr == null ? '–' : pctTxt(x.irr)}</td>`).join('')}</tr>
        <tr><td>${esc(t('k_eirr'))}</td>${s.delay.map(x => `<td class="n">${x.equityIrr == null ? '–' : pctTxt(x.equityIrr)}</td>`).join('')}</tr>
        <tr><td>DSCR min</td>${s.delay.map(x => `<td class="n">${x.minDSCR == null ? '–' : nf2.format(x.minDSCR)}</td>`).join('')}</tr></tbody></table></div>` : ''}`;
    }
    return `<div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('tblRegion'))}"><table class="big"><thead>${hdr}</thead><tbody>${body}</tbody></table></div><p class="small">${esc(t('omr'))} · ${S.lang === 'ar' ? 'القيم السالبة = تدفقات خارجة' : 'Negative values = outflows'}</p>`;
  }
  function vImpact(a) {
    const i = a.impact, p = cur(), e = p.impact;
    const env = [['f_envEnergy', e.envEnergy], ['f_envWater', e.envWater], ['f_envEmissions', e.envEmissions], ['f_envNotes', e.envNotes]].filter(x => x[1]);
    return `<div class="sec-title"><h2>${esc(t('impactTitle'))}</h2></div>
    <div class="card impact"><div class="kpis" style="margin:0">
      ${kpi(t('i_jobs'), numH(i.jobs), i.fromStaffPlan ? esc(t('fromStaff')) : '')}${kpi(t('i_omani'), numH(i.omaniJobs), pctH(i.omaniPct / 100, 0), '', 'omanization')}
      ${kpi(t('i_export'), money(i.exportRevenue, true), pctH(i.exportShareOfRevenue, 0))}${kpi(t('i_local'), money(i.localProcurement, true))}
      ${kpi(t('i_va'), money(i.valueAdded, true))}${kpi(t('i_invJob'), i.investmentPerJob == null ? t('na') : money(i.investmentPerJob, true))}${kpi(t('i_tax'), money(i.totalTax, true))}
    </div>${env.length ? `<h3 style="margin-top:14px">${esc(t('i_env'))}</h3><ul class="method">${env.map(([k, v]) => `<li><b>${esc(t(k))}:</b> ${esc(v)}</li>`).join('')}</ul>` : ''}
    <p class="small" style="margin-bottom:0">${esc(t('h_omani'))}</p></div>`;
  }

/* app/19_charts.js — Charts.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- charts ---------- */
  function destroyCharts() { for (const k in S.charts) { try { S.charts[k].destroy(); } catch (e) { } } S.charts = {}; }
  function baseOpts(yFmt, extra = {}) {
    return Object.assign({
      responsive: true, maintainAspectRatio: false, animation: { duration: 350 },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'bottom', rtl: S.lang === 'ar', labels: { boxWidth: 12, boxHeight: 12, usePointStyle: true, color: COLORS.ink, font: { size: 12 } } },
        tooltip: { rtl: S.lang === 'ar', callbacks: { label: c => ` ${c.dataset.label}: ${yFmt(c.parsed.y != null ? c.parsed.y : c.parsed.x)}` } }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: COLORS.muted, font: { size: 11 } }, border: { color: COLORS.border } },
        y: { grid: { color: COLORS.grid }, border: { display: false }, title: { display: yFmt === mFmt, text: t('omr'), color: COLORS.muted, font: { size: 11 } }, ticks: { color: COLORS.muted, font: { size: 11 }, maxTicksLimit: 7, callback: v => yFmt === mFmt ? compact(v) : yFmt(v, true) } }
      }
    }, extra);
  }
  const mFmt = (v) => moneyTxt(v, true);
  const pFmt = (v) => v == null ? '–' : (v * 100).toFixed(1) + '%';
  function mk(id, cfg) { const el = document.getElementById(id); if (!el || !window.Chart) return; if (S.charts[id]) { try { S.charts[id].destroy(); } catch (e) { } } S.charts[id] = new Chart(el, cfg); }
  function drawResultCharts() {
    if (!window.Chart) { const b = document.querySelector('.charts'); if (b) b.insertAdjacentHTML('beforebegin', `<div class="alert warn">${icon('warn')}<span>${esc(t('libMissing'))}</span></div>`); return; }
    Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
    const p = cur(); const a = analysis(p, true); const r = a.res, R = r.rows;
    const labels = r.periods.map(i => 'Y' + i);
    let c = 0; const cum = R.projectCF.map(v => c += v);
    mk('chCF', { data: { labels, datasets: [
      { type: 'bar', label: t('annualCF'), data: R.projectCF, backgroundColor: R.projectCF.map(v => v >= 0 ? COLORS.c1 : COLORS.c3), borderRadius: 4, maxBarThickness: 26, order: 2 },
      { type: 'line', label: t('cumulativeCF'), data: cum, borderColor: COLORS.c2, backgroundColor: COLORS.c2, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: .2, order: 1 }] },
      options: (o => { o.plugins.legend.labels.generateLabels = ch => Chart.defaults.plugins.legend.labels.generateLabels(ch).map(l => { if (l.datasetIndex === 0) { l.fillStyle = COLORS.c1; l.strokeStyle = COLORS.c1; } return l; }); return o; })(baseOpts(mFmt)) });
    const op = r.periods.filter(i => r.isOp[i]);
    mk('chPL', { type: 'line', data: { labels: op.map(i => 'Y' + i), datasets: [
      { label: t('revenue'), data: op.map(i => R.revenue[i]), borderColor: COLORS.c1, backgroundColor: COLORS.c1 },
      { label: t('opex'), data: op.map(i => R.opexTotal[i]), borderColor: COLORS.c3, backgroundColor: COLORS.c3 },
      { label: t('ebitda'), data: op.map(i => R.ebitda[i]), borderColor: COLORS.c2, backgroundColor: COLORS.c2 },
      { label: t('netProfit'), data: op.map(i => R.netProfit[i]), borderColor: COLORS.c4, backgroundColor: COLORS.c4 }].map(d => Object.assign(d, { borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: .2 })) }, options: baseOpts(mFmt) });
    const sens = a.sens; const steps = sens.price.map(x => (x.step > 0 ? '+' : '') + x.step + '%');
    const sv = [['price', COLORS.c1], ['volume', COLORS.c2], ['capex', COLORS.c3], ['opex', COLORS.c4], ['utilization', COLORS.c5]];
    const sds = key => sv.map(([v, col]) => ({ label: t('v_' + v), data: sens[v].map(x => x[key]), borderColor: col, backgroundColor: col, borderWidth: 2, pointRadius: 3, pointHoverRadius: 5, borderDash: v === 'utilization' ? [6, 4] : undefined, tension: .15 }));
    const sensX = { x: { title: { display: true, text: t('changeAxis'), color: COLORS.muted, font: { size: 11 } }, grid: { display: false }, ticks: { color: COLORS.muted } } };
    mk('chNS', { type: 'line', data: { labels: steps, datasets: sds('npv') }, options: (o => { o.scales = Object.assign(o.scales, sensX); return o; })(baseOpts(mFmt)) });
    mk('chIS', { type: 'line', data: { labels: steps, datasets: sds('irr') }, options: (o => { o.scales = Object.assign(o.scales, sensX); return o; })(baseOpts(pFmt)) });
    const bec = a.bec; const be = a.m.breakEven.accounting;
    const beOpts = baseOpts(mFmt, { interaction: { mode: 'nearest', axis: 'x', intersect: false } });
    beOpts.scales.x = { type: 'linear', min: 0, max: 100, title: { display: true, text: t('utilAxis'), color: COLORS.muted, font: { size: 11 } }, grid: { display: false }, ticks: { color: COLORS.muted, callback: v => v + '%' } };
    beOpts.plugins.tooltip.callbacks = { title: items => items.length ? (S.lang === 'ar' ? 'التشغيل ' : 'Utilization ') + items[0].parsed.x.toFixed(1) + '%' : '', label: c => ` ${c.dataset.label}: ${mFmt(c.parsed.y)}` };
    const beDs = [
      { label: t('revenue'), data: bec.map(x => ({ x: x.u, y: x.revenue })), borderColor: COLORS.c1, backgroundColor: COLORS.c1 },
      { label: t('totalCost'), data: bec.map(x => ({ x: x.u, y: x.cost })), borderColor: COLORS.c3, backgroundColor: COLORS.c3 },
      { label: t('fixedCostLine'), data: bec.map(x => ({ x: x.u, y: x.fixed })), borderColor: COLORS.c5, backgroundColor: COLORS.c5, borderDash: [6, 4] }].map(d => Object.assign(d, { type: 'line', borderWidth: 2, pointRadius: 0, pointHoverRadius: 4 }));
    if (be && be.utilization != null && be.utilization <= 100) beDs.push({ type: 'scatter', label: t('k_beu') + ' ' + be.utilization.toFixed(1) + '%', data: [{ x: be.utilization, y: be.revenue }], backgroundColor: COLORS.navy, borderColor: '#fff', borderWidth: 2, pointRadius: 7, pointHoverRadius: 8 });
    mk('chBE', { data: { datasets: beDs }, options: beOpts });
    const savP = !!(p.simple && p.simple.kind === 'saving');
    const tr = savP ? a.torn.filter(d => !['volume', 'utilization', 'demand'].includes(d.v)) : a.torn;
    const toOpts = baseOpts(mFmt, { indexAxis: 'y', interaction: { mode: 'nearest', intersect: true } });
    toOpts.scales = { x: { grid: { color: COLORS.grid }, title: { display: true, text: 'NPV (' + t('omr') + ')', color: COLORS.muted, font: { size: 11 } }, ticks: { color: COLORS.muted, maxTicksLimit: 6, callback: v => compact(v) } }, y: { grid: { display: false }, ticks: { color: COLORS.ink } } };
    toOpts.plugins.tooltip.callbacks = { label: c => { const d = tr[c.dataIndex]; return ` −20%: ${mFmt(d.lo)}  ·  +20%: ${mFmt(d.hi)}`; } };
    toOpts.plugins.legend.display = false;
    mk('chTO', { type: 'bar', data: { labels: tr.map(d => savP && d.v === 'price' ? t('si_saving') : t('v_' + d.v)), datasets: [{ label: 'NPV', data: tr.map(d => [Math.min(d.lo, d.hi), Math.max(d.lo, d.hi)]), backgroundColor: COLORS.c2, borderRadius: 4, borderSkipped: false, maxBarThickness: 24 }] }, options: toOpts });
    const sc = a.sc; const scV = [sc.optimistic.metrics.npv, sc.base.metrics.npv, sc.pessimistic.metrics.npv];
    const scOpts = baseOpts(mFmt, { interaction: { mode: 'nearest', intersect: true }, layout: { padding: { top: 22 } } }); scOpts.plugins.legend.display = false;
    scOpts.scales.x.reverse = S.lang === 'ar';
    scOpts.scales.y.grid = { color: c => c.tick && c.tick.value === 0 ? COLORS.zero : COLORS.grid, lineWidth: c => c.tick && c.tick.value === 0 ? 1.5 : 1 };
    const valLabels = { id: 'valLabels', afterDatasetsDraw(ch) { const ctx = ch.ctx; const meta = ch.getDatasetMeta(0); ctx.save(); ctx.font = '600 12px ' + Chart.defaults.font.family; ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center';
      meta.data.forEach((bar, i) => { const v = scV[i]; ctx.textBaseline = v >= 0 ? 'bottom' : 'top'; ctx.fillText(mFmt(v), bar.x, v >= 0 ? bar.y - 4 : bar.y + 4); }); ctx.restore(); } };
    if (document.getElementById('chLC') && Array.isArray(p.locations) && p.locations.length) {
      // location comparison: NPV and IRR of the current location and each option, same inputs otherwise
      const opts = [{ label: t('lc_current'), m: a.m }].concat(p.locations.map((l, i) => { let m = null; try { m = E.compute(E.locationVariant(p, l)).metrics; } catch (e) { m = null; }
        return { label: l.preset ? t('lp_' + l.preset).split(' (')[0] : t('lc_option', { n: i + 1 }), m }; }));
      const lv = opts.map(o => o.m ? o.m.npv : null);
      const lcOpts = baseOpts(mFmt, { interaction: { mode: 'nearest', intersect: true }, layout: { padding: { top: 22, bottom: 4 } } }); lcOpts.plugins.legend.display = false;
      lcOpts.scales.x.reverse = S.lang === 'ar';
      lcOpts.scales.y.grid = { color: c => c.tick && c.tick.value === 0 ? COLORS.zero : COLORS.grid, lineWidth: c => c.tick && c.tick.value === 0 ? 1.5 : 1 };
      lcOpts.plugins.tooltip = Object.assign({}, lcOpts.plugins.tooltip, { callbacks: { label: c => { const o = opts[c.dataIndex]; return o.m ? ['NPV ' + mFmt(o.m.npv), 'IRR ' + (o.m.irr && o.m.irr.value != null ? pFmt(o.m.irr.value) : '–')] : '–'; } } });
      const lcLabels = { id: 'lcLabels', afterDatasetsDraw(ch) { const ctx = ch.ctx; const meta = ch.getDatasetMeta(0); ctx.save(); ctx.font = '600 12px ' + Chart.defaults.font.family; ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center';
        meta.data.forEach((bar, i) => { const v = lv[i]; if (v == null) return; ctx.textBaseline = v >= 0 ? 'bottom' : 'top'; ctx.fillText(mFmt(v), bar.x, v >= 0 ? bar.y - 4 : bar.y + 4); }); ctx.restore(); } };
      mk('chLC', { type: 'bar', data: { labels: opts.map(o => o.label), datasets: [{ label: 'NPV', data: lv, backgroundColor: lv.map((v, i) => i === 0 ? COLORS.c2 : (v >= 0 ? COLORS.c1 : COLORS.c3)), borderRadius: 4, maxBarThickness: 56 }] }, options: lcOpts, plugins: [lcLabels] });
    }
    mk('chSC', { type: 'bar', data: { labels: [t('sc_optimistic'), t('sc_base'), t('sc_pessimistic')], datasets: [{ label: 'NPV', data: scV, backgroundColor: scV.map(v => v >= 0 ? COLORS.c1 : COLORS.c3), borderRadius: 4, maxBarThickness: 56 }] }, options: scOpts, plugins: [valLabels] });
    drawFinCharts(a);
  }

  function drawFinCharts(a) {
    const m = a.m, d = a.res.capexDetail, R = a.res.rows, r = a.res;
    const parts = ['land', 'building', 'equipment', 'installation', 'infrastructure', 'engineering', 'licenses', 'preOperating', 'contingency'].map(k => [k === 'contingency' ? t('cx_contingency') : t('f_' + k), d[k] || 0]).concat([[t('cx_wc'), m.initialWC || 0]]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]);
    const hOpts = (fmt) => { const o = baseOpts(fmt, { indexAxis: 'y', interaction: { mode: 'nearest', intersect: true } }); o.plugins.legend.display = false; o.scales = { x: { grid: { color: COLORS.grid }, ticks: { color: COLORS.muted, maxTicksLimit: 6, callback: v => compact(v) } }, y: { grid: { display: false }, ticks: { color: COLORS.ink } } }; o.plugins.tooltip.callbacks = { label: c => ' ' + fmt(c.parsed.x) }; return o; };
    mk('chCX', { type: 'bar', data: { labels: parts.map(x => x[0]), datasets: [{ label: t('ch_capex'), data: parts.map(x => x[1]), backgroundColor: COLORS.c2, borderRadius: 4, maxBarThickness: 18 }] }, options: hOpts(mFmt) });
    const fs = [[t('fs_equity'), m.equityInvested || 0, COLORS.c1], [t('fs_loan'), m.loanAmount || 0, COLORS.c2], [t('fs_grant'), m.grant || 0, COLORS.c5]].filter(x => x[1] > 0);
    mk('chFS', { type: 'bar', data: { labels: fs.map(x => x[0]), datasets: [{ label: t('ch_funding'), data: fs.map(x => x[1]), backgroundColor: fs.map(x => x[2]), borderRadius: 4, maxBarThickness: 26 }] }, options: hOpts(mFmt) });
    if (m.hasLoan) {
      const yrs = r.periods.filter(i => R.debtService[i] > 0.5 || R.loanBalance[i] > 0.5);
      const o = baseOpts(mFmt); o.scales.x.stacked = true; o.scales.y.stacked = false;
      mk('chDS', { data: { labels: yrs.map(i => 'Y' + i), datasets: [
        { type: 'bar', label: t('ds_principal'), data: yrs.map(i => R.principal[i]), backgroundColor: COLORS.c2, borderRadius: 3, maxBarThickness: 26, stack: 'ds', order: 2 },
        { type: 'bar', label: t('ds_interest'), data: yrs.map(i => R.interestPaid[i]), backgroundColor: COLORS.c3, borderRadius: 3, maxBarThickness: 26, stack: 'ds', order: 2 },
        { type: 'line', label: t('ds_balance'), data: yrs.map(i => R.loanBalance[i]), borderColor: COLORS.c4, backgroundColor: COLORS.c4, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: .2, order: 1 }] }, options: (oo => { oo.scales.y.stacked = true; return oo; })(o) });
    }
  }

/* app/20_ai.js — Optional AI assistant.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- AI assistant (sample capability) ---------- */
  let samplerP = null;
  function getSampler() { if (!samplerP) samplerP = SV.get('sample').then(x => x || null); return samplerP; }
  /** Standalone copies: a small panel to connect the AI with the user's own Anthropic API key. */
  function aiConnectHtml(compact) {
    if (SV.aiSource && SV.aiSource() && !(S.aiNone && SV.aiSource() === 'claude' && !SV.hasKey())) return SV.aiSource() === 'key' && !compact ? `<p class="small ai-conn-ok">${icon('check')} ${esc(t('ai_keyOn'))} <button type="button" class="linkbtn" data-action="aiKeyDel">${esc(t('ai_keyDel'))}</button></p>` : '';
    return `<div class="alert info ai-conn">${icon('spark')}<div><b>${esc(t('ai_connTitle'))}</b><p class="small" style="margin:4px 0 8px">${esc(t('ai_connHelp'))}</p>
      <ol class="small ai-steps" style="margin:0 0 8px;padding-inline-start:20px"><li>${esc(t('ai_step1'))}</li><li>${esc(t('ai_step2'))}</li><li>${esc(t('ai_step3'))}</li></ol>
      <div class="btns" style="margin:0 0 8px"><a class="btn sm pri" href="${CLAUDE_URL}" target="_blank" rel="noopener">${esc(t('ai_openClaude'))}</a>
        <a class="btn sm" href="https://claude.ai/login" target="_blank" rel="noopener">${esc(t('ai_signIn'))}</a></div>
      <details class="small"><summary>${esc(t('ai_haveKey'))}</summary>
      <form class="ai-form" data-form="aiKey" style="margin-top:6px"><input type="password" id="aiKey" autocomplete="off" placeholder="sk-ant-…" aria-label="${esc(t('ai_keyLabel'))}"><button class="btn sm pri" type="submit">${esc(t('ai_keySave'))}</button></form>
      <p class="small" style="margin:6px 0 0">${esc(t('ai_keyPrivacy'))}</p></details></div></div>`;
  }
  /** The website's address inside Claude: opened there by a signed-in visitor, the AI works through their own Claude account. */
  const CLAUDE_URL = 'https://claude.ai/artifact/Cvx8ehggQj6iikrwQiyNbS';
  /** Before anyone presses Estimate: find out whether this view can reach Claude (asking does not use Claude or show a prompt),
   * and if it cannot, say so on the home page and beside the description straight away instead of after a failed estimate. */
  function aiProbe() {
    getSampler().then(x => { S.aiProbe = x ? 'ok' : 'none'; if (x) return; S.aiNone = true;
      for (const id of ['aiHintHome', 'aiHintWiz']) { const el = document.getElementById(id); if (el && !el.innerHTML) el.innerHTML = aiConnectHtml(true); } });
  }
  function aiResetSampler() { samplerP = null; }
  function md(s) {
    const lines = esc(s).split('\n'); let html = '', inList = false;
    const inline = x => x.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    for (const raw of lines) {
      const l = raw.trim();
      if (/^[-*•] /.test(l)) { if (!inList) { html += '<ul>'; inList = true; } html += `<li>${inline(l.slice(2))}</li>`; continue; }
      if (inList) { html += '</ul>'; inList = false; }
      if (!l) continue;
      if (/^#{1,4} /.test(l)) html += `<h4>${inline(l.replace(/^#+ /, ''))}</h4>`; else html += `<p>${inline(l)}</p>`;
    }
    if (inList) html += '</ul>';
    return html;
  }
  function renderAI(avail) {
    const box = document.getElementById('aiBox'); if (!box) return;
    if (avail === undefined) { getSampler().then(s => renderAI(!!s)); box.innerHTML = ''; return; }
    if (!avail) { box.innerHTML = `<p class="small ai-note">${esc(t('aiUnavailable'))}</p>`; return; }
    const A = S.ai;
    const convo = A.messages.slice(1).map((m, i) => m.role === 'user' ? `<div class="ai-q">${esc(m.display || m.content)}</div>` : `<div class="ai-a">${md(m.content)}</div>`).join('');
    const first = A.messages[0] ? `<div class="ai-q">${esc(A.messages[0].display)}</div>` : '';
    box.innerHTML = `<div class="ai-head"><b>${icon('spark')} ${esc(t('aiTitle'))}</b><div class="btns"><button class="btn sm" data-action="aiExplain"${A.busy ? ' disabled' : ''}>${esc(t('aiExplain'))}</button><button class="btn sm" data-action="aiReview"${A.busy ? ' disabled' : ''}>${esc(t('aiReview'))}</button><button class="btn sm" data-action="aiScen"${A.busy ? ' disabled' : ''}>${esc(t('aiScen'))}</button><button class="btn sm" data-action="aiData"${A.busy ? ' disabled' : ''}>${esc(t('aiData'))}</button>${A.messages.length || A.scen || A.sugg ? `<button class="btn sm ghost" data-action="aiClear"${A.busy ? ' disabled' : ''}>${esc(t('aiClear'))}</button>` : ''}</div></div>
      ${A.job ? `<p class="small" role="status">${esc(t('aiBusy'))}</p>` : ''}${aiScenPanel()}${aiSuggPanel()}
      <div class="ai-log">${first}${convo}${A.busy ? `<div class="ai-a" id="aiLive">${A.text ? md(A.text) : `<span class="small">${esc(t('aiBusy'))}</span>`}</div>` : ''}</div>
      <form class="ai-form" data-form="ai"><input type="text" id="aiInput" placeholder="${esc(t('aiAsk'))}" maxlength="800"${A.busy ? ' disabled' : ''}><button class="btn sm pri" type="submit"${A.busy ? ' disabled' : ''}>${esc(t('aiSend'))}</button>${A.busy ? `<button class="btn sm" type="button" data-action="aiStop">${esc(t('aiStop'))}</button>` : ''}</form>
      <p class="small ai-note">${esc(t('aiNote'))}</p>`;
  }
  /* ---------- AI scenario generation and data assistance: JSON replies, checked by the engine, applied only when the user accepts ---------- */
  const aiPct = (v, u) => (v > 0 ? '+' : '') + v + (u || '%');
  function aiScenPanel() {
    const A = S.ai, p = cur(); if (!A.scen || !p) return '';
    const ro = isReadOnly();
    const rows = A.scen.items.map((sc, i) => { let m = null, dec = null; try { const r = E.compute(p, E.scenarioAdj(sc)); m = r.metrics; dec = E.decide(r, null); } catch (e) { m = null; }
      const ch = ['price', 'volume', 'capex', 'opex'].filter(k => sc[k]).map(k => t('v_' + k) + ' ' + aiPct(sc[k])).concat(sc.rate ? [t('v_rate') + ' ' + aiPct(sc.rate, ' pp')] : [], sc.delay ? [t('v_delay') + ' +' + sc.delay + ' ' + YRS()] : []).join(' · ');
      return `<tr><td><b>${esc(sc.name)}</b><br><span class="small">${esc(ch)}</span>${sc.why ? `<br><span class="small muted">${esc(sc.why)}</span>` : ''}</td>
        <td class="n">${m ? money(m.npv, true) : '–'}</td><td class="n">${m ? irrH(m.irr) : '–'}</td><td class="n">${dec ? chip(dec.status) : '–'}</td>
        <td>${ro ? '' : `<div class="btns"><button class="btn sm" data-action="aiScenUse" data-i="${i}" data-as="whatif">${esc(t('aiUseWI'))}</button><button class="btn sm ghost" data-action="aiScenUse" data-i="${i}" data-as="pessimistic">${esc(t('aiUsePess'))}</button><button class="btn sm ghost" data-action="aiScenUse" data-i="${i}" data-as="optimistic">${esc(t('aiUseOpt'))}</button></div>`}</td></tr>`; }).join('');
    const note = [A.scen.dropped ? t('aiDropped', { n: A.scen.dropped }) : '', A.scen.clipped ? t('aiClipped', { n: A.scen.clipped }) : ''].filter(Boolean).join(' ');
    return `<div class="ai-panel"><h4>${esc(t('aiScenTitle'))}</h4>${A.scen.items.length ? `<div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('aiScenTitle'))}"><table><thead><tr><th>${esc(t('st_scenario'))}</th><th class="n">${esc(t('k_npv'))}</th><th class="n">${esc(t('k_irr'))}</th><th class="n">${esc(t('status'))}</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="small">${esc(t('aiNothing'))}</p>`}
      <p class="small ai-note">${esc(t('aiScenNote'))}${note ? ' ' + esc(note) : ''}</p></div>`;
  }
  function aiSuggPanel() {
    const A = S.ai, p = cur(); if (!A.sugg || !p) return '';
    const ro = isReadOnly();
    const fmtV = (v, u) => v == null ? '–' : (u === 'OMR' ? moneyTxt(v) : String(Math.round(v * 1000) / 1000) + ' ' + (u || ''));
    const rows = A.sugg.items.map((s, i) => `<tr><td>${ro ? '' : `<input type="checkbox" id="aisel_${i}" data-aisel="${i}" checked aria-label="${esc(t('aiApplyOne', { f: s.label }))}">`}</td>
      <td><label for="aisel_${i}"><b>${esc(s.label)}</b></label>${s.why ? `<br><span class="small">${esc(s.why)}</span>` : ''}${s.basis ? `<br><span class="small muted">${esc(t('aiBasis'))}: ${esc(s.basis)}</span>` : ''}</td>
      <td class="n" dir="ltr">${esc(fmtV(s.current, s.unit))}</td><td class="n" dir="ltr"><b>${esc(fmtV(s.value, s.unit))}</b>${s.low != null && s.high != null ? `<br><span class="small">${esc(fmtV(s.low, s.unit))} – ${esc(fmtV(s.high, s.unit))}</span>` : ''}</td></tr>`).join('');
    return `<div class="ai-panel"><h4>${esc(t('aiDataTitle'))}</h4>${A.sugg.items.length ? `<div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('aiDataTitle'))}"><table><thead><tr><th></th><th>${esc(t('aiField'))}</th><th class="n">${esc(t('aiNow'))}</th><th class="n">${esc(t('aiSuggested'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
      ${ro ? '' : `<div class="btns" style="margin-top:8px"><button class="btn sm pri" data-action="aiSuggApply">${esc(t('aiApplySel'))}</button></div>`}` : `<p class="small">${esc(t('aiNothing'))}</p>`}
      <p class="small ai-note">${esc(t('aiDataNote'))}${A.sugg.dropped ? ' ' + esc(t('aiDropped', { n: A.sugg.dropped })) : ''}</p></div>`;
  }
  async function aiJson(kind) {
    const sample = await getSampler(); if (!sample) { renderAI(false); return; }
    const p = cur(); if (!p || S.ai.busy) return;
    const a = analysis(p, true);
    const langName = S.lang === 'ar' ? 'Arabic (Modern Standard Arabic)' : 'English';
    const rules = `You help with a PRELIMINARY feasibility screening of a project in Oman. Use only the data in <project> and general engineering and business logic. Do not invent Oman regulations, prices, statistics or sources, and do not present any number as verified market data. Write the text fields in ${langName}. Reply with one JSON object only, no other text.\n<project>${projectContext(p, a)}</project>\n`;
    const task = kind === 'scen'
      ? 'Propose 3 or 4 named stress-test scenarios specific to this project (its sector, products, location, financing and the inputs the results are most sensitive to), for example a feedstock or energy cost rise, a construction overrun or delay, weaker export prices. Use moderate, plausible magnitudes. Format: {"scenarios":[{"name":"short name","why":"one sentence linking the scenario to this project data","price":% change in selling prices,"volume":% change in quantity sold,"capex":% change in investment,"opex":% change in operating costs,"rate":change in loan interest rate in percentage points,"delay":construction delay in whole years 0-3}]}. Use 0 for anything unchanged.'
      : 'Suggest values ONLY for inputs that are zero or blank but should not be, that the inputWarnings flag, or that look inconsistent with the other inputs. Allowed fields (path, label, unit, current value): ' + JSON.stringify(E.aiFields(p).map(f => [f.path, f.label, f.unit, f.current])) + '. Format: {"suggestions":[{"path":"exact path from the list","value":number,"low":number,"high":number,"why":"one sentence","basis":"how the value was estimated, e.g. ratio to equipment cost, typical engineering practice"}]}. At most 10. If nothing needs a suggestion, reply {"suggestions":[]}.';
    S.ai.busy = true; S.ai.job = kind; S.ai.abort = new AbortController(); renderAI(true);
    try {
      const res = await sample([{ role: 'user', content: rules + task }], { signal: S.ai.abort.signal, cache: false, modelTier: 'default' });
      const obj = E.extractJson(res && res.text);
      if (!obj) toast(t('aiBadReply'), 'error');
      else if (kind === 'scen') S.ai.scen = E.cleanAiScenarios(obj);
      else S.ai.sugg = E.cleanAiSuggestions(obj, p);
    } catch (e) {
      if (e && e.code === 'not_granted') { S.ai.busy = false; S.ai.job = null; renderAI(false); return; }
      if (!(e && e.name === 'AbortError')) toast(t('aiError', { m: (e && (e.message || e.code)) || e }), 'error');
    }
    S.ai.busy = false; S.ai.job = null; S.ai.abort = null; renderAI(true);
  }
  /* ---------- AI estimates for the one-page inputs (investment, selling price, raw materials) ---------- */
  const enT = k => (T[k] ? T[k][0] : k);
  /** The website's reference library, as the AI sees it: key, product, plant, size and what the cost covers. */
  function refLibText() {
    return Object.keys(E.REF_PLANTS).map(k => { const R = E.REF_PLANTS[k]; return `${k}: ${R.product[0]} — ${R.name[0]} — ${R.cap} ${R.unit}/yr — ${R.scope[0]}`; }).join('\n');
  }
  /** One button for the whole project: Claude reads the description and fills what the user has not typed (capacity, location, plant type,
   * price, raw materials, utilities, investment; for a cost reduction the investment and the saving). The user's own values are kept and passed on as facts. */
  /** Puts the values a description states into the project, tagged "From your description". A value the user typed is never replaced.
   * Stated basis: kept as the cash flows. Model basis: mapped onto the plant model (money converted to OMR). */
  function applyDescGiven(p, X) {
    const s = p.simple; s.descSet = s.descSet || {}; s.descQuotes = s.descQuotes || {}; s.userSet = s.userSet || {};
    const stated = s.basis === 'stated', fx = !stated && X.currency === 'USD' ? 0.3845 : 1, G = Object.assign({}, X.given), applied = [];
    if (stated && !hasV(G.annualBenefit) && G.capacity > 0 && G.price > 0) { G.annualBenefit = G.capacity * G.price * (hasV(G.utilization) ? G.utilization : 100) / 100; X.quotes.annualBenefit = 'capacity × price' + (hasV(G.utilization) ? ' × ' + G.utilization + '%' : ''); }
    if (stated && !hasV(G.annualBenefit) && G.saving > 0) G.annualBenefit = G.saving;
    const put = (k, v, q) => { if (s.userSet[k] && hasV(s[k])) return; s[k] = v; s.descSet[k] = true; if (q) s.descQuotes[k] = q; if (s.aiSet) delete s.aiSet[k]; applied.push(k); };
    for (const k of Object.keys(G)) {
      const v = E.DESC_MONEY.includes(k) ? G[k] * fx : G[k], q = X.quotes[k];
      if (stated) { if (E.STATED_KEYS.includes(k)) put(k, v, q); else if (k === 'location') put(k, v, q); continue; }
      if (['marr', 'life', 'buildYears', 'taxRate', 'wcPct', 'loanPct', 'loanRate', 'loanYears', 'costEsc', 'utilization', 'capacity', 'price', 'raw', 'location'].includes(k)) put(k, v, q);
      else if (k === 'unit') { if (!s.userSet.unit) { s.unit = v; s.descSet.unit = true; } }
      else if (k === 'benefitEsc') put('priceEsc', v, q);
      else if (k === 'annualCost') put('other', v, q);
      else if (k === 'saving' && s.kind === 'saving') { put('saving', v, q); s.savMode = 'direct'; }
      else if (k === 'invTotal' && !(s.userSet.inv)) { s.inv = Object.assign(s.inv || {}, { method: 'total', total: v }); s.descSet.inv = true; if (q) s.descQuotes.inv = q; applied.push('inv'); }
    }
    if (stated && X.currency && !(s.descSet.currencyUser)) { p.info.currency = X.currency; s.descSet.currency = true; }
    if (!stated) p.info.currency = 'OMR';
    return applied;
  }
  /* The same description must give the same answer: each AI reply that worked is kept in this browser, keyed by its exact prompt,
   * and reused when the same prompt comes again (a new project with the same description, or pressing Estimate again). */
  const AI_CACHE = 'ofc.aiCache.v1';
  function hashTxt(x) { let h = 2166136261 >>> 0; for (let i = 0; i < x.length; i++) { h ^= x.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36) + x.length.toString(36); }
  function aiCacheGet(prompt) { try { const c = JSON.parse(localStorage.getItem(AI_CACHE) || '{}'); return c[hashTxt(prompt)] || null; } catch (e) { return null; } }
  function aiCachePut(prompt, text) { try { const c = JSON.parse(localStorage.getItem(AI_CACHE) || '{}'), k = hashTxt(prompt); c[k] = text; const keys = Object.keys(c); if (keys.length > 40) for (const x of keys.slice(0, keys.length - 40)) delete c[x]; localStorage.setItem(AI_CACHE, JSON.stringify(c)); } catch (e) { /* storage full or blocked */ } }
  async function askAi(sample, prompt, signal) { const hit = aiCacheGet(prompt); if (hit) return { text: hit, cached: true }; const res = await sample([{ role: 'user', content: prompt }], { signal, cache: false, modelTier: 'default', temperature: 0 }); return { text: (res && res.text) || '', cached: false }; }
  /** What the user is asked to fill is decided by rules, not by the AI's mood: a plant is always estimated in full; a stated problem asks only for
   * the figures it cannot work without (investment, yearly benefit, life). The MARR is never asked: 8% unless the description states one. */
  function descAskList(s, X) {
    if (s.basis !== 'stated') return [];
    return E.statedMissing(s).filter(k => k !== 'marr').map(k => { const a = X && (X.ask || []).find(x => x.key === k); return { key: k, question: (a && a.question) || t('si_m_' + k) }; });
  }
  async function aiFill() {
    const p = cur(); if (!p || !p.simple || S.ai.busy || isReadOnly()) return;
    const s = p.simple, name = (p.info.name || '').trim(), desc = (s.desc || '').trim();
    s.userSet = s.userSet || {}; s.aiSet = s.aiSet || {};
    if (!desc && !name) { toast(t('ai_needDesc'), 'error'); const f = document.getElementById('f_simple_desc'); if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); } return; }
    /* first, without any AI: the MARR, tax rate, life and construction time the description states in the usual words */
    if (desc && s.descRead !== desc && s.descSet && s.descSet.marr && !(s.userSet && s.userSet.marr)) { s.marr = 8; delete s.descSet.marr; }   // a MARR from an earlier description does not carry over
    if (desc) { const L = E.parseDescription(desc); if (Object.keys(L.given).length) { pushHist(p, ''); applyDescGiven(p, { given: L.given, quotes: L.quotes, currency: p.info.currency || 'OMR' }); E.applySimple(p, S.lang); touch(p); } }
    const sample = await getSampler();
    if (!sample) { S.aiNone = true; toast(t('aiUnavailable'), 'error'); if (S.view === 'wizard') { const y = window.scrollY; render(); window.scrollTo({ top: y }); } return; }
    /* second, Claude reads the whole description: which kind of problem it is, every value it states, what to ask and what to estimate */
    if (desc && s.descRead !== desc) {
      S.ai.busy = true; S.ai.fill = 'all'; S.ai.abort = new AbortController(); refreshSimpleAi();
      let X = null;
      try {
        const pr = extractPrompt(s, desc), res = await askAi(sample, pr, S.ai.abort.signal);
        X = E.cleanAiExtract(E.extractJson(res.text));
        if (X && !res.cached) aiCachePut(pr, res.text);
      } catch (e) {
        S.ai.busy = false; S.ai.fill = null; S.ai.abort = null;
        if (e && e.code === 'not_granted') S.aiNone = true; else if (!(e && e.name === 'AbortError')) toast(t('aiError', { m: (e && (e.message || e.code)) || e }), 'error');
        if (S.view === 'wizard') { const y = window.scrollY; render(); window.scrollTo({ top: y }); } return;
      }
      S.ai.busy = false; S.ai.fill = null; S.ai.abort = null;
      if (X) {
        pushHist(p, '');
        if (!(s.userSet && s.userSet.basis)) s.basis = X.basis;
        s.descSet = {}; s.descQuotes = {};   // a new reading replaces the old tags (the values stay until replaced)
        applyDescGiven(p, X);
        if (!s.descSet.marr && !(s.userSet && s.userSet.marr) && !hasV(s.marr)) s.marr = 8;   // not stated → 8%
        s.descRead = desc; s.descWhy = X.why; s.descAsk = descAskList(s, X); s.descEst = X.estimate; s.descEstWhy = X.estimateWhy; s.aiRan = new Date().toLocaleDateString('en-CA');
        E.applySimple(p, S.lang); touch(p);
        if (s.basis === 'stated') { toast(t(E.statedMissing(s).length ? 'st_readAsk' : 'st_readOk'));
          if (S.view === 'wizard') { const y = window.scrollY; render(); window.scrollTo({ top: y }); const r = document.getElementById('siReview'); if (r) r.scrollIntoView({ block: 'start', behavior: 'smooth' }); } return; }
      }
    }
    if (s.basis === 'stated') { if (S.view === 'wizard') { const y = window.scrollY; render(); window.scrollTo({ top: y }); } return; }
    const sav = s.kind === 'saving', askedOf = () => false;   // a plant is always estimated in full (see descAskList)
    const mine = k => (!!s.userSet[k] || !!(s.descSet && s.descSet[k])) && (k === 'location' || k === 'plantType' || k === 'unit' || k === 'name' ? true : hasV(s[k]));
    const given = {};
    if (mine('name') && name) given.productName = name;
    if (sav) {
      if (s.savMode === 'compare' && hasV(s.costNow) && hasV(s.costAfter)) { given.yearlyOperatingCostNowOMR = num(s.costNow); given.yearlyOperatingCostAfterOMR = num(s.costAfter); }
      if (s.savMode === 'direct' && mine('saving')) given.yearlySavingOMR = num(s.saving);
    } else {
      if (mine('capacity')) { given.capacityPerYear = num(s.capacity); given.unit = s.unit || 'tonnes'; }
      if (mine('price')) given.sellingPriceOMRperUnit = num(s.price);
      if (mine('raw')) given.rawMaterialsOMRperUnit = num(s.raw);
    }
    for (const k of ['marr', 'life', 'buildYears', 'taxRate', 'utilization', 'other']) if (s.descSet && s.descSet[k] && hasV(s[k])) given[k === 'other' ? 'otherYearlyCostOMR' : k] = num(s[k]);
    if (s.descSet && s.descSet.inv) given.fixedCapitalOMR = num(s.inv.total);
    if (mine('location')) given.location = s.location;
    if (mine('plantType')) given.plantType = s.plantType;
    const qa = (s.aiQA || []).length ? s.aiQA.map(x => ({ question: x.q, answer: x.a })) : undefined;
    const types = Object.keys(E.PLANT_TYPES).map(k => `${k} = ${enT('si_pt_' + k)}`).join('; ');
    const rng = `"lowFactor":multiplier for a low estimate (0.4–1, default 0.7),"highFactor":multiplier for a high estimate (1–2.5, default 1.5),"rangeReason":"why the range is this wide","excludes":["what the cost leaves out, e.g. land, working capital"],"assumptions":["key assumptions you made"],"neededInfo":["what information would make the estimate firmer, most useful first"]`;
    const ask = [`"project": {"product":"short product name"${sav ? '' : ',"capacity":output per year as a number,"unit":one of "tonnes","kg","m3","litres","units","mwh"'},"location":one of ${JSON.stringify(E.SIMPLE_PRESETS)} (the site the description names or implies; "other" if none),"plantType":one of ${Object.keys(E.PLANT_TYPES).map(k => '"' + k + '"').join(',')} (${types})${sav ? '' : ',"plotArea":land the plant needs in m² (process units, storage, utilities, roads)'},"assumed":[the keys among capacity, location, plantType${sav ? '' : ', landArea'} that you had to assume because the description does not say]}`];
    if (sav) {
      if (!(s.descSet && s.descSet.inv) && !askedOf('invTotal')) ask.push(`"investment": installed cost of the change described (equipment, installation, engineering), as {"cost":number,"currency":"USD" or "OMR","year":cost year,"items":[{"item":"","cost":number}],"source":"","confidence":"low|medium|high",${rng},"notes":""}`);
      if (!given.yearlySavingOMR && !given.yearlyOperatingCostNowOMR && !askedOf('saving')) ask.push(`"saving": the yearly operating-cost saving this change typically brings, as {"value":number per year,"currency":"USD" or "OMR","low":lowest typical value,"high":highest typical value,"basis":"","source":"","confidence":"low|medium|high"}`);
    } else if (!(s.descSet && s.descSet.inv) && !askedOf('invTotal')) {
      ask.push(`"investment": the fixed capital (no working capital) of the plant. If one plant in the REFERENCE LIBRARY makes the same product by a similar process, reply {"reference":"its key",${rng},"notes":""} and the website will use that plant's published figures. Otherwise reply {"reference":"none","plant":"name and process of a benchmark plant","capacity":number per year,"unit":"same unit as the project","cost":number,"currency":"USD" or "OMR","year":year the cost applies to,"exponent":cost-capacity exponent (0.6 unless you know better),"source":"company or publication, or general industry knowledge","confidence":"low|medium|high",${rng},"notes":""}`);
    }
    if (!sav) {
      if (!given.sellingPriceOMRperUnit && !askedOf('price')) ask.push(`"price": recent average plant-gate or FOB selling price per unit of product for buyers in the region, as {"value":number,"currency":"USD" or "OMR","low":lowest typical recent price,"high":highest typical recent price,"basis":"","source":"","confidence":"low|medium|high"}`);
      if (!given.rawMaterialsOMRperUnit && !askedOf('raw')) ask.push(`"raw": raw materials and feedstock per unit of product (not utilities or labour), as {"items":[{"material":"","perUnit":quantity per unit of product,"unit":"unit of that quantity","price":typical price per unit of the material,"priceLow":lowest typical recent price,"currency":"USD" or "OMR","priceUnit":"e.g. per tonne"}],"basis":"","confidence":"low|medium|high"}`);
      ask.push(`"utilities": electricity and water used per unit of product, as {"kwhPerUnit":number,"waterPerUnit":m³ per unit,"basis":"","confidence":"low|medium|high"}`);
    }
    const ctx = { description: desc.slice(0, 1500) || undefined, kind: sav ? 'cost reduction on an existing plant' : 'new plant or expansion', givenByTheUser: Object.keys(given).length ? given : undefined, answersToYourEarlierQuestions: qa };
    const canAsk = (s.aiQA || []).length < 2 && !s.aiNoAsk;
    const prompt = `You help a chemical-engineering student with a PRELIMINARY feasibility screening (AACE class 5, −30% to +50%) of a project in Oman.\n<project>${JSON.stringify(ctx)}</project>\n`
      + (sav ? '' : `<reference_library>\n${refLibText()}\n</reference_library>\n`)
      + `Read the description and fill in: ${ask.join('; ')}. Values in givenByTheUser are facts: keep them and build on them.\n`
      + (canAsk ? `If, and only if, an important detail is missing and cannot sensibly be assumed (what is made or changed, or — when it changes the answer a lot — the size or the process), reply instead with {"question":"one short targeted question","why":"what it changes","options":["2 to 4 typical answers"]} and nothing else. Otherwise assume typical values and list what you assumed. `
        : 'Do not ask questions: give your best estimate and state your assumptions. ')
      + `Rules: use real, typical figures you are confident about. Name a source only if you are confident it exists; otherwise write "general industry knowledge" and set confidence to low. Never invent a document title, link or statistic. The website does the unit conversion, scaling and cost-index escalation itself. Write text fields in ${S.lang === 'ar' ? 'Arabic' : 'English'}. Reply with one JSON object only, with exactly the keys asked.`;
    S.ai.busy = true; S.ai.fill = 'all'; S.ai.abort = new AbortController(); refreshSimpleAi();
    const used = [], want = ['project'].concat(s.descSet && s.descSet.inv || askedOf('invTotal') ? [] : ['investment']);
    try {
      const res = await askAi(sample, prompt, S.ai.abort.signal);
      const obj = E.extractJson(res.text) || {};
      /* every value that was asked for must come back: if one is missing or unusable, ask once more for just those */
      const keyOf = x => x.slice(1, x.indexOf('"', 1)), okVal = k => k === 'project' ? !!E.cleanAiProject(obj) : k === 'investment' ? !!E.cleanAiInvest(obj.investment ? obj : { investment: obj }, s)
        : k === 'raw' ? !!E.cleanAiRaw(obj) : k === 'utilities' ? !!E.cleanAiUtil(obj) : !!(obj[k] && E.cleanAiValue(obj, k));
      const isQ = !obj.investment && !obj.project && E.cleanAiQuestion(obj);
      const lack = isQ ? [] : ask.filter(x => !okVal(keyOf(x)));
      if (lack.length && lack.length < ask.length + 1) {
        const pr2 = prompt.replace(ask.join('; '), lack.join('; ')).replace(/If, and only if,[^]*?list what you assumed\. /, 'Do not ask questions: give your best estimate and state your assumptions. ');
        try { const r2 = await askAi(sample, pr2, S.ai.abort.signal), o2 = E.extractJson(r2.text) || {};
          for (const x of lack) { const k = keyOf(x); if (o2[k] != null) obj[k] = o2[k]; else if (k === 'investment' && (o2.reference || o2.cost)) obj.investment = o2; }
          if (!r2.cached && lack.every(x => okVal(keyOf(x)))) aiCachePut(pr2, r2.text); } catch (e2) { if (e2 && e2.name === 'AbortError') throw e2; }
      }
      if (!res.cached && !isQ && ask.every(x => okVal(keyOf(x)))) aiCachePut(prompt, res.text);
      const Q = !obj.investment && !obj.project ? E.cleanAiQuestion(obj) : null;
      if (Q && canAsk) { s.aiAsk = Q; touch(p); S.ai.busy = false; S.ai.fill = null; S.ai.abort = null; if (S.view === 'wizard') { const y = window.scrollY; render(); window.scrollTo({ top: y }); } const f = document.getElementById('aiAnswer'); if (f) f.focus(); return; }
      const when = new Date().toLocaleDateString('en-CA');
      pushHist(p, '');
      s.aiNotes = s.aiNotes || {}; p.aiApplied = Array.isArray(p.aiApplied) ? p.aiApplied : [];
      const setAi = (k, v, label) => { p.aiApplied.push({ path: 'simple.' + k, label, from: s[k], to: v, why: '', at: when }); s[k] = v; s.aiSet[k] = true; };
      const P = E.cleanAiProject(obj);
      if (P) { used.push('project');
        if (P.name && !mine('name') && !name) { p.info.name = P.name; s.aiSet.name = true; }
        if (!sav && P.capacity && !mine('capacity')) { s.unit = P.unit; s.aiSet.unit = true; setAi('capacity', P.capacity, 'Capacity per year'); }
        if (P.location && !mine('location')) setAi('location', P.location, 'Location');
        if (P.plantType && !mine('plantType')) setAi('plantType', P.plantType, 'Type of plant');
        if (!sav && P.landArea && !mine('landArea')) setAi('landArea', P.landArea, 'Plot area (m²)');
        s.aiAssumed = P.assumed || []; }
      const A = want.includes('investment') ? E.cleanAiInvest(obj.investment ? obj : { investment: obj }, s) : null;
      if (A) { const before = E.simpleFci(s).fci; s.aiAsk = null; s.inv = Object.assign(s.inv || {}, { method: 'ai', pick: 'low', ai: Object.assign(A, { at: when }) });   // the favourable end of the range
        used.push('investment');
        p.aiApplied.push({ path: 'simple.inv.ai', label: A.traceable ? 'Fixed capital investment (published reference plant, scaled by the website)' : 'Fixed capital investment (AI benchmark, scaled by the website)', from: before || '', to: Math.round(E.simpleFci(s).fci), why: A.basis + (A.source ? ' — ' + A.source : ''), at: when }); }
      for (const k of sav ? ['saving'] : ['price']) if (obj[k] && !mine(k) && !(k === 'saving' && given.yearlyOperatingCostNowOMR)) { want.push(k); const V = E.cleanAiValue(obj, k);
        if (V) { if (k === 'saving') s.savMode = 'direct'; V.typical = V.value; if (V.high > V.value) { V.value = V.high; V.fav = true; }   // a range → its favourable (high) end
          setAi(k, V.value, k === 'price' ? 'Selling price' : 'Yearly cost saving'); s.aiNotes[k] = Object.assign(V, { at: when }); used.push(k); } }
      if (!sav && obj.raw && !mine('raw')) { want.push('raw'); const R = E.cleanAiRaw(obj); if (R) { setAi('raw', R.value, 'Raw materials per unit'); s.aiNotes.raw = Object.assign(R, { at: when }); used.push('raw'); } }
      if (!sav && obj.utilities) { const U = E.cleanAiUtil(obj); if (U && !mine('kwh') && !mine('water') && !mine('util')) { s.kwh = U.kwh; s.water = U.water; s.aiSet.kwh = s.aiSet.water = true; s.aiNotes.util = Object.assign(U, { at: when }); used.push('utilities'); } }
      let fixedMsg = '';
      if (used.length) { s.aiRan = when; E.applySimple(p, S.lang);
        /* realism: an investment far from the plant's sales is almost always a unit slip (thousands, millions, per day); ask once more with the numbers */
        let RQ = E.simpleRealism(p); const invBad = () => RQ.issues.find(x => x.k === 'invLow' || x.k === 'invHigh'), invAsk = ask.find(x => x.startsWith('"investment"'));
        if (invBad() && invAsk && s.inv && s.inv.method === 'ai' && !mine('inv')) {
          const b0 = invBad(), fb = `\nCHECK: the investment you gave scales to a fixed capital of OMR ${Math.round(b0.fci).toLocaleString('en')} for ${num(s.capacity).toLocaleString('en')} ${s.unit || 'tonnes'} per year, while sales at that output are about OMR ${Math.round(RQ.rev).toLocaleString('en')} a year — a turnover ratio (sales ÷ fixed capital) of ${b0.turnover.toFixed(2)}. Process plants are usually near 1 (Peters & Timmerhaus). Check that "cost" is the FULL amount (not in thousands or millions), the currency, and that the benchmark capacity is per year in the same unit. Reply with the corrected "investment" only, in the same format.`;
          try { const pr3 = prompt.replace(ask.join('; '), invAsk).replace(/If, and only if,[^]*?list what you assumed\. /, '') + fb, r3 = await askAi(sample, pr3, S.ai.abort.signal);
            const A3 = E.cleanAiInvest(E.extractJson(r3.text) || {}, s);
            if (A3) { const keep = s.inv; s.inv = Object.assign({}, keep, { ai: Object.assign(A3, { at: when }) }); E.applySimple(p, S.lang); RQ = E.simpleRealism(p);
              if (invBad()) { s.inv = keep; E.applySimple(p, S.lang); RQ = E.simpleRealism(p); } else if (!r3.cached) aiCachePut(pr3, r3.text); }
          } catch (e3) { if (e3 && e3.name === 'AbortError') throw e3; }
        }
        /* then step back from the favourable end, AI values only, until the result is believable */
        const MR = E.simpleMakeRealistic(p, S.lang); s.realFix = MR.changed; if (MR.changed.length) fixedMsg = t('rl_fixedToast');
        touch(p); }
      const missed = want.filter(k => !used.includes(k));
      if (!used.length) toast(t('aiBadReply'), 'error'); else if (missed.length) toast(t('ai_partial'), 'error'); else toast(fixedMsg || t('ai_filled'));
    } catch (e) {
      if (e && e.code === 'not_granted') { S.aiNone = true; }
      else if (!(e && e.name === 'AbortError')) toast(t('aiError', { m: (e && (e.message || e.code)) || e }), 'error');
    }
    S.ai.busy = false; S.ai.fill = null; S.ai.abort = null;
    if (S.view === 'wizard') { const y = window.scrollY; render(); window.scrollTo({ top: y }); const r = document.getElementById('siReview'); if (r && s.aiRan) r.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  }
  /** The first AI step: read the description like an engineering-economy examiner would. */
  function extractPrompt(s, desc) {
    const keys = 'marr (% per year — MARR, minimum attractive/acceptable rate of return, discount rate or required return), life (years of operation, or the study period), buildYears (years of construction before operation starts; 1 when the investment is made at time 0), taxRate (income tax %), invTotal (initial or capital investment, total), annualBenefit (yearly revenue, receipts, savings or benefits in money), annualCost (yearly operating, maintenance and other expenses in money), salvage (market, salvage or resale value at the end), wcPct (working capital as % of yearly revenue), benefitEsc and costEsc (% change per year), loanPct (% of the investment borrowed), loanRate (loan interest %), loanYears, capacity (output per year), unit (tonnes, kg, m3, litres, units or mwh), price (selling price per unit), raw (raw materials cost per unit of product), utilization (% of capacity produced and sold), saving (yearly cost saving), location (one of ' + JSON.stringify(E.SIMPLE_PRESETS.filter(x => x !== 'other')) + ')';
    return `You read the description of a project for a feasibility / engineering-economy evaluation (Sullivan, Wicks & Koelling: PW, FW, AW, IRR, ERR, payback, B–C ratio).\n<description>${desc.slice(0, 1500)}</description>\n<kind_chosen_by_user>${s.kind === 'saving' ? 'cost reduction on an existing plant' : 'new plant or product'}</kind_chosen_by_user>\n`
      + `1. "given": copy every value the description STATES, using only these keys: ${keys}. Do not estimate anything here and do not convert currencies. If a yearly amount is stated as quantity × price (e.g. 300,000 kWh × $0.10/kWh), multiply it out. If revenue is stated as capacity × price × share sold, give capacity, price and utilization. In "quotes", give for each key a short quote (at most 12 words) from the description.\n`
      + `2. "basis": "stated" when the description already gives the project's cash flows — an investment and yearly receipts, savings, profit or expenses (a textbook problem, or a plant whose figures are known). The website will then use only the stated figures and add nothing else (no estimated labour, overheads, contingency, working capital or tax unless stated). "model" when it describes a plant or product whose costs and revenues still have to be estimated from capacity, prices and engineering factors.\n`
      + `3. "ask": the important inputs that are missing and that the user should give because they cannot sensibly be estimated for THIS description (for example the yearly saving of a specific change with no data). Never ask for the MARR: when it is not stated the website uses 8%. Each item {"key": one of the keys above, "question": one short question}. At most 4. Do not ask for what you can reasonably estimate, and ask nothing that is stated.\n`
      + `4. "estimate": the keys the website should estimate because they are missing but needed, and "estimateWhy": one sentence. For a "stated" problem with no tax, salvage or construction stated, these are simply zero / time 0 — do not list them.\n`
      + `5. "currency": the currency of the money amounts ("OMR", "USD", "EUR"…; "$" means USD; "RO" or "rial" means OMR).\n`
      + `Reply with one JSON object only: {"basis":"stated|model","why":"one sentence","currency":"","given":{},"quotes":{},"ask":[],"estimate":[],"estimateWhy":""}. Write "why", questions and "estimateWhy" in ${S.lang === 'ar' ? 'Arabic' : 'English'}.`;
  }
  function refreshSimpleAi() { document.querySelectorAll('[data-action=aiFill]').forEach(b => { b.disabled = true; b.innerHTML = esc(t('aiBusy')); }); }
  /** The note under a box Claude filled: basis, range, confidence, and the items behind a raw-material total. */
  function aiNoteHtml(s, k) {
    const N = s.aiNotes && s.aiNotes[k]; if (!N || !(hasV(s[k]) && Math.abs(num(s[k]) - num(N.value)) < 1e-9)) return '';
    const items = k === 'raw' && N.items ? `<ul class="ai-items">${N.items.map(x => `<li>${esc(x.material)}: ${esc(nf2.format(x.perUnit))} ${esc(x.qtyUnit)} × ${esc(nf2.format(x.price))} ${esc(x.cur)} ${esc(x.priceUnit)} = <b dir="ltr">${esc(moneyTxt(x.omr))}</b></li>`).join('')}</ul>` : '';
    const rng = N.fav && N.low && N.high ? ` · ${esc(t('ai_favHi', { lo: moneyTxt(N.low), hi: moneyTxt(N.high) }))}` : N.low && N.high ? ` · ${esc(t('si_range'))} ${esc(moneyTxt(N.low))} – ${esc(moneyTxt(N.high))}` : '';
    const favRaw = k === 'raw' && N.items && N.items.some(x => x.fav) ? ` · ${esc(t('ai_favLo'))}` : '';
    return `<div class="ai-note"><span class="badge ill">${esc(t('ai_badge', { d: N.at }))}</span> <span class="small">${esc(t('ai_conf_' + N.confidence))}${rng}${favRaw}${N.basis ? ' · ' + esc(N.basis) : ''}${N.source ? ' · ' + esc(N.source) : ''}</span>${items}</div>`;
  }
  function aiBtn(keys, label, primary) {
    const busy = S.ai.busy, ro = isReadOnly();
    return `<button type="button" class="btn sm ai-btn${primary ? ' pri' : ''}" data-action="aiFill" data-k="${keys.join(',')}"${busy || ro ? ' disabled' : ''}>${icon('spark')} ${esc(t(label))}</button>`;
  }

  /* ---------- AI study tools (market size both ways, critique, risk register, licences) ---------- */
  const STUDY_TASKS = {
    market: p => { const q = p.revenue.products[0] || {}; const u = q.unit || 'units';
      return `Estimate the yearly market this plant could sell into (Oman and the GCC, plus export markets if exportPct > 0), in ${u} per year, in two independent ways. `
        + `topDown: start from a broad total (regional or world demand) and narrow it down with shares. bottomUp: build it up from customer or user segments × their yearly use. `
        + `Give every step its value and basis. Use general knowledge; any statistic you rely on is approximate and must be checked against its original source, so say where it would be found, not that it is verified. `
        + `Format: {"topDown":{"value":number in ${u} per year,"steps":[{"text":"assumption","value":"number with unit","basis":"where it comes from"}]},"bottomUp":{"value":number,"steps":[...]},"note":"one or two sentences on why the two estimates differ and which assumption to check first"}`; },
    critique: () => 'Critique this whole feasibility study as a sceptical independent reviewer. Name the single weakest assumption: the input most likely to be wrong that would most change the verdict (use npvSensitivityAt20pct, the estimates used and the input warnings). Say why, and how to test it cheaply. Then give up to 4 things that could make the project fail. '
      + 'Format: {"weakest":{"assumption":"","why":"","test":""},"failures":[{"what":"","why":""}],"summary":"one sentence"}',
    risks: () => 'Draft a risk register for this project: 6 to 10 risks covering market, technical, construction, operating, financial, regulatory and HSE/environmental risks, each specific to this project. Give likelihood and impact as low, medium or high, and one practical mitigation. '
      + 'Format: {"risks":[{"risk":"","likelihood":"low|medium|high","impact":"low|medium|high","mitigation":""}]}',
    licences: () => 'List the licences, permits and approvals a project like this would typically need to check in Oman, given its type of plant and location, with the authority to ask and when in the project it is needed. Do not invent licence names, fees, decree numbers or legal references: if unsure, describe the approval generically (for example "environmental permit from the Environment Authority"). Everything must be confirmed with the authority or a legal specialist. '
      + 'Format: {"licences":[{"name":"","authority":"","when":"","note":""}]}'
  };
  async function aiStudy(kind) {
    const sample = await getSampler(); if (!sample) { toast(t('aiUnavailable'), 'error'); return; }
    const p = cur(); if (!p || S.ai.busy || isReadOnly()) return;
    const a = analysis(p, true);
    const langName = S.lang === 'ar' ? 'Arabic (Modern Standard Arabic)' : 'English';
    const rules = `You help with a PRELIMINARY feasibility screening of a project in Oman. Use the data in <project> and general engineering and business knowledge. Do not invent Oman regulations, prices, statistics or sources, and do not present any number as verified. Write the text fields in ${langName}. Reply with one JSON object only, no other text.\n<project>${projectContext(p, a)}</project>\n`;
    S.ai.busy = true; S.ai.study = kind; S.ai.abort = new AbortController(); refreshStudy();
    try {
      const res = await sample([{ role: 'user', content: rules + STUDY_TASKS[kind](p) }], { signal: S.ai.abort.signal, cache: false, modelTier: 'default' });
      const obj = E.extractJson(res && res.text);
      const when = new Date().toLocaleDateString('en-CA');
      let ok = false;
      if (obj) { pushHist(p, ''); (() => {
        p.study = p.study || {};
        if (kind === 'market') { const mk = E.cleanAiMarket(obj); if (mk) { p.study.market = Object.assign(mk, { at: when }); ok = true; } }
        else if (kind === 'critique') { const c = E.cleanAiCritique(obj); if (c) { p.study.critique = Object.assign(c, { at: when }); ok = true; } }
        else if (kind === 'licences') { const l = E.cleanAiLicences(obj); if (l.length) { p.study.licences = { items: l, at: when }; ok = true; } }
        else if (kind === 'risks') { const r = E.cleanAiRisks(obj); if (r.length) { p.tech = p.tech || {}; const have = new Set((p.tech.risks || []).map(x => (x.risk || '').toLowerCase()));
          p.tech.risks = (p.tech.risks || []).concat(r.filter(x => !have.has(x.risk.toLowerCase())).map(x => Object.assign(x, { ai: true }))).slice(0, 20); p.study.risksAt = when; ok = true; } }
      })(); if (ok) touch(p); }
      if (!ok) toast(t('aiBadReply'), 'error');
    } catch (e) {
      if (!(e && e.name === 'AbortError')) toast(t('aiError', { m: (e && (e.message || e.code)) || e }), 'error');
    }
    S.ai.busy = false; S.ai.study = null; S.ai.abort = null; refreshStudy();
  }
  function refreshStudy() { const el = document.getElementById('studyCard'); if (el) el.outerHTML = studyCard(cur()); }
  const lvTxt = v => t('lv_' + (v || 'medium'));
  function studyMarketHtml(p) {
    const mk = p.study && p.study.market; if (!mk) return '';
    const q = p.revenue.products[0] || {}, u = unitLabel(q.unit), ck = E.aiMarketCompare(p, mk);
    const f = v => v == null ? '–' : nf0.format(v) + ' ' + u;
    const est = (lbl, e) => e ? `<tr><td><b>${esc(t(lbl))}</b></td><td class="n" dir="ltr">${esc(f(e.value))}</td><td><ol class="st-steps">${e.steps.map(st => `<li>${esc(st.text)}${st.value ? ` — <b dir="auto">${esc(st.value)}</b>` : ''}${st.basis ? ` <span class="small muted">(${esc(st.basis)})</span>` : ''}</li>`).join('')}</ol></td></tr>` : '';
    const notes = [];
    if (ck.differ) notes.push(`<li class="warn">${esc(t('st_mkDiffer', { r: nf1.format(ck.ratio) }))}</li>`);
    else if (ck.ratio != null) notes.push(`<li>${esc(t('st_mkClose', { r: nf1.format(ck.ratio) }))}</li>`);
    if (ck.share != null) notes.push(`<li class="${ck.exceeds || ck.shareHigh ? 'warn' : ''}">${esc(t(ck.exceeds ? 'st_mkExceeds' : ck.shareHigh ? 'st_mkHigh' : 'st_mkShare', { s: Math.round(ck.share * 100) + '%', q: f(ck.planned) }))}</li>`);
    return `<div class="st-block"><h3 class="h4">${esc(t('st_market'))} <span class="badge ill">${esc(t('st_aiBadge', { d: mk.at }))}</span></h3>
      <div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('st_market'))}"><table><thead><tr><th>${esc(t('st_method'))}</th><th class="n">${esc(t('st_estimate'))}</th><th>${esc(t('st_steps'))}</th></tr></thead><tbody>${est('st_topDown', mk.topDown)}${est('st_bottomUp', mk.bottomUp)}</tbody></table></div>
      <ul class="st-notes">${notes.join('')}${mk.note ? `<li>${esc(mk.note)}</li>` : ''}</ul><p class="small">${esc(t('st_mkVerify'))}</p></div>`;
  }
  function studyCritiqueHtml(p) {
    const c = p.study && p.study.critique; if (!c) return '';
    return `<div class="st-block"><h3 class="h4">${esc(t('st_critique'))} <span class="badge ill">${esc(t('st_aiBadge', { d: c.at }))}</span></h3>
      ${c.weakest.assumption ? `<p><b>${esc(t('st_weakest'))}</b> ${esc(c.weakest.assumption)}${c.weakest.why ? ` — ${esc(c.weakest.why)}` : ''}</p>${c.weakest.test ? `<p class="small"><b>${esc(t('st_test'))}</b> ${esc(c.weakest.test)}</p>` : ''}` : ''}
      ${c.failures.length ? `<p style="margin-bottom:4px"><b>${esc(t('st_failures'))}</b></p><ul>${c.failures.map(x => `<li>${esc(x.what)}${x.why ? ` — <span class="small">${esc(x.why)}</span>` : ''}</li>`).join('')}</ul>` : ''}
      ${c.summary ? `<p class="small">${esc(c.summary)}</p>` : ''}</div>`;
  }
  function studyRisksHtml(p) {
    const rks = (p.tech && p.tech.risks) || []; if (!rks.length && !(p.study && p.study.risksAt)) return '';
    const lvl = [['low', t('lv_low')], ['medium', t('lv_medium')], ['high', t('lv_high')]];
    return `<div class="st-block"><h3 class="h4">${esc(t('st_risks'))}${p.study && p.study.risksAt ? ` <span class="badge ill">${esc(t('st_aiBadge', { d: p.study.risksAt }))}</span>` : ''}</h3><p class="small">${esc(t('st_risksHelp'))}</p>
      ${rowsTable(p, 'tech.risks', 'risk', [{ k: 'risk', label: t('tc_risk'), type: 'text' }, { k: 'likelihood', label: t('tc_likelihood'), type: 'select', options: lvl }, { k: 'impact', label: t('tc_impact'), type: 'select', options: lvl }, { k: 'mitigation', label: t('tc_mitigation'), type: 'text' }], t('st_risks'))}</div>`;
  }
  function studyLicencesHtml(p) {
    const l = p.study && p.study.licences; if (!l) return '';
    return `<div class="st-block"><h3 class="h4">${esc(t('st_licences'))} <span class="badge ill">${esc(t('st_aiBadge', { d: l.at }))}</span></h3>
      <div class="alert warn">${icon('warn')}<span>${esc(t('st_licWarn'))}</span></div>
      <div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('st_licences'))}"><table><thead><tr><th>${esc(t('st_licName'))}</th><th>${esc(t('st_licAuth'))}</th><th>${esc(t('st_licWhen'))}</th></tr></thead><tbody>
      ${l.items.map(x => `<tr><td><b>${esc(x.name)}</b>${x.note ? `<br><span class="small">${esc(x.note)}</span>` : ''}</td><td>${esc(x.authority || '–')}</td><td>${esc(x.when || '–')}</td></tr>`).join('')}</tbody></table></div></div>`;
  }
  function studyCard(p) {
    if (!p) return '';
    const sav = !!(p.simple && p.simple.kind === 'saving'), ro = isReadOnly(), busy = S.ai.busy;
    const btn = (k, l) => `<button class="btn sm${S.ai.study === k ? ' pri' : ''}" data-action="aiStudy" data-k="${k}"${busy || ro ? ' disabled' : ''}>${icon('spark')} ${esc(t(l))}</button>`;
    return `<section class="card study" id="studyCard"><h2 class="h3">${esc(t('sd_title'))}</h2><p class="small" style="margin-top:0">${esc(t('sd_help'))}</p>
      <div class="btns">${sav ? '' : btn('market', 'st_bMarket')}${btn('critique', 'st_bCritique')}${btn('risks', 'st_bRisks')}${btn('licences', 'st_bLicences')}</div>
      ${S.ai.study ? `<p class="small" role="status">${esc(t('aiBusy'))} <button class="linkbtn" data-action="aiStop">${esc(t('aiStop'))}</button></p>` : ''}
      ${sav ? '' : studyMarketHtml(p)}${studyCritiqueHtml(p)}${studyRisksHtml(p)}${studyLicencesHtml(p)}</section>`;
  }
  function projectContext(p, a) {
    const m = a.m, r = a.res, s = m.steadyPeriod;
    const en = k => (T[k] ? T[k][0] : k);
    const mc = mcFresh(p);
    return JSON.stringify({
      project: { name: p.info.name, sector: en('sec_' + p.info.sector), governorate: en('gov_' + p.info.governorate), type: en('pt_' + p.info.projectType), constructionYears: r.C, operatingYears: r.OY, sample: !!p.sample, mode: p.mode },
      products: p.revenue.products.map((q, i) => ({ name: prodNameEn(q, i), unit: q.unit, capacityPerYear: num(q.capacity), priceOMR: num(q.price), soldPct: num(q.salesShare), exportPct: num(q.exportShare) })),
      utilization: { steadyPct: num(p.revenue.utilization), rampUpPct: p.revenue.ramp }, priceEscalationPct: num(p.revenue.priceEsc), costEscalationPct: num(p.opex.costEsc), otherRevenueOMR: num(p.revenue.otherRevenue),
      capexOMR: Object.fromEntries(['land', 'building', 'equipment', 'installation', 'infrastructure', 'engineering', 'licenses', 'preOperating'].map(k => [k, num(p.capex[k])])), contingencyPct: num(p.capex.contingencyPct),
      workingCapital: { method: p.capex.wcMode, pctRevenue: num(p.capex.wcPct), amount: num(p.capex.wcAmount), days: { receivables: num(p.capex.recvDays), stock: num(p.capex.invDays), payables: num(p.capex.payDays) } },
      operatingCostsYear1OMR: r.opexLines.map(l => ({ item: l.name || en('op_' + l.key), type: l.type, basis: l.basis, entered: num(l.amount), year1: Math.round(l.values[r.opStart]) })),
      staffing: m.staff.enabled ? { jobs: m.staff.jobs, omaniPct: Math.round(m.staff.omaniPct), annualCostOMR: Math.round(m.staff.total) } : { jobs: num(p.impact.jobs), omaniPct: num(p.impact.omaniPct) },
      financing: { equityOMR: Math.round(m.equityInvested), grantOMR: m.grant, facilities: r.facilities.map(f => ({ type: f.type, amountOMR: Math.round(f.amount), ratePct: +(f.rate * 100).toFixed(2) })), taxRatePct: num(p.fin.taxRate), taxDepreciation: m.taxMode, requiredReturnPct: num(p.fin.discountRate), minDSCRRequired: num(p.fin.minDSCR) },
      results: { decision: a.dec.status, reasons: a.dec.reasons.map(x => en(x.k)), confidence: a.conf.level, initialInvestmentOMR: Math.round(m.initialInvestment), steadyYear: m.steadyYear, revenueOMR: Math.round(m.revenue), opexOMR: Math.round(m.opex), ebitdaOMR: Math.round(m.ebitda), netProfitOMR: Math.round(m.netProfit),
        npvOMR: Math.round(m.npv), projectIRRPct: m.irr.value == null ? null : +(m.irr.value * 100).toFixed(1), equityIRRPct: m.hasLoan && m.equityIrr.value != null ? +(m.equityIrr.value * 100).toFixed(1) : null,
        paybackYears: m.paybackSimple == null ? 'never' : +m.paybackSimple.toFixed(1), breakEvenUtilizationPct: m.breakEven.accounting ? +m.breakEven.accounting.utilization.toFixed(1) : null, minDSCR: m.minDSCR == null ? null : +m.minDSCR.toFixed(2),
        npvSensitivityAt20pct: (a.torn || []).map(x => ({ input: x.v, npvMinus20: Math.round(x.lo), npvPlus20: Math.round(x.hi) })),
        riskSimulation: mc ? { runs: mc.n, probNpvNegative: +mc.probNeg.toFixed(2), p10: Math.round(mc.p10), p50: Math.round(mc.p50), p90: Math.round(mc.p90) } : 'not run',
        monthlyLiquidity: { peakFundingOMR: Math.round(a.monthly.peakFunding), fundingGapOMR: Math.round(a.monthly.fundingGap) } },
      onePage: p.simple ? { kind: p.simple.kind === 'saving' ? 'cost reduction on an existing plant (revenue = yearly saving)' : 'new plant selling a product', typeOfPlant: en('si_pt_' + (p.simple.plantType || 'fluid')), location: p.simple.location, marrPct: num(p.simple.marr),
        estimatesUsed: E.simpleEstimateRows(p.simple).map(r => ({ input: en(r.k === 'fci' ? 'si_fciShort' : 'si_' + r.k), value: Math.round(r.value * 100) / 100, unit: r.unit, basis: en(r.basis) })) } : null,
      riskRegister: ((p.tech && p.tech.risks) || []).filter(x => x.risk).map(x => x.risk),
      inputWarnings: a.val.warnings.map(w => en(w.k)).concat(a.val.errors.map(e => 'ERROR: ' + en(e.k)))
    });
  }
  const prodNameEn = (q, i) => (q && q.name && q.name.trim()) || ('Product ' + (i + 1));
  async function aiAsk(kind, question) {
    const sample = await getSampler(); if (!sample) { renderAI(false); return; }
    const p = cur(); if (!p || S.ai.busy) return;
    const a = analysis(p, true);
    const langName = S.lang === 'ar' ? 'Arabic (Modern Standard Arabic)' : 'English';
    const task = kind === 'explain' ? 'Explain in plain language what these results mean for the decision, what drives them, and the three most useful next steps.'
      : kind === 'review' ? 'Review the assumptions for internal consistency and plausibility using only this data and general business logic. List the assumptions that look optimistic, inconsistent or missing, why, and what evidence would firm each up. Do not claim market facts.'
        : question;
    const display = kind === 'explain' ? t('aiExplain') : kind === 'review' ? t('aiReview') : question;
    const intro = `You are a careful, friendly financial analyst helping someone in Oman understand a PRELIMINARY feasibility screening produced by a calculator (not a bankable study). Use only the data in <project>. Do not invent Oman regulations, fees, incentives, market prices or statistics; when something must be confirmed, say who to ask (bank, tax adviser, the relevant ministry or authority). Explain any finance term in a few words. Write in ${langName}. Use short paragraphs and '- ' bullet lists; bold key numbers with **. Keep it under about 250 words. Money is in Omani Rial (OMR).\n<project>${projectContext(p, a)}</project>\n\nTask: `;
    if (kind !== 'question' || !S.ai.messages.length) S.ai.messages = [{ role: 'user', content: intro + task, display }];
    else S.ai.messages.push({ role: 'user', content: question, display });
    S.ai.busy = true; S.ai.text = ''; S.ai.abort = new AbortController(); renderAI(true);
    try {
      const res = await sample(S.ai.messages.map(m => ({ role: m.role, content: m.content })), {
        signal: S.ai.abort.signal, cache: false, modelTier: 'default',
        onText: ({ text }) => { S.ai.text = text; const live = document.getElementById('aiLive'); if (live) live.innerHTML = md(text); }
      });
      S.ai.messages.push({ role: 'assistant', content: res.text || S.ai.text });
    } catch (e) {
      if (e && e.code === 'not_granted') { S.ai.busy = false; renderAI(false); return; }
      const partial = (e && e.text) || S.ai.text;
      if (partial) S.ai.messages.push({ role: 'assistant', content: partial });
      if (!(e && e.name === 'AbortError')) toast(t('aiError', { m: (e && (e.message || e.code)) || e }), 'error');
      if (!partial) S.ai.messages.pop();
    }
    S.ai.busy = false; S.ai.text = ''; S.ai.abort = null; renderAI(true);
  }

/* app/21_cloud.js — Optional cloud sync, sharing and comments.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- cloud sync & sharing (db + user capabilities) ---------- */
  const withTimeout = (pr, ms) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), ms))]);
  async function cloudInit() {
    if (!SV.offered('db')) return;
    S.cloud.status = 'syncing'; updateCloudBadge();
    let db = null, user = null;
    try { [db, user] = await Promise.all([SV.get('db'), SV.get('user')]); } catch (e) { }
    const uid = user ? await user.id() : null;
    if (!db || !uid) { S.cloud.status = 'local'; updateCloudBadge(); return; }
    S.cloud = { status: 'syncing', db, user, uid };
    try {
      const snap = await withTimeout(db.collection('data/users/' + uid).get(), 10000);
      const remote = {}; snap.docs.forEach(d => { const x = d.data(); if (x) remote[d.id] = x; });
      let changed = false;
      for (const id in remote) {
        const r = remote[id]; const i = S.projects.findIndex(p => p.id === id); const local = i >= 0 ? S.projects[i] : null;
        if (r.deleted) { if (local && (local.updatedAt || '') <= (r.updatedAt || '')) { S.projects.splice(i, 1); changed = true; } continue; }
        if (!r.project) continue;
        if (!E.looksLikeProject(r.project)) continue;
        if (!local) { S.projects.push(E.normalize(E.sanitizeData(r.project))); changed = true; }
        else if ((r.updatedAt || '') > (local.updatedAt || '')) { S.projects[i] = E.normalize(E.sanitizeData(r.project)); changed = true; }
      }
      for (const p of S.projects) { const r = remote[p.id]; if (!r || (!r.deleted && (p.updatedAt || '') > (r.updatedAt || ''))) S.dirty.add(p.id); }
      S.projects.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      try { const mine = await withTimeout(db.doc('shared/' + uid).get(), 10000); S.myShared = mine.exists ? ((mine.data() || {}).items || []) : []; } catch (e) { S.myShared = []; }
      S.cloud.status = 'on'; saveLocal(); updateCloudBadge();
      if (changed && S.view === 'home') render(); else if (S.view === 'home' || S.view === 'results') { const m = document.getElementById('main'); if (m && S.view === 'home') render(); }
      flushCloud(); loadShared();
    } catch (e) { S.cloud.status = 'error'; updateCloudBadge(); }
  }
  let flushing = false;
  async function flushCloud() {
    if (flushing || S.cloud.status !== 'on' || !S.dirty.size) return;
    flushing = true;
    const { db, uid } = S.cloud;
    try {
      while (S.dirty.size) {
        const id = [...S.dirty][0]; S.dirty.delete(id);
        const p = S.projects.find(x => x.id === id);
        const ref = db.doc('data/users/' + uid + '/' + id);
        if (!p) { await ref.set({ deleted: true, updatedAt: new Date().toISOString() }); await unshareRemote(id); continue; }
        await ref.set({ project: JSON.parse(JSON.stringify(p)), updatedAt: p.updatedAt || new Date().toISOString() });
        if (p.share && p.share.enabled) await pushShared(p); else if (S.myShared.some(x => x.pid === id)) await unshareRemote(id);
      }
    } catch (e) {
      console.warn('cloud save failed', e);
      if (e && (e.code === 'quota_exceeded' || e.code === 'invalid_argument' || e.code === 'revoked' || e.code === 'not_granted')) { S.cloud.status = 'error'; updateCloudBadge(); }
    } finally { flushing = false; }
    if (S.dirty.size && S.cloud.status === 'on') setTimeout(flushCloud, 1500);
  }
  async function pushShared(p) {
    const { db, uid } = S.cloud;
    await db.doc('shared/' + uid + '/projects/' + p.id).set({ project: JSON.parse(JSON.stringify(p)), updatedAt: p.updatedAt });
    const item = { pid: p.id, name: p.info.name || '', sector: p.info.sector, governorate: p.info.governorate, updatedAt: p.updatedAt };
    const items = S.myShared.filter(x => x.pid !== p.id).concat([item]);
    const before = JSON.stringify(S.myShared.find(x => x.pid === p.id) || null);
    S.myShared = items;
    if (before !== JSON.stringify(item)) await db.doc('shared/' + uid).set({ items, updatedAt: new Date().toISOString() });
  }
  async function unshareRemote(id) {
    if (!S.myShared.some(x => x.pid === id)) return;
    const { db, uid } = S.cloud;
    await db.doc('shared/' + uid + '/projects/' + id).delete();
    S.myShared = S.myShared.filter(x => x.pid !== id);
    await db.doc('shared/' + uid).set({ items: S.myShared, updatedAt: new Date().toISOString() });
  }
  async function loadShared() {
    const { db, uid, user } = S.cloud; if (!db) return;
    try {
      const snap = await withTimeout(db.collection('shared').get(), 10000);
      const items = [];
      snap.docs.forEach(d => { if (d.id === uid) return; const x = d.data() || {}; (x.items || []).forEach(it => items.push(Object.assign({ ownerId: d.id }, it))); });
      const ps = items.length && user ? await user.profiles([...new Set(items.map(i => i.ownerId))]) : {};
      items.forEach(i => { i.ownerName = (ps[i.ownerId] && ps[i.ownerId].name) || ''; });
      items.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      S.shared = { items, loaded: true };
    } catch (e) { S.shared = { items: [], loaded: true }; }
    const box = document.getElementById('sharedBox'); if (box) box.innerHTML = sharedList();
  }
  async function openShared(ownerId, pid) {
    S.rtab = 'overview'; S.drawer = 0;
    const { db } = S.cloud; if (!db) return;
    try {
      const d = await withTimeout(db.doc('shared/' + ownerId + '/projects/' + pid).get(), 10000);
      if (!d.exists) { toast(t('noShared'), 'warn'); return; }
      const raw0 = (d.data() || {}).project; if (!E.looksLikeProject(raw0)) throw new Error('not a project'); const proj = E.normalize(E.sanitizeData(raw0));
      const it = S.shared.items.find(x => x.ownerId === ownerId && x.pid === pid);
      S.viewShared = { project: proj, ownerId, ownerName: it ? it.ownerName : '' };
      S.currentId = proj.id; S.mc = null; S.whatIf = zeroWI(); S.ai = { messages: [], busy: false, text: '', abort: null, task: null };
      go('results');
    } catch (e) { toast(t('dlError', { m: e.code || e.message || e }), 'error'); }
  }
  function toggleShare() {
    const p = cur(); if (!p || isReadOnly()) return;
    if (S.cloud.status !== 'on') { toast(t('shareNeedsCloud'), 'warn'); return; }
    p.share = { enabled: !(p.share && p.share.enabled) };
    touch(p); saveNow();
    toast(p.share.enabled ? t('shareOn') : t('unshareBtn'));
    const y = window.scrollY; render(); window.scrollTo({ top: y });
  }
  /* comments */
  function vComments(p) {
    if (S.cloud.status !== 'on') return '';
    const shared = isReadOnly() || (p.share && p.share.enabled);
    return `<div class="sec-title"><h2>${esc(t('comments'))}</h2></div><div class="card" id="commentsBox">${shared ? `<div id="commentList"><div class="small">${esc(t('cloudSyncing'))}</div></div>
      <form class="ai-form" data-form="comment" style="margin-top:12px"><input type="text" id="commentInput" maxlength="2000" placeholder="${esc(t('addComment'))}"><button class="btn sm pri" type="submit">${esc(t('post'))}</button></form>` : `<p class="small">${esc(t('commentsNeedShare'))}</p><p class="small">${esc(t('shareHelp'))}</p>`}</div>`;
  }
  function subscribeComments() {
    const p = cur(); if (!p || S.cloud.status !== 'on') return;
    if (!(isReadOnly() || (p.share && p.share.enabled))) return;
    const { db } = S.cloud;
    try {
      const timer = setTimeout(() => { const l = document.getElementById('commentList'); if (l && !S.comments.items.length) l.innerHTML = `<div class="small">${esc(t('noComments'))}</div>`; }, 10000);
      const unsub = db.collection('comments/' + p.id + '/items').orderBy('at').limit(200).onSnapshot(snap => {
        clearTimeout(timer);
        S.comments.items = snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
        drawComments();
      }, () => { clearTimeout(timer); const l = document.getElementById('commentList'); if (l) l.innerHTML = `<div class="small">${esc(t('noComments'))}</div>`; });
      S.comments = { pid: p.id, items: [], unsub };
    } catch (e) { }
  }
  async function drawComments() {
    const l = document.getElementById('commentList'); if (!l) return;
    const items = S.comments.items;
    if (!items.length) { l.innerHTML = `<div class="small">${esc(t('noComments'))}</div>`; return; }
    const ids = [...new Set(items.map(c => c.authorId).filter(Boolean))];
    const ps = S.cloud.user && ids.length ? await S.cloud.user.profiles(ids) : {};
    l.innerHTML = '';
    for (const c of items) {
      const d = document.createElement('div'); d.className = 'cmt';
      const who = document.createElement('b'); who.textContent = c.authorId === S.cloud.uid ? t('you') : ((ps[c.authorId] && ps[c.authorId].name) || t('someone'));
      const when = document.createElement('span'); when.className = 'small'; when.textContent = ' · ' + new Date(c.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
      const txt = document.createElement('p'); txt.textContent = c.text;
      d.append(who, when, txt); l.appendChild(d);
    }
  }
  async function postComment(text) {
    const p = cur(); if (!p || !text.trim()) return;
    try { await S.cloud.db.collection('comments/' + p.id + '/items').add({ authorId: S.cloud.uid, text: text.trim().slice(0, 2000), at: new Date().toISOString() }); }
    catch (e) { toast(t('cantWrite'), 'warn'); }
  }

/* app/22_quick.js — Quick estimate.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- QUICK ---------- */
  /* unsaved quick estimate survives a closed tab or crash */
  const QDKEY = 'ofc.quickDraft'; let qdT = null;
  function saveQuickDraft(now) {
    const run = () => { qdT = null; const q = S.quickForm; if (!q) return; const has = q.name || q.investment !== '' || q.revenue !== '' || q.costs !== ''; if (has) lsSet(QDKEY, JSON.stringify({ at: new Date().toISOString(), form: q })); };
    if (now) { if (qdT) { clearTimeout(qdT); run(); } return; }
    clearTimeout(qdT); qdT = setTimeout(run, 500);
  }
  const clearQuickDraft = () => { clearTimeout(qdT); qdT = null; try { localStorage.removeItem(QDKEY); } catch (e) { } };
  function quickDraft() { try { const d = JSON.parse(lsGet(QDKEY) || 'null'); return d && d.form ? d : null; } catch (e) { return null; } }
  function initQuick() {
    if (!S.quickForm) S.quickForm = { name: '', sector: 'retail', governorate: 'muscat', projectType: 'new', investment: '', revenue: '', costs: '', years: 10, exportShare: 0, est: Object.assign({}, E.QUICK_DEFAULTS), userSet: [], savedId: null };
  }
  function qfld(path, label, o = {}) {
    const q = S.quickForm; const v = getPath(q, path); const id = 'q_' + path.replace(/\./g, '_');
    const isEst = path.startsWith('est.');
    const tag = isEst ? `<span class="badge ${q.userSet.includes(path.slice(4)) ? '' : 'quick'}" style="margin-inline-start:6px">${esc(q.userSet.includes(path.slice(4)) ? t('youSet') : t('estTag'))}</span>` : '';
    let c;
    if (o.type === 'select') c = `<select id="${id}" data-qpath="${path}" data-kind="text">${o.options.map(([a, b]) => opt(a, b, v)).join('')}</select>`;
    else if (o.type === 'text') c = `<input type="text" id="${id}" maxlength="200" data-qpath="${path}" data-kind="text" value="${esc(v)}">`;
    else c = `<input type="number" step="any" min="${o.min != null ? o.min : ''}" id="${id}" data-qpath="${path}" data-kind="number" value="${esc(v)}">`;
    if (o.unit) c = `<div class="inp">${c}<span>${esc(o.unit)}</span></div>`;
    return `<div class="field ${o.cls || ''}"><label for="${id}">${esc(label)}${tag}</label>${c}${o.help ? `<div class="help">${esc(o.help)}</div>` : ''}</div>`;
  }
  function vQuick() {
    const dr = !S.quickForm || (!S.quickForm.name && S.quickForm.investment === '' && !S.quickForm.savedId) ? quickDraft() : null;
    initQuick();
    const draftBar = dr ? `<div class="alert info" id="qDraft">${icon('info')}<span>${esc(t('pm_draftFound', { d: new Date(dr.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) }))}</span><span class="btns" style="margin-inline-start:auto"><button class="btn sm pri" data-action="qDraftRestore">${esc(t('pm_restore'))}</button><button class="btn sm" data-action="qDraftDiscard">${esc(t('pm_discard'))}</button></span></div>` : '';
    const ek = Object.keys(E.QUICK_DEFAULTS);
    return `<h1>${esc(t('qTitle'))}</h1><p class="sub">${esc(t('qHelp'))}</p>${draftBar}
    <div class="wiz"><div>
      <div class="card"><div class="form">
        ${qfld('name', t('f_name'), { type: 'text', cls: 'full' })}
        ${qfld('sector', t('f_sector'), { type: 'select', options: SECTORS.map(s => [s, t('sec_' + s)]) })}
        ${qfld('governorate', t('f_governorate'), { type: 'select', options: GOVS.map(s => [s, t('gov_' + s)]) })}
        ${qfld('projectType', t('f_projectType'), { type: 'select', options: PTYPES.map(s => [s, t('pt_' + s)]) })}
        ${qfld('years', t('q_years'), { min: 1 })}
        ${qfld('investment', t('q_investment'), { min: 0, unit: OMR() })}
        ${qfld('revenue', t('q_revenue'), { min: 0, unit: OMR(), help: t('q_revenueHelp') })}
        ${qfld('costs', t('q_costs'), { min: 0, unit: OMR() })}
        ${qfld('exportShare', t('f_exportShare'), { min: 0, unit: '%' })}
      </div></div>
      <div class="card"><h2 class="h3">${esc(t('qEstimated'))}</h2><div class="form">
        ${ek.map(k => qfld('est.' + k, t('e_' + k), { unit: ['constructionYears', 'assetLife'].includes(k) ? YRS() : k === 'wcMonths' ? (S.lang === 'ar' ? 'شهر' : 'months') : '%' })).join('')}
      </div></div>
    </div><aside class="side"><div class="card prev" id="quickResults"></div></aside></div><a class="quickBar" id="quickBar" href="#quickResults" hidden></a>`;
  }
  function quickProject() {
    const q = S.quickForm; const base = q.savedId ? S.projects.find(p => p.id === q.savedId) : null;
    const p = E.fromQuick(q, base ? JSON.parse(JSON.stringify(base)) : null);
    if (base) { p.id = base.id; p.createdAt = base.createdAt; }
    return p;
  }
  function renderQuickResults() {
    const box = document.getElementById('quickResults'); if (!box) return;
    const q = S.quickForm;
    if (!(num(q.revenue) > 0) || q.investment === '') { const qb0 = document.getElementById('quickBar'); if (qb0) qb0.hidden = true; box.innerHTML = `<h2 class="h3">${esc(t('livePreview'))}</h2><p class="small">${S.lang === 'ar' ? 'أدخل الاستثمار والإيرادات والتكاليف لرؤية النتيجة.' : 'Enter investment, revenue and costs to see the estimate.'}</p>`; return; }
    const p = quickProject(); const a = analysis(p); const m = a.m;
    const st = a.val.ok ? a.dec.status : 'invalid';
    { const qb = document.getElementById('quickBar'); if (qb) { qb.hidden = false; qb.innerHTML = `${st === 'invalid' ? `<span class="chip invalid">${esc(t('incomplete'))}</span>` : chip(st)}<span>NPV <b>${money(m.npv, true)}</b></span><span>IRR <b>${irrH(m.irr)}</b></span><span class="qbGo">${esc(t('qbSee'))}</span>`; } }
    box.innerHTML = `<h2 class="h3">${esc(t('livePreview'))} ${st === 'invalid' ? '' : chip(st)}</h2>
      <div class="kv"><span>${esc(t('k_initial'))}</span><b>${money(m.initialInvestment, true)}</b></div>
      <div class="kv"><span>${esc(t('k_ebitda'))}</span><b>${money(m.ebitda, true)}</b></div>
      <div class="kv"><span>${esc(t('k_np'))}</span><b>${money(m.netProfit, true)}</b></div>
      <div class="kv"><span>${esc(t('k_npv'))}</span><b>${money(m.npv, true)}</b></div>
      <div class="kv"><span>${esc(t('k_irr'))}</span><b>${irrH(m.irr)}</b></div>
      <div class="kv"><span>${esc(t('k_pb'))}</span><b>${yrsH(m.paybackSimple)}</b></div>
      <div class="kv"><span>${esc(t('k_roi'))}</span><b>${pctH(m.roi)}</b></div>
      <div class="kv"><span>${esc(t('confidence'))}</span><b>${esc(t('conf_' + a.conf.level))}</b></div>
      <ul class="issues w">${a.val.errors.concat(a.val.warnings).filter(e => !['w_allSold', 'w_contZero', 'w_taxNonStd'].includes(e.k)).map(e => `<li>${esc(msgFor(e))}</li>`).join('')}</ul>
      <p class="small">${esc(t('estimatedN', { n: p.estimated.length }))}</p>
      <div class="btns" style="flex-direction:column"><button class="btn pri" data-action="qSave">${esc(t('qSave'))} &amp; ${esc(t('open'))}</button><button class="btn" data-action="qContinue">${esc(t('qContinue'))}</button></div>`;
  }
  function saveQuick(toDetailed) {
    clearQuickDraft();
    const p = quickProject();
    if (toDetailed) { p.mode = 'advanced'; delete p.quick; if (!p.info.name) p.info.name = S.lang === 'ar' ? 'مشروع من التقدير السريع' : 'From quick estimate'; }
    p.updatedAt = new Date().toISOString();
    const i = S.projects.findIndex(x => x.id === p.id);
    if (i >= 0) S.projects[i] = p; else S.projects.unshift(p);
    S.viewShared = null; S.currentId = p.id; S.quickForm.savedId = p.id; S.dirty.add(p.id); saveNow();
    if (toDetailed) { S.quickForm = null; S.step = 1; go('wizard'); } else { toast(t('qSaved')); go('results'); }
  }

/* app/23_compare.js — Project comparison.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- COMPARE ---------- */
  /* comparison on a common basis: same discount rate, lifetimes via annual equivalent, scale via NPV per OMR invested */
  function cmpData(sel) {
    const as = sel.map(p => analysisSafe(p));
    const ok = as.filter(a => a && a.val.ok);
    const rates = [...new Set(ok.map(a => +(a.m.discountRate * 100).toFixed(2)))];
    const rc = (S.cmpRate != null && S.cmpRate !== '' ? +S.cmpRate : (rates.length ? Math.max(...rates) : 10)) / 100;
    const rows = sel.map((p, i) => { const a = as[i]; if (!a || !a.val.ok) return null; const m = a.m, r = a.res;
      const n = r.N - 1; const npvC = E.npv(rc, r.rows.projectCF); const eaa = E.eaa(npvC, rc, n);
      let adv = null; try { adv = E.adverseNpv(p); } catch (e) { }
      let weak = null; try { const st = E.stressTest(p); const c = st.combos.find(x => x.id === 'market'); weak = c ? c.npv : null; } catch (e) { }
      const be = m.breakEven.accounting && m.breakEven.accounting.utilization != null ? m.breakEven.accounting.utilization : null; const plan = num(p.revenue.utilization);
      const im = E.impact(r);
      return { p, a, m, r, C: r.C, OY: r.OY, n, rate: m.discountRate, npvC, pi: m.initialInvestment > 0 ? npvC / m.initialInvestment : null, eaa,
        debtShare: m.initialInvestment > 0 ? m.loanAmount / m.initialInvestment : 0, adv, weak, headroom: be == null ? null : plan - be, im }; });
    const v = rows.filter(Boolean);
    const notes = [];
    if (rates.length > 1) notes.push(t('cm_nRates', { r: rates.map(x => x + '%').join(', '), c: (rc * 100).toFixed(1) + '%' }));
    if (new Set(v.map(x => x.n)).size > 1) notes.push(t('cm_nLife'));
    if (v.length > 1) { const inv = v.map(x => x.m.initialInvestment).filter(x => x > 0); if (inv.length > 1 && Math.max(...inv) / Math.min(...inv) >= 3) notes.push(t('cm_nScale')); }
    if (v.some(x => x.m.hasLoan) && v.some(x => !x.m.hasLoan)) notes.push(t('cm_nDebt'));
    else if (v.length > 1 && Math.max(...v.map(x => x.debtShare)) - Math.min(...v.map(x => x.debtShare)) > 0.2) notes.push(t('cm_nDebt2'));
    if (rows.some(x => !x)) notes.push(t('cm_nInvalid'));
    return { as, rows, rc, notes };
  }
  function vCompare() {
    const sel = S.compare.map(id => S.projects.find(p => p.id === id)).filter(Boolean);
    const pick = `<div class="card"><p class="small" style="margin-top:0">${esc(t('cmpHelp'))}</p><div class="btns">${S.projects.map(p => `<label class="check" style="border:1px solid var(--line);border-radius:999px;padding:5px 11px"><input type="checkbox" data-action="cmpToggle" data-id="${p.id}"${S.compare.includes(p.id) ? ' checked' : ''}> ${esc(pname(p))}</label>`).join('') || esc(t('noProjects'))}</div></div>`;
    if (sel.length < 2) return `<h1>${esc(t('cmpTitle'))}</h1>${pick}`;
    const D = cmpData(sel); const R = D.rows;
    const best = (f, hi = true) => { const vals = R.map(x => x ? f(x) : null); const ok = vals.filter(v => v != null && Number.isFinite(v)); if (ok.length < 2) return -1; const b = hi ? Math.max(...ok) : Math.min(...ok); return vals.indexOf(b); };
    const row = (l, f, opt2 = {}) => { const bi = opt2.best ? best(opt2.best, opt2.hi !== false) : -1;
      return `<tr><td>${esc(l)}${opt2.help ? `<div class="small">${esc(opt2.help)}</div>` : ''}</td>${R.map((x, i) => `<td class="n${i === bi ? ' cbest' : ''}">${x ? f(x) : '–'}${i === bi ? ` <span class="star" aria-label="${esc(t('cm_best'))}" title="${esc(t('cm_best'))}">★</span>` : ''}</td>`).join('')}</tr>`; };
    const grp = k => `<tr class="cgrp"><th colspan="${R.length + 1}" scope="colgroup">${esc(t(k))}</th></tr>`;
    const yrsN = v => v == null ? '–' : N(String(v));
    return `<h1>${esc(t('cmpTitle'))}</h1>${pick}
      <div class="card"><div class="form" style="grid-template-columns:minmax(0,260px) 1fr;align-items:end"><div class="field"><label for="cmpRate">${esc(t('cm_rate'))}</label><div class="inp"><input id="cmpRate" type="number" step="0.5" min="0" max="50" value="${esc((D.rc * 100).toFixed(2).replace(/\.?0+$/, ''))}"><span>%</span></div></div><p class="small" style="margin:0 0 8px">${esc(t('cm_rateHelp'))}</p></div>
      ${D.notes.length ? `<div class="alert info">${icon('info')}<ul class="cm-notes">${D.notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      <div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('cmpTitle'))}"><table class="cmp"><thead><tr><th>${esc(t('metric'))}</th>${sel.map(p => `<th class="n">${esc(pname(p))}</th>`).join('')}</tr></thead><tbody>
      ${row(t('status'), x => chip(x.a.dec.status))}${row(t('confidence'), x => esc(t('conf_' + x.a.conf.level)))}
      ${grp('cm_gScale')}
      ${row(t('k_initial'), x => money(x.m.initialInvestment, true))}${row(t('cm_build'), x => yrsN(x.C))}${row(t('cm_opYears'), x => yrsN(x.OY))}${row(t('cm_rateOwn'), x => N(pctTxt(x.rate)))}
      ${grp('cm_gValue')}
      ${row(t('cm_npvC', { r: pctTxt(D.rc) }), x => money(x.npvC, true), { best: x => x.npvC })}
      ${row(t('cm_pi'), x => x.pi == null ? '–' : N(nf2.format(x.pi)), { best: x => x.pi, help: t('cm_piHelp') })}
      ${row(t('cm_eaa'), x => x.eaa == null ? '–' : money(x.eaa, true), { best: x => x.eaa, help: t('cm_eaaHelp') })}
      ${row(t('k_npv') + ' — ' + t('cm_ownRate'), x => money(x.m.npv, true))}
      ${grp('cm_gReturn')}
      ${row(t('k_irr'), x => irrH(x.m.irr), { best: x => x.m.irr.value })}${row(t('k_mirr'), x => x.m.mirr == null ? '–' : pctH(x.m.mirr), { best: x => x.m.mirr })}
      ${row(t('k_pb'), x => yrsH(x.m.paybackSimple), { best: x => x.m.paybackSimple, hi: false })}${row(t('k_dpb'), x => yrsH(x.m.paybackDiscounted), { best: x => x.m.paybackDiscounted, hi: false })}
      ${row(t('k_revenue'), x => money(x.m.revenue, true))}${row(t('k_np'), x => money(x.m.netProfit, true))}${row(t('k_margin'), x => pctH(x.m.profitMargin))}
      ${grp('cm_gFin')}
      ${row(t('cm_debtShare'), x => N(pctTxt(x.debtShare, 0)))}${row(t('grantAmt'), x => money(x.m.grant, true))}
      ${row(t('k_eirr'), x => x.m.hasLoan ? irrH(x.m.equityIrr) : esc(t('noLoan')))}${row(t('k_dscrMin'), x => x.m.hasLoan ? numH(x.m.minDSCR, 2) : esc(t('noLoan')), { best: x => x.m.hasLoan ? x.m.minDSCR : null })}
      ${grp('cm_gRisk')}
      ${row(t('cm_adverse'), x => x.adv ? money(x.adv.npv, true) + ` <span class="small">(${esc(t('v_' + x.adv.variable))})</span>` : '–', { best: x => x.adv ? x.adv.npv : null, help: t('cm_adverseHelp') })}
      ${row(t('cm_weak'), x => x.weak == null ? '–' : money(x.weak, true), { best: x => x.weak, help: t('cm_weakHelp') })}
      ${row(t('cm_headroom'), x => x.headroom == null ? esc(t('never')) : N((x.headroom >= 0 ? '+' : '') + x.headroom.toFixed(1) + ' pp'), { best: x => x.headroom, help: t('cm_headroomHelp') })}
      ${grp('cm_gImpact')}
      ${row(t('i_jobs'), x => numH(x.im.jobs), { best: x => x.im.jobs })}${row(t('i_omani'), x => numH(x.im.omaniJobs) + ' ' + pctH(x.im.omaniPct / 100, 0))}${row(t('i_invJob'), x => x.im.investmentPerJob == null ? '–' : money(x.im.investmentPerJob, true))}
      </tbody></table></div><p class="small">${esc(t('cm_foot'))}</p></div>
      <div class="grid g2" style="margin-top:16px"><div class="card"><h2 class="h3">${esc(t('cm_npvC', { r: pctTxt(D.rc) }))}</h2><div class="chart-box"><canvas id="cmpNPV" role="img" aria-label="${esc(t('cm_npvC', { r: pctTxt(D.rc) }))}"></canvas></div></div><div class="card"><h2 class="h3">${esc(t('cm_eaa'))}</h2><div class="chart-box"><canvas id="cmpIRR" role="img" aria-label="${esc(t('cm_eaa'))}"></canvas></div></div></div>`;
  }
  function drawCompare() {
    const sel = S.compare.map(id => S.projects.find(p => p.id === id)).filter(Boolean); if (sel.length < 2 || !window.Chart) return;
    const D = cmpData(sel); const labels = sel.map(p => pname(p).slice(0, 28)); const cols = [COLORS.c1, COLORS.c2, COLORS.c3, COLORS.c4];
    const o1 = baseOpts(mFmt, { interaction: { mode: 'nearest', intersect: true } }); o1.plugins.legend.display = false;
    mk('cmpNPV', { type: 'bar', data: { labels, datasets: [{ label: 'NPV', data: D.rows.map(x => x ? x.npvC : null), backgroundColor: cols, borderRadius: 4, maxBarThickness: 56 }] }, options: o1 });
    const o2 = baseOpts(mFmt, { interaction: { mode: 'nearest', intersect: true } }); o2.plugins.legend.display = false;
    mk('cmpIRR', { type: 'bar', data: { labels, datasets: [{ label: t('cm_eaa'), data: D.rows.map(x => x ? x.eaa : null), backgroundColor: cols, borderRadius: 4, maxBarThickness: 56 }] }, options: o2 });
  }

/* app/24_sources_help.js — Sources, help and services status.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- SOURCES ---------- */
  function vSources() {
    const L = (k) => `<a href="${SOURCES[k].url}" target="_blank" rel="noopener">${esc(SOURCES[k].label)}</a>`;
    const ar = S.lang === 'ar';
    const rows = [
      ['src_cit', '15%', L('pwcCit'), 'sourced', 'note_cit'], ['src_small', '3%', L('pwcCit'), 'sourced', 'note_small'], ['src_loss', ar ? '5 سنوات' : '5 years', L('pwcCit'), 'sourced', 'note_loss'],
      ['f_taxBuildingClass', '4% / 8% / 15% / 100%', L('pwcDed'), 'sourced', 'h_taxDep'], ['f_taxInfraClass', '10%', L('pwcDed'), 'sourced', 'ti_infra'], ['f_taxEquipPool', '15% / 33.33%', L('pwcDed'), 'sourced', 'tp_pool1'],
      ['f_omaniEmployerPct', '14.5%', L('pwcInd'), 'sourced', 'h_spfCeiling'], ['f_expatEmployerPct', '3%', L('pwcInd'), 'sourced', 'h_spfCeiling'],
      ['src_vat', '5%', L('pwcOther'), 'sourced', 'note_vat'], ['src_transfer', '3%', L('pwcOther'), 'sourced', 'note_transfer'], ['src_zones', ar ? '10 سنوات (حتى 30)' : '10 yrs (up to 30)', L('zonesLaw'), 'sourced', 'note_zones'],
      ['ft_murabaha', '—', L('pwcDed'), 'userOnly', 'h_islamic'],
      ['src_disc', '10%', '—', 'illus', 'note_disc'], ['src_int', '7%', '—', 'illus', 'note_int'], ['src_dscr', '1.25', '—', 'illus', 'note_dscr'],
      ['src_esc', '2% / 2.5%', '—', 'illus', 'note_esc'], ['src_lives', '25 / 20 / 10 yrs · 5% · 10%', '—', 'illus', 'note_lives'], ['src_scen', '±10%', '—', 'illus', 'note_scen'],
      ['riskTitle', '−15% … +20%', '—', 'illus', 'riskHelp'], ['f_otherBenefitsPct', '0%', '—', 'userOnly', 'h_otherBenefits'], ['src_fees', '—', '—', 'userOnly', 'note_fees']
    ];
    return `<h1>${esc(t('srcTitle'))}</h1><p class="sub">${esc(t('srcIntro'))}</p>
      <div class="card"><div class="tbl-wrap" tabindex="0" role="region" aria-label="${esc(t('tblRegion'))}"><table class="src-table"><thead><tr><th>${esc(t('colAssumption'))}</th><th>${esc(t('colValue'))}</th><th>${esc(t('colStatus'))}</th><th>${esc(t('colSource'))}</th></tr></thead><tbody>
      ${rows.map(([a, v, s, st, n]) => `<tr><td><b>${esc(t(a))}</b><div class="small">${esc(t(n))}</div></td><td class="n">${N(esc(v))}</td><td><span class="badge ${st === 'sourced' ? 'src' : 'ill'}" style="margin:0">${esc(t(st === 'sourced' ? 'sourced' : st === 'illus' ? 'illus' : 'userOnly'))}</span></td><td style="direction:ltr;text-align:start">${s}</td></tr>`).join('')}
      </tbody></table></div><p class="small">${esc(t('notInvented'))}</p></div>
      <div class="sec-title"><h2>${esc(t('authorities'))}</h2></div>
      <div class="links">${AUTHORITIES.map(([k, u]) => `<a href="${u}" target="_blank" rel="noopener"><b>${esc(t(k))}</b><span>${esc(t(k + 'D'))}</span><small>${esc(u.replace('https://', ''))}</small></a>`).join('')}</div>
      <div class="sec-title"><h2>${esc(t('method'))}</h2></div>
      <div class="card"><ol class="method">${['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10'].map(k => `<li>${esc(t(k))}</li>`).join('')}</ol></div>`;
  }

  /* ---------- HELP / GLOSSARY ---------- */
  function vMethods() { return vHelp() + `<div id="sourcesSec">${vSources()}</div>`; }
  function vHelp() {
    return `<h1>${esc(t('navHelp'))}</h1><p class="sub">${esc(t('helpIntro'))}</p>
      <div class="btns" style="margin-bottom:14px"><button class="btn pri" data-action="tour">${esc(t('tourStart'))}</button><a class="btn" href="#sources">${esc(t('navSources'))}</a></div>
      <section class="card"><h2 class="h3">${esc(t('ai_connCard'))}</h2>${aiConnectHtml(false) || `<p class="small">${esc(t('ai_connInClaude'))}</p>`}</section>
      ${svcCard()}
      <div class="card"><h2>${esc(t('glossary'))}</h2><input type="search" id="glossQ" placeholder="${esc(t('glossarySearch'))}" value="${esc(S.glossQ)}" style="max-width:360px;margin-bottom:12px"><dl class="gloss" id="glossList">${glossItems()}</dl></div>`;
  }
  /* what runs locally and which optional outside services are connected */
  function svcCard() {
    const local = ['sv_calc', 'sv_store', 'sv_pm', 'sv_charts', 'sv_risk', 'sv_pdf', 'sv_xlsx', 'sv_io', 'sv_lang'];
    const st = S.svc || {}; const env = SV.env();
    const stTxt = k => st[k] === true ? `<span class="chip attractive">${icon('ok')}${esc(t('sv_on'))}</span>` : st[k] === false ? `<span class="chip invalid">${esc(t('sv_off'))}</span>` : `<span class="small">${esc(t('sv_checking'))}</span>`;
    if (!S._svcChecking) { S._svcChecking = true; Promise.all([getSampler(), SV.get('db'), SV.get('downloads')]).then(([a, d, dl]) => { S.svc = { ai: !!a, cloud: S.cloud.status === 'on' || (!!d && S.cloud.status !== 'local' && S.cloud.status !== 'error'), dl: !!dl }; const c = document.getElementById('svcCard'); if (c) c.outerHTML = svcCard(); }); }
    return `<div class="card" id="svcCard"><h2>${esc(t('sv_title'))}</h2><p class="small" style="margin-top:0">${esc(t('sv_intro'))}</p>
      <div class="grid g2"><div><h3 class="h4">${esc(t('sv_localT'))}</h3><ul class="svlist">${local.map(k => `<li>${icon('ok')} ${esc(t(k))}</li>`).join('')}</ul></div>
      <div><h3 class="h4">${esc(t('sv_optT'))}</h3><div class="tbl-wrap"><table><tbody>
        <tr><td>${esc(t('sv_ai'))}<div class="small">${esc(t('sv_aiNeeds'))}</div></td><td>${stTxt('ai')}</td></tr>
        <tr><td>${esc(t('sv_cloud'))}<div class="small">${esc(t('sv_cloudNeeds'))}</div></td><td>${stTxt('cloud')}</td></tr>
        <tr><td>${esc(t('sv_dl'))}<div class="small">${esc(t('sv_dlNeeds'))}</div></td><td>${st.dl ? stTxt('dl') : `<span class="small">${esc(t('sv_dlLink'))}</span>`}</td></tr>
      </tbody></table></div><p class="small">${esc(t('sv_env_' + env))}</p></div></div>
      <h3 class="h4">${esc(t('pv_title'))}</h3><p class="small" style="margin-top:0">${esc(t('pv_text'))}</p>
      <div class="btns"><button class="btn sm" data-action="backup"${S.projects.length ? '' : ' disabled'}>${esc(t('er_backup'))}</button><button class="btn sm ghost danger" data-action="wipeAll">${esc(t('pv_wipe'))}</button></div></div>`;
  }
  function glossItems() {
    const q = S.glossQ.trim().toLowerCase(); const ar = S.lang === 'ar';
    return Object.keys(G).filter(k => !q || G[k].join(' ').toLowerCase().includes(q)).sort((a, b) => G[a][ar ? 1 : 0].localeCompare(G[b][ar ? 1 : 0], ar ? 'ar' : 'en'))
      .map(k => `<div id="g-${k}"><dt>${esc(G[k][ar ? 1 : 0])}</dt><dd>${esc(G[k][ar ? 3 : 2])}</dd></div>`).join('') || `<p class="small">—</p>`;
  }
  function openGloss(btn) {
    closeGloss();
    const k = btn.dataset.gl; if (!G[k]) return; const ar = S.lang === 'ar';
    const d = document.createElement('div'); d.className = 'glpop'; d.setAttribute('role', 'tooltip');
    const h = document.createElement('b'); h.textContent = G[k][ar ? 1 : 0];
    const pp = document.createElement('p'); pp.textContent = G[k][ar ? 3 : 2];
    d.append(h, pp); document.body.appendChild(d);
    const r = btn.getBoundingClientRect(); const w = Math.min(300, window.innerWidth - 20);
    d.style.width = w + 'px';
    let left = ar ? r.right - w : r.left - 10; left = Math.max(10, Math.min(left, window.innerWidth - w - 10));
    d.style.left = left + window.scrollX + 'px'; d.style.top = r.bottom + window.scrollY + 8 + 'px';
  }
  function closeGloss() { document.querySelectorAll('.glpop,.trpop').forEach(x => x.remove()); }

/* app/25_tour.js — Guided tour.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- guided tour ---------- */
  const TOURS = {
    home: [['.check-hero .chk-opts', 'tour_h1'], ['.chk-example', 'tour_h2b'], ['[data-action=lang]', 'tour_h3'], ['.nav a[href="#projects"]', 'tour_h4b'], ['.nav a[href="#help"]', 'tour_h5']],
    results: [['.decision', 'tour_r1'], ['.kpis', 'tour_r3'], ['#invRange', 'tour_rInv'], ['#altsCard', 'tour_rAlts'], ['.thresholds', 'tour_rThr'], ['#whyCard', 'tour_r2'],
      ['#riskSec', 'tour_r4'], ['#cashSec', 'tour_r5'], ['.sum-adv', 'tour_rAdv'], ['.exportBtns', 'tour_r6']]
  };
  /** Only the steps whose part of the page is shown now, so the count reads 1 of N with no gaps. */
  const tourSteps = v => TOURS[v].filter(([sel]) => { const el = document.querySelector(sel); return el && el.getClientRects().length; });
  let tourState = null;
  function maybeTour() {
    const v = S.view === 'results' ? 'results' : S.view === 'home' ? 'home' : null; if (!v) return;
    if (lsGet('ofc.tour.' + v) || window.__noTour) return;
    setTimeout(() => { if (S.view === v && !tourState) startTour(v); }, 700);
  }
  function startTour(v) { const steps = tourSteps(v); if (!steps.length) return; tourState = { v, i: 0, steps }; lsSet('ofc.tour.' + v, '1'); showTourStep(); }
  function endTour() { tourState = null; document.querySelectorAll('.tour-spot,.tour-card').forEach(x => x.remove()); }
  function showTourStep() {
    document.querySelectorAll('.tour-spot,.tour-card').forEach(x => x.remove());
    if (!tourState) return;
    const steps = tourState.steps; const st = steps[tourState.i];
    const el = st && document.querySelector(st[0]);
    if (!el) { if (tourState.i < steps.length - 1) { tourState.i++; showTourStep(); } else endTour(); return; }
    el.scrollIntoView({ block: 'center', behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
    const r = el.getBoundingClientRect();
    const spot = document.createElement('div'); spot.className = 'tour-spot';
    Object.assign(spot.style, { left: r.left - 6 + 'px', top: r.top - 6 + 'px', width: r.width + 12 + 'px', height: Math.min(r.height, window.innerHeight - 40) + 12 + 'px' });
    const card = document.createElement('div'); card.className = 'tour-card'; card.setAttribute('role', 'dialog');
    const txt = document.createElement('p'); txt.textContent = t(st[1]);
    const meta = document.createElement('div'); meta.className = 'small'; meta.textContent = t('tourStep', { a: tourState.i + 1, b: steps.length });
    const btns = document.createElement('div'); btns.className = 'btns';
    btns.innerHTML = `<button class="btn sm ghost" data-tour="skip">${esc(t('tourSkip'))}</button>${tourState.i > 0 ? `<button class="btn sm" data-tour="back">${esc(t('tourBack'))}</button>` : ''}<button class="btn sm pri" data-tour="next">${esc(tourState.i === steps.length - 1 ? t('tourDone') : t('tourNext'))}</button>`;
    card.append(meta, txt, btns);
    document.body.append(spot, card);
    const cw = Math.min(340, window.innerWidth - 24); card.style.width = cw + 'px';
    const below = r.bottom + 14 + 170 < window.innerHeight;
    card.style.top = (below ? Math.min(r.bottom + 14, window.innerHeight - 190) : Math.max(12, r.top - 184)) + 'px';
    card.style.left = Math.max(12, Math.min(r.left, window.innerWidth - cw - 12)) + 'px';
    card.querySelector('[data-tour=next]').focus();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-tour]'); if (!b || !tourState) return;
    const a = b.dataset.tour;
    if (a === 'skip') endTour();
    else if (a === 'back') { tourState.i = Math.max(0, tourState.i - 1); showTourStep(); }
    else { if (tourState.i >= tourState.steps.length - 1) endTour(); else { tourState.i++; showTourStep(); } }
  });
  window.addEventListener('resize', () => { if (tourState) showTourStep(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { endTour(); closeGloss(); if (S.navOpen) { S.navOpen = false; const n = document.getElementById('mainNav'); if (n) n.classList.remove('open'); const mb = document.querySelector('[data-action=navToggle]'); if (mb) { mb.setAttribute('aria-expanded', 'false'); mb.focus(); } } }
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && (S.view === 'wizard' || (S.view === 'results' && S.drawer))) {
      const tg = e.target; const textual = tg && (tg.tagName === 'TEXTAREA' || (tg.tagName === 'INPUT' && !['checkbox', 'radio', 'range', 'button'].includes(tg.type)));
      if (!textual && canUndo(cur())) { e.preventDefault(); undo(); }
    }
  });

/* app/26_exports.js — Downloads, PDF/Excel export and bank pack.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- downloads ---------- */
  let dlP = null;
  function getDownloads() {
    if (!dlP) dlP = SV.get('downloads');
    return dlP;
  }
  async function saveFile(filename, data, mime) {
    const ns = await getDownloads();
    if (ns) {
      try { const r = await ns.save({ filename, data }); if (r && r.status === 'saved') toast(t('saved')); }
      catch (e) {
        const code = e && e.code;
        if (code === 'declined') toast(t('declined'));
        else if (code === 'rate_limited') toast(S.lang === 'ar' ? 'يوجد طلب تنزيل مفتوح بالفعل.' : 'A download prompt is already open.', 'warn');
        else if (['unavailable', 'not_granted', 'capability_disabled', 'capability_removed', 'extension_not_enabled'].includes(code)) toast(t('dlUnavailable'), 'warn');
        else toast(t('dlError', { m: (e && e.message) || code || e }), 'error');
      }
      return;
    }
    if (ns === null) { toast(t('dlUnavailable'), 'warn'); return; }
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 3000);
  }
  const fileBase = p => (pname(p).replace(/[^\w؀-ۿ -]+/g, '').trim().replace(/\s+/g, '_').slice(0, 60) || 'project');
  /* libraries for exports are loaded only when first needed (≈700 KB less to download and parse at start-up) */
  const _scripts = {};
  function loadScript(src) {
    if (_scripts[src]) return _scripts[src];
    _scripts[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { delete _scripts[src]; rej(new Error(t('libMissing'))); }; document.head.appendChild(s); });
    return _scripts[src];
  }
  const LIBS = { pdf: ['vendor/jspdf.umd.min.js', 'vendor/jspdf.plugin.autotable.min.js'], xlsx: ['vendor/xlsx.mini.min.js'], ar: ['vendor/arabic-font.js'] };
  async function needLibs(...kinds) {
    for (const k of kinds) {
      if ((k === 'pdf' && window.jspdf && window.jspdf.jsPDF && window.jspdf.jsPDF.API && window.jspdf.jsPDF.API.autoTable) || (k === 'xlsx' && window.XLSX) || (k === 'ar' && window.OFCArabicFont)) continue;
      for (const src of LIBS[k]) await loadScript(src);  // in order: AutoTable registers itself on jsPDF
    }
  }
  /** Draw every report chart (including ones on hidden tabs) into an off-screen area so exports always contain them. */
  function prepareExportCharts() {
    if (!window.Chart) return () => {};
    const off = document.createElement('div'); off.id = 'offCharts'; off.setAttribute('aria-hidden', 'true');
    off.style.cssText = 'position:fixed;inset-inline-start:-12000px;top:0;width:900px';
    const ids = ['chCF', 'chPL', 'chNS', 'chIS', 'chBE', 'chTO', 'chSC'];
    off.innerHTML = ids.filter(id => !document.getElementById(id)).map(id => `<div class="chart-box" style="width:860px;height:300px"><canvas id="${id}"></canvas></div>`).join('')
      + (document.getElementById('cashBox') ? '' : `<div style="width:860px">${vCash()}</div>`) + (document.getElementById('mcOut') ? '' : `<div style="width:860px">${vRisk()}</div>`);
    document.body.appendChild(off);
    const anim = Chart.defaults.animation; Chart.defaults.animation = false;
    try { drawResultCharts(); drawCash(); renderRisk(); } finally { Chart.defaults.animation = anim; }
    return () => { off.remove(); const y = window.scrollY; render(); window.scrollTo({ top: y }); };
  }
  function thresholdRows(p) {
    const th = thresholdsFor(p); if (!th) return [];
    const pc = v => Math.round(Math.abs(v) * 100) + '%'; const w = th.worst;
    const one = (v, kPos, kNeg, abs) => v == null ? t('th_none') : t(v < 0 ? kPos : kNeg, { x: pc(v), abs: abs ? abs(v) : '' });
    return [[t('th_price'), one(th.price, 'th_priceDown', 'th_priceUp')],
      [t('th_volume'), one(th.volume, 'th_volDown', 'th_volUp', v => nf1.format(th.utilization * (1 + v)) + '%')],
      [t('th_capex'), th.capex == null ? t('th_none') : t(th.capex >= 0 ? 'th_capexUp' : 'th_capexDown', { x: pc(th.capex), abs: moneyTxt(th.fixedInvestment * (1 + th.capex), true) })],
      [t('th_worst'), t('th_worstTxt', { npv: moneyTxt(w.npv, true), irr: w.irr == null ? t('undefinedIrr') : pctTxt(w.irr) })]];
  }
  function exportExtra(p) { const a = analysis(p, true); return { mc: mcFresh(p), explain: explainText(p, a), notes: chartNotes(p, a), sections: (p.report && p.report.sections) || null, improve: improveLines(p, a),
    actions: actionList(p, a).filter(x => !['ac_next_ok', 'ac_next_levers'].includes(x.k)).map(actText), thresholds: thresholdRows(p) }; }
  async function doExport(kind, lang) {
    const p = cur(); if (!p) return;
    const uiLang = S.lang; const rl = lang === 'ar' || lang === 'en' ? lang : S.lang;
    if (analysis(p).val.errors.length) { toast(t('blockedExport'), 'error'); return; }
    const X = window.OFCExport;
    let cleanup = null;
    try {
      toast(t('saving'));
      if (kind === 'pdf' || kind === 'summary') {
        await needLibs('pdf'); if (rl === 'ar') await needLibs('ar');
        // report language may differ from the interface: charts and texts are drawn in the report language, then the page is restored
        S.lang = rl; let blob;
        try { cleanup = prepareExportCharts(); const ex = exportExtra(p); if (kind === 'summary') ex.summary = true; blob = await X.pdf(p, analysis(p, true), S.charts, rl, ex); }
        finally { S.lang = uiLang; }
        await saveFile(fileBase(p) + (kind === 'summary' ? (rl === 'ar' ? '_ملخص_تنفيذي.pdf' : '_executive_summary.pdf') : (rl === 'ar' ? '_تقرير_الجدوى.pdf' : '_feasibility_report.pdf')), blob, 'application/pdf');
      } else {
        await needLibs('xlsx');
        const buf = X.xlsx(p, analysis(p, true), { mc: mcFresh(p) });
        await saveFile(fileBase(p) + '_feasibility_model.xlsx', new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      }
    } catch (e) { console.error(e); toast(t('dlError', { m: e.message || e }), 'error'); }
    finally { if (cleanup) cleanup(); }
  }

  /* ---------- bank-ready pack (zip: report + model + lender questions) ---------- */
  const CRC = (() => { const tb = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; tb[n] = c >>> 0; } return tb; })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    const enc = new TextEncoder(); const parts = [], central = []; let off = 0;
    const d = new Date(); const dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    for (const f of files) {
      const name = enc.encode(f.name), data = f.data, crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, tm, true); h.setUint16(12, dt, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, tm, true); c.setUint16(14, dt, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length;
    }
    const cSize = central.reduce((s, x) => s + x.length, 0);
    const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cSize, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...central, new Uint8Array(e.buffer)], { type: 'application/zip' });
  }
  function lenderQuestions(p, a) {
    const m = a.m, ar = S.lang === 'ar', out = [];
    const q = (en, arTxt) => out.push(ar ? arTxt : en);
    const top = a.torn && a.torn[0]; const zp = E.solveZero(p, 'price'); const pr = p.revenue.products[0];
    q(`What evidence supports your selling price of OMR ${num(pr.price)} per unit (${unitLabel(pr.unit)})? ${zp != null && zp < 0 ? `The project stops creating value if prices fall about ${Math.round(-zp * 100)}%.` : ''}`, `ما الدليل على سعر البيع ${num(pr.price)} ر.ع. لكل ${unitLabel(pr.unit)}؟ ${zp != null && zp < 0 ? `يتوقف المشروع عن تحقيق قيمة إذا انخفضت الأسعار بنحو ${Math.round(-zp * 100)}%.` : ''}`);
    q(`Who will buy the output? Do you have letters of intent or offtake agreements for the ${num(pr.salesShare)}% you expect to sell?`, `من سيشتري الإنتاج؟ هل لديك خطابات نوايا أو اتفاقيات شراء لنسبة ${num(pr.salesShare)}% المتوقع بيعها؟`);
    if (p.reliability.capex !== 'verified') q(`Are the capital costs (OMR ${nf0.format(Math.round(m.fixedInvestment))}) based on supplier quotations?`, `هل التكاليف الرأسمالية (${nf0.format(Math.round(m.fixedInvestment))} ر.ع.) مبنية على عروض أسعار من الموردين؟`);
    if (p.reliability.opex !== 'verified') q('How were the operating costs estimated, and which ones are fixed by contract?', 'كيف قُدّرت التكاليف التشغيلية، وأيها ثابت بعقود؟');
    q(`Where will your equity of OMR ${nf0.format(Math.round(m.equityInvested))} come from, and is it available now?`, `من أين ستأتي حقوق الملكية البالغة ${nf0.format(Math.round(m.equityInvested))} ر.ع.، وهل هي متاحة الآن؟`);
    if (m.hasLoan) q(`Your tightest debt cover is ${nf2.format(m.minDSCR)}× (minimum asked: ${nf2.format(m.dscrTarget)}×). What security or guarantees can you offer?`, `أدنى تغطية لخدمة الدين ${nf2.format(m.minDSCR)}× (الحد الأدنى المطلوب ${nf2.format(m.dscrTarget)}×). ما الضمانات التي يمكنك تقديمها؟`);
    if (a.monthly && a.monthly.fundingGap > 1) q(`The monthly cash view shows a shortfall of about OMR ${nf0.format(Math.round(a.monthly.fundingGap))} around ${a.monthly.minAt}. How will you cover it?`, `يُظهر النقد الشهري عجزًا بنحو ${nf0.format(Math.round(a.monthly.fundingGap))} ر.ع. حوالي ${a.monthly.minAt}. كيف ستغطيه؟`);
    q('Which licences and permits have you obtained, and which are still pending?', 'ما التراخيص والتصاريح التي حصلت عليها، وما الذي لا يزال قيد الإجراء؟');
    const imp = a.impact; q(`How does your hiring plan (${imp.omaniJobs} Omani of ${imp.jobs} jobs) meet the Omanization requirement for your activity?`, `كيف تلبي خطة التوظيف (${imp.omaniJobs} عمانيًا من ${imp.jobs} وظيفة) متطلبات التعمين لنشاطك؟`);
    if (top) q(`Your result is most sensitive to ${t('v_' + top.v).toLowerCase()}. What is your plan if it moves against you?`, `نتيجتك أكثر حساسية لـ${t('v_' + top.v)}. ما خطتك إذا تغير في الاتجاه المعاكس؟`);
    const PRI = ['fin.discountRate', 'fin.equityReturn', 'revenue.priceEsc', 'opex.costEsc', 'capex.contingencyPct', 'fin.minDSCR'];
    const illus = originCounts(p).illus.slice().sort((x, y) => (PRI.includes(x) ? PRI.indexOf(x) : 99) - (PRI.includes(y) ? PRI.indexOf(y) : 99));
    if (illus.length) q(`These figures are still illustrative defaults and should be replaced with your own: ${illus.map(pathLabel).join('; ')}.`, `هذه الأرقام لا تزال قيمًا توضيحية ويجب استبدالها: ${illus.map(pathLabel).join('؛ ')}.`);
    const head = ar ? `# أسئلة متوقعة من البنك — ${pname(p)}\n\nمُعدّة من أرقام مشروعك. فحص أولي وليس دراسة جدوى قابلة للتمويل.\n\n` : `# Questions your bank is likely to ask — ${pname(p)}\n\nPrepared from your own figures. Preliminary screening, not a bankable feasibility study.\n\n`;
    return head + out.map((x, i) => `${i + 1}. ${x}`).join('\n') + '\n';
  }
  async function bankPack() {
    const p = cur(); if (!p) return;
    if (analysis(p).val.errors.length) { toast(t('blockedExport'), 'error'); return; }
    try {
      toast(t('saving'));
      await needLibs('pdf', 'xlsx'); if (S.lang === 'ar') await needLibs('ar');
      const a = analysis(p, true); const X = window.OFCExport;
      const cleanup = prepareExportCharts();
      let pdf, sumPdf;
      try {
        pdf = new Uint8Array(await (await X.pdf(p, a, S.charts, S.lang, exportExtra(p))).arrayBuffer());
        sumPdf = new Uint8Array(await (await X.pdf(p, a, S.charts, S.lang, Object.assign(exportExtra(p), { summary: true }))).arrayBuffer());
      } finally { cleanup(); }
      const xls = new Uint8Array(X.xlsx(p, a, { mc: mcFresh(p) }));
      const qs = new TextEncoder().encode(lenderQuestions(p, a));
      const ar = S.lang === 'ar';
      const blob = zip([{ name: ar ? '1_تقرير_الجدوى.pdf' : '1_feasibility_report.pdf', data: pdf }, { name: '2_financial_model.xlsx', data: xls }, { name: ar ? '3_أسئلة_البنك.md' : '3_lender_questions.md', data: qs }, { name: ar ? '0_ملخص_تنفيذي.pdf' : '0_executive_summary.pdf', data: sumPdf }]);
      await saveFile(fileBase(p) + '_bank_pack.zip', blob, 'application/zip');
    } catch (e) { console.error(e); toast(t('dlError', { m: e.message || e }), 'error'); }
  }

/* app/27_events.js — Event handlers.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- events ---------- */
  function parseVal(el) {
    if (el.type === 'checkbox') return el.checked;
    if (el.dataset.kind === 'number') return el.value === '' ? '' : parseFloat(el.value);
    return el.value;
  }
  let secT = {};
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.id === 'projSearch') { S.pq = el.value; const l = document.getElementById('plist'); if (l) l.innerHTML = projCards(); return; }
    if (el.id === 'projSort') { S.psort = el.value; const l = document.getElementById('plist'); if (l) l.innerHTML = projCards(); return; }
    if (el.id === 'projSec' || el.id === 'projGov' || el.id === 'projSt' || el.id === 'projArch') { S[{ projSec: 'pfSec', projGov: 'pfGov', projSt: 'pfSt', projArch: 'pfArch' }[el.id]] = el.value; const l = document.getElementById('plist'); if (l) l.innerHTML = projCards(); return; }
    if (el.id === 'dataQ' || el.id === 'dataTopic' || el.id === 'dataStatus') { S[{ dataQ: 'dq', dataTopic: 'dtopic', dataStatus: 'dstatus' }[el.id]] = el.value; const y = window.scrollY; const keep = el.id; render(); window.scrollTo({ top: y }); const n = document.getElementById(keep); if (n) { n.focus(); if (n.setSelectionRange && n.type === 'search') n.setSelectionRange(n.value.length, n.value.length); } return; }
    if (el.id === 'cmpRate') { S.cmpRate = el.value; clearTimeout(S._cmT); S._cmT = setTimeout(() => { const y = window.scrollY; render(); window.scrollTo({ top: y }); const n = document.getElementById('cmpRate'); if (n) { n.focus(); } }, 500); return; }
    if (el.id === 'glossQ') { S.glossQ = el.value; const l = document.getElementById('glossList'); if (l) l.innerHTML = glossItems(); return; }
    if (el.dataset.wi) { S.whatIf[el.dataset.wi] = parseFloat(el.value); updateWhatIf(); return; }
    if (el.dataset.qpath) {
      const path = el.dataset.qpath; setPath(S.quickForm, path, parseVal(el));
      if (path.startsWith('est.') && !S.quickForm.userSet.includes(path.slice(4))) { S.quickForm.userSet.push(path.slice(4)); const lab = el.closest('.field').querySelector('.badge'); if (lab) { lab.className = 'badge'; lab.textContent = t('youSet'); } }
      renderQuickResults(); saveQuickDraft(); return;
    }
    if (!el.dataset.path) return;
    const p = cur(); if (!p) return;
    if (el.type === 'radio' && !el.checked) return;
    pushHist(p, el.dataset.path);
    setPath(p, el.dataset.path, parseVal(el));
    { const ib = document.querySelector(`.badge.ill[data-ill="${el.dataset.path}"]`); if (ib) ib.hidden = !isIllus(el.dataset.path, getPath(p, el.dataset.path)); }
    if (el.dataset.path === 'fin.taxExempt') { const y = { none: 0, zone10: 10, zone30: 30 }[p.fin.taxExempt]; if (y != null) p.fin.taxHolidayYears = y; }
    if (el.dataset.path === 'info.constructionYears' && Array.isArray(p.capex.capexPhasing) && p.capex.capexPhasing.length !== Math.round(num(p.info.constructionYears))) delete p.capex.capexPhasing;
    if (el.dataset.path === 'info.governorate') p.info.location = E.matchWilayat(p.info.governorate, p.info.location);
    if (p.simple && el.dataset.path === 'simple.kind' && p.simple.inv) p.simple.inv.ai = null; // an AI investment for the other kind of project does not apply
    { const mk = /^simple\.(\w+)$/.exec(el.dataset.path), key = mk ? mk[1] : el.dataset.path === 'info.name' ? 'name' : null;   // the user's own value: the AI keeps it next time
      if (p.simple && key) { p.simple.userSet = p.simple.userSet || {}; p.simple.aiSet = p.simple.aiSet || {}; p.simple.userSet[key] = true; delete p.simple.aiSet[key]; if (p.simple.descSet) delete p.simple.descSet[key]; if (key === 'capacity') delete p.simple.capBase; } }
      if (p.simple && el.dataset.path === 'info.currency' && p.simple.descSet) delete p.simple.descSet.currency;
      if (p.simple && (el.dataset.path.startsWith('simple.') || el.dataset.path === 'info.name' || el.dataset.path === 'info.currency')) E.applySimple(p, S.lang); // estimates follow every change
    touch(p);
    if (el.dataset.path.startsWith('capex.capexPhasing')) updPhaseSum(p);
    const sec = el.dataset.sec;
    if (sec === 'risk') { clearTimeout(secT.risk); secT.risk = setTimeout(renderRisk, 300); return; }
    if (sec === 'mcset') { if (el.dataset.mcre) { const box = document.getElementById('mcSet'); if (box) { const y = window.scrollY; const path = el.dataset.path; box.innerHTML = mcSetHtml(p); window.scrollTo({ top: y }); const n = box.querySelector(`[data-path="${path}"]`); if (n) n.focus(); } } clearTimeout(secT.risk); secT.risk = setTimeout(renderRisk, 300); return; }
    if (sec === 'stress') { clearTimeout(secT.stress); secT.stress = setTimeout(() => { const o = document.getElementById('stressOut'); if (o) o.innerHTML = stressOut(p); }, 350); return; }
    if (sec === 'grid') { clearTimeout(secT.grid); secT.grid = setTimeout(() => { const o = document.getElementById('gridOut'); if (o) o.innerHTML = gridOut(p); }, 200); return; }
    if (sec === 'rev') { clearTimeout(secT.rev); secT.rev = setTimeout(() => { if (el.id === 'rvMetric') { p.riskUi.revValue = ''; const y = window.scrollY; render(); window.scrollTo({ top: y }); const n = document.getElementById('rvMetric'); if (n) n.focus(); return; } const o = document.getElementById('revOut'); const U = p.riskUi || {}; if (o) o.innerHTML = revOut(p, { metric: U.revMetric || 'npv', value: U.revValue === '' || U.revValue == null ? (document.getElementById('rvValue') || {}).value : U.revValue }); }, 350); return; }
    if (sec === 'alts') { clearTimeout(secT.alts); secT.alts = setTimeout(() => { const o = document.getElementById('altsOut'); if (o) o.innerHTML = altsOut(p); }, 350); return; }
    if (sec === 'cash') { clearTimeout(secT.cash); secT.cash = setTimeout(drawCash, 350); return; }
    if (el.dataset.scen) { clearTimeout(S._scT); S._scT = setTimeout(() => { const y = window.scrollY; render(); window.scrollTo({ top: y }); }, 600); return; }
    if (el.dataset.rb) return;
    if (el.dataset.lsc) { const o2 = document.getElementById('lsFoot'); if (o2) o2.innerHTML = lsFoot(p); return; }
    if (Array.isArray(p.aiApplied) && p.aiApplied.length) { let ap = el.dataset.path; const ol = /^opex\.lines\.(\d+)\.amount$/.exec(ap); if (ol && p.opex.lines[+ol[1]]) ap = 'opex.lines.' + p.opex.lines[+ol[1]].id + '.amount';
      p.aiApplied = p.aiApplied.filter(x => x.path !== ap); } // the user replaced an AI value with their own
    { const mm = /^scenarios\.(optimistic|pessimistic)\./.exec(el.dataset.path || ''); if (mm && p.scenarios[mm[1]]) { delete p.scenarios[mm[1]].ai; delete p.scenarios[mm[1]].label; } }
    if (/^locations\.\d+\.preset$/.test(el.dataset.path)) { const i = +el.dataset.path.split('.')[1]; if (p.locations[i].preset) E.applyLocPreset(p.locations[i], p.locations[i].preset); }
    if (/^locations\.\d+\.site$/.test(el.dataset.path)) { const i = +el.dataset.path.split('.')[1]; const site = E.LOC_SITES[p.locations[i].site]; if (site && site.gov) { p.locations[i].gov = site.gov; p.locations[i].wil = ''; } }
    if (el.dataset.wacc) { S._waccOpen = true; const o = document.getElementById('waccOut'); if (o) o.innerHTML = waccOut(p); return; }
    if (!el.dataset.rerender) {
      const pa = el.dataset.path;
      if (pa.startsWith('market.')) { const o2 = document.getElementById('mkOut'); if (o2) o2.innerHTML = mkOut(p); }
      if (pa.startsWith('tech.')) { const o2 = document.getElementById('techOut'); if (o2) o2.innerHTML = techOut(p); }
      if (pa.startsWith('costEst.')) { S._ceOpen = true; const o2 = document.getElementById('ceOut'); if (o2) o2.innerHTML = ceOut(p); }
    }
    if (S.view === 'results' && el.dataset.path.startsWith('tech.risks.')) return; // the risk register changes no number: keep typing focus
    if (el.dataset.rerender && typedField(el)) { redrawAfterTyping(el); if (S.view === 'wizard') { if (p.simple) refreshSimple(p); else updateLive(); } return; }
    if (S.view === 'results') { clearTimeout(S._rrT); if (el.dataset.rerender) { const y = window.scrollY; render(); window.scrollTo({ top: y }); return; } S._rrT = setTimeout(refreshResults, 450); return; }
    if (el.dataset.rerender) { const y = window.scrollY; render(); window.scrollTo({ top: y }); } else if (p.simple && S.view === 'wizard') refreshSimple(p); else updateLive();
  });
  /** A box the user types into (not a list, radio or tick box). Redrawing the page on every key would take the cursor away. */
  const typedField = el => el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['checkbox', 'radio', 'range', 'button', 'submit'].includes(el.type));
  /** Redraw once the user pauses or leaves the box, then put the cursor back where it was (if they are still in that box). */
  function redrawAfterTyping(el) {
    clearTimeout(S._typeT);
    const path = el.dataset.path;
    const go = () => {
      clearTimeout(S._typeT); el.removeEventListener('blur', onBlur);
      const a = document.activeElement, still = a && a.dataset && a.dataset.path === path;
      const ap = !still && a && a.dataset && a.dataset.path;   // the box they moved to, if any
      const y = window.scrollY; render(); window.scrollTo({ top: y });
      const back = still ? path : ap; if (!back) return;
      const n = document.querySelector(`[data-path="${back}"]`); if (n) { n.focus({ preventScroll: true }); if (n.type !== 'number' && n.setSelectionRange) { const L = n.value.length; try { n.setSelectionRange(L, L); } catch (e) { /* not a text box */ } } }
    };
    const onBlur = e => { const r = e.relatedTarget;   // moving to a button or link: its own action redraws; redrawing now would swallow the click
      if (r && (r.tagName === 'BUTTON' || r.tagName === 'A' || r.tagName === 'SUMMARY')) { clearTimeout(S._typeT); S._typeT = setTimeout(() => { const a = document.activeElement; go(); if (a && a.isConnected === false && r.dataset && r.dataset.action) { const n = document.querySelector(`[data-action="${r.dataset.action}"]${r.dataset.k ? `[data-k="${r.dataset.k}"]` : ''}`); if (n) n.focus({ preventScroll: true }); } }, 350); return; }
      setTimeout(go, 0); };
    el.removeEventListener('blur', el._rdBlur || onBlur); el._rdBlur = onBlur; el.addEventListener('blur', onBlur, { once: true });
    S._typeT = setTimeout(() => { if (document.activeElement !== el) go(); }, 900);   // while the cursor is still in the box, wait for blur
  }
  document.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.siSec) S['_si_' + d.dataset.siSec] = d.open; }, true);
  document.addEventListener('submit', e => {
    const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault();
    if (f.dataset.form === 'aiKey') { const v = (f.querySelector('input') || {}).value || ''; if (!/^sk-ant-/.test(v.trim())) { toast(t('ai_keyBad'), 'error'); return; } SV.setKey(v); aiResetSampler(); toast(t('ai_keySaved')); render(); return; }
    if (f.dataset.form === 'aiAnswer') { const p = cur(), inp = f.querySelector('input'), v = inp && inp.value.trim(); const q = p && p.simple && p.simple.aiAsk; if (!v || !q) return; p.simple.aiQA = (p.simple.aiQA || []).concat([{ q: q.question, a: v }]); p.simple.aiAsk = null; aiFill(q.keys || ['investment']); return; }
    if (f.dataset.form === 'ai') { const i = document.getElementById('aiInput'); const q = i && i.value.trim(); if (q) aiAsk('question', q); }
    if (f.dataset.form === 'data') { const fd = new FormData(f); const o = { id: 'u' + Date.now().toString(36) }; ['label', 'value', 'unit', 'industry', 'location', 'effective', 'org', 'url', 'note'].forEach(k => { o[k] = String(fd.get(k) || '').trim(); });
      if (!o.label) return; if (o.url && !/^https?:\/\//.test(o.url)) o.url = ''; saveUserData(userData().concat([o])); S.dPrefill = null; toast(t('db_saved')); const y = window.scrollY; render(); window.scrollTo({ top: y }); return; }
    if (f.dataset.form === 'comment') { const i = document.getElementById('commentInput'); const q = i && i.value; if (q && q.trim()) { postComment(q); i.value = ''; } }
  });
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-gl]'); if (g) { e.preventDefault(); openGloss(g); return; }
    const trb = e.target.closest('[data-trace]'); if (trb) { e.preventDefault(); openTrace(trb); return; }
    if (!e.target.closest('.glpop') && !e.target.closest('.trpop')) closeGloss();
    document.querySelectorAll('details.menu[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; });
    const b = e.target.closest('[data-action]'); if (!b) return;
    if (b.tagName === 'A' && b.getAttribute('href') === '#') e.preventDefault(); // an action link must not also jump to the dashboard
    const a = b.dataset.action, id = b.dataset.id, p = cur();
    const keepScroll = fn => { const y = window.scrollY; fn(); window.scrollTo({ top: y }); };
    const mutate = fn => { if (!p || isReadOnly()) return; pushHist(p, ''); fn(); touch(p); keepScroll(render); };
    switch (a) {
      case 'theme': S.prefs.theme = isDark() ? 'light' : 'dark'; savePrefs(); keepScroll(render); { const tb = document.querySelector('[data-action=theme]'); if (tb) tb.focus(); } break;
      case 'rsub': S.rsub = b.dataset.sub; render(); { const on = document.getElementById('rs-' + S.rsub); if (on) on.focus(); } break;
      case 'radv': S.radv = b.dataset.v === '1'; if (S.radv) S.rtab = 'overview'; render(); window.scrollTo({ top: 0 }); break;
      case 'openSrc': { const d = document.getElementById('csSrcBox'); if (d) { d.open = true; d.scrollIntoView({ block: 'start', behavior: 'smooth' }); } break; }
      case 'rtab': S.radv = true; S.rtab = b.dataset.tab; if (b.dataset.sub) S.rsub = b.dataset.sub; { const d = b.closest('details'); if (d) d.open = false; } render(); { const tb = document.querySelector('.rtabs'); if (tb) tb.scrollIntoView({ block: 'start' }); const on = document.querySelector('.rtabs [aria-selected=true]'); if (on) on.focus(); } break;
      case 'drawer': if (cur() && cur().simple) { const st = +b.dataset.step || 1; if ([6, 8, 9, 10].includes(st)) { S.pageStep = st; if (S.view === 'step') keepScroll(render); else go('step'); } else go('wizard'); break; } S.drawer = +b.dataset.step || 1; keepScroll(render); { const d = document.querySelector('.drawer'); if (d) { const f = d.querySelector('.drawer-steps .on') || d.querySelector('button'); if (f) f.focus(); } } break;
      case 'drawerClose': S.drawer = 0; keepScroll(render); break;
      case 'versions': openVersions(); break;
      case 'verOpen': { const d = b.closest('details'); if (d) d.open = false; S.currentId = id; openVersions(); break; }
      case 'summaryPdf': doExport('summary'); break;
      case 'chartPng': chartPng(b.dataset.chart, b.dataset.name); break;
      case 'locAdd': mutate(() => { if (!Array.isArray(p.locations)) p.locations = []; if (p.locations.length < 4) p.locations.push({ gov: p.info.governorate, wil: '', landDelta: 0, rentDelta: 0, utilDelta: 0, zone: 'keep' }); }); break;
      case 'locPresets': mutate(() => { const keep = Array.isArray(p.locations) ? p.locations : [];
        p.locations = ['sohar', 'duqm', 'salalah', 'muscat'].map(k => E.applyLocPreset(Object.assign({ landDelta: 0, rentDelta: 0, utilDelta: 0 }, keep.find(x => x.preset === k) || {}), k)); });
        toast(t('lc_presetDone')); break;
      case 'locDel': mutate(() => { p.locations.splice(+b.dataset.i, 1); }); break;
      case 'navToggle': S.navOpen = !S.navOpen; { const n = document.getElementById('mainNav'); if (n) n.classList.toggle('open', S.navOpen); b.setAttribute('aria-expanded', S.navOpen ? 'true' : 'false'); } break;
      case 'discClose': S.prefs.discHidden = true; savePrefs(); { const d = document.querySelector('.disc'); if (d) d.remove(); } break;
      case 'skip': e.preventDefault(); { const mm = document.getElementById('main'); if (mm) mm.focus(); } break;
      case 'lang': S.lang = S.lang === 'ar' ? 'en' : 'ar'; lsSet(LKEY, S.lang); { const pp = cur(); if (pp && pp.simple && !isReadOnly()) E.applySimple(pp, S.lang); } keepScroll(render); break;
      case 'new': newProject(true, b.dataset.kind); break;
      case 'undo': undo(); break;
      case 'toSimple': mutate(() => { p.simple = E.simpleFromProject(p); E.applySimple(p, S.lang); }); toast(t('si_converted')); break;
      case 'siFocus': { const id = { capacity: 'f_simple_capacity', price: 'f_simple_price', raw: 'f_simple_raw', marr: 'f_simple_marr', saving: p && p.simple && p.simple.savMode === 'compare' ? 'f_simple_costNow' : 'f_simple_saving', inv: p && p.simple && (p.simple.inv || {}).method === 'ai' ? null : 'f_simple_inv_method' }[b.dataset.k];
        const f = id ? document.getElementById(id) : document.getElementById('f_simple_' + b.dataset.k) ? document.getElementById('f_simple_' + b.dataset.k) : b.dataset.k === 'afterIncl' ? document.querySelector('input[name=siIncl]') : b.dataset.k === 'inv' ? document.querySelector('[data-action=aiFill]') : null; if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); } break; }
      case 'dataDel': saveUserData(userData().filter(d => d.id !== b.dataset.id)); keepScroll(render); break;
      case 'dataEstimate': { const d = E.OMAN_DATA.find(x => x.id === b.dataset.id); S.dPrefill = { label: L2(d.label), unit: L2(d.unit), industry: L2(d.industry), location: L2(d.location) }; render(); setTimeout(() => { const f = document.getElementById('du_value'); if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); } }, 50); break; }
      case 'dataApply': { const d = E.OMAN_DATA.find(x => x.id === b.dataset.id); const kind = d.id === 'elecNonRes' ? 'electricity' : 'water'; const pc = cur(); if (!pc) break;
        const rows = (pc.tech.utilities || []).filter(u => u.kind === kind && !(num(u.tariff) > 0));
        if (!rows.length) { toast(t('db_applyNone', { k: t('uk_' + kind) })); break; }
        pushHist(pc, ''); rows.forEach(u => { u.tariff = d.value; }); touch(pc); toast(t('db_applied', { n: rows.length, k: t('uk_' + kind), p: pname(pc) })); break; }
      case 'rowAdd': mutate(() => { const arr = getPath(p, b.dataset.list); const row = ROW_TPL[b.dataset.tpl](p); if (Array.isArray(arr)) arr.push(row); else setPath(p, b.dataset.list, [row]); if (b.dataset.list.startsWith('costEst')) S._ceOpen = true; }); break;
      case 'rowDel': mutate(() => { getPath(p, b.dataset.list).splice(+b.dataset.i, 1); if (b.dataset.list.startsWith('costEst')) S._ceOpen = true; }); break;
      case 'techTpl': mutate(() => { const tp = E.TECH_TEMPLATES[p.info.sector] || E.TECH_TEMPLATES.other;
        tp.materials.forEach(k => { if (!p.tech.materials.some(m => m.tplKey === k)) p.tech.materials.push(Object.assign(ROW_TPL.material(p), { name: t('tt_' + k), tplKey: k })); });
        tp.utilities.forEach(k => { if (!p.tech.utilities.some(u => u.kind === k)) p.tech.utilities.push(Object.assign(ROW_TPL.utility(p), { kind: k, name: t('uk_' + k) })); }); }); toast(t('tc_tplDone')); break;
      case 'techApply': { const dup = p.opex.lines.filter(l => ['raw', 'utilities', 'maintenance'].includes(l.key) && num(l.amount) > 0).map(l => l.name || t('op_' + l.key));
        modal(t('tc_apply'), t('tc_applyConfirm') + (dup.length ? ' ' + t('tc_applyDup', { list: dup.join(', ') }) : ''), t('tc_apply'), () => { pushHist(p, ''); E.applyTech(p); touch(p); keepScroll(render); toast(t('tc_appliedToast')); }); break; }
      case 'ceLang': mutate(() => { p.costEst.lang = +b.dataset.v; S._ceOpen = true; }); break;
      case 'ceApply': { const r = E.costEstimate(ceOf(p));
        modal(t('ce_apply'), t('ce_applyConfirm', { a: moneyTxt(r.toCapex.equipment, true), b: moneyTxt(r.total, true) }), t('ce_apply'), () => { pushHist(p, ''); const c = r.toCapex;
          ['equipment', 'installation', 'building', 'infrastructure', 'engineering'].forEach(k => { if (c[k] > 0 || k === 'equipment') p.capex[k] = Math.round(c[k]); });
          S._ceOpen = true; touch(p); keepScroll(render); toast(t('ce_applied')); }); break; }
      case 'resetStep': { const stp = +b.dataset.step; if (!p || isReadOnly()) break;
        modal(t('resetStep'), t('resetConfirm', { s: t('step' + stp) }), t('resetStep'), () => {
          pushHist(p, ''); const d = E.defaultProject();
          for (const k of STEP_SECS[stp] || []) { if (k === 'info') { const nm = p.info.name; p.info = d.info; p.info.name = nm; } else p[k] = d[k]; }
          if (stp === 2) delete p.capex.capexPhasing;
          touch(p); keepScroll(render); toast(t('resetDone'));
        }); break; }
      case 'newTpl': { newProject(false); const np0 = cur(); const np = E.applyTemplate(np0, b.dataset.k, S.lang); Object.assign(np0, np); np0.template = b.dataset.k; touch(np0); toast(t('tplApplied')); go('wizard'); break; }
      case 'railMini': S.prefs.rail = railMini() ? 'full' : 'mini'; savePrefs(); render(); { const rb = document.querySelector('[data-action=railMini]'); if (rb) rb.focus(); } break;
      case 'quickNew': S.quickForm = null; break;
      case 'landRentApply': { const K = p.capex || {}, rent = Math.round((+K.landArea || 0) * (+K.landRentRate || 0) * 1000) / 1000; if (!(rent > 0)) break;
        mutate(() => { let l = p.opex.lines.find(x => x.key === 'rent'); if (!l) { l = { id: 'rent', key: 'rent', name: '', type: 'fixed', basis: 'annual', amount: 0 }; p.opex.lines.push(l); }
          l.type = 'fixed'; l.basis = 'annual'; l.amount = rent; });
        toast(t('la_applied', { v: moneyTxt(rent) })); break; }
      case 'caseMenu': { const show = () => { const c = document.getElementById('cases'); if (c) { c.scrollIntoView({ block: 'start', behavior: 'smooth' }); c.focus({ preventScroll: true }); } }; if (S.view !== 'home') { go('home'); setTimeout(show, 60); } else show(); break; }
      case 'caseOpen': loadCase(b.dataset.k); break;
      case 'lectureOpen': loadLecture(b.dataset.k); break;
      case 'realFix': { const p = cur(); if (!p || !p.simple || isReadOnly()) break; pushHist(p, ''); const MR = E.simpleMakeRealistic(p, S.lang); p.simple.realFix = (p.simple.realFix || []).concat(MR.changed); S.mc = null; touch(p); render(); toast(t(MR.realism.ok ? 'rl_fixedOk' : 'rl_fixedStill')); break; }
      case 'pview': S.prefs.pview = b.dataset.v; savePrefs(); { const l = document.getElementById('plist'); if (l) l.innerHTML = projCards(); document.querySelectorAll('[data-action=pview]').forEach(x => { const on = x.dataset.v === b.dataset.v; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); } break;
      case 'newGov': newProject(false); cur().info.governorate = b.dataset.gov; touch(cur()); go('wizard'); break;
      case 'tour': endTour(); startTour(S.view === 'results' ? 'results' : (go('home'), 'home')); break;
      case 'open': openProject(id, 'results'); break;
      case 'edit': openProject(id, 'edit'); break;
      case 'archive': { const q = S.projects.find(x => x.id === id); if (!q) break; q.archived = !q.archived; if (!q.archived) delete q.archived; touch(q); saveNow(); keepScroll(render); toast(t(q.archived ? 'pm_archivedT' : 'pm_unarchivedT')); break; }
      case 'pjson': { const q = S.projects.find(x => x.id === id) || cur(); if (q) saveFile(fileBase(q) + '_project.json', JSON.stringify(projectBundle([q]), null, 2), 'application/json'); break; }
      case 'dup': duplicate(id); render(); toast(S.lang === 'ar' ? 'تم النسخ' : 'Duplicated'); break;
      case 'dupOpen': { const c = duplicate(id); if (c) { toast(S.lang === 'ar' ? 'تم النسخ' : 'Duplicated'); openProject(c.id, 'results'); } break; }
      case 'del': del(id); break;
      case 'cmpToggle': {
        const i = S.compare.indexOf(id);
        if (b.checked && i < 0) { if (S.compare.length >= 4) { b.checked = false; toast(S.lang === 'ar' ? 'يمكن مقارنة 4 مشاريع كحد أقصى' : 'Compare up to 4 projects', 'warn'); return; } S.compare.push(id); }
        if (!b.checked && i >= 0) S.compare.splice(i, 1);
        keepScroll(render); break;
      }
      case 'step': e.preventDefault(); if (+b.dataset.step === 7) { go('results'); break; } S.step = +b.dataset.step; if (S.view !== 'wizard') go('wizard'); else render(); break;
      case 'next': S.step = ORDER[Math.min(ORDER.length - 1, ORDER.indexOf(S.step) + 1)] || 1; render(); break;
      case 'prev': S.step = ORDER[Math.max(0, ORDER.indexOf(S.step) - 1)] || 1; render(); break;
      case 'results': go('results'); break;
      case 'tplApply': {
        const k = (document.getElementById('tplSel') || {}).value; if (!k || !p) break;
        modal(t('tplApply'), t('tplConfirm'), t('tplApply'), () => {
          const np = E.applyTemplate(p, k, S.lang); Object.assign(p, np); touch(p); toast(t('tplApplied')); keepScroll(render);
        }); break;
      }
      case 'phaseSet': mutate(() => { const C0 = Math.max(1, Math.round(num(p.info.constructionYears))); const e0 = Math.round(1000 / C0) / 10; p.capex.capexPhasing = Array.from({ length: C0 }, (_, i) => i === C0 - 1 ? Math.round((100 - e0 * (C0 - 1)) * 10) / 10 : e0); }); break;
      case 'phaseEven': mutate(() => { delete p.capex.capexPhasing; }); break;
      case 'prodRampAdd': mutate(() => { const q = p.revenue.products[+b.dataset.i]; const base = q.util !== '' && q.util != null ? num(q.util) : num(p.revenue.utilization); q.ramp = (Array.isArray(q.ramp) ? q.ramp : []).concat([base]); }); break;
      case 'prodRampDel': mutate(() => { p.revenue.products[+b.dataset.i].ramp.splice(+b.dataset.j, 1); }); break;
      case 'waccRef': mutate(() => { const R = E.WACC_REF, br = R.betaU[p.info.sector] || R.betaU.other; p.fin.wacc = Object.assign({}, p.fin.wacc, { rf: R.rf, matureErp: R.matureErp, crp: R.crp, betaU: br[1] }); S._waccOpen = true; }); break;
      case 'waccUse': { const w = E.wacc(p); if (w.ok) mutate(() => { p.fin.discountRate = Math.round(w.wacc * 100) / 100; S._waccOpen = true; }); toast(t('w_used', { r: (Math.round(w.wacc * 100) / 100) + '%' })); break; }
      case 'waccUseKe': { const w = E.wacc(p); if (w.ok) mutate(() => { p.fin.equityReturn = Math.round(w.ke * 100) / 100; S._waccOpen = true; }); toast(t('w_usedKe', { r: (Math.round(w.ke * 100) / 100) + '%' })); break; }
      case 'rampAdd': mutate(() => { p.revenue.ramp = (p.revenue.ramp || []).concat([num(p.revenue.utilization)]); }); break;
      case 'rampDel': mutate(() => p.revenue.ramp.splice(+b.dataset.i, 1)); break;
      case 'prodAdd': mutate(() => p.revenue.products.push(E.newProduct({ unit: p.revenue.products[0].unit }))); break;
      case 'prodDel': mutate(() => { const rm = p.revenue.products.splice(+b.dataset.i, 1)[0]; p.opex.lines.forEach(l => { if (l.product === rm.id) l.product = 'all'; }); }); break;
      case 'lineAdd': mutate(() => p.opex.lines.push({ id: 'c' + Date.now().toString(36), key: 'custom', custom: true, name: '', type: 'fixed', basis: 'annual', amount: 0, product: 'all' })); break;
      case 'lineDel': mutate(() => p.opex.lines.splice(+b.dataset.i, 1)); break;
      case 'staffAdd': mutate(() => p.staff.rows.push(E.newStaff())); break;
      case 'staffDel': mutate(() => p.staff.rows.splice(+b.dataset.i, 1)); break;
      case 'facAdd': mutate(() => p.fin.facilities.push(E.newFacility({ share: 0, rate: num(p.fin.interestRate, 7) }))); break;
      case 'facDel': mutate(() => p.fin.facilities.splice(+b.dataset.i, 1)); break;
      case 'tab': S.tab = b.dataset.tab; document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b)); document.getElementById('tblBox').innerHTML = tableFor(S.tab, analysis(p, true)); break;
      case 'wiReset': S.whatIf = zeroWI(); document.querySelectorAll('[data-wi]').forEach(x => x.value = 0); updateWhatIf(); break;
      case 'mcRun': runMC(); break;
      case 'mcCancel': cancelMC(); break;
      case 'wipeAll': modal(t('pv_wipe'), t('pv_wipeConfirm'), t('pv_wipeOk'), () => { try { const ks = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('ofc.')) ks.push(k); } ks.forEach(k => localStorage.removeItem(k)); } catch (e) { } S.projects = []; S.currentId = null; S.compare = []; S.quickForm = null; cache.clear(); location.hash = '#home'; render(); toast(t('pv_wiped')); }); break;
      case 'jump': e.preventDefault(); { const tg = document.getElementById(id); if (tg) { tg.scrollIntoView({ block: 'start', behavior: 'smooth' }); const h = tg.querySelector('h2') || tg; h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } } break;
      case 'corrAdd': mutate(() => { const on = Object.keys(p.risk.vars || {}).filter(k => p.risk.vars[k].on); if (on.length >= 2) p.risk.corr.push({ a: on[0], b: on[1], rho: 0.5 }); }); break;
      case 'corrDel': mutate(() => { p.risk.corr.splice(+b.dataset.i, 1); }); break;
      case 'comboToggle': if (!p || isReadOnly()) break; pushHist(p, ''); { if (!p.stress) p.stress = {}; if (!Array.isArray(p.stress.combos)) p.stress.combos = JSON.parse(JSON.stringify(E.STRESS_DEFAULT.combos)); const c = p.stress.combos[+b.dataset.i]; const k = b.dataset.k; const ix = c.drivers.indexOf(k); if (b.checked && ix < 0) c.drivers.push(k); else if (!b.checked && ix >= 0) c.drivers.splice(ix, 1); touch(p); const o = document.getElementById('stressOut'); if (o) o.innerHTML = stressOut(p); } break;
      case 'toggleMonthly': S.showMonthly = !S.showMonthly; drawCash(); break;
      case 'aiExplain': aiAsk('explain'); break;
      case 'aiReview': aiAsk('review'); break;
      case 'aiStop': if (S.ai.abort) S.ai.abort.abort(); break;
      case 'aiScen': aiJson('scen'); break;
      case 'aiStudy': aiStudy(b.dataset.k); break;
      case 'validate': go('validate'); break;
      case 'optApply': { const p = cur(); if (!p || !p.simple || isReadOnly()) break; const O = E.simpleOptions(p, S.lang), o = O.opts.find(x => x.key === b.dataset.k); if (!o) break;
        pushHist(p, ''); const s = p.simple; s.userSet = s.userSet || {}; s.aiSet = s.aiSet || {};
        if (!(num(s.capBase) > 0) && num(s.capacity) > 0) s.capBase = num(s.capacity);
        for (const x of o.setup) { if (x.k === 'location') { s.location = x.to; s.userSet.location = true; delete s.aiSet.location; } if (x.k === 'capacity') { E.simpleScaleCapacity(s, x.to); s.userSet.capacity = true; delete s.aiSet.capacity; } }
        for (const c of o.changes) {
          if (c.k === 'price' || c.k === 'raw') { s[c.k] = +c.to.toFixed(2); s.userSet[c.k] = true; delete s.aiSet[c.k]; }
          if (c.k === 'saving') { s.savMode = 'direct'; s.saving = Math.round(c.to); s.userSet.saving = true; }
          if (c.k === 'loan') { s.loanPct = c.toP; s.loanYears = c.toY; s.userSet.loanPct = s.userSet.loanYears = true; }
          if (c.k === 'capex') { s.inv = Object.assign({}, s.inv, { method: 'total', total: Math.round(c.total), from: s.inv && s.inv.method }); }
        }
        E.applySimple(p, S.lang); touch(p); toast(t('op_applied')); { const y = window.scrollY; render(); window.scrollTo({ top: y }); } break; }
      case 'improveApply': { const p = cur(); if (!p || !p.simple || isReadOnly()) break; const I = E.simpleImprove(p, S.lang); if (!I.steps.length) break;
        pushHist(p, ''); const s = p.simple; s.userSet = s.userSet || {}; s.aiSet = s.aiSet || {};
        if (!(num(s.capBase) > 0)) s.capBase = num(s.capacity);
        for (const x of I.steps) { if (x.k === 'location') { s.location = x.to; s.userSet.location = true; delete s.aiSet.location; } if (x.k === 'capacity') { E.simpleScaleCapacity(s, x.to); s.userSet.capacity = true; delete s.aiSet.capacity; } }
        E.applySimple(p, S.lang); touch(p); toast(t('im_applied')); { const y = window.scrollY; render(); window.scrollTo({ top: y }); } break; }
      case 'locUse': { const p = cur(); if (!p || !p.simple || isReadOnly() || !E.SIMPLE_PRESETS.includes(b.dataset.k)) break;
        pushHist(p, ''); p.simple.location = b.dataset.k; (p.simple.userSet = p.simple.userSet || {}).location = true; E.applySimple(p, S.lang); touch(p); { const y = window.scrollY; render(); window.scrollTo({ top: y }); } break; }
      case 'aiFill': aiFill(b.dataset.k.split(',')); break;
      case 'aiKeyDel': SV.setKey(''); aiResetSampler(); toast(t('ai_keyRemoved')); render(); break;
      case 'aiAnswer': { const q = p && p.simple && p.simple.aiAsk; if (!q) break; p.simple.aiQA = (p.simple.aiQA || []).concat([{ q: q.question, a: b.dataset.v }]); const keys = q.keys || ['investment']; p.simple.aiAsk = null; aiFill(keys); break; }
      case 'aiSkipQ': { const q = p && p.simple && p.simple.aiAsk; if (!q) break; p.simple.aiQA = (p.simple.aiQA || []).concat([{ q: q.question, a: 'Not known — use your best typical assumption.' }]); p.simple.aiNoAsk = true; const keys = q.keys || ['investment']; p.simple.aiAsk = null; aiFill(keys); break; }
      case 'invPick': mutate(() => { p.simple.inv.pick = b.dataset.v; E.applySimple(p, S.lang); }); break;
      case 'aiData': aiJson('data'); break;
      case 'aiScenUse': { const sc = S.ai.scen && S.ai.scen.items[+b.dataset.i]; if (!sc) break; const as = b.dataset.as;
        if (as === 'whatif') { S.whatIf = { price: sc.price, volume: sc.volume, capex: sc.capex, opex: sc.opex, utilization: 0, rate: sc.rate, delay: sc.delay }; S.rtab = 'risk'; S.rsub = 'test'; render();
          const w = document.getElementById('wiOut'); if (w) w.scrollIntoView({ block: 'center' }); toast(t('aiWIDone', { n: sc.name })); break; }
        mutate(() => { p.scenarios[as] = { price: sc.price, volume: sc.volume, capex: sc.capex, opex: sc.opex, rate: sc.rate, delay: sc.delay, label: sc.name, ai: true }; });
        toast(t('aiScenDone', { n: sc.name, s: t('sc_' + as) })); break; }
      case 'aiSuggApply': { const sel = [...document.querySelectorAll('[data-aisel]:checked')].map(x => S.ai.sugg.items[+x.dataset.aisel]).filter(Boolean); if (!sel.length) break;
        let n = 0; mutate(() => { n = E.applyAiSuggestions(p, sel, undefined, S.lang); }); S.ai.sugg = null; renderAI(true); toast(t('aiApplied', { n })); break; }
      case 'aiClear': S.ai = { messages: [], busy: false, text: '', abort: null, task: null }; renderAI(true); break;
      case 'share': toggleShare(); break;
      case 'openShared': openShared(b.dataset.owner, id); break;
      case 'copyShared': { if (!S.viewShared) break; const c = JSON.parse(JSON.stringify(S.viewShared.project)); c.id = E.uid(); c.share = { enabled: false }; c.updatedAt = c.createdAt = new Date().toISOString(); S.projects.unshift(c); S.viewShared = null; S.currentId = c.id; S.dirty.add(c.id); saveNow(); toast(t('copied')); render(); break; }
      case 'pdf': doExport('pdf', b.dataset.lang); break;
      case 'pack': bankPack(); break;
      case 'xlsx': doExport('xlsx'); break;
      case 'qSave': saveQuick(false); break;
      case 'qDraftRestore': { const d = quickDraft(); if (d) { S.quickForm = Object.assign({}, d.form); render(); toast(t('pm_draftRestored')); } break; }
      case 'qDraftDiscard': clearQuickDraft(); { const bar = document.getElementById('qDraft'); if (bar) bar.remove(); } break;
      case 'qContinue': saveQuick(true); break;
      case 'backup': saveFile('oman_feasibility_projects_backup.json', JSON.stringify(projectBundle(S.projects), null, 2), 'application/json'); break;
    }
  });
/* app/28_import_recovery.js — Import, export bundles and crash recovery.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- complete project data: export bundle and import (JSON or a workbook exported by this tool) ---------- */
  function projectBundle(list) {
    const versions = {}; list.forEach(p => { const v = versionsOf(p.id); if (v.length) versions[p.id] = v; });
    return { app: 'oman-project-feasibility-checker', schema: 3, exportedAt: new Date().toISOString(), projects: list.map(p => { const c = JSON.parse(JSON.stringify(p)); delete c.share; return c; }), versions };
  }
  function importBundle(data) {
    data = E.sanitizeData(data);
    const arr = (Array.isArray(data) ? data : (data && Array.isArray(data.projects)) ? data.projects : [data]).slice(0, 500); const vers = (data && data.versions && typeof data.versions === 'object' && !Array.isArray(data.versions)) ? data.versions : {};
    let n = 0, bad = 0;
    for (const raw of arr) {
      if (!E.looksLikeProject(raw)) { bad++; continue; }
      let p; try { p = E.normalize(raw); } catch (e) { bad++; continue; }
      const oldId = p.id; if (!p.id || S.projects.some(x => x.id === p.id)) p.id = E.uid();
      p.share = { enabled: false }; p.updatedAt = p.updatedAt || new Date().toISOString();
      S.projects.unshift(p); S.dirty.add(p.id); n++;
      const v = vers[oldId]; if (Array.isArray(v) && v.length && !versionsOf(p.id).length) lsSet(VKEY(p.id), JSON.stringify(v.slice(0, 20)));
    }
    return { n, bad };
  }
  async function readWorkbookProject(buf) {
    if (!window.OFCXlsxRead) throw new Error(t('libMissing'));
    try { return await window.OFCXlsxRead.readProject(buf); }
    catch (e) { const c = e && e.code; throw new Error(t(c === 'noData' || c === 'notWorkbook' ? 'pm_xlsxNoData' : c === 'noInflate' ? 'pm_xlsxOld' : c === 'tooLarge' || c === 'tooManyEntries' ? 'pm_fileTooLarge' : 'pm_xlsxBad')); }
  }
  const IMPORT_MAX = 20 * 1024 * 1024;
  document.addEventListener('change', e => {
    const el = e.target; if (el.dataset.action !== 'import' || !el.files || !el.files[0]) return;
    const file = el.files[0]; const isX = /\.xlsx$/i.test(file.name);
    if (file.size > IMPORT_MAX) { toast(t('pm_importFail', { m: t('pm_fileTooLarge') }), 'error'); el.value = ''; return; }
    const fr = new FileReader();
    fr.onload = async () => {
      try {
        const data = isX ? await readWorkbookProject(fr.result) : JSON.parse(fr.result);
        const { n, bad } = importBundle(data);
        if (!n) throw new Error(t('pm_importNone'));
        saveNow(); render(); toast(t('pm_imported', { n }) + (bad ? ' ' + t('pm_importSkipped', { n: bad }) : ''));
      } catch (err) { toast(t('pm_importFail', { m: err.message || err }), 'error'); }
      el.value = '';
    };
    if (isX) fr.readAsArrayBuffer(file); else fr.readAsText(file);
  });
  /* ---------- recovery: never lose a pending save; keep tabs in step ---------- */
  const flushPending = () => { if (saveT) { clearTimeout(saveT); saveT = null; saveLocal(); } saveQuickDraft(true); };
  window.addEventListener('pagehide', flushPending);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushPending(); });
  window.addEventListener('storage', ev => {
    if (ev.key !== KEY || ev.newValue == null || saveT) return;
    try {
      const other = JSON.parse(ev.newValue); if (!Array.isArray(other)) return;
      S.projects = other.filter(E.looksLikeProject).map(x => E.normalize(E.sanitizeData(x))); cache.clear();
      if (S.currentId && !S.projects.some(x => x.id === S.currentId)) S.currentId = null;
      if (['home', 'compare'].includes(S.view)) { const y = window.scrollY; render(); window.scrollTo({ top: y }); }
      else if (S.view === 'results' || S.view === 'wizard') { const y = window.scrollY; render(); window.scrollTo({ top: y }); toast(t('pm_otherTab')); }
    } catch (e) { }
  });
  window.addEventListener('hashchange', route);
  window.addEventListener('focus', () => { if (S.cloud.status === 'on' && S.view === 'home') loadShared(); });

/* app/29_boot.js — Boot.
 * Fragment of one UI closure: build.sh concatenates src/app/*.js in file order into js/app.js. Not loadable on its own. */
  /* ---------- boot ---------- */
  // last-resort reporting: an unexpected error shows a message instead of failing silently (data stays saved)
  let _lastErr = 0;
  const onFail = (msg) => { const now = Date.now(); if (now - _lastErr < 4000) return; _lastErr = now; try { toast(t('er_toast'), 'error'); } catch (e) { } console.error(msg); };
  window.addEventListener('error', ev => { if (ev && ev.target && ev.target !== window && (ev.target.tagName === 'SCRIPT' || ev.target.tagName === 'LINK')) return; onFail(ev && (ev.error || ev.message)); });
  window.addEventListener('unhandledrejection', ev => onFail(ev && ev.reason));
  /* Keep the side menu in view while scrolling.
     Normally CSS (position: sticky) does this. Some viewers show the page in a frame that grows to the page's full
     height, so the frame itself never scrolls and sticky has nothing to stick to: the menu then stays at the top and
     an empty column follows it down. In that case only, thin invisible markers down the page report which part of the
     page is on screen (IntersectionObserver measures against the outer window) and the menu is moved there. */
  (function railFollow() {
    if (typeof IntersectionObserver === 'undefined') return;
    let inFrame = false; try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
    if (!inFrame) return;
    const STEP = 24; let layer = null, io = null, vis = new Map(), on = false, raf = 0;
    const docH = () => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
    const frameGrows = () => docH() <= window.innerHeight + 4 && window.innerHeight > 700;
    const apply = () => {
      raf = 0;
      const rail = document.querySelector('.rail'); if (!rail) return;
      if (!on || window.innerWidth < 761 || !vis.size) { rail.style.transform = ''; rail.style.height = ''; return; }
      let top = Infinity, bottom = -Infinity;
      vis.forEach(v => { if (v.top < top) top = v.top; if (v.bottom > bottom) bottom = v.bottom; });
      const col = rail.parentElement; const colTop = col.getBoundingClientRect().top + window.scrollY;
      const hh = (document.querySelector('.top') || { offsetHeight: 0 }).offsetHeight;
      const start = Math.max(colTop, top + (top < hh ? hh - top : 0));        // below the header while it is on screen
      const shift = Math.max(0, Math.min(start - colTop, col.offsetHeight - 200));
      rail.style.transform = shift ? `translateY(${Math.round(shift)}px)` : '';
      rail.style.height = Math.max(200, Math.min(bottom, colTop + col.offsetHeight) - start) + 'px';
    };
    const build = () => {
      if (io) io.disconnect(); vis.clear(); if (layer) layer.remove();
      on = frameGrows(); document.documentElement.classList.toggle('framefit', on); if (!on) { apply(); return; }
      layer = document.createElement('div'); layer.setAttribute('aria-hidden', 'true');
      layer.style.cssText = 'position:absolute;top:0;left:0;width:1px;pointer-events:none;visibility:hidden;z-index:-1';
      const n = Math.ceil(docH() / STEP); let html = '';
      for (let i = 0; i < n; i++) html += `<i data-y="${i * STEP}" style="position:absolute;left:0;width:1px;height:${STEP}px;top:${i * STEP}px"></i>`;
      layer.innerHTML = html; document.body.appendChild(layer);
      io = new IntersectionObserver(entries => {
        for (const e of entries) {
          const y = +e.target.dataset.y;
          if (e.isIntersecting && e.intersectionRect.height > 0) vis.set(y, { top: y + (e.intersectionRect.top - e.boundingClientRect.top), bottom: y + (e.intersectionRect.bottom - e.boundingClientRect.top) });
          else vis.delete(y);
        }
        if (!raf) raf = requestAnimationFrame(apply);
      }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
      layer.querySelectorAll('i').forEach(el => io.observe(el));
    };
    let bt = 0; const later = () => { clearTimeout(bt); bt = setTimeout(build, 250); };
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(later).observe(document.body);
    window.addEventListener('resize', later); window.addEventListener('hashchange', later);
    S._railApply = () => { if (on && !raf) raf = requestAnimationFrame(apply); };
    later();
  })();
  load();
  route();
  aiProbe();
  if (S.loadWarn) setTimeout(() => toast(t(S.loadWarn), 'warn'), 300);
  setTimeout(() => { getDownloads(); cloudInit(); }, 0);
})();
