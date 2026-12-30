// Günlük hatırlatma: neyin söyleneceğine kayıtlardan karar verir
import '../public/period.js';
const { Period } = globalThis;

// Türkiye saatine göre gün ve saat; Worker'ın kendi saati UTC'dir
export function trNow(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(ms).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), date: new Date(Number(p.year), Number(p.month) - 1, Number(p.day)) };
}
const dayOf = (s) => trNow(Date.parse(s)).day;
const diff = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
// Dönemin bitmesine kaç gün kala hatırlatılır
const LEAD = { gunluk: 1, haftalik: 4, aylik: 5, uc_aylik: 10, yillik: 15 };

export function build(d, t, weekend) {
  const out = [], n = (k, one) => (k ? out.push(`${k} ${one}`) : 0);
  const open = d.tasks.filter((x) => x.status !== 'bitti' && x.due);
  n(d.tasks.filter((x) => x.status !== 'bitti' && x.priority === 'yuksek').length, 'acil iş bekliyor');
  n(open.filter((x) => x.due < t.day).length, 'iş gecikti');
  n(open.filter((x) => x.due === t.day).length, 'işin son günü bugün');
  n(open.filter((x) => diff(x.due, t.day) === 1).length, 'işin son günü yarın');
  let ck = 0;
  for (const l of d.lists) {
    const end = Period.shift(l.period, t.date, 1), left = Math.round((end - t.date) / 864e5);
    if (left > (LEAD[l.period] ?? 1)) continue;
    const key = Period.key(l.period, t.date);
    ck += d.items.filter((i) => i.list_id === l.id && !d.checks.some((c) => c.item_id === i.id && c.period_key === key)).length;
  }
  n(ck, 'checklist maddesi bekliyor');
  let pr = 0;
  for (const p of d.procs) {
    if (!p.period_months) continue;
    if (!p.last) { pr++; continue; }
    const [y, m, g] = dayOf(p.last).split('-').map(Number), nx = new Date(y, m - 1 + Number(p.period_months), 1);
    nx.setDate(Math.min(g, new Date(nx.getFullYear(), nx.getMonth() + 1, 0).getDate()));
    if (nx <= t.date) pr++;
  }
  n(pr, 'prosedürün kontrol zamanı geldi');
  // Bitişler her gün değil, belirli eşiklerde söylenir; hafta sonu kapalıysa pazartesi telafi edilir
  const gap = !weekend && t.date.getDay() === 1 ? 2 : 0;
  for (const e of d.ends) {
    const left = diff(e.d, t.day);
    if (left < -gap || ![30, 14, 7, 1, 0].some((k) => left <= k && left >= k - gap)) continue;
    if (out.length < 7) out.push(`${e.n}: ${left < 0 ? 'süresi doldu' : left ? `bitişine ${left} gün` : 'bugün bitiyor'}`);
  }
  if (t.hour >= 12 && !d.active.some((x) => dayOf(x) === t.day)) out.push('Bugün için iş kaydı girmediniz');
  return out;
}
