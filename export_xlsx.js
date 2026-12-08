/* Excel workbook (SheetJS): a formula-driven model. Every projection row is a formula that traces back to the Inputs sheet. */
(function (root) {
  'use strict';
  const X = root.OFCExport = root.OFCExport || {};

  X.xlsx = function (p, A, extra, XLin) {
    const XL = XLin || root.XLSX; const col = XL.utils.encode_col;
    const E = root.OFCEngine; const { num } = E._util;
    const T = root.OFCi18n || {};
    const en = k => (T[k] ? T[k][0] : k);
    const enP = (k, x) => en(k).replace(/\{(\w+)\}/g, (m0, n) => x && x[n] != null ? (n === 'v' && T['v_' + x[n]] ? T['v_' + x[n]][0] : x[n]) : m0);
    p = E.normalize(p);
    const r = A.res, m = A.m, R = r.rows;
    const N = r.N, C = r.C;
    const FM = '#,##0;[Red]-#,##0', FP = '0.0%', F2 = '0.00', F4 = '0.0000';
    const wb = XL.utils.book_new();
    const isNum = v => typeof v === 'number' && Number.isFinite(v);

    /* -------- tiny sheet builder -------- */
    function Sheet(name) { this.name = name; this.rows = []; this.cols = null; }
    Sheet.prototype.add = function (cells) { this.rows.push(cells || []); return this.rows.length; };
    Sheet.prototype.ws = function () { const ws = XL.utils.aoa_to_sheet(this.rows); if (this.cols) ws['!cols'] = this.cols.map(w => ({ wch: w })); return ws; };
    const n = (v, z) => ({ t: 'n', v: isNum(v) ? v : 0, z });
    const s = v => ({ t: 's', v: String(v == null ? '' : v) });
    const f = (formula, v, z) => ({ t: isNum(v) || v == null ? 'n' : 's', f: formula, v: isNum(v) ? v : (v == null ? 0 : v), z });
    const cl = i => col(1 + i);           // period column (B = period 0)
    const lastCol = cl(N - 1);

    /* ======================= Inputs ======================= */
    const I = new Sheet('Inputs'); I.cols = [30, 50, 16, 14, 14, 14, 14, 14, 14, 14, 14, 14];
    const ref = {};
    const inRow = (sec, label, val, key, z, note) => { const rn = I.add([s(sec), s(label), typeof val === 'number' ? n(val, z) : s(val), s(note || '')]); if (key) ref[key] = `Inputs!$C$${rn}`; return rn; };
    I.add([s('Oman Project Feasibility Checker — model inputs (edit the blue-labelled values; the Model sheet recalculates)')]);
    I.add([s('Project'), s(p.info.name || 'Untitled')]);
    I.add([s(p.sample ? 'FICTIONAL SAMPLE — illustrative numbers, not real market data' : 'Preliminary screening only — not a bankable feasibility study')]);
    I.add([s('Note'), s(`The time axis has ${C} construction + ${r.OY} operating years (${N} columns). To change the number of years, re-export from the app.`)]);
    I.add([]);
    inRow('Timing', 'Construction / investment years', C, 'C', '0'); inRow('Timing', 'Operating years', r.OY, 'OY', '0'); inRow('Timing', 'Total periods (N)', N, 'N', '0');
    const K = p.capex;
    for (const [k, l] of [['land', 'Land'], ['building', 'Buildings & civil works'], ['equipment', 'Equipment & machinery'], ['installation', 'Installation'], ['infrastructure', 'Infrastructure & utilities'], ['engineering', 'Engineering & consultancy'], ['licenses', 'Licenses & permits'], ['preOperating', 'Pre-operating expenses']])
      inRow('Capital investment (OMR)', l + ' — excl. VAT and duty', num(K[k]), 'cb_' + k, FM);
    if (+K.landArea > 0) inRow('Capital investment (OMR)', 'Land area (m²) — for reference; land rent goes in operating costs', num(K.landArea), 'landArea', '#,##0');
    if (+K.landRentRate > 0) inRow('Capital investment (OMR)', 'Land lease rate (OMR per m² per year) — for reference', num(K.landRentRate), 'landRentRate', '#,##0.000');
    inRow('Capital investment (OMR)', 'Contingency (% of physical + engineering)', num(K.contingencyPct) / 100, 'cont', FP);
    { // VAT and customs: prices and costs are entered without VAT; only non-recoverable VAT and customs duty become costs
      const FF = p.fin, OO = p.opex || {};
      const nonRec = FF.vatRecovery === 'none' ? 1 : FF.vatRecovery === 'partial' ? 1 - Math.min(100, Math.max(0, num(FF.vatRecoverPct, 100))) / 100 : 0;
      inRow('VAT and customs', 'VAT rate', num(FF.vatRate, 5) / 100, 'vatR', FP, 'VAT Law, Royal Decree 121/2020');
      inRow('VAT and customs', 'Share of input VAT NOT recoverable (0 = registered with taxable/zero-rated sales)', nonRec, 'vatNon', FP);
      inRow('VAT and customs', 'Purchases inside a free zone / SEZ, VAT does not apply (1 = yes)', FF.vatInZone ? 1 : 0, 'vatZone', '0', 'OPAZ FAQ');
      inRow('VAT and customs', 'Customs duty rate (% of CIF)', num(FF.customsRate, 5) / 100, 'dutyR', FP, 'Oman Customs, GCC common tariff');
      inRow('VAT and customs', 'Customs exemption on imported equipment and raw materials (1 = yes)', FF.customsExempt ? 1 : 0, 'dutyEx', '0');
      inRow('VAT and customs', 'Equipment imported from outside the GCC', num(K.importPct) / 100, 'impE', FP);
      inRow('VAT and customs', 'Investment subject to VAT', num(K.capexVatPct, 100) / 100, 'capVatP', FP);
      inRow('VAT and customs', 'Raw materials imported from outside the GCC', num(OO.rawImportPct) / 100, 'impR', FP);
      inRow('VAT and customs', 'Operating costs subject to VAT (excl. salaries)', num(OO.opexVatPct, 100) / 100, 'opVatP', FP);
      ref.vatNRx = `(${ref.vatR}*${ref.vatNon}*(1-${ref.vatZone}))`; ref.dutyx = `(${ref.dutyR}*(1-${ref.dutyEx}))`;
    }
    inRow('Book depreciation', 'Method (1 = straight-line, 2 = double declining)', p.fin.deprMethod === 'DDB' ? 2 : 1, 'ddb', '0');
    inRow('Book depreciation', 'Building life (yrs)', num(K.buildingLife, 25), 'Lb', '0'); inRow('Book depreciation', 'Infrastructure life (yrs)', num(K.infraLife, 20), 'Li', '0');
    inRow('Book depreciation', 'Equipment life (yrs)', Math.max(1, Math.round(num(K.equipmentLife, 10))), 'Le', '0'); inRow('Book depreciation', 'Amortisation years (licences, pre-operating)', Math.max(1, Math.round(num(K.amortYears, 5))), 'Am', '0');
    inRow('Book depreciation', 'Replace equipment at end of life (1 = yes)', K.replaceEquipment ? 1 : 0, 'repl', '0');
    inRow('Residual value', 'Method (1 = book value, 2 = % of depreciable cost)', K.residualMode === 'pct' ? 2 : 1, 'resMode', '0');
    inRow('Residual value', 'Residual % of depreciable cost', num(K.residualPct) / 100, 'resPct', FP); inRow('Residual value', 'Land value at end (% of cost)', num(K.landResidualPct) / 100, 'landRes', FP);
    inRow('Residual value', 'Decommissioning / site restoration cost, final year (OMR)', Math.max(0, num(K.decommission)), 'decom', FM);
    inRow('Working capital', 'Method (1 = % revenue, 2 = fixed amount, 3 = days)', K.wcMode === 'amount' ? 2 : K.wcMode === 'days' ? 3 : 1, 'wcMode', '0');
    inRow('Working capital', '% of revenue', num(K.wcPct) / 100, 'wcPct', FP); inRow('Working capital', 'Fixed amount (OMR)', num(K.wcAmount), 'wcAmt', FM);
    inRow('Working capital', 'Customer payment days', num(K.recvDays), 'recv', '0'); inRow('Working capital', 'Stock days', num(K.invDays), 'inv', '0'); inRow('Working capital', 'Supplier payment days', num(K.payDays), 'pay', '0');
    const Rv = p.revenue;
    inRow('Revenue', 'Steady-state utilization', num(Rv.utilization) / 100, 'util', FP);
    const rampVals = (Rv.ramp || []).map(x => num(x) / 100);
    const rampRow = I.add([s('Revenue'), s('Ramp-up utilization, operating years 1…10 (leave blank after the last)'), ...Array.from({ length: 10 }, (_, i) => i < rampVals.length ? n(rampVals[i], FP) : s(''))]);
    ref.ramp = `Inputs!$C$${rampRow}:$L$${rampRow}`;
    const C0x = Math.max(1, Math.round(num(p.info.constructionYears, 1)));
    const phIn = Array.isArray(K.capexPhasing) && K.capexPhasing.length === C0x && K.capexPhasing.reduce((a, b) => a + num(b), 0) > 0 ? K.capexPhasing.map(v => num(v) / 100) : null;
    if (phIn) { const phRow = I.add([s('Construction'), s('Capex phasing by construction year (share of total, scaled to 100%)'), ...phIn.map(v => n(v, FP))]); ref.phase = `Inputs!$C$${phRow}:$${String.fromCharCode(66 + C0x)}$${phRow}`; }
    inRow('Revenue', 'Price escalation per year', num(Rv.priceEsc) / 100, 'pesc', FP); inRow('Revenue', 'Other annual revenue (OMR)', num(Rv.otherRevenue), 'other', FM);
    I.add([]);
    const prHead = I.add([s('Products'), s('Name'), s('Capacity / yr'), s('Price / unit (OMR)'), s('Share sold'), s('Export share'), s('Unit'), s('Own utilization (blank = plant)'), s('Own price escalation (blank = plant)')]);
    const hasOv = v => v !== '' && v != null;
    const prRefs = r.products.map((q, i) => { const pr = p.revenue.products[i]; const rn = I.add([s('Product ' + (i + 1)), s(pr.name || 'Product ' + (i + 1)), n(num(pr.capacity), '#,##0'), n(num(pr.price), '#,##0.00'), n(num(pr.salesShare) / 100, FP), n(num(pr.exportShare) / 100, FP), s(pr.unit), hasOv(pr.util) ? n(num(pr.util) / 100, FP) : s(''), hasOv(pr.priceEsc) ? n(num(pr.priceEsc) / 100, FP) : s('')]);
      const pRamp = Array.isArray(pr.ramp) && pr.ramp.length ? pr.ramp.map(v => num(v) / 100) : null; let rampRef = null;
      if (pRamp) { const rr2 = I.add([s('Product ' + (i + 1)), s('Own ramp-up utilization, operating years 1…10'), ...Array.from({ length: 10 }, (_, k) => k < pRamp.length ? n(pRamp[k], FP) : s(''))]); rampRef = `Inputs!$C$${rr2}:$L$${rr2}`; } return { utilOv: hasOv(pr.util) ? `Inputs!$H$${rn}` : null, escOv: hasOv(pr.priceEsc) ? `Inputs!$I$${rn}` : null, rampRef, cap: `Inputs!$C$${rn}`, price: `Inputs!$D$${rn}`, share: `Inputs!$E$${rn}`, exp: `Inputs!$F$${rn}`, id: pr.id }; });
    void prHead;
    I.add([]);
    inRow('Operating cost', 'Cost escalation per year', num(p.opex.costEsc) / 100, 'cesc', FP);
    // Staffing
    const st = m.staff;
    let staffTotalRef = null;
    if (st.enabled) {
      I.add([]); I.add([s('Staffing plan'), s('Role'), s('Count'), s('Omani (1/0)'), s('Monthly salary (OMR)'), s('Annual base')]);
      const first = I.rows.length + 1;
      p.staff.rows.forEach(rw => { const rn = I.rows.length + 1; I.add([s(''), s(rw.role || 'Role'), n(num(rw.count), '0'), n(rw.omani ? 1 : 0, '0'), n(num(rw.monthlySalary), '#,##0'), f(`C${rn}*E${rn}*12`, num(rw.count) * num(rw.monthlySalary) * 12, FM)]); });
      const last = I.rows.length;
      const omP = inRow('Staffing plan', 'Employer social insurance — Omani (% of salary)', num(p.staff.omaniEmployerPct) / 100, 'spfO', FP, 'PwC Oman individual other taxes, reviewed 07 Jul 2026');
      const exP = inRow('Staffing plan', 'Employer social insurance — expatriate (% of salary)', num(p.staff.expatEmployerPct) / 100, 'spfE', FP, 'PwC Oman individual other taxes, reviewed 07 Jul 2026');
      const obP = inRow('Staffing plan', 'Other benefits & provisions (% of salaries)', num(p.staff.otherBenefitsPct) / 100, 'oben', FP);
      const rng = (c) => `${c}${first}:${c}${Math.max(first, last)}`;
      const totRow = I.rows.length + 1;
      I.add([s('Staffing plan'), s('Total annual staff cost (OMR)'), f(last >= first ? `SUM(${rng('F')})*(1+$C$${obP})+SUMPRODUCT(${rng('F')},${rng('D')})*$C$${omP}+(SUM(${rng('F')})-SUMPRODUCT(${rng('F')},${rng('D')}))*$C$${exP}` : '0', st.total, FM)]);
      staffTotalRef = `Inputs!$C$${totRow}`;
    }
    I.add([]);
    const opHead = I.add([s('Operating cost lines'), s('Item'), s('Amount'), s('Type'), s('Entered as'), s('Applies to')]);
    void opHead;
    const lineRefs = r.opexLines.map(l => {
      const derived = st.enabled && l.key === 'salaries';
      const prodIdx = l.basis === 'perUnit' && l.product && l.product !== 'all' ? r.products.findIndex(q => q.id === l.product) : -1;
      const rn = I.rows.length + 1;
      I.add([s(''), s(l.name || en('op_' + l.key)), derived ? f(staffTotalRef.replace('Inputs!', ''), num(l.amount), FM) : n(num(l.amount), l.basis === 'pctRevenue' ? '0.00' : '#,##0.00'), s(l.type), s(l.basis === 'perUnit' ? 'OMR per unit produced' : l.basis === 'pctRevenue' ? '% of revenue' : 'OMR per year'), s(prodIdx >= 0 ? 'Product ' + (prodIdx + 1) : (l.basis === 'perUnit' ? 'All products' : ''))]);
      // the cost line's own amount (excl. VAT) × its customs/VAT factor; salaries carry neither
      const isRaw = l.key === 'raw' || (l.src && String(l.src).startsWith('tech:m'));
      const fac = l.key === 'salaries' ? '' : `*(1+${isRaw ? `${ref.dutyx}*${ref.impR}` : '0'})*(1+${ref.vatNRx}*${ref.opVatP})`;
      return { l, amt: fac ? `(Inputs!$C$${rn}${fac})` : `Inputs!$C$${rn}`, prodIdx };
    });
    I.add([]);
    const F = p.fin;
    inRow('Financing', 'Define debt by (1 = equity %, 2 = facility amounts)', F.loanMode === 'amount' ? 2 : 1, 'loanMode', '0');
    inRow('Financing', 'Equity share of funding', num(F.equityPct) / 100, 'eq', FP); inRow('Financing', 'Grant (OMR, Year 0, non-taxable)', Math.max(0, num(F.grant)), 'grant', FM);
    I.add([s('Facilities'), s('Name / type'), s('Share %'), s('Amount (OMR)'), s('Rate'), s('Grace yrs'), s('Repay yrs'), s('Annuity (1/0)'), s('Capitalise IDC (1/0)')]);
    const facRefs = F.facilities.map((fa, i) => { const rn = I.rows.length + 1; I.add([s('Facility ' + (i + 1)), s((fa.name || '') + ' — ' + (fa.type || 'conventional')), n(num(fa.share), '0.0'), n(num(fa.amount), FM), n(num(fa.rate) / 100, '0.00%'), n(Math.max(0, Math.round(num(fa.graceYears))), '0'), n(Math.max(1, Math.round(num(fa.repaymentYears, 1))), '0'), n(fa.repaymentType === 'annuity' ? 1 : 0, '0'), n(fa.capitalizeIDC ? 1 : 0, '0')]);
      return { share: `Inputs!$C$${rn}`, amount: `Inputs!$D$${rn}`, rate: `Inputs!$E$${rn}`, grace: `Inputs!$F$${rn}`, years: `Inputs!$G$${rn}`, ann: `Inputs!$H$${rn}`, idc: `Inputs!$I$${rn}`, row: rn }; });
    const facFirst = facRefs.length ? facRefs[0].row : 0, facLast = facRefs.length ? facRefs[facRefs.length - 1].row : 0;
    I.add([]);
    inRow('Tax', 'Corporate income tax rate', num(F.taxRate) / 100, 'tax', FP, 'Oman standard 15% — PwC, reviewed 28 Dec 2025');
    inRow('Tax', 'Tax exemption years (from start of operations)', Math.max(0, Math.round(num(F.taxHolidayYears))), 'hol', '0');
    inRow('Tax', 'Loss carry-forward years', Math.max(0, Math.round(num(F.lossCarryYears, 0))), 'Kc', '0', 'Oman: 5 years — PwC, reviewed 28 Dec 2025');
    inRow('Tax', 'Tax depreciation (1 = Oman rates, 0 = same as book)', m.taxMode === 'oman' ? 1 : 0, 'taxOman', '0');
    inRow('Tax', 'Buildings — tax rate (straight-line)', E.TAX_CLASSES.building[K.taxBuildingClass] || 0.04, 'rb', FP, 'PwC Oman deductions, reviewed 07 Jul 2026');
    inRow('Tax', 'Infrastructure — tax rate (straight-line)', K.taxInfraClass === 'building' ? (E.TAX_CLASSES.building[K.taxBuildingClass] || 0.04) : 0.10, 'ri', FP, 'PwC Oman deductions, reviewed 07 Jul 2026');
    inRow('Tax', 'Equipment pool — tax rate (net book value)', E.TAX_CLASSES.pool[K.taxEquipPool] || 0.15, 'rp', FP, 'PwC Oman deductions, reviewed 07 Jul 2026');
    I.add([]);
    inRow('Returns', 'MARR (discount rate for project cash flows)', m.discountRate, 'disc', '0.00%'); inRow('Returns', 'Required return on equity', m.equityReturn, 'edisc', '0.00%');
    inRow('Returns', 'Minimum DSCR required by lender', num(F.minDSCR, 1.25), 'dscrT', F2);
    I.add([]);
    // derived capital investment (formulas)
    const capRow = (label, formula, v, key, z) => { const rn = I.rows.length + 1; I.add([s('Derived'), s(label), f(formula, v, z || FM)]); ref[key] = `Inputs!$C$${rn}`; return rn; };
    const R_ = k => ref[k].replace('Inputs!', '');
    const d = r.capexDetail;
    { const capV = `${ref.vatNRx}*${ref.capVatP}`; const IT0 = E.indirectTax(p); const cmv = k => num(K[k]);
      capRow('Land (no VAT or duty)', `${R_('cb_land')}`, cmv('land'), 'c_land');
      for (const [k, l] of [['building', 'Buildings & civil works'], ['installation', 'Installation'], ['infrastructure', 'Infrastructure & utilities'], ['engineering', 'Engineering & consultancy']])
        capRow(l + ' incl. non-recoverable VAT', `${R_('cb_' + k)}*(1+${capV.replace(/Inputs!/g, '')})`, cmv(k) * IT0.capF, 'c_' + k);
      capRow('Equipment & machinery incl. customs duty and non-recoverable VAT', `${R_('cb_equipment')}*(1+${ref.dutyx.replace(/Inputs!/g, '')}*${R_('impE')})*(1+${capV.replace(/Inputs!/g, '')})`, cmv('equipment') * IT0.equipF, 'c_equipment');
      capRow('Licenses & permits (fees, no VAT)', `${R_('cb_licenses')}`, cmv('licenses'), 'c_licenses');
      capRow('Pre-operating expenses (no VAT)', `${R_('cb_preOperating')}`, cmv('preOperating'), 'c_preOperating'); }
    capRow('Contingency', `(${R_('c_building')}+${R_('c_equipment')}+${R_('c_installation')}+${R_('c_infrastructure')}+${R_('c_engineering')})*${R_('cont')}`, d.contingency, 'contAmt');
    capRow('Total CAPEX (fixed investment)', `${R_('c_land')}+${R_('c_building')}+${R_('c_equipment')}+${R_('c_installation')}+${R_('c_infrastructure')}+${R_('c_engineering')}+${R_('c_licenses')}+${R_('c_preOperating')}+${R_('contAmt')}`, d.fixedInvestment, 'fixed');
    capRow('Hard costs (building + infrastructure + equipment + installation)', `${R_('c_building')}+${R_('c_infrastructure')}+${R_('c_equipment')}+${R_('c_installation')}`, d.building + d.infrastructure + d.equipment + d.installation, 'hard');
    const soft = `(${R_('c_engineering')}+${R_('contAmt')})`;
    capRow('Building cost incl. allocated engineering & contingency', `IF(${R_('hard')}>0,${R_('c_building')}+${soft}*${R_('c_building')}/${R_('hard')},0)`, d.groups.building.cost, 'gB');
    capRow('Infrastructure cost incl. allocation', `IF(${R_('hard')}>0,${R_('c_infrastructure')}+${soft}*${R_('c_infrastructure')}/${R_('hard')},0)`, d.groups.infrastructure.cost, 'gI');
    capRow('Equipment + installation incl. allocation', `IF(${R_('hard')}>0,${R_('c_equipment')}+${R_('c_installation')}+${soft}*(${R_('c_equipment')}+${R_('c_installation')})/${R_('hard')},${soft})`, d.groups.equipment.cost, 'gE');
    capRow('Intangibles (licences + pre-operating)', `${R_('c_licenses')}+${R_('c_preOperating')}`, d.intangibles, 'intang');
    capRow('Steady-state operating year index', `MIN(COUNT(${ref.ramp.replace('Inputs!', '')}),${R_('OY')}-1)`, m.steadyYear - 1, 'steadyIdx', '0');
    XL.utils.book_append_sheet(wb, I.ws(), 'Inputs');

    /* ======================= Model ======================= */
    const M = new Sheet('Model'); M.cols = [46, ...Array.from({ length: N }, () => 13), 14];
    const row = {};
    M.add([s('Annual model (OMR) — every cell below is a formula; Y0 = start of investment, cash flows at year end')]);
    M.add([s('Line item'), ...r.periods.map(i => s('Y' + i))]);
    const P = (name, label, fn, vals, z = FM) => { const rn = M.rows.length + 1; row[name] = rn; M.add([s(label), ...r.periods.map(i => f(fn(i, cl(i), rn), vals ? vals[i] : null, z))]); return rn; };
    const V = (name, label, vals, z) => { const rn = M.rows.length + 1; row[name] = rn; M.add([s(label), ...vals.map(v => n(v, z))]); return rn; };
    const at = (k, c) => `${c}$${row[k]}`; const prev = (k, i) => i > 0 ? `${cl(i - 1)}$${row[k]}` : '0';
    V('t', 'Period (t)', r.periods, '0');
    P('opy', 'Operating year (0 = construction)', (i, c) => `IF(${at('t', c)}>=${ref.C},${at('t', c)}-${ref.C}+1,0)`, r.opYear, '0');
    P('isop', 'Operating flag', (i, c) => `IF(${at('opy', c)}>0,1,0)`, r.isOp.map(x => x ? 1 : 0), '0');
    P('util', 'Utilization', (i, c) => `IF(${at('opy', c)}=0,0,IF(${at('opy', c)}<=COUNT(${ref.ramp}),INDEX(${ref.ramp},1,${at('opy', c)}),${ref.util}))`, R.utilization.map(x => x / 100), FP);
    P('pf', 'Price index (escalation)', (i, c) => `IF(${at('opy', c)}=0,0,(1+${ref.pesc})^(${at('opy', c)}-1))`, r.periods.map(t => r.isOp[t] ? Math.pow(1 + num(Rv.priceEsc) / 100, r.opYear[t] - 1) : 0), F4);
    P('cf', 'Cost index (escalation)', (i, c) => `IF(${at('opy', c)}=0,0,(1+${ref.cesc})^(${at('opy', c)}-1))`, r.periods.map(t => r.isOp[t] ? Math.pow(1 + num(p.opex.costEsc) / 100, r.opYear[t] - 1) : 0), F4);
    r.products.forEach((q, j) => {
      const pr = prRefs[j];
      const opy = c => at('opy', c);
      const uF = c => pr.rampRef ? `IF(${opy(c)}<=COUNT(${pr.rampRef}),INDEX(${pr.rampRef},1,${opy(c)}),${pr.utilOv || ref.util})` : pr.utilOv ? `IF(${ref.util}>0,${at('util', c)}*${pr.utilOv}/${ref.util},${pr.utilOv})` : at('util', c);
      P('prod' + j, `Product ${j + 1} — production`, (i, c) => pr.rampRef || pr.utilOv ? `IF(${opy(c)}=0,0,${pr.cap}*${uF(c)})` : `${pr.cap}*${at('util', c)}`, q.production, '#,##0');
      P('sold' + j, `Product ${j + 1} — units sold`, (i, c) => `${at('prod' + j, c)}*${pr.share}`, q.unitsSold, '#,##0');
      P('price' + j, `Product ${j + 1} — price`, (i, c) => pr.escOv ? `IF(${at('opy', c)}=0,0,${pr.price}*(1+${pr.escOv})^(${at('opy', c)}-1))` : `${pr.price}*${at('pf', c)}`, q.price, '#,##0.00');
      P('srev' + j, `Product ${j + 1} — sales revenue`, (i, c) => `${at('sold' + j, c)}*${at('price' + j, c)}`, q.salesRevenue);
      P('xrev' + j, `Product ${j + 1} — export revenue`, (i, c) => `${at('srev' + j, c)}*${pr.exp}`, q.exportRevenue);
    });
    const sumProd = (key, c) => r.products.map((_, j) => at(key + j, c)).join('+') || '0';
    const sameUnit = new Set(r.products.map(q => q.unit)).size <= 1;
    if (sameUnit) P('prod', 'Total production', (i, c) => sumProd('prod', c), R.production, '#,##0');
    P('sales', 'Sales revenue', (i, c) => sumProd('srev', c), R.salesRevenue);
    P('other', 'Other revenue', (i, c) => `${ref.other}*${at('pf', c)}`, R.otherRevenue);
    P('rev', 'TOTAL REVENUE', (i, c) => `${at('sales', c)}+${at('other', c)}`, R.revenue);
    const lineRows = lineRefs.map((lr, k) => {
      const l = lr.l;
      const fn = (i, c) => {
        if (l.basis === 'pctRevenue') return `${lr.amt}/100*${at('rev', c)}`;
        if (l.basis === 'perUnit') return `${lr.amt}*${lr.prodIdx >= 0 ? at('prod' + lr.prodIdx, c) : (sameUnit ? at('prod', c) : '(' + sumProd('prod', c) + ')')}*${at('cf', c)}`;
        if (l.type === 'variable') return `IF(${ref.util}>0,${lr.amt}*${at('util', c)}/${ref.util},0)*${at('cf', c)}`;
        return `${lr.amt}*${at('cf', c)}`;
      };
      return P('ol' + k, 'Cost: ' + (l.name || en('op_' + l.key)) + ' (' + l.type + ')', fn, l.values);
    });
    const sumLines = (pred, c) => lineRefs.map((lr, k) => pred(lr.l) ? at('ol' + k, c) : null).filter(Boolean).join('+') || '0';
    const isFixed = l => l.type === 'fixed' && l.basis !== 'pctRevenue';
    P('var', 'Variable operating costs', (i, c) => sumLines(l => !isFixed(l), c), R.variableCost);
    P('fix', 'Fixed operating costs', (i, c) => sumLines(isFixed, c), R.fixedCost);
    P('pctc', '  of which % of revenue costs', (i, c) => sumLines(l => l.basis === 'pctRevenue', c), R.pctRevCost);
    P('sal', '  of which salaries', (i, c) => sumLines(l => l.key === 'salaries', c), R.salaryCost);
    P('opex', 'TOTAL OPERATING COST', (i, c) => `${at('var', c)}+${at('fix', c)}`, R.opexTotal);
    P('ebitda', 'EBITDA', (i, c) => `${at('rev', c)}-${at('opex', c)}`, R.ebitda);
    // capex & book depreciation
    P('capR', 'Replacement capex (equipment)', (i, c) => `IF(AND(${ref.repl}=1,${R_('gE').replace(/^/, 'Inputs!')}>0,${at('t', c)}>=${ref.C},MOD(${at('t', c)}-${ref.C}+1,${ref.Le})=0,${at('t', c)}+1<=${ref.N}-1),(${ref.c_equipment}+${ref.c_installation})*(1+${ref.cesc})^(${at('t', c)}-${ref.C}+1),0)`, R.capexReplacement);
    P('capex', 'Capital expenditure', (i, c) => (ref.phase ? `IF(${at('t', c)}<${ref.C},${ref.fixed}*INDEX(${ref.phase},1,${at('t', c)}+1)/SUM(${ref.phase}),0)` : `IF(${at('t', c)}<${ref.C},${ref.fixed}/${ref.C},0)`) + `+${at('capR', c)}`, R.capex);
    const bookDep = (costRef, lifeRef, c) => `IF(AND(${at('t', c)}>=${ref.C},${at('t', c)}<${ref.C}+${lifeRef}),IF(${ref.ddb}=2,VDB(${costRef},0,${lifeRef},${at('t', c)}-${ref.C},${at('t', c)}-${ref.C}+1,2,FALSE()),${costRef}/${lifeRef}),0)`;
    P('dB', 'Depreciation — buildings', (i, c) => bookDep(ref.gB, `ROUND(${ref.Lb},0)`, c), R.depBuilding);
    P('dI', 'Depreciation — infrastructure', (i, c) => bookDep(ref.gI, `ROUND(${ref.Li},0)`, c), R.depInfra);
    // equipment: active vintage k = INT((t-C)/Le); cost = initial for k=0, replacement for k>=1
    P('dE', 'Depreciation — equipment (incl. replacements)', (i, c) => {
      const k = `INT((${at('t', c)}-${ref.C})/${ref.Le})`;
      const cost = `IF(${k}=0,${ref.gE},IF(${ref.repl}=1,(${ref.c_equipment}+${ref.c_installation})*(1+${ref.cesc})^(${k}*${ref.Le}),0))`;
      const age = `(${at('t', c)}-${ref.C}-${k}*${ref.Le})`;
      return `IF(${at('t', c)}<${ref.C},0,IF(${ref.ddb}=2,IF(${cost}>0,VDB(${cost},0,${ref.Le},${age},${age}+1,2,FALSE()),0),${cost}/${ref.Le}))`;
    }, R.depEquipment);
    P('amR', 'Amortisation (regular)', (i, c) => `IF(AND(${at('t', c)}>=${ref.C},${at('t', c)}<${ref.C}+${ref.Am}),${ref.intang}/${ref.Am},0)`, null);
    P('am', 'Amortisation', (i, c) => i === N - 1 ? `${at('amR', c)}+(${ref.intang}-SUM($B$${row.amR}:$${lastCol}$${row.amR}))` : at('amR', c), R.amort);
    P('da', 'Depreciation & amortisation', (i, c) => `${at('dB', c)}+${at('dI', c)}+${at('dE', c)}+${at('am', c)}`, R.da);
    P('ebit', 'EBIT', (i, c) => `${at('ebitda', c)}-${at('da', c)}`, R.ebit);
    // tax depreciation
    P('tB', 'Tax depreciation — buildings', (i, c) => i === 0 ? `IF(AND(${ref.taxOman}=1,${at('t', c)}>=${ref.C}),MIN(${ref.gB}*${ref.rb},${ref.gB}),0)` : `IF(AND(${ref.taxOman}=1,${at('t', c)}>=${ref.C}),MAX(0,MIN(${ref.gB}*${ref.rb},${ref.gB}-SUM($B$${M.rows.length + 1}:${cl(i - 1)}$${M.rows.length + 1}))),0)`, R.taxDepB);
    P('tI', 'Tax depreciation — infrastructure', (i, c, rn) => i === 0 ? `IF(AND(${ref.taxOman}=1,${at('t', c)}>=${ref.C}),MIN(${ref.gI}*${ref.ri},${ref.gI}),0)` : `IF(AND(${ref.taxOman}=1,${at('t', c)}>=${ref.C}),MAX(0,MIN(${ref.gI}*${ref.ri},${ref.gI}-SUM($B$${rn}:${cl(i - 1)}$${rn}))),0)`, R.taxDepI);
    // fix tB self-reference (uses its own row number)
    M.rows[row.tB - 1] = [s('Tax depreciation — buildings'), ...r.periods.map(i => { const c = cl(i), rn = row.tB; return f(i === 0 ? `IF(AND(${ref.taxOman}=1,${at('t', c)}>=${ref.C}),MIN(${ref.gB}*${ref.rb},${ref.gB}),0)` : `IF(AND(${ref.taxOman}=1,${at('t', c)}>=${ref.C}),MAX(0,MIN(${ref.gB}*${ref.rb},${ref.gB}-SUM($B$${rn}:${cl(i - 1)}$${rn}))),0)`, R.taxDepB[i], FM); })];
    const wdvRow = M.rows.length + 2; // tE first, then wdv
    P('tE', 'Tax depreciation — equipment pool', (i, c) => `IF(AND(${ref.taxOman}=1,${at('t', c)}>=${ref.C}),(${i > 0 ? `${cl(i - 1)}$${wdvRow}` : '0'}+IF(${at('t', c)}=${ref.C},${ref.gE},0))*${ref.rp},0)`, R.taxDepE);
    P('wdv', 'Equipment pool — written-down value (end of year)', (i, c) => `IF(${ref.taxOman}=1,${i > 0 ? `${cl(i - 1)}$${wdvRow}` : '0'}+IF(${at('t', c)}=${ref.C},${ref.gE},0)-${at('tE', c)}+${at('capR', c)},0)`, null);
    P('tDA', 'Tax depreciation & amortisation', (i, c) => `IF(${ref.taxOman}=1,${at('tB', c)}+${at('tI', c)}+${at('tE', c)}+${at('am', c)},${at('da', c)})`, R.taxDA);
    // working capital
    P('wc', 'Working capital level', (i, c) => `CHOOSE(${ref.wcMode},${ref.wcPct}*${at('rev', c)},IF(${at('t', c)}>=${ref.C}-1,${ref.wcAmt},0),${at('isop', c)}*(${at('rev', c)}*${ref.recv}/365+${at('var', c)}*${ref.inv}/365-(${at('opex', c)}-${at('sal', c)})*${ref.pay}/365))`, R.wcLevel);
    P('dwc', 'Change in working capital', (i, c) => `${at('wc', c)}-${prev('wc', i).replace(/\$(\d+)$/, '$$$1')}`, R.dWC);
    P('wcr', 'Working capital recovery', (i, c) => i === N - 1 ? at('wc', c) : '0', R.wcRecovery);
    // residual & gains (final year)
    const bookEnd = `(${ref.gB}+${ref.gI}+${ref.gE}+SUM($B$${row.capR}:$${lastCol}$${row.capR})-SUM($B$${row.dB}:$${lastCol}$${row.dB})-SUM($B$${row.dI}:$${lastCol}$${row.dI})-SUM($B$${row.dE}:$${lastCol}$${row.dE}))`;
    const deprRes = `IF(${ref.resMode}=2,(${ref.gB}+${ref.gI}+${ref.gE})*${ref.resPct},${bookEnd})`;
    const taxWdv = `IF(${ref.taxOman}=1,(${ref.gB}-SUM($B$${row.tB}:$${lastCol}$${row.tB}))+(${ref.gI}-SUM($B$${row.tI}:$${lastCol}$${row.tI}))+$${lastCol}$${row.wdv},${bookEnd})`;
    const landRes = `${ref.c_land}*${ref.landRes}`;
    P('res', 'Residual value', (i) => i === N - 1 ? `${deprRes}+${landRes}` : '0', R.residual);
    P('gain', 'Gain on disposal (book)', (i) => i === N - 1 ? `(${deprRes}-${bookEnd})+(${landRes}-${ref.c_land})` : '0', R.gain);
    P('decom', 'Decommissioning cost (final year, tax-deductible)', (i) => i === N - 1 ? `${ref.decom}` : '0', R.decommission);
    P('tgain', 'Gain on disposal (tax)', (i) => i === N - 1 ? `(${deprRes}-${taxWdv})+(${landRes}-${ref.c_land})` : '0', R.taxGain);
    // investment & funding
    const initWC = `INDEX($B$${row.wc}:$${lastCol}$${row.wc},1,${ref.C}+1)`;
    const initInv = `(${ref.fixed}+MAX(0,${initWC}))`;
    const fundable = `MAX(0,${initInv}-${ref.grant})`;
    const facAmtSum = facRefs.length ? `SUM(Inputs!$D$${facFirst}:$D$${facLast})` : '0';
    const facShareSum = facRefs.length ? `SUM(Inputs!$C$${facFirst}:$C$${facLast})` : '0';
    const totalDebt = `MIN(${fundable},IF(${ref.loanMode}=2,${facAmtSum},MAX(0,(1-${ref.eq})*${fundable})))`;
    P('grantF', 'Grant', (i) => i === 0 ? ref.grant : '0', R.grant);
    // facilities
    const aggI = [], aggIP = [], aggP = [], aggD = [], aggB = [];
    r.facilities.forEach((fr, j) => {
      const fa = facRefs[j]; const pre = 'F' + (j + 1) + ' ';
      const w = `IF(${ref.loanMode}=2,IF(${facAmtSum}>0,${fa.amount}/${facAmtSum},1/${facRefs.length}),IF(${facShareSum}>0,${fa.share}/${facShareSum},1/${facRefs.length}))`;
      const amt = `(${totalDebt}*${w})`;
      const rs = `(${ref.C}+${fa.grace})`;
      const capU = `IF(${fa.idc}=1,${ref.C},0)`;
      const rowOpen = M.rows.length + 1, rowInt = rowOpen + 1, rowCap = rowOpen + 2, rowDraw = rowOpen + 3, rowPre = rowOpen + 4, rowPrin = rowOpen + 5, rowClose = rowOpen + 6;
      const base = `INDEX($B$${rowPre}:$${lastCol}$${rowPre},1,${rs}+1)`;
      const ann = `IF(${fa.rate}>0,${base}*${fa.rate}/(1-(1+${fa.rate})^(-${fa.years})),${base}/${fa.years})`;
      P('fo' + j, pre + 'opening balance', (i) => i === 0 ? '0' : `${cl(i - 1)}$${rowClose}`, r.periods.map(i => i > 0 ? fr.balance[i - 1] : 0));
      P('fi' + j, pre + 'interest / profit accrued', (i, c) => i === 0 ? '0' : `${c}$${rowOpen}*${fa.rate}`, fr.interest);
      P('fc' + j, pre + 'interest capitalised', (i, c) => `IF(${at('t', c)}<${capU},${c}$${rowInt},0)`, fr.capitalized);
      P('fd' + j, pre + 'drawdown', (i, c) => ref.phase ? `IF(${at('t', c)}<${ref.C},${amt}*INDEX(${ref.phase},1,${at('t', c)}+1)/SUM(${ref.phase}),0)` : `IF(${at('t', c)}<${ref.C},${amt}/${ref.C},0)`, fr.drawdown);
      P('fp' + j, pre + 'balance before repayment', (i, c) => `${c}$${rowOpen}+${c}$${rowCap}+${c}$${rowDraw}`, null);
      P('fr' + j, pre + 'principal repaid', (i, c) => `IF(AND(${at('t', c)}>=${rs},${c}$${rowPre}>0.000001),IF(${at('t', c)}=${ref.N}-1,${c}$${rowPre},MIN(${c}$${rowPre},IF(${fa.ann}=1,MAX(0,${ann}-${c}$${rowInt}),${base}/${fa.years}))),0)`, fr.principal);
      P('fb' + j, pre + 'closing balance', (i, c) => `${c}$${rowPre}-${c}$${rowPrin}`, fr.balance);
      aggI.push('fi' + j); aggIP.push(['fi' + j, 'fc' + j]); aggP.push('fr' + j); aggD.push('fd' + j); aggB.push('fb' + j);
    });
    const sumK = (ks, c) => ks.map(k => at(k, c)).join('+') || '0';
    P('int', 'Interest / profit (expense)', (i, c) => sumK(aggI, c), R.interest);
    P('intP', 'Interest / profit paid', (i, c) => aggIP.map(([a, b]) => `(${at(a, c)}-${at(b, c)})`).join('+') || '0', R.interestPaid);
    P('draw', 'Loan drawdowns', (i, c) => sumK(aggD, c), R.drawdown);
    P('prin', 'Principal repaid', (i, c) => sumK(aggP, c), R.principal);
    P('bal', 'Debt outstanding', (i, c) => sumK(aggB, c), R.loanBalance);
    P('ds', 'Debt service', (i, c) => `${at('intP', c)}+${at('prin', c)}`, R.debtService);
    // taxable income (tax computed on the Tax sheet)
    P('hol', 'Tax exemption flag', (i, c) => `IF(AND(${at('t', c)}>=${ref.C},${at('t', c)}<${ref.C}+${ref.hol}),1,0)`, r.periods.map(t => (t >= r.opStart && t < r.opStart + Math.max(0, Math.round(num(F.taxHolidayYears)))) ? 1 : 0), '0');
    P('tiU', 'Taxable income — unlevered', (i, c) => `${at('ebitda', c)}-${at('tDA', c)}+${at('tgain', c)}-${at('decom', c)}`, R.taxableUnlev);
    P('tiL', 'Taxable income — after interest', (i, c) => `${at('tiU', c)}-${at('int', c)}`, R.taxableLev);
    const taxURow = M.rows.length + 1, taxLRow = taxURow + 1;
    P('taxU', 'Income tax — unlevered (for project cash flow)', (i, c) => `Tax!${c}$${0}`, R.taxUnlev); // placeholder, fixed below
    P('taxL', 'Income tax', (i, c) => `Tax!${c}$${0}`, R.tax);
    P('np', 'NET PROFIT AFTER TAX', (i, c) => `${at('ebit', c)}+${at('gain', c)}-${at('decom', c)}-${at('int', c)}-${at('taxL', c)}`, R.netProfit);
    P('fcf', 'PROJECT FREE CASH FLOW (unlevered)', (i, c) => `${at('ebitda', c)}-${at('taxU', c)}-${at('capex', c)}-${at('dwc', c)}+${at('wcr', c)}+${at('res', c)}-${at('decom', c)}+${at('grantF', c)}`, R.projectCF);
    P('df', 'Discount factor', (i, c) => `1/(1+${ref.disc})^${at('t', c)}`, r.periods.map(t => 1 / Math.pow(1 + m.discountRate, t)), F4);
    P('pv', 'Present value', (i, c) => `${at('fcf', c)}*${at('df', c)}`, R.projectCF.map((v, t) => v / Math.pow(1 + m.discountRate, t)));
    let cu = 0;
    P('cum', 'Cumulative project cash flow', (i, c) => i === 0 ? at('fcf', c) : `${prev('cum', i)}+${at('fcf', c)}`, R.projectCF.map(v => cu += v));
    let cd = 0;
    P('cumD', 'Cumulative discounted cash flow', (i, c) => i === 0 ? at('pv', c) : `${prev('cumD', i)}+${at('pv', c)}`, R.projectCF.map((v, t) => cd += v / Math.pow(1 + m.discountRate, t)));
    P('ecf', 'EQUITY CASH FLOW', (i, c) => `${at('ebitda', c)}-${at('taxL', c)}-${at('capex', c)}-${at('dwc', c)}+${at('wcr', c)}+${at('res', c)}-${at('decom', c)}+${at('grantF', c)}+${at('draw', c)}-${at('intP', c)}-${at('prin', c)}`, R.equityCF);
    P('cfads', 'Cash available for debt service', (i, c) => `IF(${at('isop', c)}=1,${at('ebitda', c)}-${at('taxL', c)}-${at('dwc', c)}-${at('capR', c)},0)`, R.cfads);
    P('dscr', 'DSCR', (i, c) => `IF(AND(${at('isop', c)}=1,${at('ds', c)}>0.000000001),${at('cfads', c)}/${at('ds', c)},"")`, R.dscr.map(v => v == null ? '' : v), F2);
    // payback helpers
    const pbRows = (cumKey, flowKey, label) => {
      const crossRow = M.rows.length + 1, firstRow = crossRow + 1;
      P(cumKey + 'x', label + ' — crossing flag', (i, c) => i === 0 ? '0' : `IF(AND(${prev(cumKey, i)}<0,${at(cumKey, c)}>=0),1,0)`, null, '0');
      P(cumKey + 'f', label + ' — first crossing', (i, c) => i === 0 ? '0' : `IF(AND(${c}$${crossRow}=1,SUM($B$${crossRow}:${cl(i - 1)}$${crossRow})=0),1,0)`, null, '0');
      P(cumKey + 'v', label + ' — years at crossing', (i, c) => i === 0 ? '0' : `IF(${c}$${firstRow}=1,${at('t', c)}-1+(-${prev(cumKey, i)})/${at(flowKey, c)},0)`, null, F2);
    };
    pbRows('cum', 'fcf', 'Simple payback'); pbRows('cumD', 'pv', 'Discounted payback');
    // fix tax references
    M.rows[taxURow - 1] = [s('Income tax — unlevered (for project cash flow)'), ...r.periods.map(i => f(`Tax!${cl(i)}$TAXU`, R.taxUnlev[i], FM))];
    M.rows[taxLRow - 1] = [s('Income tax'), ...r.periods.map(i => f(`Tax!${cl(i)}$TAXL`, R.tax[i], FM))];

    /* ======================= Tax (loss carry-forward, FIFO with expiry) ======================= */
    const TX = new Sheet('Tax'); TX.cols = [40, ...Array.from({ length: N }, () => 12)];
    TX.add([s('Income tax with loss carry-forward (FIFO, expiring after the carry-forward years). Rows = loss year (vintage), columns = tax year.')]);
    TX.add([s('Year'), ...r.periods.map(i => s('Y' + i))]);
    const tRowT = TX.add([s('Period (t)'), ...r.periods.map(i => f(`Model!${cl(i)}$${row.t}`, i, '0'))]);
    const block = (tiKey, title) => {
      TX.add([]); TX.add([s(title)]);
      const tiRow = TX.add([s('Taxable income'), ...r.periods.map(i => f(`Model!${cl(i)}$${row[tiKey]}`, null, FM))]);
      const holRow = TX.add([s('Exemption flag'), ...r.periods.map(i => f(`Model!${cl(i)}$${row.hol}`, null, '0'))]);
      const lossRow = TX.add([s('New tax loss (if not exempt)'), ...r.periods.map(i => { const c = cl(i); return f(`IF(AND(${ref.Kc}>0,${c}$${holRow}=0,${c}$${tiRow}<0),-${c}$${tiRow},0)`, null, FM); })]);
      const availStart = TX.rows.length + 2; // header then N rows
      const useStart = availStart + N + 2, remStart = useStart + N + 1;
      const usedRow = availStart + N; // total used row placed right after avail block
      TX.add([s('Available losses by vintage (start of year)')]);
      for (let v = 0; v < N; v++) TX.add([s('  from Y' + v), ...r.periods.map(i => { if (i === 0) return n(0, FM); const c = cl(i); return f(`IF(AND(${c}$${tRowT}>${v},${c}$${tRowT}-${v}<=${ref.Kc}),${cl(i - 1)}$${remStart + v},0)`, null, FM); })]);
      TX.add([s('Losses used'), ...r.periods.map(i => { const c = cl(i); return f(`IF(${c}$${holRow}=1,0,MIN(MAX(${c}$${tiRow},0),SUM(${c}$${availStart}:${c}$${availStart + N - 1})))`, null, FM); })]);
      TX.add([s('Use by vintage')]);
      for (let v = 0; v < N; v++) TX.add([s('  from Y' + v), ...r.periods.map(i => { const c = cl(i); const prior = v === 0 ? '0' : `SUM(${c}$${availStart}:${c}$${availStart + v - 1})`; return f(`MIN(${c}$${availStart + v},MAX(0,${c}$${usedRow}-${prior}))`, null, FM); })]);
      void useStart;
      const useStartReal = usedRow + 2;
      // remaining block
      const remHeader = TX.rows.length + 1; void remHeader;
      TX.add([s('Remaining by vintage (end of year)')]);
      const remStartReal = TX.rows.length + 1;
      for (let v = 0; v < N; v++) TX.add([s('  from Y' + v), ...r.periods.map(i => { const c = cl(i); if (i < v) return n(0, FM); if (i === v) return f(`${c}$${lossRow}`, null, FM); return f(`IF(${c}$${tRowT}-${v}>${ref.Kc},0,${cl(i - 1)}$${remStartReal + v}-${c}$${useStartReal + v})`, null, FM); })]);
      // patch avail formulas to point at the real remaining block
      for (let v = 0; v < N; v++) { const rIdx = availStart + v - 1; TX.rows[rIdx] = [s('  from Y' + v), ...r.periods.map(i => { if (i === 0) return n(0, FM); const c = cl(i); return f(`IF(AND(${c}$${tRowT}>${v},${c}$${tRowT}-${v}<=${ref.Kc}),${cl(i - 1)}$${remStartReal + v},0)`, null, FM); })]; }
      const taxRow = TX.add([s('INCOME TAX — ' + title), ...r.periods.map(i => { const c = cl(i); return f(`IF(${c}$${holRow}=1,0,MAX(0,${c}$${tiRow}-${c}$${usedRow})*${ref.tax})`, (tiKey === 'tiU' ? R.taxUnlev : R.tax)[i], FM); })]);
      return taxRow;
    };
    const taxLRowT = block('tiL', 'after interest (company tax)');
    const taxURowT = block('tiU', 'unlevered (for project cash flow)');
    // resolve placeholders in Model
    for (const rIdx of [taxURow - 1, taxLRow - 1]) M.rows[rIdx] = M.rows[rIdx].map(cell => cell && cell.f ? Object.assign({}, cell, { f: cell.f.replace('$TAXU', '$' + taxURowT).replace('$TAXL', '$' + taxLRowT) }) : cell);
    { // simplified balance sheet, all formulas from the rows above (last year: assets sold or recovered)
      let bs = null; try { bs = E.balanceSheet(r); } catch (e) { bs = null; }
      const bv = k => bs ? bs.map(x => x[k]) : null;
      M.add([]); M.add([s('BALANCE SHEET (simplified, end of year)')]);
      const sumTo = (k, c) => `SUM($B$${row[k]}:${c}$${row[k]})`;
      P('bsNfa', 'Net fixed and intangible assets', (i, c) => i === N - 1 ? '0' : `${sumTo('capex', c)}-${sumTo('da', c)}`, bs ? bs.map(x => x.fixed + x.intang) : null);
      P('bsWc', 'Working capital', (i, c) => i === N - 1 ? '0' : `${c}$${row.wc}`, bv('wc'));
      P('bsInj', 'Equity paid in during construction', (i, c) => `IF(AND(${c}$${row.opy}=0,${c}$${row.ecf}<0),-${c}$${row.ecf},0)`, bs ? bs.map((x, i) => x.paidIn - (i ? bs[i - 1].paidIn : 0)) : null);
      P('bsCash', 'Cash (equity cash flows retained in the project)', (i, c) => `${sumTo('ecf', c)}+${sumTo('bsInj', c)}`, bv('cash'));
      P('bsA', 'TOTAL ASSETS', (i, c) => `${c}$${row.bsNfa}+${c}$${row.bsWc}+${c}$${row.bsCash}`, bv('assets'));
      P('bsD', 'Debt outstanding', (i, c) => `${c}$${row.bal}`, bv('debt'));
      P('bsE', 'Equity (paid in + grant + retained profit)', (i, c) => `${sumTo('bsInj', c)}+${sumTo('grantF', c)}+${sumTo('np', c)}`, bv('equity'));
      P('bsChk', 'Check: assets − debt − equity (should be 0)', (i, c) => `${c}$${row.bsA}-${c}$${row.bsD}-${c}$${row.bsE}`, bv('check'));
    }
    XL.utils.book_append_sheet(wb, M.ws(), 'Model');
    XL.utils.book_append_sheet(wb, TX.ws(), 'Tax');

    /* ======================= Results ======================= */
    const RS = new Sheet('Results'); RS.cols = [48, 20, 90];
    const rng = k => `Model!$B$${row[k]}:$${lastCol}$${row[k]}`;
    const stCol = `${ref.C}+${ref.steadyIdx}+1`; // 1-based index in period range
    const atSteady = k => `INDEX(${rng(k)},1,${stCol})`;
    RS.add([s('Results — formulas recalculate from the Inputs sheet')]);
    RS.add([s(p.sample ? 'FICTIONAL SAMPLE PROJECT — illustrative numbers' : 'Preliminary financial screening only — not a bankable feasibility study')]);
    RS.add([s('Metric'), s('Value'), s('Note')]);
    const out = {};
    const rr = (key, label, cell, note) => { const rn = RS.add([s(label), cell, s(note || '')]); out[key] = rn; return rn; };
    rr('decision', 'Feasibility decision (from the app)', s(en('st_' + A.dec.status)), 'Includes a sensitivity check the spreadsheet does not recompute: ' + A.dec.reasons.map(x => { const pr = Object.assign({}, x.x || {}); if (typeof pr.pct === 'number') pr.pct = Math.round(pr.pct * 100) + '%'; if (typeof pr.amt === 'number') pr.amt = 'OMR ' + Math.round(pr.amt).toLocaleString('en-US'); if (typeof pr.re === 'number') pr.re = (pr.re * 100).toFixed(1) + '%'; return enP(x.k, pr); }).join(' '));
    rr('conf', 'Confidence in inputs (from the app)', s(en('conf_' + A.conf.level)), 'Based on completeness and stated reliability; not a probability of success');
    rr('fixed', 'Total capital investment (CAPEX)', f(ref.fixed, m.fixedInvestment, FM));
    rr('init', 'Initial investment incl. working capital', f(`${ref.fixed}+MAX(0,INDEX(${rng('wc')},1,${ref.C}+1))`, m.initialInvestment, FM));
    rr('debt', 'Total debt', f(`SUM(${rng('draw')})`, m.loanAmount, FM));
    rr('npv', 'NPV (project)', f(`SUM(${rng('pv')})`, m.npv, FM), 'Sum of discounted project free cash flows; Year 0 not discounted');
    rr('irr', 'Project IRR', f(`IFERROR(IRR(${rng('fcf')}),IFERROR(IRR(${rng('fcf')},-0.1),IFERROR(IRR(${rng('fcf')},0.3),"Undefined")))`, m.irr.value == null ? 'Undefined' : m.irr.value, FP), m.irr.status === 'multiple' ? 'Several IRRs exist (cash flows change sign more than once)' : '');
    rr('enpv', 'Equity NPV', f(`Model!$B$${row.ecf}+NPV(${ref.edisc},Model!$C$${row.ecf}:$${lastCol}$${row.ecf})`, m.equityNpv, FM));
    rr('eirr', 'Equity IRR', f(`IFERROR(IRR(${rng('ecf')}),IFERROR(IRR(${rng('ecf')},-0.1),IFERROR(IRR(${rng('ecf')},0.3),"Undefined")))`, m.equityIrr.value == null ? 'Undefined' : m.equityIrr.value, FP));
    rr('sy', 'Steady-state operating year', f(`${ref.steadyIdx}+1`, m.steadyYear, '0'));
    rr('rev', 'Annual sales revenue (steady year)', f(atSteady('rev'), m.revenue, FM)); rr('opex', 'Annual operating cost', f(atSteady('opex'), m.opex, FM));
    rr('fixc', '  of which fixed costs', f(atSteady('fix'), m.fixedCost, FM)); rr('varc', '  of which variable costs (incl. % of revenue)', f(atSteady('var'), m.variableCost, FM));
    if (m.unitCost && row.prod) {
      const u = m.unitCost.unit || 'unit';
      rr('uprod', 'Production (steady year, ' + u + ')', f(atSteady('prod'), m.unitCost.production, '#,##0'));
      rr('ucash', 'Unit production cost — cash (OMR/' + u + ')', f(`IF(B${out.uprod}>0,B${out.opex}/B${out.uprod},0)`, m.unitCost.cash, '#,##0.000'), 'Operating cost ÷ production, incl. non-recoverable VAT and customs on inputs');
      rr('ufull', 'Unit production cost — incl. depreciation (OMR/' + u + ')', f(`IF(B${out.uprod}>0,(B${out.opex}+${atSteady('da')})/B${out.uprod},0)`, m.unitCost.full, '#,##0.000'));
    }
    { const ms = E.msp ? E.msp(p) : null;
      if (ms) rr('msp', 'Minimum selling price: price change that gives NPV = 0 (from the app)', n(ms.change, FP), 'All product prices ' + (ms.change >= 0 ? '+' : '') + Math.round(ms.change * 1000) / 10 + '%: ' + ms.prices.map(q => (q.name || 'Product') + ' ' + Math.round(q.price * 1000) / 1000 + ' OMR/' + (q.unit || 'unit')).join('; ') + '. Found by the app with a goal seek; use Data → What-If → Goal Seek on the price inputs to repeat it'); }
    { const cbs = ['land', 'building', 'equipment', 'installation', 'infrastructure', 'engineering', 'licenses', 'preOperating'];
      rr('capit', 'Customs duty + non-recoverable VAT in CAPEX', f(cbs.map(k => ref['c_' + k]).join('+') + '-(' + cbs.map(k => ref['cb_' + k]).join('+') + ')', (m.indirect ? m.indirect.capexDuty + m.indirect.capexVat : 0), FM), 'Recoverable VAT is not a cost; it is reclaimed from the Tax Authority'); }
    if (m.indirect) rr('opit', 'Customs duty + non-recoverable VAT in operating costs (over horizon, from the app)', n(m.indirect.lifeOpexDuty + m.indirect.lifeOpexVat, FM));
    rr('ebitda', 'EBITDA', f(atSteady('ebitda'), m.ebitda, FM)); rr('ebit', 'EBIT', f(atSteady('ebit'), m.ebit, FM));
    rr('np', 'Net profit after tax', f(atSteady('np'), m.netProfit, FM)); rr('fcf', 'Annual free cash flow (project)', f(atSteady('fcf'), m.fcf, FM));
    rr('pb', 'Simple payback (years from Y0)', f(`IF(SUM(Model!$B$${row.cumf}:$${lastCol}$${row.cumf})=0,"Never within horizon",SUM(Model!$B$${row.cumv}:$${lastCol}$${row.cumv}))`, m.paybackSimple == null ? 'Never within horizon' : m.paybackSimple, '0.00'));
    rr('dpb', 'Discounted payback (years from Y0)', f(`IF(SUM(Model!$B$${row.cumDf}:$${lastCol}$${row.cumDf})=0,"Never within horizon",SUM(Model!$B$${row.cumDv}:$${lastCol}$${row.cumDv}))`, m.paybackDiscounted == null ? 'Never within horizon' : m.paybackDiscounted, '0.00'));
    rr('roi', 'ROI (average net profit / initial investment)', f(`SUMPRODUCT(${rng('np')},${rng('isop')})/${ref.OY}/B${out.init}`, m.roi || 0, FP));
    rr('pm', 'Net profit margin', f(`IF(B${out.rev}>0,B${out.np}/B${out.rev},0)`, m.profitMargin || 0, FP));
    rr('em', 'EBITDA margin', f(`IF(B${out.rev}>0,B${out.ebitda}/B${out.rev},0)`, m.ebitdaMargin || 0, FP));
    const pctRate = lineRefs.filter(x => x.l.basis === 'pctRevenue').map(x => `${x.amt}/100`).join('+') || '0';
    const contrib = `(${atSteady('sales')}*(1-(${pctRate}))-(${atSteady('var')}-${atSteady('pctc')}))`;
    const need = `(${atSteady('fix')}+${atSteady('da')}-${atSteady('other')}*(1-(${pctRate})))`;
    rr('beu', 'Break-even utilization (EBIT = 0)', f(`IF(${contrib}>0,${atSteady('util')}*MAX(0,${need}/${contrib}),"Not reachable")`, m.breakEven.accounting ? m.breakEven.accounting.utilization / 100 : 'Not reachable', FP));
    rr('ber', 'Break-even sales revenue (EBIT = 0)', f(`IF(${contrib}>0,${atSteady('sales')}*MAX(0,${need}/${contrib})+${atSteady('other')},"Not reachable")`, m.breakEven.accounting ? m.breakEven.accounting.revenue : 'Not reachable', FM));
    rr('dmin', 'Minimum DSCR', f(`IF(COUNT(${rng('dscr')})=0,"No loan",MIN(${rng('dscr')}))`, m.minDSCR == null ? 'No loan' : m.minDSCR, F2), 'Required: ' + num(F.minDSCR, 1.25));
    rr('davg', 'Average DSCR', f(`IF(COUNT(${rng('dscr')})=0,"No loan",AVERAGE(${rng('dscr')}))`, m.avgDSCR == null ? 'No loan' : m.avgDSCR, F2));
    rr('tax', 'Income tax over horizon', f(`SUM(${rng('taxL')})`, R.tax.reduce((a2, b2) => a2 + b2, 0), FM));
    const mc = extra && extra.mc;
    if (mc) { RS.add([]); RS.add([s('Risk simulation (values from the app, not recalculated)')]); rr('mc1', 'Chance NPV < 0', n(mc.probNeg, FP), mc.n + ' runs'); rr('mc2', 'NPV P10', n(mc.p10, FM)); rr('mc3', 'NPV P50', n(mc.p50, FM)); rr('mc4', 'NPV P90', n(mc.p90, FM));
      if (mc.seProb != null) rr('mc5', '95% sampling margin on chance NPV < 0 (±)', n(1.96 * mc.seProb, FP));
      if (mc.expLoss != null) rr('mc6', 'Expected loss (average shortfall below NPV 0 across all runs)', n(mc.expLoss, FM));
      if (mc.dscrBelowTarget != null) rr('mc7', 'Chance minimum DSCR below target', n(mc.dscrBelowTarget, FP));
      if (mc.contributors) rr('mc8', 'Main uncertainty drivers (share of NPV variation)', s(mc.contributors.filter(c => Math.abs(c.rho) > 0.02).slice(0, 4).map(c => en('rd_' + c.k) + ' ' + Math.round(c.share * 100) + '%').join(', ')));
      if (mc.conv) rr('mc9', 'Convergence', s(mc.stable ? 'Stable' : 'Not yet stable — run more simulations')); }
    RS.add([]); RS.add([s('Preliminary financial screening only — not a bankable feasibility study.')]);
    XL.utils.book_append_sheet(wb, RS.ws(), 'Results');

    /* ======================= Summary (figures are live links to Results) ======================= */
    const SU = new Sheet('Summary'); SU.cols = [46, 22, 80];
    const link = (k, z) => f(`Results!B${out[k]}`, RS.rows[out[k] - 1][1].v, z);
    SU.add([s('Executive summary — ' + (p.info.name || 'Project'))]);
    SU.add([s(p.sample ? 'FICTIONAL SAMPLE PROJECT — illustrative numbers' : 'Preliminary financial screening only — not a bankable feasibility study')]);
    SU.add([]);
    SU.add([s('Decision'), s(en('st_' + A.dec.status)), s(A.dec.reasons.map(x => { const pr = Object.assign({}, x.x || {}); if (typeof pr.pct === 'number') pr.pct = Math.round(pr.pct * 100) + '%'; if (pr.amt != null) pr.amt = Math.round(pr.amt); if (pr.re != null) pr.re = (pr.re * 100).toFixed(1) + '%'; return enP(x.k, pr); }).join(' | '))]);
    SU.add([s('Confidence in inputs'), s(en('conf_' + A.conf.level))]);
    SU.add([]); SU.add([s('Key figures'), s('Value'), s('Linked to')]);
    [['init', 'Initial investment incl. working capital', FM], ['npv', 'NPV (project)', FM], ['irr', 'Project IRR', FP], ['eirr', 'Equity IRR', FP], ['pb', 'Simple payback (years)', '0.00'], ['dpb', 'Discounted payback (years)', '0.00'],
      ['rev', 'Revenue (steady year)', FM], ['np', 'Net profit after tax (steady year)', FM], ['beu', 'Break-even utilization', FP], ['dmin', 'Minimum DSCR', F2]].forEach(([k, l, z]) => { if (out[k]) SU.add([s(l), link(k, z), s('Results!B' + out[k])]); });
    { let st = null; try { st = E.stressTest(p); } catch (e) { st = null; }
      SU.add([]); SU.add([s('Risk highlights (values from the app)')]);
      if (st && st.single.length) { const w = st.single[0]; SU.add([s('Largest single risk: ' + en('rd_' + w.k) + ' (' + w.size + ')'), n(w.dNpv, FM), s('Change in NPV')]); }
      if (st) { const wc = st.combos.slice().sort((a2, b2) => a2.npv - b2.npv)[0]; if (wc) SU.add([s('Worst combined scenario: ' + en('sc_' + wc.id)), n(wc.npv, FM), s('NPV')]); }
      const mc = extra && extra.mc; if (mc) SU.add([s('Chance NPV < 0 (simulation, ' + mc.n + ' runs)'), n(mc.probNeg, FP)]); }
    SU.add([]); SU.add([s('Recommendation'), s(''), s(en('fr_' + A.dec.status))]);
    XL.utils.book_append_sheet(wb, SU.ws(), 'Summary');

    /* ======================= Scenarios, monthly, sources ======================= */
    const SC = new Sheet('Scenarios'); SC.cols = [34, 16, 16, 16, 16, 16, 16, 16];
    const scn = A.sc; const SS = [['Optimistic', scn.optimistic.metrics, p.scenarios.optimistic], ['Base case', scn.base.metrics, null], ['Pessimistic', scn.pessimistic.metrics, p.scenarios.pessimistic]];
    SC.add([s('Scenarios and sensitivity (values computed by the app)')]); SC.add([s('Metric'), ...SS.map(x => s(x[0]))]);
    for (const [k, l] of [['price', 'Price change %'], ['volume', 'Demand change %'], ['capex', 'Capex change %'], ['opex', 'Opex change %'], ['rate', 'Interest rate change (pp)'], ['delay', 'Construction delay (years)']]) SC.add([s(l), ...SS.map(x => n(x[2] ? num(x[2][k]) : 0))]);
    SC.add([s('NPV'), ...SS.map(x => n(x[1].npv, FM))]); SC.add([s('Project IRR'), ...SS.map(x => x[1].irr.value == null ? s('Undefined') : n(x[1].irr.value, FP))]);
    SC.add([s('Equity IRR'), ...SS.map(x => x[1].hasLoan && x[1].equityIrr.value != null ? n(x[1].equityIrr.value, FP) : s('-'))]);
    SC.add([]); SC.add([s('NPV for single-variable changes'), ...A.sens.price.map(x => s((x.step > 0 ? '+' : '') + x.step + '%'))]);
    E.SENS_VARS.forEach(v => SC.add([s(en('v_' + v)), ...A.sens[v].map(x => n(x.npv, FM))]));
    { let st = null; try { st = E.stressTest(p); } catch (e) { st = null; }
      if (st) { SC.add([]); SC.add([s('Stress test (sizes are user assumptions; values computed by the app)')]); SC.add([s('Driver'), s('Adverse change'), s('Unit'), s('NPV'), s('Change in NPV'), s('Project IRR'), s('Min DSCR')]);
        st.single.forEach(r0 => SC.add([s(en('rd_' + r0.k)), n(r0.size), s(E.RISK_DRIVERS[r0.k][0] === 'yr' ? 'years' : E.RISK_DRIVERS[r0.k][0] === 'pp' ? 'pp' : '%'), n(r0.npv, FM), n(r0.dNpv, FM), r0.irr == null ? s('Undefined') : n(r0.irr, FP), r0.minDSCR == null ? s('-') : n(r0.minDSCR, '0.00')]));
        SC.add([]); SC.add([s('Combined scenario'), s('Drivers'), s(''), s('NPV'), s('Funding gap'), s('Project IRR'), s('Min DSCR')]);
        st.combos.forEach(c => SC.add([s(c.name || en('sc_' + c.id)), s(c.drivers.map(k => en('rd_' + k)).join(', ')), s(''), n(c.npv, FM), n(c.gap > 1 ? c.gap : 0, FM), c.irr == null ? s('Undefined') : n(c.irr, FP), c.minDSCR == null ? s('-') : n(c.minDSCR, '0.00')])); } }
    XL.utils.book_append_sheet(wb, SC.ws(), 'Scenarios');
    const mo = A.monthly;
    if (mo) {
      const MO = new Sheet('Monthly cash'); MO.cols = [12, 14, 14, 14, 14, 14, 14, 14, 16, 16];
      MO.add([s('Monthly view: the annual model spread over months (each year adds up to the Model sheet). Peak funding requirement:'), n(mo.peakFunding, FM)]);
      MO.add([s('Month'), s('Revenue'), s('Operating costs'), s('EBITDA'), s('Working-capital change'), s('Tax'), s('Operating cash'), s('Capex'), s('Funding in'), s('Debt service'), s('Cum. before financing'), s('Cash balance')]);
      mo.rows.forEach(x => MO.add([s(x.label), n(x.revenue, FM), n(x.costs, FM), n(x.ebitda, FM), n(x.wcChange, FM), n(x.tax, FM), n(x.operating, FM), n(x.capex, FM), n(x.funding, FM), n(x.debt, FM), n(x.cumPre, FM), n(x.balance, FM)]));
      XL.utils.book_append_sheet(wb, MO.ws(), 'Monthly cash');
    }
    { const MT = new Sheet('Market & technical'); MT.cols = [34, 22, 22, 18, 40];
      const MK = p.market || {}, TC = p.tech || {}; let mk = null; try { mk = E.marketCheck(r); } catch (e) { mk = null; }
      MT.add([s('Market feasibility (as entered; checks computed by the app)')]);
      if (MK.target) MT.add([s('Target market'), s(MK.target)]);
      if (mk && mk.filled) { MT.add([s('Product'), s('Planned sales'), s('Market size'), s('Planned share'), s('Price check')]); mk.prods.forEach(x => MT.add([s(x.name || x.id), n(x.sold, '#,##0'), x.total == null ? s('-') : n(x.total, '#,##0'), x.share == null ? s('-') : n(x.share, FP), s(x.priceFlag ? en('pf_' + x.priceFlag) : '-')])); }
      else MT.add([s('No market size entered')]);
      (MK.segments || []).filter(x => x.name).forEach(x => MT.add([s('Segment'), s(x.name), x.share === '' || x.share == null ? s('') : n(num(x.share) / 100, FP), s(x.evidence || '')]));
      (MK.competitors || []).filter(x => x.name).forEach(x => MT.add([s('Competitor'), s(x.name), s(x.capacity || ''), x.price === '' || x.price == null ? s('') : n(num(x.price), F2), s(x.notes || '')]));
      (MK.offtakes || []).filter(x => x.customer).forEach(x => MT.add([s('Offtake'), s(x.customer), x.volume === '' ? s('') : n(num(x.volume), '#,##0'), s(x.years === '' ? '' : x.years + ' yrs'), s(x.status || '')]));
      MT.add([]); MT.add([s('Technical feasibility (as entered)')]);
      [['Technology', TC.technology], ['Maturity', TC.maturity ? en('tm_' + TC.maturity) : ''], ['Yield %', TC.yieldPct], ['Operating days / year', num(p.info.operatingDays) || ''], ['Operating hours / day', p.info.hoursPerDay], ['Workforce', TC.workforce], ['Notes', TC.notes]].forEach(([k, v]) => { if (v !== '' && v != null) MT.add([s(k), typeof v === 'number' ? n(v) : s(v)]); });
      if ((TC.materials || []).some(x => x.name)) { MT.add([s('Material'), s('Qty per unit'), s('Unit'), s('Price (OMR)'), s('Source')]); TC.materials.filter(x => x.name).forEach(x => MT.add([s(x.name), x.qty === '' ? s('') : n(num(x.qty)), s(x.unit || ''), x.price === '' ? s('') : n(num(x.price), F2), s(x.source || '')])); }
      if ((TC.utilities || []).length) { MT.add([s('Utility'), s('Qty per unit'), s('Unit'), s('Tariff (OMR)')]); TC.utilities.forEach(x => MT.add([s(x.name || x.kind || ''), x.qty === '' ? s('') : n(num(x.qty)), s(E.UTIL_KINDS[x.kind] || ''), x.tariff === '' || x.tariff == null ? s('') : n(num(x.tariff), F4)])); }
      if ((TC.risks || []).some(x => x.risk)) { MT.add([s('Technical risk'), s('Likelihood'), s('Impact'), s(''), s('Mitigation')]); TC.risks.filter(x => x.risk).forEach(x => MT.add([s(x.risk), s(x.likelihood || ''), s(x.impact || ''), s(''), s(x.mitigation || '')])); }
      XL.utils.book_append_sheet(wb, MT.ws(), 'Market & technical'); }
    { const IR = new Sheet('Impact & regulatory'); IR.cols = [46, 20, 70];
      const im = A.impact || E.impact(r); let ni = null; try { ni = E.nationalImpact(r); } catch (e) { ni = null; }
      IR.add([s('Economic impact (values computed by the app; indicators, not additive)')]);
      [['Jobs', im.jobs, '0'], ['Omani jobs', im.omaniJobs, '0'], ['Export revenue (steady year)', im.exportRevenue, FM], ['Local procurement', im.localProcurement, FM], ['Value added', im.valueAdded, FM], ['Total tax over horizon', im.totalTax, FM]].forEach(([k, v, z]) => IR.add([s(k), n(v, z)]));
      if (ni) { [['Omani wages / year', ni.omaniWages], ['Gross value added / year', ni.gva], ['Average tax / year', ni.avgTax], ['Import substitution (upper bound)', ni.importSub], ['Profit retained in Oman', ni.retainedProfit], ['Investment spent locally', ni.capexLocal]].forEach(([k, v]) => { if (v != null) IR.add([s(k), n(v, FM)]); });
        if (ni.econ) IR.add([s('Economic NPV at ' + (ni.econ.sdr * 100).toFixed(1) + '%'), n(ni.econ.enpv, FM), s('Shadow wage factor ' + ni.econ.swf)]); }
      IR.add([]); IR.add([s('Regulatory checklist (status as recorded by the user; not legal advice)')]); IR.add([s('Item'), s('Needed'), s('Status / note')]);
      try { const rs = E.regStatus(p, r); rs.items.forEach(x => IR.add([s(en('rg_' + x.key)), s(x.need === 'yes' ? 'Yes' : 'Check'), s(en('rs_' + x.status) + (x.note ? ' — ' + x.note : ''))])); IR.add([s('Progress'), s(rs.done + ' of ' + rs.required)]); } catch (e) { }
      XL.utils.book_append_sheet(wb, IR.ws(), 'Impact & regulatory'); }
    { const LM = new Sheet('Limitations'); LM.cols = [140];
      LM.add([s('Model limitations')]); ['lm1', 'lm2', 'lm3', 'lm4', 'lm5', 'lm6', 'lm7', 'lm8'].forEach(k => LM.add([s('• ' + en(k))]));
      LM.add([]); LM.add([s('What is recalculated in this workbook: Inputs → Model → Tax → Results → Summary are live formulas. Scenarios, stress test, simulation, market, impact and regulatory sheets hold values computed by the app at export time.')]);
      XL.utils.book_append_sheet(wb, LM.ws(), 'Limitations'); }
    const SRC = new Sheet('Assumptions & sources'); SRC.cols = [44, 22, 30, 110];
    const Sx = (root.OFC && root.OFC.SOURCES) || {};
    const lab = k => Sx[k] ? Sx[k].label + ' — ' + Sx[k].url : '';
    [['Assumption', 'Default', 'Status', 'Source / note'],
      ['Corporate income tax', '15%', 'Sourced', lab('pwcCit')], ['Small-enterprise rate', '3% (conditional, not applied)', 'Sourced', lab('pwcCit')], ['Tax loss carry-forward', '5 years', 'Sourced', lab('pwcCit')],
      ['Tax depreciation — buildings', '4% (8% industrial, 15% semi-permanent, 100% hospital/education)', 'Sourced', lab('pwcDed')], ['Tax depreciation — docks, pipelines, roads', '10%', 'Sourced', lab('pwcDed')],
      ['Tax depreciation — machinery pools', 'Pool 1: 33.33%, Pool 3: 15% on net book value', 'Sourced', lab('pwcDed')],
      ['Employer social insurance', 'Omani 14.5%, expatriate 3% of salary', 'Sourced', lab('pwcInd')], ['VAT', '5% (excluded from model)', 'Sourced', lab('pwcOther')],
      ['Islamic financing tax treatment', 'Profit portion treated like interest', 'Assumption', 'PwC Oman deductions page does not address Islamic finance — confirm with an adviser'],
      ['MARR (discount rate)', '10%', 'Starting value', 'No official Oman rate'], ['Interest rate', '7%', 'Starting value', 'Obtain a bank quote'], ['Minimum DSCR', '1.25', 'Starting value', 'Common lender benchmark'],
      ['Licensing fees, grants, incentives, Omanization quotas', '—', 'User input only', 'Not included; check with the authorities']].forEach(a2 => SRC.add(a2.map(s)));
    { const w = E.wacc(p, r); if (w.ok) { SRC.add([]); SRC.add([s('Discount-rate build-up (WACC calculator; values as entered)')]);
      [['Risk-free rate %', w.rf], ['Unlevered beta', w.betaU], ['Mature-market equity risk premium %', w.matureErp], ['Country risk premium %', w.crp], ['Extra premium %', w.extra], ['Debt share %', w.debtPct], ['Pre-tax cost of debt %', w.kd], ['Tax rate %', w.tax], ['Levered beta', w.betaL], ['Cost of equity %', w.ke], ['WACC % (nominal, after tax)', w.wacc]].forEach(([k, v]) => SRC.add([s(k), v == null ? s('-') : n(+v.toFixed(4))]));
      SRC.add([s('Reference source'), s(''), s(''), s(E.WACC_REF.source + ' — ' + E.WACC_REF.urls.join(' ; '))]); } }
    SRC.add([]); SRC.add([s('Official authorities')]); ((root.OFC && root.OFC.AUTHORITIES) || []).forEach(([k, u]) => SRC.add([s(en(k)), s(u)]));
    if (p.estimated && p.estimated.length) { SRC.add([]); SRC.add([s('Estimated by the tool (quick mode)')]); p.estimated.forEach(k => SRC.add([s(en('e_' + k))])); }
    if (p.simple && E.simpleEstimateRows) { const rows = E.simpleEstimateRows(p.simple), H = E.simpleFciHow(p.simple);
      if (rows.length) { SRC.add([]); SRC.add([s(en('eu_title'))]); SRC.add([s(en('eu_help'))]); SRC.add([s('Input'), s('Value used'), s('Unit'), s('Basis')]);
        rows.forEach(r => SRC.add([s(en(r.k === 'fci' ? 'si_fciShort' : 'si_' + r.k)), n(r.value), s(r.k === 'fci' ? 'OMR' : E.simpleUnitTxt(r.unit, 'en', en('u_' + p.simple.unit))),
          s(en(r.basis) + (r.k === 'fci' && H ? ' — ' + (H.key === 'si_fciScale' ? 'reference ' + Math.round(H.c) + ' OMR × (' + H.q.toFixed(3) + ')^' + H.n + ' × CEPCI ' + H.a + ' / ' + H.b + ' (' + H.y + ')' : H.key === 'si_fciAiDirect' ? 'AI estimate ' + Math.round(H.c) + ' OMR (' + H.y + ') × CEPCI ' + H.a + ' / ' + H.b : 'equipment ' + Math.round(H.e) + ' OMR × ' + H.f) : ''))])); } }
    if (Array.isArray(p.caseSources) && p.caseSources.length) { SRC.add([]); SRC.add([s('Case-study inputs and their sources')]); SRC.add([s('Input'), s('Value / working'), s('Basis'), s('Source'), s('Link'), s('Note')]);
      p.caseSources.forEach(r => SRC.add([s(r.item), s(r.value), s(r.status), s(r.src), s(r.url || ''), s(r.note || '')])); }
    if (Array.isArray(p.aiApplied) && p.aiApplied.length) { SRC.add([]); SRC.add([s(en('aiAppliedTitle'))]); SRC.add([s('Input'), s('Before'), s('AI value used'), s('Date'), s('AI reasoning')]);
      p.aiApplied.forEach(a => SRC.add([s(a.label), n(num(a.from)), n(num(a.to)), s(a.at), s(a.why || '')])); }
    for (const k of ['optimistic', 'pessimistic']) if (p.scenarios && p.scenarios[k] && p.scenarios[k].ai) { SRC.add([]); SRC.add([s((k === 'optimistic' ? 'Optimistic' : 'Pessimistic') + ' scenario suggested by AI (Claude): ' + (p.scenarios[k].label || ''))]); }
    XL.utils.book_append_sheet(wb, SRC.ws(), 'Assumptions & Sources');
    { const first = ['Summary', 'Results', 'Inputs', 'Model', 'Tax', 'Scenarios']; wb.SheetNames = [...first, ...wb.SheetNames.filter(x => !first.includes(x))]; }
    { // hidden sheet with the complete project, so the tool can import this workbook again (edits to other sheets are not read back)
      const PJ = new Sheet('_project'); PJ.cols = [120];
      const c0 = JSON.parse(JSON.stringify(p)); delete c0.share;
      const txt = JSON.stringify({ app: 'oman-project-feasibility-checker', schema: 3, exportedAt: new Date().toISOString(), projects: [c0] });
      PJ.add([s('Project data for re-import into the Oman Project Feasibility Checker — do not edit')]);
      for (let i = 0; i < txt.length; i += 30000) PJ.add([s(txt.slice(i, i + 30000))]);
      XL.utils.book_append_sheet(wb, PJ.ws(), '_project');
      wb.Workbook = { Sheets: wb.SheetNames.map(nm => ({ name: nm, Hidden: nm === '_project' ? 1 : 0 })) };
    }
    X._rows = row; // for tests
    return XL.write(wb, { bookType: 'xlsx', type: 'array' });
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = X;
})(typeof window !== 'undefined' ? window : globalThis);
