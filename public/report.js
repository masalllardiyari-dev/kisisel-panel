// Checklist PDF raporu
(function () {
  const load = (src) => new Promise((ok, no) => {
    if (document.querySelector(`script[src="${src}"]`)) return ok();
    const s = document.createElement('script');
    s.src = src; s.onload = ok;
    s.onerror = () => { s.remove(); no(new Error('PDF bileşeni yüklenemedi.')); };
    document.head.append(s);
  });
  const font = async (url) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error('Yazı tipi yüklenemedi.');
    const b = new Uint8Array(await r.arrayBuffer());
    let s = '';
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
    return btoa(s);
  };

  // Her liste için: dönem x madde satırları
  function rows(S, listId, from, to) {
    const today = new Date();
    if (to > today) to = today;
    const checks = new Map(S.cl_checks.map((c) => [c.item_id + '|' + c.period_key, c]));
    return S.cl_lists.filter((l) => !listId || l.id === listId).sort((a, b) => a.sort - b.sort).map((l) => {
      const items = S.cl_items.filter((i) => i.list_id === l.id).sort((a, b) => a.sort - b.sort);
      const out = [];
      for (const s of Period.range(l.period, from, to)) {
        const k = Period.key(l.period, s), end = Period.shift(l.period, s, 1);
        for (const it of items) {
          const c = checks.get(it.id + '|' + k);
          const existed = new Date(it.created_at) < end && (!it.deleted_at || new Date(it.deleted_at) >= end);
          if (c || existed) out.push({ period: Period.label(l.period, s), text: it.text, check: c || null, open: end > today });
        }
      }
      return { list: l, rows: out };
    }).filter((x) => x.rows.length);
  }

  const W = 210, M = 15, d = (x) => new Date(x).toLocaleDateString('tr-TR');
  const t = (x) => new Date(x).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  async function open(S, title, sub) {
    await load('/vendor/jspdf.umd.min.js');
    await load('/vendor/autotable.min.js');
    const [reg, semi] = await Promise.all([font('/fonts/poppins-Regular.ttf'), font('/fonts/poppins-SemiBold.ttf')]);
    const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
    doc.addFileToVFS('r.ttf', reg); doc.addFont('r.ttf', 'Poppins', 'normal');
    doc.addFileToVFS('b.ttf', semi); doc.addFont('b.ttf', 'Poppins', 'bold');
    doc.setFont('Poppins', 'bold').setFontSize(16).setTextColor(23, 37, 42).text(title, M, 20);
    doc.setFont('Poppins', 'normal').setFontSize(9).setTextColor(95, 109, 114).text(sub, M, 26);
    if (S.name) doc.text(S.name, W - M, 20, { align: 'right' });
    doc.text(`Oluşturma: ${d(new Date())} ${t(new Date())}`, W - M, 26, { align: 'right' });
    return doc;
  }
  function close(doc, name) {
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i).setFont('Poppins', 'normal').setFontSize(8).setTextColor(95, 109, 114);
      doc.text(`Sayfa ${i} / ${n}`, W - M, 288, { align: 'right' });
    }
    doc.save(name);
  }
  const BASE = {
    margin: { left: M, right: M, top: 18, bottom: 18 }, theme: 'plain',
    styles: { font: 'Poppins', fontSize: 8.5, cellPadding: 2, textColor: [23, 37, 42], lineColor: [221, 228, 230], lineWidth: { bottom: 0.2 }, overflow: 'linebreak' },
    headStyles: { fontStyle: 'bold', fillColor: [237, 242, 244], lineWidth: 0 },
  };

  // Dönemsel faaliyet raporu
  async function activity(S, A, text) {
    const doc = await open(S, 'Faaliyet Raporu', A.type === 'ozel' ? A.label : `${A.label}  ·  ${Period.NAMES[A.type]}`);
    let y = 34;
    const table = (title, head, body, columnStyles) => {
      if (!body.length) return;
      if (y > 255) { doc.addPage(); y = 20; }
      doc.setFont('Poppins', 'bold').setFontSize(11).setTextColor(0, 121, 107).text(title, M, y);
      doc.autoTable({ ...BASE, startY: y + 3, head: head && [head], body, columnStyles });
      y = doc.lastAutoTable.finalY + 11;
    };
    if (text) {
      doc.setFont('Poppins', 'normal').setFontSize(10).setTextColor(23, 37, 42);
      for (const l of doc.splitTextToSize(text, W - 2 * M)) { if (y > 275) { doc.addPage(); y = 20; } doc.text(l, M, y); y += 5.4; }
      y += 6;
    }
    table('Öne çıkan işler', ['İş', 'Kategori', 'Tarih'], A.marks.map((x) => [x.title, x.cat, d(x.done_at)]), { 1: { cellWidth: 38 }, 2: { cellWidth: 22 } });
    table('Dönem verileri', null, A.stats.map(([k, v]) => [k, v]), { 1: { halign: 'right', fontStyle: 'bold' } });
    table('Yapılan işler', ['Kategori', 'İş', 'Tarih', 'Saat'], A.groups.flatMap(([c, ts]) => ts.map((x) => [c, x.title + (x.description ? '\n' + x.description : ''), d(x.done_at), t(x.done_at)])), { 0: { cellWidth: 36 }, 2: { cellWidth: 22 }, 3: { cellWidth: 14 } });
    table('Prosedür kontrolleri', ['Prosedür', 'Not', 'Tarih', 'Saat'], A.procs.map((x) => [x.name, x.note || '', d(x.created_at), t(x.created_at)]), { 2: { cellWidth: 22 }, 3: { cellWidth: 14 } });
    table('Satın alma', ['Ürün', 'Firma', 'Gerekçe', 'Tarih'], A.orders.map((x) => [x.product, x.supplier || '', x.reason || '', d(x.order_date + 'T00:00')]), { 3: { cellWidth: 22 } });
    table('Geciken işler', ['İş', 'Son tarih', 'Erteleme'], A.late.map((x) => [x.title, d(x.due + 'T00:00'), x.postponed ? `${x.postponed} kez` : '–']), { 1: { cellWidth: 24 }, 2: { cellWidth: 24 } });
    table('Yapılmayan kontroller', ['Liste', 'Kontrol', 'Dönem'], A.missed.map((x) => [x.list, x.text, x.period]), { 2: { cellWidth: 40 } });
    close(doc, `faaliyet-raporu_${A.key}.pdf`);
  }

  // Prosedür taslağı
  async function draft(D) {
    const doc = await open({}, 'Doküman', '');
    doc.deletePage(1); doc.addPage();
    let y = 22;
    const put = (t, size, bold, gap, x = M) => {
      doc.setFont('Poppins', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(23, 37, 42);
      const h = size * 0.52;
      for (const l of doc.splitTextToSize(t, W - M - x)) { if (y > 275) { doc.addPage(); y = 20; } doc.text(l, x, y); y += h; }
      y += gap;
    };
    put(D.name, 16, true, 3);
    if (D.info.length) { doc.autoTable({ ...BASE, startY: y, body: D.info, columnStyles: { 0: { cellWidth: 45, fontStyle: 'bold' } } }); y = doc.lastAutoTable.finalY + 10; }
    D.sections.forEach((s, i) => {
      if (y > 255) { doc.addPage(); y = 20; }
      put(`${i + 1}. ${s.h}`, 12, true, 2);
      for (const l of String(s.t || '').split(/\n+/).filter((x) => x.trim())) {
        const b = /^\s*[-•*]\s+/.test(l);
        if (b) { if (y > 275) { doc.addPage(); y = 20; } doc.setFont('Poppins', 'normal').setFontSize(10).text('•', M + 2, y); }
        put(b ? l.replace(/^\s*[-•*]\s+/, '') : l.trim(), 10, false, 1.6, b ? M + 7 : M);
      }
      y += 4;
    });
    close(doc, D.file);
  }

  async function pdf(S, { listId, from, to }) {
    const data = rows(S, listId, from, to);
    if (!data.length) throw new Error('Seçilen aralıkta raporlanacak kayıt yok.');
    const doc = await open(S, 'Checklist Raporu', `${d(from)} – ${d(to)}`);
    let y = 36;
    for (const { list, rows: rs } of data) {
      if (y > 250) { doc.addPage(); y = 20; }
      const ok = rs.filter((r) => r.check).length;
      doc.setFont('Poppins', 'bold').setFontSize(11).setTextColor(0, 121, 107);
      const lines = doc.splitTextToSize(list.name, 125);
      doc.text(lines, M, y);
      doc.setFont('Poppins', 'normal').setFontSize(9).setTextColor(95, 109, 114);
      doc.text(`${Period.NAMES[list.period]}  ·  ${ok}/${rs.length} yapıldı`, W - M, y, { align: 'right' });
      doc.autoTable({
        startY: y + 3 + (lines.length - 1) * 5,
        margin: { left: M, right: M, bottom: 18 },
        head: [['Dönem', 'Kontrol', 'Durum', 'Tarih', 'Saat', 'Not']],
        body: rs.map((r) => [r.period, r.text, r.check ? 'Yapıldı' : r.open ? 'Bekliyor' : 'Yapılmadı',
          r.check ? d(r.check.checked_at) : '–', r.check ? t(r.check.checked_at) : '–', r.check?.note || '']),
        theme: 'plain',
        styles: { font: 'Poppins', fontSize: 8.5, cellPadding: 2, textColor: [23, 37, 42], lineColor: [221, 228, 230], lineWidth: { bottom: 0.2 }, overflow: 'linebreak' },
        headStyles: { fontStyle: 'bold', fillColor: [237, 242, 244], lineWidth: 0 },
        columnStyles: { 0: { cellWidth: 36 }, 2: { cellWidth: 21 }, 3: { cellWidth: 22 }, 4: { cellWidth: 14 }, 5: { cellWidth: 35 } },
        didParseCell: (c) => {
          if (c.section === 'body' && c.column.index === 2) {
            c.cell.styles.fontStyle = 'bold';
            c.cell.styles.textColor = c.cell.raw === 'Yapıldı' ? [0, 121, 107] : c.cell.raw === 'Yapılmadı' ? [179, 38, 30] : [138, 83, 0];
          }
        },
      });
      y = doc.lastAutoTable.finalY + 13;
    }
    const iso = (x) => Period.key('gunluk', x);
    close(doc, `checklist-raporu_${iso(from)}_${iso(to)}.pdf`);
  }
  window.Report = { rows, pdf, activity, draft };
})();
