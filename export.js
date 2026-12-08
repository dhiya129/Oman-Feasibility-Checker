/* PDF report (jsPDF + autotable), English or Arabic (right-to-left, embedded IBM Plex Sans Arabic) */
(function (root) {
  'use strict';
  const X = root.OFCExport = root.OFCExport || {};
  const PD = {
    title: ['Oman Project Feasibility Checker', 'مدقق جدوى المشاريع في عُمان'],
    subtitle: ['Preliminary Financial Feasibility Screening Report', 'تقرير الفحص الأولي للجدوى المالية'],
    generated: ['Generated {d}  -  All amounts in Omani Rial (OMR)', 'تاريخ الإعداد {d}  -  جميع المبالغ بالريال العُماني'],
    sample: ['FICTIONAL SAMPLE PROJECT - illustrative numbers, not real market data', 'مشروع تجريبي خيالي - أرقام توضيحية وليست بيانات سوقية حقيقية'],
    sector: ['Sector', 'القطاع'], gov: ['Governorate', 'المحافظة'], ptype: ['Project type', 'نوع المشروع'], loc: ['Wilayat', 'الولاية'], horizon: ['Horizon', 'الأفق'],
    horizonV: ['{c} construction + {o} operating yrs', '{c} إنشاء + {o} سنة تشغيل'], mode: ['Analysis mode', 'نوع التحليل'], modeQ: ['Quick estimate', 'تقدير سريع'], modeD: ['Detailed', 'مفصّل'],
    req: ['MARR', 'الحد الأدنى للعائد المقبول (MARR)'], decision: ['FEASIBILITY DECISION', 'قرار الجدوى'], conf: ['CONFIDENCE IN INPUTS', 'الثقة في المدخلات'],
    confLine: ['Completeness {a}  -  Reliability {b}', 'الاكتمال {a}  -  الموثوقية {b}'], notProb: ['Not a probability of success.', 'وليست احتمالًا للنجاح.'],
    why: ['Why this result', 'لماذا هذه النتيجة'], keyRes: ['Key results', 'النتائج الرئيسية'], steadyNote: ['Annual figures refer to operating year {y}, the first steady-state year. Cash flows are year-end; Year 0 is the start of investment and is not discounted.', 'الأرقام السنوية للسنة التشغيلية {y}، أول سنة مستقرة. التدفقات في نهاية السنة؛ السنة 0 هي بداية الاستثمار ولا تُخصم.'],
    capInv: ['Capital investment', 'الاستثمار الرأسمالي'], item: ['Item', 'البند'], treatment: ['Treatment', 'المعالجة'], notDep: ['Not depreciated', 'لا يُهلك'], depYrs: ['Depreciated ({n} yrs)', 'يُهلك ({n} سنة)'],
    withEq: ['With equipment', 'مع المعدات'], alloc: ['Allocated to depreciable assets', 'يُوزع على الأصول القابلة للإهلاك'], amortYrs: ['Amortised ({n} yrs)', 'يُطفأ ({n} سنة)'], recovered: ['Recovered at end of horizon', 'يُسترد في نهاية الأفق'],
    products: ['Products', 'المنتجات'], capacity: ['Capacity / yr', 'الطاقة / سنة'], price: ['Price (OMR)', 'السعر (ر.ع.)'], sold: ['Sold', 'المباع'], export: ['Export', 'التصدير'], rev: ['Revenue (steady yr)', 'الإيرادات (سنة مستقرة)'],
    financing: ['Financing', 'التمويل'], facility: ['Facility', 'التسهيل'], type: ['Type', 'النوع'], amount: ['Amount', 'المبلغ'], rate: ['Rate', 'المعدل'], terms: ['Terms', 'الشروط'],
    termsV: ['{g} yr grace, {y} yrs, {p}', 'سماح {g} سنة، {y} سنوات، {p}'], equity: ['Equity', 'حقوق الملكية'], grant: ['Grant', 'المنحة'],
    staff: ['Staffing plan', 'خطة التوظيف'], charts: ['Charts', 'الرسوم البيانية'], sumKey: ['Headline figures', 'الأرقام الرئيسية'], sumRisks: ['Biggest risks', 'أكبر المخاطر'], sumNext: ['What would improve it', 'ما الذي يحسّنه'], howRead: ['How to read it:', 'كيف تقرأه:'], nGood: ['Good —', 'إيجابي —'], nWatch: ['Watch —', 'انتبه —'],
    chCF: ['Annual and cumulative project cash flow', 'التدفق النقدي السنوي والتراكمي للمشروع'], chPL: ['Revenue, operating cost and profit', 'الإيرادات والتكاليف والأرباح'],
    chNS: ['NPV sensitivity (single-variable changes)', 'حساسية صافي القيمة الحالية'], chIS: ['IRR sensitivity', 'حساسية معدل العائد الداخلي'], chBE: ['Break-even chart (steady-state year)', 'مخطط التعادل (سنة مستقرة)'],
    chTO: ['Which inputs matter most (NPV at +/-20%)', 'أهم المدخلات تأثيرًا (صافي القيمة عند ±20%)'], chSC: ['Scenario comparison - NPV', 'مقارنة السيناريوهات - صافي القيمة'], chMC: ['Risk simulation - distribution of NPV', 'محاكاة المخاطر - توزيع صافي القيمة'],
    chMO: ['Monthly cash and funding', 'النقد الشهري والتمويل'], scen: ['Scenarios', 'السيناريوهات'], metric: ['Metric', 'المؤشر'],
    sens: ['Sensitivity of NPV to single-variable changes', 'حساسية صافي القيمة للتغيرات الفردية'], input: ['Input', 'المدخل'],
    risk: ['Risk simulation', 'محاكاة المخاطر'], riskNote: ['Inputs varied at random within user-set ranges (triangular, most likely = base case). Describes the user’s own uncertainty, not a market forecast.', 'تتغير المدخلات عشوائيًا ضمن نطاقات يحددها المستخدم (القيمة الأرجح = الحالة الأساسية). تعكس عدم يقين المستخدم وليست توقعًا للسوق.'],
    liquidity: ['Monthly liquidity', 'السيولة الشهرية'], annual: ['Annual projections (OMR)', 'التوقعات السنوية (ر.ع.)'], debt: ['Debt schedule (OMR)', 'جدول الدين (ر.ع.)'],
    impact: ['Economic impact (separate from financial feasibility)', 'الأثر الاقتصادي (منفصل عن الجدوى المالية)'], checks: ['Input checks', 'فحص المدخلات'], error: ['Error', 'خطأ'], check: ['Check', 'مراجعة'],
    assumptions: ['Key assumptions and sources', 'الافتراضات الرئيسية والمصادر'], valueUsed: ['Value used', 'القيمة المستخدمة'], sourceStatus: ['Source / status', 'المصدر / الحالة'],
    authorities: ['Official Omani authorities', 'الجهات العُمانية الرسمية'], method: ['Method', 'المنهجية'], footer: ['Preliminary financial screening - not a bankable feasibility study. Verify all assumptions.', 'فحص مالي أولي - وليس دراسة جدوى قابلة للتمويل. تحقق من جميع الافتراضات.'],
    page: ['Page {a} of {b}', 'صفحة {a} من {b}'], negNote: ['Negative values are outflows. Project FCF uses tax on EBIT (unlevered); equity CF uses tax after interest plus loan drawdowns less interest and principal paid.', 'القيم السالبة تدفقات خارجة. تدفق المشروع يستخدم الضريبة على EBIT؛ تدفق حقوق الملكية يستخدم الضريبة بعد الفوائد مع السحوبات ناقص الفوائد والأصل المدفوع.'],
    year: ['Year', 'السنة'], phase: ['Phase', 'المرحلة'], build: ['Build', 'إنشاء'], op: ['Op', 'تشغيل'], never: ['Never within horizon', 'لا يتحقق ضمن الأفق'], undef: ['Undefined', 'غير معرّف'], noLoan: ['No loan', 'لا يوجد قرض'],
    na: ['n/a', 'غ/م'], yrs: ['{n} yrs', '{n} سنة'], units: ['units', 'وحدة'], notReach: ['Not reachable', 'غير ممكن'], aiNote: ['Generated by the tool from the inputs (rule-based, not AI).', 'مولّد من المدخلات بقواعد ثابتة (وليس بالذكاء الاصطناعي).']
  };
  const yes = v => v;

  X.pdf = async function (p, A, charts, lang, extra) {
    lang = lang === 'ar' ? 'ar' : 'en';
    const AR = lang === 'ar';
    const T = root.OFCi18n; const E = root.OFCEngine; const O = root.OFC;
    const L = (k, x) => { const src = PD[k] || T[k]; let s = src ? src[AR ? 1 : 0] : k; if (x) for (const key in x) s = s.split('{' + key + '}').join(x[key]); return s; };
    const { jsPDF } = root.jspdf;
    const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
    let FONT = 'helvetica';
    if (AR) {
      const F = root.OFCArabicFont; if (!F) throw new Error('Arabic font not loaded');
      doc.addFileToVFS('PlexR.ttf', F.regular); doc.addFont('PlexR.ttf', 'Plex', 'normal');
      doc.addFileToVFS('PlexB.ttf', F.bold); doc.addFont('PlexB.ttf', 'Plex', 'bold');
      FONT = 'Plex';
    }
    const BIDI = AR ? { isInputVisual: false, isOutputVisual: true, isInputRtl: true, isOutputRtl: false, isSymmetricSwapping: true } : {};
    // latin-only sanitiser for the standard PDF fonts
    const ARABIC = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]+/g;
    const clean = s => {
      s = String(s == null ? '' : s);
      if (AR) return s.replace(/[—–]/g, '-').replace(/−/g, '-');
      if (ARABIC.test(s)) { ARABIC.lastIndex = 0; const st = s.replace(ARABIC, '').replace(/\s+/g, ' ').trim(); s = st.length > 2 ? st + ' [Arabic text omitted]' : '[Arabic text - see app]'; }
      return s.replace(/[—–−]/g, '-').replace(/×/g, 'x').replace(/÷/g, '/').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...').replace(/·/g, '-').replace(/±/g, '+/-').replace(/[^\x00-\xFF]/g, '');
    };
    const pw = () => doc.internal.pageSize.getWidth();
    const Mg = 40;
    // logical x (distance from the reading-start edge) → physical
    const X0 = (x, w) => AR ? (w || pw()) - x : x;
    const al = a => !AR ? a : a === 'right' ? 'left' : a === 'left' || !a ? 'right' : a;
    const hasAr = v => /[\u0600-\u06FF\uFB50-\uFEFF]/.test(Array.isArray(v) ? v.join(' ') : String(v));
    const tx = (s, x, y, o = {}) => { const str = Array.isArray(s) ? s.map(clean) : clean(s); doc.text(str, X0(x), y, Object.assign({ align: al(o.align) }, hasAr(str) ? BIDI : {}, o.raw || {})); };
    const setF = (style, size, color) => { doc.setFont(FONT, style || 'normal'); if (size) doc.setFontSize(size); if (color) doc.setTextColor(...color); };
    const nf0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
    const nf2 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
    const M = v => v == null || !Number.isFinite(v) ? L('na') : (AR ? nf0.format(Math.round(v) || 0) + ' ر.ع.' : 'OMR ' + nf0.format(Math.round(v) || 0));
    const nf3 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3, minimumFractionDigits: 2 });
    const MU = v => v == null || !Number.isFinite(v) ? L('na') : Math.abs(v) >= 1000 ? M(v) : (AR ? nf3.format(v) + ' ر.ع.' : 'OMR ' + nf3.format(v)); // unit prices and costs keep decimals
    const n0 = v => v == null || !Number.isFinite(v) ? '-' : nf0.format(Math.round(v) || 0);
    const P = v => v == null || !Number.isFinite(v) ? L('na') : (v * 100).toFixed(1) + '%';
    const IRR = r => !r || r.value == null ? L('undef') : r.status === 'multiple' ? r.roots.map(P).join(' / ') + ' (' + L('irrAmbig') + ')' : P(r.value);
    const Y = v => v == null ? L('never') : L('yrs', { n: v.toFixed(1) });
    const NAVY = [30, 74, 60], TEAL = [217, 164, 65], INK = [34, 32, 28], MUTED = [92, 84, 70];
    const m = A.m, r = A.res, st = A.dec.status;
    const STC = { attractive: [0, 116, 92], borderline: [156, 61, 36], unattractive: [122, 38, 20] }[st];
    const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

    // autotable wrapper with RTL support (columns mirrored; text drawn with bidi options)
    const tbl = (opts) => {
      const o = Object.assign({ theme: 'grid', styles: { font: FONT, fontSize: 8.5, cellPadding: 4, textColor: INK, lineColor: [226, 232, 240], lineWidth: 0.5, halign: AR ? 'right' : 'left' },
        headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' }, alternateRowStyles: { fillColor: [247, 249, 252] }, margin: { left: Mg, right: Mg } }, opts);
      o.styles = Object.assign({ font: FONT, halign: AR ? 'right' : 'left' }, opts.styles || {}, { font: FONT });
      const fix = rows => rows && rows.map(rw => rw.map(c => (c && typeof c === 'object' && 'content' in c) ? Object.assign({}, c, { content: clean(c.content) }) : clean(c)));
      o.head = fix(o.head); o.body = fix(o.body);
      if (AR) {
        const nc = (o.head && o.head[0] ? o.head[0].length : (o.body[0] || []).length);
        const rev = rows => rows && rows.map(rw => rw.slice().reverse());
        o.head = rev(o.head); o.body = rev(o.body);
        if (o.columnStyles) { const cs = {}; for (const k in o.columnStyles) { const s2 = Object.assign({}, o.columnStyles[k]); if (s2.halign) s2.halign = s2.halign === 'right' ? 'left' : s2.halign === 'left' ? 'right' : s2.halign; else s2.halign = 'right'; cs[nc - 1 - (+k)] = s2; } o.columnStyles = cs; }
        o.willDrawCell = d => { d.cell._lines = d.cell.text; d.cell.text = []; };
        o.didDrawCell = d => {
          const c = d.cell, lines = c._lines || []; if (!lines.length) return;
          const fs = c.styles.fontSize; doc.setFont(FONT, c.styles.fontStyle === 'bold' ? 'bold' : 'normal'); doc.setFontSize(fs);
          const tc = c.styles.textColor; if (Array.isArray(tc)) doc.setTextColor(...tc); else doc.setTextColor(tc);
          const ha = c.styles.halign; const pad = 4;
          const xx = ha === 'left' ? c.x + pad : ha === 'center' ? c.x + c.width / 2 : c.x + c.width - pad;
          const lh = fs * 1.15; const y0 = c.y + c.height / 2 - (lines.length - 1) * lh / 2;
          lines.forEach((ln, i) => doc.text(ln, xx, y0 + i * lh, Object.assign({ align: ha === 'center' ? 'center' : ha, baseline: 'middle' }, hasAr(ln) ? BIDI : {})));
        };
      }
      doc.autoTable(o); return doc.lastAutoTable.finalY;
    };
    const h2 = (s, y) => { setF('bold', 13, NAVY); tx(s, Mg, y); doc.setDrawColor(...TEAL); doc.setLineWidth(1.5); doc.line(X0(Mg), y + 5, X0(Mg + 40), y + 5); return y + 20; };
    const para = (s, y, size = 9, color = MUTED, width) => { setF('normal', size, color); const lines = doc.splitTextToSize(clean(s), width || pw() - 2 * Mg); lines.forEach((ln, i) => tx(ln, Mg, y + i * size * 1.35)); return y + lines.length * size * 1.35; };
    const ensure = (y, need) => { if (y + need > 790) { doc.addPage('a4', 'portrait'); return 50; } return y; };

    /* ---- cover ---- */
    const W = pw();
    doc.setFillColor(...NAVY); doc.rect(0, 0, W, 96, 'F');
    doc.setFillColor(...TEAL); doc.roundedRect(AR ? W - Mg - 28 : Mg, 26, 28, 28, 5, 5, 'F');
    doc.setDrawColor(255); doc.setLineWidth(2); doc.lines([[5, -6], [4, 4], [7, -8]], (AR ? W - Mg - 28 : Mg) + 6, 46);
    setF('bold', 17, [255, 255, 255]); tx(L('title'), Mg + 40, 40);
    setF('normal', 10.5, [255, 255, 255]); tx(L('subtitle'), Mg + 40, 57);
    setF('normal', 9, [255, 255, 255]); tx(L('generated', { d: today }), Mg + 40, 74);
    let y = 124;
    setF('bold', 15, INK);
    const tl = doc.splitTextToSize(clean(p.info.name || O.pname(p)), W - 2 * Mg); tl.forEach((ln, i) => tx(ln, Mg, y + i * 18)); y += tl.length * 18;
    if (p.sample) { doc.setFillColor(255, 241, 230); doc.roundedRect(AR ? W - Mg - 330 : Mg, y - 11, 330, 18, 4, 4, 'F'); setF('normal', 8.5, [154, 60, 11]); tx(L('sample'), Mg + 6, y + 1); y += 18; }
    y = tbl({ startY: y + 4, theme: 'plain', styles: { fontSize: 9, cellPadding: 2.5, textColor: INK }, columnStyles: { 0: { textColor: MUTED, cellWidth: 120 }, 2: { textColor: MUTED, cellWidth: 100 } },
      body: [[L('sector'), L('sec_' + p.info.sector), L('gov'), L('gov_' + p.info.governorate)],
        [L('ptype'), L('pt_' + p.info.projectType), L('loc'), E.wilayatName(p.info.governorate, p.info.location, lang) || '-'],
        [L('horizon'), L('horizonV', { c: r.C, o: r.OY }), L('req'), P(m.discountRate)],
        [L('mode'), p.mode === 'quick' ? L('modeQ') : L('modeD'), '', '']] }) + 8;
    if (p.info.description) y = para(p.info.description, y + 2, 9, INK) + 4;
    // disclaimer
    setF('normal', 8.5); const dl = doc.splitTextToSize(clean(L('disclaimer')), W - 2 * Mg - 20);
    doc.setFillColor(255, 248, 235); doc.setDrawColor(245, 225, 184); doc.roundedRect(Mg, y, W - 2 * Mg, dl.length * 11.5 + 14, 5, 5, 'FD');
    setF('normal', 8.5, [122, 75, 7]); dl.forEach((ln, i) => tx(ln, Mg + 10, y + 15 + i * 11.5)); y += dl.length * 11.5 + 26;
    // decision box
    setF('normal', 8.8);
    const reasons = A.dec.reasons.map(x => '- ' + reasonText(x));
    const rl = reasons.reduce((a, s) => a.concat(doc.splitTextToSize(clean(s), 300)), []);
    const evTxt = L('evidenceBy') + ': ' + ['capex', 'revenue', 'opex', 'fin'].map(k => L({ verified: 'relVerified', research: 'relResearch', estimate: 'relEstimate' }[p.reliability[k]] || 'relEstimate')).join(' / ');
    setF('normal', 8); const evL = doc.splitTextToSize(clean(evTxt), W - Mg - (Mg + 350) - 10); setF('normal', 8.8);
    const bh = Math.max(100, 70 + rl.length * 12, 92 + evL.length * 12);
    doc.setDrawColor(...STC); doc.setLineWidth(1); doc.roundedRect(Mg, y, W - 2 * Mg, bh, 6, 6, 'S');
    doc.setFillColor(...STC); doc.rect(AR ? W - Mg - 5 : Mg, y, 5, bh, 'F');
    setF('normal', 8.5, MUTED); tx(L('decision'), Mg + 16, y + 18);
    setF('bold', 16, STC); tx(L('st_' + st), Mg + 16, y + 40);
    setF('normal', 8.8, INK); rl.forEach((ln, i) => tx(ln, Mg + 16, y + 58 + i * 12));
    const cx = Mg + 350;
    doc.setDrawColor(226, 232, 240); doc.line(X0(cx - 12), y + 12, X0(cx - 12), y + bh - 12);
    setF('normal', 8.5, MUTED); tx(L('conf'), cx, y + 18);
    setF('bold', 14, NAVY); tx(L('conf_' + A.conf.level), cx, y + 38);
    setF('normal', 8, MUTED); tx(L('completeness') + ': ' + L('ofN', { a: A.conf.checksOk, b: A.conf.checksN }), cx, y + 54);
    evL.forEach((ln, i) => tx(ln, cx, y + 66 + i * 11)); const ey = y + 66 + evL.length * 11;
    if (A.conf.estimatedCount) tx(L('estimatedN', { n: A.conf.estimatedCount }), cx, ey);
    tx(L('notProb'), cx, ey + (A.conf.estimatedCount ? 12 : 0));
    y += bh + 18;
    const SEC = Object.assign({ why: true, market: true, inputs: true, charts: true, scenarios: true, risk: true, liquidity: true, tables: true, impact: true, assumptions: true }, (extra && extra.sections) || {});
    const ucTxt = m.unitCost ? MU(m.unitCost.full) + ' / ' + (m.unitCost.unit || '') + ' (' + L('k_unitCostSub', { c: MU(m.unitCost.cash) }) + ')' : L('k_unitCostMixed');
    let mspTxt = L('never');
    try { const ms = E.msp && E.msp(p); if (ms) mspTxt = ms.prices.map(q => MU(q.price) + (q.unit ? ' / ' + q.unit : '') + (ms.prices.length > 1 ? ' (' + (q.name || '') + ')' : '')).join('; ') + ' — ' + L('k_mspSub'); } catch (e) { /* keep "never" */ }
    if (extra && extra.summary) {
      // one-page executive summary: headline figures, cash curve, top risks, next steps
      y = h2(L('sumKey'), y);
      const mo = A.monthly;
      y = tbl({ startY: y, styles: { fontSize: 9, cellPadding: 4 }, columnStyles: { 0: { textColor: MUTED }, 1: { fontStyle: 'bold', halign: 'right' }, 2: { textColor: MUTED }, 3: { fontStyle: 'bold', halign: 'right' } }, body: [
        [L('k_npv') + ' @ MARR ' + P(m.discountRate), M(m.npv), L('k_irr'), IRR(m.irr)],
        [L('k_pb'), Y(m.paybackSimple), L('k_dscrMin'), m.hasLoan ? nf2.format(m.minDSCR) : L('noLoan')],
        [L('k_initial'), M(m.initialInvestment), L('k_peak'), M(mo ? mo.peakFunding : m.initialInvestment)],
        [L('k_unitCost'), ucTxt, L('k_msp'), mspTxt]] }) + 20;
      const c = charts && charts.chCF;
      if (c) { const data = c.toBase64Image('image/png', 1); const wMax = W - 2 * Mg, ar = c.canvas.width / c.canvas.height, h = Math.min(AR ? 100 : 118, wMax / ar), w = h * ar; y = h2(L('chCF'), y); doc.addImage(data, 'PNG', Mg + (wMax - w) / 2, y, w, h, undefined, 'FAST'); y += h + 12; }
      const risks = [].concat(((extra.notes || {}).chTO || {}).b || [], ((extra.notes || {}).chNS || {}).b || []).slice(0, 2);
      if (risks.length) { y = ensure(y, 50); y = h2(L('sumRisks'), y); risks.forEach(s => { y = ensure(y, 22); y = para('- ' + s, y, 8.8, INK) + 2; }); y += 6; }
      const nx = [].concat((extra.actions || []).slice(0, 2), (extra.improve || []).slice(0, 1)).slice(0, 3);
      if (nx.length) { y = ensure(y, 50); y = h2(L('sumNext'), y); nx.forEach(s => { y = ensure(y, 22); y = para('- ' + s, y, 8.8, INK) + 2; }); }
      const nP1 = doc.getNumberOfPages();
      for (let i = 1; i <= nP1; i++) { doc.setPage(i); const pW = doc.internal.pageSize.getWidth(), pH = doc.internal.pageSize.getHeight(); setF('normal', 7.5, MUTED); doc.text(clean(L('footer')), AR ? pW - 30 : 30, pH - 18, Object.assign({ align: AR ? 'right' : 'left' }, BIDI)); }
      return doc.output('blob');
    }
    /* ---- executive summary (full report) ---- */
    let STR = null; try { STR = E.stressTest(p); } catch (e) { STR = null; }
    const RS0 = (() => { try { return E.regStatus(p, A.res); } catch (e) { return null; } })();
    {
      y = ensure(y, 220); y = h2(L('es_title'), y);
      const mo = A.monthly; const mcx = extra && extra.mc;
      const es = [L('es_value', { r: P(m.discountRate), npv: M(m.npv), irr: IRR(m.irr), pb: Y(m.paybackSimple) }),
        L('es_fund', { init: M(m.initialInvestment), eq: M(m.equityInvested), debt: M(m.loanAmount), grant: M(m.grant), peak: M(mo ? mo.peakFunding : m.initialInvestment) })];
      if (m.hasLoan) es.push(L(m.minDSCR != null && m.minDSCR >= m.dscrTarget ? 'es_dscrOk' : 'es_dscrLow', { d: m.minDSCR == null ? '-' : nf2.format(m.minDSCR), t: nf2.format(m.dscrTarget) }));
      if (STR && STR.single.length) { const w = STR.single[0]; const U = E.RISK_DRIVERS[w.k][0]; es.push(L('es_risk', { d: L('rd_' + w.k), s: (w.size > 0 && w.k !== 'delay' ? '+' : '') + w.size + (U === 'yr' ? (AR ? ' سنة' : ' yr') : U === 'pp' ? ' pp' : '%'), v: M(w.dNpv) })); }
      if (mcx) es.push(L('es_mc', { n: mcx.n, p: P(mcx.probNeg) }));
      if (RS0 && RS0.required) es.push(L('es_reg', { a: RS0.done, b: RS0.required }));
      es.push(L('es_rec_' + A.dec.status));
      es.forEach(s0 => { y = ensure(y, 24); y = para('- ' + s0, y, 9, INK) + 3; }); y += 8;
    }
    // why
    const why = (extra && extra.explain) || [];
    if (SEC.why && why.length) { y = ensure(y, 60 + why.length * 22); y = h2(L('why'), y); for (const w of why) { y = ensure(y, 30); y = para('- ' + w, y, 9, INK) + 3; } y = para(L('aiNote'), y + 2, 7.5) + 10; }
    if (SEC.why && extra && extra.thresholds && extra.thresholds.length) {
      y = ensure(y, 120); y = h2(L('th_title'), y);
      y = tbl({ startY: y, styles: { fontSize: 8.5, cellPadding: 3.5 }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 150 } }, body: extra.thresholds }) + 6;
      y = para(L('th_note'), y, 7.5) + 10;
    }
    if (SEC.market) {
      let mk = null; try { mk = E.marketCheck(A.res); } catch (e) { mk = null; } const pn = E.normalize(p); const MK = pn.market || {}; const T2 = pn.tech || {};
      y = ensure(y, 140); y = h2(L('rp_market'), y);
      if (MK.target) y = para(L('rp_target') + ': ' + MK.target, y, 8.8, INK) + 4;
      if (mk && mk.filled) {
        y = tbl({ startY: y, head: [[L('colProduct'), L('mk_planned'), L('mk_market'), L('mk_share'), L('mk_priceCheck')]], styles: { fontSize: 8, cellPadding: 3 }, columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
          body: mk.prods.map(x => [x.name || x.id, nf0.format(Math.round(x.sold)) + ' ' + x.unit, x.total == null ? '-' : nf0.format(Math.round(x.total)), x.share == null ? '-' : Math.round(x.share * 100) + '%', x.priceFlag ? L('pf_' + x.priceFlag) : '-']) }) + 12;
        y = para(L('mk_evidenceAria', { c: Math.round(mk.evidence.confirmed * 100), e: Math.round(mk.evidence.estimated * 100), s: Math.round(mk.evidence.speculative * 100) }), y, 8.5, INK) + 4;
      } else y = para(L('rp_noMarket'), y, 8.5, INK) + 4;
      const segs = (MK.segments || []).filter(x => x.name); if (segs.length) y = para(L('mk_segments') + ': ' + segs.map(x => x.name + (x.share !== '' && x.share != null ? ' (' + x.share + '%)' : '')).join('; '), y, 8.5, INK) + 3;
      const chs = Object.keys(MK.channels || {}).filter(k => MK.channels[k]); if (chs.length) y = para(L('rp_channels') + ': ' + chs.map(k => L('mkc_' + k)).join(', '), y, 8.5, INK) + 3;
      const comps = (MK.competitors || []).filter(x => x.name); if (comps.length) y = para(L('rp_competitors') + ': ' + comps.map(x => x.name).join('; '), y, 8.5, INK) + 3;
      const offs = (MK.offtakes || []).filter(x => x.customer); if (offs.length) y = para(L('rp_offtakes', { n: offs.length, s: offs.filter(x => x.status === 'signed').length }), y, 8.5, INK) + 3;
      if (MK.topCustomerPct !== '' && MK.topCustomerPct != null) y = para(L('rp_topCust', { p: MK.topCustomerPct }), y, 8.5, INK) + 3;
      y += 8;
      y = ensure(y, 120); y = h2(L('rp_tech'), y);
      const bits = [];
      if (T2.technology) bits.push(L('rp_techName') + ': ' + T2.technology);
      if (T2.maturity) bits.push(L('tc_maturity') + ': ' + L('tm_' + T2.maturity));
      if (T2.yieldPct !== '' && T2.yieldPct != null) bits.push(L('tc_yield') + ': ' + T2.yieldPct + '%');
      if (+p.info.operatingDays > 0) bits.push(L('f_operatingDays') + ': ' + p.info.operatingDays + (+p.info.hoursPerDay > 0 ? ' × ' + p.info.hoursPerDay + ' h' : ''));
      if (bits.length) y = para(bits.join(' · '), y, 8.8, INK) + 4; else y = para(L('rp_noTech'), y, 8.5, INK) + 4;
      const mats = (T2.materials || []).filter(x => x.name); const uts = (T2.utilities || []).filter(x => x.kind || x.name);
      if (mats.length || uts.length) y = tbl({ startY: y, head: [[L('item'), L('tc_qty'), L('tc_price')]], styles: { fontSize: 8, cellPadding: 3 }, columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } },
        body: mats.map(x => [x.name, (x.qty === '' ? '-' : x.qty) + ' ' + (x.unit || ''), x.price === '' || x.price == null ? '-' : nf2.format(+x.price)]).concat(uts.map(x => [(x.name || L('uk_' + x.kind)), (x.qty === '' ? '-' : x.qty) + ' ' + (E.UTIL_KINDS[x.kind] || ''), x.tariff === '' || x.tariff == null ? '-' : String(x.tariff)])) }) + 6;
      const rks = (T2.risks || []).filter(x => x.risk); if (rks.length) { y = ensure(y, 60); y = tbl({ startY: y, head: [[L('tc_risk'), L('tc_likelihood'), L('tc_impact'), L('tc_mitigation')]], styles: { fontSize: 8, cellPadding: 3 }, body: rks.map(x => [x.risk, x.likelihood ? L('lv_' + x.likelihood) : '-', x.impact ? L('lv_' + x.impact) : '-', x.mitigation || '-']) }) + 6; }
      const ce = E.costEstimate(Object.assign({}, pn.costEst, { contingency: +pn.capex.contingencyPct || 0 })); if (ce.items.some(x => x.ok)) y = para(L('ce_total') + ': ' + M(ce.total) + ' (' + L('ce_range', { c: ce.estClass }) + ' ' + M(ce.range.low[1]) + ' – ' + M(ce.range.high[1]) + ')', y, 8.5, INK) + 4;
      y = para(L('tc_prelim'), y, 7.5) + 10;
    }
    if (SEC.why && extra && ((extra.actions || []).length || (extra.improve || []).length)) {
      y = ensure(y, 60); y = h2(L('ac_title'), y);
      [].concat(extra.actions || [], extra.improve || []).forEach((w, i) => { y = ensure(y, 26); y = para((i + 1) + '. ' + w, y, 9, INK) + 3; }); y += 8;
    }

    /* ---- key results ---- */
    y = ensure(y, 230); y = h2(L('keyRes'), y);
    const be = m.breakEven;
    const beTxt = !be.accounting ? L('notReach') : m.multiProduct ? M(be.accounting.revenue) : n0(be.accounting.units) + ' ' + O.unitLabel(p.revenue.products[0].unit);
    y = tbl({ startY: y, styles: { fontSize: 8.3, cellPadding: 4 }, columnStyles: { 0: { textColor: MUTED, cellWidth: 150 }, 1: { fontStyle: 'bold', halign: 'right', cellWidth: 107 }, 2: { textColor: MUTED, cellWidth: 150 }, 3: { fontStyle: 'bold', halign: 'right' } }, body: [
      [L('k_investment'), M(m.fixedInvestment), L('k_npv') + ' @ MARR ' + P(m.discountRate), M(m.npv)],
      [L('k_initial'), M(m.initialInvestment), L('k_irr'), IRR(m.irr)],
      [L('k_revenue'), M(m.revenue), L('k_eirr'), m.hasLoan ? IRR(m.equityIrr) : L('noLoan')],
      [L('k_opex'), M(m.opex), L('k_enpv') + ' @ ' + P(m.equityReturn), M(m.equityNpv)],
      [L('k_ebitda'), M(m.ebitda) + ' (' + P(m.ebitdaMargin) + ')', L('k_pb'), Y(m.paybackSimple)],
      [L('k_ebit'), M(m.ebit), L('k_dpb'), Y(m.paybackDiscounted)],
      [L('k_np'), M(m.netProfit) + ' (' + P(m.profitMargin) + ')', L('k_roi'), P(m.roi)],
      [L('k_fcf'), M(m.fcf), L('k_be'), beTxt],
      [L('equity') + ' / ' + L('totalDebt') + ' / ' + L('grant'), M(m.equityInvested) + ' / ' + M(m.loanAmount) + ' / ' + M(m.grant), L('k_beu'), be.accounting && be.accounting.utilization != null ? be.accounting.utilization.toFixed(1) + '%' : L('notReach')],
      [L('row_res'), M(m.residualValue), L('k_dscr'), m.hasLoan ? nf2.format(m.minDSCR) + ' / ' + nf2.format(m.avgDSCR) + ' (' + nf2.format(m.dscrTarget) + ')' : L('noLoan')],
      [L('k_mirr'), m.mirr == null ? '-' : P(m.mirr), L('k_pi'), m.pi == null ? '-' : nf2.format(m.pi)],
      [L('k_roe'), m.roe == null ? '-' : P(m.roe), L('k_roic'), m.roic == null ? '-' : P(m.roic)],
      [L('k_llcr'), m.hasLoan && m.llcr != null ? nf2.format(m.llcr) : L('noLoan'), L('k_beFin'), be.financial ? M(be.financial.revenue) : L('notReach')],
      [L('k_opex'), L('k_opexSplit', { f: M(m.fixedCost), v: M(m.variableCost) }), L('k_unitCost'), ucTxt],
      [L('k_msp'), mspTxt, L('it_title'), m.indirect && m.indirect.active ? L('it_effect', { c: M(m.indirect.capexDuty + m.indirect.capexVat), o: M(m.indirect.opexDuty + m.indirect.opexVat) }) : L('it_none')]] }) + 6;
    y = para(L('steadyNote', { y: m.steadyYear }), y + 6, 8) + 8;

    /* ---- products, investment, financing ---- */
    if (SEC.inputs) {
    y = ensure(y, 120); y = h2(L('products'), y);
    const s = m.steadyPeriod;
    y = tbl({ startY: y, styles: { fontSize: 8 }, head: [[L('colProduct'), L('capacity'), L('price'), L('sold'), L('export'), L('rev')]], columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' } },
      body: r.products.map((q, i) => { const pr = p.revenue.products[i]; return [O.prodName(pr, i), n0(+pr.capacity) + ' ' + O.unitLabel(pr.unit), nf2.format(+pr.price || 0), (+pr.salesShare || 0) + '%', (+pr.exportShare || 0) + '%', M(q.salesRevenue[s])]; }) }) + 16;
    { const pr = p.revenue; const ramp = (pr.ramp || []).filter(v => v !== '' && v != null);
      y = tbl({ startY: y, theme: 'plain', styles: { fontSize: 8.3, cellPadding: 2.5, textColor: INK }, columnStyles: { 0: { textColor: MUTED, cellWidth: 200 } }, body: [
        [L('f_utilization'), pr.utilization + '%' + (ramp.length ? ' (' + L('rp_ramp') + ': ' + ramp.map(v => v + '%').join(', ') + ')' : '')],
        [L('f_priceEsc'), (pr.priceEsc === '' ? 0 : pr.priceEsc) + '% / ' + L('perYr')],
        [L('rp_steadyRev'), M(m.revenue) + ' (' + L('rp_year', { y: m.steadyYear }) + ')']] }) + 18; }
    { const s2 = m.steadyPeriod; const lines = r.opexLines.filter(l => Math.abs(l.values[s2] || 0) > 0.5);
      y = ensure(y, 60 + lines.length * 14); y = h2(L('rp_opex'), y);
      y = tbl({ startY: y, head: [[L('item'), L('type'), L('rp_basis'), L('rp_steady', { y: m.steadyYear })]], styles: { fontSize: 8, cellPadding: 3 }, columnStyles: { 3: { halign: 'right' } },
        body: lines.map(l => [l.name || L('op_' + l.key), L(l.type === 'variable' ? 'rp_var' : 'rp_fix'), L('rp_b_' + (l.basis || 'annual')), n0(l.values[s2])]).concat([[{ content: L('row_opex'), styles: { fontStyle: 'bold' } }, '', '', { content: n0(r.rows.opexTotal[s2]), styles: { fontStyle: 'bold' } }]]) }) + 6;
      y = para(L('rp_opexNote', { e: p.opex.costEsc }), y + 6, 7.5) + 12; }
    const d = r.capexDetail;
    y = ensure(y, 270); y = h2(L('capInv'), y);
    y = tbl({ startY: y, head: [[L('item'), L('omr'), L('treatment')]], columnStyles: { 1: { halign: 'right' } }, body: [
      [L('f_land') + (+p.capex.landArea > 0 ? ' (' + n0(+p.capex.landArea) + ' m²' + (+p.capex.landRentRate > 0 ? ', ' + L('f_landRentRate') + ' ' + p.capex.landRentRate + ' OMR/m²/yr' : '') + ')' : ''), n0(d.land), L('notDep')], [L('f_building'), n0(d.building), L('depYrs', { n: p.capex.buildingLife })], [L('f_equipment'), n0(d.equipment), L('depYrs', { n: p.capex.equipmentLife })],
      [L('f_installation'), n0(d.installation), L('withEq')], [L('f_infrastructure'), n0(d.infrastructure), L('depYrs', { n: p.capex.infraLife })], [L('f_engineering'), n0(d.engineering), L('alloc')],
      [L('f_licenses'), n0(d.licenses), L('amortYrs', { n: p.capex.amortYears })], [L('f_preOperating'), n0(d.preOperating), L('amortYrs', { n: p.capex.amortYears })],
      [L('contingency') + ' (' + p.capex.contingencyPct + '%)', n0(d.contingency), L('alloc')],
      [{ content: L('totCapex'), styles: { fontStyle: 'bold' } }, { content: n0(d.fixedInvestment), styles: { fontStyle: 'bold' } }, ''],
      [L('initialWC'), n0(m.initialWC), L('recovered')],
      [{ content: L('totInitial'), styles: { fontStyle: 'bold' } }, { content: n0(m.initialInvestment), styles: { fontStyle: 'bold' } }, '']] }) + 16;
    y = ensure(y, 140); y = h2(L('financing'), y);
    const ptxt = t2 => t2 === 'annuity' ? L('annuity') : L('equalPrincipal');
    y = tbl({ startY: y, head: [[L('facility'), L('type'), L('amount'), L('rate'), L('terms')]], columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' } },
      body: [[L('equity'), '-', M(m.equityInvested), '-', '-'], ...(m.grant > 0 ? [[L('grant'), '-', M(m.grant), '-', '-']] : []),
        ...r.facilities.map((f, i) => { const fa = p.fin.facilities[i] || {}; return [f.name || L('ft_short_' + f.type), L('ft_' + f.type), M(f.amount), P(f.rate), L('termsV', { g: fa.graceYears, y: fa.repaymentYears, p: ptxt(fa.repaymentType) }) + (fa.capitalizeIDC ? ' + IDC' : '')]; })] }) + 6;
    if (r.facilities.some(f => f.type !== 'conventional')) y = para(L('h_islamic'), y + 6, 8) + 6;
    if (m.staff.enabled) { y = ensure(y, 60); y = para(L('staff') + ': ' + L('staffTotals', { base: M(m.staff.base), c: M(m.staff.contributions), o: M(m.staff.other), total: M(m.staff.total), jobs: m.staff.jobs, om: m.staff.omaniPct.toFixed(0) }), y + 6, 9, INK) + 10; }

    }
    /* ---- charts ---- */
    const img = (id, ttl) => {
      const c = charts && charts[id]; if (!c) return;
      const data = c.toBase64Image('image/png', 1); const cw = c.canvas.width, ch = c.canvas.height; const w = W - 2 * Mg, h = Math.min(250, w * ch / cw);
      y = ensure(y, h + 34); y = h2(L(ttl), y); doc.addImage(data, 'PNG', Mg, y, w, h, undefined, 'FAST'); y += h + 10;
      const nt = extra && extra.notes && extra.notes[id];
      if (nt) {
        y = ensure(y, 40); y = para(L('howRead') + ' ' + nt.what, y, 8.5, MUTED) + 2;
        nt.g.forEach(s => { y = ensure(y, 20); y = para(L('nGood') + ' ' + s, y, 8.5, [0, 116, 92]) + 1; });
        nt.b.forEach(s => { y = ensure(y, 20); y = para(L('nWatch') + ' ' + s, y, 8.5, [143, 90, 16]) + 1; });
      }
      y += 10;
    };
    if (SEC.charts) { img('chCF', 'chCF'); img('chPL', 'chPL'); img('chNS', 'chNS'); img('chIS', 'chIS'); img('chBE', 'chBE'); img('chTO', 'chTO'); img('chSC', 'chSC'); }

    /* ---- scenarios & sensitivity ---- */
    if (SEC.scenarios) {
    y = ensure(y, 200); y = h2(L('scen'), y);
    const sc = A.sc; const S3 = [sc.optimistic.metrics, sc.base.metrics, sc.pessimistic.metrics];
    y = tbl({ startY: y, head: [[L('metric'), L('sc_optimistic'), L('sc_base'), L('sc_pessimistic')]], columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } }, body: [
      [L('k_npv'), ...S3.map(x => M(x.npv))], [L('k_irr'), ...S3.map(x => IRR(x.irr))], [L('k_eirr'), ...S3.map(x => x.hasLoan ? IRR(x.equityIrr) : '-')],
      [L('k_pb'), ...S3.map(x => Y(x.paybackSimple))], [L('k_np'), ...S3.map(x => M(x.netProfit))], ['DSCR min', ...S3.map(x => x.hasLoan ? nf2.format(x.minDSCR) : '-')]] }) + 16;
    y = ensure(y, 170); y = h2(L('sens'), y);
    const sens = A.sens;
    y = tbl({ startY: y, head: [[L('input'), ...sens.price.map(x => (x.step > 0 ? '+' : '') + x.step + '%')]], styles: { fontSize: 7.8, cellPadding: 3 }, columnStyles: Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(i => [i, { halign: 'right' }])),
      body: E.SENS_VARS.map(v => [L('v_' + v), ...sens[v].map(x => n0(x.npv))]) }) + 16;
    if (sens.delay) {
      y = ensure(y, 110); y = h2(L('dl_title'), y);
      y = tbl({ startY: y, head: [[L('metric'), ...sens.delay.map(x => x.step ? '+' + x.step + ' ' + (AR ? 'سنة' : x.step === 1 ? 'yr' : 'yrs') : L('sc_base'))]], styles: { fontSize: 8, cellPadding: 3 }, columnStyles: Object.fromEntries([1, 2, 3, 4].map(i => [i, { halign: 'right' }])),
        body: [[L('k_npv'), ...sens.delay.map(x => n0(x.npv))], [L('k_irr'), ...sens.delay.map(x => P(x.irr))], ...(m.hasLoan ? [[L('k_eirr'), ...sens.delay.map(x => P(x.equityIrr))], ['DSCR min', ...sens.delay.map(x => x.minDSCR == null ? '-' : nf2.format(x.minDSCR))]] : [])] }) + 16;
    }
    let st = null; try { st = E.stressTest(p); } catch (e) { st = null; }
    if (st) {
      const U = k => { const u = E.RISK_DRIVERS[k][0]; return u === 'yr' ? (AR ? 'سنة' : 'yr') : u === 'pp' ? 'pp' : '%'; };
      y = ensure(y, 200); y = h2(L('st_title'), y);
      y = tbl({ startY: y, head: [[L('st_driver'), L('st_size'), L('st_dNpv'), L('k_npv')]], styles: { fontSize: 8, cellPadding: 3 }, columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
        body: st.single.slice(0, 6).map(r0 => [L('rd_' + r0.k), (r0.size > 0 && r0.k !== 'delay' ? '+' : '') + r0.size + ' ' + U(r0.k), n0(r0.dNpv), n0(r0.npv)]) }) + 8;
      y = tbl({ startY: y, head: [[L('st_scenario'), L('k_npv'), L('k_irr'), 'DSCR min', L('c_gap')]], styles: { fontSize: 8, cellPadding: 3 }, columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } },
        body: st.combos.map(c => [(c.name || L('sc_' + c.id)) + '\n' + c.drivers.map(k => L('rd_' + k)).join(', '), n0(c.npv), P(c.irr), c.minDSCR == null ? '-' : nf2.format(c.minDSCR) + (c.dscrFail ? ' !' : ''), c.gap > 1 ? n0(c.gap) : '-']) }) + 6;
      y = para(L('st_pdfNote'), y + 2, 8) + 10;
    }
    let rv = null; try { rv = E.reverse(p, { metric: 'npv', value: 0 }); } catch (e) { rv = null; }
    if (rv) {
      const c = rv.ctx; const P1 = x => (x > 0 ? '+' : '') + (x * 100).toFixed(1) + '%';
      const val = (k, r0) => { if (r0.status !== 'ok') return L(k === 'grant' && r0.status === 'always' ? 'rvs_noGrant' : 'rvs_' + r0.status); const x = r0.x;
        switch (k) { case 'price': return c.prices.map(pr => M(pr * (1 + x))).join(' / ') + ' (' + P1(x) + ')'; case 'volume': return M(c.revenue * (1 + x)) + ' (' + P1(x) + ')'; case 'utilization': return (c.baseUtil * (1 + x)).toFixed(1) + '%';
          case 'capex': return M(c.fixedInvestment * (1 + x)) + ' (' + P1(x) + ')'; case 'opex': return M(c.opex * (1 + x)) + ' (' + P1(x) + ')'; case 'material': return P1(x); case 'rate': return ((c.avgRate + x) * 100).toFixed(2) + '%'; case 'delay': return x + ' ' + (AR ? 'سنة' : 'yrs'); case 'grant': return M(x); } return ''; };
      y = ensure(y, 190); y = h2(L('rv_pdfTitle'), y);
      y = tbl({ startY: y, head: [[L('rv_var'), L('rv_req')]], styles: { fontSize: 8, cellPadding: 3 }, columnStyles: { 1: { halign: 'right' } }, body: E.REV_VARS.map(k => [L('rv_' + k), val(k, rv.res[k])]) });
      y = para(L('rv_note'), y + 8, 8) + 10;
    }
    }
    const mc = extra && extra.mc;
    if (SEC.risk && mc) {
      y = ensure(y, 150); y = h2(L('risk'), y);
      y = tbl({ startY: y, columnStyles: { 0: { textColor: MUTED, cellWidth: 260 }, 1: { halign: 'right', fontStyle: 'bold' } }, body: [
        [L('riskProbNeg'), P(mc.probNeg) + (mc.seProb != null ? ' ± ' + P(1.96 * mc.seProb) : '')], [L('riskMean'), M(mc.mean) + (mc.seMean != null ? ' ± ' + M(1.96 * mc.seMean) : '')], [L('riskP'), M(mc.p10) + ' / ' + M(mc.p50) + ' / ' + M(mc.p90)],
        ...(mc.expLoss != null ? [[L('mc_expLoss'), M(mc.expLoss)]] : []),
        [L('riskIrr'), [mc.irrP10, mc.irrP50, mc.irrP90].map(v => v == null ? '-' : P(v)).join(' / ')],
        ...(mc.dscrBelowTarget != null ? [[L('mc_dscrT'), P(mc.dscrBelowTarget)]] : []),
        ...(mc.contributors && mc.contributors.length ? [[L('mc_contribT'), mc.contributors.filter(c => Math.abs(c.rho) > 0.02).slice(0, 3).map(c => L('rd_' + c.k) + ' ' + Math.round(c.share * 100) + '%').join(AR ? '، ' : ', ')]] : []),
        [L('riskRuns'), String(mc.n) + (mc.conv ? ' · ' + L(mc.stable ? 'mc_stable' : 'mc_unstable') : '')]] });
      y = para(L('riskNote'), y + 8, 8) + 8;
      img('chMC', 'chMC');
    }
    const mo = A.monthly;
    if (SEC.liquidity && mo) {
      y = ensure(y, 120); y = h2(L('liquidity'), y);
      y = tbl({ startY: y, columnStyles: { 0: { textColor: MUTED, cellWidth: 260 }, 1: { halign: 'right', fontStyle: 'bold' } }, body: [
        [L('c_peak'), M(mo.peakFunding)], [L('c_min'), M(Math.min(0, mo.minBalance)) + (mo.minBalance < -1 ? ' (' + mo.minAt + ')' : '')], [L('c_gap'), mo.fundingGap > 1 ? M(mo.fundingGap) : L('c_noGap')],
        [L('c_first'), mo.firstPositiveMonth || L('never')], [L('f_recvDays') + ' / ' + L('f_invDays') + ' / ' + L('f_payDays'), mo.recvDays + ' / ' + mo.invDays + ' / ' + mo.payDays]] });
      y = para(L('c_note'), y + 8, 8) + 8;
      img('chMO', 'chMO');
    }

    /* ---- yearly tables (landscape) ---- */
    if (SEC.tables) {
    doc.addPage('a4', 'landscape');
    let yl = 46; setF('bold', 13, NAVY); tx(L('annual'), 30, yl); yl += 12;
    const R = r.rows; let cum = 0;
    const yb = r.periods.map(i => { cum += R.projectCF[i]; return ['Y' + i, i < r.opStart ? L('build') : L('op') + ' ' + r.opYear[i], n0(R.revenue[i]), n0(-R.opexTotal[i]), n0(R.ebitda[i]), n0(-R.da[i]), n0(R.ebit[i]), n0(-R.interest[i]), n0(-R.tax[i]), n0(R.netProfit[i]), n0(-R.capex[i]), n0(-R.dWC[i] + R.wcRecovery[i]), n0(R.residual[i] + R.grant[i] - (R.decommission ? R.decommission[i] : 0)), n0(R.projectCF[i]), n0(cum), n0(R.equityCF[i]), R.dscr[i] == null ? '-' : nf2.format(R.dscr[i])]; });
    const lhead = [L('year'), L('phase'), L('revenue'), L('opex'), 'EBITDA', L('row_da'), 'EBIT', L('row_int'), L('row_tax'), L('netProfit'), L('row_capex'), L('row_dwc'), L('rp_resOther'), L('row_pcf'), L('row_cum'), L('row_ecf'), 'DSCR'];
    const lcol = Object.fromEntries(Array.from({ length: 17 }, (_, i) => [i, { halign: i < 2 ? (AR ? 'right' : 'left') : 'right' }]));
    lcol[13].fontStyle = 'bold';
    yl = tbl({ startY: yl, margin: { left: 30, right: 30 }, styles: { fontSize: 6.6, cellPadding: 2.4, lineWidth: 0.4 }, headStyles: { fillColor: NAVY, textColor: 255, fontSize: 6.4, halign: 'center' }, columnStyles: lcol, head: [lhead], body: yb });
    setF('normal', 7.5, MUTED); doc.splitTextToSize(clean(L('negNote')), doc.internal.pageSize.getWidth() - 60).forEach((ln, i) => tx(ln, 30, yl + 12 + i * 10));
    if (m.hasLoan) {
      doc.addPage('a4', 'landscape'); setF('bold', 13, NAVY); tx(L('debt'), 30, 46);
      const db = r.periods.map(i => ['Y' + i, n0(i > 0 ? R.loanBalance[i - 1] : 0), n0(R.drawdown[i]), n0(R.interest[i]), n0(R.capitalizedInterest[i]), n0(R.principal[i]), n0(R.debtService[i]), n0(R.loanBalance[i]), r.isOp[i] ? n0(R.cfads[i]) : '-', R.dscr[i] == null ? '-' : nf2.format(R.dscr[i])]);
      tbl({ startY: 58, margin: { left: 30, right: 30 }, styles: { fontSize: 7.5, cellPadding: 3 }, headStyles: { fillColor: NAVY, textColor: 255, halign: 'center' }, columnStyles: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i, { halign: i === 0 ? (AR ? 'right' : 'left') : 'right' }])),
        head: [[L('year'), L('row_open'), L('row_draw'), L('row_int'), L('row_capInt'), L('row_prin'), L('row_ds'), L('row_close'), L('row_cfads'), 'DSCR']], body: db });
    }
    { let bs = null; try { bs = E.balanceSheet(r); } catch (e) { bs = null; }
      if (bs) {
        doc.addPage('a4', 'landscape'); setF('bold', 13, NAVY); tx(L('t_bs'), 30, 46);
        const keys = [['bs_fixed', 'fixed'], ['bs_intang', 'intang'], ['bs_wc', 'wc'], ['bs_cash', 'cash'], ['bs_assets', 'assets'], ['bs_debt', 'debt'], ['bs_paidIn', 'paidIn'], ['bs_grant', 'grant'], ['bs_retained', 'retained'], ['bs_equity', 'equity']];
        const bsb = bs.map(x => ['Y' + x.t, ...keys.map(([, k]) => n0(x[k]))]);
        const yb2 = tbl({ startY: 58, margin: { left: 30, right: 30 }, styles: { fontSize: 7.2, cellPadding: 2.6 }, headStyles: { fillColor: NAVY, textColor: 255, halign: 'center', fontSize: 7 }, columnStyles: Object.fromEntries(Array.from({ length: 11 }, (_, i) => [i, { halign: i ? 'right' : (AR ? 'right' : 'left') }])),
          head: [[L('year'), ...keys.map(([k]) => L(k))]], body: bsb });
        setF('normal', 7.5, MUTED); doc.splitTextToSize(clean(L('bs_note')), doc.internal.pageSize.getWidth() - 60).forEach((ln, i) => tx(ln, 30, yb2 + 12 + i * 10));
      } }
    }

    /* ---- impact, checks, assumptions ---- */
    if (SEC.impact || SEC.assumptions) { doc.addPage('a4', 'portrait'); y = 50; }
    if (SEC.impact) {
    y = h2(L('impact'), y);
    const im = A.impact;
    y = tbl({ startY: y, columnStyles: { 0: { textColor: MUTED, cellWidth: 260 }, 1: { halign: 'right', fontStyle: 'bold' } }, body: [
      [L('i_jobs'), n0(im.jobs)], [L('i_omani'), n0(im.omaniJobs) + ' (' + Math.round(im.omaniPct) + '%)'], [L('i_export'), M(im.exportRevenue) + ' (' + P(im.exportShareOfRevenue) + ')'],
      [L('i_local'), M(im.localProcurement)], [L('i_va'), M(im.valueAdded)], [L('i_invJob'), im.investmentPerJob == null ? L('na') : M(im.investmentPerJob)], [L('i_tax'), M(im.totalTax)],
      ...[['f_envEnergy', p.impact.envEnergy], ['f_envWater', p.impact.envWater], ['f_envEmissions', p.impact.envEmissions], ['f_envNotes', p.impact.envNotes]].filter(x => x[1]).map(x => [L(x[0]), x[1]])] }) + 6;
    y = para(L('h_omani'), y + 6, 8) + 10;
    { const ni = E.nationalImpact(A.res); const body = [[L('ni_omaniWages'), M(ni.omaniWages)], [L('ni_gva'), M(ni.gva)], [L('ni_tax'), M(ni.avgTax)]];
      if (ni.importSub != null) body.push([L('ni_importSub'), M(ni.importSub)]);
      if (ni.retainedProfit != null) body.push([L('ni_retained'), M(ni.retainedProfit)]);
      if (ni.capexLocal != null) body.push([L('ni_capexLocal'), M(ni.capexLocal)]);
      Object.entries(ni.use).forEach(([k, v]) => body.push([L('uk_' + k), n0(v) + ' ' + (E.UTIL_KINDS[k] || '') + ' / ' + L('perYr')]));
      if (ni.co2 != null) body.push(['CO2', n0(ni.co2) + ' t / ' + L('perYr')]);
      if (ni.econ) body.push([L('ni_enpv') + ' (' + (ni.econ.sdr * 100).toFixed(1) + '%)', M(ni.econ.enpv)], [L('ni_eirr'), ni.econ.eirr == null ? '-' : P(ni.econ.eirr)]);
      y = ensure(y, 140); y = h2(L('ni_title'), y);
      y = tbl({ startY: y, columnStyles: { 0: { textColor: MUTED, cellWidth: 260 }, 1: { halign: 'right', fontStyle: 'bold' } }, body }) + 6;
      y = para(L('ni_noSum'), y, 7.5) + (ni.econ ? 2 : 10); if (ni.econ) y = para(L('ni_econNote'), y, 7.5) + 10;
      const pn = E.normalize(p); const vis = E.VISION.filter(k => (pn.impact.vision || {})[k]);
      if (vis.length) { y = para(L('ni_vision') + ': ' + vis.map(k => L('vs_' + k)).join('; '), y, 8.5, INK) + 10; }
      const rs = E.regStatus(p, A.res);
      y = ensure(y, 180); y = h2(L('s10Title'), y);
      y = tbl({ startY: y, head: [[L('rg_item'), L('rg_need'), L('rs_status')]], styles: { fontSize: 8, cellPadding: 3 },
        body: rs.items.filter(x => x.need === 'yes' || (x.set && x.status !== 'todo')).map(x => [L('rg_' + x.key), L(x.need === 'yes' ? 'rn_yes' : 'rn_check'), L('rs_' + x.status) + (x.note ? ' — ' + x.note : '')]) }) + 6;
      y = para(L('rg_progress', { a: rs.done, b: rs.required }) + '. ' + L('rg_disclaimer'), y, 7.5) + 10; }
    }
    if (SEC.assumptions) {
    if (A.val.warnings.length || A.val.errors.length) {
      y = ensure(y, 100); y = h2(L('checks'), y);
      y = tbl({ startY: y, columnStyles: { 0: { cellWidth: 70 } }, body: A.val.errors.map(e => [L('error'), reasonText(e)]).concat(A.val.warnings.map(w => [L('check'), reasonText(w)])) }) + 14;
    }
    y = ensure(y, 160); y = h2(L('assumptions'), y);
    const S = O.SOURCES;
    const src = k => S[k] ? S[k].label : '';
    y = tbl({ startY: y, head: [[L('colAssumption'), L('valueUsed'), L('sourceStatus')]], styles: { fontSize: 7.6, cellPadding: 3.5 }, columnStyles: { 0: { cellWidth: 160 }, 1: { cellWidth: 110 } }, body: [
      [L('f_taxRate'), p.fin.taxRate + '%', src('pwcCit')], [L('f_lossCarryYears'), String(p.fin.lossCarryYears), src('pwcCit')], [L('f_taxHolidayYears'), String(p.fin.taxHolidayYears), L('userOnly')],
      [L('f_taxDeprMode'), m.taxMode === 'oman' ? L('tb_' + p.capex.taxBuildingClass) + '; ' + L('tp_' + p.capex.taxEquipPool) : L('tdBook'), src('pwcDed')],
      ...(m.staff.enabled ? [[L('f_omaniEmployerPct') + ' / ' + L('f_expatEmployerPct'), p.staff.omaniEmployerPct + '% / ' + p.staff.expatEmployerPct + '%', src('pwcInd')]] : []),
      [L('f_discountRate'), p.fin.discountRate + '%', L('illus')], [L('f_equityReturn'), p.fin.equityReturn + '%', L('illus')], [L('f_minDSCR'), String(p.fin.minDSCR), L('illus')],
      [L('f_priceEsc') + ' / ' + L('f_costEsc'), p.revenue.priceEsc + '% / ' + p.opex.costEsc + '%', L('illus')],
      [L('f_utilization'), p.revenue.utilization + '%' + ((p.revenue.ramp || []).length ? ' (' + p.revenue.ramp.join(', ') + ')' : ''), L('userOnly')],
      [L('f_wcMode'), p.capex.wcMode === 'amount' ? M(+p.capex.wcAmount) : p.capex.wcMode === 'days' ? p.capex.recvDays + ' / ' + p.capex.invDays + ' / ' + p.capex.payDays : p.capex.wcPct + '%', L('userOnly')],
      [L('f_grant'), M(m.grant), L('h_grant')], [L('src_vat'), '5%', src('pwcOther')],
      ...(r.C - (r.delay || 0) > 1 ? [[L('ph_title'), (Array.isArray(r.phase) ? r.phase.map(x => (x * 100).toFixed(0) + '%').join(' / ') : ''), L('userOnly')]] : []),
      ...(() => { const w = E.wacc(p, r); if (!w.ok) return []; const R0 = E.WACC_REF; const isRef = +w.rf === R0.rf && +w.matureErp === R0.matureErp && +w.crp === R0.crp;
        return [[L('w_title'), 'WACC ' + w.wacc.toFixed(2) + '%; Ke ' + w.ke.toFixed(2) + '% (rf ' + w.rf + '%, βu ' + w.betaU + ', ERP ' + w.matureErp + '% + ' + w.crp + '%, +' + w.extra + '%; D ' + w.wD.toFixed(0) + '%, Kd ' + (w.kd == null ? '-' : w.kd.toFixed(2)) + '%)', isRef ? 'Damodaran, NYU Stern, Jan 2026' : L('userOnly')]]; })()] }) + 12;
    if (p.estimated && p.estimated.length) y = para(L('qEstimated') + ': ' + p.estimated.map(k => L('e_' + k)).join('; '), y, 8, INK) + 8;
    if (p.simple && E.simpleEstimateRows) {
      const rows = E.simpleEstimateRows(p.simple), H = E.simpleFciHow(p.simple), uw = L('u_' + p.simple.unit);
      if (rows.length) {
        const how = !H ? '' : H.key === 'si_fciScale' ? L(H.key, { c: M(H.c), q: H.q.toFixed(2), n: H.n, a: H.a, b: H.b, y: H.y }) : H.key === 'si_fciAiDirect' ? L(H.key, { c: M(H.c), y: H.y, a: H.a, b: H.b }) : L(H.key, { e: M(H.e), f: H.f });
        y = ensure(y, 80); y = para(L('eu_title'), y, 9, INK) + 2; y = para(L('eu_help'), y, 7.5, INK) + 2;
        y = tbl({ startY: y, head: [[L('cs_input'), L('eu_value'), L('eu_basis')]], styles: { fontSize: 7, cellPadding: 2.5 }, columnStyles: { 0: { cellWidth: 150 }, 1: { cellWidth: 110 } },
          body: rows.map(r => [L(r.k === 'fci' ? 'si_fciShort' : 'si_' + r.k), r.k === 'fci' ? M(r.value) : E.simpleValTxt(r, lang, uw), L(r.basis) + (r.k === 'fci' && how ? '\n' + how : '')]) }) + 8;
      }
    }
    if (Array.isArray(p.caseSources) && p.caseSources.length) {
      y = para(L('cs_srcTitle'), y, 9, INK) + 2;
      y = tbl({ startY: y, head: [[L('cs_input'), L('cs_basis'), L('cs_source')]], styles: { fontSize: 7, cellPadding: 2.5 }, columnStyles: { 0: { cellWidth: 210 }, 1: { cellWidth: 60 } },
        body: p.caseSources.map(r => { const g = k => (AR && r[k + 'Ar'] != null ? r[k + 'Ar'] : r[k]); return [g('item') + '\n' + g('value') + (g('note') ? '\n' + g('note') : ''), L('cs_st_' + r.status), g('src') + (r.url ? '\n' + r.url : '')]; }) }) + 8;
    }
    { // AI study tools: drafts, always labelled unverified
      const st = p.study || {}, rks = p.simple ? ((p.tech && p.tech.risks) || []).filter(x => x.risk) : [], uw = L('u_' + ((p.revenue.products[0] || {}).unit || 'units'));
      if (st.market || st.critique || (st.licences && st.licences.items.length) || rks.length) {
        y = ensure(y, 120); y = h2(L('sd_title'), y); y = para(L('sd_help'), y, 8, INK) + 4;
        if (st.market && !(p.simple && p.simple.kind === 'saving')) {
          const mk = st.market, ck = E.aiMarketCompare(p, mk), f = v => v == null ? '-' : nf0.format(v) + ' ' + uw;
          y = para(L('st_market') + ' — ' + L('st_aiBadge', { d: mk.at }), y, 9, INK) + 2;
          y = tbl({ startY: y, head: [[L('st_method'), L('st_estimate'), L('st_steps')]], styles: { fontSize: 7.5, cellPadding: 2.5 }, columnStyles: { 0: { cellWidth: 70 }, 1: { cellWidth: 90 } },
            body: [['st_topDown', mk.topDown], ['st_bottomUp', mk.bottomUp]].filter(x => x[1]).map(([k, e]) => [L(k), f(e.value), e.steps.map((x, i) => (i + 1) + '. ' + x.text + (x.value ? ' — ' + x.value : '') + (x.basis ? ' (' + x.basis + ')' : '')).join('\n')]) }) + 4;
          const ln = []; if (ck.ratio != null) ln.push(L(ck.differ ? 'st_mkDiffer' : 'st_mkClose', { r: ck.ratio.toFixed(1) }));
          if (ck.share != null) ln.push(L(ck.exceeds ? 'st_mkExceeds' : ck.shareHigh ? 'st_mkHigh' : 'st_mkShare', { s: Math.round(ck.share * 100) + '%', q: f(ck.planned) }));
          if (mk.note) ln.push(mk.note); ln.push(L('st_mkVerify'));
          y = para(ln.join(' '), y, 8, INK) + 8;
        }
        if (st.critique) { const c = st.critique; y = ensure(y, 70); y = para(L('st_critique') + ' — ' + L('st_aiBadge', { d: c.at }), y, 9, INK) + 2;
          if (c.weakest.assumption) y = para(L('st_weakest') + ' ' + c.weakest.assumption + (c.weakest.why ? ' — ' + c.weakest.why : '') + (c.weakest.test ? ' ' + L('st_test') + ' ' + c.weakest.test : ''), y, 8, INK) + 2;
          if (c.failures.length) y = para(L('st_failures') + ': ' + c.failures.map(x => x.what + (x.why ? ' (' + x.why + ')' : '')).join('; '), y, 8, INK) + 8; }
        if (rks.length) { y = ensure(y, 70); y = para(L('st_risks') + (st.risksAt ? ' — ' + L('st_aiBadge', { d: st.risksAt }) : ''), y, 9, INK) + 2;
          y = tbl({ startY: y, head: [[L('tc_risk'), L('tc_likelihood'), L('tc_impact'), L('tc_mitigation')]], styles: { fontSize: 7.5, cellPadding: 2.5 }, body: rks.map(x => [x.risk, L('lv_' + (x.likelihood || 'medium')), L('lv_' + (x.impact || 'medium')), x.mitigation || '-']) }) + 8; }
        if (st.licences && st.licences.items.length) { y = ensure(y, 70); y = para(L('st_licences') + ' — ' + L('st_aiBadge', { d: st.licences.at }), y, 9, INK) + 2; y = para(L('st_licWarn'), y, 8, INK) + 2;
          y = tbl({ startY: y, head: [[L('st_licName'), L('st_licAuth'), L('st_licWhen')]], styles: { fontSize: 7.5, cellPadding: 2.5 }, body: st.licences.items.map(x => [x.name + (x.note ? '\n' + x.note : ''), x.authority || '-', x.when || '-']) }) + 8; }
      }
    }
    if (Array.isArray(p.aiApplied) && p.aiApplied.length) y = para(L('aiAppliedTitle') + ': ' + p.aiApplied.map(a => a.label + ' ' + a.from + ' → ' + a.to + ' (' + a.at + ')').join('; '), y, 8, INK) + 8;
    { const sl = ['optimistic', 'pessimistic'].filter(k => p.scenarios && p.scenarios[k] && p.scenarios[k].ai); if (sl.length) y = para(sl.map(k => L('sc_' + k) + ' — ' + L('aiScenLabel', { n: p.scenarios[k].label || '' })).join('; '), y, 8, INK) + 8; }
    y = ensure(y, 130); y = h2(L('authorities'), y);
    y = tbl({ startY: y, styles: { fontSize: 8, cellPadding: 3 }, columnStyles: { 0: { cellWidth: 260 } }, body: O.AUTHORITIES.map(([k, u]) => [L(k), u]) }) + 12;
    y = ensure(y, 160); y = h2(L('method'), y);
    for (const k of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10']) { y = ensure(y, 30); y = para('- ' + L(k), y, 8, INK) + 2; }
    }

    /* ---- model limitations and final recommendation (always included) ---- */
    y = ensure(y + 12, 220); y = h2(L('lm_title'), y);
    for (const k of ['lm1', 'lm2', 'lm3', 'lm4', 'lm5', 'lm6', 'lm7', 'lm8']) { y = ensure(y, 24); y = para('- ' + L(k), y, 8.3, INK) + 2; }
    y += 8; y = ensure(y, 160); y = h2(L('fr_title'), y);
    y = para(L('fr_' + A.dec.status), y, 9.2, INK) + 6;
    { const acts = [].concat((extra && extra.actions) || [], (extra && extra.improve) || []).slice(0, 4);
      if (acts.length) { y = para(L('fr_conditions'), y, 9, INK) + 2; acts.forEach((w, i) => { y = ensure(y, 24); y = para((i + 1) + '. ' + w, y, 8.8, INK) + 2; }); }
      y = ensure(y, 40); y = para(L('fr_before'), y + 4, 8.5, MUTED) + 6; }
    // footers
    const nP = doc.getNumberOfPages();
    for (let i = 1; i <= nP; i++) {
      doc.setPage(i); const pW = doc.internal.pageSize.getWidth(), pH = doc.internal.pageSize.getHeight();
      setF('normal', 7.5, MUTED);
      doc.text(clean(L('footer')), AR ? pW - 30 : 30, pH - 18, Object.assign({ align: AR ? 'right' : 'left' }, BIDI));
      doc.text(clean(L('page', { a: i, b: nP })), AR ? 30 : pW - 30, pH - 18, Object.assign({ align: AR ? 'left' : 'right' }, BIDI));
    }
    return doc.output('blob');

    function reasonText(x) { const params = Object.assign({}, x.x || {}); if (params.v && T['v_' + params.v]) params.v = L('v_' + params.v); if (params.amt != null) params.amt = M(params.amt); if (params.re != null) params.re = P(params.re); if (typeof params.pct === 'number') params.pct = Math.round(params.pct * 100) + '%'; return L(x.k, params); }
  };
  void yes;
  if (typeof module !== 'undefined' && module.exports) module.exports = X;
})(typeof window !== 'undefined' ? window : globalThis);
