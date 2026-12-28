// Dönem hesapları: günlük, haftalık (ISO), aylık, 3 aylık, yıllık
(function () {
  const p2 = (n) => String(n).padStart(2, '0');
  const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const NAMES = { gunluk: 'Günlük', haftalik: 'Haftalık', aylik: 'Aylık', uc_aylik: '3 Aylık', yillik: 'Yıllık' };
  const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

  // Verilen günün içinde bulunduğu dönemin ilk günü
  function start(type, d) {
    d = day(d);
    if (type === 'haftalik') { d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }
    if (type === 'aylik') return new Date(d.getFullYear(), d.getMonth(), 1);
    if (type === 'uc_aylik') return new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1);
    if (type === 'yillik') return new Date(d.getFullYear(), 0, 1);
    return d;
  }
  function shift(type, d, n) {
    const s = start(type, d);
    if (type === 'haftalik') s.setDate(s.getDate() + 7 * n);
    else if (type === 'aylik') s.setMonth(s.getMonth() + n);
    else if (type === 'uc_aylik') s.setMonth(s.getMonth() + 3 * n);
    else if (type === 'yillik') s.setFullYear(s.getFullYear() + n);
    else s.setDate(s.getDate() + n);
    return s;
  }
  function isoWeek(d) {
    const t = start('haftalik', d);
    t.setDate(t.getDate() + 3);
    const first = start('haftalik', new Date(t.getFullYear(), 0, 4));
    first.setDate(first.getDate() + 3);
    return [t.getFullYear(), 1 + Math.round((t - first) / 6048e5)];
  }
  function key(type, d) {
    const s = start(type, d), y = s.getFullYear();
    if (type === 'haftalik') { const [wy, w] = isoWeek(s); return `${wy}-W${p2(w)}`; }
    if (type === 'aylik') return `${y}-${p2(s.getMonth() + 1)}`;
    if (type === 'uc_aylik') return `${y}-Q${s.getMonth() / 3 + 1}`;
    if (type === 'yillik') return String(y);
    return `${y}-${p2(s.getMonth() + 1)}-${p2(s.getDate())}`;
  }
  function label(type, d) {
    const s = start(type, d), y = s.getFullYear(), sh = (x) => `${x.getDate()} ${AY[x.getMonth()].slice(0, 3)}`;
    if (type === 'haftalik') { const e = shift(type, s, 1); e.setDate(e.getDate() - 1); return `${sh(s)} – ${sh(e)} ${e.getFullYear()}`; }
    if (type === 'aylik') return `${AY[s.getMonth()]} ${y}`;
    if (type === 'uc_aylik') return `${AY[s.getMonth()].slice(0, 3)} – ${AY[s.getMonth() + 2].slice(0, 3)} ${y}`;
    if (type === 'yillik') return String(y);
    return `${sh(s)} ${y}`;
  }
  // Aralığa giren dönemlerin başlangıçları
  function range(type, from, to) {
    const out = [];
    for (let s = start(type, from); s <= to; s = shift(type, s, 1)) out.push(s);
    return out;
  }
  globalThis.Period = { NAMES, start, shift, key, label, range };
})();
