// Doküman listesi okuma ve Word (.docx) üretimi
(function () {
  const iso = (d) => (d ? d.split('.').reverse().join('-') : '');
  // Doküman yönetim sisteminden kopyalanan tabloyu okur; bitişik veya yarım kalan satırları da yakalar
  const LINE = /([A-ZÇĞİÖŞÜ]{2,4}\.[A-ZÇĞİÖŞÜ]{2,4}\.\d{3})[ ]*\t[ ]*([^\t\n]+)\t([^\t\n]+)\t([^\t\n]+)\t([^\t\n]*)\t[ ]*(\d\d\.\d\d\.\d{4})(?:\s*\t[ ]*(\d\d\.\d\d\.\d{4}))?(?:[ \t]+(\d\d)(?!\.))?/g;
  function tidy(s) {
    s = s.trim().replace(/\s+/g, ' ')
      .replace(/üsküdar üniversitesi/g, 'Üsküdar Üniversitesi').replace(/(güney|çarşı|merkez) yerleşke/g, (m, a) => a[0].toLocaleUpperCase('tr') + a.slice(1) + ' Yerleşke')
      .replace(/(^|[\s(])(hbys|sbys|pukö|alms)(?=$|[\s)'’])/g, (m, a, b) => a + b.toLocaleUpperCase('tr'));
    const i = s.search(/\p{L}/u);
    return i < 0 ? s : s.slice(0, i) + s[i].toLocaleUpperCase('tr') + s.slice(i + 1);
  }
  function parse(text) {
    const seen = new Map();
    for (const m of text.matchAll(LINE)) {
      const kind = m[4].trim();
      seen.set(m[1], { code: m[1], name: tidy(m[2]), scope: tidy(m[3]), kind: /^görev,? yetki/i.test(kind) ? 'Görev Yetki ve Sorumluluk' : kind, retention: m[5].trim(), published: iso(m[6]), revised: iso(m[7]), rev: m[8] || '' });
    }
    return [...seen.values()];
  }
  const norm = (s) => s.toLocaleUpperCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z0-9]/g, '');
  // Dosya adında geçen doküman kodunu bulur
  function match(fileName, procs) {
    const n = norm(fileName);
    return procs.filter((p) => p.code && norm(p.code).length > 4).sort((a, b) => b.code.length - a.code.length)
      .find((p) => { const c = norm(p.code), i = n.indexOf(c); return i >= 0 && !/\d/.test(n[i + c.length] || ''); });
  }

  // ---------- Word ----------
  const x = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const p = (t, style, num) => `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ''}${num ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : ''}</w:pPr><w:r><w:t xml:space="preserve">${x(t)}</w:t></w:r></w:p>`;
  function crc(b) {
    let c = ~0;
    for (let i = 0; i < b.length; i++) { c ^= b[i]; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); }
    return ~c >>> 0;
  }
  function zip(files) {
    const enc = new TextEncoder(), out = [], dir = [];
    let off = 0;
    for (const [name, text] of files) {
      const n = enc.encode(name), d = enc.encode(text), c = crc(d);
      const h = (sig, extra) => { const v = new DataView(new ArrayBuffer(extra ? 46 : 30)); let o = 0; const s = (z, val) => { if (z === 2) v.setUint16(o, val, true); else v.setUint32(o, val, true); o += z; };
        s(4, sig); if (extra) s(2, 20); s(2, 20); s(2, 0x800); s(2, 0); s(2, 0); s(2, 0x21); s(4, c); s(4, d.length); s(4, d.length); s(2, n.length); s(2, 0); if (extra) { s(2, 0); s(2, 0); s(2, 0); s(4, 0); s(4, off); } return new Uint8Array(v.buffer); };
      out.push(h(0x04034b50), n, d); dir.push(h(0x02014b50, true), n); off += 30 + n.length + d.length;
    }
    const size = dir.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
    return new Blob([...out, ...dir, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
  // d: { name, info: [[etiket, değer]], sections: [{h, t}] }
  function docx(d) {
    const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const cell = (t, b) => `<w:tc><w:tcPr><w:tcW w:w="${b ? 2700 : 6500}" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:spacing w:before="40" w:after="40"/></w:pPr><w:r>${b ? '<w:rPr><w:b/></w:rPr>' : ''}<w:t xml:space="preserve">${x(t)}</w:t></w:r></w:p></w:tc>`;
    const bd = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((k) => `<w:${k} w:val="single" w:sz="4" w:space="0" w:color="BFC8CA"/>`).join('');
    const table = d.info.length ? `<w:tbl><w:tblPr><w:tblW w:w="9200" w:type="dxa"/><w:tblBorders>${bd}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="2700"/><w:gridCol w:w="6500"/></w:tblGrid>${d.info.map(([a, b]) => `<w:tr>${cell(a, true)}${cell(b)}</w:tr>`).join('')}</w:tbl>` : '';
    const body = d.sections.map((s, i) => p(`${i + 1}. ${s.h}`, 'Heading1') + String(s.t || '').split(/\n+/).filter((l) => l.trim()).map((l) => (/^\s*[-•*]\s+/.test(l) ? p(l.replace(/^\s*[-•*]\s+/, ''), '', true) : p(l.trim()))).join('')).join('');
    const st = (id, name, rpr, ppr) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
    return zip([
      ['[Content_Types].xml', `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>`],
      ['_rels/.rels', `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`],
      ['word/_rels/document.xml.rels', `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/></Relationships>`],
      ['word/styles.xml', `${H}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:lang w:val="tr-TR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${st('Title', 'Title', '<w:b/><w:sz w:val="32"/>', '<w:spacing w:after="200"/>')}${st('Heading1', 'heading 1', '<w:b/><w:sz w:val="25"/>', '<w:keepNext/><w:spacing w:before="280" w:after="100"/><w:outlineLvl w:val="0"/>')}</w:styles>`],
      ['word/numbering.xml', `${H}<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="567" w:hanging="283"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`],
      ['word/document.xml', `${H}<w:document ${W}><w:body>${p(d.name, 'Title')}${table}${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1304" w:right="1304" w:bottom="1304" w:left="1304" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`],
    ]);
  }
  window.Docs = { parse, match, docx };
})();
