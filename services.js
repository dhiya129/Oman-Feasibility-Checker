/*
 * Optional services layer — Oman Project Feasibility Checker
 *
 * Everything the tool needs to work (calculations, local storage, project management, charts, risk analysis,
 * PDF/Excel export, import/export, English/Arabic) runs in the browser with no server. Four features need an
 * outside service and are switched off when none is available — they are never simulated:
 *
 *   'sample'    AI assistant (plain-language explanation and review). Interface: { stream({messages, system, max_tokens, signal}) → async iterable of {type:'text', text} }
 *   'db'        Cloud sync, sharing and comments. Interface: Firestore-style { doc(path).get()/set()/delete(), collection(path).get()/add()/orderBy().limit().onSnapshot() }
 *   'user'      Signed-in user for the db. Interface: { id() → Promise<string>, profiles(ids) → Promise<{[id]: {name}}> }
 *   'downloads' Save-file prompt for sandboxed frames. Without it, files download through a normal browser link.
 *
 * Where providers come from, in order:
 *   1. window.OFC_CONFIG.providers[name] — set by the site owner in a script loaded before this file, e.g.
 *        <script>window.OFC_CONFIG = { providers: { db: firebase.firestore(), user: myUserAdapter } };</script>
 *      A provider may be the object itself or a function returning a Promise of it.
 *   2. window.claude.use(name) — when the page is opened inside Claude.
 *   3. For 'sample' only, on a standalone copy of the site:
 *        - window.OFC_CONFIG.aiEndpoint — a URL on the site owner's server that forwards requests to the Anthropic
 *          Messages API with the owner's key (the key never reaches the browser), or
 *        - an Anthropic API key the user pastes in the app (kept only in this browser's localStorage, sent only
 *          to api.anthropic.com).
 *   4. none — the feature shows that it is unavailable.
 */
(function (root) {
  'use strict';
  const cache = {};
  const cfg = () => (root.OFC_CONFIG && root.OFC_CONFIG.providers) || {};
  const hasClaude = () => !!(root.claude && typeof root.claude.use === 'function');
  const KEY = 'ofc.aiKey', MODEL = 'claude-sonnet-5-5';
  const userKey = () => { try { return root.localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
  const endpoint = () => (root.OFC_CONFIG && root.OFC_CONFIG.aiEndpoint) || '';
  /** A 'sample' provider over the Anthropic Messages API: (messages, {signal, onText, max_tokens}) → {text}. */
  function apiSampler(url, key) {
    return async function (messages, opts) {
      opts = opts || {};
      const headers = { 'content-type': 'application/json' };
      if (key) Object.assign(headers, { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' });
      const body = { model: (root.OFC_CONFIG && root.OFC_CONFIG.aiModel) || MODEL, max_tokens: opts.max_tokens || 2048, messages: messages.map(m => ({ role: m.role, content: String(m.content) })) };
      if (opts.system) body.system = opts.system;
      if (Number.isFinite(opts.temperature)) body.temperature = opts.temperature;   // 0 for estimates: the same description should give the same figures
      const r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: opts.signal });
      let data = null; try { data = await r.json(); } catch (e) { data = null; }
      if (!r.ok) { const err = new Error((data && data.error && data.error.message) || ('HTTP ' + r.status)); err.code = r.status === 401 ? 'bad_key' : 'http_' + r.status; throw err; }
      const text = ((data && data.content) || []).filter(c => c.type === 'text').map(c => c.text).join('');
      if (opts.onText) opts.onText({ text });
      return { text };
    };
  }
  const SV = {
    NAMES: ['sample', 'db', 'user', 'downloads'],
    /** 'configured' (site owner providers), 'claude' (inside Claude) or 'standalone'. */
    env() { return Object.keys(cfg()).length ? 'configured' : hasClaude() ? 'claude' : 'standalone'; },
    /** Where the AI comes from: 'configured', 'claude', 'endpoint', 'key' or '' (none). */
    aiSource() { if ('sample' in cfg()) return 'configured'; if (hasClaude()) return 'claude'; if (endpoint()) return 'endpoint'; if (userKey()) return 'key'; return ''; },
    /** Has the user saved their own API key? */
    hasKey() { return !!userKey(); },
    /** Save or remove the user's own API key (standalone copies only). */
    setKey(k) { try { if (k) root.localStorage.setItem(KEY, k.trim()); else root.localStorage.removeItem(KEY); } catch (e) { /* storage blocked */ } delete cache.sample; },
    /** Has any source for this service? (does not guarantee it will connect) */
    offered(name) { return name in cfg() || hasClaude() || (name === 'sample' && !!(endpoint() || userKey())); },
    /**
     * Resolve a provider. Promise of: the provider; null when a source exists but failed or refused;
     * undefined when no source exists at all (standalone).
     */
    get(name) {
      if (name in cache) return cache[name];
      const c = cfg();
      let pr;
      if (name in c) { const v = c[name]; pr = Promise.resolve().then(() => (typeof v === 'function' ? v() : v)).then(x => x || null).catch(() => null); }
      else if (hasClaude()) pr = root.claude.use(name).catch(() => null).then(x => x || (name !== 'sample' ? null   // inside Claude but not available (e.g. not signed in): fall back to the site's endpoint or the user's key
        : endpoint() ? apiSampler(endpoint(), '') : userKey() ? apiSampler('https://api.anthropic.com/v1/messages', userKey()) : null));
      else if (name === 'sample' && endpoint()) pr = Promise.resolve(apiSampler(endpoint(), ''));
      else if (name === 'sample' && userKey()) pr = Promise.resolve(apiSampler('https://api.anthropic.com/v1/messages', userKey()));
      else pr = Promise.resolve(undefined);
      cache[name] = pr; return pr;
    },
    /** For tests: forget resolved providers. */
    reset() { for (const k in cache) delete cache[k]; }
  };
  root.OFCServices = SV;
  if (typeof module !== 'undefined' && module.exports) module.exports = SV;
})(typeof window !== 'undefined' ? window : globalThis);
