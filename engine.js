/* Oman Project Feasibility Checker — financial engine (module 01: core)
 * Pure functions, no DOM. Tested in test/engine.test.js (node).
 * Conventions: annual periods, end-of-year cash flows, period 0 = start of investment (undiscounted).
 */
(function (root) {
  'use strict';
  const E = {};
  const num = (v, d = 0) => { const n = typeof v === 'string' ? parseFloat(v) : v; return Number.isFinite(n) ? n : d; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pct = v => num(v) / 100;
  const sum = a => a.reduce((s, x) => s + x, 0);
  const zeros = n => new Array(n).fill(0);
  const hasV = v => v !== '' && v != null && isFinite(Number(v));
  E._util = { num, clamp, pct, sum, zeros, hasV };
  E._p = {}; // module-private helpers shared between engine modules

  /* ---------------- core finance functions ---------------- */
  E.npv = function (rate, cfs) {
    // running discount factor instead of Math.pow per period (same result to floating-point rounding, much faster inside IRR scans)
    const k = 1 / (1 + rate); let s = 0, d = 1;
    for (let t = 0; t < cfs.length; t++) { s += cfs[t] * d; d *= k; }
    return s;
  };

  function signChanges(cfs) {
    let n = 0, prev = 0;
    for (const c of cfs) {
      if (Math.abs(c) < 1e-9) continue;
      const s = Math.sign(c);
      if (prev && s !== prev) n++;
      prev = s;
    }
    return n;
  }
  E.signChanges = signChanges;

  /** IRR with root scanning. Returns {value, status:'ok'|'undefined'|'multiple', roots} */
  E.irr = function (cfs, guess = 0.1) {
    if (!cfs.length || signChanges(cfs) === 0) return { value: null, status: 'undefined', roots: [] };
    const f = r => E.npv(r, cfs);
    const scale = cfs.reduce((s, v) => s + Math.abs(v), 0) || 1;
    const grid = [];
    for (let i = 0; i <= 396; i++) grid.push(-0.99 + i * 0.005);          // -99% .. +99% in 0.5-pt steps
    for (let i = 1; i <= 400; i++) grid.push(0.99 * Math.pow(10000 / 0.99, i / 400)); // ~99% .. 1,000,000% log-spaced
    const vals = grid.map(f);
    if (vals.every(v => Number.isNaN(v))) return { value: null, status: 'error', roots: [] };
    const roots = []; let repeated = false;
    const bisect = (lo, hi, flo) => {
      for (let k = 0; k < 200; k++) {
        const mid = (lo + hi) / 2, fm = f(mid);
        if (fm === 0 || hi - lo < 1e-13 * Math.max(1, Math.abs(mid))) return mid;
        if (flo * fm < 0) hi = mid; else { lo = mid; flo = fm; }
      }
      return (lo + hi) / 2;
    };
    const golden = (lo, hi) => { // minimise |f| on [lo, hi]
      const g = (Math.sqrt(5) - 1) / 2; let c = hi - g * (hi - lo), d = lo + g * (hi - lo);
      for (let k = 0; k < 200 && hi - lo > 1e-14; k++) { if (Math.abs(f(c)) < Math.abs(f(d))) hi = d; else lo = c; c = hi - g * (hi - lo); d = lo + g * (hi - lo); }
      return (lo + hi) / 2;
    };
    for (let i = 0; i < grid.length; i++) {
      const a = grid[i], fa = vals[i];
      if (!Number.isFinite(fa)) continue;
      if (fa === 0) { roots.push(a); continue; }
      if (i + 1 < grid.length && Number.isFinite(vals[i + 1]) && fa * vals[i + 1] < 0) {
        const rb = bisect(a, grid[i + 1], fa); roots.push(rb);
        // rounding can split a tangent root into a tiny sign change: same sign on both sides of it means a repeated root
        const h = 1e-4 * Math.max(1, Math.abs(rb)); if (f(rb - h) * f(rb + h) > 0) repeated = true;
      }
      // tangent (repeated) root: |f| has a local minimum close to zero without a sign change
      if (i > 0 && i + 1 < grid.length && Number.isFinite(vals[i - 1]) && Number.isFinite(vals[i + 1]) && vals[i - 1] * fa > 0 && fa * vals[i + 1] > 0
        && Math.abs(fa) <= Math.abs(vals[i - 1]) && Math.abs(fa) <= Math.abs(vals[i + 1])) {
        const r = golden(grid[i - 1], grid[i + 1]);
        if (Math.abs(f(r)) < 1e-9 * scale) { roots.push(r); repeated = true; }
      }
    }
    const uniq = []; roots.sort((x, y) => x - y).forEach(r => { if (!uniq.length || Math.abs(r - uniq[uniq.length - 1]) > 1e-7 * Math.max(1, Math.abs(r))) uniq.push(r); });
    if (!uniq.length) return { value: null, status: 'undefined', roots: [] };
    if (uniq.length === 1) return { value: uniq[0], status: repeated ? 'repeated' : 'ok', roots: uniq };
    const best = uniq.slice().sort((x, y) => Math.abs(x - guess) - Math.abs(y - guess))[0];
    return { value: best, status: 'multiple', roots: uniq };
  };
  /** Modified IRR: negative flows discounted at financeRate, positive flows compounded at reinvestRate. */
  E.mirr = function (cfs, financeRate, reinvestRate) {
    const n = cfs.length - 1; if (n < 1) return null;
    let pvNeg = 0, fvPos = 0;
    cfs.forEach((c, t) => { if (c < 0) pvNeg += c / Math.pow(1 + financeRate, t); else fvPos += c * Math.pow(1 + reinvestRate, n - t); });
    if (pvNeg >= 0 || fvPos <= 0) return null;
    return Math.pow(fvPos / -pvNeg, 1 / n) - 1;
  };

  /** The textbook measures of a single project (Sullivan et al., ch. 5) from the model's yearly rows, with time 0 = start of construction:
   * PW, FW = PW(F/P,i,N), AW = PW(A/P,i,N), IRR, ERR (ε = MARR), B–C ratio (conventional and modified, PW form),
   * simple and discounted payback counted from the year the investment is made — θ and θ′ as fractions and as the end of year the balance turns positive. */
  E.textbook = function (res, rate) {
    const R = res.rows, N = res.periods.length - 1, cf = R.projectCF, i = rate;
    const pw = E.npv(i, cf), fw = pw * Math.pow(1 + i, N), aw = N > 0 ? pw * (i === 0 ? 1 / N : i / (1 - Math.pow(1 + i, -N))) : null;
    const PWs = a => a.reduce((s, x, t) => s + (x || 0) / Math.pow(1 + i, t), 0);
    const B = PWs(R.revenue), OM = PWs(R.opexTotal.map((x, t) => x + (R.taxUnlev[t] || 0) + (R.decommission[t] || 0))), I = PWs(R.capex.map((x, t) => x + (R.dWC[t] > 0 ? R.dWC[t] : 0))),
      MV = PWs(R.residual.map((x, t) => x + (R.wcRecovery[t] || 0) + (R.dWC[t] < 0 ? -R.dWC[t] : 0) + (R.grant[t] || 0)));
    const shift = Math.max(0, res.opStart - 1);   // the textbook counts payback from the investment (end of construction), not from the first construction year
    const pb = E.payback(cf), pbd = E.payback(cf, i), from = v => v == null ? null : Math.max(0, v - shift);
    const irr = E.irr(cf), err = E.mirr(cf, i, i);
    return { pw, fw, aw, irr: irr && irr.value, irrStatus: irr && irr.status, err, N, B, OM, I, MV,
      bc: I - MV + OM > 0 ? B / (I - MV + OM) : null, bcMod: I - MV > 0 ? (B - OM) / (I - MV) : null,
      theta: from(pb), thetaEoy: pb == null ? null : Math.ceil(from(pb) - 1e-9), thetaD: from(pbd), thetaDEoy: pbd == null ? null : Math.ceil(from(pbd) - 1e-9), shift };
  };
  /** Payback period in years from period 0 (interpolated). rate=null → simple. Returns null if never. */
  /** Equivalent annual annuity: NPV spread evenly over n years at the given rate (fair comparison across project lives). */
  E.eaa = function (npv, rate, n) { if (!(n > 0)) return null; return rate ? npv * rate / (1 - Math.pow(1 + rate, -n)) : npv / n; };
  E.payback = function (cfs, rate = null) {
    let cum = 0, wasNeg = false;
    for (let t = 0; t < cfs.length; t++) {
      const v = rate == null ? cfs[t] : cfs[t] / Math.pow(1 + rate, t);
      const prev = cum;
      cum += v;
      if (cum < -1e-9) wasNeg = true;
      if (wasNeg && prev < 0 && cum >= 0) return t - 1 + (-prev) / v;
    }
    return wasNeg ? null : 0;
  };

  root.OFCEngine = E;
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Tax: book depreciation, loss carry-forward, Oman tax depreciation classes and pools.
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  /* ---------------- depreciation ---------------- */
  /** Depreciation schedule for one asset vintage over n periods. */
  E.depreciate = function (cost, start, life, method, n) {
    const dep = zeros(n);
    life = Math.max(1, Math.round(num(life, 1)));
    if (cost <= 0) return { dep, bookEnd: 0 };
    let bv = cost;
    for (let k = 0; k < life; k++) {
      const t = start + k;
      if (t >= n) break;
      let d;
      if (method === 'DDB') {
        const remaining = life - k;
        d = remaining <= 1 ? bv : Math.max(bv * 2 / life, bv / remaining);
      } else d = cost / life;
      d = Math.min(d, bv);
      dep[t] = d; bv -= d;
    }
    return { dep, bookEnd: Math.max(0, bv) };
  };

  /* ---------------- tax with loss carry-forward ---------------- */
  E.taxSeries = function (taxable, rate, carryYears, holidayMask) {
    const K = Math.max(0, Math.round(num(carryYears, 0)));
    let losses = [];
    const tax = [], used = [], lossBal = [];
    for (let t = 0; t < taxable.length; t++) {
      losses = losses.filter(l => t - l.year <= K && l.amount > 1e-9);
      let ti = taxable[t];
      let u = 0;
      if (holidayMask && holidayMask[t]) { tax.push(0); used.push(0); lossBal.push(sum(losses.map(l => l.amount))); continue; }
      if (ti < 0) { if (K > 0) losses.push({ amount: -ti, year: t }); tax.push(0); }
      else {
        for (const l of losses) { const x = Math.min(l.amount, ti); l.amount -= x; ti -= x; u += x; if (ti <= 0) break; }
        tax.push(ti * rate);
      }
      used.push(u); lossBal.push(sum(losses.map(l => l.amount)));
    }
    return { tax, used, lossBal };
  };

  /* ---------------- Oman tax depreciation (PwC Worldwide Tax Summaries, Oman — Deductions, reviewed 07 Jul 2026) ---------------- */
  E.TAX_CLASSES = {
    building: { permanent: 0.04, industrial: 0.08, semi: 0.15, full: 1 },
    infra: { infra: 0.10, building: null },
    pool: { pool3: 0.15, pool1: 1 / 3 }
  };
  /** Straight-line at a % of cost per year. */
  function slRate(cost, rate, start, n) {
    const d = zeros(n); let rem = cost;
    for (let t = start; t < n && rem > 1e-9; t++) { const x = Math.min(cost * rate, rem); d[t] = x; rem -= x; }
    return { dep: d, wdv: Math.max(0, rem) };
  }
  /** Net book value pool, declining balance; additions[t] join the pool and are first depreciated the following year. */
  function poolDep(initial, start, additions, rate, n) {
    const d = zeros(n); let wdv = 0;
    for (let t = 0; t < n; t++) {
      if (t === start) wdv += initial;
      if (t >= start) { const x = wdv * rate; d[t] = x; wdv -= x; }
      wdv += additions[t] || 0;
    }
    return { dep: d, wdv };
  }

  P.slRate = slRate; P.poolDep = poolDep;

  /* ---------------- indirect taxes: VAT and customs duty ----------------
   * Prices and costs are entered WITHOUT VAT. Output VAT on sales is collected for the Tax Authority and is never revenue.
   * Input VAT the project can recover (VAT-registered, making taxable or zero-rated supplies) is not a cost; only the
   * non-recoverable part is added to the cost of what was bought (capitalised for investment, expensed for operations)
   * and so is depreciated / deducted for income tax like the rest of that cost. Cash timing of VAT refunds is ignored.
   * Customs duty (GCC common tariff, % of CIF value; entered cost is taken as the CIF value) applies to the imported share
   * of equipment and raw materials from outside the GCC, unless an exemption applies. Import VAT is charged on CIF + duty.
   * Each amount is added once, to the item it belongs to — nothing is counted twice. */
  E.indirectTax = function (p) {
    const F = p.fin || {}, K = p.capex || {}, O = p.opex || {};
    const vatRate = clamp(num(F.vatRate, 5), 0, 100) / 100;
    const nonRec = F.vatRecovery === 'none' ? 1 : F.vatRecovery === 'partial' ? 1 - clamp(num(F.vatRecoverPct, 100), 0, 100) / 100 : 0;
    const vatNR = F.vatInZone ? 0 : vatRate * nonRec;                         // non-recoverable VAT rate on purchases
    const duty = F.customsExempt ? 0 : clamp(num(F.customsRate, 5), 0, 100) / 100;
    const capVat = vatNR * clamp(num(K.capexVatPct, 100), 0, 100) / 100;
    const opVat = vatNR * clamp(num(O.opexVatPct, 100), 0, 100) / 100;
    const eqImp = clamp(num(K.importPct), 0, 100) / 100, rawImp = clamp(num(O.rawImportPct), 0, 100) / 100;
    const isRaw = l => l.key === 'raw' || (l.src && String(l.src).startsWith('tech:m'));
    return {
      vatRate, nonRec, vatNR, duty, capVat, opVat, eqImp, rawImp,
      equipDuty: duty * eqImp,                                  // duty as a share of the equipment cost
      equipF: (1 + duty * eqImp) * (1 + capVat),                // equipment & machinery
      capF: 1 + capVat,                                         // buildings, installation, infrastructure, engineering (VAT only)
      lineDuty: l => (l.key !== 'salaries' && isRaw(l)) ? duty * rawImp : 0,
      lineF: l => l.key === 'salaries' ? 1 : (1 + (isRaw(l) ? duty * rawImp : 0)) * (1 + opVat),
      active: vatNR > 0 || duty * (eqImp + rawImp) > 0
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Financing: loan schedules (grace, annuity/equal principal, interest capitalised during construction).
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  /* ---------------- loan schedule ---------------- */
  /* ---------------- loan schedule (supports interest capitalised during construction) ---------------- */
  E.loanSchedule = function ({ amount, rate, draws, repayStart, repayYears, type, n, capitalizeUntil = 0 }) {
    const interest = zeros(n), interestPaid = zeros(n), capitalized = zeros(n), principal = zeros(n), balance = zeros(n), drawdown = zeros(n);
    let bal = 0, balloon = false, base = null, annuity = 0;
    const R = Math.max(1, Math.round(num(repayYears, 1)));
    for (let t = 0; t < n; t++) {
      const acc = t > 0 ? bal * rate : 0;
      interest[t] = acc;
      if (t < capitalizeUntil) { capitalized[t] = acc; bal += acc; } else interestPaid[t] = acc;
      drawdown[t] = draws[t] || 0;
      bal += drawdown[t];
      if (t >= repayStart && bal > 1e-9) {
        if (base == null) { base = bal; annuity = rate > 0 ? base * rate / (1 - Math.pow(1 + rate, -R)) : base / R; }
        let p = type === 'annuity' ? Math.max(0, annuity - acc) : base / R;
        p = Math.min(p, bal);
        if (t === n - 1 && bal - p > 1e-6) { p = bal; balloon = true; }
        principal[t] = p; bal -= p;
      } else if (t === n - 1 && bal > 1e-6) {
        // repayment would start after the project ends (grace period beyond the horizon): the debt is still owed, so settle it at closure
        principal[t] = bal; bal = 0; balloon = true;
      }
      balance[t] = bal;
    }
    void amount;
    return { interest, interestPaid, capitalized, principal, balance, drawdown, balloon };
  };

})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Project data: defaults, IDs, wilayat list, normalisation of saved projects (single source of truth for project shape), staff plan.
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  /* ---------------- defaults ---------------- */
  E.OPEX_KEYS = ['raw', 'utilities', 'salaries', 'maintenance', 'transport', 'marketing', 'insurance', 'admin', 'rent', 'otherFixed', 'otherVariable'];
  let _id = 0;
  E.uid = () => 'p' + Date.now().toString(36) + (++_id).toString(36) + Math.random().toString(36).slice(2, 6);

  E.defaultOpexLines = () => ([
    { id: 'raw', key: 'raw', name: '', type: 'variable', basis: 'perUnit', amount: 0, product: 'all' },
    { id: 'utilities', key: 'utilities', name: '', type: 'variable', basis: 'perUnit', amount: 0, product: 'all' },
    { id: 'salaries', key: 'salaries', name: '', type: 'fixed', basis: 'annual', amount: 0 },
    { id: 'maintenance', key: 'maintenance', name: '', type: 'fixed', basis: 'annual', amount: 0 },
    { id: 'transport', key: 'transport', name: '', type: 'variable', basis: 'perUnit', amount: 0, product: 'all' },
    { id: 'marketing', key: 'marketing', name: '', type: 'variable', basis: 'pctRevenue', amount: 0 },
    { id: 'insurance', key: 'insurance', name: '', type: 'fixed', basis: 'annual', amount: 0 },
    { id: 'admin', key: 'admin', name: '', type: 'fixed', basis: 'annual', amount: 0 },
    { id: 'rent', key: 'rent', name: '', type: 'fixed', basis: 'annual', amount: 0 },
    { id: 'otherFixed', key: 'otherFixed', name: '', type: 'fixed', basis: 'annual', amount: 0 },
    { id: 'otherVariable', key: 'otherVariable', name: '', type: 'variable', basis: 'annual', amount: 0 }
  ]);
  E.newProduct = (o = {}) => Object.assign({ id: 'pr' + Math.random().toString(36).slice(2, 8), name: '', unit: 'units', capacity: 0, price: 0, salesShare: 90, exportShare: 0 }, o);
  E.newFacility = (o = {}) => Object.assign({ id: 'f' + Math.random().toString(36).slice(2, 8), name: '', type: 'conventional', share: 100, amount: 0, rate: 7, repaymentYears: 7, graceYears: 1, repaymentType: 'equalPrincipal', capitalizeIDC: false }, o);
  E.newStaff = (o = {}) => Object.assign({ id: 's' + Math.random().toString(36).slice(2, 8), role: '', count: 1, omani: true, monthlySalary: 0 }, o);


  /** Wilayats by governorate (63). Source: Majlis A'Shura "About Oman" (Royal Decree 114/2011) plus the 2022 royal orders adding Al Jabal Al Akhdar (Ad Dakhiliyah) and Sinaw (Ash Sharqiyah North). */
  E.WILAYATS = {
    muscat: [['muscat', 'Muscat', 'مسقط'], ['muttrah', 'Muttrah', 'مطرح'], ['bawshar', 'Bawshar', 'بوشر'], ['seeb', 'As Seeb', 'السيب'], ['amerat', 'Al Amerat', 'العامرات'], ['quriyat', 'Qurayyat', 'قريات']],
    dhofar: [['salalah', 'Salalah', 'صلالة'], ['taqah', 'Taqah', 'طاقة'], ['mirbat', 'Mirbat', 'مرباط'], ['rakhyut', 'Rakhyut', 'رخيوت'], ['thumrait', 'Thumrait', 'ثمريت'], ['dhalkut', 'Dhalkut', 'ضلكوت'], ['mazyunah', 'Al Mazyunah', 'المزيونة'], ['muqshin', 'Muqshin', 'مقشن'], ['shalim', 'Shalim and Al Hallaniyat Islands', 'شليم وجزر الحلانيات'], ['sadah', 'Sadah', 'سدح']],
    musandam: [['khasab', 'Khasab', 'خصب'], ['dibba', 'Dibba', 'دبا'], ['bukha', 'Bukha', 'بخا'], ['madha', 'Madha', 'مدحاء']],
    buraimi: [['buraimi', 'Al Buraimi', 'البريمي'], ['mahdah', 'Mahdah', 'محضة'], ['sunaynah', 'As Sunaynah', 'السنينة']],
    dakhiliyah: [['nizwa', 'Nizwa', 'نزوى'], ['bahla', 'Bahla', 'بهلاء'], ['manah', 'Manah', 'منح'], ['hamra', 'Al Hamra', 'الحمراء'], ['adam', 'Adam', 'أدم'], ['izki', 'Izki', 'إزكي'], ['samail', 'Samail', 'سمائل'], ['bidbid', 'Bidbid', 'بدبد'], ['jabalakhdar', 'Al Jabal Al Akhdar', 'الجبل الأخضر']],
    batinahN: [['sohar', 'Sohar', 'صحار'], ['shinas', 'Shinas', 'شناص'], ['liwa', 'Liwa', 'لوى'], ['saham', 'Saham', 'صحم'], ['khaburah', 'Al Khaburah', 'الخابورة'], ['suwaiq', 'As Suwaiq', 'السويق']],
    batinahS: [['rustaq', 'Ar Rustaq', 'الرستاق'], ['awabi', 'Al Awabi', 'العوابي'], ['nakhal', 'Nakhal', 'نخل'], ['wadimaawil', "Wadi Al Ma'awil", 'وادي المعاول'], ['barka', 'Barka', 'بركاء'], ['musannah', 'Al Musannah', 'المصنعة']],
    sharqiyahN: [['ibra', 'Ibra', 'إبراء'], ['mudhaibi', 'Al Mudhaibi', 'المضيبي'], ['bidiyah', 'Bidiyah', 'بدية'], ['qabil', 'Al Qabil', 'القابل'], ['wadibanikhalid', 'Wadi Bani Khalid', 'وادي بني خالد'], ['dima', "Dima Wa At Ta'een", 'دماء والطائيين'], ['sinaw', 'Sinaw', 'سناو']],
    sharqiyahS: [['sur', 'Sur', 'صور'], ['kamil', 'Al Kamil Wal Wafi', 'الكامل والوافي'], ['jbbhassan', "Ja'alan Bani Bu Hassan", 'جعلان بني بو حسن'], ['jbbali', "Ja'alan Bani Bu Ali", 'جعلان بني بو علي'], ['masirah', 'Masirah', 'مصيرة']],
    dhahirah: [['ibri', 'Ibri', 'عبري'], ['yanqul', 'Yanqul', 'ينقل'], ['dhank', 'Dhank', 'ضنك']],
    wusta: [['haima', 'Haima', 'هيماء'], ['mahout', 'Mahout', 'محوت'], ['duqm', 'Ad Duqm', 'الدقم'], ['jazir', 'Al Jazir', 'الجازر']]
  };
  E.wilayatName = (gov, id, lang) => { const w = (E.WILAYATS[gov] || []).find(x => x[0] === id); return w ? w[lang === 'ar' ? 2 : 1] : ''; };
  /** Map stored location (id or legacy free text) to a wilayat id inside the governorate, or '' if it does not belong there. */
  E.matchWilayat = function (gov, loc) {
    if (!loc) return '';
    const list = E.WILAYATS[gov] || []; const raw = String(loc);
    if (list.some(x => x[0] === raw)) return raw;
    const norm = s => String(s).toLowerCase().replace(/\(.*?\)/g, '').replace(/^(al|as|ar|ad|an|ash|a)[\s'\-]+/, '').replace(/[^a-z؀-ۿ]/g, '');
    const n = norm(raw); if (!n) return '';
    const hit = list.find(x => norm(x[1]) === n || norm(x[2]) === n || norm(x[0]) === n);
    return hit ? hit[0] : '';
  };

  E.defaultProject = function () {
    const now = new Date().toISOString();
    return {
      id: E.uid(), schema: 2, mode: 'advanced', sample: false, createdAt: now, updatedAt: now, template: null,
      info: { name: '', sector: 'manufacturing', description: '', governorate: 'muscat', location: '', projectType: 'new',
        capacity: 0, capacityUnit: 'units', operatingDays: 300, hoursPerDay: '', constructionYears: 1, operatingYears: 15 },
      capex: { land: 0, landArea: '', landRentRate: '', building: 0, equipment: 0, installation: 0, infrastructure: 0, engineering: 0, licenses: 0, preOperating: 0,
        contingencyPct: 5, importPct: 0, capexVatPct: 100, wcMode: 'pctRevenue', wcAmount: 0, wcPct: 10, recvDays: 45, invDays: 30, payDays: 30,
        buildingLife: 25, infraLife: 20, equipmentLife: 10, amortYears: 5, replaceEquipment: true,
        residualMode: 'book', residualPct: 0, landResidualPct: 100, decommission: 0,
        taxBuildingClass: 'permanent', taxInfraClass: 'infra', taxEquipPool: 'pool3' },
      revenue: { utilization: 80, ramp: [60, 75], priceEsc: 2, otherRevenue: 0, products: [E.newProduct({ id: 'pr1' })] },
      opex: { costEsc: 2.5, opexVatPct: 100, rawImportPct: 0, lines: E.defaultOpexLines() },
      staff: { enabled: false, rows: [], omaniEmployerPct: 14.5, expatEmployerPct: 3, otherBenefitsPct: 0 },
      fin: { loanMode: 'pct', equityPct: 100, interestRate: 7, facilities: [E.newFacility({ id: 'f1' })], wacc: { rf: '', betaU: '', matureErp: '', crp: '', extra: '', kd: '', debtPct: '', tax: '', inflation: '' },
        grant: 0, taxRate: 15, vatRate: 5, vatRecovery: 'full', vatRecoverPct: 100, vatInZone: false, customsRate: 5, customsExempt: false, taxHolidayYears: 0, taxExempt: 'none', lossCarryYears: 5, deprMethod: 'SL', taxDeprMode: 'oman', discountRate: 10, equityReturn: 12, minDSCR: 1.25 },
      impact: { jobs: 0, omaniPct: 0, localProcPct: 0, envEnergy: '', envWater: '', envEmissions: '', envNotes: '' },
      market: E.defaultMarket(), tech: E.defaultTech(), costEst: E.defaultCostEst(), reg: E.defaultReg(),
      reliability: { capex: 'estimate', revenue: 'estimate', opex: 'estimate', fin: 'estimate' },
      scenarios: {
        optimistic: { price: 10, volume: 10, capex: -5, opex: -5, rate: -1, delay: 0 },
        pessimistic: { price: -10, volume: -10, capex: 10, opex: 10, rate: 2, delay: 0 }
      },
      risk: { runs: 1000, seed: 7, fxCapex: 0, fxOpex: 0, price: [-10, 10], volume: [-15, 10], capex: [-5, 20], opex: [-5, 10], utilization: [-10, 5] },
      liquidity: { months: 24, seasonality: [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100] },
      share: { enabled: false },
      estimated: []
    };
  };

  /** Merge a stored/partial project onto defaults; migrates v1 projects (single product, single loan). */
  E.normalize = function (p) {
    const d = E.defaultProject();
    if (!p) return d;
    const out = Object.assign({}, d, p);
    for (const k of ['info', 'capex', 'revenue', 'opex', 'fin', 'impact', 'reliability', 'staff', 'liquidity', 'share', 'market', 'tech', 'costEst', 'reg']) out[k] = Object.assign({}, d[k], p[k] || {});
    out.impact = Object.assign(E.defaultImpactExtra(), out.impact);
    out.risk = Object.assign({}, d.risk, p.risk || {});
    out.risk.vars = E.riskVars(out); out.risk.corr = Array.isArray(out.risk.corr) ? out.risk.corr : [];
    out.scenarios = {
      optimistic: Object.assign({}, d.scenarios.optimistic, (p.scenarios || {}).optimistic || {}),
      pessimistic: Object.assign({}, d.scenarios.pessimistic, (p.scenarios || {}).pessimistic || {})
    };
    if (!Array.isArray(out.opex.lines)) out.opex.lines = E.defaultOpexLines();
    if (!Array.isArray(out.revenue.ramp)) out.revenue.ramp = [];
    if (!Array.isArray(out.estimated)) out.estimated = [];
    if (!Array.isArray(out.staff.rows)) out.staff.rows = [];
    if (!Array.isArray(out.liquidity.seasonality) || out.liquidity.seasonality.length !== 12) out.liquidity.seasonality = d.liquidity.seasonality.slice();
    const pr = p.revenue || {}, pi = p.info || {}, pf = p.fin || {};
    // v1 → v2: single product from legacy fields
    if (!Array.isArray(pr.products) || !pr.products.length) {
      out.revenue.products = [E.newProduct({ id: 'pr1', name: '', unit: pi.capacityUnit || 'units', capacity: pi.capacity != null ? pi.capacity : 0,
        price: pr.price != null ? pr.price : 0, salesShare: pr.salesShare != null ? pr.salesShare : 90, exportShare: pr.exportShare != null ? pr.exportShare : 0 })];
    }
    // v1 → v2: single facility from legacy loan fields
    if (!Array.isArray(pf.facilities) || !pf.facilities.length) {
      out.fin.facilities = [E.newFacility({ id: 'f1', amount: pf.loanAmount || 0, rate: pf.interestRate != null ? pf.interestRate : 7, repaymentYears: pf.repaymentYears != null ? pf.repaymentYears : 7,
        graceYears: pf.graceYears != null ? pf.graceYears : 1, repaymentType: pf.repaymentType || 'equalPrincipal' })];
      if (p.fin && p.schema !== 2 && pf.taxDeprMode == null) out.fin.taxDeprMode = 'book'; // keep v1 results unchanged
    }
    // keep info.capacity/unit mirroring the first product (used for display)
    out.info.capacity = out.revenue.products[0].capacity; out.info.capacityUnit = out.revenue.products[0].unit;
    out.schema = 2;
    if (!E.WILAYATS[out.info.governorate]) out.info.governorate = 'muscat';
    out.info.location = E.matchWilayat(out.info.governorate, out.info.location);
    out.fin.wacc = Object.assign({}, d.fin.wacc, (pf && pf.wacc) || {});
    // one input per fact: operating days, land area and maintenance used to be asked in the technical step as well
    { const T = Object.assign({}, out.tech); let changed = false;
      if (hasV(T.availabilityDays) && num(T.availabilityDays) > 0) { out.info = Object.assign({}, out.info, { operatingDays: num(T.availabilityDays) }); changed = true; }
      if (hasV(T.land) && num(T.land) > 0 && !hasV(out.capex.landArea)) { out.capex = Object.assign({}, out.capex, { landArea: num(T.land) }); changed = true; }
      if ('availabilityDays' in T || 'land' in T || 'maintPct' in T) changed = true;
      delete T.availabilityDays; delete T.land; delete T.maintPct;
      const tm = out.opex.lines.find(l => l.src === 'tech:maint');
      if (tm) { const ml = out.opex.lines.find(l => l.key === 'maintenance');
        out.opex = Object.assign({}, out.opex, { lines: ml && !(num(ml.amount) > 0) && (ml.basis || 'annual') === 'annual'
          ? out.opex.lines.filter(l => l !== tm).map(l => l === ml ? Object.assign({}, ml, { amount: num(tm.amount), type: 'fixed', basis: 'annual' }) : l)
          : out.opex.lines.map(l => l === tm ? Object.assign({}, tm, { src: undefined, key: 'custom', custom: true, name: tm.name || 'Maintenance (technical estimate)' }) : l) }); }
      if (changed) out.tech = T; }
    if (!pf.taxExempt) { const hy = Math.max(0, Math.round(num(out.fin.taxHolidayYears))); out.fin.taxExempt = hy === 0 ? 'none' : hy === 10 ? 'zone10' : hy === 30 ? 'zone30' : 'custom'; }
    return out;
  };

  /** Staffing plan summary: annual cost including employer social-insurance contributions. */
  E.staffSummary = function (p) {
    const S = p.staff || {}; const rows = S.rows || [];
    let base = 0, omaniBase = 0, expatBase = 0, jobs = 0, omaniJobs = 0;
    for (const r of rows) {
      const c = Math.max(0, num(r.count)), annual = c * Math.max(0, num(r.monthlySalary)) * 12;
      base += annual; jobs += c;
      if (r.omani) { omaniBase += annual; omaniJobs += c; } else expatBase += annual;
    }
    const contributions = omaniBase * pct(S.omaniEmployerPct) + expatBase * pct(S.expatEmployerPct);
    const other = base * pct(S.otherBenefitsPct);
    return { enabled: !!S.enabled, base, omaniBase, expatBase, contributions, other, total: base + contributions + other, jobs, omaniJobs, omaniPct: jobs > 0 ? omaniJobs / jobs * 100 : 0 };
  };

})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Financial model: annual cash-flow scheduling (compute) and break-even.
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { slRate, poolDep } = E._p; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  /* ---------------- main model ---------------- */
  /** adj: { price, volume, capex, opex, utilization } as fractions (0.1 = +10%); rate absolute (0.01 = +1pp). */
  E.compute = function (proj, adj = {}) {
    const p = E.normalize(proj);
    // material/energy: change in raw-material and energy unit costs; fx: move of a non-pegged currency against the rial (applied to the exposed shares);
    // infl: extra cost inflation in points a year; downtime: share of output lost; wc: change in working capital needed
    const A = Object.assign({ price: 0, volume: 0, capex: 0, opex: 0, utilization: 0, rate: 0, delay: 0, material: 0, energy: 0, fx: 0, infl: 0, downtime: 0, wc: 0 }, adj);
    const I = p.info, K = p.capex, R = p.revenue, O = p.opex, F = p.fin;
    const C0 = Math.max(1, Math.round(num(I.constructionYears, 1)));
    const D = clamp(Math.round(num(A.delay)), 0, 10);           // commissioning delay (years): plant idle, operations start later
    const C = C0 + D;
    const OY = clamp(Math.round(num(I.operatingYears, 1)), 1, 50);
    const N = C + OY;
    const opStart = C;
    const periods = Array.from({ length: N }, (_, t) => t);
    const isOp = periods.map(t => t >= opStart);
    const opYear = periods.map(t => t >= opStart ? t - opStart + 1 : 0);
    const deprMethod = F.deprMethod === 'DDB' ? 'DDB' : 'SL';
    const taxRate = pct(F.taxRate);
    const costEsc = pct(O.costEsc) + A.infl;
    const RK = p.risk || {}; const fxCapex = clamp(num(RK.fxCapex), 0, 100) / 100, fxOpex = clamp(num(RK.fxOpex), 0, 100) / 100;
    const priceEsc = pct(R.priceEsc);
    const cm = (1 + A.capex) * (1 + A.fx * fxCapex);

    /* ---- capital investment ---- */
    // non-recoverable VAT and customs duty are part of the cost of what is bought (land, licences/fees and pre-operating costs carry none)
    const IT = E.indirectTax(p);
    const land = num(K.land) * cm, building = num(K.building) * cm * IT.capF, equipment = num(K.equipment) * cm * IT.equipF,
      installation = num(K.installation) * cm * IT.capF, infrastructure = num(K.infrastructure) * cm * IT.capF, engineering = num(K.engineering) * cm * IT.capF,
      licenses = num(K.licenses) * cm, preOperating = num(K.preOperating) * cm;
    const capexBaseTaxable = (num(K.building) + num(K.installation) + num(K.infrastructure) + num(K.engineering)) * cm;
    const capexDutyTotal = num(K.equipment) * cm * IT.equipDuty;
    const capexVatTotal = (num(K.equipment) * cm * (1 + IT.equipDuty) + capexBaseTaxable) * IT.capVat;
    const contBase = building + equipment + installation + infrastructure + engineering;
    const contingency = contBase * pct(K.contingencyPct);
    const fixedInvestment = land + building + equipment + installation + infrastructure + engineering + licenses + preOperating + contingency;
    const hard = { building, infrastructure, equipment: equipment + installation };
    const hardSum = hard.building + hard.infrastructure + hard.equipment;
    const soft = engineering + contingency;
    const alloc = g => hardSum > 0 ? hard[g] + soft * hard[g] / hardSum : 0;
    const groups = {
      building: { cost: alloc('building'), life: num(K.buildingLife, 25) },
      infrastructure: { cost: alloc('infrastructure'), life: num(K.infraLife, 20) },
      equipment: { cost: alloc('equipment'), life: num(K.equipmentLife, 10) }
    };
    if (hardSum <= 0 && soft > 0) groups.equipment.cost = soft;
    const intangibles = licenses + preOperating;
    const depreciableCost = groups.building.cost + groups.infrastructure.cost + groups.equipment.cost;

    const capex = zeros(N), capexReplacement = zeros(N);
    const phRaw = Array.isArray(K.capexPhasing) && K.capexPhasing.length === C0 ? K.capexPhasing.map(x => Math.max(0, num(x))) : null;
    const phSum = phRaw ? sum(phRaw) : 0;
    const phase = Array.from({ length: C }, (_, t) => t < C0 ? (phRaw && phSum > 0 ? phRaw[t] / phSum : 1 / C0) : 0);
    for (let t = 0; t < C; t++) capex[t] += fixedInvestment * phase[t];
    const vintages = [];
    for (const g of Object.keys(groups)) if (groups[g].cost > 0) vintages.push({ group: g, cost: groups[g].cost, start: opStart, life: groups[g].life });
    if (K.replaceEquipment && groups.equipment.cost > 0) {
      const L = Math.max(1, Math.round(groups.equipment.life));
      for (let k = 1; opStart + k * L <= N - 1; k++) {
        const tSpend = opStart + k * L - 1;
        const cost = (equipment + installation) * Math.pow(1 + costEsc, k * L + D);
        capexReplacement[tSpend] += cost; capex[tSpend] += cost;
        vintages.push({ group: 'equipment', cost, start: tSpend + 1, life: L, replacement: true });
      }
    }
    const depByGroup = { building: zeros(N), infrastructure: zeros(N), equipment: zeros(N) };
    let bookEndDepr = 0;
    for (const v of vintages) {
      // a stated market value can be the depreciation's salvage (textbook straight line to S): only cost − S is written off
      const sal = K.deprToResidual && K.residualMode === 'amount' && v.group === 'equipment' && !v.replacement ? Math.min(v.cost, Math.max(0, num(K.residualAmount))) : 0;
      const r = E.depreciate(v.cost - sal, v.start, v.life, deprMethod, N);
      r.dep.forEach((d, t) => { depByGroup[v.group][t] += d; });
      bookEndDepr += r.bookEnd + sal;
    }
    const amortYears = Math.max(1, Math.round(num(K.amortYears, 5)));
    const amort = zeros(N);
    if (intangibles > 0) {
      for (let k = 0; k < amortYears; k++) { const t = opStart + k; if (t < N) amort[t] = intangibles / amortYears; }
      const done = sum(amort);
      if (intangibles - done > 1e-9) amort[N - 1] += intangibles - done;
    }
    const depreciation = periods.map(t => depByGroup.building[t] + depByGroup.infrastructure[t] + depByGroup.equipment[t]);
    const da = periods.map(t => depreciation[t] + amort[t]);

    /* ---- tax depreciation ---- */
    const taxMode = F.taxDeprMode === 'book' ? 'book' : 'oman';
    let taxDA = da.slice(), taxDepB = zeros(N), taxDepI = zeros(N), taxDepE = zeros(N), taxWdvEnd = bookEndDepr;
    if (taxMode === 'oman') {
      const rb = E.TAX_CLASSES.building[K.taxBuildingClass] || 0.04;
      const ri = K.taxInfraClass === 'building' ? rb : 0.10;
      const rp = E.TAX_CLASSES.pool[K.taxEquipPool] || 0.15;
      const b = slRate(groups.building.cost, rb, opStart, N), i2 = slRate(groups.infrastructure.cost, ri, opStart, N);
      const addns = zeros(N); periods.forEach(t => { addns[t] = capexReplacement[t]; });
      const e2 = poolDep(groups.equipment.cost, opStart, addns, rp, N);
      taxDepB = b.dep; taxDepI = i2.dep; taxDepE = e2.dep;
      taxDA = periods.map(t => b.dep[t] + i2.dep[t] + e2.dep[t] + amort[t]);
      taxWdvEnd = b.wdv + i2.wdv + e2.wdv;
    }

    /* ---- revenue (multiple products share one utilization profile) ---- */
    const baseUtil = clamp(num(R.utilization), 0, 100);
    const ramp = (R.ramp || []).map(x => num(x, NaN)).filter(x => Number.isFinite(x));
    const prods = (R.products || []).map(pr => ({ id: pr.id, name: pr.name || '', unit: pr.unit || 'units', capacity: Math.max(0, num(pr.capacity)), price0: num(pr.price),
      share: clamp(num(pr.salesShare) * (1 + Math.max(0, A.volume)), 0, 100) / 100, exportShare: clamp(num(pr.exportShare), 0, 100) / 100,
      util: pr.util === '' || pr.util == null ? null : clamp(num(pr.util), 0, 100), ramp: Array.isArray(pr.ramp) && pr.ramp.length ? pr.ramp.map(x => num(x, NaN)).filter(Number.isFinite) : null,
      esc: pr.priceEsc === '' || pr.priceEsc == null ? null : pct(pr.priceEsc),
      production: zeros(N), unitsSold: zeros(N), price: zeros(N), salesRevenue: zeros(N), exportRevenue: zeros(N) }));
    const utilization = zeros(N), production = zeros(N), unitsSold = zeros(N), unsold = zeros(N), price = zeros(N),
      salesRevenue = zeros(N), exportRevenue = zeros(N), domesticRevenue = zeros(N), otherRevenue = zeros(N), revenue = zeros(N);
    for (let t = opStart; t < N; t++) {
      const i = opYear[t];
      const u0 = i <= ramp.length ? ramp[i - 1] : baseUtil;
      // lower demand cuts production (and its variable cost) instead of leaving unsold output; higher demand first sells planned unsold units
      const u = clamp(u0 * (1 + A.utilization) * (1 + Math.min(0, A.volume)) * (1 - clamp(A.downtime, 0, 1)), 0, 100);
      utilization[t] = u;
      for (const q of prods) {
        // a product may override the plant utilization / ramp-up and price escalation
        let qu0 = u0;
        if (q.ramp && i <= q.ramp.length) qu0 = q.ramp[i - 1];
        else if (q.ramp) qu0 = q.util != null ? q.util : baseUtil;
        else if (q.util != null) qu0 = baseUtil > 0 ? u0 * q.util / baseUtil : q.util;
        const qu = q.util == null && !q.ramp ? u : clamp(qu0 * (1 + A.utilization) * (1 + Math.min(0, A.volume)) * (1 - clamp(A.downtime, 0, 1)), 0, 100);
        q.production[t] = q.capacity * qu / 100;
        q.unitsSold[t] = q.production[t] * q.share;
        q.price[t] = q.price0 * (1 + A.price) * Math.pow(1 + (q.esc != null ? q.esc : priceEsc), i - 1 + D);
        q.salesRevenue[t] = q.unitsSold[t] * q.price[t];
        q.exportRevenue[t] = q.salesRevenue[t] * q.exportShare;
        production[t] += q.production[t]; unitsSold[t] += q.unitsSold[t]; salesRevenue[t] += q.salesRevenue[t]; exportRevenue[t] += q.exportRevenue[t];
      }
      unsold[t] = production[t] - unitsSold[t];
      price[t] = unitsSold[t] > 0 ? salesRevenue[t] / unitsSold[t] : (prods[0] ? prods[0].price0 * (1 + A.price) * Math.pow(1 + priceEsc, i - 1 + D) : 0);
      domesticRevenue[t] = salesRevenue[t] - exportRevenue[t];
      otherRevenue[t] = num(R.otherRevenue) * Math.pow(1 + priceEsc, i - 1 + D);
      revenue[t] = salesRevenue[t] + otherRevenue[t];
    }

    /* ---- staffing → salaries ---- */
    const staff = E.staffSummary(p);
    let lineDefs = (O.lines || []).map(l => ({ ...l }));
    if (staff.enabled) {
      const sl = lineDefs.find(l => l.key === 'salaries');
      if (sl) Object.assign(sl, { type: 'fixed', basis: 'annual', amount: staff.total, derived: true });
      else lineDefs.push({ id: 'salaries', key: 'salaries', name: '', type: 'fixed', basis: 'annual', amount: staff.total, derived: true });
    }

    /* ---- operating costs ---- */
    const lines = lineDefs.map(l => ({ ...l, values: zeros(N) }));
    const fixedCost = zeros(N), variableCost = zeros(N), opexTotal = zeros(N), pctRevCost = zeros(N), salaryCost = zeros(N);
    const dutyOpex = zeros(N), vatOpex = zeros(N);   // customs duty and non-recoverable VAT inside operating costs
    const prodOf = (l, t) => { if (l.product && l.product !== 'all') { const q = prods.find(x => x.id === l.product); if (q) return q.production[t]; } return production[t]; };
    for (let t = opStart; t < N; t++) {
      const i = opYear[t];
      const esc = Math.pow(1 + costEsc, i - 1 + D) * (1 + A.opex);
      const scale = baseUtil > 0 ? utilization[t] / baseUtil : 0;
      for (const l of lines) {
        const a = num(l.amount);
        let v = 0;
        const energy = l.key === 'utilities' || (l.src && l.src.startsWith('tech:u'));
        const material = !energy && (l.key === 'raw' || (l.src && l.src.startsWith('tech:m')) || (l.type === 'variable' && l.basis === 'perUnit' && l.key !== 'transport'));
        const lf = (1 + (energy ? A.energy : 0) + (material ? A.material : 0)) * (l.type === 'variable' && l.key !== 'salaries' ? 1 + A.fx * fxOpex : 1);
        const tf = IT.lineF(l);
        if (l.basis === 'pctRevenue') { v = a / 100 * revenue[t] * (1 + A.opex) * tf; pctRevCost[t] += v; }
        else if (l.basis === 'perUnit') v = a * prodOf(l, t) * esc * lf * tf;
        else v = l.type === 'variable' ? a * scale * esc * lf * tf : a * esc * lf * tf;
        if (tf !== 1 && v) { const base = v / tf, du = IT.lineDuty(l); dutyOpex[t] += base * du; vatOpex[t] += base * (1 + du) * IT.opVat; }
        l.values[t] = v;
        if (l.key === 'salaries') salaryCost[t] += v;
        if (l.type === 'fixed' && l.basis !== 'pctRevenue') fixedCost[t] += v; else variableCost[t] += v;
        opexTotal[t] += v;
      }
    }
    const ebitda = periods.map(t => revenue[t] - opexTotal[t]);
    const ebit = periods.map(t => ebitda[t] - da[t]);

    /* ---- working capital ---- */
    const wcLevel = zeros(N), dWC = zeros(N);
    let initialWC = 0;
    if (K.wcMode === 'amount') {
      initialWC = num(K.wcAmount) * (1 + A.wc);
      for (let t = C - 1; t < N; t++) wcLevel[t] = initialWC;
    } else if (K.wcMode === 'days') {
      for (let t = opStart; t < N; t++) wcLevel[t] = (revenue[t] * num(K.recvDays) / 365 + variableCost[t] * num(K.invDays) / 365 - (opexTotal[t] - salaryCost[t]) * num(K.payDays) / 365) * (1 + A.wc);
      initialWC = wcLevel[opStart] || 0;
    } else {
      for (let t = opStart; t < N; t++) wcLevel[t] = pct(K.wcPct) * revenue[t] * (1 + A.wc);
      initialWC = wcLevel[opStart] || 0;
    }
    for (let t = 0; t < N; t++) dWC[t] = wcLevel[t] - (t > 0 ? wcLevel[t - 1] : 0);
    const wcRecovery = zeros(N); wcRecovery[N - 1] = wcLevel[N - 1];

    /* ---- residual value & gains ---- */
    const landResidual = land * pct(K.landResidualPct);
    // market (salvage) value of the plant at the end: % of cost, a stated amount, or its book value
    const deprResidual = K.residualMode === 'pct' ? depreciableCost * pct(K.residualPct) : K.residualMode === 'amount' ? Math.max(0, num(K.residualAmount)) : bookEndDepr;
    const residual = zeros(N); residual[N - 1] = landResidual + deprResidual;
    const gain = zeros(N); gain[N - 1] = (deprResidual - bookEndDepr) + (landResidual - land);
    const taxGain = zeros(N); taxGain[N - 1] = (deprResidual - taxWdvEnd) + (landResidual - land);
    // decommissioning / site restoration: paid in the final year, expensed and tax-deductible there (amount as expected at that time)
    const decommission = zeros(N); decommission[N - 1] = Math.max(0, num(K.decommission));

    const initialInvestment = fixedInvestment + Math.max(0, initialWC);
    const grant = Math.max(0, num(F.grant));
    const grantFlow = zeros(N); grantFlow[0] = grant;

    /* ---- financing: one or more facilities ---- */
    const fundable = Math.max(0, initialInvestment - grant);
    const facs = (F.facilities || []).filter(f => f);
    let totalDebt;
    if (F.loanMode === 'amount') totalDebt = sum(facs.map(f => Math.max(0, num(f.amount))));
    else totalDebt = Math.max(0, (1 - clamp(num(F.equityPct, 100), 0, 100) / 100) * fundable);
    const loanCapped = totalDebt > fundable + 1e-6;
    if (loanCapped) totalDebt = fundable;
    const shareSum = sum(facs.map(f => Math.max(0, num(F.loanMode === 'amount' ? f.amount : f.share))));
    const facResults = facs.map(f => {
      const w = shareSum > 0 ? Math.max(0, num(F.loanMode === 'amount' ? f.amount : f.share)) / shareSum : (facs.length ? 1 / facs.length : 0);
      const amt = totalDebt * w;
      const rate = Math.max(0, pct(f.rate) + A.rate);
      const draws = zeros(N); for (let t = 0; t < C; t++) draws[t] = amt * phase[t];
      const g = Math.max(0, Math.round(num(f.graceYears)));
      const sch = E.loanSchedule({ amount: amt, rate, draws, repayStart: opStart + g, repayYears: f.repaymentYears, type: f.repaymentType, n: N, capitalizeUntil: f.capitalizeIDC ? opStart : 0 });
      return { id: f.id, name: f.name, type: f.type || 'conventional', amount: amt, rate, ...sch };
    });
    const agg = k => periods.map(t => sum(facResults.map(f => f[k][t])));
    const loan = { interest: agg('interest'), interestPaid: agg('interestPaid'), capitalized: agg('capitalized'), principal: agg('principal'), balance: agg('balance'), drawdown: agg('drawdown'), balloon: facResults.some(f => f.balloon) };
    const loanAmount = totalDebt;
    const debtService = periods.map(t => loan.interestPaid[t] + loan.principal[t]);
    const equityInvested = initialInvestment - grant - loanAmount;

    /* ---- taxes ---- */
    const hol = Math.max(0, Math.round(num(F.taxHolidayYears)));
    const holidayMask = periods.map(t => t >= opStart && t < opStart + hol);
    const taxableUnlev = periods.map(t => ebitda[t] - taxDA[t] + taxGain[t] - decommission[t]);
    const taxableLev = periods.map(t => taxableUnlev[t] - loan.interest[t]);
    const taxU = E.taxSeries(taxableUnlev, taxRate, F.lossCarryYears, holidayMask);
    const taxL = E.taxSeries(taxableLev, taxRate, F.lossCarryYears, holidayMask);
    const netProfit = periods.map(t => ebit[t] + gain[t] - decommission[t] - loan.interest[t] - taxL.tax[t]);

    /* ---- cash flows ---- */
    const projectCF = periods.map(t => ebitda[t] - taxU.tax[t] - capex[t] - dWC[t] + wcRecovery[t] + residual[t] - decommission[t] + grantFlow[t]);
    const equityCF = periods.map(t => ebitda[t] - taxL.tax[t] - capex[t] - dWC[t] + wcRecovery[t] + residual[t] - decommission[t] + grantFlow[t]
      + loan.drawdown[t] - loan.interestPaid[t] - loan.principal[t]);
    const cfads = periods.map(t => isOp[t] ? ebitda[t] - taxL.tax[t] - dWC[t] - capexReplacement[t] : 0);
    const dscr = periods.map(t => (isOp[t] && debtService[t] > 0.5) ? cfads[t] / debtService[t] : null);

    /* ---- metrics ---- */
    const r = pct(F.discountRate);
    const re = pct(F.equityReturn != null && F.equityReturn !== '' ? F.equityReturn : F.discountRate);
    const npv = E.npv(r, projectCF);
    const irr = E.irr(projectCF, r);
    const hasLoan = loanAmount > 1e-6;
    const equityNpv = E.npv(re, equityCF);
    const equityIrr = hasLoan ? E.irr(equityCF, re) : irr;
    const mirr = E.mirr(projectCF, r, r), equityMirr = hasLoan ? E.mirr(equityCF, re, re) : mirr;
    const opIdx = periods.filter(t => isOp[t]);
    const avg = arr => opIdx.length ? sum(opIdx.map(t => arr[t])) / opIdx.length : 0;
    const steadyT = Math.min(N - 1, opStart + Math.min(ramp.length, OY - 1));
    const s = steadyT;
    const dscrVals = dscr.filter(v => v != null);
    const minDSCR = dscrVals.length ? Math.min(...dscrVals) : null;
    const avgDSCR = dscrVals.length ? sum(dscrVals) / dscrVals.length : null;
    const pctRate = sum(lines.filter(l => l.basis === 'pctRevenue').map(l => num(l.amount) / 100)) * (1 + A.opex);
    const be = E.breakEven({ salesRevenue: salesRevenue[s], variableCost: variableCost[s], pctRevenueCost: pctRevCost[s], pctRevenueRate: pctRate,
      fixedCost: fixedCost[s], da: da[s], otherRevenue: otherRevenue[s], util: utilization[s], ds: debtService[s], products: prods.map(q => ({ id: q.id, unit: q.unit, unitsSold: q.unitsSold[s], capacity: q.capacity, share: q.share })) });

    // unit production cost (steady year): only when every product uses the same unit, otherwise a per-unit figure would add kg to litres
    const sameUnitAll = new Set(prods.map(q => q.unit)).size <= 1;
    const prodS = sameUnitAll ? sum(prods.map(q => q.production[s])) : 0;
    const perProdCost = prods.map(q => ({ id: q.id, unit: q.unit, production: q.production[s] }));
    const indirect = { active: IT.active, vatRate: IT.vatRate, vatNR: IT.vatNR, duty: IT.duty, capexDuty: capexDutyTotal, capexVat: capexVatTotal,
      opexDuty: dutyOpex[s], opexVat: vatOpex[s], lifeOpexDuty: sum(dutyOpex), lifeOpexVat: sum(vatOpex) };
    const metrics = {
      unitCost: prodS > 0 ? { unit: prods[0].unit, production: prodS, cash: opexTotal[s] / prodS, full: (opexTotal[s] + da[s]) / prodS, fixed: fixedCost[s] / prodS, variable: variableCost[s] / prodS } : null,
      fixedCost: fixedCost[s], variableCost: variableCost[s],
      productsSteady: perProdCost, indirect,
      fixedInvestment, initialWC, initialInvestment, grant, loanAmount, equityInvested, loanCapped,
      steadyYear: opYear[s], steadyPeriod: s,
      revenue: revenue[s], opex: opexTotal[s], ebitda: ebitda[s], ebit: ebit[s], netProfit: netProfit[s], fcf: projectCF[s],
      avgRevenue: avg(revenue), avgOpex: avg(opexTotal), avgEbitda: avg(ebitda), avgEbit: avg(ebit), avgNetProfit: avg(netProfit), avgFcf: avg(projectCF),
      npv, irr, equityNpv, equityIrr, hasLoan, discountRate: r, equityReturn: re,
      paybackSimple: E.payback(projectCF, null), paybackDiscounted: E.payback(projectCF, r),
      // the textbook payback θ / θ′: counted from when the investment is in place (the end of construction), not from the first construction year
      paybackOp: (v => v == null ? null : Math.max(0, v - Math.max(0, C - 1)))(E.payback(projectCF, null)), paybackDiscOp: (v => v == null ? null : Math.max(0, v - Math.max(0, C - 1)))(E.payback(projectCF, r)), paybackFrom: Math.max(0, C - 1),
      roi: initialInvestment > 0 ? avg(netProfit) / initialInvestment : null,
      totalNetProfit: sum(opIdx.map(t => netProfit[t])),
      profitMargin: revenue[s] > 0 ? netProfit[s] / revenue[s] : null,
      ebitdaMargin: revenue[s] > 0 ? ebitda[s] / revenue[s] : null,
      mirr, equityMirr, minDSCR, avgDSCR, dscrTarget: num(F.minDSCR, 1.25), balloon: loan.balloon,
      breakEven: be, multiProduct: prods.length > 1,
      totalCapexIncludingReplacements: sum(capex), residualValue: residual[N - 1], taxMode, staff
    };

    const out = {
      project: p, N, C, OY, opStart, periods, isOp, opYear, delay: D, phase,
      capexDetail: { land, building, equipment, installation, infrastructure, engineering, licenses, preOperating, contingency, fixedInvestment,
        depreciable: depreciableCost, nonDepreciable: land, intangibles, groups },
      products: prods,
      facilities: facResults,
      rows: { utilization, production, unitsSold, unsold, price, salesRevenue, exportRevenue, domesticRevenue, otherRevenue, revenue,
        fixedCost, variableCost, pctRevCost, salaryCost, opexTotal, ebitda, depreciation, amort, da, ebit, gain, taxGain, interest: loan.interest, interestPaid: loan.interestPaid,
        capitalizedInterest: loan.capitalized, taxDA, taxDepB, taxDepI, taxDepE, taxableLev, taxableUnlev, tax: taxL.tax,
        dutyOpex, vatOpex, taxUnlev: taxU.tax, netProfit, capex, capexReplacement, wcLevel, dWC, wcRecovery, residual, decommission, grant: grantFlow,
        projectCF, equityCF, drawdown: loan.drawdown, principal: loan.principal, loanBalance: loan.balance, debtService, cfads, dscr,
        depBuilding: depByGroup.building, depInfra: depByGroup.infrastructure, depEquipment: depByGroup.equipment, lossBal: taxL.lossBal },
      opexLines: lines,
      metrics
    };
    E.addRatios(out);
    return out;
  };

  /** Break-even for the steady year, by scaling volume (utilization) with the product mix held constant. */
  E.breakEven = function ({ salesRevenue, variableCost, pctRevenueCost, pctRevenueRate, fixedCost, da, otherRevenue, util, products, ds }) {
    const vcExPct = variableCost - (pctRevenueCost || 0);
    const contribution = salesRevenue * (1 - pctRevenueRate) - vcExPct;
    const otherContribution = otherRevenue * (1 - pctRevenueRate);
    // quantities of different units are never added together: totals exist only when every product uses the same unit
    const sameUnit = new Set((products || []).map(q => q.unit || 'units')).size <= 1;
    const totalSold = sameUnit ? sum((products || []).map(q => q.unitsSold)) : null;
    const res = { contribution, sameUnit, unitMargin: totalSold > 0 ? contribution / totalSold : null, cash: null, accounting: null, financial: null };
    for (const [k, fixed] of [['cash', fixedCost], ['accounting', fixedCost + da], ['financial', fixedCost + (ds || 0)]]) {
      const need = fixed - otherContribution;
      if (contribution <= 0) { res[k] = need <= 0 ? { ratio: 0, units: sameUnit ? 0 : null, utilization: 0, revenue: otherRevenue, byProduct: (products || []).map(q => ({ id: q.id, units: 0 })) } : null; continue; }
      const ratio = Math.max(0, need / contribution);
      res[k] = { ratio, units: sameUnit ? totalSold * ratio : null, utilization: util * ratio, revenue: salesRevenue * ratio + otherRevenue, byProduct: (products || []).map(q => ({ id: q.id, units: q.unitsSold * ratio })) };
    }
    return res;
  };



})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Market analysis: market inputs and the sales-vs-market check.
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  /* ---------------- market feasibility ---------------- */
  E.defaultMarket = () => ({ target: '', segments: [], channels: {}, barriers: {}, barrierNotes: '', competitors: [], offtakes: [], topCustomerPct: '', products: {} });
  E.MK_CHANNELS = ['direct', 'distributors', 'retail', 'online', 'exportAgents', 'tenders'];
  E.MK_BARRIERS = ['capital', 'licences', 'brands', 'contracts', 'technology', 'scale', 'access'];
  /**
   * Tests the Revenue-step sales against the market inputs. Uses steady-year volumes in each product's own unit;
   * across products it only combines revenue-weighted shares, never quantities.
   * Offtake status: signed = confirmed demand, letter of intent = estimated, discussion or nothing = speculative.
   */
  E.marketCheck = function (res) {
    const p = res.project, M = Object.assign(E.defaultMarket(), p.market || {}), s = res.metrics.steadyPeriod;
    const prods = res.products.map(q => {
      const mk = (M.products || {})[q.id] || {};
      const sold = q.unitsSold[s] || 0, exp = sold * q.exportShare, dom = sold - exp, rev = q.salesRevenue[s] || 0;
      const domestic = hasV(mk.domestic) ? num(mk.domestic) : null, exportD = hasV(mk.export) ? num(mk.export) : null;
      const total = domestic == null && exportD == null ? null : (domestic || 0) + (exportD || 0);
      const supply = hasV(mk.supply) ? num(mk.supply) : null, imports = hasV(mk.imports) ? num(mk.imports) : null;
      const lo = hasV(mk.priceLow) ? num(mk.priceLow) : null, hi = hasV(mk.priceHigh) ? num(mk.priceHigh) : null;
      const off = (M.offtakes || []).filter(o => o.product === q.id);
      const vol = st => sum(off.filter(o => o.status === st).map(o => Math.max(0, num(o.volume))));
      const confirmed = Math.min(sold, vol('signed')), estimated = Math.min(sold - confirmed, vol('loi'));
      return { id: q.id, name: q.name, unit: q.unit, sold, dom, exp, rev, domestic, exportD, total,
        share: total > 0 ? sold / total : null, domShare: domestic > 0 ? dom / domestic : null, expShare: exportD > 0 ? exp / exportD : null,
        supply, gap: domestic != null && supply != null ? domestic - supply : null, imports, importSub: imports != null ? Math.min(imports, dom) : null,
        growth: hasV(mk.growth) ? num(mk.growth) : null, priceLow: lo, priceHigh: hi, price: q.price0,
        priceFlag: lo != null && q.price0 < lo ? 'below' : hi != null && q.price0 > hi ? 'above' : lo != null || hi != null ? 'within' : null,
        sizeEvidence: mk.sizeEvidence || 'estimated', source: mk.source || '', confirmed, estimated, speculative: Math.max(0, sold - confirmed - estimated), filled: total != null };
    });
    const W = sum(prods.map(x => x.rev));
    const wsum = f => W > 0 ? sum(prods.map(x => x.sold > 0 ? x.rev * f(x) / x.sold : 0)) / W : 0;
    const evidence = { confirmed: wsum(x => x.confirmed), estimated: wsum(x => x.estimated), speculative: W > 0 ? 1 - wsum(x => x.confirmed) - wsum(x => x.estimated) : 1 };
    const top = hasV(M.topCustomerPct) ? num(M.topCustomerPct) : null;
    const filled = prods.some(x => x.filled) || (M.offtakes || []).length > 0;
    const reasons = [];
    if (!filled && !p.simple && (p.reliability || {}).revenue !== 'verified') reasons.push({ k: 'r_mkNone' }); // the one-page form has no market inputs to ask for
    for (const x of prods) {
      if (x.share != null && x.share > 1) reasons.push({ k: 'r_mkExceeds', x: { name: x.name || x.id } });
      else if (x.share != null && x.share > 0.5) reasons.push({ k: 'r_mkShareHigh', x: { name: x.name || x.id, pct: x.share } });
      if (x.priceFlag === 'above') reasons.push({ k: 'r_mkPriceAbove', x: { name: x.name || x.id } });
    }
    if (filled && evidence.speculative > 0.5) reasons.push({ k: 'r_mkSpec', x: { pct: evidence.speculative } });
    if (top != null && top > 50) reasons.push({ k: 'r_mkConc', x: { pct: top / 100 } });
    return { prods, filled, evidence, top, reasons };
  };

})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Technical analysis: technology inputs to cost lines, templates, preliminary capital cost estimation.
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  /* ---------------- technical feasibility ---------------- */
  E.defaultTech = () => ({ technology: '', maturity: '', yieldPct: '', infra: {}, workforce: '', complexity: '', materials: [], utilities: [], risks: [], notes: '' });
  E.TECH_MATURITY = ['commercial', 'commercialAbroad', 'demo', 'pilot', 'lab'];
  E.TECH_INFRA = ['power', 'water', 'gas', 'road', 'port', 'telecom'];
  E.UTIL_KINDS = { electricity: 'kWh', water: 'm³', gas: 'Sm³', steam: 't', diesel: 'L', other: '' };
  /**
   * Turns the technical inputs into operating-cost lines. Material use is entered per unit of product at 100% yield and
   * divided by the yield; utilities are entered per unit of product as measured. Amounts are OMR per unit of the chosen product.
   */
  E.techLinks = function (proj) {
    const p = E.normalize(proj), T = Object.assign(E.defaultTech(), p.tech || {});
    const y = hasV(T.yieldPct) && num(T.yieldPct) > 0 ? clamp(num(T.yieldPct), 1, 100) / 100 : 1;
    const pid = r => r.product && p.revenue.products.some(q => q.id === r.product) ? r.product : (p.revenue.products[0] || {}).id;
    const perUnit = [];
    for (const m of T.materials || []) { if (!(num(m.qty) > 0) || !(num(m.price) > 0)) continue; perUnit.push({ src: 'tech:' + m.id, name: m.name || 'Material', product: pid(m), amount: num(m.qty) / y * num(m.price), qty: num(m.qty) / y, kind: 'material' }); }
    for (const u of T.utilities || []) { if (!(num(u.qty) > 0) || !(num(u.tariff) > 0)) continue; perUnit.push({ src: 'tech:' + u.id, name: u.name || u.kind, product: pid(u), amount: num(u.qty) * num(u.tariff), qty: num(u.qty), kind: 'utility' }); }
    // maintenance is entered once, in Operating costs; operating days once, in the project step
    return { yield: y, perUnit, maint: null, maxUtil: null, utilOver: false };
  };
  /** Writes the technical cost lines into Operating costs (updates lines it created before, removes ones no longer present). */
  E.applyTech = function (proj) {
    const p = proj, L = E.techLinks(p); const lines = p.opex.lines.filter(l => !(l.src && l.src.startsWith('tech:')) || L.perUnit.some(x => x.src === l.src) || l.src === 'tech:maint');
    for (const x of L.perUnit) {
      const l = lines.find(z => z.src === x.src);
      if (l) Object.assign(l, { name: x.name, product: x.product, amount: Math.round(x.amount * 1e6) / 1e6, basis: 'perUnit', type: 'variable' });
      else lines.push({ id: 'l' + Math.random().toString(36).slice(2, 8), src: x.src, name: x.name, type: 'variable', basis: 'perUnit', amount: Math.round(x.amount * 1e6) / 1e6, product: x.product });
    }
    if (L.maint) { const l = lines.find(z => z.src === 'tech:maint'); const amt = Math.round(L.maint.amount); // never set any more (kept for old callers)
      if (l) l.amount = amt; else lines.push({ id: 'l' + Math.random().toString(36).slice(2, 8), src: 'tech:maint', name: 'Maintenance (technical estimate)', type: 'fixed', basis: 'annual', amount: amt }); }
    p.opex.lines = lines; return p;
  };

  // sector checklists: names of the usual material and utility lines only; quantities and prices are always the user's
  E.TECH_TEMPLATES = {
    food: { materials: ['agriInput', 'packaging'], utilities: ['electricity', 'water', 'steam'] },
    manufacturing: { materials: ['mainRaw', 'consumables', 'packaging'], utilities: ['electricity', 'water'] },
    fisheries: { materials: ['rawFish', 'ice', 'packaging'], utilities: ['electricity', 'water', 'diesel'] },
    agriculture: { materials: ['seedFeed', 'fertiliser', 'packaging'], utilities: ['electricity', 'water', 'diesel'] },
    mining: { materials: ['reagents', 'explosives', 'grindingMedia'], utilities: ['electricity', 'water', 'diesel'] },
    energy: { materials: ['fuelFeed'], utilities: ['water', 'electricity'] },
    other: { materials: ['mainRaw', 'packaging'], utilities: ['electricity', 'water'] }
  };

  /* ---------------- preliminary capital cost estimation ---------------- */
  // AACE International Recommended Practice 18R-97: expected accuracy ranges by estimate class, [low best, low worst, high best, high worst] in %.
  E.AACE = { 5: [-20, -50, 30, 100], 4: [-15, -30, 20, 50], 3: [-10, -20, 10, 30], 2: [-5, -15, 5, 20], 1: [-3, -10, 3, 15] };
  E.USD_OMR = 0.3845; // Central Bank of Oman fixed peg: USD 1 = OMR 0.3845
  E.LANG = { solids: 3.10, mixed: 3.63, fluids: 4.74 }; // Lang (1948): fixed capital ÷ delivered equipment cost
  E.defaultCostEst = () => ({ method: 'factors', lang: '', items: [], locFactor: '', factors: {}, contingency: '', estClass: '5' });
  E.newCostItem = (o = {}) => Object.assign({ id: 'ce' + Math.random().toString(36).slice(2, 8), name: '', refCost: '', currency: 'OMR', fx: '', refCap: '', cap: '', capUnit: '', n: 0.6, minCap: '', maxCap: '', refIndex: '', curIndex: '', refYear: '' }, o);
  E.CE_DIRECT = ['install', 'piping', 'elec', 'instr', 'buildings', 'site'];
  E.CE_INDIRECT = ['eng', 'constr', 'fee'];
  /** Capacity scaling C2 = C1 × (Q2/Q1)^n, index escalation, currency and location adjustment, then factored plant cost. Values in OMR. */
  E.costEstimate = function (ceIn) {
    const ce = Object.assign(E.defaultCostEst(), ceIn || {}); const F = ce.factors || {};
    const items = (ce.items || []).map(it => {
      const C1 = num(it.refCost), Q1 = num(it.refCap), Q2 = num(it.cap), n = hasV(it.n) ? num(it.n) : 0.6;
      const fx = it.currency === 'OMR' || !it.currency ? 1 : hasV(it.fx) && num(it.fx) > 0 ? num(it.fx) : it.currency === 'USD' ? E.USD_OMR : null;
      const idxOk = hasV(it.refIndex) && hasV(it.curIndex) && num(it.refIndex) > 0 && num(it.curIndex) > 0;
      const ok = C1 > 0 && Q1 > 0 && Q2 > 0 && fx != null;
      const ratio = Q1 > 0 ? Q2 / Q1 : null;
      const scaled = ok ? C1 * Math.pow(ratio, n) : null;
      const cost = ok ? scaled * (idxOk ? num(it.curIndex) / num(it.refIndex) : 1) * fx : null;
      const flags = [];
      if (ok && ((hasV(it.minCap) && Q2 < num(it.minCap)) || (hasV(it.maxCap) && Q2 > num(it.maxCap)))) flags.push('outside');
      else if (ok && (ratio > 10 || ratio < 0.1)) flags.push('extreme');
      else if (ok && (ratio > 2 || ratio < 0.5)) flags.push('far');
      if (n < 0.3 || n > 1) flags.push('nOdd');
      if (ok && !idxOk) flags.push('noIndex');
      if (it.currency && it.currency !== 'OMR' && fx == null) flags.push('noFx');
      return { id: it.id, name: it.name, ok, ratio, n, fx, scaled, cost, idxOk, flags };
    });
    const loc = hasV(ce.locFactor) && num(ce.locFactor) > 0 ? num(ce.locFactor) : 1;
    const pec = sum(items.filter(x => x.ok).map(x => x.cost)) * loc;
    const pctOf = k => hasV(F[k]) ? num(F[k]) / 100 : 0;
    let direct = {}, indirect = 0, fixed;
    if (ce.method === 'lang') { const Lf = hasV(ce.lang) ? num(ce.lang) : 0; fixed = Lf > 0 ? pec * Lf : pec; direct = { lang: Math.max(0, fixed - pec) }; }
    else { E.CE_DIRECT.forEach(k => { direct[k] = pec * pctOf(k); }); const d = sum(Object.values(direct)); indirect = (pec + d) * sum(E.CE_INDIRECT.map(pctOf)); fixed = pec + d + indirect; }
    const contPct = hasV(ce.contingency) ? num(ce.contingency) : 0; const cont = fixed * contPct / 100, total = fixed + cont;
    const cls = E.AACE[ce.estClass] || E.AACE[5];
    return { items, loc, pec, direct, indirect, fixed, contPct, cont, total, estClass: String(ce.estClass || 5),
      range: { low: [total * (1 + cls[0] / 100), total * (1 + cls[1] / 100)], high: [total * (1 + cls[2] / 100), total * (1 + cls[3] / 100)], pct: cls },
      toCapex: ce.method === 'lang' ? { equipment: pec, installation: direct.lang || 0, engineering: 0, building: 0, infrastructure: 0, contingencyPct: contPct }
        : { equipment: pec, installation: (direct.install || 0) + (direct.piping || 0) + (direct.elec || 0) + (direct.instr || 0), building: direct.buildings || 0, infrastructure: direct.site || 0, engineering: indirect, contingencyPct: contPct } };
  };

})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Oman economic database: sourced reference values with status, effective date and URL.
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  /* ---------------- Oman data library ----------------
   * Every entry: value or range, unit, industry, location, effective date, source organisation, link, status and conditions.
   * status: 'official' = published by the responsible Omani body; 'secondary' = reported by a professional firm or the press
   * from an official decision; 'unavailable' = no reliable published figure, the user must enter an estimate.
   * Nothing here is applied to a project automatically. */
  const D = (o) => Object.assign({ industry: ['All industries', 'جميع الصناعات'], location: ['All Oman', 'كل عُمان'] }, o);
  E.OMAN_DATA = [
    D({ id: 'cit', topic: 'tax', label: ['Corporate income tax', 'ضريبة دخل الشركات'], value: 15, text: ['15% standard; 3% for small enterprises that meet all conditions', '15% عام؛ 3% للمنشآت الصغيرة المستوفية لجميع الشروط'], unit: ['% of taxable profit', '% من الربح الخاضع للضريبة'],
      effective: '2017-01-01', org: ['PwC Worldwide Tax Summaries (last reviewed 28 Dec 2025)', 'ملخصات PwC الضريبية العالمية (آخر مراجعة 28 ديسمبر 2025)'], url: 'https://taxsummaries.pwc.com/oman/corporate/taxes-on-corporate-income', status: 'secondary',
      cond: ['The 3% rate applies only to Omani proprietorships and LLCs meeting the SME conditions in the Income Tax Law.', 'تنطبق نسبة 3% فقط على المؤسسات الفردية العُمانية والشركات محدودة المسؤولية المستوفية لشروط المنشآت الصغيرة والمتوسطة في قانون ضريبة الدخل.'] }),
    D({ id: 'wht', topic: 'tax', label: ['Withholding tax on payments to non-residents', 'ضريبة الاستقطاع على المدفوعات لغير المقيمين'], value: 10, text: ['10% on royalties, technical services and certain other payments; dividends and interest suspended', '10% على الإتاوات والخدمات الفنية وبعض المدفوعات الأخرى؛ الأرباح والفوائد معلّقة'], unit: ['% of gross payment', '% من إجمالي المبلغ'],
      effective: '2017-02-27', org: ['PwC Worldwide Tax Summaries — Oman', 'ملخصات PwC الضريبية العالمية — عُمان'], url: 'https://taxsummaries.pwc.com/oman', status: 'secondary', cond: ['Applies to non-residents without a permanent establishment in Oman; treaties may reduce the rate.', 'تنطبق على غير المقيمين بلا منشأة دائمة في عُمان؛ قد تخفض الاتفاقيات النسبة.'] }),
    D({ id: 'vat', topic: 'tax', label: ['Value added tax (VAT)', 'ضريبة القيمة المضافة'], value: 5, text: ['5% standard rate; registration mandatory above OMR 38,500 annual supplies, voluntary above OMR 19,250', 'نسبة 5%؛ التسجيل إلزامي فوق 38,500 ر.ع. توريدات سنوية، واختياري فوق 19,250 ر.ع.'], unit: ['%', '%'],
      effective: '2021-04-16', org: ['PwC Worldwide Tax Summaries — Oman, Other taxes', 'ملخصات PwC الضريبية العالمية — عُمان، ضرائب أخرى'], url: 'https://taxsummaries.pwc.com/oman/corporate/other-taxes', status: 'secondary', cond: ['Zero-rating and exemptions apply to some supplies under the VAT Law.', 'تنطبق نسبة الصفر والإعفاءات على بعض التوريدات وفق قانون ضريبة القيمة المضافة.'] }),
    D({ id: 'customs', topic: 'trade', label: ['Customs duty on imports', 'الرسوم الجمركية على الواردات'], value: 5, text: ['5% of CIF value on most non-GCC imports (GCC common tariff); licensed industries can apply for exemption on machinery, equipment, spare parts, raw materials and packaging', '5% من القيمة شاملة التأمين والشحن على معظم الواردات من خارج الخليج؛ يمكن للصناعات المرخصة طلب إعفاء للآلات والمعدات وقطع الغيار والمواد الخام والتغليف'], unit: ['% of CIF', '% من القيمة شاملة التأمين والشحن'],
      effective: '2003-01-01', org: ['Directorate General of Customs, Royal Oman Police — Customs exemptions', 'المديرية العامة للجمارك، شرطة عُمان السلطانية — الإعفاءات الجمركية'], url: 'https://www.customs.gov.om/en/business-services/procedural_services/customs-exemptions/', status: 'official', cond: ['The industrial exemption requires an industrial licence and an application before importing (Bayan system).', 'يتطلب الإعفاء الصناعي ترخيصًا صناعيًا وطلبًا قبل الاستيراد (نظام بيان).'] }),
    D({ id: 'elecNonRes', topic: 'utilities', label: ['Electricity — non-residential tariff', 'الكهرباء — تعرفة غير السكني'], value: 0.025, text: ['25 baisa per kWh, flat across consumption levels', '25 بيسة لكل كيلوواط ساعة، ثابتة لجميع مستويات الاستهلاك'], unit: ['OMR / kWh', 'ر.ع. / كيلوواط ساعة'],
      industry: ['Government, commercial, industrial and tourism accounts', 'الحسابات الحكومية والتجارية والصناعية والسياحية'], effective: '2025-01-01', org: ['Authority for Public Services Regulation (as reported by Oman Observer, 29 Dec 2024)', 'هيئة تنظيم الخدمات العامة (كما نقلت صحيفة عُمان أوبزرفر، 29 ديسمبر 2024)'], url: 'https://www.omanobserver.om/article/1164130/oman/community/new-electricity-tariffs-come-into-effect-on-wednesday', status: 'secondary',
      cond: ['Accounts using more than 100 MWh a year are on the cost-reflective tariff instead (next entry).', 'الحسابات التي تستهلك أكثر من 100 ميغاواط ساعة سنويًا تخضع للتعرفة العاكسة للتكلفة بدلًا من ذلك.'] }),
    D({ id: 'elecCrt', topic: 'utilities', label: ['Electricity — cost-reflective tariff (large users)', 'الكهرباء — التعرفة العاكسة للتكلفة (المستهلكون الكبار)'], value: null, text: ['Set each year by the regulator: wholesale + transmission + distribution + supply cost', 'تحددها الجهة التنظيمية سنويًا: تكلفة الجملة + النقل + التوزيع + التوريد'], unit: ['OMR / kWh', 'ر.ع. / كيلوواط ساعة'],
      industry: ['Non-residential accounts above 100 MWh / year', 'الحسابات غير السكنية فوق 100 ميغاواط ساعة سنويًا'], effective: '2025-01-01', org: ['Authority for Public Services Regulation (as reported by Oman Observer)', 'هيئة تنظيم الخدمات العامة (كما نقلت صحيفة عُمان أوبزرفر)'], url: 'https://www.omanobserver.om/article/1164130/oman/community/new-electricity-tariffs-come-into-effect-on-wednesday', status: 'unavailable',
      cond: ['No single published rate: ask your supplier for the current year’s cost-reflective rates and enter them as your estimate.', 'لا توجد نسبة منشورة واحدة: اطلب من مورّدك أسعار السنة الحالية وأدخلها كتقدير خاص بك.'] }),
    D({ id: 'elecAgri', topic: 'utilities', label: ['Electricity — agriculture and fisheries', 'الكهرباء — الزراعة والثروة السمكية'], value: 0.012, text: ['12 baisa per kWh up to 3,000 kWh; 16 baisa 3,001–6,000 kWh; 24 baisa above 6,000 kWh', '12 بيسة حتى 3,000 كيلوواط ساعة؛ 16 بيسة من 3,001 إلى 6,000؛ 24 بيسة فوق 6,000'], unit: ['OMR / kWh', 'ر.ع. / كيلوواط ساعة'],
      industry: ['Agricultural and fisheries accounts', 'حسابات الزراعة والثروة السمكية'], effective: '2025-01-01', org: ['Authority for Public Services Regulation (as reported by Oman Observer)', 'هيئة تنظيم الخدمات العامة (كما نقلت صحيفة عُمان أوبزرفر)'], url: 'https://www.omanobserver.om/article/1164130/oman/community/new-electricity-tariffs-come-into-effect-on-wednesday', status: 'secondary', cond: ['Banded by consumption; the value shown is the first band.', 'متدرجة حسب الاستهلاك؛ القيمة المعروضة هي الشريحة الأولى.'] }),
    D({ id: 'waterNonRes', topic: 'utilities', label: ['Potable water — non-residential tariff', 'المياه الصالحة للشرب — تعرفة غير السكني'], value: 1.32, text: ['OMR 1.320 per m³ from 2024 under the step-up schedule set in December 2020', '1.320 ر.ع. لكل متر مكعب منذ 2024 وفق جدول الزيادة المعتمد في ديسمبر 2020'], unit: ['OMR / m³', 'ر.ع. / م³'],
      industry: ['Government, commercial, industrial, tourism, agricultural and fishery accounts', 'الحسابات الحكومية والتجارية والصناعية والسياحية والزراعية والسمكية'], effective: '2024-01-01', org: ['Public Services Regulatory Authority decision (as reported by Times of Oman, 20 Dec 2020)', 'قرار هيئة تنظيم الخدمات العامة (كما نقلت تايمز أوف عُمان، 20 ديسمبر 2020)'], url: 'https://timesofoman.com/article/96309-drinking-water-supply-tariff-rules-changed-in-oman', status: 'secondary',
      cond: ['Confirm the current rate with Nama Water Services or Nama Dhofar Services; zones such as Sohar may have their own supplier.', 'أكّد السعر الحالي مع نماء لخدمات المياه أو نماء ظفار؛ قد يكون لبعض المناطق مثل صحار مورّد خاص.'] }),
    D({ id: 'gas', topic: 'utilities', label: ['Natural gas for industry', 'الغاز الطبيعي للصناعة'], value: null, text: ['No published industrial tariff; prices are set in supply agreements', 'لا توجد تعرفة صناعية منشورة؛ تُحدد الأسعار في اتفاقيات التوريد'], unit: ['USD / MMBtu', 'دولار / مليون وحدة حرارية'],
      effective: '2025-07-15', org: ['Oman Observer, on the OMIFCO gas supply agreement', 'عُمان أوبزرفر، عن اتفاقية توريد الغاز لشركة عُمان الهند للسماد'], url: 'https://www.omanobserver.om/article/1191125/business/economy/gas-deal-emerges-as-key-test-of-omifcos-ipo-story', status: 'unavailable',
      cond: ['One disclosed contract (a fertiliser producer): base USD 5.25 per MMBtu from 15 July 2025, rising 3% a year. It is not a general price; enter the rate offered to your project.', 'عقد واحد مُفصح عنه (منتج أسمدة): سعر أساسي 5.25 دولار لكل مليون وحدة حرارية من 15 يوليو 2025، يرتفع 3% سنويًا. ليس سعرًا عامًا؛ أدخل السعر المعروض لمشروعك.'] }),
    D({ id: 'landMadayn', topic: 'land', label: ['Industrial land — Madayn industrial cities', 'الأراضي الصناعية — المدن الصناعية (مدائن)'], value: 1, text: ['OMR 1 per m² a year for the first five years for industrial use; leases up to 30 years, renewable', '1 ر.ع. لكل متر مربع سنويًا في السنوات الخمس الأولى للاستخدام الصناعي؛ عقود حتى 30 سنة قابلة للتجديد'], unit: ['OMR / m² / yr', 'ر.ع. / م² / سنة'],
      industry: ['Industrial uses', 'الاستخدامات الصناعية'], location: ['Madayn industrial cities', 'المدن الصناعية التابعة لمدائن'], effective: '2026-11-25', org: ['Public Authority for Special Economic Zones and Free Zones (OPAZ) — Industrial Estates (Madayn)', 'الهيئة العامة للمناطق الاقتصادية الخاصة والمناطق الحرة — المدن الصناعية (مدائن)'], url: 'https://opaz.gov.om/en/zones/industrial-estates-madayn', status: 'official',
      cond: ['Rate after year five is not stated on the page; ask Madayn. Page last updated 25 Nov 2026.', 'السعر بعد السنة الخامسة غير مذكور في الصفحة؛ استفسر من مدائن. آخر تحديث للصفحة 25 نوفمبر 2026.'] }),
    D({ id: 'landSuwaiq', topic: 'land', label: ['Land rent incentive — Al Suwaiq Industrial City', 'حوافز إيجار الأرض — مدينة السويق الصناعية'], value: null, text: ['Two years without land rent, then 50% off for the next three years', 'إعفاء من إيجار الأرض لسنتين ثم خصم 50% للسنوات الثلاث التالية'], unit: ['—', '—'],
      location: ['Al Suwaiq Industrial City', 'مدينة السويق الصناعية'], effective: '2026-01-01', org: ['Madayn, as reported by Zawya', 'مدائن، كما نقل موقع زاوية'], url: 'https://www.zawya.com/en/projects/industry/omans-madayn-offers-key-incentives-to-investors-in-al-suwaiq-industrial-city-e3nlok9p', status: 'secondary', cond: ['Offer for investors in Al Suwaiq Industrial City; confirm the terms in your lease offer.', 'عرض للمستثمرين في مدينة السويق الصناعية؛ أكّد الشروط في عرض الإيجار.'] }),
    D({ id: 'landZones', topic: 'land', label: ['Land — Duqm SEZ and free zones', 'الأراضي — منطقة الدقم والمناطق الحرة'], value: null, text: ['No current published rate found; set by the zone operator per contract', 'لم يُعثر على سعر منشور حالي؛ يحدده مشغّل المنطقة لكل عقد'], unit: ['OMR / m² / yr', 'ر.ع. / م² / سنة'],
      location: ['Duqm, Sohar, Salalah, Al Mazunah and other zones', 'الدقم وصحار وصلالة والمزيونة ومناطق أخرى'], effective: '', org: ['OPAZ', 'الهيئة العامة للمناطق الاقتصادية الخاصة والمناطق الحرة'], url: 'https://www.opaz.gov.om/en', status: 'unavailable', cond: ['Request a quotation from the zone operator and enter it as your estimate.', 'اطلب عرض سعر من مشغّل المنطقة وأدخله كتقدير.'] }),
    D({ id: 'madaynIncent', topic: 'incentives', label: ['Madayn industrial cities — listed incentives', 'المدن الصناعية (مدائن) — الحوافز المعلنة'], value: null, text: ['Five-year profit tax exemption for industrial projects; customs exemption on production inputs; foreign workforce up to 65%; 100% foreign ownership', 'إعفاء من ضريبة الأرباح لخمس سنوات للمشاريع الصناعية؛ إعفاء جمركي لمدخلات الإنتاج؛ عمالة وافدة حتى 65%؛ تملك أجنبي 100%'], unit: ['—', '—'],
      location: ['Madayn industrial cities', 'المدن الصناعية التابعة لمدائن'], effective: '2026-11-25', org: ['OPAZ — Industrial Estates (Madayn)', 'الهيئة العامة للمناطق الاقتصادية الخاصة والمناطق الحرة — المدن الصناعية (مدائن)'], url: 'https://opaz.gov.om/en/zones/industrial-estates-madayn', status: 'official',
      cond: ['Incentives need approval for each project. The tool never applies a tax exemption unless you choose one in Financing & tax.', 'تحتاج الحوافز إلى موافقة لكل مشروع. لا تطبق الأداة أي إعفاء ضريبي إلا إذا اخترته في التمويل والضريبة.'] }),
    D({ id: 'zonesLaw', topic: 'incentives', label: ['Special economic zones and free zones law', 'قانون المناطق الاقتصادية الخاصة والمناطق الحرة'], value: null, text: ['Royal Decree 38/2025 sets zone incentives, including income tax exemption periods', 'يحدد المرسوم السلطاني 38/2025 حوافز المناطق، ومنها فترات الإعفاء من ضريبة الدخل'], unit: ['—', '—'],
      location: ['Special economic zones and free zones', 'المناطق الاقتصادية الخاصة والمناطق الحرة'], effective: '2025-04-14', org: ['EY tax alert, 7 May 2025 (OPAZ Executive Regulations, Decision 81/2026)', 'نشرة EY الضريبية، 7 مايو 2025 (اللائحة التنفيذية للهيئة، القرار 81/2026)'], url: 'https://www.ey.com/en_gl/technical/tax-alerts/oman-issues-law-on-special-economic-zones-and-free-zones', status: 'secondary', cond: ['Exemption periods depend on the zone, activity and approval; confirm eligibility in writing.', 'تعتمد فترات الإعفاء على المنطقة والنشاط والموافقة؛ أكّد الأهلية كتابيًا.'] }),
    D({ id: 'zoneVat', topic: 'incentives', label: ['VAT and customs in zones', 'ضريبة القيمة المضافة والجمارك في المناطق'], value: null, text: ['Standard 5% VAT does not apply in special economic or free zones; 100% customs exemption for exported products', 'لا تنطبق ضريبة القيمة المضافة 5% في المناطق الاقتصادية الخاصة والحرة؛ إعفاء جمركي 100% للمنتجات المصدَّرة'], unit: ['—', '—'],
      location: ['Special economic zones and free zones', 'المناطق الاقتصادية الخاصة والمناطق الحرة'], effective: '', org: ['OPAZ — Frequently asked questions', 'الهيئة العامة للمناطق الاقتصادية الخاصة والمناطق الحرة — الأسئلة الشائعة'], url: 'https://opaz.gov.om/en/support/faq', status: 'official', cond: ['Sales into the local market are excluded from the export customs exemption.', 'المبيعات إلى السوق المحلي مستثناة من الإعفاء الجمركي للتصدير.'] }),
    D({ id: 'zoneOmanisation', topic: 'labour', label: ['Omanisation in some zones', 'التعمين في بعض المناطق'], value: 10, text: ['Around 10% in zones such as Salalah Free Zone and Duqm SEZ', 'حوالي 10% في مناطق مثل المنطقة الحرة بصلالة ومنطقة الدقم'], unit: ['% of workforce', '% من القوى العاملة'],
      location: ['Salalah Free Zone, Duqm SEZ', 'المنطقة الحرة بصلالة، منطقة الدقم'], effective: '', org: ['OPAZ — Frequently asked questions', 'الهيئة العامة للمناطق الاقتصادية الخاصة والمناطق الحرة — الأسئلة الشائعة'], url: 'https://opaz.gov.om/en/support/faq', status: 'official', cond: ['Confirm the rate for your activity with the zone authority.', 'أكّد النسبة لنشاطك مع سلطة المنطقة.'] }),
    D({ id: 'omanisation', topic: 'labour', label: ['Omanisation — mainland', 'التعمين — خارج المناطق'], value: null, text: ['Set by the Minister of Labour for each sector, activity and profession; every establishment must employ at least one Omani', 'يحدده وزير العمل لكل قطاع ونشاط ومهنة؛ يجب على كل منشأة توظيف عُماني واحد على الأقل'], unit: ['% of workforce', '% من القوى العاملة'],
      effective: '2023-07-25', org: ['Labour Law, Royal Decree 53/2023; Ministry of Labour statements (Al Tamimi, 2026)', 'قانون العمل، المرسوم السلطاني 53/2023؛ بيانات وزارة العمل (التميمي، 2026)'], url: 'https://www.tamimi.com/our-knowledge/publications/eyes-on-2026/articles/new-omanisation-mechanism-for-businesses-key-regulatory-developments/', status: 'unavailable',
      cond: ['No single percentage: check the current rate for your activity with the Ministry of Labour and enter it.', 'لا توجد نسبة واحدة: تحقق من النسبة الحالية لنشاطك مع وزارة العمل وأدخلها.'] }),
    D({ id: 'minWage', topic: 'labour', label: ['Minimum wage — Omani private-sector employees', 'الحد الأدنى للأجور — العُمانيون في القطاع الخاص'], value: 325, text: ['OMR 325 a month', '325 ر.ع. شهريًا'], unit: ['OMR / month', 'ر.ع. / شهر'],
      effective: '2013-07-01', org: ['Ministerial Order 222/2013 (ILO NATLEX)', 'القرار الوزاري 222/2013 (قاعدة NATLEX لمنظمة العمل الدولية)'], url: 'https://natlex.ilo.org/dyn/natlex2/r/natlex/fe/details?p3_isn=95440', status: 'official', cond: ['Applies to Omani nationals; no general minimum wage for expatriates.', 'ينطبق على المواطنين العُمانيين؛ لا يوجد حد أدنى عام للوافدين.'] }),
    D({ id: 'socialOmani', topic: 'labour', label: ['Social insurance — Omani employees', 'التأمينات الاجتماعية — الموظفون العُمانيون'], value: 14.5, text: ['Employer 14.5%, employee 8% of salary', 'صاحب العمل 14.5%، الموظف 8% من الراتب'], unit: ['% of salary', '% من الراتب'],
      effective: '2024-01-01', org: ['PwC Worldwide Tax Summaries — Oman, Individual: Other taxes', 'ملخصات PwC الضريبية العالمية — عُمان، الأفراد: ضرائب أخرى'], url: 'https://taxsummaries.pwc.com/oman/individual/other-taxes', status: 'secondary', cond: ['Social Protection Law, Royal Decree 52/2023; new branches are being phased in.', 'قانون الحماية الاجتماعية، المرسوم السلطاني 52/2023؛ تُطبق فروع جديدة تدريجيًا.'] }),
    D({ id: 'savingsExpat', topic: 'labour', label: ['Savings scheme — expatriate employees', 'نظام الادخار — الموظفون الوافدون'], value: 9, text: ['Employer pays 9% of basic wage from 19 July 2027, replacing end-of-service gratuity', 'يدفع صاحب العمل 9% من الأجر الأساسي من 19 يوليو 2027 بدلًا من مكافأة نهاية الخدمة'], unit: ['% of basic wage', '% من الأجر الأساسي'],
      effective: '2027-07-19', org: ['Oman Observer, on the Social Protection Law', 'عُمان أوبزرفر، عن قانون الحماية الاجتماعية'], url: 'https://www.omanobserver.om/ampArticle/1198979', status: 'secondary', cond: ['Not yet in force; include it in expatriate staff costs for years from mid-2027.', 'لم يدخل حيز التنفيذ بعد؛ أدرجه في تكاليف الموظفين الوافدين من منتصف 2027.'] }),
    D({ id: 'usdPeg', topic: 'finance', label: ['Exchange rate to the US dollar', 'سعر الصرف مقابل الدولار'], value: 0.3845, text: ['Fixed peg: USD 1 = OMR 0.3845', 'ربط ثابت: 1 دولار = 0.3845 ر.ع.'], unit: ['OMR / USD', 'ر.ع. / دولار'], effective: '1986-01-01', org: ['Central Bank of Oman', 'البنك المركزي العُماني'], url: 'https://cbo.gov.om', status: 'official', cond: ['', ''] }),
    D({ id: 'ports', topic: 'logistics', label: ['Port charges', 'رسوم الموانئ'], value: null, text: ['No consolidated published tariff found', 'لم يُعثر على تعرفة منشورة موحدة'], unit: ['—', '—'], effective: '', org: ['—', '—'], url: '', status: 'unavailable', cond: ['Ask the port operator or a freight forwarder for a quotation and enter it.', 'اطلب عرض سعر من مشغّل الميناء أو وكيل الشحن وأدخله.'] }),
    D({ id: 'transport', topic: 'logistics', label: ['Road transport costs', 'تكاليف النقل البري'], value: null, text: ['No published benchmark found', 'لم يُعثر على مرجع منشور'], unit: ['OMR / t·km', 'ر.ع. / طن·كم'], effective: '', org: ['—', '—'], url: '', status: 'unavailable', cond: ['Use quotations from transport companies.', 'استخدم عروض أسعار شركات النقل.'] }),
    D({ id: 'construction', topic: 'construction', label: ['Construction cost benchmarks', 'مراجع تكاليف الإنشاء'], value: null, text: ['No official published benchmark found', 'لم يُعثر على مرجع رسمي منشور'], unit: ['OMR / m²', 'ر.ع. / م²'], effective: '', org: ['—', '—'], url: '', status: 'unavailable', cond: ['Use contractor quotations or the cost estimator in the Investment step.', 'استخدم عروض المقاولين أو مقدّر التكاليف في خطوة الاستثمار.'] }),
    D({ id: 'licensing', topic: 'regulation', label: ['Licensing fees', 'رسوم التراخيص'], value: null, text: ['Depend on activity; shown when applying on the Invest Easy portal', 'تعتمد على النشاط؛ تظهر عند التقديم على بوابة استثمر بسهولة'], unit: ['OMR', 'ر.ع.'], effective: '', org: ['Invest Easy portal', 'بوابة استثمر بسهولة'], url: 'https://business.gov.om/wps/portal/ecr/ecrlogin', status: 'unavailable', cond: ['Enter the fees quoted for your activities under pre-operating costs.', 'أدخل الرسوم المعروضة لأنشطتك ضمن مصاريف ما قبل التشغيل.'] }),
    D({ id: 'benchMargins', topic: 'benchmarks', label: ['Industry margin benchmarks', 'مراجع هوامش الربح حسب القطاع'], value: null, text: ['EBITDA and net margins by sector, US-listed companies, January 2026 (shown on the Cash & profit tab)', 'هوامش EBITDA وصافي الربح حسب القطاع لشركات مدرجة في الولايات المتحدة، يناير 2026 (في تبويب النقد والربح)'], unit: ['%', '%'],
      location: ['United States (reference)', 'الولايات المتحدة (مرجع)'], effective: '2026-01-05', org: ['Aswath Damodaran, NYU Stern', 'أسواث داموداران، جامعة نيويورك ستيرن'], url: 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/margin.html', status: 'secondary', cond: ['Not Oman data; use only as an outside reference.', 'ليست بيانات عُمانية؛ تُستخدم مرجعًا خارجيًا فقط.'] })
  ];
  E.DATA_TOPICS = ['tax', 'trade', 'utilities', 'land', 'incentives', 'labour', 'logistics', 'construction', 'regulation', 'finance', 'benchmarks'];

})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Regulatory checklist: items, when they apply, and progress.
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  /* ---------------- regulatory checklist ---------------- */
  const INDUSTRIAL = ['manufacturing', 'food', 'mining', 'energy', 'fisheries', 'agriculture'];
  E.REG_ITEMS = [
    { key: 'cr', org: ['Ministry of Commerce, Industry and Investment Promotion — Invest Easy', 'وزارة التجارة والصناعة وترويج الاستثمار — استثمر بسهولة'], url: 'https://business.gov.om/wps/portal/ecr/ecrlogin', need: () => ['yes', 'rq_always'] },
    { key: 'indLicence', org: ['Ministry of Commerce, Industry and Investment Promotion', 'وزارة التجارة والصناعة وترويج الاستثمار'], url: 'https://www.tejarah.gov.om', need: p => INDUSTRIAL.includes(p.info.sector) ? ['yes', 'rq_industrial'] : ['check', 'rq_ifIndustrial'] },
    { key: 'envPermit', org: ['Environment Authority (SEZAD inside Duqm SEZ)', 'هيئة البيئة (هيئة الدقم داخل المنطقة الاقتصادية الخاصة)'], url: 'https://www.ea.gov.om/en/authority-services/service-catalogue/service-catalogue/environmental-permit-for-class-a-activities', need: p => INDUSTRIAL.includes(p.info.sector) ? ['yes', 'rq_industrial'] : ['check', 'rq_activity'] },
    { key: 'land', org: ['Zone operator (OPAZ, Madayn, SEZAD) or the land authority', 'مشغّل المنطقة (الهيئة، مدائن، هيئة الدقم) أو جهة الأراضي'], url: 'https://www.opaz.gov.om/en', need: () => ['yes', 'rq_always'] },
    { key: 'building', org: ['Municipality or zone authority', 'البلدية أو سلطة المنطقة'], url: '', need: p => num(p.capex.building) > 0 ? ['yes', 'rq_building'] : ['check', 'rq_noBuilding'] },
    { key: 'safety', org: ['Civil Defence and Ambulance Authority', 'هيئة الدفاع المدني والإسعاف'], url: '', need: () => ['yes', 'rq_premises'] },
    { key: 'municipal', org: ['Municipality or zone authority', 'البلدية أو سلطة المنطقة'], url: '', need: () => ['check', 'rq_activity'] },
    { key: 'omanisation', org: ['Ministry of Labour', 'وزارة العمل'], url: 'https://www.mol.gov.om', need: () => ['yes', 'rq_always'] },
    { key: 'social', org: ['Social Protection Fund', 'صندوق الحماية الاجتماعية'], url: '', need: () => ['yes', 'rq_staff'] },
    { key: 'taxReg', org: ['Tax Authority', 'جهاز الضرائب'], url: 'https://www.taxoman.gov.om', need: () => ['yes', 'rq_always'] },
    { key: 'vatReg', org: ['Tax Authority', 'جهاز الضرائب'], url: 'https://taxsummaries.pwc.com/oman/corporate/other-taxes', need: (p, res) => (res && res.metrics.revenue > 38500) ? ['yes', 'rq_vat'] : ['check', 'rq_vatBelow'] },
    { key: 'customs', org: ['Directorate General of Customs (Bayan)', 'المديرية العامة للجمارك (نظام بيان)'], url: 'https://www.customs.gov.om/en/business-services/procedural_services/customs-exemptions/', need: p => (p.revenue.products.some(q => num(q.exportShare) > 0) || ((p.tech || {}).materials || []).some(m => m.source === 'imported')) ? ['yes', 'rq_trade'] : ['check', 'rq_ifTrade'] },
    { key: 'zone', org: ['OPAZ or the zone authority', 'الهيئة العامة للمناطق الاقتصادية الخاصة والمناطق الحرة أو سلطة المنطقة'], url: 'https://opaz.gov.om/en/support/faq', need: p => p.fin.taxExempt && p.fin.taxExempt !== 'none' ? ['yes', 'rq_zoneAssumed'] : ['check', 'rq_zone'] },
    { key: 'sector', org: ['Competent sector authority', 'الجهة القطاعية المختصة'], url: '', need: p => ['food', 'health', 'tourism', 'mining', 'fisheries', 'agriculture', 'education', 'energy'].includes(p.info.sector) ? ['yes', 'rq_sector'] : ['check', 'rq_activity'] }
  ];
  E.defaultReg = () => ({ items: {}, custom: [] });
  /** Required items, their status and the share completed. Items marked not applicable are left out of the count. */
  E.regStatus = function (proj, res) {
    const p = E.normalize(proj); const R = Object.assign(E.defaultReg(), p.reg || {});
    const items = E.REG_ITEMS.map(it => { const [need, why] = it.need(p, res); const st = (R.items[it.key] || {}).status || ''; return { key: it.key, org: it.org, url: it.url, need, why, status: st || 'todo', set: !!st, note: (R.items[it.key] || {}).note || '' }; });
    const counted = items.filter(x => x.status !== 'na' && (x.need === 'yes' || (x.set && x.status !== 'todo')));
    const done = counted.filter(x => x.status === 'done').length;
    return { items, required: counted.length, done, share: counted.length ? done / counted.length : 0,
      zonePending: items.some(x => x.key === 'zone' && x.need === 'yes' && x.status !== 'done') };
  };

})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Economic impact: project impact indicators and national (economic) analysis.
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  /* ---------------- national economic impact ---------------- */
  E.defaultImpactExtra = () => ({ omaniOwnPct: '', capexLocalPct: '', co2PerMwh: '', directCo2: '', extValue: '', extNote: '', sdr: '', swf: '', vision: {} });
  E.VISION = ['diversification', 'omaniJobs', 'exports', 'localContent', 'sme', 'sustainability', 'knowledge'];
  /**
   * Benefits to Oman, kept apart from the investor's return. Components are reported side by side and never added together.
   * Economic NPV (only when a social discount rate is entered): project cash flow before tax, with taxes and grants treated as
   * transfers, Omani wages valued at the shadow wage factor you enter, plus the yearly external effect you enter.
   */
  E.nationalImpact = function (res) {
    const p = res.project, m = res.metrics, s = m.steadyPeriod, R = res.rows, I = Object.assign(E.defaultImpactExtra(), p.impact || {});
    const base = E.impact(res); const st = E.staffSummary(p);
    const omaniWageShare = st.enabled && st.base > 0 ? st.omaniBase / st.base : base.jobs > 0 ? base.omaniJobs / base.jobs : 0;
    const omaniWages = R.salaryCost[s] * omaniWageShare;
    const avgTax = R.taxUnlev.slice(res.opStart).reduce((a, b) => a + b, 0) / Math.max(1, res.N - res.opStart);
    const own = hasV(I.omaniOwnPct) ? clamp(num(I.omaniOwnPct), 0, 100) / 100 : null;
    const retainedProfit = own == null ? null : Math.max(0, R.netProfit[s]) * own;
    const capexLocal = hasV(I.capexLocalPct) ? m.fixedInvestment * clamp(num(I.capexLocalPct), 0, 100) / 100 : null;
    let importSub = null; try { const mk = E.marketCheck(res); if (mk.prods.some(x => x.importSub != null)) importSub = sum(mk.prods.map(x => (x.importSub || 0) * x.price)); } catch (e) { importSub = null; }
    // resource use from the technical step (per unit produced × steady-year production)
    const T = p.tech || {}; const use = {};
    for (const u of T.utilities || []) { const q = res.products.find(z => z.id === u.product) || res.products[0]; if (!q || !(num(u.qty) > 0)) continue; use[u.kind] = (use[u.kind] || 0) + num(u.qty) * q.production[s]; }
    const co2 = (hasV(I.co2PerMwh) && use.electricity ? use.electricity / 1000 * num(I.co2PerMwh) : 0) + (hasV(I.directCo2) ? num(I.directCo2) : 0);
    const out = { jobs: base.jobs, omaniJobs: base.omaniJobs, omaniPct: base.omaniPct, omaniWages, wageApprox: !st.enabled, localProc: base.localProcurement, gva: base.valueAdded,
      exportRev: base.exportRevenue, importSub, avgTax, retainedProfit, capexLocal, use, co2: hasV(I.co2PerMwh) || hasV(I.directCo2) ? co2 : null,
      icv: base.localProcurement + omaniWages + avgTax + (retainedProfit || 0), ext: hasV(I.extValue) ? num(I.extValue) : 0 };
    if (hasV(I.sdr)) {
      const sdr = num(I.sdr) / 100, swf = hasV(I.swf) ? num(I.swf) : 1;
      const share = omaniWageShare;
      const econ = res.periods.map(t => R.projectCF[t] + R.taxUnlev[t] - R.grant[t] - (res.isOp[t] ? R.salaryCost[t] * share * (swf - 1) : 0) + (res.isOp[t] ? out.ext : 0));
      out.econ = { flows: econ, sdr, swf, enpv: E.npv(sdr, econ), eirr: E.irr(econ, sdr).value };
    }
    return out;
  };

  /* ---------------- economic impact (separate from financial) ---------------- */
  E.impact = function (res) {
    const p = res.project, m = res.metrics, s = m.steadyPeriod, R = res.rows;
    const st = m.staff;
    const jobs = st.enabled ? st.jobs : Math.max(0, num(p.impact.jobs));
    const omaniPct = st.enabled ? st.omaniPct : clamp(num(p.impact.omaniPct), 0, 100);
    const omaniJobs = st.enabled ? st.omaniJobs : Math.round(jobs * omaniPct / 100);
    const salaries = R.salaryCost[s];
    const nonSalaryOpex = R.opexTotal[s] - salaries;
    const localProc = nonSalaryOpex * clamp(num(p.impact.localProcPct), 0, 100) / 100;
    return {
      jobs, omaniJobs, expatJobs: jobs - omaniJobs, omaniPct, fromStaffPlan: st.enabled,
      exportRevenue: R.exportRevenue[s], exportShareOfRevenue: R.revenue[s] > 0 ? R.exportRevenue[s] / R.revenue[s] : 0,
      localProcurement: localProc, valueAdded: R.ebitda[s] + salaries, salaries,
      investmentPerJob: jobs > 0 ? m.initialInvestment / jobs : null, totalTax: sum(R.tax)
    };
  };

})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Location: suitability scoring and user-entered location variants.
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  /* ---------------- location suitability ---------------- */
  E.LOC_CRITERIA = ['land', 'utilities', 'feedstock', 'port', 'transport', 'workforce', 'infrastructure', 'regulatory', 'incentives', 'domestic', 'export'];
  E.LOC_SITES = { duqm: { gov: 'wusta', regime: 'sez' }, sohar: { gov: 'batinahN', regime: 'fz' }, salalah: { gov: 'dhofar', regime: 'fz' }, mazunah: { gov: 'dhofar', regime: 'fz' },
    rusayl: { gov: 'muscat', regime: 'madayn' }, soharInd: { gov: 'batinahN', regime: 'madayn' }, nizwa: { gov: 'dakhiliyah', regime: 'madayn' }, sur: { gov: 'sharqiyahS', regime: 'madayn' },
    samail: { gov: 'dakhiliyah', regime: 'madayn' }, raysut: { gov: 'dhofar', regime: 'madayn' }, khazaen: { gov: 'batinahS', regime: 'econCity' }, muscat: { gov: 'muscat', regime: 'mainland' }, other: { gov: null, regime: 'mainland' } };
  /* Location presets: only rules with a cited source are applied (VAT, customs, income-tax exemption). Land rent, utilities,
   * gas and transport are NOT filled in: no current published rate was found for the zones, so the user enters the differences.
   * src: keys of the app's SOURCES list. */
  E.LOC_PRESETS = {
    sohar: { site: 'sohar', gov: 'batinahN', wil: 'sohar', zone: 'zone10', vat: 'zone', customs: 'exempt', src: ['zonesLaw', 'opazZones'] },
    duqm: { site: 'duqm', gov: 'wusta', wil: 'duqm', zone: 'zone10', vat: 'zone', customs: 'exempt', src: ['zonesLaw', 'opazZones'] },
    salalah: { site: 'salalah', gov: 'dhofar', wil: 'salalah', zone: 'zone10', vat: 'zone', customs: 'exempt', src: ['zonesLaw', 'opazZones'] },
    rusayl: { site: 'rusayl', gov: 'muscat', wil: '', zone: 'none', vat: 'mainland', customs: 'exempt', src: ['customsOm', 'vatLaw'] },
    muscat: { site: 'muscat', gov: 'muscat', wil: 'muscat', zone: 'none', vat: 'mainland', customs: 'duty', src: ['vatLaw', 'customsOm'] },
    soharInd: { site: 'soharInd', gov: 'batinahN', wil: 'sohar', zone: 'none', vat: 'mainland', customs: 'exempt', src: ['customsOm', 'vatLaw'] },
    raysut: { site: 'raysut', gov: 'dhofar', wil: 'salalah', zone: 'none', vat: 'mainland', customs: 'exempt', src: ['customsOm', 'vatLaw'] }
  };
  /* Industrial land lease, OMR per m² per year, by site and kind of plant.
   * kind: 'official' = the operator's own published rate; 'reported' = a figure reported by a third party; 'none' = no published rate found. */
  E.LAND_RATES = {
    duqm: { kind: 'official', heavy: 0.5, light: 1.0, power: 0.1, src: 'SEZAD, Setup & Running Cost: heavy industry OMR 0.500, light industry 1.000, clean energy 0.100 per m² a year', url: 'https://duqm.gov.om/en/invest/start-your-business/setup-running-cost' },
    rusayl: { kind: 'official', heavy: 0.25, light: 0.25, power: 0.25, hi: 0.5, src: 'OPAZ (Apr 2025): Madayn heavy and medium industrial land reduced to 250–500 baisa per m² a year; the favourable (low) end of the range is used', url: 'https://opaz.gov.om/en/media-center/news/2025/total-investments-in-opaz-zones-soar-to-ro-21-billion' },
    soharInd: { kind: 'official', heavy: 0.25, light: 0.25, power: 0.25, hi: 0.5, src: 'OPAZ (Apr 2025): Madayn heavy and medium industrial land 250–500 baisa per m² a year; the favourable (low) end of the range is used', url: 'https://opaz.gov.om/en/media-center/news/2025/total-investments-in-opaz-zones-soar-to-ro-21-billion' },
    raysut: { kind: 'official', heavy: 0.25, light: 0.25, power: 0.25, hi: 0.5, src: 'OPAZ (Apr 2025): Madayn heavy and medium industrial land 250–500 baisa per m² a year; the favourable (low) end of the range is used', url: 'https://opaz.gov.om/en/media-center/news/2025/total-investments-in-opaz-zones-soar-to-ro-21-billion' },
    sohar: { kind: 'reported', heavy: 8 * 0.3845, light: 8 * 0.3845, power: 8 * 0.3845, src: 'ASYAD free-zone price benchmarking (2023): Sohar Freezone land about USD 8 per m² a year', url: 'https://www.numov.de/wp-content/uploads/2023/01/ASYAD.pdf' },
    salalah: { kind: 'reported', heavy: 1.3 * 0.3845, light: 1.3 * 0.3845, power: 1.3 * 0.3845, hi: 12.99 * 0.3845, src: 'ASYAD free-zone price benchmarking (2023): Salalah Free Zone land USD 1.30–12.99 per m² a year; the low end is used, as for Duqm where it matches the official heavy-industry rate', url: 'https://www.numov.de/wp-content/uploads/2023/01/ASYAD.pdf' },
    muscat: { kind: 'none', src: 'No published industrial land rate outside the zones: enter your own', url: '' }
  };
  /** Published land rate for a site and kind of plant (OMR/m²/yr), with how firm it is. */
  E.landRateFor = function (site, plantType) {
    const L = E.LAND_RATES[site]; if (!L || L.kind === 'none') return { rate: 0, kind: 'none', src: L ? L.src : '', url: '' };
    const k = plantType === 'light' ? 'light' : plantType === 'power' ? 'power' : 'heavy';
    return { rate: L[k], kind: L.kind, src: L.src, url: L.url, lo: L.lo, hi: L.hi };
  };
  /** Apply a preset to a location option (keeps the user's own cost differences). */
  E.applyLocPreset = function (loc, key) {
    const P0 = E.LOC_PRESETS[key]; if (!P0) return loc;
    return Object.assign(loc, { preset: key, site: P0.site, gov: P0.gov, wil: P0.wil, zone: P0.zone, vat: P0.vat, customs: P0.customs });
  };
  /** Weighted score out of 5 over the criteria that have a score; criteria left blank count as missing evidence, never as zero. */
  E.locScore = function (weights, scores) {
    let wAll = 0, wHas = 0, acc = 0; const missing = [];
    for (const c of E.LOC_CRITERIA) { const w = hasV((weights || {})[c]) ? Math.max(0, num(weights[c])) : 1; wAll += w; const sc = (scores || {})[c];
      if (hasV(sc) && num(sc) >= 1 && num(sc) <= 5) { wHas += w; acc += w * num(sc); } else if (w > 0) missing.push(c); }
    const coverage = wAll > 0 ? wHas / wAll : 0;
    return { score: wHas > 0 ? acc / wHas : null, coverage, missing, enough: coverage >= 0.6 };
  };

  /* ---------------- location options (user-entered differences only) ---------------- */
  E.locationVariant = function (proj, loc) {
    const q = JSON.parse(JSON.stringify(E.normalize(proj)));
    if (loc.gov) { q.info.governorate = loc.gov; q.info.location = E.matchWilayat(loc.gov, loc.wil || ''); }
    q.capex.land = Math.max(0, num(q.capex.land) + num(loc.landDelta));
    const extra = num(loc.rentDelta) + num(loc.utilDelta);
    if (extra) q.opex.lines.push({ id: 'locx', key: 'custom', custom: true, name: 'Location difference', type: 'fixed', basis: 'annual', amount: extra, product: 'all' });
    const yrs = { none: 0, zone10: 10, zone30: 30 }[loc.zone || 'none'];
    if (yrs != null && loc.zone && loc.zone !== 'keep') { q.fin.taxHolidayYears = yrs; q.fin.taxExempt = loc.zone; }
    if (loc.vat === 'zone') q.fin.vatInZone = true; else if (loc.vat === 'mainland') q.fin.vatInZone = false;
    if (loc.customs === 'exempt') q.fin.customsExempt = true; else if (loc.customs === 'duty') q.fin.customsExempt = false;
    return q;
  };

})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Discount rate: WACC build-up.
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  /* ---------------- discount rate (WACC) ---------------- */
  /** Reference inputs with their source. Only values published by the named source are listed here. */
  E.WACC_REF = {
    source: 'Aswath Damodaran, NYU Stern: "Country Default Spreads and Risk Premiums" (updated 5 Jan 2026), "Betas by Sector (US)" (data as of Jan 2026), and "Data Update 4 for 2026" (US 10-year Treasury on 1 Jan 2026)',
    urls: ['https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/ctryprem.html', 'https://pages.stern.nyu.edu/~adamodar/New%5FHome%5FPage/datafile/Betas.html'],
    rf: 4.18, matureErp: 4.23, crp: 2.85, omanDefaultSpread: 1.87, omanTax: 15,
    // unlevered beta corrected for cash, US industries
    betaU: { manufacturing: ['Machinery', 0.89], food: ['Food Processing', 0.47], agriculture: ['Farming/Agriculture', 0.85], fisheries: ['Farming/Agriculture', 0.85],
      tourism: ['Hotel/Gaming', 0.88], logistics: ['Trucking', 0.87], mining: ['Metals & Mining', 1.01], energy: ['Power', 0.31], ict: ['Information Services', 0.76],
      retail: ['Retail (General)', 0.78], health: ['Hospitals/Healthcare Facilities', 0.56], education: ['Education', 0.72], realestate: ['Real Estate (Development)', 0.56],
      services: ['Business & Consumer Services', 0.81], other: ['Total Market (without financials)', 0.90] }
  };
  /**
   * Cost of capital from the build-up the user fills in. All rates are nominal, in % a year.
   * Cost of equity = risk-free + levered beta × (mature-market premium + country premium) + project premium.
   * Levered beta = unlevered beta × (1 + (1 − tax) × debt/equity). WACC = E/V × Ke + D/V × Kd × (1 − tax).
   * Blank debt share, cost of debt and tax rate come from the project's own financing plan.
   */
  E.wacc = function (proj, res) {
    const p = E.normalize(proj); const W = p.fin.wacc || {};
    const r = res || E.compute(p); const m = r.metrics;
    const has = k => W[k] !== '' && W[k] != null && isFinite(Number(W[k]));
    const debt = m.loanAmount, eq = Math.max(0, m.equityInvested);
    const planDebtPct = debt + eq > 0 ? debt / (debt + eq) * 100 : 0;
    const planKd = debt > 0 ? sum(r.facilities.map(f => f.amount * f.rate)) / debt * 100 : null;
    const v = {
      rf: has('rf') ? num(W.rf) : null, betaU: has('betaU') ? num(W.betaU) : null, matureErp: has('matureErp') ? num(W.matureErp) : null,
      crp: has('crp') ? num(W.crp) : null, extra: has('extra') ? num(W.extra) : 0,
      debtPct: has('debtPct') ? clamp(num(W.debtPct), 0, 95) : planDebtPct, kd: has('kd') ? num(W.kd) : planKd,
      tax: has('tax') ? num(W.tax) : num(p.fin.taxRate), inflation: has('inflation') ? num(W.inflation) : null
    };
    const missing = ['rf', 'betaU', 'matureErp', 'crp'].filter(k => v[k] == null);
    if (v.debtPct > 0 && v.kd == null) missing.push('kd');
    const out = Object.assign({}, v, { planDebtPct, planKd, from: { debtPct: !has('debtPct'), kd: !has('kd'), tax: !has('tax') }, missing, ok: missing.length === 0 });
    if (!out.ok) return out;
    const t = v.tax / 100, wD = v.debtPct / 100, wE = 1 - wD;
    out.betaL = v.betaU * (1 + (1 - t) * (wE > 0 ? wD / wE : 0));
    out.ke = v.rf + out.betaL * (v.matureErp + v.crp) + v.extra;
    out.kdAfter = wD > 0 ? v.kd * (1 - t) : 0;
    out.wacc = wE * out.ke + wD * out.kdAfter;
    out.wE = wE * 100; out.wD = wD * 100;
    if (v.inflation != null) { const real = x => ((1 + x / 100) / (1 + v.inflation / 100) - 1) * 100; out.realWacc = real(out.wacc); out.realKe = real(out.ke); }
    return out;
  };

  /** Lender and return ratios that need the full schedule: LLCR, ROE, ROIC. */
})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Financial statements: ratios and the simplified balance sheet.
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  E.addRatios = function (res) {
    const R = res.rows, m = res.metrics, N = res.N;
    // LLCR at each repayment year = PV of CFADS to the loan's final repayment ÷ debt outstanding at the start of that year
    let llcrMin = null;
    if (m.hasLoan) {
      let mat = -1; for (let t = 0; t < N; t++) if (R.principal[t] > 1e-6) mat = t;
      const totInt = sum(R.interest), sumBal = sum(R.loanBalance.map((b, t) => t > 0 ? R.loanBalance[t - 1] : 0));
      const rd = sumBal > 0 ? totInt / sumBal : 0;      // average effective cost of debt
      for (let t = res.opStart; t <= mat; t++) {
        const open = t > 0 ? R.loanBalance[t - 1] : 0; if (open <= 1e-6) continue;
        let pv = 0; for (let k = t; k <= mat; k++) pv += R.cfads[k] / Math.pow(1 + rd, k - t + 1);
        const v = pv / open; if (llcrMin == null || v < llcrMin) llcrMin = v;
      }
      m.debtRate = rd;
    }
    m.llcr = llcrMin;
    let bs = null; try { bs = E.balanceSheet(res); } catch (e) { bs = null; }
    const s = m.steadyPeriod, tr = pct(res.project.fin.taxRate);
    if (bs) {
      const op = res.periods.filter(t => res.isOp[t] && t < N - 1);
      const eqAvg = op.length ? sum(op.map(t => (bs[t].equity + (t > 0 ? bs[t - 1].equity : bs[t].equity)) / 2)) / op.length : 0;
      const npAvg = op.length ? sum(op.map(t => R.netProfit[t])) / op.length : 0;
      m.roe = eqAvg > 0 ? npAvg / eqAvg : null;
      const icOpen = s > 0 ? bs[s - 1].fixed + bs[s - 1].intang + bs[s - 1].wc : 0;
      m.roic = icOpen > 0 ? R.ebit[s] * (1 - tr) / icOpen : null;
    } else { m.roe = null; m.roic = null; }
    m.pi = m.initialInvestment > 0 ? (m.npv + m.initialInvestment) / m.initialInvestment : null;
    return res;
  };

  /* ---------------- balance sheet (book values, no dividends assumed) ---------------- */
  E.balanceSheet = function (res) {
    const R = res.rows, N = res.N, C = res.C, m = res.metrics, d = res.capexDetail;
    const intangAt = t => t < C ? d.intangibles * (res.phase ? res.phase[t] : 1 / C) : 0;
    let cumFixed = 0, cumDep = 0, cumInt = 0, cumAm = 0, cash = 0, paidIn = 0, grantRes = 0, re = 0;
    const rows = [];
    for (let t = 0; t < N; t++) {
      const intCap = intangAt(t);
      cumFixed += R.capex[t] - intCap; cumDep += R.depreciation[t]; cumInt += intCap; cumAm += R.amort[t];
      const inj = t < res.opStart && R.equityCF[t] < 0 ? -R.equityCF[t] : 0;
      paidIn += inj; cash += R.equityCF[t] + inj;
      grantRes += R.grant[t]; re += R.netProfit[t];
      const last = t === N - 1;
      const fixed = last ? 0 : cumFixed - cumDep, intang = last ? 0 : cumInt - cumAm, wc = last ? 0 : R.wcLevel[t];
      const assets = fixed + intang + wc + cash, debt = R.loanBalance[t], equity = paidIn + grantRes + re;
      rows.push({ t, fixed, intang, wc, cash, assets, debt, paidIn, grant: grantRes, retained: re, equity, check: assets - debt - equity });
    }
    void m;
    return rows;
  };

})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Decision: financing alternatives, improvement levers, decision rules and confidence.
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  /* ---------------- financing structures: same project, different debt share ---------------- */
  E.financingCompare = function (proj, shares) {
    const p = E.normalize(proj);
    const base = E.compute(p);
    const fundable = Math.max(0, base.metrics.initialInvestment - base.metrics.grant);
    const curShare = fundable > 0 ? Math.round(base.metrics.loanAmount / fundable * 1000) / 10 : 0;
    const list = (shares && shares.length ? shares : [0, curShare, Math.min(80, curShare + 20)]);
    return list.map((sh, i) => {
      const q = JSON.parse(JSON.stringify(p)); q.fin.loanMode = 'pct'; q.fin.equityPct = clamp(100 - num(sh), 0, 100);
      if (!q.fin.facilities.length) q.fin.facilities = [E.newFacility({ share: 100 })];
      const r = E.compute(q), mm = r.metrics;
      const dec = E.decide(r, E.adverseNpv(q));
      return { share: num(sh), current: Math.abs(num(sh) - curShare) < 0.05, loan: mm.loanAmount, equity: mm.equityInvested, equityIrr: mm.hasLoan ? mm.equityIrr.value : mm.irr.value, equityNpv: mm.equityNpv,
        minDSCR: mm.minDSCR, interest: sum(r.rows.interest), npv: mm.npv, status: dec.status, idx: i };
    });
  };

  /* ---------------- what would make it attractive ---------------- */
  E.verdictWith = function (p, adj) {
    const r = E.compute(p, adj); const base = Object.assign({ price: 0, volume: 0, capex: 0, opex: 0, utilization: 0, rate: 0 }, adj);
    let worst = Infinity, which = null;
    for (const [k, dlt] of [['price', -0.1], ['volume', -0.1], ['capex', 0.1], ['opex', 0.1]]) { const a2 = Object.assign({}, base, { [k]: base[k] + dlt }); const v = E.compute(p, a2).metrics.npv; if (v < worst) { worst = v; which = k; } }
    return E.decide(r, { npv: worst, variable: which }, { liquidity: false, market: false });
  };
  E.improve = function (proj) {
    const p = E.normalize(proj);
    const now = E.verdictWith(p, {});
    const levers = [['price', 0, 1.0], ['capex', 0, -0.6], ['opex', 0, -0.6]];
    const out = { status: now.status, levers: [] };
    for (const [v, a0, lim] of levers) {
      const ok = x => E.verdictWith(p, { [v]: x }).status === 'attractive';
      if (now.status === 'attractive') { out.levers.push({ v, need: 0 }); continue; }
      if (!ok(lim)) { out.levers.push({ v, need: null }); continue; }
      let lo = a0, hi = lim;
      for (let k = 0; k < 22; k++) { const mid = (lo + hi) / 2; if (ok(mid)) hi = mid; else lo = mid; }
      out.levers.push({ v, need: hi });
    }
    return out;
  };

  /* ---------------- decision & confidence ---------------- */
  /** Lowest NPV under a single adverse 10% move in price, volume, capex or opex (sensitivity check). */
  E.adverseNpv = function (p, d = 10) {
    const moves = [{ price: -d / 100 }, { volume: -d / 100 }, { capex: d / 100 }, { opex: d / 100 }];
    let worst = Infinity, which = null;
    for (const mv of moves) { const v = E.compute(p, mv).metrics.npv; if (v < worst) { worst = v; which = Object.keys(mv)[0]; } }
    return { npv: worst, variable: which };
  };

  E.decide = function (res, adverse, opts = {}) {
    const m = res.metrics, reasons = [];
    const r = m.discountRate;
    const irrV = m.irr.value;
    if (m.npv < 0 || (irrV != null && irrV < r) || (irrV == null && m.npv <= 0)) {
      if (m.npv < 0) reasons.push({ k: 'r_npvNeg' });
      if (irrV != null && irrV < r) reasons.push({ k: 'r_irrBelow' });
      if (irrV == null) reasons.push({ k: 'r_irrUndef' });
      return { status: 'unattractive', reasons };
    }
    let borderline = false;
    reasons.push({ k: 'r_npvPos' });
    if (irrV != null) reasons.push({ k: irrV - r >= 0.02 ? 'r_irrAbove' : 'r_irrAtLeast' });
    if (irrV != null && irrV - r < 0.02) { borderline = true; reasons.push({ k: 'r_irrClose' }); }
    if (m.initialInvestment > 0 && m.npv < 0.05 * m.initialInvestment) { borderline = true; reasons.push({ k: 'r_npvSmall' }); }
    if (adverse && adverse.npv < 0) { borderline = true; reasons.push({ k: 'r_sensitive', x: { v: adverse.variable } }); }
    if (m.hasLoan && m.minDSCR != null && m.minDSCR < m.dscrTarget) { borderline = true; reasons.push({ k: 'r_dscrFail' }); }
    if (m.hasLoan && m.balloon) { borderline = true; reasons.push({ k: 'r_balloon' }); }
    if (m.irr.status === 'multiple') { borderline = true; reasons.push({ k: 'r_irrMulti' }); }
    if (irrV == null) { borderline = true; reasons.push({ k: 'r_irrUndefPos' }); }
    if (opts.liquidity !== false) {
      const mo = E.monthly(res);
      if (mo.fundingGap > 1) { borderline = true; reasons.push({ k: 'r_fundingGap', x: { amt: mo.fundingGap, at: mo.minAt } }); }
    }
    if (m.hasLoan && m.equityNpv < 0) { borderline = true; reasons.push({ k: 'r_equityNeg', x: { re: m.equityReturn } }); }
    if (opts.market !== false && res.project) {
      // a positive financial result alone is not enough: demand must be evidenced and plausible against the market
      const mk = E.marketCheck(res); if (mk.reasons.length) { borderline = true; reasons.push(...mk.reasons); }
    }
    if (!borderline && m.hasLoan) reasons.push({ k: 'r_dscrOk' });
    return { status: borderline ? 'borderline' : 'attractive', reasons };
  };

  E.confidence = function (p, validation) {
    p = E.normalize(p);
    const pr = p.revenue.products;
    const checks = [
      pr.every(q => num(q.capacity) > 0), pr.every(q => num(q.price) > 0), pr.every(q => num(q.salesShare) > 0), num(p.revenue.utilization) > 0,
      ['building', 'equipment', 'installation', 'infrastructure', 'land'].some(k => num(p.capex[k]) > 0),
      p.opex.lines.filter(l => num(l.amount) > 0).length >= 3 || (p.staff.enabled && p.opex.lines.filter(l => num(l.amount) > 0).length >= 2),
      num(p.fin.discountRate) > 0, p.info.name && p.info.name.trim().length > 0,
      (p.revenue.ramp || []).length > 0 || p.mode === 'quick',
      p.capex.wcMode === 'amount' ? num(p.capex.wcAmount) > 0 : p.capex.wcMode === 'days' ? num(p.capex.recvDays) > 0 : num(p.capex.wcPct) > 0,
      num(p.impact.jobs) > 0 || (p.staff.enabled && p.staff.rows.length > 0)
    ];
    const completeness = checks.filter(Boolean).length / checks.length;
    const relScore = { verified: 1, research: 0.66, estimate: 0.33 };
    const rel = ['capex', 'revenue', 'opex', 'fin'].map(k => relScore[p.reliability[k]] || 0.33);
    const reliability = sum(rel) / rel.length;
    let score = 0.5 * completeness + 0.5 * reliability;
    score -= Math.min(0.3, (p.estimated || []).length * 0.03);
    if (p.mode === 'quick') score = Math.min(score, 0.45);
    if (validation && validation.errors.length) score = Math.min(score, 0.3);
    score = clamp(score, 0, 1);
    const level = score >= 0.75 ? 'high' : score >= 0.5 ? 'medium' : 'low';
    return { score, level, completeness, reliability, checksOk: checks.filter(Boolean).length, checksN: checks.length, estimatedCount: (p.estimated || []).length };
  };

})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Sensitivity: scenarios, one-way sensitivity, tornado, thresholds and plain-language explanation.
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  /* ---------------- scenarios & sensitivity ---------------- */
  E.scenarioAdj = s => ({ price: num(s.price) / 100, volume: num(s.volume) / 100, capex: num(s.capex) / 100, opex: num(s.opex) / 100, rate: num(s.rate) / 100, delay: Math.max(0, Math.round(num(s.delay))) });
  E.scenarios = function (p) {
    p = E.normalize(p);
    return { base: E.compute(p), optimistic: E.compute(p, E.scenarioAdj(p.scenarios.optimistic)), pessimistic: E.compute(p, E.scenarioAdj(p.scenarios.pessimistic)) };
  };
  E.SENS_VARS = ['price', 'volume', 'capex', 'opex', 'utilization'];
  E.sensitivity = function (p, steps = [-30, -20, -10, 0, 10, 20, 30]) {
    const out = {};
    for (const v of E.SENS_VARS) out[v] = steps.map(s => { const m = E.compute(p, { [v]: s / 100 }).metrics; return { step: s, npv: m.npv, irr: m.irr.value, equityIrr: m.equityIrr.value }; });
    out.delay = [0, 1, 2, 3].map(s => { const m = E.compute(p, { delay: s }).metrics; return { step: s, npv: m.npv, irr: m.irr.value, equityIrr: m.equityIrr.value, minDSCR: m.minDSCR }; });
    out.rate = [-3, -2, -1, 0, 1, 2, 3].map(s => { const m = E.compute(p, { rate: s / 100 }).metrics; return { step: s, npv: m.npv, irr: m.irr.value, equityIrr: m.equityIrr.value, equityNpv: m.equityNpv, minDSCR: m.minDSCR }; });
    return out;
  };
  E.tornado = function (p, delta = 20) {
    const base = E.compute(p).metrics.npv;
    return E.SENS_VARS.map(v => {
      const lo = E.compute(p, { [v]: -delta / 100 }).metrics.npv, hi = E.compute(p, { [v]: delta / 100 }).metrics.npv;
      return { v, lo, hi, range: Math.abs(hi - lo), base };
    }).sort((a, b) => b.range - a.range);
  };
  /** Break-even chart data across utilization 0..100 (product mix constant). */
  E.breakEvenCurve = function (res) {
    const s = res.metrics.steadyPeriod, R = res.rows;
    const u0 = R.utilization[s] || 0;
    const varExPct = R.variableCost[s] - R.pctRevCost[s];
    const pctRate = sum(res.opexLines.filter(l => l.basis === 'pctRevenue').map(l => num(l.amount) / 100));
    const pts = [];
    for (let u = 0; u <= 100; u += 5) {
      const ratio = u0 > 0 ? u / u0 : 0;
      const rev = R.salesRevenue[s] * ratio + R.otherRevenue[s];
      const cost = R.fixedCost[s] + R.da[s] + varExPct * ratio + pctRate * rev;
      pts.push({ u, revenue: rev, cost, fixed: R.fixedCost[s] + R.da[s] });
    }
    return pts;
  };

  /** Find the change in one input (fraction) at which project NPV = 0, searching [lo, hi]. null if no crossing. */
  E.solveZero = function (p, v, lo = -0.9, hi = 3) {
    const f = x => E.compute(p, { [v]: x }).metrics.npv;
    const steps = 48; let a = lo, fa = f(a);
    // search from 0 outward in both directions so we return the crossing closest to today's inputs
    const f0 = f(0); if (Math.abs(f0) < 1e-6) return 0;
    const cands = [];
    for (const dir of [1, -1]) {
      let x0 = 0, y0 = f0; const end = dir > 0 ? hi : lo;
      for (let k = 1; k <= steps; k++) {
        const x1 = (end * k) / steps, y1 = f(x1);
        if (y0 * y1 <= 0) { let A2 = x0, B2 = x1, FA = y0; for (let j = 0; j < 60; j++) { const mid = (A2 + B2) / 2, fm = f(mid); if (FA * fm <= 0) B2 = mid; else { A2 = mid; FA = fm; } } cands.push((A2 + B2) / 2); break; }
        x0 = x1; y0 = y1;
      }
    }
    void a; void fa;
    if (!cands.length) return null;
    return cands.sort((x, y) => Math.abs(x) - Math.abs(y))[0];
  };

  /**
   * Decision thresholds: the change in selling prices, sales volume and fixed investment at which project NPV reaches zero
   * (all else unchanged), plus the pessimistic scenario. Fractions; null when no crossing in the searched range.
   */
  E.thresholds = function (proj) {
    const p = E.normalize(proj); const base = E.compute(p).metrics;
    const pess = E.compute(p, E.scenarioAdj(p.scenarios.pessimistic)).metrics;
    return { npv: base.npv, price: E.solveZero(p, 'price'), volume: E.solveZero(p, 'volume'), capex: E.solveZero(p, 'capex', -0.9, 5),
      fixedInvestment: base.fixedInvestment, utilization: num(p.revenue.utilization),
      worst: { npv: pess.npv, irr: pess.irr.value, minDSCR: pess.minDSCR, adj: Object.assign({}, p.scenarios.pessimistic) } };
  };

  /** Plain-language explanation items (i18n keys + params) — deterministic, no AI. */
  E.explain = function (p, a) {
    const m = a.m, items = [], st = a.dec.status;
    items.push({ k: 'x_head_' + st, x: { npv: m.npv, irr: m.irr.value, r: m.discountRate } });
    const top = a.torn && a.torn[0];
    if (top) items.push({ k: 'x_driver', x: { v: top.v, lo: top.lo, hi: top.hi } });
    const zp = E.solveZero(p, 'price'), zv = E.solveZero(p, 'volume'), zc = E.solveZero(p, 'capex');
    if (st === 'unattractive') {
      if (zp != null && zp > 0) items.push({ k: 'x_needPrice', x: { pct: zp } });
      if (zc != null && zc < 0) items.push({ k: 'x_needCapex', x: { pct: -zc } });
      if (zv != null && zv > 0 && zv < 3 && (zp == null || Math.abs(zv - zp) > 0.002)) items.push({ k: 'x_needVolume', x: { pct: zv } });
    } else {
      if (zp != null && zp < 0) items.push({ k: 'x_cushionPrice', x: { pct: -zp } });
      if (zc != null && zc > 0) items.push({ k: 'x_cushionCapex', x: { pct: zc } });
      if (zv != null && zv < 0 && (zp == null || Math.abs(zv - zp) > 0.002)) items.push({ k: 'x_cushionVolume', x: { pct: -zv } });
    }
    const be = m.breakEven.accounting;
    if (be && be.utilization != null) {
      const u = a.res.rows.utilization[m.steadyPeriod];
      if (be.utilization <= 100) items.push({ k: 'x_breakeven', x: { be: be.utilization, u, mos: u > 0 ? 1 - be.utilization / u : 0 } });
      else items.push({ k: 'x_breakevenOver', x: { be: be.utilization } });
    } else items.push({ k: 'x_noBreakeven' });
    if (m.paybackSimple == null) items.push({ k: 'x_noPayback' });
    else items.push({ k: 'x_payback', x: { y: m.paybackSimple, h: a.res.N - 1 } });
    if (m.hasLoan && m.minDSCR != null) {
      const R = a.res.rows; let worst = null;
      R.dscr.forEach((v, t) => { if (v != null && (worst == null || v < R.dscr[worst])) worst = t; });
      items.push({ k: m.minDSCR >= m.dscrTarget ? 'x_dscrOk' : 'x_dscrLow', x: { d: m.minDSCR, t: m.dscrTarget, y: worst != null ? a.res.opYear[worst] : '' } });
    }
    if (a.mc) items.push({ k: 'x_mc', x: { p: a.mc.probNeg } });
    return items;
  };


  /** Minimum selling price: the first-year price of every product (all moved by the same %) at which project NPV = 0,
   *  with prices then growing at the entered escalation. null when no price in the searched range reaches NPV 0. */
  E.msp = function (proj) {
    const p = E.normalize(proj); const x = E.solveZero(p, 'price');
    if (x == null || !Number.isFinite(x)) return null;
    return { factor: 1 + x, change: x, prices: (p.revenue.products || []).map(q => ({ id: q.id, name: q.name, unit: q.unit, base: num(q.price), price: num(q.price) * (1 + x) })) };
  };
})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Risk engine: stress tests, Monte Carlo (distributions, correlation, summary), reverse feasibility and two-variable grid.
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  /* ---------------- risk simulation (Monte Carlo, triangular ranges) ---------------- */
  E.rng = function (seed) { let a = (seed >>> 0) || 1; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  /** Triangular sample with mode 0 between lo and hi (percent values). */
  function tri(u, lo, hi) {
    lo = Math.min(lo, 0); hi = Math.max(hi, 0);
    if (hi - lo < 1e-12) return 0;
    const c = (0 - lo) / (hi - lo);
    return u < c ? lo + Math.sqrt(u * (hi - lo) * (0 - lo)) : hi - Math.sqrt((1 - u) * (hi - lo) * (hi - 0));
  }
  E.MC_VARS = ['price', 'volume', 'capex', 'opex', 'utilization'];
  /* risk drivers: unit 'pct' = % change, 'pp' = percentage points, 'yr' = years; sign of the adverse direction */
  E.RISK_DRIVERS = { delay: ['yr', 1], capex: ['pct', 1], opex: ['pct', 1], price: ['pct', -1], volume: ['pct', -1], utilization: ['pct', -1], material: ['pct', 1], energy: ['pct', 1],
    rate: ['pp', 1], fx: ['pct', 1], infl: ['pp', 1], downtime: ['pct', 1], supply: ['pct', 1], wc: ['pct', 1] };
  /** Engine adjustments for a driver value in its own unit. Supply-chain disruption = lost output plus the same rise in material cost. */
  E.driverAdj = function (k, v) {
    v = num(v); const f = v / 100;
    switch (k) {
      case 'delay': return { delay: Math.max(0, Math.round(v)) };
      case 'rate': return { rate: f }; case 'infl': return { infl: f };
      case 'downtime': return { downtime: clamp(f, 0, 0.95) };
      case 'supply': return { downtime: clamp(f, 0, 0.95), material: f };
      default: return { [k]: f };
    }
  };
  E.mergeAdj = function (...list) { const o = {}; for (const a of list) for (const k in a) o[k] = k === 'delay' ? Math.max(o[k] || 0, a[k]) : (k === 'downtime' ? 1 - (1 - (o[k] || 0)) * (1 - a[k]) : (o[k] || 0) + a[k]); return o; };
  E.STRESS_DEFAULT = { sizes: { delay: 1, capex: 15, opex: 10, price: -10, volume: -15, utilization: -10, material: 15, energy: 20, rate: 2, fx: 10, infl: 2, downtime: 10, supply: 10, wc: 30 },
    combos: [{ id: 'build', drivers: ['delay', 'capex', 'rate'] }, { id: 'market', drivers: ['price', 'volume'] }, { id: 'costs', drivers: ['material', 'energy', 'infl', 'fx'] }, { id: 'ops', drivers: ['downtime', 'supply', 'wc'] }] };
  /** Each driver alone at its stress size, ranked by NPV loss; and each combined scenario. */
  E.stressTest = function (proj) {
    const p = E.normalize(proj); const ST = Object.assign({}, E.STRESS_DEFAULT, p.stress || {}); const sizes = Object.assign({}, E.STRESS_DEFAULT.sizes, ST.sizes || {});
    const base = E.compute(p).metrics; const tgt = base.dscrTarget;
    const run = adj => { const r = E.compute(p, adj); const mm = r.metrics; let gap = 0; try { gap = E.monthly(r).fundingGap; } catch (e) { gap = 0; }
      return { npv: mm.npv, dNpv: mm.npv - base.npv, irr: mm.irr.value, eirr: mm.hasLoan ? mm.equityIrr.value : null, minDSCR: mm.minDSCR, dscrFail: mm.hasLoan && mm.minDSCR != null && mm.minDSCR < tgt, gap }; };
    const single = Object.keys(E.RISK_DRIVERS).map(k => Object.assign({ k, size: sizes[k] }, run(E.driverAdj(k, sizes[k])))).sort((a, b) => a.dNpv - b.dNpv);
    const combos = (ST.combos || []).map(c => Object.assign({ id: c.id, name: c.name, drivers: c.drivers || [] }, run(E.mergeAdj(...(c.drivers || []).map(k => E.driverAdj(k, sizes[k]))))));
    return { base: { npv: base.npv, irr: base.irr.value }, single, combos, sizes };
  };

  /* ---------------- Monte Carlo: distributions, correlated sampling ---------------- */
  const erf = x => { const sg = x < 0 ? -1 : 1; x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return sg * y; };
  E.normCdf = z => 0.5 * (1 + erf(z / Math.SQRT2));
  /** Inverse standard normal CDF (Acklam), relative error below 1.2e-9. */
  E.normInv = function (p) {
    p = clamp(p, 1e-12, 1 - 1e-12);
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.3577518672690, -30.66479806614716, 2.506628277459239];
    const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    const pl = 0.02425;
    if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - pl) { const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    const q = p - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  };
  /** Cholesky factor of a correlation matrix; null if it is not a valid (positive definite) correlation structure. */
  E.cholesky = function (M) {
    const n = M.length, L = M.map(() => Array(n).fill(0));
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
      let s2 = M[i][j]; for (let k = 0; k < j; k++) s2 -= L[i][k] * L[j][k];
      if (i === j) { if (s2 <= 1e-10) return null; L[i][i] = Math.sqrt(s2); } else L[i][j] = s2 / L[j][j];
    }
    return L;
  };
  /** Quantile of a variable's distribution at probability u (values in the driver's unit). */
  E.distQuantile = function (d, u) {
    const a = num(d.a), b = num(d.b), m = num(d.m);
    switch (d.dist) {
      case 'uniform': return Math.min(a, b) + u * Math.abs(b - a);
      case 'normal': return m + Math.max(0, num(d.sd)) * E.normInv(u);
      case 'lognormal': { const med = 1 + m / 100, sg = Math.max(0, num(d.sd)); if (med <= 0) return -100; return (Math.exp(Math.log(med) + sg * E.normInv(u)) - 1) * 100; }
      case 'empirical': { const v = (Array.isArray(d.values) ? d.values : String(d.values || '').split(/[,;\s]+/)).map(Number).filter(Number.isFinite).sort((x, y) => x - y); if (!v.length) return 0; if (v.length === 1) return v[0];
        const pos = u * (v.length - 1), i = Math.floor(pos); return i >= v.length - 1 ? v[v.length - 1] : v[i] + (pos - i) * (v[i + 1] - v[i]); }
      default: { const lo = Math.min(a, m, b), hi = Math.max(a, m, b), md = clamp(m, lo, hi); if (hi - lo < 1e-12) return md; const c = (md - lo) / (hi - lo);
        return u < c ? lo + Math.sqrt(u * (hi - lo) * (md - lo)) : hi - Math.sqrt((1 - u) * (hi - lo) * (hi - md)); }
    }
  };
  /** Default simulation set-up; older projects' min/max ranges become triangular distributions centred on today's value. */
  E.riskVars = function (p) {
    const R = p.risk || {}; const out = {};
    for (const k of Object.keys(E.RISK_DRIVERS)) {
      const v = (R.vars || {})[k];
      if (v) out[k] = Object.assign({ on: false, dist: 'tri', a: 0, m: 0, b: 0, sd: '', values: '' }, v);
      else if (E.MC_VARS.includes(k) && Array.isArray(R[k])) out[k] = { on: true, dist: 'tri', a: num(R[k][0]), m: 0, b: num(R[k][1]), sd: '', values: '' };
      else out[k] = { on: false, dist: 'tri', a: 0, m: 0, b: 0, sd: '', values: '' };
    }
    return out;
  };
  /** Validate the set-up: returns {vars (enabled keys), L (Cholesky) or error}. */
  E.mcSetup = function (proj) {
    const p = E.normalize(proj); const V = E.riskVars(p); const keys = Object.keys(V).filter(k => V[k].on);
    const n = keys.length; const M = keys.map((_, i) => keys.map((__, j) => (i === j ? 1 : 0)));
    for (const c of (p.risk.corr || [])) { const i = keys.indexOf(c.a), j = keys.indexOf(c.b); const r = num(c.rho); if (i < 0 || j < 0 || i === j) continue; if (Math.abs(r) > 1) return { keys, V, error: 'range' }; M[i][j] = M[j][i] = r; }
    const L = n ? E.cholesky(M) : [];
    if (!L) return { keys, V, error: 'notPd' };
    for (const k of keys) { const d = V[k]; if (d.dist === 'empirical' && !String(d.values || '').split(/[,;\s]+/).map(Number).filter(Number.isFinite).length) return { keys, V, error: 'empirical', key: k }; }
    return { keys, V, L, M };
  };
  /** Run a batch of simulations; deterministic for a given seed and offset. Each run records the sampled driver values. */
  E.mcBatch = function (proj, risk, count, offset = 0) {
    const p = E.normalize(proj); if (risk) { p.risk = Object.assign({}, p.risk, risk); if (!risk.vars) { delete p.risk.vars; p.risk.vars = E.riskVars(p); } }
    const set = E.mcSetup(p); if (set.error) throw new Error('mc:' + set.error);
    const rnd = E.rng((num(p.risk.seed, 7) * 7919 + offset * 104729) >>> 0);
    const gauss = () => { let u = 0, v = 0; while (u === 0) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const out = []; const n = set.keys.length;
    for (let r = 0; r < count; r++) {
      const z = Array.from({ length: n }, gauss); const x = {}; const adjs = [];
      set.keys.forEach((k, i) => { let zi = 0; for (let j = 0; j <= i; j++) zi += set.L[i][j] * z[j]; const val = E.distQuantile(set.V[k], E.normCdf(zi)); x[k] = val; adjs.push(E.driverAdj(k, val)); });
      const m = E.compute(p, E.mergeAdj(...adjs)).metrics;
      out.push({ npv: m.npv, irr: m.irr.value, eirr: m.hasLoan ? m.equityIrr.value : null, dscr: m.hasLoan ? m.minDSCR : null, x, target: m.dscrTarget });
    }
    return out;
  };
  const ranks = arr => { const idx = arr.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]); const r = Array(arr.length); let i = 0;
    while (i < idx.length) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; const avg = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k][1]] = avg; i = j + 1; } return r; };
  const pearson = (x, y) => { const n = x.length; const mx = sum(x) / n, my = sum(y) / n; let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { const a = x[i] - mx, b = y[i] - my; sxy += a * b; sxx += a * a; syy += b * b; } return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0; };
  E.spearman = (x, y) => pearson(ranks(x), ranks(y));
  E.mcSummary = function (runs) {
    const npvs = runs.map(r => r.npv).sort((a, b) => a - b);
    const irrs = runs.map(r => r.irr).filter(v => v != null).sort((a, b) => a - b);
    const q = (arr, f) => arr.length ? arr[Math.min(arr.length - 1, Math.max(0, Math.round(f * (arr.length - 1))))] : null;
    const n = npvs.length;
    const mean = n ? sum(npvs) / n : null;
    const sd = n > 1 ? Math.sqrt(sum(npvs.map(v => (v - mean) * (v - mean))) / (n - 1)) : 0;
    const lo = npvs[0], hi = npvs[n - 1], bins = 24;
    const width = (hi - lo) / bins || 1;
    const hist = Array.from({ length: bins }, (_, i) => ({ from: lo + i * width, to: lo + (i + 1) * width, count: 0 }));
    for (const v of npvs) hist[Math.min(bins - 1, Math.floor((v - lo) / width))].count++;
    const ih = irrs.length ? (() => { const a = irrs[0], b = irrs[irrs.length - 1], w = (b - a) / 20 || 0.01; const h = Array.from({ length: 20 }, (_, i) => ({ from: a + i * w, to: a + (i + 1) * w, count: 0 })); for (const v of irrs) h[Math.min(19, Math.floor((v - a) / w))].count++; return h; })() : [];
    const dscrRuns = runs.filter(r => r.dscr != null);
    const probNeg = n ? npvs.filter(v => v < 0).length / n : null;
    const negs = npvs.filter(v => v < 0);
    // contributors: Spearman rank correlation of each sampled driver with NPV
    const keys = runs.length && runs[0].x ? Object.keys(runs[0].x) : [];
    const rhos = keys.map(k => ({ k, rho: E.spearman(runs.map(r => r.x[k]), runs.map(r => r.npv)) }));
    const s2 = sum(rhos.map(r => r.rho * r.rho)) || 1;
    const contributors = rhos.map(r => Object.assign(r, { share: r.rho * r.rho / s2 })).sort((a, b) => b.share - a.share);
    // convergence: running mean and probability of loss at ten checkpoints (in simulation order)
    const conv = []; let acc = 0, neg = 0; const step = Math.max(1, Math.floor(n / 10));
    runs.forEach((r, i) => { acc += r.npv; if (r.npv < 0) neg++; if ((i + 1) % step === 0 || i === n - 1) conv.push({ n: i + 1, mean: acc / (i + 1), probNeg: neg / (i + 1) }); });
    const half = conv[Math.floor(conv.length / 2)] || conv[0];
    return {
      n, mean, sd, p5: q(npvs, 0.05), p10: q(npvs, 0.10), p25: q(npvs, 0.25), p50: q(npvs, 0.5), p75: q(npvs, 0.75), p90: q(npvs, 0.9), p95: q(npvs, 0.95), min: lo, max: hi,
      probNeg, seMean: n > 1 ? sd / Math.sqrt(n) : null, seProb: n ? Math.sqrt(probNeg * (1 - probNeg) / n) : null,
      expLoss: n ? sum(negs.map(v => -v)) / n : null, condLoss: negs.length ? sum(negs) / negs.length : null,
      irrP10: q(irrs, 0.1), irrP50: q(irrs, 0.5), irrP90: q(irrs, 0.9), irrUndefined: n - irrs.length, irrHist: ih,
      dscrBelow1: dscrRuns.length ? dscrRuns.filter(r => r.dscr < 1).length / dscrRuns.length : null,
      dscrBelowTarget: dscrRuns.length ? dscrRuns.filter(r => r.dscr < r.target).length / dscrRuns.length : null,
      hist, contributors, conv, stable: half ? Math.abs(conv[conv.length - 1].probNeg - half.probNeg) < 0.01 && Math.abs(conv[conv.length - 1].mean - half.mean) <= Math.max(0.01 * Math.abs(conv[conv.length - 1].mean), 2 * (n > 1 ? sd / Math.sqrt(n) : 0)) : false
    };
  };

  /* ---------------- reverse feasibility: what it takes to reach a target ---------------- */
  E.REV_VARS = ['price', 'volume', 'utilization', 'capex', 'opex', 'material', 'rate', 'delay', 'grant'];
  E.meetsTarget = function (m, tg) {
    const v = num(tg.value);
    switch (tg.metric) {
      case 'irr': return m.irr.value != null && m.irr.value >= v / 100;
      case 'eirr': { const e = m.hasLoan ? m.equityIrr.value : m.irr.value; return e != null && e >= v / 100; }
      case 'payback': return m.paybackSimple != null && m.paybackSimple <= v;
      case 'dscr': return m.hasLoan ? m.minDSCR != null && m.minDSCR >= v : true;
      default: return m.npv >= v;
    }
  };
  /**
   * For each variable alone, the value at which the target is just met (others as planned). Favourable variables report the minimum
   * needed, adverse ones the maximum tolerated. status: ok | always (met across the whole range) | none (no value in the range meets it).
   */
  E.reverse = function (proj, target) {
    const p = E.normalize(proj); const tg = Object.assign({ metric: 'npv', value: 0 }, target || {});
    const base = E.compute(p); const m0 = base.metrics; const s = m0.steadyPeriod;
    const baseUtil = num(p.revenue.utilization); const fac = base.facilities || []; const debt = sum(fac.map(f => f.amount));
    const avgRate = debt > 0 ? sum(fac.map(f => f.amount * f.rate)) / debt : 0;
    const prices = base.products.map(q => q.price0);
    const meets = adjOrProj => { const r = adjOrProj.proj ? E.compute(adjOrProj.proj) : E.compute(p, adjOrProj); return E.meetsTarget(r.metrics, tg); };
    const defs = {
      price: { lo: -0.9, hi: 3, fav: true }, volume: { lo: -0.9, hi: 0, fav: true }, utilization: { lo: -0.95, hi: baseUtil > 0 ? 100 / baseUtil - 1 : 0, fav: true },
      capex: { lo: -0.9, hi: 5, fav: false }, opex: { lo: -0.9, hi: 5, fav: false }, material: { lo: -0.9, hi: 10, fav: false },
      rate: { lo: -avgRate, hi: 0.3, fav: false, needLoan: true }, delay: { lo: 0, hi: 10, fav: false, int: true },
      grant: { lo: 0, hi: Math.max(0, m0.initialInvestment), fav: true, proj: true }
    };
    const evalAt = (k, x) => {
      if (k === 'grant') { const q = JSON.parse(JSON.stringify(p)); q.fin.grant = x; return meets({ proj: q }); }
      return meets({ [k]: k === 'delay' ? Math.round(x) : x });
    };
    const out = {};
    for (const k of E.REV_VARS) {
      const d = defs[k];
      if (d.needLoan && !(debt > 0)) { out[k] = { status: 'noLoan' }; continue; }
      if (k === 'material' && !base.opexLines.some(l => l.key === 'raw' || (l.src && l.src.startsWith('tech:m')) || (l.type === 'variable' && l.basis === 'perUnit' && l.key !== 'transport'))) { out[k] = { status: 'noMaterial' }; continue; }
      const fLo = evalAt(k, d.lo), fHi = evalAt(k, d.hi);
      if (fLo && fHi) { out[k] = { status: 'always', lo: d.lo, hi: d.hi }; continue; }
      if (!fLo && !fHi) { out[k] = { status: 'none', lo: d.lo, hi: d.hi }; continue; }
      let a = d.lo, b = d.hi, fa = fLo;
      if (d.int) { let x = d.lo; const okAt = []; for (let y = d.lo; y <= d.hi; y++) okAt.push(evalAt(k, y)); const last = okAt.lastIndexOf(true); out[k] = { status: 'ok', x: last >= 0 ? last : 0, now: 0 }; void x; continue; }
      for (let i = 0; i < 40 && Math.abs(b - a) > (k === 'grant' ? 1 : 1e-6); i++) { const mid = (a + b) / 2; const fm = evalAt(k, mid); if (fm === fa) { a = mid; } else b = mid; }
      const x = fa ? a : b;  // boundary value that still meets the target
      out[k] = { status: 'ok', x: k === 'grant' ? (fa ? a : b) : x, met: E.meetsTarget(m0, tg) };
    }
    // absolute values for display
    const R = base.rows;
    const ctx = { prices, baseUtil, fixedInvestment: m0.fixedInvestment, opex: R.opexTotal[s], avgRate, revenue: R.salesRevenue[s], metNow: E.meetsTarget(m0, tg) };
    return { target: tg, ctx, res: out };
  };

  /* ---------------- two-variable sensitivity grid ---------------- */
  E.GRID_PAIRS = { priceVolume: ['price', 'volume'], capexOpex: ['capex', 'opex'], rateDebt: ['rate', 'debt'], delayCapex: ['delay', 'capex'], materialPrice: ['material', 'price'] };
  E.GRID_STEPS = { pct: [-30, -20, -10, 0, 10, 20, 30], rate: [-2, -1, 0, 1, 2, 3, 4], debt: [0, 20, 40, 50, 60, 70, 80], delay: [0, 1, 2, 3] };
  E.gridSteps = k => k === 'rate' ? E.GRID_STEPS.rate : k === 'debt' ? E.GRID_STEPS.debt : k === 'delay' ? E.GRID_STEPS.delay : E.GRID_STEPS.pct;
  /** Metric value and band for every combination. Bands use the same thresholds as the decision rules. */
  E.grid2 = function (proj, pair, metric) {
    const p = E.normalize(proj); const [vx, vy] = E.GRID_PAIRS[pair] || E.GRID_PAIRS.priceVolume;
    const xs = E.gridSteps(vx), ys = E.gridSteps(vy);
    const projFor = (adj, debt) => { if (debt == null) return [p, adj]; const q = JSON.parse(JSON.stringify(p)); q.fin.loanMode = 'pct'; q.fin.equityPct = clamp(100 - debt, 0, 100); if (!q.fin.facilities.length) q.fin.facilities = [E.newFacility({ share: 100 })]; return [q, adj]; };
    const adjOf = (k, v) => k === 'debt' ? {} : k === 'delay' ? { delay: v } : { [k]: v / 100 };
    const cells = ys.map(yv => xs.map(xv => {
      const adj = E.mergeAdj(adjOf(vx, xv), adjOf(vy, yv)); const debt = vx === 'debt' ? xv : vy === 'debt' ? yv : null;
      const [q, a] = projFor(adj, debt); const m = E.compute(q, a).metrics; let val = null, band = 'bad';
      if (metric === 'irr') { val = m.irr.value; band = val == null || val < m.discountRate ? 'bad' : val < m.discountRate + 0.02 ? 'mid' : 'good'; }
      else if (metric === 'eirr') { val = m.hasLoan ? m.equityIrr.value : m.irr.value; const req = m.hasLoan ? m.equityReturn : m.discountRate; band = val == null || val < req ? 'bad' : val < req + 0.02 ? 'mid' : 'good'; }
      else if (metric === 'dscr') { val = m.hasLoan ? m.minDSCR : null; band = val == null ? 'na' : val < 1 ? 'bad' : val < m.dscrTarget ? 'mid' : 'good'; }
      else { val = m.npv; band = val < 0 ? 'bad' : val < 0.05 * m.initialInvestment ? 'mid' : 'good'; }
      return { x: xv, y: yv, val, band };
    }));
    return { vx, vy, xs, ys, metric, cells };
  };

})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Liquidity: monthly cash view.
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  /* ---------------- monthly liquidity (construction + first operating months) ---------------- */
  E.monthly = function (res) {
    const p = res.project, K = p.capex, R = res.rows, m = res.metrics;
    const L = p.liquidity || {};
    const opMonths = clamp(Math.round(num(L.months, 24)), 6, 60);
    const totalMonths = Math.min(res.C * 12 + opMonths, res.N * 12);
    const w = (L.seasonality || []).map(x => Math.max(0, num(x, 100)));
    const ws = sum(w) || 12;
    const recvLag = Math.max(0, num(K.recvDays)) / 30.4, payLag = Math.max(0, num(K.payDays)) / 30.4, invDays = Math.max(0, num(K.invDays));
    const lagged = (arr, lag, mIdx) => { const k = Math.floor(lag), f = lag - k; const a1 = mIdx - k, a2 = mIdx - k - 1; return (a1 >= 0 ? arr[a1] * (1 - f) : 0) + (a2 >= 0 ? arr[a2] * f : 0); };
    const rev = [], varc = [], fixNonSal = [], sal = [], capexM = [], months = [];
    for (let mi = 0; mi < totalMonths; mi++) {
      const t = Math.floor(mi / 12), mo = mi % 12;
      const op = res.isOp[t];
      const share = op ? w[mo] / ws : 1 / 12;
      months.push({ t, mo, op, label: 'Y' + t + '-M' + (mo + 1) });
      rev.push(op ? R.revenue[t] * share : 0);
      varc.push(op ? R.variableCost[t] * share : 0);
      sal.push(op ? R.salaryCost[t] / 12 : 0);
      fixNonSal.push(op ? (R.fixedCost[t] - R.salaryCost[t]) / 12 : 0);
      capexM.push(R.capex[t] / 12);
    }
    /* One schedule, two views: monthly figures are the annual model spread over months, so every year's monthly totals
       equal the annual model. Payment terms (days) only shape the path of working capital inside a year; the year-end
       working capital always equals the annual model's level. */
    const ebitdaM = [], rawWC = [];
    let invLevelPrev = 0, raw = 0;
    for (let mi = 0; mi < totalMonths; mi++) {
      const { t, mo, op } = months[mi];
      const e1 = rev[mi] - varc[mi] - sal[mi] - fixNonSal[mi];
      const collections = lagged(rev, recvLag, mi);
      const payments = lagged(varc, payLag, mi) + lagged(fixNonSal, payLag, mi) + sal[mi];
      let inventory = 0;
      if (op && mo === 0) { const lvl = R.variableCost[t] * invDays / 365; inventory = lvl - invLevelPrev; invLevelPrev = lvl; }
      raw += e1 - (collections - payments - inventory);   // cash tied up under the payment-term profile
      ebitdaM.push(e1); rawWC.push(raw);
    }
    const wcEnd = res.periods.map(t => R.wcLevel[t] - (R.wcRecovery[t] || 0));
    const wcM = [];
    for (let mi = 0; mi < totalMonths; mi++) {
      const { t, mo } = months[mi];
      const start = t > 0 ? wcEnd[t - 1] : 0, end = wcEnd[t];
      const r0 = t > 0 ? rawWC[t * 12 - 1] : 0, r1 = rawWC[Math.min(totalMonths - 1, t * 12 + 11)];
      let g = (mo + 1) / 12;
      if (Math.abs(r1 - r0) > 1e-6 * (Math.abs(end - start) + 1)) g = (rawWC[mi] - r0) / (r1 - r0);
      wcM.push(start + (end - start) * (mo === 11 ? 1 : g));
    }
    const rows = [];
    let cumPre = 0, cumBal = 0, peak = 0, minBal = Infinity, minAt = null, firstPosOp = null, wcFunded = 0;
    const plannedFixed = m.initialInvestment - Math.max(0, m.initialWC);
    for (let mi = 0; mi < totalMonths; mi++) {
      const { t, mo, op } = months[mi];
      const wcChange = wcM[mi] - (mi > 0 ? wcM[mi - 1] : 0);
      const tax = mo === 11 ? R.tax[t] : 0;
      const operating = ebitdaM[mi] - wcChange - tax;
      const capexOut = capexM[mi] + (mo === 11 && R.decommission ? R.decommission[t] : 0);   // decommissioning paid at the end of the final year
      const pre = operating - capexOut;
      // planned funding: equity + loans + grant follow the capital spending; the initial working capital is funded as it builds up
      let funding = m.fixedInvestment > 0 && t < res.opStart ? capexOut / m.fixedInvestment * plannedFixed : 0;
      if (wcChange > 0 && wcFunded < m.initialWC) { const f2 = Math.min(wcChange, m.initialWC - wcFunded); funding += f2; wcFunded += f2; }
      const debt = (R.interestPaid[t] + R.principal[t]) / 12;
      cumPre += pre; cumBal += pre + funding - debt;
      peak = Math.min(peak, cumPre);
      if (cumBal < minBal - 1e-9) { minBal = cumBal; minAt = mi; }
      if (op && firstPosOp == null && operating > 0) firstPosOp = mi;
      rows.push({ label: months[mi].label, t, mo, op, revenue: rev[mi], costs: varc[mi] + sal[mi] + fixNonSal[mi], ebitda: ebitdaM[mi], wcChange, tax, operating, capex: capexOut, pre, funding, debt, cumPre, balance: cumBal });
    }
    if (minBal > -1e-6) { minBal = Math.max(0, minBal); }
    return { rows, peakFunding: -peak, minBalance: minBal, minAt: minAt != null ? rows[minAt].label : null, fundingGap: Math.max(0, -minBal),
      firstPositiveMonth: firstPosOp != null ? rows[firstPosOp].label : null, opMonths, recvDays: num(K.recvDays), payDays: num(K.payDays), invDays };
  };

})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Validation of inputs.
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  /* ---------------- validation ---------------- */
  E.validate = function (proj) {
    const p = E.normalize(proj);
    const errors = [], warnings = [];
    const e = (path, k, x) => errors.push({ path, k, x });
    const w = (path, k, x) => warnings.push({ path, k, x });
    const I = p.info, K = p.capex, R = p.revenue, F = p.fin;
    const pctFields = [['revenue.utilization', R.utilization], ['capex.contingencyPct', K.contingencyPct], ['fin.equityPct', F.equityPct], ['impact.omaniPct', p.impact.omaniPct],
      ['impact.localProcPct', p.impact.localProcPct], ['capex.landResidualPct', K.landResidualPct], ['capex.residualPct', K.residualPct], ['fin.taxRate', F.taxRate],
      ['staff.omaniEmployerPct', p.staff.omaniEmployerPct], ['staff.expatEmployerPct', p.staff.expatEmployerPct], ['staff.otherBenefitsPct', p.staff.otherBenefitsPct]];
    for (const [path, v] of pctFields) if (num(v) < 0 || num(v) > 100) e(path, 'v_pctRange');
    (R.ramp || []).forEach((v, i) => { if (num(v) < 0 || num(v) > 100) e('revenue.ramp', 'v_rampRange', { i: i + 1 }); });
    for (const f of ['land', 'building', 'equipment', 'installation', 'infrastructure', 'engineering', 'licenses', 'preOperating', 'wcAmount', 'recvDays', 'invDays', 'payDays']) if (num(K[f]) < 0) e('capex.' + f, 'v_neg');
    R.products.forEach((q, i) => {
      const b = 'revenue.products.' + i + '.';
      if (num(q.capacity) <= 0) e(b + 'capacity', 'v_capacity');
      if (num(q.price) < 0) e(b + 'price', 'v_neg');
      if (num(q.salesShare) < 0 || num(q.salesShare) > 100) e(b + 'salesShare', 'v_pctRange');
      if (num(q.exportShare) < 0 || num(q.exportShare) > 100) e(b + 'exportShare', 'v_pctRange');
      if (num(q.salesShare) >= 100) w(b + 'salesShare', 'w_allSold');
    });
    const costUpCase = p.simple && p.simple.kind === 'saving' && E.simpleCostUp && E.simpleCostUp(p.simple) > 0;   // a change that only adds cost: analysed as a pure cost
    if (!costUpCase && R.products.every(q => num(q.price) === 0) && num(R.otherRevenue) === 0) e('revenue.products.0.price', 'v_noRevenue');
    if (num(R.otherRevenue) < 0) e('revenue.otherRevenue', 'v_neg');
    if (R.products.length > 1 && new Set(R.products.map(q => q.unit)).size > 1 && p.opex.lines.some(l => l.basis === 'perUnit' && (!l.product || l.product === 'all') && num(l.amount) > 0)) e('opex.lines', 'w_mixedUnits');
    if (num(F.grant) < 0) e('fin.grant', 'v_neg');
    if (!(num(I.operatingYears) >= 1 && num(I.operatingYears) <= 50)) e('info.operatingYears', 'v_opYears');
    if (!(num(I.constructionYears) >= 1 && num(I.constructionYears) <= 10)) e('info.constructionYears', 'v_conYears');
    if (Array.isArray(K.capexPhasing) && K.capexPhasing.length === Math.round(num(I.constructionYears))) {
      if (K.capexPhasing.some(x => num(x) < 0)) e('capex.capexPhasing', 'v_neg');
      else if (Math.abs(K.capexPhasing.reduce((s, x) => s + num(x), 0) - 100) > 0.5) w('capex.capexPhasing', 'w_phasing');
    }
    (R.products || []).forEach((q, i) => { if (q.util !== '' && q.util != null && !(num(q.util) >= 0 && num(q.util) <= 100)) e('revenue.products.' + i + '.util', 'v_pct'); });
    if (num(I.operatingDays) < 0 || num(I.operatingDays) > 366) e('info.operatingDays', 'v_days');
    for (const f of ['buildingLife', 'infraLife', 'equipmentLife', 'amortYears']) if (num(K[f]) < 1 || num(K[f]) > 100) e('capex.' + f, 'v_life');
    if (num(F.discountRate) <= -100 || num(F.discountRate) > 100) e('fin.discountRate', 'v_rateRange');
    F.facilities.forEach((f, i) => {
      const b = 'fin.facilities.' + i + '.';
      if (num(f.rate) < 0 || num(f.rate) > 50) e(b + 'rate', 'v_rateRange');
      if (num(f.repaymentYears) < 1) e(b + 'repaymentYears', 'v_repay');
      if (num(f.graceYears) < 0) e(b + 'graceYears', 'v_neg');
      if (num(f.amount) < 0 || num(f.share) < 0) e(b + (F.loanMode === 'amount' ? 'amount' : 'share'), 'v_neg');
      if (f.capitalizeIDC && num(I.constructionYears) < 2) w(b + 'capitalizeIDC', 'w_idcShort');
      if (f.type && f.type !== 'conventional') w(b + 'type', 'w_islamicTax');
    });
    (p.opex.lines || []).forEach(l => { if (num(l.amount) < 0) e('opex.' + l.id, 'v_neg'); if (l.basis === 'pctRevenue' && num(l.amount) > 100) e('opex.' + l.id, 'v_pctRange'); });
    (p.staff.rows || []).forEach((r, i) => { if (num(r.count) < 0 || num(r.monthlySalary) < 0) e('staff.rows.' + i, 'v_neg'); });
    if (p.staff.enabled && !p.staff.rows.length) w('staff.rows', 'w_staffEmpty');

    if (num(K.contingencyPct) > 30) w('capex.contingencyPct', 'w_contHigh');
    if (num(K.contingencyPct) === 0) w('capex.contingencyPct', 'w_contZero');
    if ((K.wcMode === 'amount' ? num(K.wcAmount) : K.wcMode === 'days' ? num(K.recvDays) + num(K.invDays) : num(K.wcPct)) === 0) w('capex.wcPct', 'w_wcZero');
    const r0 = num((F.facilities[0] || {}).rate, 7);
    if (num(F.discountRate) < r0 * (1 - num(F.taxRate) / 100) && num(F.equityPct) < 100) w('fin.discountRate', 'w_discLow');
    if (num(R.priceEsc) > 10 || num(p.opex.costEsc) > 10) w('revenue.priceEsc', 'w_escHigh');
    if (num(R.priceEsc) > num(p.opex.costEsc) + 2) w('revenue.priceEsc', 'w_escGap');
    if ((R.ramp || []).length >= num(I.operatingYears)) w('revenue.ramp', 'w_rampLong');
    (R.ramp || []).forEach((v, i) => { if (num(v) > num(R.utilization)) w('revenue.ramp', 'w_rampAbove', { i: i + 1 }); });
    if (num(I.operatingDays) > 0 && num(I.operatingDays) < 100) w('info.operatingDays', 'w_daysLow');
    if (num(K.equipmentLife) > 30) w('capex.equipmentLife', 'w_lifeLong');
    if (num(F.taxRate) !== 15 && num(F.taxRate) !== 3) w('fin.taxRate', 'w_taxNonStd');
    let res = null;
    try { res = E.compute(p); } catch (err) { e('general', 'v_compute', { m: String(err) }); }
    if (res) {
      const m = res.metrics;
      if (m.loanCapped) e('fin.facilities', 'v_loanTooBig');
      const maxRepay = Math.max(0, ...F.facilities.map(f => num(f.graceYears) + num(f.repaymentYears)));
      if (m.hasLoan && maxRepay > num(I.operatingYears)) w('fin.facilities', 'w_repayLong');
      if (m.grant > m.initialInvestment) e('fin.grant', 'v_grantBig');
      const s = m.steadyPeriod;
      if (m.breakEven.contribution <= 0 && res.rows.salesRevenue[s] > 0) w('revenue.products.0.price', 'w_priceBelowVc');
      if (res.rows.revenue[s] > 0 && res.rows.opexTotal[s] / res.rows.revenue[s] < 0.2) w('opex.lines', 'w_opexLow');
      if (m.fixedInvestment === 0) w('capex.building', 'w_noCapex');
      if (m.initialWC < 0) w('capex.payDays', 'w_wcNeg');
    }
    // a 'stated' problem uses only what it states: no warnings about the plant-model assumptions it does not make
    if (proj.simple && proj.simple.basis === 'stated') { const skip = ['w_allSold', 'w_contZero', 'w_wcZero', 'w_taxNonStd', 'w_opexLow', 'w_noStaff', 'w_noLand', 'w_landZero'];
      return { errors, warnings: warnings.filter(w => !skip.includes(w.k)), ok: errors.length === 0 }; }
    return { errors, warnings, ok: errors.length === 0 };
  };


  /**
   * Clean untrusted project data (imports, storage, cloud) before it is used: drops keys that could alter object
   * prototypes, functions and non-finite numbers; caps nesting, array length and string length. Returns a fresh copy.
   */
  E.SANITIZE_LIMITS = { depth: 14, array: 2000, string: 20000, keys: 400 };
  E.sanitizeData = function (x, lim = E.SANITIZE_LIMITS, depth = 0) {
    if (x === null) return null;
    const t = typeof x;
    if (t === 'string') return x.length > lim.string ? x.slice(0, lim.string) : x;
    if (t === 'number') return Number.isFinite(x) ? x : null;
    if (t === 'boolean') return x;
    if (t !== 'object' || depth >= lim.depth) return undefined;
    if (Array.isArray(x)) return x.slice(0, lim.array).map(v => E.sanitizeData(v, lim, depth + 1)).filter(v => v !== undefined);
    const out = {}; let n = 0;
    for (const k of Object.keys(x)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      if (++n > lim.keys) break;
      const v = E.sanitizeData(x[k], lim, depth + 1); if (v !== undefined) out[k] = v;
    }
    return out;
  };
  /** True when an object looks like a saved project (minimum structure before normalising). */
  E.looksLikeProject = p => !!(p && typeof p === 'object' && !Array.isArray(p) && p.info && typeof p.info === 'object' && !Array.isArray(p.info));
})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: Starters: quick estimate, sector templates and the fictional sample project.
 * Part of window.OFCEngine; loaded after 01_core.js. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, pct, sum, zeros, hasV } = E._util; const P = E._p;
  /* ---------------- quick estimate ---------------- */
  E.QUICK_DEFAULTS = { constructionYears: 1, landShare: 10, assetLife: 10, wcMonths: 2, varShare: 50, discountRate: 10, taxRate: 15, priceEsc: 0, costEsc: 0, firstYearPct: 100 };
  E.fromQuick = function (q, base) {
    const est = Object.assign({}, E.QUICK_DEFAULTS, q.est || {});
    const p = E.normalize(base || null);
    if (!base) p.id = E.uid();
    p.mode = 'quick';
    p.info = Object.assign(p.info, { name: q.name || p.info.name, sector: q.sector || 'other', governorate: q.governorate || 'muscat', projectType: q.projectType || 'new',
      capacity: 1, capacityUnit: 'yearOutput', constructionYears: est.constructionYears, operatingYears: num(q.years, 10) });
    const inv = Math.max(0, num(q.investment));
    const landV = inv * num(est.landShare) / 100;
    p.capex = Object.assign(p.capex, { land: landV, building: 0, equipment: inv - landV, installation: 0, infrastructure: 0, engineering: 0, licenses: 0,
      preOperating: 0, contingencyPct: 0, wcMode: 'amount', wcAmount: Math.max(0, num(q.costs)) * num(est.wcMonths) / 12, equipmentLife: num(est.assetLife, 10),
      replaceEquipment: false, residualMode: 'book', landResidualPct: 100, taxEquipPool: 'pool3' });
    p.revenue = Object.assign(p.revenue, { utilization: 100, ramp: num(est.firstYearPct) < 100 ? [num(est.firstYearPct)] : [], priceEsc: num(est.priceEsc), otherRevenue: 0,
      products: [E.newProduct({ id: 'pr1', unit: 'yearOutput', capacity: 1, price: Math.max(0, num(q.revenue)), salesShare: 100, exportShare: num(q.exportShare, 0) })] });
    const costs = Math.max(0, num(q.costs)), vs = clamp(num(est.varShare), 0, 100) / 100;
    p.opex = { costEsc: num(est.costEsc), lines: [
      { id: 'qVar', key: 'otherVariable', name: '', type: 'variable', basis: 'annual', amount: costs * vs },
      { id: 'qFix', key: 'otherFixed', name: '', type: 'fixed', basis: 'annual', amount: costs * (1 - vs) }
    ] };
    p.fin = Object.assign(p.fin, { loanMode: 'pct', equityPct: 100, grant: 0, taxRate: num(est.taxRate), discountRate: num(est.discountRate), equityReturn: num(est.discountRate), deprMethod: 'SL', taxDeprMode: 'book' });
    p.quick = { name: q.name, sector: q.sector, governorate: q.governorate, projectType: q.projectType, investment: inv, revenue: num(q.revenue), costs, years: num(q.years, 10), exportShare: num(q.exportShare, 0), est };
    p.estimated = Object.keys(E.QUICK_DEFAULTS).filter(k => !(q.userSet || []).includes(k));
    p.reliability = { capex: 'estimate', revenue: 'estimate', opex: 'estimate', fin: 'estimate' };
    return p;
  };

  /* ---------------- sector starter templates (structure only — amounts left for the user) ---------------- */
  const L = (key, type, basis, en, ar, extra) => Object.assign({ key, type, basis, en, ar }, extra || {});
  E.TEMPLATES = {
    cafe: { sector: 'tourism', unit: 'seats', capacityHint: 'covers', utilization: 60, ramp: [40, 50], replace: true, lines: [
      L('raw', 'variable', 'perUnit', 'Food & beverage ingredients', 'مكونات الطعام والمشروبات'), L('utilities', 'fixed', 'annual', 'Electricity, water & gas', 'الكهرباء والماء والغاز'),
      L('salaries', 'fixed', 'annual', 'Staff salaries & benefits', 'رواتب ومزايا الموظفين'), L('rent', 'fixed', 'annual', 'Shop rent', 'إيجار المحل'),
      L('marketing', 'variable', 'pctRevenue', 'Marketing & delivery-app commissions', 'التسويق وعمولات تطبيقات التوصيل'), L('maintenance', 'fixed', 'annual', 'Equipment maintenance', 'صيانة المعدات'),
      L('otherVariable', 'variable', 'perUnit', 'Packaging & disposables', 'التغليف والمستهلكات'), L('insurance', 'fixed', 'annual', 'Insurance', 'التأمين'), L('admin', 'fixed', 'annual', 'Licences, POS & admin', 'الرخص ونقاط البيع والإدارة')] },
    workshop: { sector: 'manufacturing', unit: 'units', utilization: 75, ramp: [50, 65], replace: true, lines: [
      L('raw', 'variable', 'perUnit', 'Raw materials', 'المواد الخام'), L('utilities', 'variable', 'perUnit', 'Power & water per unit', 'الطاقة والمياه لكل وحدة'),
      L('salaries', 'fixed', 'annual', 'Salaries & benefits', 'الرواتب والمزايا'), L('maintenance', 'fixed', 'annual', 'Machine maintenance', 'صيانة الآلات'),
      L('transport', 'variable', 'perUnit', 'Delivery & logistics', 'التوصيل والخدمات اللوجستية'), L('marketing', 'variable', 'pctRevenue', 'Sales & marketing', 'المبيعات والتسويق'),
      L('insurance', 'fixed', 'annual', 'Insurance', 'التأمين'), L('admin', 'fixed', 'annual', 'Administration', 'المصاريف الإدارية'), L('rent', 'fixed', 'annual', 'Plot / factory rent', 'إيجار الأرض / المصنع')] },
    farm: { sector: 'agriculture', unit: 'tonnes', utilization: 80, ramp: [40, 70], replace: true, lines: [
      L('raw', 'variable', 'perUnit', 'Seeds, seedlings & fertiliser', 'البذور والشتلات والأسمدة'), L('utilities', 'variable', 'perUnit', 'Irrigation water & energy', 'مياه الري والطاقة'),
      L('salaries', 'fixed', 'annual', 'Farm labour', 'العمالة الزراعية'), L('maintenance', 'fixed', 'annual', 'Equipment & greenhouse maintenance', 'صيانة المعدات والبيوت المحمية'),
      L('transport', 'variable', 'perUnit', 'Harvest transport & cold chain', 'نقل المحصول وسلسلة التبريد'), L('otherVariable', 'variable', 'perUnit', 'Packaging', 'التعبئة والتغليف'),
      L('insurance', 'fixed', 'annual', 'Insurance', 'التأمين'), L('rent', 'fixed', 'annual', 'Land lease', 'إيجار الأرض')] },
    fishfarm: { sector: 'fisheries', unit: 'tonnes', utilization: 80, ramp: [30, 60], replace: true, lines: [
      L('raw', 'variable', 'perUnit', 'Fish feed', 'أعلاف الأسماك'), L('otherVariable', 'variable', 'perUnit', 'Fingerlings', 'الإصبعيات'),
      L('utilities', 'variable', 'perUnit', 'Energy (pumps, aeration)', 'الطاقة (المضخات والتهوية)'), L('salaries', 'fixed', 'annual', 'Salaries & benefits', 'الرواتب والمزايا'),
      L('maintenance', 'fixed', 'annual', 'Cage / tank maintenance', 'صيانة الأقفاص / الأحواض'), L('transport', 'variable', 'perUnit', 'Processing & cold transport', 'المعالجة والنقل المبرد'),
      L('insurance', 'fixed', 'annual', 'Stock & asset insurance', 'تأمين المخزون والأصول'), L('admin', 'fixed', 'annual', 'Veterinary, testing & admin', 'الخدمات البيطرية والفحوصات والإدارة')] },
    hotel: { sector: 'tourism', unit: 'rooms', utilization: 65, ramp: [40, 55], replace: true, lines: [
      L('salaries', 'fixed', 'annual', 'Staff salaries & benefits', 'رواتب ومزايا الموظفين'), L('utilities', 'fixed', 'annual', 'Utilities', 'المرافق'),
      L('otherVariable', 'variable', 'perUnit', 'Room supplies & laundry', 'مستلزمات الغرف والغسيل'), L('marketing', 'variable', 'pctRevenue', 'Booking-platform commissions', 'عمولات منصات الحجز'),
      L('maintenance', 'fixed', 'annual', 'Repairs & maintenance', 'الإصلاح والصيانة'), L('insurance', 'fixed', 'annual', 'Insurance', 'التأمين'),
      L('admin', 'fixed', 'annual', 'Licences & administration', 'الرخص والإدارة'), L('otherFixed', 'fixed', 'annual', 'Technology & reservation system', 'التقنية ونظام الحجز')] },
    retail: { sector: 'retail', unit: 'customers', utilization: 70, ramp: [50, 60], replace: false, lines: [
      L('raw', 'variable', 'pctRevenue', 'Cost of goods sold (% of sales)', 'تكلفة البضاعة المباعة (% من المبيعات)'), L('salaries', 'fixed', 'annual', 'Staff salaries & benefits', 'رواتب ومزايا الموظفين'),
      L('rent', 'fixed', 'annual', 'Shop rent', 'إيجار المحل'), L('utilities', 'fixed', 'annual', 'Utilities', 'المرافق'), L('marketing', 'variable', 'pctRevenue', 'Marketing', 'التسويق'),
      L('otherVariable', 'variable', 'pctRevenue', 'Card & payment fees', 'رسوم البطاقات والدفع'), L('insurance', 'fixed', 'annual', 'Insurance', 'التأمين'), L('admin', 'fixed', 'annual', 'Administration', 'المصاريف الإدارية')] },
    logistics: { sector: 'logistics', unit: 'hours', utilization: 70, ramp: [50, 65], replace: true, lines: [
      L('utilities', 'variable', 'perUnit', 'Fuel', 'الوقود'), L('salaries', 'fixed', 'annual', 'Drivers & staff', 'السائقون والموظفون'), L('maintenance', 'variable', 'perUnit', 'Vehicle maintenance & tyres', 'صيانة المركبات والإطارات'),
      L('insurance', 'fixed', 'annual', 'Vehicle insurance', 'تأمين المركبات'), L('admin', 'fixed', 'annual', 'Registration, tolls & admin', 'التسجيل والرسوم والإدارة'), L('rent', 'fixed', 'annual', 'Yard / warehouse rent', 'إيجار الساحة / المستودع'),
      L('marketing', 'variable', 'pctRevenue', 'Sales & marketing', 'المبيعات والتسويق')] },
    solar: { sector: 'energy', unit: 'mwh', utilization: 100, ramp: [], replace: false, lines: [
      L('maintenance', 'fixed', 'annual', 'Operations & maintenance contract', 'عقد التشغيل والصيانة'), L('insurance', 'fixed', 'annual', 'Insurance', 'التأمين'),
      L('rent', 'fixed', 'annual', 'Land lease', 'إيجار الأرض'), L('salaries', 'fixed', 'annual', 'Site staff', 'موظفو الموقع'), L('admin', 'fixed', 'annual', 'Grid, metering & admin', 'الشبكة والقياس والإدارة')] },
    clinic: { sector: 'health', unit: 'customers', utilization: 65, ramp: [40, 55], replace: true, lines: [
      L('salaries', 'fixed', 'annual', 'Doctors, nurses & staff', 'الأطباء والممرضون والموظفون'), L('raw', 'variable', 'perUnit', 'Medical consumables per visit', 'المستهلكات الطبية لكل زيارة'),
      L('rent', 'fixed', 'annual', 'Premises rent', 'إيجار المقر'), L('utilities', 'fixed', 'annual', 'Utilities', 'المرافق'), L('maintenance', 'fixed', 'annual', 'Equipment maintenance', 'صيانة المعدات'),
      L('insurance', 'fixed', 'annual', 'Malpractice & asset insurance', 'تأمين المسؤولية والأصول'), L('marketing', 'variable', 'pctRevenue', 'Marketing & insurer fees', 'التسويق ورسوم شركات التأمين'), L('admin', 'fixed', 'annual', 'Licensing & administration', 'الترخيص والإدارة')] },
    services: { sector: 'ict', unit: 'hours', utilization: 70, ramp: [45, 60], replace: true, lines: [
      L('salaries', 'fixed', 'annual', 'Team salaries & benefits', 'رواتب ومزايا الفريق'), L('otherFixed', 'fixed', 'annual', 'Software, cloud & subscriptions', 'البرمجيات والخدمات السحابية والاشتراكات'),
      L('rent', 'fixed', 'annual', 'Office rent', 'إيجار المكتب'), L('marketing', 'variable', 'pctRevenue', 'Sales & marketing', 'المبيعات والتسويق'),
      L('otherVariable', 'variable', 'perUnit', 'Subcontractors per billable hour', 'المقاولون من الباطن لكل ساعة'), L('insurance', 'fixed', 'annual', 'Insurance', 'التأمين'), L('admin', 'fixed', 'annual', 'Administration', 'المصاريف الإدارية')] },
    training: { sector: 'education', unit: 'seats', utilization: 70, ramp: [45, 60], replace: true, lines: [
      L('salaries', 'fixed', 'annual', 'Trainers & staff', 'المدربون والموظفون'), L('raw', 'variable', 'perUnit', 'Course materials per seat', 'المواد التدريبية لكل مقعد'),
      L('rent', 'fixed', 'annual', 'Premises rent', 'إيجار المقر'), L('utilities', 'fixed', 'annual', 'Utilities', 'المرافق'), L('marketing', 'variable', 'pctRevenue', 'Marketing', 'التسويق'),
      L('otherFixed', 'fixed', 'annual', 'Accreditation & licences', 'الاعتماد والتراخيص'), L('insurance', 'fixed', 'annual', 'Insurance', 'التأمين')] }
  };
  E.applyTemplate = function (proj, key, lang) {
    const tpl = E.TEMPLATES[key]; if (!tpl) return proj;
    const p = E.normalize(proj);
    p.template = key;
    p.info.sector = tpl.sector;
    p.revenue.products[0].unit = tpl.unit;
    p.revenue.utilization = tpl.utilization; p.revenue.ramp = tpl.ramp.slice();
    p.capex.replaceEquipment = tpl.replace;
    p.opex.lines = tpl.lines.map((l, i) => ({ id: 't' + i + '_' + l.key, key: l.key, custom: true, name: lang === 'ar' ? l.ar : l.en, type: l.type, basis: l.basis, amount: 0, product: 'all' }));
    return p;
  };

  /* ---------------- fictional sample ---------------- */
  E.sampleProject = function () {
    const p = E.defaultProject();
    p.sample = true;
    p.info = Object.assign(p.info, {
      name: 'FICTIONAL SAMPLE — Al Waha Date Products Factory', sector: 'food', governorate: 'dakhiliyah', location: 'nizwa', projectType: 'new',
      description: 'Fictional test project with illustrative numbers. Not real market data.', operatingDays: 300, constructionYears: 1, operatingYears: 15
    });
    p.capex = Object.assign(p.capex, { land: 100000, building: 350000, equipment: 600000, installation: 60000, infrastructure: 80000, engineering: 40000,
      licenses: 10000, preOperating: 30000, contingencyPct: 7, wcMode: 'pctRevenue', wcPct: 10, taxBuildingClass: 'industrial', taxInfraClass: 'infra', taxEquipPool: 'pool3' });
    p.revenue = Object.assign(p.revenue, { utilization: 85, ramp: [70, 80], priceEsc: 2, otherRevenue: 15000, products: [
      E.newProduct({ id: 'pr1', name: 'Date paste', unit: 'tonnes', capacity: 3000, price: 520, salesShare: 90, exportShare: 30 }),
      E.newProduct({ id: 'pr2', name: 'Date syrup (dibs)', unit: 'tonnes', capacity: 300, price: 900, salesShare: 85, exportShare: 40 })] });
    // fictional market and technical inputs, for demonstration only
    p.market = Object.assign(E.defaultMarket(), {
      target: 'Food manufacturers and retailers in Oman and the GCC (fictional).', topCustomerPct: 25,
      products: { pr1: { domestic: 9000, export: 20000, supply: 6000, imports: 2500, growth: 4, priceLow: 450, priceHigh: 600, sizeEvidence: 'estimated', source: 'Fictional sample figure' },
        pr2: { domestic: 800, export: 3000, supply: 500, imports: 400, growth: 3, priceLow: 700, priceHigh: 1100, sizeEvidence: 'speculative', source: 'Fictional sample figure' } },
      offtakes: [{ customer: 'Bakery group (fictional)', product: 'pr1', volume: 600, years: 3, status: 'signed' }, { customer: 'GCC distributor (fictional)', product: 'pr1', volume: 500, years: 2, status: 'loi' },
        { customer: 'Retail chain (fictional)', product: 'pr2', volume: 60, years: 1, status: 'loi' }],
      segments: [{ name: 'Bakeries and confectioners', share: 60, evidence: 'estimated' }, { name: 'Retail', share: 25, evidence: 'speculative' }, { name: 'Export distributors', share: 15, evidence: 'estimated' }],
      channels: { direct: true, distributors: true, exportAgents: true }, barriers: { contracts: true, brands: true } });
    p.tech = Object.assign(E.defaultTech(), { technology: 'Washing, pitting, pulping and pasteurising line with syrup evaporator (fictional).', maturity: 'commercial', complexity: 'low', workforce: 'available', infra: { power: 'available', water: 'available', road: 'available', gas: 'notNeeded', port: 'available' } });
    p.opex = { costEsc: 2.5, lines: E.defaultOpexLines().map(l => Object.assign(l, ({
      raw: { amount: 180, product: 'pr1', name: 'Dates for paste' }, utilities: { amount: 25 }, salaries: { amount: 0 }, maintenance: { amount: 30000 }, transport: { amount: 12 },
      marketing: { amount: 2 }, insurance: { amount: 8000 }, admin: { amount: 25000 }, rent: { amount: 12000 }, otherFixed: { amount: 10000 },
      otherVariable: { amount: 72000, name: 'Packaging (illustrative)' }
    })[l.key] || {})) };
    p.opex.lines.push({ id: 'rawSyrup', key: 'custom', custom: true, name: 'Dates for syrup', type: 'variable', basis: 'perUnit', amount: 260, product: 'pr2' });
    p.staff = { enabled: true, omaniEmployerPct: 14.5, expatEmployerPct: 3, otherBenefitsPct: 8, rows: [
      E.newStaff({ id: 's1', role: 'Plant manager', count: 1, omani: true, monthlySalary: 1800 }),
      E.newStaff({ id: 's2', role: 'Production supervisors', count: 2, omani: true, monthlySalary: 850 }),
      E.newStaff({ id: 's3', role: 'Machine operators (Omani)', count: 6, omani: true, monthlySalary: 450 }),
      E.newStaff({ id: 's4', role: 'Machine operators (expatriate)', count: 10, omani: false, monthlySalary: 300 }),
      E.newStaff({ id: 's5', role: 'Quality control', count: 2, omani: true, monthlySalary: 650 }),
      E.newStaff({ id: 's6', role: 'Sales & export', count: 3, omani: true, monthlySalary: 750 }),
      E.newStaff({ id: 's7', role: 'Accounts & admin', count: 3, omani: true, monthlySalary: 600 }),
      E.newStaff({ id: 's8', role: 'Drivers & helpers (expatriate)', count: 6, omani: false, monthlySalary: 280 })] };
    p.fin = Object.assign(p.fin, { loanMode: 'pct', equityPct: 40, interestRate: 6.5, facilities: [
      E.newFacility({ id: 'f1', name: 'Term loan', type: 'conventional', share: 60, rate: 6.5, repaymentYears: 7, graceYears: 2, repaymentType: 'equalPrincipal' }),
      E.newFacility({ id: 'f2', name: 'Equipment murabaha', type: 'murabaha', share: 40, rate: 6.75, repaymentYears: 6, graceYears: 1, repaymentType: 'annuity' })],
      grant: 0, taxRate: 15, lossCarryYears: 5, taxDeprMode: 'oman', discountRate: 10, equityReturn: 12, minDSCR: 1.25 });
    p.impact = Object.assign(p.impact, { jobs: 33, omaniPct: 52, localProcPct: 70, envEnergy: 'Grid electricity, est. 1.3 GWh/yr (illustrative)',
      envWater: 'Process water est. 16,000 m³/yr (illustrative)', envEmissions: '', envNotes: 'Date seeds and pulp waste could be sold as animal feed (illustrative).' });
    p.reliability = { capex: 'research', revenue: 'estimate', opex: 'research', fin: 'estimate' };
    p.liquidity = { months: 24, seasonality: [80, 80, 90, 100, 100, 90, 80, 110, 130, 120, 110, 110] };
    return p;
  };

})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: checks for AI-suggested scenarios and input values.
 * The AI's reply is untrusted text. Nothing here calls a model: these functions read a reply, keep only known
 * fields with numbers inside fixed limits, and apply what the user has accepted, recording each change.
 * Part of window.OFCEngine. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp } = E._util;

  /** First JSON object in a reply (code fences and text around it are ignored). null if none parses. */
  E.extractJson = function (text) {
    if (typeof text !== 'string') return null;
    const s = text.replace(/```(?:json)?/gi, '');
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a < 0 || b <= a) return null;
    try { const o = JSON.parse(s.slice(a, b + 1)); return o && typeof o === 'object' ? o : null; } catch (e) { return null; }
  };

  const str = (x, n) => (typeof x === 'string' ? x : '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const isNum = x => typeof x === 'number' ? Number.isFinite(x) : (typeof x === 'string' && x.trim() !== '' && Number.isFinite(+x));

  /** Limits for scenario changes (% change vs the base case; rate in percentage points; delay in years). */
  E.AI_SCEN_LIMITS = { price: [-50, 50], volume: [-60, 40], capex: [-30, 80], opex: [-30, 60], rate: [-5, 8], delay: [0, 3] };

  /* ---------- AI estimates of the inputs a student would not know: investment, selling price, raw materials ----------
   * Claude supplies references and quantities; the website does the arithmetic (conversion, scaling, CEPCI, sums). */
  const cur3 = c => (String(c).toUpperCase() === 'OMR' ? 'OMR' : 'USD');
  const conf = c => (['low', 'medium', 'high'].includes(String(c).toLowerCase()) ? String(c).toLowerCase() : 'low');
  const want0 = s => (s && s.unit) || 'tonnes';
  const posN = (x, hi) => (isNum(x) && +x > 0 && +x <= hi ? +x : null);
  /** Unit words as Claude may write them → the form's unit keys ('' if not recognised). Per-day capacities are not accepted. */
  E.aiUnitKey = function (u) {
    const x = String(u || '').toLowerCase().replace(/\s+/g, ' ').replace(/(per year|\/ ?yr|\/ ?year|a year|per annum|\/ ?a)$/, '').trim();
    if (/(per day|\/ ?d(ay)?$|tpd)/.test(String(u || '').toLowerCase())) return '';
    if (/^(t|ton|tons|tonne|tonnes|metric tons?|metric tonnes?|mt|mtpa|tpa|t\/y)$/.test(x)) return 'tonnes';
    if (/^(kg|kgs|kilogram|kilograms)$/.test(x)) return 'kg';
    if (/^(m3|m³|cubic met(er|re)s?|cbm)$/.test(x)) return 'm3';
    if (/^(l|litre|litres|liter|liters)$/.test(x)) return 'litres';
    if (/^(mwh|megawatt ?hours?)$/.test(x)) return 'mwh';
    if (/^(unit|units|pieces?|pcs|items?)$/.test(x)) return 'units';
    return '';
  };
  /** Investment reference for the one-page form; null if unusable. For a new plant the reference must be in the project's unit (or kg/tonnes). */
  E.cleanAiInvest = function (obj, s) {
    const o = obj && typeof obj === 'object' ? (obj.investment || obj) : null; if (!o) return null;
    const list0 = (x, n) => (Array.isArray(x) ? x : []).slice(0, 6).map(v => str(typeof v === 'string' ? v : (v && (v.text || v.item)) || '', n)).filter(Boolean);
    // a plant from the website's reference library: its published figures are used, not the AI's
    const R = s && s.kind !== 'saving' && typeof o.reference === 'string' && Object.prototype.hasOwnProperty.call(E.REF_PLANTS, o.reference) ? E.REF_PLANTS[o.reference] : null;
    const MASS0 = { tonnes: 1, kg: 0.001 }, want1 = (s && s.unit) || 'tonnes';
    if (R && (R.unit === want1 || (MASS0[R.unit] != null && MASS0[want1] != null))) {
      const lf = isNum(o.lowFactor) ? Math.min(1, Math.max(0.4, +o.lowFactor)) : 0.7, hf = isNum(o.highFactor) ? Math.min(2.5, Math.max(1, +o.highFactor)) : 1.5;
      return { refKey: o.reference, traceable: true, cost: R.cost, cur: R.cur, year: R.year, cap: R.cap, unit: R.unit, exp: R.exp, basis: R.name[0], source: R.src, url: R.url, url2: R.url2 || '',
        confidence: conf(o.confidence || 'medium'), notes: str(o.notes, 300), lowF: lf, highF: hf, rangeWhy: str(o.rangeReason || o.rangeWhy, 240),
        includes: [], excludes: list0(o.excludes, 140), assumptions: list0(o.assumptions, 200), neededInfo: list0(o.neededInfo, 160), items: [] };
    }
    const cost = posN(o.cost, 1e11); if (!cost) return null;
    const year = isNum(o.year) ? Math.round(+o.year) : null; if (!year || year < 1990 || year > 2030) return null;
    const list = (x, n) => (Array.isArray(x) ? x : []).slice(0, 8).map(v => str(typeof v === 'string' ? v : (v && (v.text || v.item)) || '', n)).filter(Boolean);
    const lf = isNum(o.lowFactor) ? Math.min(1, Math.max(0.4, +o.lowFactor)) : 0.7, hf = isNum(o.highFactor) ? Math.min(2.5, Math.max(1, +o.highFactor)) : 1.5;
    const out = { cost, cur: cur3(o.currency), year, source: str(o.source, 240), basis: str(o.plant || o.basis, 240), confidence: conf(o.confidence), notes: str(o.notes, 300),
      lowF: lf, highF: hf, rangeWhy: str(o.rangeReason || o.rangeWhy, 240), includes: list(o.includes, 140), excludes: list(o.excludes, 140), assumptions: list(o.assumptions, 200),
      items: (Array.isArray(o.items) ? o.items : []).slice(0, 8).map(x => ({ item: str(x && x.item, 120), cost: posN(x && x.cost, 1e11) })).filter(x => x.item && x.cost),
      traceable: false, neededInfo: list(o.neededInfo, 160) };
    if (s && s.kind !== 'saving') {
      const cap = posN(o.capacity, 1e12), u = E.aiUnitKey(o.unit || want0(s)), want = s.unit || 'tonnes';
      const MASS = { tonnes: 1, kg: 0.001 };
      if (!cap || !(u === want || (MASS[u] != null && MASS[want] != null))) return null;   // a reference in another kind of unit cannot be scaled
      out.cap = cap; out.unit = u; out.exp = isNum(o.exponent) ? Math.min(1, Math.max(0.3, +o.exponent)) : 0.6;
    }
    return out;
  };
  /** The facts Claude read from the description: product, size, unit, location and kind of plant. Anything unusable is left out. */
  E.cleanAiProject = function (obj) {
    const o = obj && typeof obj === 'object' ? obj.project : null; if (!o || typeof o !== 'object') return null;
    const out = {}, UNITS = ['tonnes', 'kg', 'm3', 'litres', 'units', 'mwh'];
    const name = str(o.product || o.name, 80); if (name) out.name = name;
    const u = E.aiUnitKey(o.unit); if (UNITS.includes(u)) out.unit = u;
    const cap = posN(o.capacity, 1e12); if (cap && out.unit) out.capacity = cap;
    if (typeof o.location === 'string' && (E.SIMPLE_PRESETS || []).includes(o.location)) out.location = o.location;
    if (typeof o.plantType === 'string' && E.PLANT_TYPES && E.PLANT_TYPES[o.plantType]) out.plantType = o.plantType;
    const area = posN(o.plotArea, 1e8); if (area && area >= 100) out.landArea = Math.round(area);
    out.assumed = (Array.isArray(o.assumed) ? o.assumed : []).filter(k => ['capacity', 'location', 'plantType', 'unit', 'landArea'].includes(k));
    return Object.keys(out).length > 1 ? out : null;
  };
  /** Electricity and water per unit of product (the website prices them at Oman tariffs). */
  E.cleanAiUtil = function (obj) {
    const o = obj && typeof obj === 'object' ? obj.utilities : null; if (!o) return null;
    const k = isNum(o.kwhPerUnit) && +o.kwhPerUnit >= 0 && +o.kwhPerUnit < 1e6 ? +o.kwhPerUnit : null, w = isNum(o.waterPerUnit) && +o.waterPerUnit >= 0 && +o.waterPerUnit < 1e5 ? +o.waterPerUnit : null;
    if (k == null && w == null) return null;
    return { kwh: k || 0, water: w || 0, basis: str(o.basis, 240), confidence: conf(o.confidence) };
  };
  /* ---------- reading the description: what it states, and what it leaves out ---------- */
  /** Every value a description can state, with its limits. Money is in the description's own currency. */
  E.DESC_KEYS = { marr: [0, 100], life: [1, 100], buildYears: [1, 10], taxRate: [0, 60], invTotal: [0, 1e13], annualBenefit: [0, 1e13], annualCost: [0, 1e13], salvage: [0, 1e13],
    wcPct: [0, 100], benefitEsc: [-20, 30], costEsc: [-20, 30], loanPct: [0, 95], loanRate: [0, 40], loanYears: [1, 50], capacity: [0, 1e12], price: [0, 1e9], raw: [0, 1e9],
    utilization: [1, 100], saving: [0, 1e13] };
  E.DESC_MONEY = ['invTotal', 'annualBenefit', 'annualCost', 'salvage', 'price', 'raw', 'saving'];
  /** Claude's reading of a description: basis (stated cash flows or a plant to estimate), the values it states, what to ask the user and what to estimate. */
  E.cleanAiExtract = function (obj) {
    const o = obj && typeof obj === 'object' ? obj : null; if (!o || (o.basis !== 'stated' && o.basis !== 'model')) return null;
    const given = {}, quotes = {}, G = o.given && typeof o.given === 'object' ? o.given : {}, Q = o.quotes && typeof o.quotes === 'object' ? o.quotes : {};
    for (const k of Object.keys(E.DESC_KEYS)) { if (!isNum(G[k])) continue; const v = +G[k], [a, b] = E.DESC_KEYS[k]; if (v < a || v > b) continue; given[k] = v; if (Q[k]) quotes[k] = str(String(Q[k]), 120); }
    if (typeof G.location === 'string' && (E.SIMPLE_PRESETS || []).includes(G.location) && G.location !== 'other') given.location = G.location;
    const u = E.aiUnitKey(G.unit); if (['tonnes', 'kg', 'm3', 'litres', 'units', 'mwh'].includes(u)) given.unit = u;
    const okKey = k => Object.prototype.hasOwnProperty.call(E.DESC_KEYS, k);
    const ask = (Array.isArray(o.ask) ? o.ask : []).filter(x => x && okKey(x.key) && !(x.key in given)).slice(0, 4).map(x => ({ key: x.key, question: str(String(x.question || ''), 200) })).filter(x => x.question);
    const estimate = (Array.isArray(o.estimate) ? o.estimate : []).filter(k => typeof k === 'string' && k.length < 30).slice(0, 20);
    const c = String(o.currency || '').toUpperCase().replace(/[^A-Z$]/g, ''); const currency = c === '$' || c === 'US' ? 'USD' : /^[A-Z]{3}$/.test(c) ? c : 'OMR';
    return { basis: o.basis, why: str(o.why, 240), currency, given, quotes, ask, estimate, estimateWhy: str(o.estimateWhy, 240) };
  };
  /** Without Claude: the values a description states in the usual words (MARR, tax rate, life, construction time, investment, market value).
   * Conservative on purpose — a value is taken only when its label is next to it. */
  E.parseDescription = function (text) {
    const W = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20, 'twenty-five': 25, thirty: 30, forty: 40, fifty: 50 };
    const d = String(text || '').replace(/[,\u066C](?=\d{3})/g, '').replace(/\b(twenty-five|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|forty|fifty)(?=[\s-]+years?)/gi, w => W[w.toLowerCase()]), out = {}, quotes = {};
    const take = (k, re, f = x => +x) => { const m = d.match(re); if (m) { const v = f(m.slice(1).filter(x => x != null).pop()); const [a, b] = E.DESC_KEYS[k]; if (Number.isFinite(v) && v >= a && v <= b) { out[k] = v; quotes[k] = m[0].trim().slice(0, 80); } } };
    take('marr', /(?:MARR|minimum\s+(?:attractive|acceptable)\s+rate\s+of\s+return|discount\s+rate|required\s+(?:rate\s+of\s+)?return)[^0-9%]{0,40}?(\d+(?:\.\d+)?)\s*%/i);
    take('taxRate', /(?:(?:corporate|income)\s+)?tax\s+rate[^0-9%]{0,30}?(\d+(?:\.\d+)?)\s*%|(\d+(?:\.\d+)?)\s*%\s*(?:corporate\s+|income\s+)+tax/i, x => +x);
    take('life', /(?:(?:useful|operating|service|economic|expected)\s+)?(?:life(?:time)?|study\s+period)[^0-9.]{0,30}?(\d{1,3})\s*(?:-\s*)?years?/i);
    if (!out.life) take('life', /(\d{1,3})[-\s]years?\s+(?:(?:useful|operating|service|economic)\s+)?(?:life|study\s+period)/i);
    if (!out.life) take('life', /(?:operat(?:es|e|ing)|runs?|in\s+service)\s+(?:for\s+)?(\d{1,3})\s*years?|(\d{1,3})\s*years?\s+of\s+(?:operation|service)/i);
    take('buildYears', /(\d{1,2})\s*years?\s+(?:for|of)\s+construction|construction\s+(?:period|time|takes|lasts)?[^0-9.]{0,25}?(\d{1,2})\s*years?/i, x => +x);
    return { given: out, quotes };
  };
  /** A follow-up question instead of an estimate, when the description is not enough to choose a benchmark. */
  E.cleanAiQuestion = function (obj) {
    const o = obj && typeof obj === 'object' ? obj : {}; const q = str(o.question, 240); if (!q) return null;
    return { question: q, why: str(o.why, 240), options: (Array.isArray(o.options) ? o.options : []).slice(0, 5).map(x => str(String(x), 80)).filter(Boolean) };
  };
  /** A single value per unit (selling price) or per year (saving), converted to OMR, with its range. */
  E.cleanAiValue = function (obj, key) {
    const o = obj && typeof obj === 'object' ? (obj[key] || obj) : null; if (!o) return null;
    const v = posN(o.value, 1e9); if (!v) return null;
    const k = cur3(o.currency) === 'OMR' ? 1 : 0.3845, lo = posN(o.low, 1e9), hi = posN(o.high, 1e9);
    return { value: +(v * k).toFixed(4), low: lo ? +(lo * k).toFixed(4) : null, high: hi ? +(hi * k).toFixed(4) : null, basis: str(o.basis, 300), source: str(o.source, 240), confidence: conf(o.confidence) };
  };
  /** Raw materials per unit of product: each item quantity × price, summed here (OMR per unit of product). */
  E.cleanAiRaw = function (obj) {
    const o = obj && typeof obj === 'object' ? (obj.raw || obj) : null; if (!o || !Array.isArray(o.items)) return null;
    const items = o.items.slice(0, 10).map(x => {
      const q = posN(x && x.perUnit, 1e6), pr0 = posN(x && x.price, 1e7); if (!q || !pr0) return null;
      // a price range → its favourable (low) end, as for every range the website meets
      const lo = posN(x && x.priceLow, 1e7), pr = lo && lo < pr0 && lo > pr0 * 0.3 ? lo : pr0;
      const k = cur3(x.currency) === 'OMR' ? 1 : 0.3845;
      return { material: str(x.material, 100), perUnit: q, qtyUnit: str(x.unit, 30), price: pr, typical: pr0, fav: pr < pr0, cur: cur3(x.currency), priceUnit: str(x.priceUnit, 30), omr: q * pr * k };
    }).filter(x => x && x.material);
    if (!items.length) return null;
    return { value: +items.reduce((a, x) => a + x.omr, 0).toFixed(4), items, fav: items.some(x => x.fav), basis: str(o.basis, 300), confidence: conf(o.confidence) };
  };

  /* ---------- AI study tools: market size both ways, critique, risk register, licences to check ----------
   * Every reply is untrusted: only known fields are kept, text is stripped of markup and shortened, levels are
   * limited to low/medium/high, lists are capped. Nothing here changes a number in the financial model. */
  const lvl = x => (['low', 'medium', 'high'].includes(String(x).toLowerCase()) ? String(x).toLowerCase() : 'medium');
  const estimate = x => {
    if (!x || typeof x !== 'object' || !isNum(x.value) || !(+x.value > 0)) return null;
    const steps = (Array.isArray(x.steps) ? x.steps : []).slice(0, 8).map(st => (typeof st === 'string' ? { text: str(st, 240) } : { text: str(st && (st.text || st.assumption), 240), value: str(st && st.value != null ? String(st.value) : '', 60), basis: str(st && st.basis, 160) })).filter(st => st.text);
    return { value: +x.value, steps };
  };
  /** Market size estimated top-down and bottom-up, in the product's unit per year. */
  E.cleanAiMarket = function (obj) {
    const o = obj && typeof obj === 'object' ? obj : {};
    const td = estimate(o.topDown || o.top_down), bu = estimate(o.bottomUp || o.bottom_up);
    if (!td && !bu) return null;
    return { topDown: td, bottomUp: bu, note: str(o.note || o.difference, 400) };
  };
  /** Compares the two estimates with each other and with planned sales. Flags: differ (ratio > 2), share high (> 50%), exceeds (> 100%). */
  E.aiMarketCompare = function (p, mk) {
    if (!mk) return null;
    const q = (p.revenue && p.revenue.products && p.revenue.products[0]) || {};
    const planned = num(q.capacity) * num(p.revenue && p.revenue.utilization, 100) / 100 * num(q.salesShare, 100) / 100;
    const a = mk.topDown ? mk.topDown.value : null, b = mk.bottomUp ? mk.bottomUp.value : null;
    const both = a && b, ratio = both ? Math.max(a, b) / Math.min(a, b) : null;
    const low = both ? Math.min(a, b) : (a || b);
    const share = low > 0 && planned > 0 ? planned / low : null;
    return { planned, ratio, differ: ratio != null && ratio > 2, share, shareHigh: share != null && share > 0.5 && share <= 1, exceeds: share != null && share > 1 };
  };
  E.cleanAiCritique = function (obj) {
    const o = obj && typeof obj === 'object' ? obj : {};
    const w = o.weakest && typeof o.weakest === 'object' ? o.weakest : {};
    const weakest = { assumption: str(w.assumption || w.name, 160), why: str(w.why, 400), test: str(w.test || w.check, 300) };
    const failures = (Array.isArray(o.failures) ? o.failures : []).slice(0, 4).map(x => ({ what: str(x && (x.what || x.scenario), 160), why: str(x && x.why, 300) })).filter(x => x.what);
    if (!weakest.assumption && !failures.length) return null;
    return { weakest, failures, summary: str(o.summary, 400) };
  };
  E.cleanAiRisks = function (obj) {
    const list = obj && Array.isArray(obj.risks) ? obj.risks : [];
    return list.slice(0, 10).map(x => ({ risk: str(x && x.risk, 160), likelihood: lvl(x && x.likelihood), impact: lvl(x && x.impact), mitigation: str(x && x.mitigation, 300) })).filter(x => x.risk);
  };
  E.cleanAiLicences = function (obj) {
    const list = obj && Array.isArray(obj.licences || obj.licenses) ? (obj.licences || obj.licenses) : [];
    return list.slice(0, 12).map(x => ({ name: str(x && x.name, 140), authority: str(x && x.authority, 120), when: str(x && x.when, 160), note: str(x && x.note, 240) })).filter(x => x.name);
  };

  /** Keep at most 4 scenarios with a name and at least one non-zero change; values outside the limits are clipped and reported. */
  E.cleanAiScenarios = function (obj) {
    const list = obj && Array.isArray(obj.scenarios) ? obj.scenarios : [];
    const items = []; let dropped = 0, clipped = 0;
    for (const x of list) {
      if (!x || typeof x !== 'object' || items.length >= 4) { dropped++; continue; }
      const name = str(x.name, 60); if (!name) { dropped++; continue; }
      const sc = { name, why: str(x.why || x.rationale, 400) }; let any = false;
      for (const [k, [lo, hi]] of Object.entries(E.AI_SCEN_LIMITS)) {
        const v = isNum(x[k]) ? +x[k] : 0; let c = clamp(v, lo, hi); if (k === 'delay') c = Math.round(c);
        if (c !== v) clipped++; sc[k] = Math.round(c * 100) / 100; if (sc[k] !== 0) any = true;
      }
      if (any) items.push(sc); else dropped++;
    }
    return { items, dropped, clipped };
  };

  /** Inputs the AI may suggest values for: path, label (English), unit, allowed range and current value. */
  E.aiFields = function (proj) {
    const p = E.normalize(proj); const out = [];
    const add = (path, label, unit, min, max, cur) => out.push({ path, label, unit, min, max, current: num(cur) });
    if (proj.simple) {
      /* one-page projects: suggest values for the one-page inputs, so they survive the next edit; current = the value now used (yours or the estimate) */
      const S0 = Object.assign(E.defaultSimple(), proj.simple), est = E.simpleEstimates(S0);
      const cur = k => (S0[k] !== '' && S0[k] != null ? S0[k] : (est[k] ? est[k].value : 0));
      const u = S0.unit || 'unit';
      add('simple.price', `Selling price (per ${u})`, 'OMR', 0, 1e7, S0.price);
      add('simple.raw', `Raw materials cost per ${u}`, 'OMR', 0, 1e7, S0.raw);
      add('simple.util', `Utilities and waste treatment per ${u}`, 'OMR', 0, 1e7, cur('util'));
      if ((S0.inv || {}).method === 'total') add('simple.inv.total', 'Fixed capital investment', 'OMR', 0, 1e11, S0.inv.total);
      for (const [k, l, un, lo, hi] of [['utilization', 'Utilization after start-up', '%', 1, 100], ['firstYear', 'Utilization in the first year', '%', 1, 100], ['life', 'Operating life', 'years', 1, 40],
        ['buildYears', 'Construction time', 'years', 0, 6], ['operators', 'Number of operators', 'people', 0, 2000], ['salary', 'Operator salary', 'OMR per month', 0, 10000],
        ['maintPct', 'Maintenance', '% of fixed capital per year', 0, 20], ['insPct', 'Insurance', '% of fixed capital per year', 0, 5], ['ovhPct', 'Plant overhead', '% of operating labour, supervision and maintenance', 0, 100], ['genPct', 'Selling, distribution and R&D', '% of sales', 0, 30],
        ['wcPct', 'Working capital', '% of fixed capital', 0, 50], ['contPct', 'Contingency', '% of fixed capital', 0, 50], ['other', 'Other yearly costs', 'OMR per year', 0, 1e9],
        ['priceEsc', 'Selling price escalation', '% per year', -10, 15], ['costEsc', 'Operating cost escalation', '% per year', -10, 15]])
        add('simple.' + k, l, un, lo, hi, cur(k));
      return out;
    }
    (p.revenue.products || []).forEach((q, i) => add(`revenue.products.${i}.price`, `Price — ${q.name || 'product ' + (i + 1)} (per ${q.unit || 'unit'})`, 'OMR', 0, 1e7, q.price));
    add('revenue.utilization', 'Steady-state utilization', '%', 1, 100, p.revenue.utilization);
    add('revenue.priceEsc', 'Selling price escalation per year', '%', -10, 15, p.revenue.priceEsc);
    add('opex.costEsc', 'Operating cost escalation per year', '%', -10, 15, p.opex.costEsc);
    for (const [k, l] of [['land', 'Land'], ['building', 'Buildings & civil works'], ['equipment', 'Equipment & machinery'], ['installation', 'Installation'], ['infrastructure', 'Infrastructure & utilities'], ['engineering', 'Engineering & consultancy'], ['licenses', 'Licenses & permits'], ['preOperating', 'Pre-operating expenses']])
      add('capex.' + k, l, 'OMR', 0, 1e10, p.capex[k]);
    add('capex.contingencyPct', 'Contingency', '%', 0, 50, p.capex.contingencyPct);
    add('capex.recvDays', 'Receivable days', 'days', 0, 365, p.capex.recvDays);
    add('capex.invDays', 'Stock days', 'days', 0, 365, p.capex.invDays);
    add('capex.payDays', 'Payable days', 'days', 0, 365, p.capex.payDays);
    (p.opex.lines || []).forEach(l => { if (!l.id) return;
      const unit = l.basis === 'pctRevenue' ? '% of revenue' : l.basis === 'perUnit' ? 'OMR per unit sold' : 'OMR per year';
      add(`opex.lines.${l.id}.amount`, 'Operating cost — ' + (l.name || l.key), unit, 0, l.basis === 'pctRevenue' ? 100 : 1e9, l.amount); });
    return out;
  };

  /** Keep suggestions for known fields only, with a number inside the field's range; at most 15, one per field. */
  E.cleanAiSuggestions = function (obj, proj) {
    const F = new Map(E.aiFields(proj).map(f => [f.path, f]));
    const list = obj && Array.isArray(obj.suggestions) ? obj.suggestions : [];
    const items = [], seen = new Set(); let dropped = 0;
    for (const x of list) {
      const f = x && F.get(x.path);
      if (!f || seen.has(f.path) || items.length >= 15 || !isNum(x.value) || +x.value < f.min || +x.value > f.max) { dropped++; continue; }
      seen.add(f.path);
      const lo = isNum(x.low) ? +x.low : null, hi = isNum(x.high) ? +x.high : null;
      items.push({ path: f.path, label: f.label, unit: f.unit, current: f.current, value: +x.value, low: lo, high: hi, why: str(x.why, 400), basis: str(x.basis, 200) });
    }
    return { items, dropped };
  };

  const setPath = (p, path, v) => {
    const k = path.split('.');
    if (k[0] === 'opex' && k[1] === 'lines') { const l = (p.opex.lines || []).find(x => x.id === k[2]); if (!l) return false; l[k[3]] = v; return true; }
    let o = p; for (let i = 0; i < k.length - 1; i++) { if (o == null) return false; o = o[/^\d+$/.test(k[i]) ? +k[i] : k[i]]; }
    if (o == null || typeof o !== 'object') return false; o[k[k.length - 1]] = v; return true;
  };

  /** Apply accepted suggestions to the project (mutates it) and record each change in p.aiApplied, so reports can disclose them. */
  E.applyAiSuggestions = function (p, items, when, lang) {
    const allowed = new Set(E.aiFields(p).map(f => f.path)); let n = 0;
    if (!Array.isArray(p.aiApplied)) p.aiApplied = [];
    for (const s of items || []) {
      if (!allowed.has(s.path) || !isNum(s.value)) continue;
      if (setPath(p, s.path, +s.value)) { n++; p.aiApplied = p.aiApplied.filter(a => a.path !== s.path);
        p.aiApplied.push({ path: s.path, label: s.label, from: s.current, to: +s.value, why: s.why || '', at: when || new Date().toLocaleDateString('en-CA') }); }
    }
    if (n && p.simple && E.applySimple) E.applySimple(p, lang || 'en');
    return n;
  };
})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: two process-industry case studies with cited inputs.
 * Every input carries its basis: 'published' (figure taken from the cited source), 'derived' (calculated from
 * published figures — the working is shown) or 'assumption' (illustrative value chosen for the case — replace it).
 * The cases are teaching examples, not studies of real projects. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine;
  const USD = 0.3845;   // OMR per USD (the rial is pegged: 1 OMR = 2.6008 USD)
  const r0 = x => Math.round(x), r2 = x => Math.round(x * 100) / 100;
  const S = {
    peg: { src: 'Central Bank of Oman — fixed exchange rate, 1 OMR = 2.6008 USD', url: 'https://cbo.gov.om/' },
    ieaGhr: { src: 'IEA, Global Hydrogen Review 2025 — executive summary (installed electrolyser cost 2024)', url: 'https://www.iea.org/reports/global-hydrogen-review-2025/executive-summary' },
    doe: { src: 'US DOE Hydrogen Program — technical targets for electrolysis (system energy use, status)', url: 'https://www.energy.gov/eere/fuelcells/technical-targets-proton-exchange-membrane-electrolysis' },
    manahCost: { src: 'Oman Observer, 19 May 2023 — Manah 1 Solar IPP (500 MW): total investment USD 542 million', url: 'https://www.omanobserver.om/article/1137427/business/energy/omans-power-procurement-entity-rebrands-as-nama' },
    manahYield: { src: 'Oman Observer / MEED, Aug 2025 — Manah 1 (500 MW) to generate 1.5 billion kWh a year', url: 'https://www.omanobserver.om/article/1175140/business/energy/manah-1-solar-to-produce-15-billion-kwh-annually' },
    zones: { src: 'Royal Decree 38/2025 (EY tax alert, 7 May 2025) and OPAZ FAQ — zone tax, VAT and customs rules', url: 'https://www.ey.com/en_gl/technical/tax-alerts/oman-issues-law-on-special-economic-zones-and-free-zones' },
    smcCost: { src: 'Salalah Methanol Company — 3,000 t/day plant, total cost USD 900 million, start-up May 2010 (Energy-Oil-Gas profile; OQ product page)', url: 'https://oq.com/en/products/intermediates/methanol' },
    cepci: { src: 'Chemical Engineering Plant Cost Index: 2024 monthly values around 800 (Chemical Engineering, 2024); 2010 annual average 550.8', url: 'https://www.chemengonline.com/cepci' },
    gasUse: { src: 'US Patent 11,053,119 — steam-reforming methanol plant: total gas use about 7.4 Gcal per tonne (LHV)', url: 'https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11053119' },
    gasPrice: { src: 'Oman Observer, 2026 — OMIFCO gas supply agreement with IGC: base price USD 5.25/MMBtu (GHV) from Jul 2025, +3% a year', url: 'https://www.omanobserver.om/ampArticle/1191125' },
    meohPrice: { src: 'Methanex quarterly results — average realized price 2025: Q1 361, Q2 370, Q3 345, Q4 331 USD/t', url: 'https://www.methanex.com/our-business/pricing' },
    ireCost: { src: 'IRENA, Renewable Power Generation Costs in 2024 (July 2025) — average installed cost of utility-scale solar PV in Asia excluding China and India: USD 1,133/kW', url: 'https://www.irena.org/Publications/2025/Jun/Renewable-Power-Generation-Costs-in-2024' },
    elecTariff: { src: 'Oman Observer, 29 Dec 2024 — new electricity tariffs: non-residential 25 baisa per kWh', url: 'https://www.omanobserver.om/article/1164130/oman/community/new-electricity-tariffs-come-into-effect-on-wednesday' },
    assume: { src: 'Assumption for this teaching case — replace with quotes or vendor data', srcAr: 'افتراض لهذه الحالة التعليمية — استبدله بعروض أسعار أو بيانات الموردين', url: '' }
  };
  const addAr = (rows, ar) => rows.forEach((r, i) => { if (ar[i]) { r.itemAr = ar[i][0]; r.valueAr = ar[i][1]; r.noteAr = ar[i][2]; } });
  const row = (item, value, status, s, note) => Object.assign({ item, value, status, note: note || '' }, S[s]);

  /** A case on the one-page model: the facts below, every other input estimated exactly as for a user's project. */
  function caseProject(key, simple, info, caseAr) {
    const p = E.defaultProject();
    p.caseStudy = key; p.caseAr = caseAr;
    p.info = Object.assign(p.info, info);
    p.simple = Object.assign(E.defaultSimple(), simple, { inv: Object.assign(E.defaultSimple().inv, simple.inv || {}) });
    E.applySimple(p, 'en');
    // the cases keep tax depreciation equal to book depreciation, so the independent spreadsheet check (tools/case_verify.py) can rebuild them simply
    Object.assign(p.fin, { taxDeprMode: 'book', deprMethod: 'SL', lossCarryYears: 5 });
    p.staff = Object.assign(p.staff || {}, { enabled: false });
    return p;
  }

  function h2duqm() {
    const elecKW = 100000, elecUsdKW = 2000, pvKW = 100000, pvUsdKW = 542e6 / 500e3, kwhPerKw = 1.5e9 / 500e3, kwhPerKg = 55;
    const elecCapex = r0(elecKW * elecUsdKW * USD), pvCapex = r0(pvKW * pvUsdKW * USD);
    const civil = 2000000, preOp = 500000, total = elecCapex + pvCapex + civil + preOp;
    const tonnes = r0(pvKW * kwhPerKw / kwhPerKg / 1000);
    const price = r2(5 * 1000 * USD), water = 6;
    const maintPct = r2((0.02 * elecCapex + 0.01 * pvCapex) / total * 100);
    const p = caseProject('h2duqm', {
      product: 'Hydrogen (plant gate)', plantType: 'power', unit: 'tonnes', capacity: tonnes, price, location: 'duqm', marr: 8,
      inv: { method: 'total', total }, raw: 0, util: water,
      utilization: 100, firstYear: 90, life: 25, buildYears: 2, days: 365, hours: 8.2, npEquip: 20,
      maintPct, insPct: 0.5, ovhPct: 20, genPct: 0, contPct: 10, wcPct: 1,
      loanPct: 70, loanRate: 6.5, loanYears: 15
    }, { name: 'CASE STUDY — 100 MW solar-powered green hydrogen plant, Duqm SEZ', sector: 'energy',
      description: 'Teaching case: 100 MW alkaline electrolyser fed by a dedicated 100 MWac solar PV plant; hydrogen sold at the plant gate to a neighbouring user. Storage, compression and transport are outside the scope.' },
    { name: 'دراسة حالة — مصنع هيدروجين أخضر 100 ميجاواط بالطاقة الشمسية، منطقة الدقم الاقتصادية الخاصة', description: 'حالة تعليمية: محلل كهربائي قلوي 100 ميجاواط تغذيه محطة شمسية مخصصة 100 ميجاواط؛ يُباع الهيدروجين عند بوابة المصنع لمستخدم مجاور. التخزين والضغط والنقل خارج النطاق.', product: 'الهيدروجين (عند بوابة المصنع)' });
    p.impact = Object.assign(p.impact, { omaniPct: 60, envEnergy: '300 GWh/yr of solar electricity, all used on site', envWater: 'About 55,000 m³/yr of desalinated water', envEmissions: 'No direct CO₂ emissions from production' });
    p.reliability = { capex: 'research', revenue: 'estimate', opex: 'estimate', fin: 'estimate' };
    const n = x => x.toLocaleString('en-US');
    p.caseSources = [
      row('Exchange rate', '1 USD = 0.3845 OMR', 'published', 'peg'),
      row('Electrolyser installed cost', 'USD 2,000/kW → OMR ' + n(elecCapex) + ' for 100 MW', 'published', 'ieaGhr', 'IEA range outside China 2024: USD 2,000–2,600/kW; Chinese units installed abroad USD 1,500–2,400/kW. Lower end used.'),
      row('Solar PV plant cost', 'USD 542m ÷ 500 MW = USD 1,084/kWac → OMR ' + n(pvCapex) + ' for 100 MWac', 'derived', 'manahCost', 'Manah 1 is in Ad Dakhiliyah, not Duqm; grid connection of an IPP is included in its cost.'),
      row('Fixed capital (entered as a total)', 'Electrolyser + solar + OMR 2.0m civil works + OMR 0.5m pre-operating = OMR ' + n(total) + '; 10% contingency added', 'assumption', 'assume', 'Civil works, pre-operating costs and contingency are assumptions.'),
      row('Solar yield', '1.5 billion kWh ÷ 500 MW = 3,000 kWh per kW a year (34% capacity factor)', 'derived', 'manahYield', 'Duqm irradiance differs from Manah; check with a site yield study.'),
      row('Electrolyser energy use', '55 kWh per kg H₂ (system)', 'published', 'doe'),
      row('Hydrogen output', '100 MW × 3,000 h ÷ 55 kWh/kg = ' + n(tonnes) + ' t/yr; electrolyser runs only on solar power (8.2 full-load hours a day, 100% of that output sold)', 'derived', 'assume', 'No battery or grid back-up; electrolyser sized equal to the PV plant.'),
      row('Hydrogen selling price', 'USD 5.00/kg → OMR ' + n(price) + '/t', 'assumption', 'assume', 'No published hydrogen price in Oman. Compare with the minimum selling price the tool calculates.'),
      row('Raw materials and utilities', 'Electricity comes from the plant’s own solar field (no purchase); desalinated water 10 m³/t → OMR ' + water + '/t', 'assumption', 'assume'),
      row('Maintenance', '2% of electrolyser + 1% of solar cost a year = ' + maintPct + '% of fixed capital', 'assumption', 'assume', 'Turton’s 6% is for chemical plants; solar and electrolysis need less.'),
      row('Overhead 20% of labour and maintenance, no selling cost, insurance 0.5%', 'Small site team, one neighbouring buyer under a long contract', 'assumption', 'assume', 'The chemical-plant defaults (overhead 60% of labour and maintenance, selling 5% of sales) do not fit an almost unmanned power-to-gas plant.'),
      row('Operators, salary, working capital, construction time', 'Turton operator equation (20 major items, daylight operation) and the one-page defaults', 'assumption', 'assume', 'See “Estimates used” in the results.'),
      row('Zone rules (Duqm SEZ)', '10-year income tax exemption; no VAT on purchases inside the zone; customs exemption', 'published', 'zones', 'Subject to OPAZ approval.'),
      row('Financing and MARR', '70% loan at 6.5% over 15 years; MARR 8%', 'assumption', 'assume', 'Typical screening-level values for a contracted energy asset; replace with lender terms.'),
      row('Land', 'Not costed (OMR 0)', 'assumption', 'assume', 'No published land rate for Duqm SEZ or Hydrom hydrogen blocks.')
    ];
    addAr(p.caseSources, [
      ['سعر الصرف', '1 دولار = 0.3845 ر.ع.', ''],
      ['تكلفة المحلل الكهربائي المركّب', '2,000 دولار/كيلوواط ← ' + n(elecCapex) + ' ر.ع. لـ 100 ميجاواط', 'نطاق الوكالة الدولية للطاقة خارج الصين 2024: 2,000–2,600 دولار/كيلوواط؛ والوحدات الصينية المركبة في الخارج 1,500–2,400. استُخدم الحد الأدنى.'],
      ['تكلفة محطة الطاقة الشمسية', '542 مليون دولار ÷ 500 ميجاواط = 1,084 دولار/كيلوواط ← ' + n(pvCapex) + ' ر.ع. لـ 100 ميجاواط', 'منح 1 في الداخلية وليس في الدقم؛ وتشمل تكلفتها الربط بالشبكة.'],
      ['رأس المال الثابت (أُدخل إجماليًا)', 'المحلل + المحطة الشمسية + 2.0 مليون ر.ع. أعمال مدنية + 0.5 مليون ر.ع. ما قبل التشغيل = ' + n(total) + ' ر.ع.؛ تُضاف طوارئ 10%', 'الأعمال المدنية وتكاليف ما قبل التشغيل والطوارئ افتراضات.'],
      ['إنتاج الطاقة الشمسية', '1.5 مليار كيلوواط ساعة ÷ 500 ميجاواط = 3,000 كيلوواط ساعة لكل كيلوواط سنويًا (معامل سعة 34%)', 'يختلف الإشعاع الشمسي في الدقم عن منح؛ تحقق بدراسة إنتاج للموقع.'],
      ['استهلاك المحلل للطاقة', '55 كيلوواط ساعة لكل كجم هيدروجين (للنظام كاملًا)', ''],
      ['إنتاج الهيدروجين', '100 ميجاواط × 3,000 ساعة ÷ 55 كيلوواط ساعة/كجم = ' + n(tonnes) + ' طن/سنة؛ يعمل المحلل بالطاقة الشمسية فقط (8.2 ساعة تشغيل كامل يوميًا، ويُباع الإنتاج كله)', 'لا بطاريات ولا دعم من الشبكة؛ المحلل بحجم المحطة الشمسية.'],
      ['سعر بيع الهيدروجين', '5.00 دولار/كجم ← ' + n(price) + ' ر.ع./طن', 'لا يوجد سعر منشور للهيدروجين في عُمان. قارنه بأدنى سعر بيع تحسبه الأداة.'],
      ['المواد الخام والمرافق', 'الكهرباء من الحقل الشمسي للمصنع (لا شراء)؛ مياه محلاة 10 م³/طن ← ' + water + ' ر.ع./طن', ''],
      ['الصيانة', '2% من تكلفة المحلل + 1% من تكلفة المحطة الشمسية سنويًا = ' + maintPct + '% من رأس المال الثابت', 'نسبة Turton البالغة 6% للمصانع الكيميائية؛ الطاقة الشمسية والتحليل الكهربائي يحتاجان أقل.'],
      ['نفقات عامة 20% من العمالة والصيانة، دون تكلفة بيع، تأمين 0.5%', 'فريق موقع صغير، ومشترٍ مجاور واحد بعقد طويل', 'القيم الافتراضية للمصانع الكيميائية (نفقات عامة 60% من العمالة والصيانة، وبيع 5% من المبيعات) لا تناسب مصنعًا شبه آلي لتحويل الكهرباء إلى غاز.'],
      ['المشغلون والراتب ورأس المال العامل ومدة الإنشاء', 'معادلة Turton للمشغلين (20 معدة رئيسية، تشغيل نهاري) والقيم الافتراضية لنموذج الصفحة الواحدة', 'انظر «التقديرات المستخدمة» في النتائج.'],
      ['قواعد المنطقة (الدقم)', 'إعفاء من ضريبة الدخل 10 سنوات؛ لا ضريبة قيمة مضافة على المشتريات داخل المنطقة؛ إعفاء جمركي', 'بموافقة الهيئة العامة للمناطق الاقتصادية الخاصة والمناطق الحرة.'],
      ['التمويل والحد الأدنى للعائد المقبول', 'قرض 70% بفائدة 6.5% على 15 سنة؛ الحد الأدنى للعائد 8%', 'قيم نموذجية لمرحلة الفرز لأصل طاقة متعاقد عليه؛ استبدلها بشروط المقرض.'],
      ['الأرض', 'غير محسوبة (0 ر.ع.)', 'لا يوجد سعر منشور لأراضي منطقة الدقم أو مناطق الهيدروجين.']]);
    return p;
  }

  function meohSalalah() {
    const R = E.REF_PLANTS.methanol;
    const fci = R.cost * USD * E.CEPCI[E.CEPCI_NOW] / E.CEPCI[R.year];
    const gcalLhv = 7.4, hhvLhv = 1.109, mmbtuHhv = r2(gcalLhv * 4.1868 / 1.055056 * hhvLhv);
    const gasUsd = 5.25, gas = r2(mmbtuHhv * gasUsd * USD), price = r2(352 * USD), util = r2(10 * USD);
    const p = caseProject('meohSalalah', {
      product: 'Methanol (FOB Salalah)', plantType: 'fluid', unit: 'tonnes', capacity: 1000000, price, location: 'salalah', marr: 10,
      inv: { method: 'scale', ref: 'methanol' }, raw: gas, util,
      buildYears: 3, npEquip: 60, wcPct: 3, exportPct: 100, loanPct: 60, loanRate: 7, loanYears: 10
    }, { name: 'CASE STUDY — 1 million t/yr natural-gas methanol plant, Salalah Free Zone', sector: 'manufacturing',
      description: 'Teaching case: new 3,000 t/day steam-reforming methanol plant with captive utilities, sized like the existing Salalah plant; methanol exported FOB Salalah. Operating costs other than gas use the textbook factors (Peters & Timmerhaus, Turton).' },
    { name: 'دراسة حالة — مصنع ميثانول من الغاز الطبيعي بطاقة مليون طن سنويًا، المنطقة الحرة بصلالة', description: 'حالة تعليمية: مصنع جديد لإعادة تشكيل الميثانول بالبخار بطاقة 3,000 طن/يوم مع مرافق خاصة، بحجم مصنع صلالة القائم؛ يُصدَّر الميثانول تسليم ظهر السفينة في صلالة. تكاليف التشغيل غير الغاز محسوبة بالمعاملات المرجعية (Peters & Timmerhaus، Turton).', product: 'الميثانول (تسليم ظهر السفينة، صلالة)' });
    p.impact = Object.assign(p.impact, { omaniPct: 60, envEnergy: 'Natural gas ' + Math.round(mmbtuHhv * 900000 / 1e6) + ' million MMBtu/yr at 900,000 t', envWater: 'Seawater cooling and captive desalination', envEmissions: 'Process and fuel CO₂ from reforming — quantify in an EIA' });
    p.reliability = { capex: 'research', revenue: 'research', opex: 'estimate', fin: 'estimate' };
    const n = x => x.toLocaleString('en-US');
    p.caseSources = [
      row('Exchange rate', '1 USD = 0.3845 OMR', 'published', 'peg'),
      row('Reference plant cost', 'USD 900 million for 3,000 t/day ≈ 1 million t/yr (2010)', 'published', 'smcCost'),
      row('Fixed capital, six-tenths rule', 'Same capacity (ratio 1.0), so USD 900m × CEPCI 800 ÷ 550.8 = USD ' + Math.round(R.cost * 800 / 550.8 / 1e6) + 'm → OMR ' + n(r0(fci)), 'derived', 'cepci', 'Index escalation over 14 years is approximate; the tool shows −30% / +50%.'),
      row('Gas use', '7.4 Gcal/t (LHV) = 29.4 MMBtu/t LHV × 1.109 (HHV/LHV) = ' + mmbtuHhv + ' MMBtu/t (GHV)', 'derived', 'gasUse', 'The Salalah plant\'s gas allocation (about 4 million Sm³/day) implies more, because it also runs captive power and desalination — test +40% gas use in the sensitivity.'),
      row('Gas price → raw materials per tonne', 'USD 5.25/MMBtu (GHV) → OMR ' + gas + ' per tonne of methanol', 'published', 'gasPrice', 'Fertiliser contract; methanol contracts are not published. Held flat (real terms) although the contract escalates 3% a year.'),
      row('Methanol price', 'USD 352/t (2025 average of Methanex quarterly realized prices) → OMR ' + price + '/t', 'derived', 'meohPrice', 'Asian posted prices rose to USD 620–740/t in 2026 during the Strait of Hormuz disruption; compare with the minimum selling price.'),
      row('Catalysts, chemicals and utilities', 'USD 10/t → OMR ' + util + '/t', 'assumption', 'assume'),
      row('Labour, maintenance, overhead, insurance, general expenses', 'Textbook factors: maintenance 3% of fixed capital, overhead 60% of labour and maintenance, selling and R&D 5% of sales, insurance 1%; Turton operator equation with 60 major equipment items', 'assumption', 'assume', 'Screening-level factors from Peters & Timmerhaus; replace with quotes when you have them. See “Estimates used” in the results.'),
      row('Working capital and construction time', '3% of fixed capital (about 40 days of sales) instead of the textbook 15%; 3 years to build', 'assumption', 'assume'),
      row('Zone rules (Salalah Free Zone)', '10-year income tax exemption; no VAT on purchases inside the zone; customs exemption', 'published', 'zones', 'Subject to approval.'),
      row('Financing and MARR', '60% loan at 7% over 10 years; MARR 10%', 'assumption', 'assume', 'Typical screening-level values; replace with lender terms and your cost of capital.'),
      row('Land', 'Not costed (OMR 0)', 'assumption', 'assume', 'No published land rate for Salalah Free Zone.')
    ];
    addAr(p.caseSources, [
      ['سعر الصرف', '1 دولار = 0.3845 ر.ع.', ''],
      ['تكلفة المصنع المرجعي', '900 مليون دولار لمصنع 3,000 طن/يوم ≈ مليون طن/سنة (2010)', ''],
      ['رأس المال الثابت، قاعدة الستة أعشار', 'الطاقة نفسها (نسبة 1.0)، إذن 900 مليون × 800 ÷ 550.8 = ' + Math.round(R.cost * 800 / 550.8 / 1e6) + ' مليون دولار ← ' + n(r0(fci)) + ' ر.ع.', 'تحديث التكلفة بالمؤشر على مدى 14 سنة تقريبي؛ تعرض الأداة نطاق −30% / +50%.'],
      ['استهلاك الغاز', '7.4 جيجا كالوري/طن (القيمة الدنيا) = 29.4 مليون وحدة حرارية × 1.109 = ' + mmbtuHhv + ' مليون وحدة حرارية/طن (القيمة العليا)', 'حصة غاز مصنع صلالة (نحو 4 ملايين م³ قياسي يوميًا) تشير إلى أكثر، لأنه يشغّل أيضًا محطة كهرباء وتحلية خاصة — جرّب زيادة 40% في استهلاك الغاز.'],
      ['سعر الغاز ← المواد الخام لكل طن', '5.25 دولار/مليون وحدة حرارية ← ' + gas + ' ر.ع. لكل طن ميثانول', 'عقد لشركة أسمدة؛ عقود الميثانول غير منشورة. ثُبّت السعر (بالقيمة الحقيقية) مع أن العقد يزيد 3% سنويًا.'],
      ['سعر الميثانول', '352 دولار/طن (متوسط أسعار ميثانكس المحققة الفصلية 2025) ← ' + price + ' ر.ع./طن', 'ارتفعت الأسعار المعلنة في آسيا إلى 620–740 دولار/طن في 2026 أثناء اضطراب مضيق هرمز؛ قارنها بأدنى سعر بيع.'],
      ['المحفزات والكيماويات والمرافق', '10 دولار/طن ← ' + util + ' ر.ع./طن', ''],
      ['العمالة والصيانة والنفقات العامة والتأمين والمصروفات العامة', 'معاملات مرجعية: صيانة 3% من رأس المال الثابت، نفقات عامة 60% من العمالة والصيانة، بيع وبحث 5% من المبيعات، تأمين 1%؛ معادلة Turton للمشغلين بـ60 معدة رئيسية', 'معاملات مرحلة الفرز من Peters & Timmerhaus؛ استبدلها بعروض أسعار عند توفرها. انظر «التقديرات المستخدمة» في النتائج.'],
      ['رأس المال العامل ومدة الإنشاء', '3% من رأس المال الثابت (نحو 40 يومًا من المبيعات) بدل 15% المرجعية؛ 3 سنوات للبناء', ''],
      ['قواعد المنطقة (صلالة الحرة)', 'إعفاء من ضريبة الدخل 10 سنوات؛ لا ضريبة قيمة مضافة على المشتريات داخل المنطقة؛ إعفاء جمركي', 'بموافقة الجهة المختصة.'],
      ['التمويل والحد الأدنى للعائد المقبول', 'قرض 60% بفائدة 7% على 10 سنوات؛ الحد الأدنى للعائد 10%', 'قيم نموذجية لمرحلة الفرز؛ استبدلها بشروط المقرض وتكلفة رأس مالك.'],
      ['الأرض', 'غير محسوبة (0 ر.ع.)', 'لا يوجد سعر منشور لأراضي المنطقة الحرة بصلالة.']]);
    return p;
  }

  /* Cost reduction: a factory replaces part of its grid electricity with its own solar PV plant. */
  function pvRusayl() {
    const kw = 2000, usdKw = 1133, kwhKw = 1.5e9 / 500e3, tariff = 0.025;
    const total = r0(kw * usdKw * USD), kwh = kw * kwhKw, saving = r0(kwh * tariff);
    const p = caseProject('pvRusayl', {
      kind: 'saving', savMode: 'direct', afterIncl: 'no', plantType: 'power', saving, location: 'rusayl', marr: 10,
      inv: { method: 'total', total }, life: 25
    }, { name: 'CASE STUDY — 2 MW solar PV to cut a factory’s electricity bill, Rusayl Industrial City', sector: 'manufacturing',
      description: 'Teaching case for a cost-reduction project: an existing factory builds a 2 MWac solar PV plant on its site and uses all the output itself, buying that much less electricity from the grid.' },
    { name: 'دراسة حالة — محطة شمسية 2 ميجاواط لخفض فاتورة كهرباء مصنع، مدينة الرسيل الصناعية', description: 'حالة تعليمية لمشروع خفض تكاليف: مصنع قائم يبني محطة طاقة شمسية 2 ميجاواط في موقعه ويستهلك إنتاجها كله، فيشتري كهرباء أقل بالقدر نفسه من الشبكة.', product: 'الوفر السنوي في التكاليف' });
    p.reliability = { capex: 'research', revenue: 'research', opex: 'estimate', fin: 'estimate' };
    const n = x => x.toLocaleString('en-US');
    p.caseSources = [
      row('Exchange rate', '1 USD = 0.3845 OMR', 'published', 'peg'),
      row('Investment', '2,000 kW × USD 1,133/kW = USD ' + n(kw * usdKw) + ' → OMR ' + n(total), 'derived', 'ireCost', 'Regional average for utility-scale plants; a 2 MW plant at a factory may cost more. Manah 1 in Oman cost USD 1,084/kW, which is close.'),
      row('Electricity produced', '1.5 billion kWh ÷ 500 MW = 3,000 kWh per kW a year → ' + n(kwh) + ' kWh', 'derived', 'manahYield', 'Manah 1 is a large plant in Ad Dakhiliyah; check the yield for the factory site. Panel ageing (about 0.5% a year) is not modelled.'),
      row('Price of the grid electricity avoided', '25 baisa per kWh (non-residential tariff)', 'published', 'elecTariff', 'Large users on the cost-reflective tariff pay a different rate; use your own bill.'),
      row('Yearly saving', n(kwh) + ' kWh × OMR 0.025 = OMR ' + n(saving), 'derived', 'assume', 'Assumes the factory uses all the solar output during the day, so none is exported.'),
      row('Maintenance 2%, insurance 1%, 25-year life, 1-year build, no extra staff', 'Defaults of the one-page form for a power plant and a cost-reduction project', 'assumption', 'assume', 'See “Estimates used” in the results.'),
      row('Location (Rusayl, Madayn)', 'Customs exemption on imported machinery for a licensed industry; VAT as on the mainland; no tax holiday applied', 'published', 'zones', 'The Madayn 5-year profit tax exemption is not applied until the Tax Authority confirms it.'),
      row('MARR', '10%', 'assumption', 'assume', 'Replace with your own cost of capital.')
    ];
    addAr(p.caseSources, [
      ['سعر الصرف', '1 دولار = 0.3845 ر.ع.', ''],
      ['الاستثمار', '2,000 كيلوواط × 1,133 دولار/كيلوواط = ' + n(kw * usdKw) + ' دولار ← ' + n(total) + ' ر.ع.', 'متوسط إقليمي للمحطات الكبيرة؛ قد تكلف محطة 2 ميجاواط في مصنع أكثر. كلفت منح 1 في عُمان 1,084 دولار/كيلوواط، وهو قريب.'],
      ['الكهرباء المنتجة', '1.5 مليار كيلوواط ساعة ÷ 500 ميجاواط = 3,000 كيلوواط ساعة لكل كيلوواط سنويًا ← ' + n(kwh) + ' كيلوواط ساعة', 'منح 1 محطة كبيرة في الداخلية؛ تحقق من الإنتاج في موقع المصنع. لا يُنمذج تقادم الألواح (نحو 0.5% سنويًا).'],
      ['سعر كهرباء الشبكة الموفَّرة', '25 بيسة لكل كيلوواط ساعة (تعرفة غير السكني)', 'المستهلكون الكبار على التعرفة العاكسة للتكلفة يدفعون سعرًا مختلفًا؛ استخدم فاتورتك.'],
      ['الوفر السنوي', n(kwh) + ' كيلوواط ساعة × 0.025 ر.ع. = ' + n(saving) + ' ر.ع.', 'يفترض أن المصنع يستهلك كل إنتاج الطاقة الشمسية نهارًا، فلا يُصدَّر شيء.'],
      ['صيانة 2%، تأمين 1%، عمر 25 سنة، سنة للإنشاء، دون موظفين إضافيين', 'القيم الافتراضية لنموذج الصفحة الواحدة لمحطة طاقة ولمشروع خفض تكاليف', 'انظر «التقديرات المستخدمة» في النتائج.'],
      ['الموقع (الرسيل، مدائن)', 'إعفاء جمركي على الآلات المستوردة لصناعة مرخصة؛ ضريبة القيمة المضافة كما في البر الرئيسي؛ لا إعفاء ضريبي مطبق', 'لا يُطبق إعفاء مدائن من ضريبة الأرباح 5 سنوات حتى تؤكده جهاز الضرائب.'],
      ['الحد الأدنى للعائد المقبول', '10%', 'استبدله بتكلفة رأس مالك.']]);
    return p;
  }

  E.CASES = { h2duqm: h2duqm, meohSalalah: meohSalalah, pvRusayl: pvRusayl };
  E.caseStudy = function (key) { const f = E.CASES[key]; if (!f) return null; const p = f(); p.id = E.uid(); return p; };
})(typeof window !== 'undefined' ? window : globalThis);
/* Oman Project Feasibility Checker — engine module: the one-page input model.
 * The user gives a few facts (product, capacity, price, location, MARR, how the investment is known, raw materials).
 * Everything else is ESTIMATED with plant-design rules of thumb and can be overridden field by field:
 *   - fixed capital: given total, six-tenths rule from a reference plant (escalated with CEPCI), or Lang factor × equipment cost
 *   - operating labour: Turton's operator equation; other operating costs: Turton's manufacturing-cost factors
 *   - working capital 15% of fixed capital (Turton); Oman tax, VAT, customs and zone rules from the location
 * applySimple() writes the full project model from p.simple, so results, risk tools and exports work unchanged.
 * Part of window.OFCEngine. Pure functions, no DOM. */
(function (root) {
  'use strict';
  const E = root.OFCEngine; const { num, clamp, hasV } = E._util;
  const USD = 0.3845; // OMR per USD, fixed peg (1 OMR = 2.6008 USD)

  /* Chemical Engineering Plant Cost Index, annual averages (Chemical Engineering magazine); 2024 ≈ 800. */
  E.CEPCI = { 2001: 394.3, 2002: 395.6, 2003: 402.0, 2004: 444.2, 2005: 468.2, 2006: 499.6, 2007: 525.4, 2008: 575.4, 2009: 521.9, 2010: 550.8,
    2011: 585.7, 2012: 584.6, 2013: 567.3, 2014: 576.1, 2015: 556.8, 2016: 541.7, 2017: 567.5, 2018: 603.1, 2019: 607.5, 2020: 596.2,
    2021: 708.0, 2022: 816.0, 2023: 797.9, 2024: 800.0 };
  E.CEPCI_NOW = 2024;
  /* Lang factors: fixed capital ÷ delivered cost of the main equipment (Lang 1948, as given by Turton et al.). */
  E.LANG = { solid: 3.10, mixed: 3.63, fluid: 4.74 };
  /* Reference library: plants with a published capital cost, for the six-tenths rule and for the AI to pick from.
   * Figures are as reported by the company or the press (not audited); 'scope' says what the figure covers.
   * cap is output per year in 'unit'; year is the money-of-day year used with CEPCI (capped at E.CEPCI_NOW). */
  E.REF_PLANTS = {
    methanol: { unit: 'tonnes', plantType: 'fluid', cap: 1000000, cost: 900e6, cur: 'USD', year: 2010, exp: 0.6,
      name: ['Methanol, natural-gas steam reforming (Salalah Methanol, 3,000 t/day)', 'الميثانول بإعادة تشكيل الغاز الطبيعي (ميثانول صلالة، 3,000 طن/يوم)'],
      product: ['methanol', 'الميثانول'],
      scope: ['Total plant cost, start-up 2010; includes seawater intake, captive power, desalination, utilities and export loading', 'التكلفة الكلية للمصنع، بدء التشغيل 2010؛ تشمل مأخذ مياه البحر والطاقة الذاتية والتحلية والمرافق ومرافق التصدير'],
      src: 'Salalah Methanol Company: about USD 900 million, start-up 2010 (Zawya / Oman Observer, 2010)', url: 'https://www.zawya.com/en/business/salalah-methanol-project-set-for-commercial-launch-in-april-a661wlr2', url2: 'https://oq.com/en/products/intermediates/methanol' },
    urea: { unit: 'tonnes', plantType: 'mixed', cap: 1650000, cost: 969e6, cur: 'USD', year: 2005, exp: 0.6,
      name: ['Urea from natural gas via ammonia (OMIFCO, Sur: 1.65 Mt/yr urea)', 'اليوريا من الغاز الطبيعي عبر الأمونيا (عُمانية هندية للأسمدة، صور: 1.65 مليون طن/سنة)'],
      product: ['urea', 'اليوريا'],
      scope: ['Total project cost of the two-train ammonia–urea complex, start-up 2005–06; also exports about 0.25 Mt/yr surplus ammonia', 'التكلفة الكلية لمجمع الأمونيا واليوريا بخطين، بدء التشغيل 2005–2006؛ يصدّر أيضًا نحو 0.25 مليون طن/سنة أمونيا فائضة'],
      src: 'Lok Sabha answer: total project cost USD 969 million; capacity 1.65 Mt/yr urea (Zawya, 2006)', url: 'https://eparlib.nic.in/bitstream/123456789/574419/1/9425.pdf', url2: 'https://www.zawya.com/en/business/oman-1bn-omifco-plant-inaugurated-in-sur-pn053sd7' },
    aluminium: { unit: 'tonnes', plantType: 'solids', cap: 360000, cost: 2.4e9, cur: 'USD', year: 2008, exp: 0.6,
      name: ['Primary aluminium smelter (Sohar Aluminium, 360,000 t/yr)', 'مصهر الألمنيوم الأولي (صحار للألمنيوم، 360,000 طن/سنة)'],
      product: ['aluminium', 'الألمنيوم'],
      scope: ['Total project cost, first metal 2008; includes the carbon (anode) plant, a dedicated 1,000 MW power plant and port facilities', 'التكلفة الكلية للمشروع، أول إنتاج 2008؛ تشمل مصنع الأنودات ومحطة كهرباء مخصصة 1,000 ميجاواط ومرافق الميناء'],
      src: 'Sohar Aluminium: USD 2.4 billion, 360,000 t/yr (Gulf Construction, 2009; IJGlobal, 2006)', url: 'https://www.gulfconstructiononline.com/Article/10773/Sohar_smelter_is_inaugurated', url2: 'https://ijglobal.com/articles/114256/sohar-aluminium-no-clubbing' },
    sugar: { unit: 'tonnes', plantType: 'mixed', cap: 1000000, cost: 150e6, cur: 'OMR', year: 2024, exp: 0.6,
      name: ['Refined sugar from raw cane sugar (Oman Sugar Refinery, Sohar: 1 Mt/yr)', 'السكر المكرر من السكر الخام (مصفاة عُمان للسكر، صحار: مليون طن/سنة)'],
      product: ['refined sugar', 'السكر المكرر'],
      scope: ['Investment of more than OMR 150 million, opened December 2025 (taken as 2024 money); includes storage for 500,000 t raw and 70,000 t refined sugar', 'استثمار يزيد على 150 مليون ر.ع.، افتُتح ديسمبر 2025 (احتُسب بأسعار 2024)؛ يشمل تخزين 500,000 طن سكر خام و70,000 طن سكر مكرر'],
      src: 'Oman Sugar Refinery: more than OMR 150 million, 1 Mt/yr (Muscat Daily, Dec 2025)', url: 'https://www.muscatdaily.com/2025/12/15/oman-inaugurates-first-ro150mn-sugar-refinery', url2: 'https://tejarah.gov.om/media/news/haiwib5jr9cwi0pc83ne21i0' },
    refinery: { unit: 'm3', plantType: 'fluid', cap: 13347000, cost: 9e9, cur: 'USD', year: 2022, exp: 0.6,
      name: ['Crude oil refinery (Duqm, 230,000 barrels/day ≈ 13.3 million m³/yr of crude)', 'مصفاة نفط خام (الدقم، 230,000 برميل/يوم ≈ 13.3 مليون م³/سنة من الخام)'],
      product: ['crude oil refining (capacity as m³ of crude per year)', 'تكرير النفط الخام (الطاقة بالمتر المكعب من الخام سنويًا)'],
      scope: ['Total project cost reported as about USD 9 billion, built 2018–2023; includes crude storage at Ras Markaz, an 80 km pipeline and a product export terminal. Capacity converted at 0.159 m³ per barrel', 'التكلفة الكلية المعلنة نحو 9 مليارات دولار، بُنيت 2018–2023؛ تشمل تخزين الخام في رأس مركز وخط أنابيب 80 كم ومرفأ تصدير المنتجات. حُوّلت الطاقة بمعدل 0.159 م³ للبرميل'],
      src: 'S&P Global (Feb 2024): the USD 9 billion Duqm refinery, 230,000 b/d', url: 'https://www.spglobal.com/commodityinsights/en/market-insights/latest-news/oil/020724-omans-duqm-refinery-finds-plenty-of-buyers-before-official-start', url2: 'https://theenergyyear.com/?p=44067' },
    desalSmall: { unit: 'm3', plantType: 'fluid', cap: 36500000, cost: 129e6, cur: 'USD', year: 2022, exp: 0.6,
      name: ['Seawater reverse-osmosis desalination (Barka 5 IWP: 100,000 m³/day)', 'تحلية مياه البحر بالتناضح العكسي (بركاء 5: 100,000 م³/يوم)'],
      product: ['desalinated water', 'المياه المحلاة'],
      scope: ['Reported project cost USD 129 million; commercial operation 2024. Capacity is 100,000 m³/day × 365', 'تكلفة المشروع المعلنة 129 مليون دولار؛ التشغيل التجاري 2024. الطاقة 100,000 م³/يوم × 365'],
      src: 'Oman Observer: Barka 5, 100,000 m³/day, USD 129 million', url: 'https://www.omanobserver.om/article/3694/Business/companies-set-up-to-build-operate-two-new-water-projects-in-oman' },
    desalLarge: { unit: 'm3', plantType: 'fluid', cap: 109500000, cost: 125e6, cur: 'OMR', year: 2024, exp: 0.6,
      name: ['Seawater reverse-osmosis desalination (Ghubrah 3: 300,000 m³/day)', 'تحلية مياه البحر بالتناضح العكسي (الغبرة 3: 300,000 م³/يوم)'],
      product: ['desalinated water', 'المياه المحلاة'],
      scope: ['Agreement value OMR 125 million (May 2024), including a 45,000 m³ potable water tank. Capacity is 300,000 m³/day × 365', 'قيمة الاتفاقية 125 مليون ر.ع. (مايو 2024)، تشمل خزان مياه شرب 45,000 م³. الطاقة 300,000 م³/يوم × 365'],
      src: 'Muscat Daily (May 2024): Ghubrah 3, OMR 125 million, 300,000 m³/day', url: 'https://www.pressreader.com/oman/muscat-daily/20240513/281526526151076' },
    greenH2: { unit: 'tonnes', plantType: 'power', cap: 219000, cost: 8.4e9, cur: 'USD', year: 2023, exp: 0.6,
      name: ['Green hydrogen by electrolysis, delivered as ammonia (NEOM, Saudi Arabia: 600 t H₂/day)', 'الهيدروجين الأخضر بالتحليل الكهربائي، يُسلَّم أمونيا (نيوم، السعودية: 600 طن هيدروجين/يوم)'],
      product: ['green hydrogen', 'الهيدروجين الأخضر'],
      scope: ['Total investment at financial close, May 2023; includes up to 4 GW of solar and wind power, electrolysers and the ammonia plant. Capacity 600 t/day ≈ 219,000 t/yr of hydrogen', 'إجمالي الاستثمار عند الإغلاق المالي، مايو 2023؛ يشمل حتى 4 جيجاواط طاقة شمسية ورياح والمحللات الكهربائية ومصنع الأمونيا. الطاقة 600 طن/يوم ≈ 219,000 طن/سنة هيدروجين'],
      src: 'NEOM Green Hydrogen Company: USD 8.4 billion, up to 600 t/day hydrogen (2023)', url: 'https://www.neom.com/en-us/newsroom/neom-green-hydrogen-investment', url2: 'https://www.enerdata.net/publications/daily-energy-news/saudi-arabias-acwa-reaches-financial-close-us84bn-hydrogen-project.html' }
  };
  /* Turton et al., Analysis, Synthesis and Design of Chemical Processes — factors for the cost of manufacturing (Table 8.2). */
  E.TURTON = { supLab: 0.33, supplies: 0.009, ovhOL: 0.708, ovhF: 0.036, admOL: 0.177, admF: 0.009, depr: 0.10 };
  /* Operating-cost factors used by the one-page form (Peters, Timmerhaus & West, ch. 6, with Turton's labour terms):
   * supervision and laboratory 33% of operating labour; operating supplies 15% of maintenance (10–20%);
   * plant overhead ovhPct% of labour + supervision + maintenance (50–70%); administration 17.7% of operating labour;
   * selling, distribution and R&D genPct% of sales revenue (distribution and selling 2–20%, R&D 2–5%; bulk commodities at the low end).
   * Unlike charging overhead and general expenses on fixed capital (and on depreciation), these do not inflate the fixed costs of large, capital-intensive plants. */
  E.OPEX_F = { supLab: 0.33, suppliesOfMaint: 0.15, admOL: 0.177 };
  /* Split of an estimated fixed capital into asset groups, used only for depreciation lives (typical breakdown, Peters & Timmerhaus). */
  E.FCI_SPLIT = { equipment: 0.45, installation: 0.15, building: 0.10, infrastructure: 0.15, engineering: 0.15 };
  E.SIMPLE_PRESETS = ['sohar', 'duqm', 'salalah', 'rusayl', 'soharInd', 'raysut', 'muscat', 'other'];

  /* Defaults for everything the user may skip: value + basis key (the app shows the basis). */
  E.SIMPLE_EST = {
    utilization: [90, 'b_assume'], firstYear: [75, 'b_assume'], buildYears: [2, 'b_assume'], life: [20, 'b_assume'],
    days: [330, 'b_assume'], hours: [24, 'b_assume'], npEquip: [10, 'b_assume'], solidsSteps: [0, 'b_assume'], salary: [800, 'b_salary'],
    // where the source gives a range, the favourable end is used (the user's rule): maintenance 2%, insurance 0.4%, overhead 50%, working capital 10%
    maintPct: [2, 'b_ptFluid'], insPct: [0.4, 'b_insOman'], genPct: [4, 'b_ptGen'], ovhPct: [50, 'b_ptOvh'], wcPct: [10, 'b_wcRange'], contPct: [0, 'b_contIncl'],
    loanPct: [0, 'b_equity'], loanRate: [7, 'b_assume'], loanYears: [10, 'b_assume'],
    importPct: [0, 'b_assume'], rawImportPct: [0, 'b_assume'], exportPct: [0, 'b_assume'], priceEsc: [0, 'b_real'], costEsc: [0, 'b_real'], other: [0, 'b_none'], landArea: [0, 'b_none']
  };
  E.defaultSimple = () => ({ v: 1, aiNotes: {}, aiSet: {}, userSet: {}, desc: '', aiQA: [], savMode: 'compare', costNow: '', costAfter: '', afterIncl: '', alts: ['', ''], kind: 'product', plantType: 'fluid', saving: '', product: '', unit: 'tonnes', capacity: '', price: '', location: 'muscat', marr: 8,
    inv: { method: 'ai', total: '', ref: 'methanol', refCost: '', refCur: 'USD', refCap: '', refYear: '', exp: '', pec: '', pecCur: 'USD', lang: '' },
    raw: '', util: '', kwh: '', water: '', vatRecovery: 'full' });

  /* Type of plant: sets the defaults that differ between kinds of plant (Lang factor, maintenance, labour, overhead,
   * general expenses, working capital, build time, operating pattern). Values not listed fall back to E.SIMPLE_EST.
   * Ranges: Peters, Timmerhaus & West (maintenance 2–6% simple, 5–9% average, 7–11% severe-duty processes);
   * Turton et al. (chemical-plant factors); power/electrolysis values are screening assumptions, labelled as such. */
  E.PLANT_TYPES = {
    fluid: { lang: 'fluid', d: {} },
    mixed: { lang: 'mixed', d: { maintPct: [5, 'b_ptAvg'], solidsSteps: [1, 'b_typeMixed'] } },
    solids: { lang: 'solid', d: { maintPct: [7, 'b_ptSevere'], solidsSteps: [2, 'b_typeSolids'], npEquip: [6, 'b_typeSolids'] } },
    light: { lang: 'solid', d: { maintPct: [2, 'b_ptSimple'], genPct: [10, 'b_ptGenLight'], solidsSteps: [1, 'b_typeLight'], npEquip: [6, 'b_typeLight'], hours: [16, 'b_typeLight'], days: [300, 'b_typeLight'], buildYears: [1, 'b_typeLight'] } },
    power: { lang: 'mixed', d: { maintPct: [2, 'b_omPower'], npEquip: [5, 'b_typePower'], ovhPct: [20, 'b_lowStaff'], genPct: [2, 'b_lowStaff'], wcPct: [2, 'b_wcPower'], days: [365, 'b_typePower'] } }
  };
  /* A cost-reduction project changes an existing plant: no new sales, no new overhead or working capital unless entered. */
  E.SAVING_EST = { utilization: [100, 'b_saving'], firstYear: [100, 'b_saving'], buildYears: [1, 'b_saving'], life: [10, 'b_saving'], npEquip: [0, 'b_saving'],
    genPct: [0, 'b_saving'], ovhPct: [0, 'b_saving'], wcPct: [0, 'b_saving'] };
  /** The default for one optional box, given the kind of project and type of plant: [value, basis]. */
  E.simpleDefault = function (s, k) {
    if (s && s.kind === 'saving' && E.SAVING_EST[k]) return E.SAVING_EST[k];
    const T = E.PLANT_TYPES[(s && s.plantType) || 'fluid'] || E.PLANT_TYPES.fluid;
    return T.d[k] || E.SIMPLE_EST[k];
  };
  /** Lang factor key: the one chosen, else the plant type's. */
  E.simpleLangKey = s => { const I = (s && s.inv) || {}; return E.LANG[I.lang] ? I.lang : (E.PLANT_TYPES[(s && s.plantType) || 'fluid'] || E.PLANT_TYPES.fluid).lang; };
  const pick = (s, k) => hasV(s[k]) ? num(s[k]) : E.simpleDefault(s, k)[0];
  const isSet = (s, k) => hasV(s[k]);

  /** Fixed capital from the chosen method. Returns { fci, ok, method, detail, low, high } in OMR. */
  E.simpleFci = function (s) {
    const I = s.inv || {}; let m = I.method || 'total';
    if (s.kind === 'saving' && m === 'scale') m = 'total';   // scaling needs a production capacity
    if (m === 'total') { const v = num(I.total); return { fci: v, ok: v > 0, method: m, low: v * 0.85, high: v * 1.15 }; }
    if (m === 'ai') {
      /* Claude supplies a reference (plant, capacity, cost, year, exponent); the scaling and CEPCI escalation are done here, so the arithmetic can be checked. */
      const A = I.ai; if (!A || !(num(A.cost) > 0)) return { fci: 0, ok: false, method: m };
      const yr = Math.min(E.CEPCI_NOW, Math.max(2001, Math.round(num(A.year, E.CEPCI_NOW)))), iThen = E.CEPCI[yr], iNow = E.CEPCI[E.CEPCI_NOW];
      const base = num(A.cost) * (A.cur === 'OMR' ? 1 : USD);
      if (s.kind === 'saving' || !(num(A.cap) > 0)) { const f0 = base * iNow / iThen, f = f0 * E.aiPickFactor(A, I.pick); return { fci: f, fciBase: f0, lowF: num(A.lowF, 0.7), highF: num(A.highF, 1.5), ok: f > 0, method: m, ai: A, refCostOmr: base, refYear: yr, iThen, iNow, ratio: 1, exp: 1, direct: true, low: f0 * num(A.lowF, 0.7), high: f0 * num(A.highF, 1.5) }; }
      const MASS = { tonnes: 1, kg: 0.001 }; let cap = num(s.capacity), problem = null; const u = s.unit || 'tonnes';
      if (u !== A.unit) { if (MASS[u] != null && MASS[A.unit] != null) cap = cap * MASS[u] / MASS[A.unit]; else problem = 'unit'; }
      const exp = Math.min(1, Math.max(0.3, num(A.exp, 0.6))), ratio = cap / num(A.cap);
      const ok = !problem && cap > 0, fci0 = ok ? base * Math.pow(ratio, exp) * iNow / iThen : 0, fci = fci0 * E.aiPickFactor(A, I.pick);
      return { fci, fciBase: fci0, lowF: num(A.lowF, 0.7), highF: num(A.highF, 1.5), ok, problem, method: m, ai: A, refCostOmr: base, refCap: num(A.cap), refYear: yr, exp, iThen, iNow, ratio, refUnit: A.unit, outOfRange: ok && (ratio > 10 || ratio < 0.1), low: fci0 * num(A.lowF, 0.7), high: fci0 * num(A.highF, 1.5) };
    }
    if (m === 'lang') {
      const pec = num(I.pec) * (I.pecCur === 'OMR' ? 1 : USD), f = E.LANG[E.simpleLangKey(s)];
      return { fci: pec * f, ok: pec > 0, method: m, pec, factor: f, low: pec * f * 0.8, high: pec * f * 1.3 };
    }
    const R = I.ref && I.ref !== 'custom' ? E.REF_PLANTS[I.ref] : null;
    const refCost = R ? R.cost : num(I.refCost), refCur = R ? R.cur : (I.refCur || 'USD'), refCap = R ? R.cap : num(I.refCap);
    const refYear = R ? R.year : Math.round(num(I.refYear, E.CEPCI_NOW)), exp = hasV(I.exp) ? num(I.exp) : (R ? R.exp : 0.6);
    const iThen = E.CEPCI[refYear] || null, iNow = E.CEPCI[E.CEPCI_NOW];
    // a built-in reference is only valid for the same kind of output and the same type of plant
    const MASS = { tonnes: 1, kg: 0.001 };
    let cap = num(s.capacity), problem = null;
    if (R) {
      const u = s.unit || 'tonnes';
      if (u !== R.unit) { if (MASS[u] != null && MASS[R.unit] != null) cap = cap * MASS[u] / MASS[R.unit]; else problem = 'unit'; }
      if (!problem && R.plantType && (s.plantType || 'fluid') !== R.plantType) problem = 'type';
    }
    const ok = !problem && refCost > 0 && refCap > 0 && cap > 0 && !!iThen;
    const base = refCost * (refCur === 'OMR' ? 1 : USD);
    const fci = ok ? base * Math.pow(cap / refCap, exp) * iNow / iThen : 0;
    const ratio = refCap > 0 ? cap / refCap : 0;
    // the six-tenths rule is only reliable within about a tenfold change in capacity
    return { fci, ok, problem, method: m, refCostOmr: base, refCap, refYear, exp, iThen, iNow, ratio, outOfRange: ok && (ratio > 10 || ratio < 0.1), low: fci * 0.7, high: fci * 1.5, refUnit: R ? R.unit : null, refType: R ? R.plantType : null };
  };

  /** Low / base / high multiplier of an AI investment estimate (AACE class 5 by default: −30% / +50%). */
  E.aiPickFactor = (A, pick) => pick === 'low' ? num(A && A.lowF, 0.7) : pick === 'high' ? num(A && A.highF, 1.5) : 1;
  /** Yearly saving of a cost-reduction project: typed directly, or operating cost now minus cost after the change. */
  E.simpleSaving = s => s.savMode === 'compare' ? (hasV(s.costNow) && hasV(s.costAfter) ? num(s.costNow) - num(s.costAfter) : 0) : num(s.saving);
  /** Yearly cost increase when the expected cost is higher than today's (0 otherwise): shown instead of a saving. */
  E.simpleCostUp = s => s.savMode === 'compare' && hasV(s.costNow) && hasV(s.costAfter) && num(s.costAfter) > num(s.costNow) ? num(s.costAfter) - num(s.costNow) : 0;
  /** NPV, IRR and fixed capital for other values of a few inputs, everything else unchanged (used for the low/base/high investment and capacity options). */
  /** Change the capacity of the one-page project; an investment entered as a total is rescaled with the six-tenths rule (the AI and scale methods scale by themselves). */
  E.simpleScaleCapacity = function (sv, capacity) {
    if (sv.inv && (sv.inv.method === 'total' || sv.inv.method === 'lang') && num(sv.capacity) > 0) { const F0 = E.simpleFci(sv); sv.inv = Object.assign(sv.inv, { method: 'total', total: F0.fci * Math.pow(num(capacity) / num(sv.capacity), 0.6) }); }
    sv.capacity = capacity; return sv;
  };
  E.simpleVariant = function (p, patch, lang) {
    const q = JSON.parse(JSON.stringify(p)); const sv = q.simple;
    if (patch.pick) sv.inv.pick = patch.pick;
    if (patch.capacity != null) E.simpleScaleCapacity(sv, patch.capacity);
    if (patch.set) Object.assign(sv, patch.set);
    if (patch.fciMult != null) { const F0 = E.simpleFci(sv); sv.inv = Object.assign({}, sv.inv, { method: 'total', total: F0.fci * patch.fciMult }); }
    if (patch.location) { if (patch.location !== sv.location) delete sv.landRate; sv.location = patch.location; }   // another site: its own published land rate
    E.applySimple(q, lang || 'en');
    if (patch.taxYears != null) { q.fin.taxHolidayYears = patch.taxYears; q.fin.taxExempt = 'custom'; }
    const r = E.compute(q), m = r.metrics;
    let status = null; if (patch.dec || patch.decFull) { try { status = E.decide(r, E.adverseNpv(q), { liquidity: !!patch.decFull, market: false }).status; } catch (e) { status = null; } }
    let msp = null; if (patch.msp) { try { const M = E.msp(q); msp = M && M.prices && M.prices[0] ? M.prices[0].price : null; } catch (e) { msp = null; } }
    return { fci: E.simpleFci(sv).fci, fixed: m.fixedInvestment, total: m.initialInvestment, wc: m.initialWC, npv: m.npv, irr: m.irr && m.irr.value, payback: m.paybackOp,
      status, paybackDisc: m.paybackDiscOp, tax: (r.rows.tax || []).reduce((a, b) => a + b, 0), capacity: num(sv.capacity), location: sv.location, msp };
  };

  /* ---------- where to build: the same project at each site; only rules with a cited source differ (income-tax holiday, VAT, customs, Madayn land rent) ---------- */
  E.SIMPLE_LOC_ORDER = ['sohar', 'soharInd', 'duqm', 'salalah', 'raysut', 'rusayl', 'muscat'];
  E.SIMPLE_LOC_REGIME = { sohar: 'fz', duqm: 'sez', salalah: 'fz', rusayl: 'madayn', soharInd: 'madayn', raysut: 'madayn', muscat: 'mainland' };
  E.simpleLocCompare = function (p, lang) {
    const s0 = p.simple, area = num(s0.landArea);
    const rentOf = k => { const own = k === s0.location && hasV(s0.landRate); const R = E.landRateFor(k, s0.plantType); const rate = own ? num(s0.landRate) : R.rate;
      return { rate, rent: area > 0 ? area * rate : null, rateKind: own ? 'user' : R.kind, rateSrc: own ? '' : R.src, rateUrl: own ? '' : R.url }; };
    const rows = E.SIMPLE_LOC_ORDER.map(k => Object.assign({ key: k, regime: E.SIMPLE_LOC_REGIME[k], holiday: E.LOC_PRESETS[k].zone === 'zone10' ? 10 : 0 }, rentOf(k), E.simpleVariant(p, { location: k }, lang)));
    // Madayn lists a 5-year profit-tax exemption; it is not in the law the site applies, so it is shown only as a what-if
    const cond = Object.assign({ key: 'rusayl5', regime: 'madayn', conditional: true, holiday: 5 }, rentOf('rusayl'), E.simpleVariant(p, { location: 'rusayl', taxYears: 5 }, lang));
    // a site with no published land rate looks cheaper only because its rent is missing: it is not ranked when the plot area is known
    const ranked = rows.filter(r => !(area > 0 && r.rateKind === 'none')); for (const r of rows) r.unranked = !ranked.includes(r);
    const max = Math.max(...ranked.map(r => r.npv)), tol = Math.max(1000, Math.abs(max) * 0.001);
    const top = ranked.filter(r => r.npv >= max - tol).map(r => r.key);   // sites that tie for the highest NPV
    const best = top.includes(p.simple.location) ? p.simple.location : top[0];
    const spread = max - Math.min(...ranked.map(r => r.npv));
    return { rows, cond, best, top, current: p.simple.location, spread, area };
  };

  /* ---------- the changes the owner controls that raise NPV, applied and compared with the project as entered ---------- */
  E.SIMPLE_CAP_STEPS = [0.5, 0.75, 1.25, 1.5, 2];
  /** At a given set-up (location, capacity), how far each single input would have to move for NPV = 0: price up, raw materials down, CAPEX down.
   * null = that input alone cannot close the gap within the range tried. */
  E.simpleGap = function (p, setup, lang) {
    const s = p.simple, base = E.simpleVariant(p, Object.assign({ msp: true }, setup), lang); if (base.npv >= 0) return { base, ok: true };
    const solve = (mk, lo, hi) => { const f = x => E.simpleVariant(p, Object.assign({}, setup, mk(x)), lang).npv;
      if (f(lo) < 0) return null; let a = lo, b = hi; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (f(m) >= 0) a = m; else b = m; } return a; };
    const price = num(s.price), raw = num(s.raw);
    return { base, ok: false,
      price: base.msp != null && price > 0 ? base.msp / price - 1 : null,
      raw: raw > 0 ? (() => { const x = solve(v => ({ set: { raw: raw * v } }), 0, 1); return x == null ? null : x - 1; })() : null,
      capex: (() => { const x = solve(v => ({ fciMult: v }), 0.1, 1); return x == null ? null : x - 1; })() };
  };
  /* ---------- ways to make it feasible: each option is solved so the project clears the bar with a margin
   * (IRR ≥ MARR + 2 points and NPV ≥ 5% of the investment — the website's own line between borderline and attractive) ---------- */
  E.simpleOptions = function (p, lang) {
    const s = p.simple, sav = s.kind === 'saving', I = E.simpleImprove(p, lang), r = num(s.marr) / 100;
    const setup = sav ? {} : Object.assign({ location: I.loc }, I.cap > 0 ? { capacity: I.cap } : {});
    // 'clears' = the website's own verdict is Attractive: IRR ≥ MARR + 2 points, NPV ≥ 5% of the investment, and NPV stays positive if price, volume, CAPEX or OPEX move 10% the wrong way
    const clears = v => v.status === 'attractive';
    const V = extra => E.simpleVariant(p, Object.assign({ dec: true }, setup, extra), lang);
    const solve = (mk, max) => { if (!clears(V(mk(max)))) return null; let a = 0, b = max; if (clears(V(mk(0)))) return 0;
      for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (clears(V(mk(m)))) b = m; else a = m; } return b; };
    const price = sav ? E.simpleSaving(s) : num(s.price), raw = num(s.raw), fci = I.improved.fixed, fciIn = I.improved.fci;
    const revKey = sav ? 'saving' : 'price';
    const mkRev = x => ({ set: sav ? { savMode: 'direct', saving: price * (1 + x) } : { price: price * (1 + x) } });
    const mkRaw = x => ({ set: { raw: raw * (1 - x) } }), mkCap = x => ({ fciMult: 1 - x });
    const mkMix = x => { const o = mkRev(x); if (!sav && raw > 0) o.set.raw = raw * (1 - x); o.fciMult = 1 - x; return o; };
    const opts = [], setupSteps = I.steps;
    // the cash plan must also hold: if loan repayments leave a funding gap, a longer loan or a smaller loan share is added to the option
    const lp0 = pick(s, 'loanPct'), ly0 = pick(s, 'loanYears');
    const finFix = extra => { if (V(Object.assign({}, extra, { decFull: true })).status === 'attractive') return null;
      for (const ly of [ly0, Math.max(ly0, 12), Math.max(ly0, 15)]) for (let lp = lp0; lp >= 0; lp -= 10) {
        if (ly === ly0 && lp === lp0) continue; const e2 = Object.assign({}, extra, { set: Object.assign({}, extra.set || {}, { loanPct: lp, loanYears: ly }), decFull: true });
        if (V(e2).status === 'attractive') return { lp, ly }; }
      return { fail: true }; };
    const add = (key, x, mk, changes) => { if (x == null) return; const ex = mk(x), F = finFix(ex);
      if (F && !F.fail) { ex.set = Object.assign({}, ex.set || {}, { loanPct: F.lp, loanYears: F.ly }); changes = changes.concat([{ k: 'loan', fromP: lp0, toP: F.lp, fromY: ly0, toY: F.ly, pct: 0 }]); }
      const v = V(ex); opts.push({ key, x, changes, v, setup: setupSteps, finFail: !!(F && F.fail) }); };
    if (setupSteps.length && clears(V({}))) add('setup', 0, () => ({}), []);
    const xr = price > 0 ? solve(mkRev, 3) : null; add('rev', xr, mkRev, xr == null ? [] : [{ k: revKey, from: price, to: price * (1 + xr), pct: xr }]);
    if (!sav && raw > 0) { const x = solve(mkRaw, 1); add('raw', x, mkRaw, x == null ? [] : [{ k: 'raw', from: raw, to: raw * (1 - x), pct: -x }]); }
    { const x = solve(mkCap, 0.9); add('capex', x, mkCap, x == null ? [] : [{ k: 'capex', from: fci, to: fci * (1 - x), pct: -x, total: fciIn * (1 - x) }]); }
    { const x = solve(mkMix, 0.9); add('mix', x, mkMix, x == null ? [] : [{ k: revKey, from: price, to: price * (1 + x), pct: x }].concat(!sav && raw > 0 ? [{ k: 'raw', from: raw, to: raw * (1 - x), pct: -x }] : [], [{ k: 'capex', from: fci, to: fci * (1 - x), pct: -x, total: fciIn * (1 - x) }])); }
    // how hard each change is: price beyond the AI's high estimate, gas/raw cut over 30%, CAPEX cut beyond the −30% accuracy of a class-5 estimate
    const hiP = s.aiNotes && s.aiNotes[revKey] && s.aiNotes[revKey].high ? s.aiNotes[revKey].high : null;
    for (const o of opts) {
      o.flags = [];
      for (const c of o.changes) {
        if ((c.k === 'price' || c.k === 'saving') && ((hiP && c.to > hiP * 1.0001) || c.pct > 0.3)) o.flags.push(hiP && c.to > hiP ? 'f_priceHigh' : 'f_big');
        if (c.k === 'raw' && -c.pct > 0.3) o.flags.push('f_rawBig');
        if (c.k === 'capex' && -c.pct > 0.3) o.flags.push('f_capexBig');
      }
      if (o.finFail) o.flags.push('f_fin');
      o.effort = (o.key === 'setup' ? 0 : Math.max(...o.changes.map(c => Math.abs(c.pct)))) + 0.5 * o.flags.length + (o.changes.some(c => c.k === 'loan') ? 0.01 : 0);
    }
    opts.sort((a, b) => a.effort - b.effort);
    return { opts, best: opts.length ? opts[0].key : null, setup: setupSteps, cap: I.cap, loc: I.loc, base: I.base };
  };
  E.simpleImprove = function (p, lang) {
    const s = p.simple, base = E.simpleVariant(p, { msp: true }, lang), steps = [];
    const L = E.simpleLocCompare(p, lang), small = v => Math.abs(v) < Math.max(1000, Math.abs(base.npv) * 0.005);
    let loc = s.location, cap = num(s.capacity);
    const bl = L.rows.find(r => r.key === L.best);
    // an existing plant (cost reduction) cannot move
    if (s.kind !== 'saving' && L.best !== s.location && L.best && !small(bl.npv - base.npv)) { steps.push({ k: 'location', from: s.location, to: L.best, gain: bl.npv - base.npv }); loc = L.best; }
    const capTried = [];
    if (s.kind !== 'saving' && cap > 0) {
      // a profitable project: the size with the highest NPV. A losing one: the size with the lowest break-even price —
      // shrinking a loss-making plant makes the loss smaller but moves it further from feasibility, so NPV is not the test there.
      const at = E.simpleVariant(p, { location: loc, msp: true }, lang), byMsp = at.npv < 0;
      const better = (v, b) => byMsp ? v.msp != null && (b.msp == null || v.msp < b.msp * 0.995) : v.npv > b.npv;
      let best = { npv: at.npv, msp: at.msp, capacity: cap };
      const capMax = 2 * (num(s.capBase) > 0 ? num(s.capBase) : cap) * 1.0001;   // never more than double the size the user started from, however often it is applied
      for (const f of E.SIMPLE_CAP_STEPS) { if (cap * f > capMax) continue; const v = E.simpleVariant(p, { location: loc, capacity: cap * f, msp: true }, lang); capTried.push({ f, capacity: cap * f, npv: v.npv, irr: v.irr, msp: v.msp }); if (better(v, best)) best = { npv: v.npv, msp: v.msp, capacity: cap * f, f }; }
      if (best.f && (byMsp || !small(best.npv - at.npv))) { steps.push({ k: 'capacity', from: cap, to: best.capacity, f: best.f, gain: best.npv - at.npv, by: byMsp ? 'msp' : 'npv' }); cap = best.capacity; }
    }
    const improved = steps.length ? E.simpleVariant(p, Object.assign({ location: loc, msp: true }, s.kind !== 'saving' && cap > 0 ? { capacity: cap } : {}), lang) : base;
    let gap = null; if (improved.npv < 0 && s.kind !== 'saving') { try { gap = E.simpleGap(p, Object.assign({ location: loc }, cap > 0 ? { capacity: cap } : {}), lang); } catch (e) { gap = null; } }
    return { base, improved, steps, capTried, loc, cap, locs: L, gap };
  };


  /** Utilities per unit: entered directly, or from electricity and water use × Oman tariffs. */
  E.simpleUtil = function (s) {
    if (hasV(s.util)) return { v: num(s.util), from: 'direct' };
    const k = num(s.kwh), w = num(s.water);
    if (k > 0 || w > 0) return { v: k * 0.025 + w * 1.32, from: 'tariff' };
    return { v: 0, from: 'none' };
  };

  /** Operating labour: Turton's operator equation, scaled by the hours the plant runs. */
  E.simpleLabour = function (s) {
    const P = pick(s, 'solidsSteps'), Nnp = pick(s, 'npEquip');
    const nOL = Math.sqrt(6.29 + 31.7 * P * P + 0.23 * Nnp);
    const hours = clamp(pick(s, 'days'), 1, 366) * clamp(pick(s, 'hours'), 1, 24);
    const perPos = hours / 1960; // one operator works about 49 weeks × 5 shifts × 8 h a year
    const operators = isSet(s, 'operators') ? Math.max(0, num(s.operators)) : s.kind === 'saving' ? 0 : Math.ceil(nOL * perPos);
    const salary = pick(s, 'salary');
    return { nOL, perPos, operators, salary, col: operators * salary * 12, estimated: !isSet(s, 'operators') };
  };

  /** Every estimated figure, for display and for the report: key → { value, basis }. */
  E.simpleEstimates = function (s) {
    const F = E.simpleFci(s), Lb = E.simpleLabour(s), U = E.simpleUtil(s);
    const out = {};
    for (const k of Object.keys(E.SIMPLE_EST)) if (!isSet(s, k)) { const d = E.simpleDefault(s, k); out[k] = { value: d[0], basis: d[1] }; }
    if (!isSet(s, 'operators')) out.operators = { value: Lb.operators, basis: s.kind === 'saving' ? 'b_saving' : 'b_operators' };
    if (!hasV(s.util) && s.kind !== 'saving') out.util = { value: U.v, basis: U.from === 'tariff' ? 'b_tariff' : 'b_none' };
    if (s.location === 'rusayl' && !isSet(s, 'landRate')) out.landRate = { value: 1, basis: 'b_madayn' };
    out.fci = { value: F.fci, basis: 'b_fci_' + F.method };
    // selling price and raw materials that Claude estimated (while the box still holds the accepted value)
    const AN = s.aiNotes || {};
    for (const k of ['price', 'raw', 'saving']) if (AN[k] && hasV(s[k]) && Math.abs(num(s[k]) - num(AN[k].value)) < 1e-9) out[k] = { value: num(s[k]), basis: 'b_aiValue', ai: true };
    return out;
  };

  /** Units of the optional inputs, as language-neutral tokens (shown by the app and the exports). */
  E.SIMPLE_UNITS = { price: 'OMR/unit', raw: 'OMR/unit', saving: 'OMR/yr', utilization: '%', firstYear: '%', buildYears: 'yr', life: 'yr', days: 'd/yr', hours: 'h/d', npEquip: '', solidsSteps: '', salary: 'OMR/month',
    maintPct: '%FCI', insPct: '%FCI', genPct: '%sales', ovhPct: '%labmaint', wcPct: '%FCI', contPct: '%FCI', loanPct: '%', loanRate: '%', loanYears: 'yr', importPct: '%', rawImportPct: '%',
    exportPct: '%', priceEsc: '%/yr', costEsc: '%/yr', other: 'OMR/yr', landArea: 'm2', landRate: 'OMR/m2/yr', operators: '', util: 'OMR/unit', fci: 'OMR' };
  /** A unit token as text; unitWord is the product unit already in the right language. */
  E.simpleUnitTxt = function (u, lang, unitWord) {
    const ar = lang === 'ar';
    const M = { '%': '%', yr: ar ? 'سنة' : 'years', 'd/yr': ar ? 'يوم/سنة' : 'days/yr', 'h/d': ar ? 'ساعة/يوم' : 'h/day', 'OMR/month': ar ? 'ر.ع./شهر' : 'OMR/month',
      '%FCI': ar ? '% من رأس المال الثابت' : '% of fixed capital', '%cost': ar ? '% من التكلفة' : '% of cost', '%sales': ar ? '% من المبيعات' : '% of sales', '%labmaint': ar ? '% من العمالة والصيانة' : '% of labour and maintenance', '%/yr': ar ? '%/سنة' : '%/yr', 'OMR/yr': ar ? 'ر.ع./سنة' : 'OMR/yr',
      m2: ar ? 'م²' : 'm²', 'OMR/m2/yr': ar ? 'ر.ع./م²/سنة' : 'OMR/m²/yr', 'OMR/unit': (ar ? 'ر.ع./' : 'OMR/') + (unitWord || ''), OMR: ar ? 'ر.ع.' : 'OMR' };
    return M[u] != null ? M[u] : u;
  };
  /** Value and unit as one string (fixed capital excluded: callers format money themselves). */
  E.simpleValTxt = function (r, lang, unitWord) {
    const x = r.value, v = Number.isInteger(x) || Math.abs(x) >= 1000 ? Math.round(x).toLocaleString('en-US') : x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const u = E.simpleUnitTxt(r.unit, lang, unitWord); return u ? (u[0] === '%' ? v + u : v + ' ' + u) : v;
  };
  /** How fixed capital was estimated, as numbers for a sentence: null when it was entered directly. */
  E.simpleFciHow = function (s) {
    const F = E.simpleFci(s); if (!F.ok || F.method === 'total') return null;
    if (F.method === 'ai' && F.direct) return { key: 'si_fciAiDirect', c: F.refCostOmr, y: F.refYear, a: F.iNow, b: F.iThen };
    return F.method === 'scale' || F.method === 'ai' ? { key: 'si_fciScale', c: F.refCostOmr, q: F.ratio, n: F.exp, a: F.iNow, b: F.iThen, y: F.refYear } : { key: 'si_fciLang', e: F.pec, f: F.factor };
  };
  /** Estimated values as ordered rows { k, value, unit, basis } — fixed capital first, then the form's order. */
  E.simpleEstimateRows = function (s) {
    const est = E.simpleEstimates(s);
    const order = ['fci', 'price', 'raw', 'saving', 'util', 'utilization', 'firstYear', 'buildYears', 'life', 'days', 'hours', 'operators', 'npEquip', 'solidsSteps', 'salary', 'maintPct', 'insPct', 'ovhPct', 'genPct',
      'other', 'landArea', 'landRate', 'wcPct', 'contPct', 'loanPct', 'loanRate', 'loanYears', 'importPct', 'rawImportPct', 'exportPct', 'priceEsc', 'costEsc'];
    const rows = [];
    const noLoan = !(pick(s, 'loanPct') > 0);
    const SAV = ['fci', 'saving', 'buildYears', 'life', 'operators', 'salary', 'maintPct', 'insPct', 'contPct', 'other', 'loanPct', 'loanRate', 'loanYears', 'importPct', 'priceEsc', 'costEsc'];
    if (s.kind === 'saving') order.splice(0, order.length, ...order.filter(k => SAV.includes(k) && !(k === 'salary' && !isSet(s, 'operators'))));
    for (const k of order) if (est[k] && !(k === 'fci' && s.inv && s.inv.method === 'total') && !(noLoan && (k === 'loanRate' || k === 'loanYears'))) rows.push({ k, value: est[k].value, unit: E.SIMPLE_UNITS[k] || '', basis: est[k].basis });
    return rows;
  };

  /** Lines of the cost of manufacturing (no depreciation: the model depreciates the investment itself). */
  E.simpleLines = function (s, lang) {
    const F = E.simpleFci(s), fci = F.fci, Lb = E.simpleLabour(s), col = Lb.col, U = E.simpleUtil(s), T = E.OPEX_F;
    const raw = s.kind === 'saving' ? 0 : num(s.raw), util = s.kind === 'saving' ? 0 : U.v;
    const maint = pick(s, 'maintPct') / 100, ins = pick(s, 'insPct') / 100, g = clamp(pick(s, 'genPct'), 0, 50);
    const ovh = Math.max(0, pick(s, 'ovhPct')) / 100, mc = maint * fci, ovhBase = col * (1 + T.supLab) + mc;
    const ar = lang === 'ar';
    const N = (en, a) => ar ? a : en;
    const rate = isSet(s, 'landRate') ? num(s.landRate) : E.landRateFor(s.location, s.plantType).rate;
    const L = [
      { id: 'est_raw', key: 'raw', type: 'variable', basis: 'perUnit', amount: raw, name: N('Raw materials', 'المواد الخام') },
      { id: 'est_util', key: 'utilities', type: 'variable', basis: 'perUnit', amount: util, name: N('Utilities and waste treatment', 'المرافق ومعالجة النفايات') },
      { id: 'est_lab', key: 'salaries', type: 'fixed', basis: 'annual', amount: col, name: N(`Operating labour (${Lb.operators} operators)`, `العمالة التشغيلية (${Lb.operators} مشغلًا)`) },
      { id: 'est_sup', key: 'salaries', type: 'fixed', basis: 'annual', amount: T.supLab * col, name: N('Supervision and laboratory (33% of labour)', 'الإشراف والمختبر (33% من العمالة)') },
      { id: 'est_maint', key: 'maintenance', type: 'fixed', basis: 'annual', amount: maint * fci, name: N(`Maintenance and repairs (${+(maint * 100).toFixed(2)}% of fixed capital)`, `الصيانة والإصلاح (${+(maint * 100).toFixed(2)}% من رأس المال الثابت)`) },
      { id: 'est_supl', key: 'otherFixed', type: 'fixed', basis: 'annual', amount: T.suppliesOfMaint * mc, name: N('Operating supplies (15% of maintenance)', 'مستلزمات التشغيل (15% من الصيانة)') },
      { id: 'est_ins', key: 'insurance', type: 'fixed', basis: 'annual', amount: ins * fci, name: N(`Insurance and local fees (${+(ins * 100).toFixed(2)}% of fixed capital)`, `التأمين والرسوم المحلية (${+(ins * 100).toFixed(2)}% من رأس المال الثابت)`) },
      { id: 'est_ovh', key: 'otherFixed', type: 'fixed', basis: 'annual', amount: ovh * ovhBase, name: N(`Plant overhead (${+(ovh * 100).toFixed(1)}% of labour and maintenance)`, `النفقات العامة للمصنع (${+(ovh * 100).toFixed(1)}% من العمالة والصيانة)`) },
      { id: 'est_adm', key: 'admin', type: 'fixed', basis: 'annual', amount: T.admOL * col, name: N('Administration (17.7% of operating labour)', 'الإدارة (17.7% من العمالة التشغيلية)') },
      { id: 'est_gen', key: 'marketing', type: 'variable', basis: 'pctRevenue', amount: g, name: N(`Selling, distribution and R&D (${+g.toFixed(1)}% of sales)`, `البيع والتوزيع والبحث (${+g.toFixed(1)}% من المبيعات)`) }
    ];
    const area = pick(s, 'landArea');
    if (area > 0 && rate > 0) L.push({ id: 'est_rent', key: 'rent', type: 'fixed', basis: 'annual', amount: area * rate, name: N(`Land lease (${area.toLocaleString('en-US')} m² × ${rate} OMR/m²/yr)`, `إيجار الأرض (${area.toLocaleString('en-US')} م² × ${rate} ر.ع./م²/سنة)`) });
    if (s.kind === 'saving' && E.simpleCostUp(s) > 0) L.push({ id: 'est_up', key: 'otherFixed', type: 'fixed', basis: 'annual', amount: E.simpleCostUp(s), name: N('Increase in operating cost caused by the change (expected cost − cost now)', 'الزيادة في تكلفة التشغيل بسبب التغيير (التكلفة المتوقعة − التكلفة الآن)') });
    if (pick(s, 'other') > 0) L.push({ id: 'est_other', key: 'otherFixed', type: 'fixed', basis: 'annual', amount: pick(s, 'other'), name: N('Other yearly costs', 'تكاليف سنوية أخرى') });
    // a cost-reduction project: the expected cost may already include the new equipment's own running costs; then adding them again would count them twice
    const RUN = ['est_lab', 'est_sup', 'est_maint', 'est_ins', 'est_ovh', 'est_adm'];
    const out = s.kind === 'saving' ? L.filter(l => l.id !== 'est_raw' && l.id !== 'est_util' && l.id !== 'est_supl' && l.id !== 'est_gen' && !(s.afterIncl === 'yes' && RUN.includes(l.id)) && Math.abs(l.amount) > 0) : L;
    return out.map(l => Object.assign(l, { product: 'all', est: true }));
  };

  /** What is still missing before results mean anything: keys of the required facts. */
  E.simpleMissing = function (s) {
    if (s.basis === 'stated') return E.statedMissing(s);
    const miss = [];
    if (s.kind === 'saving') {
      if (!(E.simpleSaving(s) > 0) && !(E.simpleCostUp(s) > 0)) miss.push('saving');   // a cost increase is a complete (unfavourable) case, not a missing input
      if (s.afterIncl !== 'yes' && s.afterIncl !== 'no') miss.push('afterIncl');
      if (!E.simpleFci(s).ok) miss.push('inv');
      if (!(num(s.marr) > 0)) miss.push('marr');
      return miss;
    }
    if (!(num(s.capacity) > 0)) miss.push('capacity');
    if (!(num(s.price) > 0)) miss.push('price');
    if (!hasV(s.raw)) miss.push('raw');
    if (!E.simpleFci(s).ok) miss.push('inv');
    if (!(num(s.marr) > 0)) miss.push('marr');
    return miss;
  };

  /** Write the whole project model from p.simple (mutates p). Keeps the project's id, name, scenarios, locations and settings. */
  E.applySimple = function (p, lang) {
    // fill the defaults into the same object (callers may hold a reference to p.simple across an await)
    const s = p.simple = p.simple && typeof p.simple === 'object' ? p.simple : {}, d0 = E.defaultSimple();
    for (const k of Object.keys(d0)) if (!(k in s)) s[k] = d0[k];
    s.inv = Object.assign(E.defaultSimple().inv, s.inv || {});
    if (s.basis === 'stated') return E.applyStated(p, lang);
    if (p.info && p.info.currency && p.info.currency !== 'OMR') p.info.currency = 'OMR';   // the plant model works in rials
    const F = E.simpleFci(s), fci = F.fci, Lb = E.simpleLabour(s);
    const pre = (E.LOC_PRESETS || {})[s.location] || null;
    p.mode = 'simple';
    p.info = Object.assign(p.info || {}, { sector: p.info && p.info.sector && p.info.sector !== 'other' ? p.info.sector : 'manufacturing', projectType: s.kind === 'saving' ? 'upgrade' : 'new',
      constructionYears: Math.max(1, Math.round(pick(s, 'buildYears'))), operatingYears: Math.max(1, Math.round(pick(s, 'life'))),
      operatingDays: pick(s, 'days'), hoursPerDay: pick(s, 'hours'),
      governorate: pre ? pre.gov : (p.info && p.info.governorate) || 'muscat', location: pre ? pre.wil : '' });
    const sp = Object.assign({}, E.FCI_SPLIT); const items = {};
    if (F.method === 'lang' && F.pec > 0 && fci > 0) { const rest = fci - F.pec, other = 1 - sp.equipment;
      items.equipment = F.pec; for (const k of ['installation', 'building', 'infrastructure', 'engineering']) items[k] = rest * sp[k] / other; }
    else for (const k of Object.keys(sp)) items[k] = fci * sp[k];
    p.capex = Object.assign(p.capex || {}, items, { land: 0, licenses: 0, preOperating: 0, contingencyPct: pick(s, 'contPct'),
      wcMode: 'amount', wcAmount: fci * pick(s, 'wcPct') / 100, landArea: pick(s, 'landArea') || '', landRentRate: isSet(s, 'landRate') ? num(s.landRate) : (E.landRateFor(s.location, s.plantType).rate || ''),
      importPct: pick(s, 'importPct'), capexVatPct: 100, residualMode: 'book', landResidualPct: 100, replaceEquipment: false,
      buildingLife: 25, infraLife: 20, equipmentLife: Math.max(15, Math.round(pick(s, 'life'))) });
    delete p.capex.capexPhasing;
    const util = clamp(pick(s, 'utilization'), 1, 100), fy = clamp(pick(s, 'firstYear'), 0, 100);
    const pr0 = (p.revenue && p.revenue.products && p.revenue.products[0]) || {};
    p.revenue = Object.assign(p.revenue || {}, { utilization: util, ramp: fy > 0 && fy < util ? [fy] : [], priceEsc: pick(s, 'priceEsc'), otherRevenue: 0,
      products: [E.newProduct(Object.assign({}, pr0, s.kind === 'saving'
        ? { id: pr0.id || 'pr1', name: lang === 'ar' ? 'الوفر السنوي في التكاليف' : 'Yearly cost saving', unit: 'units', capacity: 1, price: Math.max(0, E.simpleSaving(s)), salesShare: 100, exportShare: 0 }
        : { id: pr0.id || 'pr1', name: s.product || (p.info && p.info.name) || '', unit: s.unit || 'tonnes', capacity: num(s.capacity), price: num(s.price), salesShare: 100, exportShare: pick(s, 'exportPct') }))] });
    p.opex = { costEsc: pick(s, 'costEsc'), rawImportPct: pick(s, 'rawImportPct'), opexVatPct: 100, lines: E.simpleLines(s, lang) };
    const loan = clamp(pick(s, 'loanPct'), 0, 95), marr = num(s.marr, 8);
    p.fin = Object.assign(p.fin || {}, { discountRate: marr, equityReturn: marr, loanMode: 'pct', equityPct: 100 - loan,
      facilities: loan > 0 ? [E.newFacility(Object.assign({}, ((p.fin && p.fin.facilities) || [])[0] || {}, { id: 'f1', name: lang === 'ar' ? 'قرض' : 'Loan', type: 'conventional', share: 100, rate: pick(s, 'loanRate'), repaymentYears: Math.max(1, Math.round(pick(s, 'loanYears'))), graceYears: 0, repaymentType: 'annuity' }))] : [E.newFacility({ id: 'f1' })],
      grant: 0, taxRate: hasV(s.taxRate) ? clamp(num(s.taxRate), 0, 60) : 15, vatRate: 5, vatRecovery: s.vatRecovery || 'full', vatRecoverPct: 100, customsRate: 5,
      vatInZone: pre ? pre.vat === 'zone' : false, customsExempt: pre ? pre.customs === 'exempt' : false,
      taxHolidayYears: pre && pre.zone === 'zone10' ? 10 : 0, taxExempt: pre && pre.zone === 'zone10' ? 'zone10' : 'none' });
    p.staff = Object.assign(p.staff || {}, { enabled: false });
    p.impact = Object.assign(p.impact || {}, { jobs: Lb.operators });
    p.estimated = [];
    return p;
  };

  /* ---------- 'stated' projects: the description gives the cash flows (an engineering-economy problem, or a project whose figures are known).
   * Only what is stated is used: no estimated labour, maintenance, overhead, contingency, working capital, tax, VAT or customs unless given. ---------- */
  E.STATED_KEYS = ['invTotal', 'annualBenefit', 'annualCost', 'salvage', 'life', 'buildYears', 'marr', 'taxRate', 'wcPct', 'benefitEsc', 'costEsc', 'loanPct', 'loanRate', 'loanYears'];
  E.statedMissing = s => ['invTotal', 'annualBenefit', 'life', 'marr'].filter(k => !(hasV(s[k]) && (k === 'invTotal' || k === 'annualBenefit' ? num(s[k]) > 0 : num(s[k]) >= (k === 'marr' ? 0 : 1))));
  E.applyStated = function (p, lang) {
    const s = p.simple, life = Math.max(1, Math.round(num(s.life, 1))), build = Math.max(1, Math.round(num(s.buildYears, 1)));
    const loan = hasV(s.loanPct) ? clamp(num(s.loanPct), 0, 95) : 0, marr = num(s.marr, 8), tax = hasV(s.taxRate) ? clamp(num(s.taxRate), 0, 60) : 0;
    p.mode = 'simple';
    p.info = Object.assign(p.info || {}, { projectType: s.kind === 'saving' ? 'upgrade' : 'new', constructionYears: build, operatingYears: life, governorate: (p.info && p.info.governorate) || 'muscat', location: '' });
    p.capex = Object.assign(p.capex || {}, { land: 0, building: 0, infrastructure: 0, installation: 0, engineering: 0, licenses: 0, preOperating: 0, equipment: Math.max(0, num(s.invTotal)),
      contingencyPct: 0, importPct: 0, capexVatPct: 100, wcMode: 'pctRevenue', wcPct: hasV(s.wcPct) ? num(s.wcPct) : 0, landArea: '', landRentRate: '',
      residualMode: 'amount', residualAmount: Math.max(0, num(s.salvage)), deprToResidual: true, landResidualPct: 100, replaceEquipment: false, decommission: 0, buildingLife: 25, infraLife: 20, equipmentLife: life });
    delete p.capex.capexPhasing;
    const pr0 = (p.revenue && p.revenue.products && p.revenue.products[0]) || {};
    p.revenue = Object.assign(p.revenue || {}, { utilization: 100, ramp: [], priceEsc: num(s.benefitEsc), otherRevenue: 0,
      products: [E.newProduct(Object.assign({}, pr0, { id: pr0.id || 'pr1', name: lang === 'ar' ? (s.kind === 'saving' ? 'الوفر السنوي' : 'الإيراد السنوي') : (s.kind === 'saving' ? 'Yearly saving' : 'Yearly revenue'), unit: 'units', capacity: 1, price: Math.max(0, num(s.annualBenefit)), salesShare: 100, exportShare: 0 }))] });
    p.opex = { costEsc: num(s.costEsc), rawImportPct: 0, opexVatPct: 100, lines: num(s.annualCost) > 0 ? [{ id: 'st_cost', key: 'otherFixed', type: 'fixed', basis: 'annual', amount: num(s.annualCost), name: lang === 'ar' ? 'المصروفات السنوية (المعطاة)' : 'Yearly expenses (as stated)' }] : [] };
    p.fin = Object.assign(p.fin || {}, { discountRate: marr, equityReturn: marr, loanMode: 'pct', equityPct: 100 - loan,
      facilities: loan > 0 ? [E.newFacility({ id: 'f1', name: lang === 'ar' ? 'قرض' : 'Loan', type: 'conventional', share: 100, rate: num(s.loanRate, 7), repaymentYears: Math.max(1, Math.round(num(s.loanYears, 10))), graceYears: 0, repaymentType: 'equalPrincipal', capitalizeIDC: false })] : [],
      grant: 0, taxRate: tax, vatRate: 0, vatRecovery: 'full', vatRecoverPct: 100, customsRate: 0, customsExempt: true, vatInZone: false, taxHolidayYears: 0, taxExempt: 'none',
      deprMethod: 'SL', taxDeprMode: 'book', lossCarryYears: 5 });
    p.staff = Object.assign(p.staff || {}, { enabled: false });
    p.estimated = [];
    return p;
  };
  /* ---------- realism: a favourable choice must still be a believable one ----------
   * Turnover ratio = yearly sales at design output ÷ fixed capital. Peters & Timmerhaus give ≈ 1 as the rough rule of thumb for process plants;
   * this website treats 0.05–4 as believable (an assumption of the website: capital-heavy energy plants such as green hydrogen sit near 0.1) and uses the rule of thumb (1) when it has to fall back on it.
   * A cash margin above 75% of the price, or a project IRR above 50% a year, is flagged as outside what new plants normally earn. */
  E.REALISM = { turnMin: 0.05, turnMax: 4, turnFallback: 1, marginMax: 0.75, irrMax: 0.5 };
  E.simpleRealism = function (p, r) {
    const s = p && p.simple; if (!s || s.basis === 'stated') return { ok: true, issues: [] };
    r = r || E.compute(p); const m = r.metrics, R = E.REALISM, issues = [];
    const F = E.simpleFci(s), sav = s.kind === 'saving';
    const util = clamp(pick(s, 'utilization'), 1, 100) / 100;
    const rev = sav ? 0 : num(s.capacity) * num(s.price) * util, turnover = !sav && F.fci > 0 && rev > 0 ? rev / F.fci : null;   // no price yet → nothing to judge
    if (turnover != null && turnover > R.turnMax) issues.push({ k: 'invLow', turnover, need: rev / R.turnMax, fci: F.fci });
    if (turnover != null && turnover < R.turnMin) issues.push({ k: 'invHigh', turnover, need: rev / R.turnMin, fci: F.fci });
    const uc = m.unitCost, margin = !sav && uc && num(s.price) > 0 ? 1 - uc.cash / num(s.price) : null, irr = m.irr && m.irr.value;
    // a high cash margin is normal for capital-heavy plants (green hydrogen, power): it is only a warning sign when the return is also high
    if (margin != null && margin > R.marginMax && irr != null && irr > 0.3) issues.push({ k: 'marginHigh', margin, cash: uc.cash, price: num(s.price) });
    if (!sav && irr != null && irr > R.irrMax) issues.push({ k: 'irrHigh', irr });   // quick savings can pay back in months: not flagged
    return { ok: issues.length === 0, issues, turnover, rev, fci: F.fci, margin, irr };
  };
  /** Steps back from the favourable end, one AI-estimated value at a time, until the result is believable. Values the user typed or the
   * description stated are never changed. Returns what was changed, in order: investment low → base, price high → typical, raw low → typical,
   * then (only if the investment is still out of the believable band) the fixed capital from the turnover rule. */
  E.simpleMakeRealistic = function (p, lang) {
    const s = p.simple, changed = [], ai = k => s.aiSet && s.aiSet[k] && !(s.userSet && s.userSet[k]) && !(s.descSet && s.descSet[k]);
    let Q = E.simpleRealism(p);
    const step = (cond, fn, key) => { if (Q.ok || !cond()) return; fn(); E.applySimple(p, lang); changed.push(key); Q = E.simpleRealism(p); };
    const invAi = () => s.inv && s.inv.method === 'ai' && !(s.userSet && s.userSet.inv) && !(s.descSet && s.descSet.inv);
    step(() => invAi() && s.inv.pick === 'low', () => { s.inv.pick = 'base'; }, 'invBase');
    const N = s.aiNotes || {};
    step(() => ai('price') && N.price && N.price.fav && N.price.typical > 0, () => { s.price = N.price.typical; N.price.value = N.price.typical; N.price.fav = false; }, 'priceTypical');
    step(() => ai('raw') && N.raw && N.raw.fav, () => { const v = N.raw.items.reduce((a, x) => a + x.perUnit * x.typical * (x.cur === 'OMR' ? 1 : 0.3845), 0); N.raw.items.forEach(x => { x.price = x.typical; x.fav = false; }); N.raw.fav = false; N.raw.value = +v.toFixed(4); s.raw = N.raw.value; }, 'rawTypical');
    const bad = () => Q.issues.find(x => x.k === 'invLow' || x.k === 'invHigh');
    step(() => !!bad() && invAi(), () => { s.inv = { method: 'total', total: Math.round(Q.rev / E.REALISM.turnFallback), rule: 'turnover', was: Q.fci }; s.aiSet.inv = true; }, 'invRule');
    return { changed, realism: Q };
  };
  /** A 'stated' project from its figures (used by the check page and the tests). */
  E.statedProject = function (f, lang) { const p = E.defaultProject(); p.info.currency = f.currency || 'USD'; p.simple = Object.assign(E.defaultSimple(), { kind: f.kind || 'product', basis: 'stated' }, f); delete p.simple.currency; E.applySimple(p, lang || 'en'); return p; };
  /** The worked examples and problems of the lecture "Evaluating a single project" (Sullivan, Wicks & Koelling, ch. 5), with the answers given there.
   * Each is run through the full website model as a 'stated' project. tol is the rounding the printed answer allows (interest tables, 1–2 decimals). */
  E.LECTURE_CASES = [
    { id: 'weld', f: { invTotal: 25000, annualBenefit: 8000, salvage: 5000, life: 5, marr: 20 }, ans: [['pw', 934.29, 0.05], ['err', 0.2088, 0.00005], ['bc', 1.04, 0.005], ['thetaEoy', 4, 0], ['thetaDEoy', 5, 0]] },
    { id: 'heat', f: { invTotal: 110000, annualBenefit: 30000, salvage: 8000, life: 6, marr: 15 }, ans: [['pw', 6993.40, 0.5], ['thetaEoy', 4, 0], ['thetaDEoy', 6, 0]] },
    { id: 'amt', f: { invTotal: 345000, annualBenefit: 120000, annualCost: 22000, salvage: 115000, life: 6, marr: 20 }, ans: [['pw', 19413, 0.5], ['irrInterp', 0.222, 0.0005, [0.20, 0.25]]] },
    { id: 'airport', f: { invTotal: 1200000, annualBenefit: 490000, annualCost: 197500, life: 20, marr: 10 }, ans: [['bc', 1.45, 0.005]] },
    { id: 'school', f: { invTotal: 13.5e6, annualBenefit: 2.7e6, life: 40, marr: 10 }, ans: [['theta', 5, 0.005], ['irr', 0.20, 0.0005]] },
    { id: 'p1', f: { invTotal: 4900, annualBenefit: 1875, life: 5, marr: 10 }, ans: [['irr', 0.264, 0.0005], ['theta', 2.61, 0.005]] },
    { id: 'p2', f: { invTotal: 570e6, annualBenefit: 55404000, life: 20, buildYears: 2, marr: 6 }, ans: [['theta', 10.29, 0.005]], info: [['irr', 0.081]] }
  ];
  /** Runs one lecture case: the website's value next to the printed answer for each measure. */
  E.runLecture = function (c, lang) {
    const p = E.statedProject(c.f, lang), r = E.compute(p), i = num(c.f.marr) / 100, tb = E.textbook(r, i);
    const val = a => { if (a[0] !== 'irrInterp') return tb[a[0]];
      const [i1, i2] = a[3], p1 = E.npv(i1, r.rows.projectCF), p2 = E.npv(i2, r.rows.projectCF); return i1 + (i2 - i1) * p1 / (p1 - p2); };
    return { p, r, tb, rows: c.ans.map(a => ({ k: a[0], site: val(a), known: a[1], ok: val(a) != null && Math.abs(val(a) - a[1]) <= a[2] + 1e-9 })),
      info: (c.info || []).map(a => ({ k: a[0], site: tb[a[0]], known: a[1] })) };
  };
  /** Best-effort conversion of a project made with the old step-by-step form (results may change). */
  E.simpleFromProject = function (p0) {
    const p = E.normalize(p0); const s = E.defaultSimple(); const q = p.revenue.products[0] || {};
    s.product = q.name || ''; s.unit = q.unit || 'tonnes'; s.capacity = num(q.capacity) || ''; s.price = num(q.price) || '';
    s.marr = num(p.fin.discountRate, 8);
    const K = p.capex; const fixed = ['land', 'building', 'equipment', 'installation', 'infrastructure', 'engineering', 'licenses', 'preOperating'].reduce((a, k) => a + num(K[k]), 0) * (1 + num(K.contingencyPct) / 100);
    s.inv.method = 'total'; s.inv.total = Math.round(fixed) || '';
    const per = p.opex.lines.filter(l => l.basis === 'perUnit').reduce((a, l) => a + num(l.amount), 0);
    s.raw = Math.round(per * 1000) / 1000;
    const sites = { sohar: 'sohar', duqm: 'duqm', salalah: 'salalah', muscat: 'muscat' };
    s.location = sites[p.info.location] || 'other';
    return s;
  };
})(typeof window !== 'undefined' ? window : globalThis);
