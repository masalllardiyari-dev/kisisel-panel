// Arama ortak kuralları: Türkçe harf ve büyük/küçük farkı gözetmez, "tutanak" "tutanağı"nı da bulur
(function () {
  const M = { İ: 'i', I: 'i', ı: 'i', Ş: 's', ş: 's', Ğ: 'g', ğ: 'g', Ü: 'u', ü: 'u', Ö: 'o', ö: 'o', Ç: 'c', ç: 'c', Â: 'a', â: 'a', Î: 'i', î: 'i', Û: 'u', û: 'u' };
  // Uzunluğu değiştirmez; böylece bulunan yer özgün metinde de aynıdır
  const fold = (s) => String(s ?? '').normalize('NFC').replace(/[İIıŞşĞğÜüÖöÇçÂâÎîÛû]/g, (c) => M[c]).toLowerCase();
  const tokens = (q) => [...new Set(fold(q).split(/[^\p{L}\p{N}.@_-]+/u).map((x) => x.replace(/^[.\-_]+|[.\-_]+$/g, '')).filter((x) => x.length > 1))].slice(0, 8);
  const SOFT = { k: 'g', p: 'b', t: 'd' };
  const variants = (t) => { const l = t.at(-1); return t.length > 3 && SOFT[l] ? [t, t.slice(0, -1) + SOFT[l]] : [t]; };
  function snippet(text, norm, terms, size) {
    let at = -1;
    for (const t of terms) for (const v of variants(t)) { const i = norm.indexOf(v); if (i >= 0 && (at < 0 || i < at)) at = i; }
    const a = Math.max(0, (at < 0 ? 0 : at) - Math.floor(size / 3)), b = Math.min(text.length, a + size);
    return (a ? '… ' : '') + text.slice(a, b).replace(/\s+/g, ' ').trim() + (b < text.length ? ' …' : '');
  }
  globalThis.Search = { fold, tokens, variants, snippet };
})();
