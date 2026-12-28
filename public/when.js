// Yazılan işten hatırlatma zamanını bulur: "yarın 14:30", "cuma saat 9'da", "28.12 10:00"
(function () {
  const p2 = (n) => String(n).padStart(2, '0');
  const DAYS = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi'];
  const L = '(?<![\\p{L}\\d])', R = "(?=$|[\\s,.;'’]|da|de|ta|te|ya|ye)";
  function when(text, now = new Date()) {
    const t = String(text).toLocaleLowerCase('tr');
    // Saat ancak "14:30", "saat 9", "saat 14.30" biçiminde kabul edilir; "12.50 TL" saat sayılmaz
    const m = t.match(new RegExp(`${L}saat\\s*(\\d{1,2})(?:[:.](\\d{2}))?(?!\\d)(\\s*buçuk)?`, 'u')) || t.match(/(?<![\d.:,])(\d{1,2}):(\d{2})(?![\d:])/);
    if (!m) return null;
    let h = Number(m[1]);
    const mi = m[2] ? Number(m[2]) : m[3] ? 30 : 0;
    if (h > 23 || mi > 59) return null;
    if (h >= 1 && h <= 11 && new RegExp(`${L}(akşam|öğleden sonra|gece)`, 'u').test(t)) h += 12;
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, mi);
    const dm = t.match(/(?<![\d.])(\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?(?![\d:])/), wd = t.match(new RegExp(`${L}(pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)${R}`, 'u'));
    const has = (w) => new RegExp(`${L}${w}${R}`, 'u').test(t);
    if (has('öbür gün') || has('ertesi gün')) d.setDate(d.getDate() + 2);
    else if (has('yarın')) d.setDate(d.getDate() + 1);
    else if (dm && m[0].indexOf(dm[0]) < 0 && Number(dm[2]) >= 1 && Number(dm[2]) <= 12 && Number(dm[1]) >= 1 && Number(dm[1]) <= 31) {
      d.setFullYear(dm[3] ? Number(dm[3]) : now.getFullYear(), Number(dm[2]) - 1, Number(dm[1]));
      if (!dm[3] && d < now) d.setFullYear(d.getFullYear() + 1);
    } else if (wd) {
      let n = (DAYS.indexOf(wd[1]) - now.getDay() + 7) % 7;
      if (!n && d <= now) n = 7;
      d.setDate(d.getDate() + n);
    } else if (!has('bugün') && d <= now) d.setDate(d.getDate() + 1);
    return d > now ? d : null;
  }
  globalThis.when = when;
})();
