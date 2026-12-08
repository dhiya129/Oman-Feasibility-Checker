/* Monte Carlo simulation in a background thread so the page stays responsive.
 * Messages in:  { cmd: 'run', project, runs, batch }  |  { cmd: 'cancel' }
 * Messages out: { type: 'progress', done, runs } | { type: 'done', summary } | { type: 'cancelled' } | { type: 'error', message } */
/* global importScripts, OFCEngine */
importScripts('engine.js');
let cancelled = false;
self.onmessage = ev => {
  const msg = ev.data || {};
  if (msg.cmd === 'cancel') { cancelled = true; return; }
  if (msg.cmd !== 'run') return;
  cancelled = false;
  const E = self.OFCEngine; const runs = msg.runs | 0; const batch = msg.batch || 100;
  const results = []; let offset = 0;
  const step = () => {
    if (cancelled) { self.postMessage({ type: 'cancelled' }); return; }
    try {
      const n = Math.min(batch, runs - results.length);
      // same seed/offset sequence as the main-thread runner, so results are identical
      for (let k = 0; k < Math.ceil(n / 50); k++) { const m = Math.min(50, runs - results.length); results.push(...E.mcBatch(msg.project, null, m, offset)); offset++; }
      self.postMessage({ type: 'progress', done: results.length, runs });
      if (results.length >= runs) self.postMessage({ type: 'done', summary: E.mcSummary(results) });
      else setTimeout(step, 0);
    } catch (e) { self.postMessage({ type: 'error', message: String(e && e.message || e) }); }
  };
  step();
};
