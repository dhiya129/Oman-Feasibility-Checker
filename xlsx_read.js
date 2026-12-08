/* Safe reader for workbooks exported by this tool.
 * Reads only the hidden "_project" sheet (project data as JSON text). It does not use a general spreadsheet parser
 * on user files, so parser vulnerabilities in third-party spreadsheet libraries are not reachable from imports.
 * Guards: file size, number of zip entries, uncompressed size, and only the few XML parts it needs.
 * Needs DecompressionStream('deflate-raw') (Chrome 103+, Edge 103+, Firefox 113+, Safari 16.4+). */
(function (root) {
  'use strict';
  const MAX_FILE = 20 * 1024 * 1024, MAX_ENTRIES = 2000, MAX_PART = 60 * 1024 * 1024;
  const fail = code => { const e = new Error(code); e.code = code; throw e; };
  const td = new TextDecoder('utf-8');

  function entries(u8) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let eocd = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) fail('notZip');
    const count = dv.getUint16(eocd + 10, true), cdOff = dv.getUint32(eocd + 16, true);
    if (count > MAX_ENTRIES) fail('tooManyEntries');
    const out = {}; let p = cdOff;
    for (let k = 0; k < count; k++) {
      if (p + 46 > u8.length || dv.getUint32(p, true) !== 0x02014b50) fail('badZip');
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), usize = dv.getUint32(p + 24, true);
      const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), loff = dv.getUint32(p + 42, true);
      const name = td.decode(u8.subarray(p + 46, p + 46 + nlen));
      out[name] = { method, csize, usize, loff };
      p += 46 + nlen + xlen + clen;
    }
    return { out, dv };
  }
  async function readPart(u8, zip, name) {
    const e = zip.out[name]; if (!e) return null;
    if (e.usize > MAX_PART) fail('tooLarge');
    const dv = zip.dv; const lo = e.loff;
    if (dv.getUint32(lo, true) !== 0x04034b50) fail('badZip');
    const start = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
    const data = u8.subarray(start, start + e.csize);
    if (e.method === 0) return td.decode(data);
    if (e.method !== 8) fail('unsupported');
    if (typeof DecompressionStream === 'undefined') fail('noInflate');
    const ds = new DecompressionStream('deflate-raw');
    const buf = await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer();
    if (buf.byteLength > MAX_PART) fail('tooLarge');
    return td.decode(buf);
  }
  const xml = s => { const d = new DOMParser().parseFromString(s, 'application/xml'); if (d.getElementsByTagName('parsererror').length) fail('badXml'); return d; };
  const byLocal = (doc, tag) => Array.from(doc.getElementsByTagName('*')).filter(n => n.localName === tag);
  const norm = path => { const parts = []; for (const s of path.split('/')) { if (s === '..') parts.pop(); else if (s && s !== '.') parts.push(s); } return parts.join('/'); };

  /** Promise of the parsed project bundle from a workbook this tool exported. */
  async function readProject(arrayBuffer) {
    const u8 = new Uint8Array(arrayBuffer);
    if (u8.length > MAX_FILE) fail('tooLarge');
    const zip = entries(u8);
    const wbx = await readPart(u8, zip, 'xl/workbook.xml'); if (!wbx) fail('notWorkbook');
    const sheet = byLocal(xml(wbx), 'sheet').find(n => n.getAttribute('name') === '_project'); if (!sheet) fail('noData');
    const rid = Array.from(sheet.attributes).find(a => a.localName === 'id' && /relationships/.test(a.namespaceURI || a.name)) || sheet.getAttribute('r:id');
    const ridVal = typeof rid === 'string' ? rid : rid && rid.value;
    const rels = await readPart(u8, zip, 'xl/_rels/workbook.xml.rels'); if (!rels) fail('notWorkbook');
    const rel = byLocal(xml(rels), 'Relationship').find(n => n.getAttribute('Id') === ridVal); if (!rel) fail('noData');
    const target = rel.getAttribute('Target'); const path = target.startsWith('/') ? norm(target.slice(1)) : norm('xl/' + target);
    if (!/^xl\/worksheets\/[\w.-]+\.xml$/.test(path)) fail('noData');
    const sx = await readPart(u8, zip, path); if (!sx) fail('noData');
    let shared = null;
    const cells = byLocal(xml(sx), 'c').filter(c => /^A\d+$/.test(c.getAttribute('r') || ''));
    const rows = [];
    for (const c of cells) {
      const r = +c.getAttribute('r').slice(1); const tp = c.getAttribute('t'); let v = '';
      if (tp === 's') {
        if (!shared) { const ss = await readPart(u8, zip, 'xl/sharedStrings.xml'); shared = ss ? byLocal(xml(ss), 'si').map(si => byLocal(si, 't').map(x => x.textContent).join('')) : []; }
        const vn = byLocal(c, 'v')[0]; v = shared[+(vn ? vn.textContent : -1)] || '';
      } else if (tp === 'inlineStr') v = byLocal(c, 't').map(x => x.textContent).join('');
      else { const vn = byLocal(c, 'v')[0]; v = vn ? vn.textContent : ''; }
      rows.push([r, v]);
    }
    rows.sort((a, b) => a[0] - b[0]);
    const txt = rows.filter(x => x[0] > 1).map(x => x[1]).join('');
    if (!txt) fail('noData');
    try { return JSON.parse(txt); } catch (e) { fail('badJson'); }
  }
  root.OFCXlsxRead = { readProject };
})(typeof window !== 'undefined' ? window : globalThis);
