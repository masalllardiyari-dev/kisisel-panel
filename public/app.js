(function () {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICON = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', todo: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  done: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.3l2.4 2.4 4.6-5"/>', list: '<path d="M4 6.5l1.5 1.5L8 5M4 13l1.5 1.5L8 11.5M4 19.5L5.500 21 8 18M12 6.500h8M12 13h8M12 19.500h8"/>',
  doc: '<path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h5"/>', cart: '<path d="M3 4h2.500l2 11h10l2-8H6.500"/><circle cx="9" cy="19.500" r="1.300"/><circle cx="16" cy="19.500" r="1.300"/>',
  folder: '<path d="M3 6h6l2 2.500h10V19H3z"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  report: '<path d="M4 20V4M4 20h16M8.500 16v-4M13 16V7M17.500 16v-6"/>', plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  edit: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', left: '<path d="M14.500 6l-6 6 6 6"/>', right: '<path d="M9.500 6l6 6-6 6"/>',
  up: '<path d="M6 14.500l6-6 6 6"/>', down: '<path d="M6 9.500l6 6 6-6"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>', moon: '<path d="M20 14.500A8.500 8.500 0 019.500 4 8.500 8.500 0 1020 14.500z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', clip: '<path d="M19 11.500l-7.500 7.500a4.500 4.500 0 01-6.400-6.400L13 4.800a3 3 0 014.200 4.200l-7.700 7.700a1.500 1.500 0 01-2.100-2.100L14 8"/>',
  note: '<path d="M4 5h16v11h-9l-4 4v-4H4z"/>', star: '<path d="M12 4l2.500 5.200 5.700.7-4.200 3.900 1.100 5.600L12 16.600l-5.100 2.800L8 13.800 3.800 9.900l5.700-.7z"/>', mic: '<path d="M12 4a2.800 2.800 0 012.800 2.800v4.400a2.800 2.800 0 01-5.600 0V6.800A2.800 2.800 0 0112 4zM6.500 11a5.500 5.500 0 0011 0M12 16.500V20"/>', stop: '<rect x="7" y="7" width="10" height="10" rx="1.500"/>', app: '<rect x="3.500" y="4.500" width="17" height="12" rx="1.500"/><path d="M8.500 20h7M12 16.500V20"/>', firm: '<path d="M4 20V5h9v15M13 10h7v10M3 20h18M7 9h3M7 12.500h3M7 16h3M16 13.500h1.500M16 16.500h1.500"/>', copy: '<rect x="8.500" y="8.500" width="11" height="11" rx="1.500"/><path d="M15.500 8.500v-4h-11v11h4"/>', bell: '<path d="M6 16.500V11a6 6 0 0112 0v5.500l1.500 2h-15zM10 20.500h4"/>', search: '<circle cx="10.800" cy="10.800" r="6.300"/><path d="M15.500 15.500L20.500 20.500"/>', flag: '<path d="M6 21V4M6 5h11l-2.500 4 2.500 4H6"/>', spark: '<path d="M11 4l1.800 5.200L18 11l-5.200 1.800L11 18l-1.800-5.200L4 11l5.200-1.800zM19 16v4M17 18h4"/>', out: '<path d="M10 4H5v16h5M10 12h10M16 8l4 4-4 4"/>',
};
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

let S = null;            // sunucudaki tüm veriler
const F = {};            // sayfa filtreleri
const offs = {};         // checklist dönem kaydırmaları
const APRI = { yuksek: ['Yüksek', 'r'], normal: ['Normal', ''], dusuk: ['Düşük', 'b'] }; // analiz önceliği
const PRI = { yuksek: ['Acil', 'r'], normal: ['Normal', ''], dusuk: ['Düşük', 'b'] };
const TST = { yapilacak: 'Yapılacak', devam: 'Devam ediyor', bitti: 'Bitti' };
const OST = { talep: ['Talep edildi', 'a'], siparis: ['Sipariş verildi', 'b'], teslim: ['Teslim alındı', 'g'], iptal: ['İptal', 'r'] };
const FST = { topla: ['Teklif toplanıyor', 'a'], deger: ['Değerlendiriliyor', 'b'], onay: ['Onay bekliyor', 'a'], alindi: ['Satın alındı', 'g'], iptal: ['İptal', 'r'] };
const CUR = { TRY: '₺', USD: '$', EUR: '€', GBP: '£' };
const VAT = { haric: 'KDV hariç', dahil: 'KDV dahil' };
const pick = (o) => Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]);
const tag = (map, k) => (map[k] ? `<span class="tag ${map[k][1]}">${map[k][0]}</span>` : '');

// ---------- Tarih / sayı ----------
const p2 = (n) => String(n).padStart(2, '0');
const isoDay = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const isoLocal = (d) => `${isoDay(d)}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
const asDate = (s) => (s && s.length === 10 ? new Date(s + 'T00:00') : new Date(s));
const fd = (s) => (s ? asDate(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const ft = (s) => new Date(s).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
const money = (a, c) => (a == null ? '' : `${Number(a).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${CUR[c] || c || '₺'}`);
function parseMoney(s) {
  s = String(s).replace(/[\s₺$€£]/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  if (!/^\d+(\.\d+)?$/.test(s)) throw new Error('Tutarı sayı olarak yazın. Örnek: 12.500,50');
  return Number(s);
}
const cat = (id) => S.categories.find((c) => c.id === id)?.name || '';
const cats = (type) => S.categories.filter((c) => c.type === type).sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name, 'tr'));
const by = (k, dir = 1) => (a, b) => (String(a[k] ?? '') < String(b[k] ?? '') ? -dir : String(a[k] ?? '') > String(b[k] ?? '') ? dir : 0);
const find = (t, id) => S[t].find((r) => r.id === id);
const low = (s) => String(s ?? '').toLocaleLowerCase('tr');

// ---------- Sunucu ----------
async function api(path, method = 'GET', body, headers = {}) {
  let r;
  try {
    const raw = body instanceof Blob;
    r = await fetch('/api/' + path, {
      method, credentials: 'same-origin',
      headers: { 'x-panel': '1', ...(body && !raw ? { 'content-type': 'application/json' } : {}), ...headers },
      body: raw ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch { throw new Error('Bağlantı kurulamadı. İnternetinizi kontrol edin.'); }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && S) { S = null; boot(); }
  if (!r.ok) throw new Error(d.error || 'Bir hata oluştu.');
  return d;
}
// Silinen kayıt hemen gizlenir, 6 saniye içinde geri alınabilir; sonra sunucudan silinir
let trash = null;
const hideTrash = () => { if (trash) S[trash.table] = S[trash.table].filter((x) => !trash.ids.has(x.id)); };
async function flushTrash(leaving) {
  const t = trash;
  if (!t) return;
  trash = null; clearTimeout(t.timer);
  const ids = [...t.ids], bulk = t.table === 'procedures' && ids.length > 1;
  const url = bulk ? 'bulk-delete' : `t/${t.table}/${ids[0]}`;
  if (leaving) { fetch('/api/' + url, { method: bulk ? 'POST' : 'DELETE', keepalive: true, credentials: 'same-origin', headers: { 'x-panel': '1', 'content-type': 'application/json' }, body: bulk ? JSON.stringify({ ids }) : undefined }); return; }
  try { await api(url, bulk ? 'POST' : 'DELETE', bulk ? { ids } : undefined); } catch (e) { toast(`Silinemedi. ${e.message}`, true); await reload().catch(() => {}); render(); }
}
async function softDel(table, ids) {
  const before = trash;
  if (before) await flushTrash();
  trash = { table, ids: new Set(ids), timer: setTimeout(() => flushTrash(), 6000) };
  hideTrash(); render();
  const t = $('#toast');
  t.innerHTML = `<span>${ids.length > 1 ? `${ids.length} kayıt silindi` : 'Silindi'}</span><button data-act="undo">Geri al</button>`;
  t.className = 'on act'; clearTimeout(tt); tt = setTimeout(() => { t.className = ''; }, 5800);
}
// Yayın sırasında sunucu kısa süre eski yanıt verebilir: birkaç kez yeniden sorulur, olmazsa eksik listeler boş sayılır
const NEED = ['categories', 'tasks', 'cl_lists', 'cl_items', 'cl_checks', 'procedures', 'procedure_checks', 'evidence', 'drafts', 'programs', 'firms', 'firm_docs', 'orders', 'folders', 'offers', 'files', 'reports', 'analyses'];
let oldServer = false;
const reload = async () => {
  await flushDraft();
  let x = await api('all');
  for (let i = 0; i < 3 && !oldServer && NEED.some((k) => !Array.isArray(x[k])); i++) { await new Promise((ok) => setTimeout(ok, 1500)); x = await api('all'); }
  oldServer = NEED.some((k) => !Array.isArray(x[k]));
  NEED.forEach((k) => { if (!Array.isArray(x[k])) x[k] = []; });
  x.push ||= null; x.scan ||= { on: false, list: [] };
  if (oldServer) setTimeout(() => toast('Panel güncelleniyor. Birkaç dakika sonra kapatıp yeniden açın.', true), 300);
  S = x; hideTrash();
};
async function refresh() { await reload(); render(); scanLoop(); }
// Kategorisi seçilmeyen kaydı arka planda yapay zekâya sınıflandırtır
const pending = new Set();
const noCat = (r) => !r.category_id && !r.kind; // türü belli dokümanlar ayrıca kategori istemez
const AIT = ['tasks', 'procedures', 'orders', 'folders'];
async function aiCat(table, id, fix = false) {
  if (!S?.ai) return;
  pending.add(id); render();
  try { await api('ai/entry', 'POST', { table, id, fix }); await reload(); } catch { /* kayıt olduğu gibi kalır, kategori Ayarlar'dan yeniden denenir */ } finally { pending.delete(id); if (S) render(); }
}
async function run(fn, ok) {
  try { await fn(); const m = typeof ok === 'function' ? ok() : ok; if (m) toast(m); } catch (e) { toast(e.message, true); }
}
let tt;
function toast(m, bad) {
  const t = $('#toast');
  t.textContent = m; t.className = 'on' + (bad ? ' bad' : '');
  clearTimeout(tt); tt = setTimeout(() => { t.className = ''; }, bad ? 4500 : 2200);
}
async function derive(pass, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(salt.match(/../g), (x) => parseInt(x, 16)), iterations: 600000 }, k, 256);
  return hex(new Uint8Array(b));
}
const hex = (a) => [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
const newSalt = () => hex(crypto.getRandomValues(new Uint8Array(16)));

// ---------- Form penceresi ----------
const dlg = $('#dlg');
function field(f, v) {
  const val = v ?? f.def ?? '';
  const a = `name="${f.k}" ${f.req ? 'required' : ''}`;
  let inp;
  if (f.t === 'file') inp = `<input type="file" ${a} multiple accept="${ACC}">`;
  else if (f.t === 'area') inp = `<textarea ${a}>${esc(val)}</textarea>`;
  else if (f.t === 'sel') inp = `<select ${a}>${f.req ? '' : `<option value="">${f.none || 'Seçilmedi'}</option>`}${f.opts.map(([k, l]) => `<option value="${esc(k)}" ${String(k) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  else if (f.t === 'money') inp = `<input ${a} inputmode="decimal" placeholder="0,00" value="${v == null ? '' : esc(Number(v).toLocaleString('tr-TR', { maximumFractionDigits: 2 }))}">`;
  else if (f.t === 'dt') inp = `<input type="datetime-local" ${a} value="${val ? isoLocal(new Date(val)) : ''}">`;
  else inp = `<input type="${f.t || 'text'}" ${a} value="${esc(val)}" ${f.t === 'password' ? 'minlength="8" autocomplete="' + (f.ac || 'new-password') + '"' : 'autocomplete="off"'}>`;
  return `<label class="f ${f.w ? 'w' : ''}">${f.l}${f.req ? '' : ' <span class="o">(isteğe bağlı)</span>'}${inp}</label>`;
}
function form({ title, fields, row = {}, save, del, hint = '', after = '', ok = 'Kaydedildi', btn = 'Kaydet' }) {
  dlg.innerHTML = `<form><div class="dh"><h2>${esc(title)}</h2><button type="button" class="ib s" data-close aria-label="Kapat">${ic('x')}</button></div>
    <div class="db"><div class="err" role="alert"></div>${hint}${after}<div class="fgrid">${fields.map((f) => field(f, row[f.k])).join('')}</div></div>
    <div class="df">${del ? '<button type="button" class="btn d" data-del>Sil</button>' : ''}<button type="button" class="btn" data-close>Vazgeç</button><button class="btn p">${btn}</button></div></form>`;
  const el = $('form', dlg), err = $('.err', dlg), sub = $('.btn.p', dlg);
  el.onsubmit = async (e) => {
    e.preventDefault();
    if (sub.disabled) return;
    sub.disabled = true; err.textContent = '';
    try {
      const out = {};
      for (const f of fields) {
        const v = el.elements[f.k].value;
        if (f.t === 'file') { out[f.k] = [...el.elements[f.k].files]; continue; }
        out[f.k] = f.t === 'money' ? parseMoney(v) : f.t === 'dt' ? (v ? new Date(v).toISOString() : null) : f.num ? Number(v) || null : v;
      }
      await save(out);
      dlg.close(); if (ok) toast(ok);
    } catch (x) { err.textContent = x.message; err.scrollIntoView({ block: 'nearest' }); } finally { sub.disabled = false; }
  };
  dlg.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => dlg.close(); });
  if (del) $('[data-del]', dlg).onclick = del;
  if ($('[data-split]', dlg)) $('[data-split]', dlg).onclick = (e) => splitTask(row.id, e.currentTarget);
  if ($('[data-raw]', dlg)) $('[data-raw]', dlg).onclick = () => {
    const o = JSON.parse(row.raw);
    el.elements.title.value = o.title; el.elements.description.value = o.description || ''; $('.hint', dlg).remove();
  };
  if (!dlg.open) dlg.showModal();
  const first = el.elements[fields[0]?.k];
  if (first && matchMedia('(min-width:1121px)').matches) first.focus();
}
function confirmBox(title, text, fn, btn = 'Sil') {
  dlg.innerHTML = `<form><div class="dh"><h2>${esc(title)}</h2></div><div class="db"><p class="mute">${esc(text)}</p></div>
    <div class="df"><button type="button" class="btn" data-close autofocus>Vazgeç</button><button class="btn d">${btn}</button></div></form>`;
  $('[data-close]', dlg).onclick = () => dlg.close();
  $('form', dlg).onsubmit = (e) => { e.preventDefault(); dlg.close(); run(fn, btn === 'Sil' ? 'Silindi' : ''); };
  if (!dlg.open) dlg.showModal();
}
// Dosyaları bir kayda yükler; kayıt durur, yüklenemeyen dosyanın adı söylenir
const MAXF = 20 * 1024 * 1024;
const tooBig = (fs) => { const b = fs.find((f) => f.size > MAXF); if (b) throw new Error(`${b.name} 20 MB sınırını aşıyor.`); };
async function sendFiles(owner, id, fs) {
  const bad = [];
  for (const [i, f] of fs.entries()) {
    toast(fs.length > 1 ? `Dosya yükleniyor ${i + 1}/${fs.length}` : 'Dosya yükleniyor');
    try { await api(`files?owner=${owner}&id=${id}`, 'POST', f, { 'content-type': f.type || 'application/octet-stream', 'x-file-name': encodeURIComponent(f.name) }); } catch (e) { bad.push(`${f.name}: ${e.message}`); }
  }
  if (bad.length) setTimeout(() => toast(`Kayıt eklendi ama dosya yüklenemedi. ${bad[0]}`, true), 2400);
}
// Tablo satırı için ekle/düzenle formu
function crud(table, id, title, fields, delText, extra = {}, after) {
  const row = id ? find(table, id) : extra.row || {};
  let raw = null;
  try { raw = JSON.parse(row.raw || 'null'); } catch { /* yok say */ }
  form({
    hint: raw ? `<div class="hint"><p>Yapay zekâ yazımı düzeltti. Sizin yazdığınız: “${esc([raw.title, raw.description].filter(Boolean).join(' / '))}”</p><button type="button" class="btn sm" data-raw>Benim yazdığımı kullan</button></div>` : '',
    after: (table === 'tasks' && id ? '<button type="button" class="btn sm splitb" data-split>Bu kayıtta birden fazla iş var, ayır</button>' : '') + (id && ['tasks', 'orders'].includes(table) && hasFile(table, id) ? `<div style="margin:-2px 0 14px">${fileBox(table, id, false)}</div>` : ''),
    title: id ? `${title} düzenle` : `Yeni ${title.toLocaleLowerCase('tr')}`, fields, row,
    save: async ({ files = [], ...d }) => {
      tooBig(files);
      if (table === 'tasks' && id) d.raw = null;
      if (AIT.includes(table)) d.ai = d.category_id && row.ai && row.category_id === d.category_id ? 1 : 0;
      const r = await api(`t/${table}${id ? '/' + id : ''}`, id ? 'PUT' : 'POST', { ...(id ? {} : extra.fixed), ...(extra.map ? extra.map(d) : d) });
      if (files.length) await sendFiles(table, r.id, files);
      if (extra.saved) await extra.saved(r);
      await reload();
      if (after && !id) after(r.id);
      render();
      if (AIT.includes(table) && !d.category_id && !(table === 'procedures' && d.kind)) aiCat(table, r.id);
    },
    del: id && (() => confirmBox(`Bu kaydı silmek istiyor musunuz?`, delText || 'Bu işlem geri alınamaz.', async () => {
      await api(`t/${table}/${id}`, 'DELETE'); await reload();
      if (table === 'folders') location.hash = '#/teklifler';
      if (table === 'procedures') location.hash = '#/prosedurler';
      if (table === 'programs') location.hash = '#/programlar';
      if (table === 'firms') location.hash = '#/firmalar';
      render();
    })),
  });
}
const catF = (type) => ({ k: 'category_id', l: 'Kategori', t: 'sel', none: S.ai ? 'Yapay zekâ seçsin' : 'Seçilmedi', opts: cats(type).map((c) => [c.id, c.name]) });

const KINDS = ['Prosedür', 'Talimat', 'Form', 'Politika', 'Yönerge', 'Plan', 'Süreç Akış Diyagramı', 'Görev Yetki ve Sorumluluk', 'Organizasyon Şeması', 'Yardımcı Doküman'];
const DST = { taslak: ['Taslak', 'a'], kontrol: ['Kontrol edildi', 'b'], dosya: ['Dosyalandı', 'g'] };
// Geçmiş saate hatırlatma kurulmaz; son tarih boşsa hatırlatma günü olur
function remindFix(d, old) {
  if (!d.remind_at) return { remind_at: null };
  if (d.remind_at !== old?.remind_at && d.status !== 'bitti' && new Date(d.remind_at) <= new Date()) throw new Error('Hatırlatma saati geçmişte kalıyor.');
  return { due: d.due || isoDay(new Date(d.remind_at)) };
}
const atText = (x) => { const d = new Date(x), k = isoDay(d), t = new Date(); if (k === isoDay(t)) return `bugün ${ft(x)}`; t.setDate(t.getDate() + 1); return `${k === isoDay(t) ? 'yarın' : fd(x)} ${ft(x)}`; };
// Saatli hatırlatma kuruldu ama hiçbir cihazda bildirim açık değilse söyler
function pushHint() { if (S.push && !S.push.subs.length) setTimeout(() => toast('Hatırlatmanın gelmesi için Ayarlar > Bildirim bölümünden bildirimleri açın.', true), 2300); }
const FORMS = {
  prog: (id) => crud('programs', id, 'Program', [
    { k: 'name', l: 'Program adı', req: 1, w: 1 }, { k: 'url', l: 'Yönetim adresi', t: 'url', w: 1 }, { k: 'account', l: 'Giriş yapılan hesap' }, { k: 'secret_place', l: 'Şifre nerede saklanıyor' },
    { k: 'license', l: 'Lisans türü' }, { k: 'seats', l: 'Lisans adedi' }, { k: 'expires', l: 'Lisans bitişi', t: 'date' }, { k: 'owner', l: 'Sorumlu kişi' },
    { k: 'vendor', l: 'Satın alınan firma' }, { k: 'support', l: 'Destek: telefon veya e-posta' }, { k: 'note', l: 'Not', t: 'area', w: 1 },
  ], 'Programın bilgileri, iş akışları ve ekli dosyaları kalıcı olarak silinir.', { map: (d) => { noSecret(...Object.values(d)); return d; } }, (nid) => { location.hash = '#/programlar/' + nid; }),
  firm: (id) => crud('firms', id, 'Firma', [
    { k: 'name', l: 'Firma adı', req: 1, w: 1 }, { k: 'contact', l: 'İlgili kişi' }, { k: 'phone', l: 'Telefon', t: 'tel' }, { k: 'email', l: 'E-posta', t: 'email' }, { k: 'note', l: 'Not', t: 'area', w: 1 },
  ], 'Firmanın tüm belgeleri ve dosyaları da kalıcı olarak silinir.', {}, (nid) => { location.hash = '#/firmalar/' + nid; }),
  task: (id, preset) => crud('tasks', id, 'İş', [
    { k: 'title', l: 'İş', t: 'area', req: 1, w: 1 }, { k: 'description', l: 'Açıklama', t: 'area', w: 1 }, { k: 'files', l: 'Dosya veya fotoğraf ekle', t: 'file', w: 1 },
    catF('tasks'), { k: 'priority', l: 'Aciliyet', t: 'sel', req: 1, def: 'normal', opts: pick(PRI) },
    { k: 'remind_at', l: 'Hatırlatma günü ve saati', t: 'dt' }, { k: 'due', l: 'Son tarih', t: 'date' }, { k: 'status', l: 'Durum', t: 'sel', req: 1, def: 'yapilacak', opts: pick(TST) },
    ...((id && find('tasks', id).status === 'bitti') ? [{ k: 'done_at', l: 'Yapıldığı zaman', t: 'dt', req: 1 }] : []),
  ], 'İş ve ekli dosyaları kalıcı olarak silinir.', { row: preset, saved: () => { if ($('dialog [name=remind_at]')?.value) pushHint(); }, map: (d) => ({ ...d, ...remindFix(d, find('tasks', id)), title: d.title.replace(/\s+/g, ' ').trim(), done_at: d.status === 'bitti' ? d.done_at || find('tasks', id)?.done_at || new Date().toISOString() : null }) }),
  proc: (id) => crud('procedures', id, 'Doküman', [
    { k: 'name', l: 'Doküman adı', t: 'area', req: 1, w: 1 }, { k: 'code', l: 'Doküman kodu' }, { k: 'kind', l: 'Türü', t: 'sel', opts: [...new Set([...KINDS, ...S.procedures.map((p) => p.kind).filter(Boolean)])].map((k) => [k, k]) },
    { k: 'period_months', l: 'Kontrol sıklığı', t: 'sel', num: 1, opts: [[1, 'Her ay'], [3, '3 ayda bir'], [6, '6 ayda bir'], [12, 'Yılda bir'], [24, '2 yılda bir']] },
    { k: 'rev', l: 'Revizyon no' }, { k: 'published', l: 'Yayımlanma tarihi', t: 'date' }, { k: 'revised', l: 'Revizyon tarihi', t: 'date' }, { k: 'scope', l: 'Kapsamı' }, catF('procedures'),
    { k: 'link', l: 'Bağlantı', t: 'url' }, { k: 'description', l: 'Not', t: 'area', w: 1 },
  ], 'Doküman, kontrol geçmişi ve ekli dosyaları kalıcı olarak silinir.'),
  draft: (id) => {
    const row = id ? find('drafts', id) : {};
    form({
      title: id ? 'Taslak bilgileri' : 'Yeni prosedür yaz', row, btn: id ? 'Kaydet' : S.ai ? 'Oluştur ve yazdır' : 'Oluştur', ok: id ? 'Kaydedildi' : 'Taslak oluşturuldu',
      fields: [{ k: 'name', l: 'Doküman adı', req: 1, w: 1 }, { k: 'kind', l: 'Türü', t: 'sel', req: 1, def: 'Prosedür', w: 1, opts: KINDS.map((k) => [k, k]) },
        ...(id ? [] : [{ k: 'heads', l: 'Ana başlıklar, her satıra bir tane', t: 'area', req: 1, w: 1, def: 'Amaç\nKapsam\nTanımlar\nSorumluluklar\nUygulama\nKayıtlar\nİlgili Dokümanlar' }]),
        { k: 'notes', l: 'Bilmesi gerekenler: kim yapıyor, ne sıklıkta, hangi sistem', t: 'area', w: 1 }],
      save: async (d) => {
        const { heads, ...x } = d;
        if (heads !== undefined) {
          const l = heads.split('\n').map((h) => h.replace(/^\s*(\d+[.)]|[-•*])\s*/, '').trim()).filter(Boolean).slice(0, 40);
          if (!l.length) throw new Error('En az bir başlık yazın.');
          Object.assign(x, { sections: JSON.stringify(l.map((h) => ({ h, t: '' }))), status: 'taslak' });
        }
        const g = await api('t/drafts' + (id ? '/' + id : ''), id ? 'PUT' : 'POST', x);
        await reload();
        if (id) render(); else { location.hash = '#/prosedurler/' + g.id; if (S.ai) setTimeout(() => writeDraft(g.id), 60); }
      },
      del: id && (() => confirmBox('Bu taslağı silmek istiyor musunuz?', 'Yazılan metin kalıcı olarak silinir. Dosyaladığınız doküman etkilenmez.', async () => { D = null; await api('t/drafts/' + id, 'DELETE'); await reload(); location.hash = '#/prosedurler'; render(); })),
    });
  },
  order: (id, preset, saved) => crud('orders', id, 'Sipariş', [
    { k: 'product', l: 'Ürün / hizmet', req: 1, w: 1 }, { k: 'reason', l: 'Gerekçe', t: 'area', w: 1 }, { k: 'files', l: 'Dosya veya fotoğraf ekle', t: 'file', w: 1 },
    { k: 'quantity', l: 'Adet / miktar' }, { k: 'supplier', l: 'Firma' }, { k: 'amount', l: 'Tutar', t: 'money' },
    { k: 'currency', l: 'Para birimi', t: 'sel', req: 1, def: 'TRY', opts: pick({ TRY: 'TL', USD: 'Dolar', EUR: 'Euro', GBP: 'Sterlin' }) },
    { k: 'order_date', l: 'Tarih', t: 'date', def: isoDay() }, { k: 'status', l: 'Durum', t: 'sel', req: 1, def: 'talep', opts: pick(OST) },
    catF('orders'), { k: 'note', l: 'Not' },
  ], 'Sipariş ve ekli dosyaları kalıcı olarak silinir.', { row: preset, fixed: preset?.folder_id ? { folder_id: preset.folder_id } : {}, saved }),
  folder: (id) => crud('folders', id, 'Teklif klasörü', [
    { k: 'name', l: 'Ürün / iş adı', req: 1, w: 1 }, { k: 'stage', l: 'Aşama', t: 'sel', req: 1, def: 'topla', opts: pick(FST) }, catF('folders'),
    { k: 'purpose', l: 'Teklifin amacı', t: 'area', w: 1 }, { k: 'destination', l: 'Nereye alınıyor' }, { k: 'reason', l: 'Neden alınıyor' },
    { k: 'note', l: 'Son durum / not', t: 'area', w: 1 },
  ], 'Klasördeki tüm teklifler ve dosyalar da kalıcı olarak silinir.', {}, (nid) => { location.hash = '#/teklifler/' + nid; }),
  offer: (id, fid) => crud('offers', id, 'Teklif', [
    { k: 'company', l: 'Firma', req: 1, w: 1 }, { k: 'amount', l: 'Tutar', t: 'money' },
    { k: 'currency', l: 'Para birimi', t: 'sel', req: 1, def: 'TRY', opts: pick({ TRY: 'TL', USD: 'Dolar', EUR: 'Euro', GBP: 'Sterlin' }) },
    { k: 'vat', l: 'KDV', t: 'sel', opts: pick(VAT) }, { k: 'offer_date', l: 'Teklif tarihi', t: 'date', def: isoDay() },
    { k: 'valid_until', l: 'Geçerlilik', t: 'date' }, { k: 'note', l: 'Not', t: 'area', w: 1 },
  ], 'Teklif ve ekli dosyaları kalıcı olarak silinir.', { fixed: { folder_id: fid } }),
  list: (id) => crud('cl_lists', id, 'Liste', [
    { k: 'name', l: 'Liste adı', req: 1, w: 1 },
    ...(id ? [] : [{ k: 'period', l: 'Ne sıklıkta kontrol edilecek', t: 'sel', req: 1, def: 'aylik', opts: pick(Period.NAMES), w: 1 }]),
    { k: 'description', l: 'Açıklama', w: 1 },
  ], 'Liste kapanır. Daha önce yaptığınız kontroller raporlarda görünmeye devam eder.', { fixed: { sort: S.cl_lists.length } }),
  item: (id) => crud('cl_items', id, 'Madde', [{ k: 'text', l: 'Kontrol maddesi', req: 1, w: 1 }], 'Geçmiş kontroller raporlarda görünmeye devam eder.'),
  cat: (id) => crud('categories', id, 'Kategori', [{ k: 'name', l: 'Kategori adı', req: 1, w: 1 }], 'Bu kategorideki kayıtlar silinmez, kategorisiz kalır.'),
};

// ---------- Dosyalar ----------
const ACC = '.pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.zip,image/*';
const clip = (owner, id) => `<label class="ib s clipl" title="Dosya ekle">${ic('clip')}<input type="file" multiple data-up="${owner}" data-id="${id}" aria-label="Dosya ekle" accept="${ACC}"></label>`;
const hasFile = (owner, id) => S.files.some((f) => f.owner === owner && f.owner_id === id);
const fileBox = (owner, id, add = true) => `<div class="files">${S.files.filter((f) => f.owner === owner && f.owner_id === id).sort(by('created_at')).map((f) =>
  `<span class="file"><a href="/api/files/${f.id}" target="_blank" rel="noopener" title="${esc(f.name)}">${ic('doc')}<span>${esc(f.name)}</span></a><button data-act="delfile" data-id="${f.id}" aria-label="${esc(f.name)} dosyasını sil">${ic('x')}</button></span>`).join('')}
  ${add ? `<label class="addf">${ic('clip')}Dosya ekle<input type="file" multiple data-up="${owner}" data-id="${id}" aria-label="Dosya ekle" accept="${ACC}"></label>` : ''}</div>`;

// ---------- Sayfalar ----------
const head = (t, sub, acts = '') => `<div class="head"><div><h1>${t}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="acts">${acts}</div></div>`;
const addBtn = (act, l, extra = '') => `<button class="btn p" data-act="${act}" ${extra}>${ic('plus')}${l}</button>`;
const empty = (b, t, a = '') => `<div class="card empty"><b>${b}</b>${t}${a ? `<div>${a}</div>` : ''}</div>`;
const seg = (k, opts, cur) => `<div class="seg">${opts.map(([v, l]) => `<button data-act="filter" data-k="${k}" data-v="${v}" aria-pressed="${v === cur}">${l}</button>`).join('')}</div>`;
const catSel = (k, type) => (cats(type).length > 1 ? `<select data-f="${k}" aria-label="Kategori"><option value="">Kategoriler</option>${cats(type).map((c) => `<option value="${c.id}" ${F[k] === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>` : '');
const search = (k) => `<input class="search" type="search" data-f="${k}" placeholder="Ara" aria-label="Ara" value="${esc(F[k])}">`;
const hit = (q, ...v) => !q || v.some((x) => low(x).includes(low(q)));
const catTag = (r) => (pending.has(r.id) ? '<span class="tag">Düzenleniyor</span>' : cat(r.category_id) ? `<span class="tag" ${r.ai ? 'title="Yapay zekâ seçti, düzenleyerek değiştirebilirsiniz"' : ''}>${r.ai ? ic('spark') : ''}${esc(cat(r.category_id))}</span>` : '');
const canRec = () => S.ai && navigator.mediaDevices?.getUserMedia && window.MediaRecorder;
const MIC = `${ic('mic')}<span class="ml">Anlat</span>`;
const micBtn = () => (canRec() ? `<button type="button" class="btn mic" data-act="mic" aria-label="Sesle yaz" title="Sesle yaz">${MIC}</button>` : '');
const grow = (t) => { if (t?.tagName !== 'TEXTAREA') return; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 220) + 'px'; };
// Yazıda "acil" geçiyorsa iş acil sayılır; "acil durum planı", "acil servis" gibi adlar sayılmaz
const saysUrgent = (t) => /(?<!\p{L})(acil(?!\s+(durum|eylem|servis|çıkış|tıp|toplanma|aydınlatma|yardım|butonu|stop))(en|dir|se|i)?|acele|ivedi(likle)?)(?!\p{L})/u.test(String(t).toLocaleLowerCase('tr'));
let QP = 'normal';
// Hızlı girişte seçilen, henüz kaydedilmemiş dosyalar
let QF = [];
const qfHtml = () => QF.map((f, i) => `<span class="file"><span class="fn">${ic('clip')}<span>${esc(f.name)}</span></span><button type="button" data-act="qfx" data-i="${i}" aria-label="${esc(f.name)} dosyasını çıkar">${ic('x')}</button></span>`).join('');
const drawQF = () => { const e = $('#qf'); if (e) { e.innerHTML = qfHtml(); e.hidden = !QF.length; } };
// Tek satır hızlı giriş: Enter ile kaydeder, ayrıntı isteğe bağlı
const quickLine = (st) => `<form class="card quick" data-line="${st}"><div class="inl"><textarea class="line" rows="1" name="title" required maxlength="1500" autocomplete="off" enterkeyhint="done" placeholder="${st === 'bitti' ? 'Ne yaptın?' : 'Örn. yarın 14:30 servisi ara'}" aria-label="${st === 'bitti' ? 'Yaptığım iş' : 'Yapılacak iş'}"></textarea><label class="btn upb qclip" title="Dosya ekle">${ic('clip')}<input type="file" multiple data-qf="1" aria-label="Dosya ekle" accept="${ACC}"></label>${micBtn()}<button type="button" class="btn" data-act="qmore" aria-expanded="false">Ayrıntı</button><button class="btn p">${ic('plus')}Ekle</button></div>
  ${st === 'bitti' ? '' : `<div class="qp" role="group" aria-label="Aciliyet">${[['normal', 'Normal'], ['yuksek', 'Acil']].map(([k, l]) => `<button type="button" data-act="qprio" data-v="${k}" aria-pressed="${QP === k}">${k === 'yuksek' ? ic('flag') : ''}${l}</button>`).join('')}</div>`}
  <div class="files" id="qf" ${QF.length ? '' : 'hidden'}>${qfHtml()}</div>
  <div class="qd fgrid" hidden>${field({ k: 'description', l: 'Açıklama', t: 'area', w: 1 })}${st === 'bitti' ? field({ k: 'done_at', l: 'Ne zaman, boşsa şimdi', t: 'dt' }) : field({ k: 'remind_at', l: 'Hatırlat', t: 'dt' }) + field({ k: 'due', l: 'Son tarih', t: 'date' })}${field(catF('tasks'))}</div></form>`;
const eb = (act, id, l = 'Düzenle', icon = 'edit') => `<button class="ib s" data-act="${act}" data-id="${id}" aria-label="${l}" title="${l}">${ic(icon)}</button>`;

function taskRow(t, full = true) {
  const d = t.status === 'bitti', late = !d && t.due && t.due < isoDay();
  const meta = [!d && t.priority === 'yuksek' ? tag(PRI, 'yuksek') : '', catTag(t), d ? `<span>${full ? ft(t.done_at) : fd(t.done_at)}</span>` : '', !d && t.remind_at && !t.reminded ? `<span class="tag g">${ic('bell')}${atText(t.remind_at)}</span>` : '', t.due && !d && !(t.remind_at && !t.reminded && t.due === isoDay(new Date(t.remind_at))) ? `<span class="${late ? 'tag r' : ''}">${late ? 'Gecikti, ' : 'Son tarih '}${fd(t.due)}</span>` : '',
    t.postponed && !d ? `<span class="tag a">${t.postponed} kez ertelendi</span>` : '', (d ? t.priority === 'yuksek' : t.priority === 'dusuk') ? tag(PRI, t.priority) : '', t.status === 'devam' ? '<span class="tag b">Devam ediyor</span>' : ''].join('');
  return `<div class="row one" ${full ? `data-sw="tasks:${t.id}"` : ''}><button class="ck" role="checkbox" aria-checked="${d}" data-act="toggle" data-id="${t.id}" aria-label="${esc(t.title)}">${ic('check')}</button>
    <div class="t"><button class="ttl" data-act="task" data-id="${t.id}">${esc(t.title)}</button>${full && t.description ? `<div class="desc">${esc(t.description)}</div>` : ''}${meta ? `<div class="meta">${meta}</div>` : ''}${full && hasFile('tasks', t.id) ? fileBox('tasks', t.id, false) : ''}</div>${full ? `<div class="ra">${d ? '' : `<button class="ib s flag" data-act="prio" data-id="${t.id}" aria-pressed="${t.priority === 'yuksek'}" aria-label="Acil" title="${t.priority === 'yuksek' ? 'Normale çevir' : 'Acil yap'}">${ic('flag')}</button>`}${clip('tasks', t.id)}${eb('task', t.id)}</div>` : ''}</div>`;
}
// Uzun listeleri sayfalara böler
const PER = 20;
function paged(k, arr, draw) {
  const n = Math.max(1, Math.ceil(arr.length / PER)), c = Math.min(F['p_' + k] || 0, n - 1);
  const html = draw(arr.slice(c * PER, (c + 1) * PER));
  return n === 1 ? html : `${html}<nav class="pager" aria-label="Sayfalar"><button class="btn sm" data-act="pg" data-k="${k}" data-v="${c - 1}" ${c ? '' : 'disabled'}>${ic('left')}Önceki</button><span>${c * PER + 1}–${Math.min(arr.length, (c + 1) * PER)} / ${arr.length}</span><button class="btn sm" data-act="pg" data-k="${k}" data-v="${c + 1}" ${c < n - 1 ? '' : 'disabled'}>Sonraki${ic('right')}</button></nav>`;
}
const resetPages = () => Object.keys(F).forEach((k) => { if (k.startsWith('p_')) delete F[k]; });
// Dönem gezgini: önceki / sonraki / tarihe git
const nav = (type, d, act, jump) => {
  const last = Period.key(type, d) === Period.key(type, new Date());
  return `<div class="pn"><button class="ib s" data-act="${act}" data-v="-1" aria-label="Önceki">${ic('left')}</button><span>${type === 'gunluk' ? d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', weekday: 'short' }) : Period.label(type, d)}</span><button class="ib s" data-act="${act}" data-v="1" aria-label="Sonraki" ${last ? 'disabled' : ''}>${ic('right')}</button></div><input type="date" data-jump="${jump}" value="${isoDay(d)}" max="${isoDay()}" aria-label="Tarihe git">`;
};
const move1 = (type, cur, v) => { const n = Period.shift(type, cur ? asDate(cur) : new Date(), Number(v)); return isoDay(n > new Date() ? new Date() : n); };
const urgent = (t) => t.priority === 'yuksek';
const openTasks = () => S.tasks.filter((t) => t.status !== 'bitti').sort((a, b) => urgent(b) - urgent(a) || ((a.due || '9') < (b.due || '9') ? -1 : (a.due || '9') > (b.due || '9') ? 1 : 0));
const lists = () => S.cl_lists.filter((l) => !l.deleted_at).sort((a, b) => a.sort - b.sort || by('created_at')(a, b));
const items = (lid) => S.cl_items.filter((i) => i.list_id === lid && !i.deleted_at).sort((a, b) => a.sort - b.sort || by('created_at')(a, b));
const chk = (iid, k) => S.cl_checks.find((c) => c.item_id === iid && c.period_key === k);
function listState(l) {
  const d = Period.shift(l.period, new Date(), offs[l.id] || 0), k = Period.key(l.period, d), end = Period.shift(l.period, d, 1);
  // Geçmiş dönemde, o tarihte var olan maddeler gösterilir
  const its = S.cl_items.filter((i) => i.list_id === l.id && (chk(i.id, k) || (new Date(i.created_at) < end && (!i.deleted_at || new Date(i.deleted_at) >= end)))).sort((a, b) => a.sort - b.sort || by('created_at')(a, b));
  return { d, k, its, n: its.filter((i) => chk(i.id, k)).length };
}
function procState(p) {
  const last = S.procedure_checks.filter((c) => c.procedure_id === p.id).sort(by('created_at', -1))[0];
  let next = null;
  if (p.period_months) {
    const base = new Date(last ? last.created_at : p.created_at);
    next = new Date(base.getFullYear(), base.getMonth() + (last ? p.period_months : 0), 1);
    const dim = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    next.setDate(Math.min(base.getDate(), dim));
  }
  const due = next && next <= new Date();
  return { last, next, due };
}
const procTag = (st) => (!st.next ? (st.last ? '<span class="tag g">Kontrol edildi</span>' : '<span class="tag">Takip yok</span>') : st.due ? '<span class="tag r">Kontrol zamanı</span>' : '<span class="tag g">Güncel</span>');

// Bu hafta hangi günler kayıt girilmiş
const activeDays = () => new Set([...S.tasks.filter((t) => t.status === 'bitti').map((t) => t.done_at), ...S.cl_checks.map((c) => c.checked_at), ...S.procedure_checks.map((c) => c.created_at), ...S.evidence.map((c) => c.created_at)].map((x) => isoDay(new Date(x))));
function weekDots() {
  const s = Period.start('haftalik', new Date()), a = activeDays(), td = isoDay();
  return `<div class="wk" role="list" aria-label="Bu hafta kayıt girilen günler">${['Pzt', 'Sal', 'Çar', 'Per', 'Cum'].map((n, i) => {
    const d = new Date(s); d.setDate(d.getDate() + i);
    const k = isoDay(d), on = a.has(k), st = on ? 'kayıt var' : k > td ? 'gelecek gün' : k === td ? 'henüz kayıt yok' : 'kayıt yok';
    return `<span role="listitem" class="${on ? 'on' : ''} ${k === td ? 'td' : ''} ${k > td ? 'fu' : ''}" title="${st}" aria-label="${n}, ${st}">${on ? ic('check') : ''}${n}</span>`;
  }).join('')}</div>`;
}
// Faaliyet raporunun tüm sayıları kayıtlardan hesaplanır, yapay zekâ sayı üretmez
function activity(type, day, from, to) {
  const oz = type === 'ozel', s = oz ? asDate(from) : Period.start(type, day), e = oz ? Period.shift('gunluk', asDate(to), 1) : Period.shift(type, s, 1), now = new Date();
  const inn = (x) => { const d = new Date(x); return d >= s && d < e; }, inDay = (x) => x && inn(x + 'T00:00');
  const done = S.tasks.filter((t) => t.status === 'bitti' && inn(t.done_at)).sort(by('done_at'));
  const dued = done.filter((t) => t.due), ok = dued.filter((t) => isoDay(new Date(t.done_at)) <= t.due).length;
  const cut = e <= now ? isoDay(e) : isoDay(now);
  const late = S.tasks.filter((t) => t.due && t.due < cut && (t.status !== 'bitti' || new Date(t.done_at) >= e)).sort(by('due'));
  const missed = [];
  for (const l of S.cl_lists) for (const p of Period.range(l.period, s, e)) {
    const pe = Period.shift(l.period, p, 1), k = Period.key(l.period, p);
    if (pe <= s || pe > e || pe > now) continue;
    for (const i of S.cl_items) if (i.list_id === l.id && new Date(i.created_at) < pe && (!i.deleted_at || new Date(i.deleted_at) >= pe) && !chk(i.id, k)) missed.push({ list: l.name, text: i.text, period: Period.label(l.period, p) });
  }
  const checks = S.cl_checks.filter((c) => inn(c.checked_at)).length;
  const procs = S.procedure_checks.filter((c) => inn(c.created_at)).map((c) => ({ ...c, name: find('procedures', c.procedure_id)?.name || '' })).sort(by('created_at'));
  const orders = S.orders.filter((o) => inDay(o.order_date)).sort(by('order_date')), offers = S.offers.filter((o) => inDay(o.offer_date));
  const act = activeDays(); let wd = 0, wa = 0;
  // Panel kullanılmaya başlanmadan önceki günler eksik sayılmaz
  const first = [...act, ...S.categories.map((c) => isoDay(new Date(c.created_at)))].sort()[0] || '';
  for (const d = new Date(s); d < e && d <= now; d.setDate(d.getDate() + 1)) if (d.getDay() % 6 && isoDay(d) >= first) { wd++; if (act.has(isoDay(d))) wa++; }
  const g = new Map();
  done.forEach((t) => { const c = cat(t.category_id) || 'Kategorisiz'; g.set(c, [...(g.get(c) || []), t]); });
  const stats = [['Tamamlanan iş', String(done.length)], ['Son tarihine yetişen', dued.length ? `${ok} / ${dued.length}` : '–'], ['Geciken iş', String(late.length)],
    ['Checklist kontrolü', checks || missed.length ? `${checks} / ${checks + missed.length}` : '–'], ['Prosedür kontrolü', String(procs.length)], ['Eklenen kanıt', String(S.evidence.filter((x) => inn(x.created_at)).length)], ['Kayıt girilen iş günü', `${wa} / ${wd}`]];
  return { type, s, e, key: oz ? `${from}_${to}` : Period.key(type, s), label: oz ? `${fd(from)} – ${fd(to)}` : Period.label(type, s), done, late, missed, checks, procs, orders, offers, stats, groups: [...g].sort((a, b) => b[1].length - a[1].length) };
}
const actNow = () => activity(F.rt || 'haftalik', F.rd ? asDate(F.rd) : new Date(), F.rf || isoDay(Period.start('aylik', new Date())), F.rz || isoDay());
const repId = (A) => `${A.type}:${A.key}`;
const repOf = (A) => {
  const r = S.reports.find((x) => x.id === repId(A)); let ids = [];
  try { ids = JSON.parse(r?.marks || '[]'); } catch { /* yok say */ }
  return { text: r?.text || '', marks: ids.map((i) => find('tasks', i)).filter(Boolean) };
};
// Yapay zekâya giden kayıtlar; işler numaralı gider, önemli olanlar numarayla geri gelir
function facts(A) {
  const make = (n) => [`Dönem: ${A.label}`, ...A.stats.map(([k, v]) => `${k}: ${v}`), `Alınan teklif: ${A.offers.length}`, `Verilen sipariş: ${A.orders.map((o) => o.product).join('; ') || 'yok'}`,
    'Tamamlanan işler:', ...A.done.map((t, i) => `[${i + 1}] ${isoDay(new Date(t.done_at))} (${cat(t.category_id) || 'Kategorisiz'}) ${t.title.slice(0, 400)}${n && t.description ? ': ' + t.description.slice(0, n) : ''}`),
    `Kontrol edilen prosedürler: ${A.procs.map((p) => p.name).join('; ') || 'yok'}`, `Geciken işler: ${A.late.map((t) => t.title).join('; ') || 'yok'}`, `Yapılmayan kontroller: ${A.missed.map((m) => m.text).join('; ') || 'yok'}`].join('\n');
  let f = make(300);
  if (f.length > 40000) f = make(0);
  if (f.length > 40000) throw new Error('Bu aralıkta özetlenemeyecek kadar çok kayıt var. Daha kısa bir dönem seçin.');
  return f;
}
async function aiReport(A, q) {
  const r = await api('ai/summary', 'POST', { facts: facts(A), q });
  return { text: r.text, marks: [...new Set(r.marks)].map((n) => A.done[n - 1]?.id).filter(Boolean) };
}

const procRows = () => S.procedures.map((p) => [p, procState(p)]).filter(([p, s]) => (!F.ps || (F.ps === 'due' ? s.due : F.ps === 'noev' ? needsEv(p) && !evOf(p.id).length : F.ps === 'nofile' ? !hasFile('procedures', p.id) : s.last && !s.due)) && (!F.pk || p.kind === F.pk) && (!F.pc || p.category_id === F.pc) && hit(F.pq, p.name, p.code, p.kind, p.scope, p.description)).sort((a, b) => a[0].name.localeCompare(b[0].name, 'tr'));

// ---------- Gelişmiş arama ----------
const GR = { is: 'İşler', kontrol: 'Kontroller', pros: 'Prosedürler', prog: 'Programlar', firma: 'Firmalar', satin: 'Satın alma', dosya: 'Dosyalar' };
const isImg = (f) => /^image\//.test(f.mime || '') || /\.(jpe?g|png|webp|gif|heic|heif|bmp|tiff?)$/i.test(f.name);
// Dosyanın bağlı olduğu kayıt
function ownerOf(f) {
  const x = S[f.owner] && find(f.owner, f.owner_id);
  if (!x) return null;
  const up = { evidence: ['procedures', x.procedure_id], firm_docs: ['firms', x.firm_id], offers: ['folders', x.folder_id] }[f.owner], top = up && find(...up);
  const url = { tasks: x.status === 'bitti' ? '#/yapilanlar' : '#/yapilacaklar', procedures: '#/dokuman/' + x.id, evidence: '#/dokuman/' + x.procedure_id, programs: '#/programlar/' + x.id, firm_docs: '#/firmalar/' + x.firm_id, folders: '#/teklifler/' + x.id, offers: '#/teklifler/' + x.folder_id, orders: '#/siparisler' }[f.owner];
  const nm = (y) => y.title || y.name || y.product || y.company || '';
  return { name: [top && nm(top), nm(x)].filter(Boolean).join(', '), url };
}
function records() {
  const o = [], add = (g, kind, title, body, date, url, act) => o.push({ g, kind, title: title || '', body: body.filter(Boolean).join(' · '), date: date ? isoDay(asDate(date)) : '', url, act });
  S.tasks.forEach((t) => add('is', t.status === 'bitti' ? 'Yaptığım iş' : 'Yapılacak iş', t.title, [t.description, cat(t.category_id)], t.status === 'bitti' ? t.done_at : t.due || t.created_at, '', ['task', t.id]));
  S.reports.forEach((x) => x.text && add('is', 'Faaliyet özeti', x.id.split(':')[1].replace('_', ' – '), [x.text], x.updated_at, '#/rapor'));
  S.cl_items.forEach((i) => { const l = find('cl_lists', i.list_id); if (!i.deleted_at) add('kontrol', 'Checklist', i.text, [l?.name], '', '#/checklist'); S.cl_checks.filter((c) => c.item_id === i.id && c.note).forEach((c) => add('kontrol', 'Kontrol notu', i.text, [c.note, l?.name], c.checked_at, '#/checklist')); });
  S.procedures.forEach((p) => add('pros', p.kind || 'Doküman', p.name, [p.code, p.scope, p.description], p.revised || p.published, '#/dokuman/' + p.id));
  S.procedure_checks.forEach((c) => c.note && add('pros', 'Prosedür kontrolü', find('procedures', c.procedure_id)?.name, [c.note], c.created_at, '#/dokuman/' + c.procedure_id));
  S.evidence.forEach((e) => add('pros', 'Kanıt', e.title, [e.note, find('procedures', e.procedure_id)?.name], e.date, '#/dokuman/' + e.procedure_id));
  S.drafts.forEach((d) => add('pros', 'Yazılan taslak', d.name, [d.notes, ...secs(d).map((x) => `${x.h}: ${x.t}`)], d.created_at, '#/prosedurler/' + d.id));
  S.programs.forEach((x) => add('prog', 'Program', x.name, [x.account, x.url, x.vendor, x.license, x.owner, x.support, x.secret_place, x.note, ...flowsOf(x).map((f) => `${f.h}: ${f.s.join(' ')}`)], x.expires, '#/programlar/' + x.id));
  S.firms.forEach((x) => add('firma', 'Firma', x.name, [x.contact, x.phone, x.email, x.note], '', '#/firmalar/' + x.id));
  S.firm_docs.forEach((x) => add('firma', x.kind || 'Belge', x.title, [find('firms', x.firm_id)?.name, x.note, x.valid_until && `Bitiş ${fd(x.valid_until)}`], x.date, '#/firmalar/' + x.firm_id));
  S.orders.forEach((x) => add('satin', 'Sipariş', x.product, [x.supplier, x.quantity, x.amount != null && money(x.amount, x.currency), OST[x.status]?.[0], x.reason, x.note], x.order_date, '', ['order', x.id]));
  S.folders.forEach((x) => add('satin', 'Teklif klasörü', x.name, [FST[x.stage]?.[0], x.purpose, x.destination, x.reason, x.note], x.created_at, '#/teklifler/' + x.id));
  S.offers.forEach((x) => add('satin', 'Teklif', x.company, [find('folders', x.folder_id)?.name, x.amount != null && money(x.amount, x.currency), x.selected && 'Seçilen teklif', x.note], x.offer_date, '#/teklifler/' + x.folder_id));
  S.files.forEach((f) => { const w = ownerOf(f); o.push({ g: 'dosya', kind: 'Dosya', title: f.name, body: w?.name || '', date: isoDay(asDate(f.created_at)), url: w?.url || '', file: f.id }); });
  return o;
}
const FS = { q: '', files: [], busy: false, ans: null }; // içerik aramasının son sonucu
let fsT, fsN = 0;
// Kayıtları puanlar: başlıkta geçen öne, sonra yeni olan
function findAll(terms, any, files) {
  const con = new Map(files.map((x) => [x.id, x]));
  return records().map((x) => {
    const t = Search.fold(x.title), b = Search.fold(`${x.kind} ${x.body}`), c = x.file && con.get(x.file);
    let n = 0, sc = 0;
    for (const w of terms) { const v = Search.variants(w), a = v.some((y) => t.includes(y)), d = v.some((y) => b.includes(y)); if (a || d) { n++; sc += a ? 3 : 1; } }
    const ok = any ? n > 0 : n === terms.length;
    if (!ok && !c) return null;
    return { ...x, sc: Math.max(ok ? sc : 0, c ? c.n * 1.5 : 0) + n, inside: c?.text };
  }).filter(Boolean).sort((a, b) => b.sc - a.sc || (a.date < b.date ? 1 : -1));
}
// Bulunan kelimeleri işaretler
function mark(text, terms) {
  const s = String(text).normalize('NFC'), f = Search.fold(s), r = [];
  for (const t of terms) for (const v of Search.variants(t)) for (let i = f.indexOf(v); i >= 0 && r.length < 60; i = f.indexOf(v, i + v.length)) r.push([i, i + v.length]);
  r.sort((a, b) => a[0] - b[0]);
  let o = '', p = 0;
  for (const [a, b] of r) { if (a < p) continue; o += esc(s.slice(p, a)) + '<mark>' + esc(s.slice(a, b)) + '</mark>'; p = b; }
  return o + esc(s.slice(p));
}
const around = (text, terms) => Search.snippet(text, Search.fold(text), terms, 220);
function hitRow(x, terms) {
  const open = x.file ? `<a class="ttl" href="/api/files/${x.file}" target="_blank" rel="noopener">${mark(x.title, terms)}</a>` : x.act ? `<button class="ttl" data-act="${x.act[0]}" data-id="${x.act[1]}">${mark(x.title, terms)}</button>` : `<a class="ttl" href="${x.url}">${mark(x.title, terms)}</a>`;
  return `<div class="row one"><div class="t">${open}${x.inside ? `<div class="desc hitx">${mark(x.inside, terms)}</div>` : x.body && !x.file ? `<div class="desc">${mark(around(x.body, terms), terms)}</div>` : ''}<div class="meta"><span class="tag">${esc(x.kind)}</span>${x.date ? `<span>${fd(x.date)}</span>` : ''}${x.file && x.url ? `<a href="${x.url}">${esc(x.body || 'Kayda git')}</a>` : ''}</div></div></div>`;
}
function askFiles() {
  clearTimeout(fsT);
  const q = F.aq || '', t = Search.tokens(q), n = ++fsN;
  if (!S.scan.on || !t.length) { FS.q = q; FS.files = []; FS.busy = false; return; }
  FS.busy = true;
  fsT = setTimeout(async () => {
    let files = [];
    try { ({ files } = await api('search', 'POST', { terms: t })); } catch (e) { if (n === fsN) toast(e.message, true); }
    if (n !== fsN) return;
    Object.assign(FS, { q, files, busy: false });
    if (S && page === 'arama') $('#list').innerHTML = PAGES.arama.list();
  }, 300);
}
async function askAI() {
  const q = (F.aq || '').trim();
  if (q.length < 3) { toast('Önce sorunuzu yazın.', true); return; }
  await busy(async () => {
    FS.ans = null;
    const { terms: w } = await api('ai/terms', 'POST', { q }), t = [...new Set(w.flatMap((x) => Search.tokens(x)))].slice(0, 8);
    const files = S.scan.on && t.length ? (await api('search', 'POST', { terms: t, any: true, wide: true })).files : [];
    const r = findAll(t, true, files).slice(0, 14);
    if (!r.length) { FS.ans = { q, text: 'Kayıtlarınızda bu konuda bir şey bulamadım.', src: [], t }; return; }
    const a = await api('ai/answer', 'POST', { q, today: isoDay(), sources: r.map((x) => ({ title: `${x.kind}: ${x.title}${x.date ? `, ${x.date}` : ''}`, text: [x.body, x.inside].filter(Boolean).join('\n') })) });
    FS.ans = { q, text: a.text, src: a.used.map((n) => r[n - 1]).map((x) => ({ ...x, inside: x.inside && around(x.inside, t) })), t };
  });
}
// ---------- Dosya tarama: açıkken sırayla ilerler ----------
let scanning = false;
const scanLeft = () => { const d = new Map(S.scan.list.map((x) => [x.file_id, x])); return S.files.filter((f) => !d.has(f.id) || d.get(f.id).status === 'pages'); };
const isPages = (f) => S.scan.list.some((x) => x.file_id === f.id && x.status === 'pages');
function scanText() {
  const l = S.scan.list, n = S.files.length, ok = l.filter((x) => x.status === 'ok').length, bad = l.filter((x) => !['ok', 'pages'].includes(x.status)).length, left = scanLeft().length;
  return !n ? 'Henüz dosya yüklenmemiş.' : `${n} dosyadan ${ok} tanesi aranabilir.${left ? ` ${left} dosya sırada${scanning ? ', taranıyor' : ''}.` : ''}${bad ? ` ${bad} dosyada okunabilir yazı bulunamadı.` : ''}`;
}
const showScan = () => { const e = $('#scanst'); if (e && S) e.textContent = scanText(); };
async function smallJpeg(f) {
  const img = await createImageBitmap(await (await fetch('/api/files/' + f.id, { credentials: 'same-origin' })).blob()), k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.82);
}
// Taranmış PDF'nin ilk sayfalarını görüntüye çevirip okutur
const PDF_PAGES = 10;
async function readPdfPages(f) {
  const lib = await import('/vendor/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.min.mjs';
  const buf = await (await fetch('/api/files/' + f.id, { credentials: 'same-origin' })).arrayBuffer();
  const task = lib.getDocument({ data: buf, isEvalSupported: false }), doc = await task.promise, out = [];
  try {
    for (let i = 1; i <= Math.min(doc.numPages, PDF_PAGES); i++) {
      if (!S?.scan.on) return null;
      const pg = await doc.getPage(i), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: Math.min(3, 1600 / Math.max(v0.width, v0.height)) }), c = document.createElement('canvas');
      c.width = Math.round(v.width); c.height = Math.round(v.height);
      await pg.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
      const { text } = await api('scan/page', 'POST', new Blob([c.toDataURL('image/jpeg', 0.82)], { type: 'text/plain' }));
      out.push(text); c.width = 0;
    }
  } finally { task.destroy(); }
  return out.join('\n\n');
}
async function scanLoop() {
  if (scanning || !S?.scan.on || !S.ai) return;
  scanning = true; showScan();
  const put = (x) => { if (!S) return; const o = S.scan.list.find((y) => y.file_id === x.id); if (o) o.status = x.status; else S.scan.list.push({ file_id: x.id, status: x.status }); showScan(); };
  try {
    while (S?.scan.on && !document.hidden) {
      const im = scanLeft().find(isImg), doc = scanLeft().some((f) => !isImg(f) && !isPages(f)), pd = scanLeft().find(isPages);
      if (doc) { const x = await api('scan/next', 'POST', {}); if (x.done) { if (!im && !pd) break; } else { put(x); continue; } }
      if (!im && pd) {
        let text = '';
        try { text = await readPdfPages(pd); } catch (e) { if (/sınır|yanıt vermiyor|Bağlantı|Oturum/.test(e.message)) throw e; /* bozuk veya şifreli PDF: boş sayılır */ }
        if (text == null) break;
        put(await api('scan/text/' + pd.id, 'POST', { text }));
        continue;
      }
      if (!im) break;
      let data = 'fail';
      try { data = await smallJpeg(im); } catch { /* bu cihaz görseli açamadı */ }
      put(await api('scan/image/' + im.id, 'POST', new Blob([data], { type: 'text/plain' })));
    }
  } catch (e) { if (page === 'arama') toast(e.message, true); } finally { scanning = false; showScan(); if (S && page === 'arama' && F.aq) askFiles(); }
}

// ---------- Bildirimler ----------
let mySub = null; // bu cihazın aboneliği
const pushable = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function pushState() {
  if (isIOS() && !standalone()) return 'install';
  if (!pushable()) return 'none';
  if (!S.push) return 'wait';
  if (Notification.permission === 'denied') return 'denied';
  return mySub && Notification.permission === 'granted' ? 'on' : 'off';
}
const subData = (s) => { const j = s.toJSON(); return { endpoint: s.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }; };
const keyBytes = (k) => Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
// Girişten sonra bu cihazın kaydı sunucuda yoksa yeniden bildirir
async function syncPush() {
  if (!pushable() || !S?.push) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    mySub = await reg.pushManager.getSubscription();
    if (mySub && S) {
      const id = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(mySub.endpoint))));
      if (!S.push.subs.includes(id)) { await api('push/sub', 'POST', subData(mySub)); S.push.subs.push(id); }
    }
    if (S && page === 'ayarlar') render();
  } catch { /* bildirimsiz devam eder */ }
}
async function pushOn() {
  // iPhone izni yalnızca doğrudan dokunuşla sorar, bu yüzden ilk iş budur
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') { render(); throw new Error('Bildirim izni verilmedi.'); }
  await busy(async () => {
    const reg = await navigator.serviceWorker.ready;
    const opt = { userVisibleOnly: true, applicationServerKey: keyBytes(S.push.key) };
    let s;
    try { s = await reg.pushManager.subscribe(opt); } catch (e) {
      const old = await reg.pushManager.getSubscription();
      if (!old) throw new Error('Bildirim açılamadı. İnternet bağlantınızı kontrol edip yeniden deneyin.');
      await old.unsubscribe(); s = await reg.pushManager.subscribe(opt);
    }
    await api('push/sub', 'POST', subData(s));
    mySub = s;
  }, 'Bildirimler açıldı');
}
async function pushOff() {
  const s = mySub; if (!s) return;
  await api('push/unsub', 'POST', { endpoint: s.endpoint });
  await s.unsubscribe().catch(() => {}); mySub = null;
}

// ---------- Programlar ve firma dosyaları ----------
// Veritabanı şifre kasası değildir: açık yazılmış şifreyi kaydetmez
function noSecret(...t) { if (t.some((x) => /(şifre|sifre|parola|password|pass|pwd)(si|sı|m|n)?\s*[:=]\s*\S+/i.test(String(x ?? '')))) throw new Error('Şifreyi buraya yazmayın. Yalnızca nerede saklandığını yazın.'); }
const flowsOf = (x) => { try { const l = JSON.parse(x.flows || '[]'); return Array.isArray(l) ? l.map((f) => ({ h: String(f.h || ''), s: (Array.isArray(f.s) ? f.s : []).map(String) })) : []; } catch { return []; } };
const daysTo = (d) => Math.round((asDate(d) - asDate(isoDay())) / 864e5);
const endTag = (d) => { if (!d) return ''; const n = daysTo(d); return n < 0 ? `<span class="tag r">${fd(d)}, süresi doldu</span>` : n <= 60 ? `<span class="tag a">${fd(d)}, ${n ? `${n} gün kaldı` : 'bugün bitiyor'}</span>` : `<span>Bitiş ${fd(d)}</span>`; };
const ending = () => [...S.programs.filter((x) => x.expires).map((x) => ({ n: `${x.name} lisansı`, d: x.expires, u: '#/programlar/' + x.id })), ...S.firm_docs.filter((x) => x.valid_until).map((x) => ({ n: `${find('firms', x.firm_id)?.name || ''}: ${x.title}`, d: x.valid_until, u: '#/firmalar/' + x.firm_id }))]
  .filter((x) => { const n = daysTo(x.d); return n <= 60 && n >= -30; }).sort(by('d'));
const FLOW_HINTS = ['Kurulum', 'Kullanıcı ekleme', 'Lisans yenileme', 'Sorun çözme'];
function progPage(id) {
  const x = find('programs', id);
  if (!x) return empty('Program bulunamadı', 'Silinmiş olabilir.', '<a class="btn" href="#/programlar">Programlara dön</a>');
  const fl = flowsOf(x), link = /^https?:\/\//i.test(x.url || ''), left = FLOW_HINTS.filter((h) => !fl.some((f) => low(f.h) === low(h)));
  const kv = [['Şifre nerede', x.secret_place], ['Lisans türü', x.license], ['Lisans adedi', x.seats], ['Sorumlu', x.owner], ['Satın alınan firma', x.vendor], ['Destek', x.support], ['Not', x.note]].filter((k) => k[1]);
  return `<a class="back" href="#/programlar">${ic('left')}Programlar</a>` + head(esc(x.name), '', `<button class="btn" data-act="prog" data-id="${id}">${ic('edit')}Düzenle</button><button class="btn p" data-act="flow" data-pid="${id}">${ic('plus')}İş akışı</button>`)
    + `<section class="card"><div class="ch"><h2>Nereden, hangi hesapla</h2><div class="r">${x.expires ? endTag(x.expires) : ''}</div></div>
      ${x.account ? `<div class="acc"><div><span class="mute small">Hesap</span><b>${esc(x.account)}</b></div><button class="btn sm" data-act="copy" data-v="${esc(x.account)}">${ic('copy')}Kopyala</button></div>` : ''}${link ? `<div class="acc"><div><span class="mute small">Yönetim adresi</span><b>${esc(x.url.replace(/^https?:\/\//i, '').replace(/\/$/, ''))}</b></div><a class="btn sm" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Aç</a></div>` : ''}
      ${kv.length ? `<dl class="kv kv2" style="margin-top:14px">${kv.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}${x.account || link || kv.length ? '' : '<p class="mute small">Yönetim adresini ve giriş yapılan hesabı Düzenle ile ekleyin.</p>'}${fileBox('programs', id)}</section>
    ${fl.map((f, i) => `<section class="card"><div class="ch"><h2>${esc(f.h)}</h2><div class="r"><button class="ib s" data-act="flowup" data-pid="${id}" data-i="${i}" aria-label="Yukarı taşı" ${i ? '' : 'disabled'}>${ic('up')}</button><button class="ib s" data-act="flow" data-pid="${id}" data-i="${i}" aria-label="Düzenle" title="Düzenle">${ic('edit')}</button></div></div><ol class="steps">${f.s.map((t) => `<li><span>${esc(t).replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`)}</span></li>`).join('')}</ol></section>`).join('')}
    ${left.length ? `<section class="card"><div class="ch"><h2>${fl.length ? 'Başka iş akışı ekle' : 'İş akışlarını ekleyin'}</h2></div><p class="mute small">Bu programda bir işin adım adım nasıl yapıldığını yazın.</p><div class="files">${left.map((h) => `<button class="btn sm" data-act="flow" data-pid="${id}" data-h="${h}">${ic('plus')}${h}</button>`).join('')}</div></section>` : ''}`;
}
async function saveFlows(x, l) { await api('t/programs/' + x.id, 'PUT', { flows: JSON.stringify(l) }); await refresh(); }
function flowForm(pid, i, h) {
  const x = find('programs', pid), l = flowsOf(x), f = i != null ? l[i] : null;
  form({
    title: f ? 'İş akışını düzenle' : 'Yeni iş akışı', row: f ? { h: f.h, s: f.s.join('\n') } : { h },
    after: S.ai ? `<div class="hint">Dağınık yazıp <b>Adımlara çevir</b>'e basabilirsiniz. Şifre yazmayın.<br><button type="button" class="btn sm" data-steps style="margin-top:8px">${ic('spark')}Adımlara çevir</button></div>` : '<div class="hint">Her satıra bir adım yazın. Şifre yazmayın.</div>',
    fields: [{ k: 'h', l: 'İşin adı', req: 1, w: 1 }, { k: 's', l: 'Adımlar, her satıra bir tane', t: 'area', req: 1, w: 1 }],
    save: async (d) => {
      noSecret(d.h, d.s);
      const s = d.s.split('\n').map((t) => t.replace(/^\s*(\d+[.)]|[-•*])\s+/, '').trim()).filter(Boolean), n = { h: d.h.trim(), s };
      if (!s.length) throw new Error('En az bir adım yazın.');
      const c = flowsOf(find('programs', pid)); if (f) c[i] = n; else c.push(n);
      await saveFlows(x, c);
    },
    del: f && (() => confirmBox('Bu iş akışı silinsin mi?', 'Adımları kalıcı olarak silinir.', async () => { const c = flowsOf(find('programs', pid)); c.splice(i, 1); await saveFlows(x, c); })),
  });
  const t = $('dialog [name=s]'), b = $('[data-steps]', dlg);
  t.style.minHeight = '190px';
  if (b) b.onclick = async () => {
    const err = $('.err', dlg); err.textContent = '';
    try {
      noSecret(t.value);
      if (!t.value.trim()) throw new Error('Önce işin nasıl yapıldığını yazın.');
      b.disabled = true; const was = t.value;
      const g = await api('ai/steps', 'POST', { name: x.name, title: $('dialog [name=h]').value, text: was });
      if (t.isConnected && t.value === was) t.value = g.steps.join('\n');
    } catch (e) { err.textContent = e.message; } finally { b.disabled = false; }
  };
}
const FDK = ['Sözleşme', 'Teklif', 'Fatura', 'Servis formu', 'Tutanak', 'Yazışma', 'Diğer'];
const docsOf = (id) => S.firm_docs.filter((d) => d.firm_id === id).sort((a, b) => by('date', -1)(a, b) || by('created_at', -1)(a, b));
function firmDocForm(fid, id) {
  const row = id ? find('firm_docs', id) : {};
  form({
    title: id ? 'Belgeyi düzenle' : 'Belge ekle', row, ok: id ? 'Kaydedildi' : 'Belge eklendi',
    fields: [...(id ? [] : [{ k: 'files', l: 'Dosya', t: 'file', w: 1 }]), { k: 'title', l: id ? 'Belge adı' : 'Belge adı, boşsa dosyanın adı', req: id ? 1 : 0, w: 1 }, { k: 'kind', l: 'Türü', t: 'sel', req: 1, def: 'Sözleşme', opts: FDK.map((k) => [k, k]) }, { k: 'date', l: 'Tarihi', t: 'date', def: isoDay() }, { k: 'valid_until', l: 'Bitiş tarihi', t: 'date' }, { k: 'note', l: 'Not', t: 'area', w: 1 }],
    save: async ({ files = [], ...d }) => {
      const big = files.find((f) => f.size > 20 * 1024 * 1024);
      if (big) throw new Error(`${big.name} 20 MB sınırını aşıyor.`);
      if (!d.title.trim() && !files.length) throw new Error('Dosya seçin veya belge adı yazın.');
      const up = (did, f) => api(`files?owner=firm_docs&id=${did}`, 'POST', f, { 'content-type': f.type || 'application/octet-stream', 'x-file-name': encodeURIComponent(f.name) });
      const bare = (f) => f.name.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').trim() || f.name;
      try {
        if (id) await api('t/firm_docs/' + id, 'PUT', d);
        else if (d.title.trim()) {
          const g = await api('t/firm_docs', 'POST', { ...d, firm_id: fid });
          try { for (const f of files) await up(g.id, f); } catch (e) { setTimeout(() => toast(`Belge kaydedildi ama dosya yüklenemedi. ${e.message}`, true), 50); }
        } else {
          // Ad yazılmadıysa her dosya kendi adıyla ayrı belge olur
          while (files.length) { const f = files[0], g = await api('t/firm_docs', 'POST', { ...d, title: bare(f), firm_id: fid }); files.shift(); try { await up(g.id, f); } catch (e) { setTimeout(() => toast(`${f.name} yüklenemedi. ${e.message}`, true), 50); } }
        }
      } finally { await refresh(); }
    },
    del: id && (() => confirmBox('Bu belgeyi silmek istiyor musunuz?', 'Ekli dosyaları da kalıcı olarak silinir.', async () => { await api('t/firm_docs/' + id, 'DELETE'); await refresh(); })),
  });
}
const sameFirm = (a, b) => { const n = (x) => low(x).replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim(), x = n(a), y = n(b); return x.length > 2 && y.length > 2 && (x === y || x.startsWith(y + ' ') || y.startsWith(x + ' ')); };
function firmPage(id) {
  const x = find('firms', id);
  if (!x) return empty('Firma bulunamadı', 'Silinmiş olabilir.', '<a class="btn" href="#/firmalar">Firmalara dön</a>');
  const all = docsOf(id), kinds = [...new Set(all.map((d) => d.kind).filter(Boolean))], cur = kinds.includes(F.fk) ? F.fk : '', ds = all.filter((d) => !cur || d.kind === cur);
  const of = S.offers.filter((o) => sameFirm(o.company, x.name)), od = S.orders.filter((o) => sameFirm(o.supplier, x.name));
  return `<a class="back" href="#/firmalar">${ic('left')}Firma Dosyaları</a>` + head(esc(x.name), '', `<button class="btn" data-act="firm" data-id="${id}">${ic('edit')}Düzenle</button><button class="btn p" data-act="fdoc" data-fid="${id}">${ic('plus')}Belge ekle</button>`)
    + (x.contact || x.phone || x.email || x.note ? `<section class="card"><dl class="kv kv2">${x.contact ? `<div><dt>İlgili kişi</dt><dd>${esc(x.contact)}</dd></div>` : ''}${x.phone ? `<div><dt>Telefon</dt><dd><a href="tel:${esc(x.phone.replace(/[^\d+]/g, ''))}">${esc(x.phone)}</a></dd></div>` : ''}${x.email ? `<div><dt>E-posta</dt><dd><a href="mailto:${esc(encodeURIComponent(x.email).replace('%40', '@'))}">${esc(x.email)}</a></dd></div>` : ''}${x.note ? `<div><dt>Not</dt><dd>${esc(x.note)}</dd></div>` : ''}</dl></section>` : '')
    + (kinds.length > 1 ? `<div class="bar" style="margin:14px 0 0">${seg('fk', [['', 'Tümü'], ...kinds.map((k) => [k, k])], cur)}</div>` : '')
    + `<section class="card" style="margin-top:14px"><div class="ch"><h2>Belgeler</h2><span class="tag">${ds.length}</span></div>${ds.map((d) => `<div class="row one" data-sw="firm_docs:${d.id}"><div class="t"><button class="ttl" data-act="fdoc" data-fid="${id}" data-id="${d.id}">${esc(d.title)}</button>${d.note ? `<div class="desc">${esc(d.note)}</div>` : ''}<div class="meta"><span class="tag">${esc(d.kind)}</span><span>${fd(d.date)}</span>${endTag(d.valid_until)}</div>${hasFile('firm_docs', d.id) ? fileBox('firm_docs', d.id, false) : ''}</div><div class="ra">${clip('firm_docs', d.id)}</div></div>`).join('') || '<p class="mute small">Henüz belge yok. Sözleşme, fatura veya servis formu ekleyin.</p>'}</section>`
    + (of.length || od.length ? `<section class="card"><div class="ch"><h2>Teklif ve siparişler</h2></div>${of.map((o) => `<div class="row"><div class="t"><b><a href="#/teklifler/${o.folder_id}">${esc(find('folders', o.folder_id)?.name || 'Teklif')}</a></b><div class="meta"><span>Teklif</span><span>${money(o.amount, o.currency)}</span><span>${fd(o.offer_date)}</span>${o.selected ? '<span class="tag g">Seçilen teklif</span>' : ''}</div></div></div>`).join('')}${od.map((o) => `<div class="row"><div class="t"><b>${esc(o.product)}</b><div class="meta"><span>Sipariş</span><span>${money(o.amount, o.currency)}</span><span>${fd(o.order_date)}</span>${tag(OST, o.status)}</div></div></div>`).join('')}</section>` : '');
}

// ---------- Kanıtlar ve analiz ----------
const evOf = (id) => S.evidence.filter((e) => e.procedure_id === id).sort((a, b) => by('date', -1)(a, b) || by('created_at', -1)(a, b));
const needsEv = (p) => !p.kind || ['Prosedür', 'Talimat', 'Politika', 'Yönerge', 'Plan'].includes(p.kind);
const analysis = (id) => { const x = S.analyses.find((r) => r.id === id); try { return x ? { ...JSON.parse(x.data), at: x.updated_at } : null; } catch { return null; } };
const AST = { var: ['Kanıt var', 'g'], kismi: ['Kısmen', 'a'], eksik: ['Kanıt eksik', 'r'] };
const hasTask = (t) => S.tasks.some((x) => x.title === t);
const todoBtn = (t) => (hasTask(t) ? `<span class="mute small">${ic('check')}Yapılacaklarda</span>` : `<button class="lnk" data-act="addtodo" data-t="${esc(t)}">Yapılacaklara ekle</button>`);
function evForm(pid, id) {
  const row = id ? find('evidence', id) : {};
  form({
    title: id ? 'Kanıtı düzenle' : 'Kanıt ekle', row, ok: id ? 'Kaydedildi' : 'Kanıt eklendi',
    fields: [{ k: 'title', l: 'Kanıtın adı', req: 1, w: 1 }, { k: 'date', l: 'Tarihi', t: 'date', req: 1, def: isoDay() }, ...(id ? [] : [{ k: 'files', l: 'Fotoğraf veya dosya', t: 'file' }]), { k: 'note', l: 'Not', t: 'area', w: 1 }],
    save: async ({ files = [], ...d }) => {
      const big = files.find((f) => f.size > 20 * 1024 * 1024);
      if (big) throw new Error(`${big.name} 20 MB sınırını aşıyor.`);
      const r = await api('t/evidence' + (id ? '/' + id : ''), id ? 'PUT' : 'POST', { ...d, procedure_id: pid });
      try { for (const f of files) await api(`files?owner=evidence&id=${r.id}`, 'POST', f, { 'content-type': f.type || 'application/octet-stream', 'x-file-name': encodeURIComponent(f.name) }); } catch (e) { setTimeout(() => toast(`Kanıt kaydedildi ama dosya yüklenemedi. ${e.message}`, true), 50); } finally { await refresh(); }
    },
    del: id && (() => confirmBox('Bu kanıtı silmek istiyor musunuz?', 'Ekli dosyaları da kalıcı olarak silinir.', async () => { await api('t/evidence/' + id, 'DELETE'); await refresh(); })),
  });
}
function docPage(id) {
  const p = find('procedures', id);
  if (!p) return empty('Doküman bulunamadı', 'Silinmiş olabilir.', '<a class="btn" href="#/prosedurler">Prosedürlere dön</a>');
  const s = procState(p), ev = evOf(id), hist = S.procedure_checks.filter((c) => c.procedure_id === id).sort(by('created_at', -1)), A = analysis(id), link = /^https?:\/\//i.test(p.link || '');
  const kv = [['Doküman kodu', p.code], ['Türü', p.kind], ['Kapsamı', p.scope], ['Revizyon', [p.rev, fd(p.revised)].filter(Boolean).join(', ')], ['Yayımlanma', fd(p.published)], ['Kontrol sıklığı', { 1: 'Her ay', 3: '3 ayda bir', 6: '6 ayda bir', 12: 'Yılda bir', 24: '2 yılda bir' }[p.period_months]], ['Not', p.description]].filter((x) => x[1]);
  const miss = A?.items.filter((x) => x.state !== 'var').length;
  return `<a class="back" href="#/prosedurler">${ic('left')}Prosedürler</a>` + head(esc(p.name), '', `<button class="btn" data-act="proc" data-id="${id}">${ic('edit')}Düzenle</button><button class="btn p" data-act="evadd" data-pid="${id}">${ic('plus')}Kanıt ekle</button>`)
    + `<section class="card"><dl class="kv kv2">${kv.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${link ? `<p class="small" style="margin-top:10px"><a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">Bağlantıyı aç</a></p>` : ''}
      <h3 class="sub">Doküman dosyası</h3>${fileBox('procedures', id)}</section>
    <section class="card"><div class="ch"><h2>Kanıtlar</h2><span class="tag">${ev.length}</span></div>${ev.map((e) => `<div class="row one" data-sw="evidence:${e.id}"><div class="t"><button class="ttl" data-act="evedit" data-pid="${id}" data-id="${e.id}">${esc(e.title)}</button>${e.note ? `<div class="desc">${esc(e.note)}</div>` : ''}<div class="meta"><span>${fd(e.date)}</span>${hasFile('evidence', e.id) ? '' : '<span class="tag a">Dosya yok</span>'}</div>${hasFile('evidence', e.id) ? fileBox('evidence', e.id, false) : ''}</div><div class="ra">${clip('evidence', e.id)}</div></div>`).join('') || '<p class="mute small">Henüz kanıt yok. İmzalı form, tutanak, ekran görüntüsü veya fotoğraf ekleyin.</p>'}</section>
    <section class="card"><div class="ch cl"><h2>Analiz</h2>${A ? `<span class="tag ${miss ? 'a' : 'g'}">${miss ? `${miss} eksik` : 'Eksik yok'}</span>` : ''}<div class="r">${S.ai ? `<button class="btn sm" data-act="analyze" data-id="${id}" ${F.an ? 'disabled' : ''}>${ic('spark')}${F.an === id ? 'İnceleniyor' : A ? 'Yeniden analiz et' : 'Analiz et'}</button>` : '<span class="mute small">Yapay zekâ kapalı</span>'}</div></div>
      ${A ? `<p class="mute small">${fd(A.at)}, ${ft(A.at)}. ${A.source?.length ? `İncelenen dosya: ${esc(A.source.join(', '))}${A.cut ? ' (uzun olduğu için baş kısmı)' : ''}.` : A.unread ? 'Yüklü dosya okunamadı, yalnızca doküman adına göre genel öneridir.' : 'Dosya yüklü olmadığı için yalnızca doküman adına göre genel öneridir.'}</p>${A.items.map((x) => `<div class="row"><div class="t"><b>${esc(x.need)}</b><div class="meta">${tag(AST, x.state)}${x.evidence.map((i) => find('evidence', i)).filter(Boolean).map((e) => `<span>${esc(e.title)}</span>`).join('')}</div>${x.todo ? `<div class="todo"><span>${esc(x.todo)}</span>${todoBtn(x.todo)}</div>` : ''}</div></div>`).join('')}`
        : `<p class="mute small">Dokümanın istediklerini eklediğiniz kanıtlarla karşılaştırır, eksikleri söyler. ${hasFile('procedures', id) ? '' : 'Doğru sonuç için önce dokümanın PDF veya Word (.docx) dosyasını ekleyin. '}Doküman dosyasının metni ve kanıtların yalnızca adı, tarihi ve notu yapay zekâya gider.</p>`}</section>
    <section class="card"><div class="ch"><h2>Kontroller</h2>${p.period_months || s.last ? procTag(s) : ''}<div class="r"><button class="btn sm" data-act="pcheck" data-id="${id}">Kontrol ettim</button></div></div>${hist.slice(0, 5).map((c) => `<div class="row"><div class="t"><b>${fd(c.created_at)}, saat ${ft(c.created_at)}</b>${c.note ? `<div class="desc">${esc(c.note)}</div>` : ''}</div></div>`).join('') || '<p class="mute small">Henüz kontrol kaydı yok.</p>'}${hist.length ? `<button class="lnk" data-act="phist" data-id="${id}">Tüm geçmiş</button>` : ''}</section>`;
}
function analysisTab() {
  const A = analysis('genel'), n = S.procedures.length, c = (f) => S.procedures.filter(f).length, order = { yuksek: 0, normal: 1, dusuk: 2 };
  const st = [['Kanıtı olmayan', c((p) => needsEv(p) && !evOf(p.id).length), 'noev'], ['Dosyası yüklenmemiş', c((p) => !hasFile('procedures', p.id)), 'nofile'], ['Kontrol zamanı gelen', c((p) => procState(p).due), 'due']];
  return `<section class="card"><div class="statb">${st.map(([l, v, k]) => `<button data-act="gofil" data-v="${k}"><span>${l}</span><b>${v}</b></button>`).join('')}</div></section>
    <section class="card"><div class="ch"><h2>Sorumlu olduğum başlıklar</h2></div><textarea data-duty="1" aria-label="Sorumlu olduğum başlıklar" placeholder="Her satıra bir başlık yazın. Örnek:&#10;Disk imha&#10;Yedekleme&#10;Sistem odası kontrolü" style="min-height:120px">${esc(S.duties)}</textarea><p class="mute small" style="margin-top:6px">Boş bırakırsanız dokümanlarınız konularına göre gruplanır.</p></section>
    ${A ? `<p class="mute small" style="margin:16px 2px 10px">Son analiz: ${fd(A.at)}, ${ft(A.at)}. Doküman adlarına, kanıt ve kontrol kayıtlarına bakılarak hazırlandı, dokümanların içeriği okunmadı. Ayrıntı için dokümanı açıp orada analiz edin.</p>${[...A.items].sort((a, b) => order[a.pri] - order[b.pri]).map((x) => `<section class="card"><div class="ch"><h2>${esc(x.topic)}</h2>${tag(APRI, x.pri)}</div>${x.gap ? `<p class="small">${esc(x.gap)}</p>` : ''}${x.todos.map((t) => `<div class="todo"><span>${esc(t)}</span>${todoBtn(t)}</div>`).join('')}
      ${x.docs.length ? `<div class="meta" style="margin-top:10px">${x.docs.map((i) => find('procedures', i)).filter(Boolean).map((p) => `<a class="tag b" href="#/dokuman/${p.id}">${esc(p.code || p.name)}</a>`).join('')}</div>` : ''}</section>`).join('')}`
      : `<div style="margin-top:14px">${empty(n ? 'Henüz analiz yok' : 'Önce dokümanlarınızı ekleyin', n ? 'Başlıklarınızı yazıp Analiz et düğmesine basın.' : 'Dokümanlar sekmesinden listenizi aktarın.')}</div>`}`;
}

// ---------- Prosedür yazma ----------
const secs = (d) => { try { const l = JSON.parse(d.sections || '[]'); return Array.isArray(l) ? l.map((x) => ({ h: String(x.h || ''), t: String(x.t || '') })) : []; } catch { return []; } };
let D = null; // açık taslak: { id, l: bölümler, dirty, timer, busy }
const openDraft = (id) => { if (D?.id !== id) D = { id, l: secs(find('drafts', id)) }; return D; };
async function flushDraft() {
  if (!D?.dirty) return;
  const d = D, sections = JSON.stringify(d.l);
  clearTimeout(d.timer); d.dirty = false;
  try {
    await api('t/drafts/' + d.id, 'PUT', { sections });
    const row = S && find('drafts', d.id); if (row) row.sections = sections;
    const e = $('#saved'); if (e && !d.dirty) e.textContent = 'Kaydedildi';
  } catch (e) { d.dirty = true; const x = $('#saved'); if (x) x.textContent = 'Kaydedilemedi, yeniden denenecek'; clearTimeout(d.timer); d.timer = setTimeout(flushDraft, 5000); }
}
function touchDraft() { D.dirty = true; clearTimeout(D.timer); D.timer = setTimeout(flushDraft, 900); const e = $('#saved'); if (e) e.textContent = 'Kaydediliyor'; gaps(); }
const gapList = (l) => l.flatMap((x) => x.t.match(/\[[^\]\n]{2,80}\]/g) || []);
function gaps() {
  const e = $('#gaps'); if (!e) return;
  const g = [...new Set(gapList(D.l))], b = D.l.filter((x) => !x.t.trim()).length;
  e.hidden = !g.length && !b;
  e.textContent = [b ? `${b} bölüm boş.` : '', g.length ? `Doldurmanız gereken yerler: ${g.join(', ')}` : ''].filter(Boolean).join(' ');
}
function draftPage(id) {
  const d = find('drafts', id);
  if (!d) return empty('Taslak bulunamadı', 'Silinmiş olabilir.', '<a class="btn" href="#/prosedurler">Prosedürlere dön</a>');
  const { l, busy: bz } = openDraft(id), p = d.procedure_id && find('procedures', d.procedure_id);
  return `<a class="back" href="#/prosedurler">${ic('left')}Prosedürler</a>` + head(esc(d.name), '', `<button class="btn" data-act="draft" data-id="${id}">${ic('edit')}Bilgiler</button>${S.ai ? `<button class="btn p" data-act="${bz ? 'dstop' : 'dwrite'}" data-id="${id}">${ic(bz ? 'stop' : 'spark')}${bz ? 'Durdur' : 'Boşları yaz'}</button>` : ''}`)
    + `<div class="bar"><div class="seg">${pick(DST).map(([k, x]) => `<button data-act="dstat" data-v="${k}" aria-pressed="${d.status === k}">${x}</button>`).join('')}</div><span class="mute small" id="saved" role="status"></span></div>
    ${p ? `<p class="small mute" style="margin-bottom:12px">Dosyalandı: ${esc([p.code, p.name].filter(Boolean).join(', '))}</p>` : ''}<div class="hint" id="gaps" hidden></div>
    ${l.map((x, i) => `<section class="card sec" data-i="${i}"><div class="sech"><b>${i + 1}.</b><input data-dh="${i}" value="${esc(x.h)}" aria-label="${i + 1}. bölüm başlığı"><button class="ib s" data-act="dmv" data-i="${i}" aria-label="Yukarı taşı" ${i ? '' : 'disabled'}>${ic('up')}</button><button class="ib s" data-act="ddel" data-i="${i}" aria-label="Bölümü sil">${ic('trash')}</button></div>
      <textarea class="big" data-dt="${i}" aria-label="${esc(x.h)} metni" placeholder="${bz ? 'Yazılıyor' : 'Metni yazın veya yapay zekâya yazdırın'}">${esc(x.t)}</textarea>${S.ai ? `<button class="btn sm" data-act="done1" data-i="${i}" ${bz ? 'disabled' : ''}>${ic('spark')}${x.t.trim() ? 'Yeniden yaz' : 'Bu bölümü yaz'}</button>` : ''}</section>`).join('')}
    <form class="inl" data-addsec="1" style="margin-top:14px"><input name="v" placeholder="Yeni başlık" aria-label="Yeni başlık" autocomplete="off" required><button class="btn">${ic('plus')}Ekle</button></form>
    <div class="acts fin"><button class="btn" data-act="dword">Word indir</button><button class="btn" data-act="dpdf">PDF indir</button><button class="btn p" data-act="dfile">${ic('folder')}Dosyala</button></div>`;
}
async function writeSection(i, id) {
  const d = find('drafts', id), l = D.l, x = l[i];
  const others = l.filter((o, k) => k !== i && o.t.trim()).map((o) => `${o.h}: ${o.t.replace(/\s+/g, ' ').slice(0, 700)}`).join('\n');
  const { text } = await api('ai/section', 'POST', { name: d.name, kind: d.kind, notes: d.notes, heading: x.h, headings: l.map((o) => o.h), others });
  if (D?.id !== id || !l.includes(x)) return;
  x.t = text;
  const k = l.indexOf(x), e = $(`[data-dt="${k}"]`);
  if (e) { e.value = text; growBig(e); }
  touchDraft();
}
async function writeDraft(id, only) {
  if (D?.busy || !find('drafts', id)) return;
  const me = openDraft(id); me.busy = true; render();
  try {
    const todo = only != null ? [me.l[only]] : me.l.filter((x) => !x.t.trim());
    if (!todo.length) { toast('Boş bölüm yok. Tek bölümü "Yeniden yaz" ile yenileyebilirsiniz.'); return; }
    for (const [n, x] of todo.entries()) {
      if (!me.busy || D !== me) return;
      const i = me.l.indexOf(x);
      if (i < 0 || (only == null && x.t.trim())) continue;
      const e = $('#saved'); if (e) e.textContent = `${x.h} yazılıyor (${n + 1}/${todo.length})`;
      $(`.sec[data-i="${i}"]`)?.classList.add('wr');
      try { await writeSection(i, id); } finally { document.querySelectorAll('.wr').forEach((w) => w.classList.remove('wr')); }
    }
    toast('Yazıldı, kontrol edin');
  } catch (e) { toast(e.message, true); } finally { me.busy = false; await flushDraft(); if (D === me && S) render(); }
}
const growBig = (t) => { t.style.height = 'auto'; t.style.height = Math.max(96, t.scrollHeight + 2) + 'px'; };
const fileName = (s) => s.replace(/[^\p{L}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 90) || 'dokuman';
const draftDoc = (d, info = []) => ({ name: d.name, info: [...info, ['Türü', d.kind || 'Prosedür']], sections: D.l });
function fileDraft() {
  const d = find('drafts', D.id), old = d.procedure_id && find('procedures', d.procedure_id), g = gapList(D.l).length, b = D.l.filter((x) => !x.t.trim()).length;
  form({
    title: 'Dokümanı dosyala', btn: 'Dosyala', ok: 'Dosyalandı', row: old || {},
    hint: `<div class="hint">${g || b ? `${[b ? `${b} bölüm boş` : '', g ? `${g} yer doldurulmamış` : ''].filter(Boolean).join(', ')}. Yine de dosyalayabilirsiniz.` : 'Doküman, Word dosyasıyla birlikte Dokümanlar listesine eklenir.'}</div>`,
    fields: [{ k: 'code', l: 'Doküman kodu' }, { k: 'rev', l: 'Revizyon no', def: '00' }, { k: 'published', l: 'Yayımlanma tarihi', t: 'date', def: isoDay() }, { k: 'revised', l: 'Revizyon tarihi', t: 'date' }],
    save: async (v) => {
      await flushDraft();
      const r = await api('t/procedures' + (old ? '/' + old.id : ''), old ? 'PUT' : 'POST', { name: d.name, kind: d.kind, ...v });
      const info = [['Doküman kodu', v.code], ['Revizyon no', v.rev], ['Yayımlanma tarihi', v.published && fd(v.published)], ['Revizyon tarihi', v.revised && fd(v.revised)]].filter((x) => x[1]);
      const f = window.Docs.docx(draftDoc(d, info));
      await api('t/drafts/' + d.id, 'PUT', { procedure_id: r.id, status: 'dosya' });
      await api(`files?owner=procedures&id=${r.id}`, 'POST', f, { 'content-type': f.type, 'x-file-name': encodeURIComponent(`${fileName([v.code, d.name, v.rev && `Rev ${v.rev}`].filter(Boolean).join(' '))}.docx`) });
      await refresh();
    },
  });
}
// Doküman sisteminden kopyalanan listeyi topluca ekler
function importList() {
  form({
    title: 'Listeden ekle', btn: 'Listeyi oku', ok: '',
    hint: `<div class="hint"><p>Doküman yönetim sistemindeki tabloyu kopyalayıp yapıştırın veya liste dosyasını seçin. Kodu kayıtlı olanlar yeniden eklenmez.</p><label class="btn sm upb">${ic('clip')}Dosya seç<input type="file" data-listfile="1" accept=".txt,.tsv,.csv,text/plain" aria-label="Liste dosyası seç"></label></div>`,
    fields: [{ k: 'text', l: 'Liste', t: 'area', req: 1, w: 1 }],
    save: async (v) => {
      const rows = window.Docs.parse(v.text);
      if (!rows.length) throw new Error('Listede doküman bulunamadı. Tabloyu doküman kodu sütunuyla birlikte kopyalayın.');
      const have = new Set(S.procedures.map((p) => p.code)), nw = rows.filter((x) => !have.has(x.code)).length;
      setTimeout(() => confirmBox(`${rows.length} doküman bulundu`, `${nw} yeni doküman eklenecek${rows.length - nw ? `, kayıtlı ${rows.length - nw} dokümanın revizyon bilgisi güncellenecek` : ''}.`, async () => {
        const r = await api('import', 'POST', { rows }); await refresh(); toast(`${r.added} doküman eklendi`);
      }, 'Ekle'), 0);
    },
  });
}
// Dosya adında kod varsa ilgili dokümana ekler, yoksa yeni doküman açar
async function bulkFiles(fs) {
  const big = fs.find((f) => f.size > 20 * 1024 * 1024);
  if (big) throw new Error(`${big.name} 20 MB sınırını aşıyor.`);
  let a = 0, n = 0;
  try {
    for (const [i, f] of fs.entries()) {
      toast(`Dosya yükleniyor ${i + 1}/${fs.length}`);
      let id = window.Docs.match(f.name, S.procedures)?.id;
      if (id) a++; else { id = (await api('t/procedures', 'POST', { name: f.name.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').trim() || f.name, kind: 'Prosedür' })).id; n++; }
      await api(`files?owner=procedures&id=${id}`, 'POST', f, { 'content-type': f.type || 'application/octet-stream', 'x-file-name': encodeURIComponent(f.name) });
    }
  } finally { await refresh(); }
  toast([a ? `${a} dosya kayıtlı dokümana eklendi` : '', n ? `${n} yeni doküman açıldı` : ''].filter(Boolean).join(', '));
}

const PAGES = {
  arama: {
    top: () => head('Gelişmiş Arama', 'İşler, prosedürler, firmalar, teklifler, siparişler, programlar ve hepsinin dosyalarında arar.', '')
      + `<form class="card quick" data-find="1"><div class="inl"><input type="search" name="title" data-f="aq" value="${esc(F.aq)}" placeholder="Kelime yazın veya soru sorun" aria-label="Gelişmiş arama" autocomplete="off" enterkeyhint="search">${S.ai ? `<button class="btn p" ${F.busy ? 'disabled' : ''}>${ic('spark')}${F.busy ? 'Aranıyor' : 'Yapay zekâya sor'}</button>` : ''}</div></form>
      <details class="card filt" ${F.af || F.at ? 'open' : ''}><summary>Tarih aralığı</summary><div class="rng"><input type="date" data-f="af" value="${F.af || ''}" aria-label="Başlangıç"><span>–</span><input type="date" data-f="at" value="${F.at || ''}" aria-label="Bitiş"></div></details>
      <section class="card scanb ${S.scan.on ? '' : 'off'}"><div class="t"><b>Dosyaların içinde ara</b><p class="mute small" id="scanst">${S.scan.on ? scanText() : 'Kapalı. Açarsanız işlere, prosedürlere, firmalara, tekliflere ve programlara eklediğiniz tüm dosyaların içindeki yazılar da aranır. Dosyalar Cloudflare yapay zekâsıyla okunur.'}</p></div>${S.ai ? `<button class="btn sm ${S.scan.on ? '' : 'p'}" data-act="scantog">${S.scan.on ? 'Kapat' : 'Dosyaları tara'}</button>` : '<span class="mute small">Yapay zekâ kapalı</span>'}</section>`,
    list: () => {
      const q = (F.aq || '').trim(), t = Search.tokens(q), a = FS.ans;
      const ans = a ? `<section class="card ans"><div class="ch"><h2>${esc(a.q)}</h2><div class="r"><button class="ib s" data-act="ansf" aria-label="Yanıtı kapat">${ic('x')}</button></div></div><p class="pre">${esc(a.text)}</p>${a.src.length ? `<h3>Dayandığı kayıtlar</h3>${a.src.map((x) => hitRow(x, a.t)).join('')}` : ''}</section>` : '';
      if (!t.length) return ans || empty('Ne arıyorsunuz?', 'Örneğin bir firma adı, doküman kodu veya "disk imha tutanağı" yazın. Soru da sorabilirsiniz: "MATLAB lisansı ne zaman bitiyor?"');
      const all = findAll(t, false, FS.q === (F.aq || '') ? FS.files : []).filter((x) => (!F.af || (x.date && x.date >= F.af)) && (!F.at || (x.date && x.date <= F.at)));
      const cnt = Object.keys(GR).map((k) => [k, all.filter((x) => x.g === k).length]).filter((x) => x[1]), cur = cnt.some((x) => x[0] === F.ag) ? F.ag : '', r = all.filter((x) => !cur || x.g === cur);
      const wait = FS.busy ? '<p class="mute small" style="margin:12px 2px">Dosyaların içi aranıyor</p>' : '';
      return ans + (all.length ? `<div class="bar" ${ans ? 'style="margin-top:14px"' : ''}>${seg('ag', [['', `Tümü ${all.length}`], ...cnt.map(([k, n]) => [k, `${GR[k]} ${n}`])], cur)}</div>` + paged('ar', r, (l) => `<div class="card">${l.map((x) => hitRow(x, t)).join('')}</div>`) + wait
        : a?.q === q ? '' : wait || `<div ${ans ? 'style="margin-top:14px"' : ''}>${empty('Sonuç yok', t.length > 1 ? 'Kelimelerin hepsinin geçtiği kayıt bulunamadı. Daha az kelimeyle deneyin veya yapay zekâya sorun.' : S.scan.on ? 'Farklı bir kelimeyle deneyin.' : 'Farklı bir kelimeyle deneyin veya dosya taramasını açın.')}</div>`);
    },
  },
  programlar: {
    top: () => head('Programlar', 'Hangi programa nereden, hangi hesapla girilir ve işler nasıl yapılır.', addBtn('prog', 'Yeni')) + (S.programs.length > 3 ? `<div class="bar">${search('gq')}</div>` : ''),
    list: () => {
      const r = S.programs.filter((x) => hit(F.gq, x.name, x.vendor, x.account, x.license, x.note, x.flows)).sort((a, b) => a.name.localeCompare(b.name, 'tr'));
      if (!r.length) return S.programs.length ? empty('Sonuç yok', 'Aramaya uyan program bulunmuyor.') : empty('Henüz program yok', 'Kullandığınız programları ekleyin, giriş bilgilerini ve iş akışlarını içine yazın.', '<button class="btn p" data-act="prog3">MATLAB, SolidWorks ve Adobe ekle</button>');
      return paged('g', r, (l) => `<div class="fold">${l.map((x) => `<a href="#/programlar/${x.id}"><div class="fh">${ic('app')}<b>${esc(x.name)}</b></div><div class="meta">${x.account ? `<span>${esc(x.account)}</span>` : '<span class="tag a">Hesap yazılmamış</span>'}</div><div class="meta"><span>${flowsOf(x).length} iş akışı</span>${endTag(x.expires)}</div></a>`).join('')}</div>`);
    },
  },
  firmalar: {
    top: () => head('Firma Dosyaları', 'Sözleşme, fatura, servis formu ve yazışmalar.', addBtn('firm', 'Yeni firma')) + (S.firms.length > 3 ? `<div class="bar">${search('hq')}</div>` : ''),
    list: () => {
      const r = S.firms.filter((x) => hit(F.hq, x.name, x.contact, x.note, ...docsOf(x.id).flatMap((d) => [d.title, d.kind]))).sort((a, b) => a.name.localeCompare(b.name, 'tr'));
      if (!r.length) return S.firms.length ? empty('Sonuç yok', 'Aramaya uyan firma veya belge bulunmuyor.') : empty('Henüz firma yok', 'Firmayı ekleyin, belgelerini içine yükleyin.');
      return paged('h', r, (l) => `<div class="fold">${l.map((x) => { const d = docsOf(x.id), n = d.filter((y) => y.valid_until && daysTo(y.valid_until) >= -30).sort(by('valid_until'))[0]; return `<a href="#/firmalar/${x.id}"><div class="fh">${ic('firm')}<b>${esc(x.name)}</b></div>${x.contact ? `<div class="meta"><span>${esc(x.contact)}</span></div>` : ''}<div class="meta"><span>${d.length} belge</span>${n ? endTag(n.valid_until) : ''}</div></a>`; }).join('')}</div>`);
    },
  },
  rapor: () => {
    const A = actNow(), R = repOf(A), oz = A.type === 'ozel', an = F.ans;
    const li = (t, n, b) => (n ? `<section class="card"><div class="ch"><h2>${t}</h2><span class="tag">${n}</span></div>${b}</section>` : '');
    const row = (x, m, z = '') => `<div class="row"><div class="t"><b>${x}</b>${m ? `<div class="meta">${m}</div>` : ''}</div>${z}</div>`;
    return head('Faaliyet Raporu', 'Ne yaptığınızı ve neyin açık kaldığını gösterir.', `<button class="btn p" data-act="actpdf">${ic('report')}PDF indir</button>`)
      + (S.ai ? `<form class="card quick" data-ask="1"><div class="inl"><input name="title" required maxlength="300" autocomplete="off" enterkeyhint="search" placeholder="Sor: Aralık ayında neler yaptım?" aria-label="Kayıtlarıma sor">${micBtn()}<button class="btn p" ${F.busy ? 'disabled' : ''}>${ic('spark')}${F.busy ? 'Bakılıyor' : 'Sor'}</button></div></form>` : '')
      + (an ? `<section class="card ans"><div class="ch"><h2>${esc(an.q)}</h2><div class="r"><button class="ib s" data-act="ansx" aria-label="Yanıtı kapat">${ic('x')}</button></div></div><p class="pre">${esc(an.text)}</p>${an.marks.length ? `<h3>Öne çıkanlar</h3><ul>${an.marks.map((i) => find('tasks', i)).filter(Boolean).map((t) => `<li>${esc(t.title)} <span class="mute">${fd(t.done_at)}</span></li>`).join('')}</ul>` : ''}</section>` : '')
      + `<div class="bar" style="margin-top:14px"><div class="seg">${[['gunluk', 'Gün'], ['haftalik', 'Hafta'], ['aylik', 'Ay'], ['yillik', 'Yıl'], ['ozel', 'Aralık seç']].map(([k, l]) => `<button data-act="rtype" data-v="${k}" aria-pressed="${k === A.type}">${l}</button>`).join('')}</div>
        ${oz ? `<div class="rng"><input type="date" data-jump="rf" value="${isoDay(A.s)}" max="${isoDay()}" aria-label="Başlangıç"><span>–</span><input type="date" data-jump="rz" value="${isoDay(Period.shift('gunluk', A.e, -1))}" max="${isoDay()}" aria-label="Bitiş"></div>` : nav(A.type, F.rd ? asDate(F.rd) : new Date(), 'roff', 'rd')}</div>
      <section class="card"><dl class="stats">${A.stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section>
      <section class="card"><div class="ch cl"><h2>Özet</h2><div class="r">${S.ai ? `<button class="btn sm" data-act="aisum" ${F.busy ? 'disabled' : ''}>${ic('spark')}${F.busy ? 'Yazılıyor' : 'Yapay zekâ ile yaz'}</button>` : '<span></span>'}</div></div>
        <textarea data-rep="${repId(A)}" aria-label="Dönem özeti" placeholder="Bu dönemi kendi cümlelerinizle özetleyin. Yazdığınız otomatik kaydedilir ve PDF'e eklenir." style="min-height:130px">${esc(R.text)}</textarea></section>`
      + li('Öne çıkan işler', R.marks.length, R.marks.map((t) => row(esc(t.title), `${catTag(t)}<span>${fd(t.done_at)}</span>`, `<button class="ib s" data-act="unmark" data-id="${t.id}" aria-label="Öne çıkanlardan kaldır" title="Öne çıkanlardan kaldır">${ic('x')}</button>`)).join(''))
      + (A.groups.map(([c, ts]) => li(esc(c), ts.length, ts.map((t) => row(esc(t.title), `${t.description ? `<span>${esc(t.description)}</span>` : ''}<span>${fd(t.done_at)}, ${ft(t.done_at)}</span>`)).join(''))).join('') || `<div style="margin-top:14px">${empty('Bu dönemde yapılan iş kaydı yok', 'Yaptığınız işleri girdikçe rapor kendiliğinden dolar.')}</div>`)
      + li('Geciken işler', A.late.length, A.late.map((t) => row(esc(t.title), `<span class="tag r">Son tarih ${fd(t.due)}</span>${t.postponed ? `<span class="tag a">${t.postponed} kez ertelendi</span>` : ''}`)).join(''))
      + li('Yapılmayan kontroller', A.missed.length, A.missed.map((m) => row(esc(m.text), `<span>${esc(m.list)}</span><span>${m.period}</span>`)).join(''))
      + li('Prosedür kontrolleri', A.procs.length, A.procs.map((p) => row(esc(p.name), `<span>${fd(p.created_at)}, ${ft(p.created_at)}</span>${p.note ? `<span>${esc(p.note)}</span>` : ''}`)).join(''))
      + li('Satın alma', A.orders.length, A.orders.map((x) => row(esc(x.product), `<span>${fd(x.order_date)}</span>${x.reason ? `<span>${esc(x.reason)}</span>` : ''}`)).join(''));
  },
  '': () => {
    const t = openTasks().slice(0, 6), ls = lists(), pr = S.procedures.map((p) => [p, procState(p)]).filter((x) => x[1].due);
    const fo = S.folders.filter((f) => !['alindi', 'iptal'].includes(f.stage)).sort(by('created_at', -1));
    const none = (x) => `<p class="mute small">${x}</p>`;
    const h = (x, u) => `<div class="ch"><h2>${x}</h2><div class="r"><a class="small" href="#/${u}">Tümünü gör</a></div></div>`;
    return head(S.name ? `Merhaba, ${esc(S.name.split(' ')[0])}` : 'Anasayfa', '', '') + quickLine('bitti') + `<a class="findb" href="#/arama">${ic('search')}<span><b>Gelişmiş arama</b><small>Tüm kayıtlar ve dosyaların içi</small></span>${ic('right')}</a>` + weekDots() + `<div class="grid2">
      <section class="card">${h('Yapılacak işler', 'yapilacaklar')}${t.map((x) => taskRow(x, false)).join('') || none('Bekleyen iş yok.')}</section>
      <section class="card">${h('Checklist', 'checklist')}${ls.map((l) => {
        const k = Period.key(l.period, new Date()), its = items(l.id), n = its.filter((i) => chk(i.id, k)).length;
        return `<div class="row"><div class="t"><b>${esc(l.name)}</b><div class="meta"><span>${Period.label(l.period, new Date())}</span></div></div><span class="tag ${its.length && n === its.length ? 'g' : 'a'}">${n}/${its.length}</span></div>`;
      }).join('') || none('Henüz liste yok.')}</section>
      <section class="card">${h('Kontrol zamanı gelen prosedürler', 'prosedurler')}${pr.map(([p, s]) => `<div class="row"><div class="t"><b>${esc(p.name)}</b><div class="meta"><span>${s.last ? 'Son kontrol ' + fd(s.last.created_at) : 'Hiç kontrol edilmedi'}</span></div></div><button class="btn sm" data-act="pcheck" data-id="${p.id}">Kontrol ettim</button></div>`).join('') || none('Bekleyen kontrol yok.')}</section>
      <section class="card">${h('Süren teklifler', 'teklifler')}${fo.slice(0, 6).map((f) => `<div class="row"><div class="t"><b><a href="#/teklifler/${f.id}" style="color:inherit;text-decoration:none">${esc(f.name)}</a></b><div class="meta"><span>${S.offers.filter((o) => o.folder_id === f.id).length} teklif</span></div></div>${tag(FST, f.stage)}</div>`).join('') || none('Süren teklif yok.')}</section>${ending().length ? `<section class="card"><div class="ch"><h2>Yaklaşan bitişler</h2></div>${ending().slice(0, 6).map((x) => `<div class="row"><div class="t"><b><a href="${x.u}" style="color:inherit;text-decoration:none">${esc(x.n)}</a></b><div class="meta">${endTag(x.d)}</div></div></div>`).join('')}</section>` : ''}</div>`;
  },
  yapilacaklar: {
    top: () => head('Yapılacak İşler', '', '') + quickLine('yapilacak') + `<div class="bar">${seg('ts', [['', 'Tümü'], ['acil', `Acil ${openTasks().filter(urgent).length || ''}`.trim()], ['normal', 'Normal'], ['devam', 'Devam ediyor'], ['gec', 'Geciken']], F.ts || '')}${catSel('tc', 'tasks')}${search('tq')}</div>`,
    list: () => {
      const r = openTasks().filter((t) => (!F.ts || (F.ts === 'acil' ? urgent(t) : F.ts === 'normal' ? !urgent(t) : F.ts === 'gec' ? t.due && t.due < isoDay() : t.status === F.ts)) && (!F.tc || t.category_id === F.tc) && hit(F.tq, t.title, t.description));
      return r.length ? paged('t', r, (x) => `<div class="card">${x.map((t) => taskRow(t)).join('')}</div>`) : openTasks().length ? empty('Sonuç yok', 'Bu filtreye uyan iş bulunmuyor.') : empty('Bekleyen iş yok', 'Aklınızdaki ilk işi ekleyin.');
    },
  },
  yapilanlar: {
    top: () => {
      const v = F.dv || '', d = F.dd ? asDate(F.dd) : new Date();
      return head('Yaptığım İşler', '', `<a class="btn" href="#/rapor">${ic('report')}Faaliyet raporu</a>`) + quickLine('bitti')
        + `<div class="bar">${seg('dv', [['', 'Tümü'], ['gunluk', 'Gün'], ['haftalik', 'Hafta'], ['aylik', 'Ay']], v)}${v ? nav(v, d, 'dmove', 'dd') : ''}${catSel('dc', 'tasks')}${search('dq')}</div>`;
    },
    list: () => {
      const v = F.dv || '', s = v && Period.start(v, F.dd ? asDate(F.dd) : new Date()), e = v && Period.shift(v, s, 1);
      const r = S.tasks.filter((t) => t.status === 'bitti' && (!v || (new Date(t.done_at) >= s && new Date(t.done_at) < e)) && (!F.dc || t.category_id === F.dc) && hit(F.dq, t.title, t.description)).sort(by('done_at', -1));
      if (!r.length) return empty('Kayıt yok', v ? 'Bu dönemde yapılan iş kaydı bulunmuyor.' : F.dq || F.dc ? 'Bu filtreye uyan iş bulunmuyor.' : 'Tamamladığınız işler burada tarih sırasıyla listelenir.');
      return paged('d', r, (x) => {
        const g = new Map();
        x.forEach((t) => { const k = isoDay(new Date(t.done_at)); g.set(k, [...(g.get(k) || []), t]); });
        return [...g].map(([k, w]) => `<div class="card"><div class="ch"><h2>${asDate(k).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })}</h2><span class="tag">${r.filter((t) => isoDay(new Date(t.done_at)) === k).length} iş</span></div>${w.map((t) => taskRow(t)).join('')}</div>`).join('');
      });
    },
  },
  checklist: () => {
    const all = lists(), used = [...new Set(all.map((l) => l.period))];
    const cur = used.includes(F.cp) ? F.cp : '';
    const ls = all.filter((l) => !cur || l.period === cur);
    return head('Checklist', 'Yaptığınız anda tarih ve saat kaydedilir.', `<button class="btn" data-act="report">${ic('report')}PDF rapor</button><a class="btn" href="#/ayarlar/checklist">${ic('gear')}Listeleri düzenle</a>`)
      + (used.length > 1 ? `<div class="bar">${seg('cp', [['', 'Tümü'], ...Object.entries(Period.NAMES).filter(([k]) => used.includes(k))], cur)}</div>` : '')
      + (ls.map((l) => {
        const { d, k, its, n } = listState(l), o = offs[l.id] || 0;
        return `<section class="card"><div class="ch cl"><h2>${esc(l.name)}</h2><span class="tag">${Period.NAMES[l.period]}</span>
          <div class="r"><div class="pn"><button class="ib s" data-act="off" data-id="${l.id}" data-v="-1" aria-label="Önceki dönem">${ic('left')}</button><span>${Period.label(l.period, d)}</span><button class="ib s" data-act="off" data-id="${l.id}" data-v="1" aria-label="Sonraki dönem" ${o >= 0 ? 'disabled' : ''}>${ic('right')}</button></div><span class="tag ${its.length && n === its.length ? 'g' : ''}">${n}/${its.length}</span></div></div>
          ${l.description ? `<p class="mute small" style="margin-bottom:8px">${esc(l.description)}</p>` : ''}
          <div class="prog"><i style="width:${its.length ? (n / its.length) * 100 : 0}%"></i></div>
          ${its.map((i) => {
            const c = chk(i.id, k);
            return `<div class="row"><button class="ck" role="checkbox" aria-checked="${!!c}" data-act="check" data-id="${i.id}" data-k="${k}" aria-label="${esc(i.text)}">${ic('check')}</button><div class="t">${c ? `<b>${esc(i.text)}</b>` : `<button class="ttl" data-act="check" data-id="${i.id}" data-k="${k}">${esc(i.text)}</button>`}${c ? `<div class="meta"><span>${fd(c.checked_at)}, saat ${ft(c.checked_at)}</span></div>${c.note ? `<div class="desc">${esc(c.note)}</div>` : ''}` : ''}</div>${c ? `<button class="ib s" data-act="cnote" data-id="${i.id}" data-k="${k}" aria-label="Not" title="Not">${ic('note')}</button>` : ''}</div>`;
          }).join('') || `<p class="mute small">${o < 0 ? 'Bu dönemde madde yoktu.' : 'Bu listede madde yok. "Listeleri düzenle" ile ekleyebilirsiniz.'}</p>`}</section>`;
      }).join('') || empty('Henüz liste yok', 'Haftalık veya aylık ilk listenizi oluşturun.', addBtn('list', 'Yeni liste')));
  },
  prosedurler: {
    top: () => {
      const tabs = `<div class="tabs" role="tablist"><button role="tab" aria-selected="${!F.pt}" data-act="filter" data-k="pt" data-v="">Dokümanlar <span>${S.procedures.length}</span></button><button role="tab" aria-selected="${F.pt === 'd'}" data-act="filter" data-k="pt" data-v="d">Yazılacaklar <span>${S.drafts.filter((d) => d.status !== 'dosya').length}</span></button><button role="tab" aria-selected="${F.pt === 'a'}" data-act="filter" data-k="pt" data-v="a">Analiz</button></div>`;
      if (F.pt === 'a') return head('Prosedür Analizi', 'Sorumluluklarınıza göre eksikler ve yapılacaklar.', S.ai ? `<button class="btn p" data-act="analyze" ${F.an ? 'disabled' : ''}>${ic('spark')}${F.an === 'genel' ? 'İnceleniyor' : 'Analiz et'}</button>` : '') + tabs;
      if (F.pt === 'd') return head('Oluşturulacak Prosedürler', 'Yazdığınız dokümanlar burada durur, hazır olunca dosyalanır.', addBtn('draft', 'Yeni yaz')) + tabs;
      const kinds = [...new Set(S.procedures.map((p) => p.kind).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
      return head('Prosedürler', 'Sorumluluğunuzdaki dokümanlar ve kontrol durumları.', addBtn('proc', 'Yeni')) + tabs
        + `<div class="acts more"><button class="btn sm" data-act="implist">${ic('list')}Listeden ekle</button><label class="btn sm upb">${ic('clip')}Dosya yükle<input type="file" multiple data-bulk="1" aria-label="Doküman dosyaları yükle" accept="${ACC}"></label>${S.procedures.length ? `<button class="btn sm" data-act="selmode" aria-pressed="${!!F.sel}">${ic('check')}${F.sel ? 'Seçimi bitir' : 'Seç'}</button>` : ''}</div>
        <div class="bar">${seg('ps', [['', 'Tümü'], ['due', 'Kontrol zamanı'], ['ok', 'Güncel'], ['noev', 'Kanıtı yok'], ['nofile', 'Dosyası yok']], F.ps || '')}${kinds.length > 1 ? `<select data-f="pk" aria-label="Tür"><option value="">Tüm türler</option>${kinds.map((k) => `<option ${F.pk === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>` : ''}${catSel('pc', 'procedures')}${search('pq')}</div>`;
    },
    list: () => {
      if (F.pt === 'a') return analysisTab();
      if (F.pt === 'd') {
        const r = [...S.drafts].sort((a, b) => (a.status === 'dosya') - (b.status === 'dosya') || by('created_at', -1)(a, b));
        if (!r.length) return empty('Henüz taslak yok', 'Adını ve ana başlıklarını yazın, yapay zekâ ilk metni hazırlasın.', addBtn('draft', 'Yeni yaz'));
        return `<div class="card">${r.map((d) => { const l = secs(d), n = l.filter((x) => x.t.trim()).length; return `<div class="row one" data-sw="drafts:${d.id}"><div class="t"><a class="ttl" href="#/prosedurler/${d.id}">${esc(d.name)}</a><div class="meta">${tag(DST, d.status)}<span>${esc(d.kind)}</span><span>${n}/${l.length} bölüm yazıldı</span><span>${fd(d.created_at)}</span></div></div></div>`; }).join('')}</div>`;
      }
      const r = procRows();
      if (!r.length) return S.procedures.length ? empty('Sonuç yok', 'Bu filtreye uyan doküman bulunmuyor.') : empty('Henüz doküman yok', 'Doküman yönetim sisteminden kopyaladığınız listeyi "Listeden ekle" ile tek seferde aktarın.');
      const n = F.sel?.size;
      return (F.sel ? `<div class="selbar"><b>${n} seçildi</b><button class="btn sm" data-act="selall">${n && n === r.length ? 'Hiçbirini seçme' : `Tümünü seç (${r.length})`}</button><button class="btn sm d" data-act="seldel" ${n ? '' : 'disabled'}>Sil</button></div>` : '')
        + paged('pr', r, (x) => `<div class="card">${x.map(([p, s]) => {
          const link = /^https?:\/\//i.test(p.link || ''), hist = S.procedure_checks.some((c) => c.procedure_id === p.id);
          return `<div class="row one" ${F.sel ? '' : `data-sw="procedures:${p.id}"`}>${F.sel ? `<button class="ck" role="checkbox" aria-checked="${F.sel.has(p.id)}" data-act="selone" data-id="${p.id}" aria-label="${esc(p.name)}">${ic('check')}</button>` : ''}
          <div class="t">${F.sel ? `<button class="ttl" data-act="selone" data-id="${p.id}">${esc(p.name)}</button>` : `<a class="ttl" href="#/dokuman/${p.id}">${esc(p.name)}</a>`}${p.description ? `<div class="desc">${esc(p.description)}</div>` : ''}
          <div class="meta">${p.code ? `<b>${esc(p.code)}</b>` : ''}${p.kind ? `<span class="tag">${esc(p.kind)}</span>` : catTag(p)}${evOf(p.id).length ? `<span class="tag g">${evOf(p.id).length} kanıt</span>` : ''}${p.rev || p.published ? `<span>${p.rev ? `Rev. ${esc(p.rev)}` : ''}${p.revised || p.published ? `${p.rev ? ', ' : ''}${fd(p.revised || p.published)}` : ''}</span>` : ''}${link ? `<a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">Bağlantıyı aç</a>` : ''}</div>
          ${p.period_months || s.last ? `<div class="meta">${procTag(s)}<span>${s.last ? `Son kontrol ${fd(s.last.created_at)}` : 'Hiç kontrol edilmedi'}${s.next ? `, sonraki ${fd(s.next.toISOString())}` : ''}</span></div>` : ''}${hasFile('procedures', p.id) ? fileBox('procedures', p.id, false) : ''}</div>
          ${F.sel ? '' : `<div class="ra">${hist ? `<button class="ib s" data-act="phist" data-id="${p.id}" aria-label="Kontrol geçmişi" title="Kontrol geçmişi">${ic('todo')}</button>` : ''}<button class="ib s" data-act="pcheck" data-id="${p.id}" aria-label="Kontrol ettim" title="Kontrol ettim">${ic('done')}</button>${clip('procedures', p.id)}</div>`}</div>`;
        }).join('')}</div>`);
    },
  },
  siparisler: {
    top: () => head('Satın Alma', 'Siparişleriniz ve gerekçeleri.', addBtn('order', 'Yeni sipariş')) + `<div class="bar">${seg('os', [['', 'Tümü'], ...pick(OST)], F.os || '')}${catSel('oc', 'orders')}${search('oq')}</div>`,
    list: () => {
      const r = S.orders.filter((o) => (!F.os || o.status === F.os) && (!F.oc || o.category_id === F.oc) && hit(F.oq, o.product, o.supplier, o.reason, o.note)).sort((a, b) => by('order_date', -1)(a, b) || by('created_at', -1)(a, b));
      if (!r.length) return S.orders.length ? empty('Sonuç yok', 'Bu filtreye uyan sipariş bulunmuyor.') : empty('Henüz sipariş yok', 'İlk siparişinizi ekleyin veya bir teklifi siparişe dönüştürün.');
      return paged('o', r, (r) => `<div class="card tcard"><table class="to"><thead><tr><th>Ürün</th><th>Firma</th><th>Miktar</th><th class="num">Tutar</th><th>Tarih</th><th>Durum</th><th></th></tr></thead><tbody>${r.map((o) => `<tr data-sw="orders:${o.id}"><td><b style="font-weight:500">${esc(o.product)}</b>${o.reason ? `<div class="desc">Gerekçe: ${esc(o.reason)}</div>` : ''}${o.note ? `<div class="desc">Not: ${esc(o.note)}</div>` : ''}<div class="meta">${catTag(o)}${o.folder_id ? `<a href="#/teklifler/${o.folder_id}">Teklifleri gör</a>` : ''}</div>${fileBox('orders', o.id)}</td>
        <td ${o.supplier ? 'data-l="Firma"' : ''}>${esc(o.supplier)}</td><td ${o.quantity ? 'data-l="Miktar"' : ''}>${esc(o.quantity)}</td><td class="num" ${o.amount != null ? 'data-l="Tutar"' : ''}>${money(o.amount, o.currency)}</td><td ${o.order_date ? 'data-l="Tarih"' : ''}>${fd(o.order_date)}</td><td data-l="Durum">${tag(OST, o.status)}</td><td class="act">${eb('order', o.id)}</td></tr>`).join('')}</tbody></table></div>`);
    },
  },
  teklifler: {
    top: () => head('Teklifler', 'Her ürün için bir klasör, içinde firmalardan gelen teklifler.', addBtn('folder', 'Yeni klasör')) + `<div class="bar">${seg('fs', [['', 'Tümü'], ...pick(FST)], F.fs || '')}${catSel('fc', 'folders')}${search('fq')}</div>`,
    list: () => {
      const r = S.folders.filter((f) => (!F.fs || f.stage === F.fs) && (!F.fc || f.category_id === F.fc) && hit(F.fq, f.name, f.purpose, f.destination, f.reason, ...S.offers.filter((o) => o.folder_id === f.id).map((o) => o.company))).sort(by('created_at', -1));
      if (!r.length) return S.folders.length ? empty('Sonuç yok', 'Bu filtreye uyan klasör bulunmuyor.') : empty('Henüz teklif klasörü yok', 'Teklif topladığınız ürün için bir klasör açın.');
      return paged('f', r, (r) => `<div class="fold">${r.map((f) => {
        const os = S.offers.filter((o) => o.folder_id === f.id), sel = os.find((o) => o.selected);
        return `<a href="#/teklifler/${f.id}"><div class="fh">${ic('folder')}<b>${esc(f.name)}</b></div>${tag(FST, f.stage)} ${catTag(f)}<div class="meta" style="margin-top:9px"><span>${os.length} teklif</span><span>${fd(f.created_at)}</span></div>${sel ? `<div class="meta"><span>Seçilen: ${esc(sel.company)}${sel.amount != null ? ', ' + money(sel.amount, sel.currency) : ''}</span></div>` : ''}</a>`;
      }).join('')}</div>`);
    },
  },
  ayarlar: (tab) => {
    tab = ['checklist', 'kategoriler', 'ai', 'bildirim', 'genel'].includes(tab) ? tab : 'checklist';
    const tabs = `<div class="bar"><div class="seg">${[['checklist', 'Checklist listeleri'], ['kategoriler', 'Kategoriler'], ['ai', 'Yapay zekâ'], ['bildirim', 'Bildirim'], ['genel', 'Hesap']].map(([k, l]) => `<button data-act="go" data-v="#/ayarlar/${k}" aria-pressed="${k === tab}">${l}</button>`).join('')}</div></div>`;
    const quick = (t, extra, ph) => `<form class="inl" data-quick="${t}" ${extra}><input name="v" placeholder="${ph}" aria-label="${ph}" required autocomplete="off"><button class="btn" aria-label="Ekle">${ic('plus')}Ekle</button></form>`;
    const mv = (t, id, i, n) => `<button class="ib s" data-act="move" data-t="${t}" data-id="${id}" data-v="-1" aria-label="Yukarı taşı" ${i ? '' : 'disabled'}>${ic('up')}</button><button class="ib s" data-act="move" data-t="${t}" data-id="${id}" data-v="1" aria-label="Aşağı taşı" ${i < n - 1 ? '' : 'disabled'}>${ic('down')}</button>`;
    let b;
    if (tab === 'checklist') {
      b = lists().map((l, li, la) => `<section class="card"><div class="ch cl"><h2>${esc(l.name)}</h2><span class="tag g">${Period.NAMES[l.period]}</span><div class="r"><span class="mv">${mv('cl_lists', l.id, li, la.length)}</span>${eb('list', l.id, 'Listeyi düzenle')}</div></div>
        ${items(l.id).map((i, x, a) => `<div class="set-i"><span>${esc(i.text)}</span>${mv('cl_items', i.id, x, a.length)}${eb('item', i.id, 'Maddeyi düzenle')}</div>`).join('')}${quick('cl_items', `data-list="${l.id}"`, 'Yeni kontrol maddesi')}</section>`).join('') || empty('Henüz liste yok', 'Haftalık veya aylık ilk listenizi oluşturun.');
    } else if (tab === 'kategoriler') {
      b = `<div class="grid2">${[['tasks', 'İşler'], ['procedures', 'Prosedürler'], ['orders', 'Satın alma'], ['folders', 'Teklifler']].map(([t, l]) => `<section class="card"><div class="ch"><h2>${l}</h2></div>${cats(t).map((c) => `<div class="set-i"><span>${esc(c.name)}</span>${eb('cat', c.id)}</div>`).join('') || '<p class="mute small none">Kategori yok.</p>'}${quick('categories', `data-type="${t}"`, 'Yeni kategori')}</section>`).join('')}</div>`;
    } else if (tab === 'bildirim') {
      const st = pushState(), rowx = (x, y, z = '') => `<div class="row" style="align-items:center"><div class="t"><b>${x}</b><div class="meta">${y}</div></div>${z}</div>`;
      b = `<section class="card">${st === 'on' ? rowx('Bu cihazda açık', 'Saat girdiğiniz işler zamanında, günlük özet günde bir kez gelir.', '<button class="btn sm" data-act="pushoff">Kapat</button>')
        : st === 'off' ? rowx('Bu cihazda kapalı', 'Açınca telefonunuz izin isteyecek.', `<button class="btn sm p" data-act="pushon" ${F.busy ? 'disabled' : ''}>Bildirimleri aç</button>`)
          : rowx('Bu cihazda kullanılamıyor', { install: 'iPhone\'da bildirim için panel ana ekrana eklenmiş olmalı: Safari\'de Paylaş > Ana Ekrana Ekle, sonra paneli oradan açın.', denied: 'Bildirim izni reddedilmiş. Telefonun Ayarlar > Bildirimler bölümünden, bilgisayarda tarayıcının site ayarlarından izin verin.', none: 'Bu tarayıcı bildirimleri desteklemiyor.', wait: 'Panel güncelleniyor, birkaç dakika sonra yeniden açın.' }[st])}
        ${S.push ? rowx('Günlük özet saati', 'Türkiye saatiyle.', `<select data-push="hour" aria-label="Bildirim saati" style="width:auto">${Array.from({ length: 15 }, (_, i) => i + 7).map((h) => `<option value="${h}" ${h === S.push.hour ? 'selected' : ''}>${p2(h)}:00</option>`).join('')}</select>`) + rowx('Hafta sonu', 'Cumartesi ve pazar da gönder.', `<button class="btn sm" data-act="pushwe" role="switch" aria-checked="${S.push.weekend}">${S.push.weekend ? 'Açık' : 'Kapalı'}</button>`) : ''}
        ${st === 'on' ? rowx('Deneme', 'Bu cihaza hemen bir bildirim gönderir.', '<button class="btn sm" data-act="pushtest">Gönder</button>') : ''}</section>
        <section class="card"><div class="ch"><h2>Neler hatırlatılır</h2></div><p class="small" style="margin-bottom:8px"><b>Saatli hatırlatma:</b> Yapılacak işe gün ve saat girerseniz bildirim o saatte, işin adıyla gelir. Hafta sonu ve günlük saat ayarından etkilenmez.</p><p class="small"><b>Günlük özet:</b></p><ul class="plain"><li>Bekleyen acil işler</li><li>Geciken, bugün ve yarın bitecek işler</li><li>Bekleyen checklist maddeleri: günlükler her gün, haftalıklar perşembeden, aylıklar ayın son 5 gününden itibaren</li><li>Kontrol zamanı gelen prosedürler</li><li>Lisans ve sözleşme bitişleri: 30, 14, 7 ve 1 gün kala, bir de son gün</li><li>Öğleden sonraki saatlerde, o gün hiç iş kaydı girilmediyse</li></ul><p class="mute small" style="margin-top:8px">Günlük özette iş başlıkları görünmez, yalnızca sayılar yazar. Lisans ve sözleşme adları görünür.</p></section>`;
    } else if (tab === 'ai') {
      const n = AIT.reduce((a, t) => a + S[t].filter(noCat).length, 0);
      b = `<section class="card"><div class="row" style="align-items:center"><div class="t"><b>Yapay zekâ</b><div class="meta">Yazım hatalarını düzeltir, kategori seçer, sesinizi yazıya çevirir ve faaliyet özetini yazar.</div></div><button class="btn sm" data-act="aitog" role="switch" aria-checked="${S.ai}">${S.ai ? 'Açık' : 'Kapalı'}</button></div>
        <div class="row" style="align-items:center"><div class="t"><b>Kategorisiz kayıtlar</b><div class="meta">${n ? `${n} kayıt bekliyor.` : 'Bekleyen kayıt yok.'}</div></div>${n && S.ai ? `<button class="btn sm" data-act="aiall" ${F.busy ? 'disabled' : ''}>${F.busy ? 'Çalışıyor' : 'Sınıflandır'}</button>` : ''}</div>
        <div class="row"><div class="t"><b>Neler gönderilir</b><div class="desc">Kaydın başlığı ve açıklaması, mikrofonla kaydettiğiniz ses (saklanmaz), rapora sorduğunuz soru, kategori adları, elle kategori seçtiğiniz son 20 kaydın başlığı ve raporda dönemin iş, prosedür, sipariş ve kontrol adları Cloudflare Workers AI'a gider. Prosedür yazdırırken dokümanın adı, başlıkları, notlarınız ve yazılmış bölümleri de gider. Program iş akışını adımlara çevirirken yazdığınız anlatım gider. Prosedür analizinde o dokümanın dosya metni ile kanıtların adı, tarihi ve notu gider. Gelişmiş aramadaki dosya taraması açıkken yüklediğiniz tüm dosyaların içeriği, arama kutusundan yapay zekâya sorarsanız sorunuz ve ilgili kayıtlar (tutarlar dahil) gider. Dosya taramasını Gelişmiş Arama sayfasından kapatabilirsiniz. Panel şifreniz hiçbir zaman gönderilmez.</div></div></div>
        <div class="row"><div class="t"><b>Nasıl öğrenir</b><div class="desc">Yanlış seçilen kategoriyi düzelttiğinizde sonraki seçimlerde örnek alınır.</div></div></div></section>`;
    } else {
      b = `<section class="card">${[['Ad', S.name ? esc(S.name) : 'Belirtilmedi', '<button class="btn sm" data-act="name">Değiştir</button>'],
        ['Şifre', 'Değiştirince diğer cihazlardaki oturumlar kapanır.', '<button class="btn sm" data-act="pass">Değiştir</button>'],
        ['Yedek', 'Tüm kayıtları tek dosya olarak indirir. Eklediğiniz belgeler yedeğe dahil değildir.', '<button class="btn sm" data-act="backup">İndir</button>'],
        ['Oturum', 'Bu cihazdaki oturumu kapatır.', '<button class="btn sm" data-act="logout">Çıkış yap</button>'],
      ].map(([x, y, z]) => `<div class="row" style="align-items:center"><div class="t"><b>${x}</b><div class="meta">${y}</div></div>${z}</div>`).join('')}</section>`;
    }
    return head('Ayarlar', '', tab === 'checklist' ? addBtn('list', 'Yeni liste') : '') + tabs + b;
  },
};
function folderPage(id) {
  const f = find('folders', id);
  if (!f) return empty('Klasör bulunamadı', 'Silinmiş olabilir.', '<a class="btn" href="#/teklifler">Tekliflere dön</a>');
  const os = S.offers.filter((o) => o.folder_id === id).sort((a, b) => (b.selected - a.selected) || by('offer_date', -1)(a, b));
  const kv = [['Teklifin amacı', f.purpose], ['Nereye alınıyor', f.destination], ['Neden alınıyor', f.reason], ['Son durum / not', f.note]].filter((x) => x[1]);
  const od = S.orders.filter((o) => o.folder_id === id);
  return `<a class="back" href="#/teklifler">${ic('left')}Teklifler</a>` + head(esc(f.name), '', `<button class="btn" data-act="folder" data-id="${id}">${ic('edit')}Düzenle</button>${addBtn('offer', 'Teklif ekle', `data-fid="${id}"`)}`)
    + `<section class="card"><div class="ch cl" style="margin-bottom:${kv.length ? 14 : 0}px"><h2>Bilgiler</h2>${catTag(f)}<div class="r"><select data-stage="${id}" aria-label="Aşama" style="height:36px;width:auto">${pick(FST).map(([k, l]) => `<option value="${k}" ${k === f.stage ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
      ${kv.length ? `<dl class="kv">${kv.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}${od.length ? `<p class="small mute" style="margin-top:12px">Bu klasörden sipariş oluşturuldu: ${od.map((o) => esc(o.product)).join(', ')}. <a href="#/siparisler">Siparişlere git</a></p>` : ''}${fileBox('folders', id)}</section>
    ${os.length ? `<div class="card tcard"><table class="tf"><thead><tr><th>Firma</th><th class="num">Tutar</th><th>Tarih</th><th>Geçerlilik</th><th></th></tr></thead><tbody>${os.map((o) => {
      const old = o.valid_until && o.valid_until < isoDay();
      return `<tr data-sw="offers:${o.id}"><td><b style="font-weight:500">${esc(o.company)}</b> ${o.selected ? '<span class="tag g">Seçilen teklif</span>' : ''}${o.note ? `<div class="desc">${esc(o.note)}</div>` : ''}${fileBox('offers', o.id)}</td>
      <td class="num" ${o.amount != null ? 'data-l="Tutar"' : ''}>${o.amount != null ? `<span>${money(o.amount, o.currency)}${VAT[o.vat] ? `<br><span class="mute small">${VAT[o.vat]}</span>` : ''}</span>` : ''}</td><td ${o.offer_date ? 'data-l="Tarih"' : ''}>${fd(o.offer_date)}</td><td ${o.valid_until ? 'data-l="Geçerlilik"' : ''}>${o.valid_until ? `<span class="${old ? 'tag r' : ''}">${fd(o.valid_until)}${old ? ', süresi doldu' : ''}</span>` : ''}</td>
      <td class="act"><button class="btn sm" data-act="${o.selected ? 'toorder' : 'select'}" data-id="${o.id}">${o.selected ? 'Siparişe dönüştür' : 'Seç'}</button> ${o.selected ? eb('select', o.id, 'Seçimi kaldır', 'x') : ''}${eb('offer', o.id)}</td></tr>`;
    }).join('')}</tbody></table></div>` : `<div style="margin-top:14px">${empty('Bu klasörde teklif yok', 'Firma adı, tutar ve teklif dosyasını ekleyin.')}</div>`}`;
}

// ---------- Çerçeve ----------
const NAV = [['Genel', [['', 'Anasayfa', 'home'], ['arama', 'Gelişmiş Arama', 'search'], ['rapor', 'Faaliyet Raporu', 'report']]], ['İşler', [['yapilacaklar', 'Yapılacak İşler', 'todo'], ['yapilanlar', 'Yaptığım İşler', 'done']]],
  ['Kontroller', [['checklist', 'Checklist', 'list'], ['prosedurler', 'Prosedürler', 'doc']]], ['Satın alma', [['siparisler', 'Siparişlerim', 'cart'], ['teklifler', 'Teklifler', 'folder'], ['firmalar', 'Firma Dosyaları', 'firm']]], ['Bilgi', [['programlar', 'Programlar', 'app']]]];
const LOGO = `<span class="logo">${ic('check')}</span>`;
let page = '', lastRoute = null;
function shell() {
  const dark = document.documentElement.dataset.theme === 'dark';
  const cnt = { yapilacaklar: openTasks().length, prosedurler: S.procedures.filter((p) => procState(p).due).length,
    checklist: lists().reduce((a, l) => { const k = Period.key(l.period, new Date()); return a + items(l.id).filter((i) => !chk(i.id, k)).length; }, 0) };
  const here = page === 'dokuman' ? 'prosedurler' : page;
  const link = ([k, l, i]) => `<a class="nav ${k === here ? 'on' : ''}" href="#/${k}" ${k === here ? 'aria-current="page"' : ''}>${ic(i)}${l}${cnt[k] ? `<span class="n" aria-label="${cnt[k]} bekleyen">${cnt[k]}</span>` : ''}</a>`;
  const bot = (k, l, i) => `<a href="#/${k}" class="${k === page ? 'on' : ''}">${ic(i)}${l}</a>`;
  return `<div class="app"><aside class="side" id="side"><div class="brand">${LOGO}<div><b>Panelim</b><small>Kişisel iş takibi</small></div></div>
    <nav aria-label="Menü">${NAV.map(([t, l]) => `<h3>${t}</h3>${l.map(link).join('')}`).join('')}</nav><div class="foot">${link(['ayarlar', 'Ayarlar', 'gear'])}</div></aside><div id="scrim" class="scrim" data-act="menu" hidden></div>
    <div class="main"><header class="top"><span class="m-brand">Panelim</span><span class="date">${new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })}</span><button class="ib" data-act="theme" aria-label="${dark ? 'Açık' : 'Koyu'} tema" title="${dark ? 'Açık' : 'Koyu'} tema">${ic(dark ? 'sun' : 'moon')}</button></header>
    <main class="page" id="page"></main></div>
    <nav class="bottom" aria-label="Alt menü">${bot('', 'Ana', 'home')}${bot('yapilanlar', 'Yaptığım', 'done')}${bot('yapilacaklar', 'Yapılacak', 'todo')}${bot('checklist', 'Checklist', 'list')}<button data-act="menu" class="${['', 'yapilanlar', 'yapilacaklar', 'checklist'].includes(page) ? '' : 'on'}">${ic('menu')}Menü</button></nav></div>`;
}
function render() {
  if (!S) return;
  const [p = '', a] = location.hash.replace(/^#\/?/, '').split('/');
  page = Object.hasOwn(PAGES, p) || p === 'dokuman' ? p : '';
  const route = page + '/' + (a || ''), y = scrollY;
  // Arka planda yenilenirken yarım kalan yazı kaybolmasın
  const same = route === lastRoute, qf = same && $('form.quick'), ae = document.activeElement;
  const keep = qf && { v: [...qf.elements].filter((x) => x.name).map((x) => [x.name, x.value]), open: $('.qd', qf)?.hidden === false };
  const foc = same && ae && $('#page')?.contains(ae) && (ae.name && ae.closest('form.quick') ? `form.quick [name=${ae.name}]` : ae.dataset?.f ? `[data-f=${ae.dataset.f}]` : ae.dataset?.rep ? '[data-rep]' : null);
  const sel = foc && ae.selectionStart != null ? [ae.selectionStart, ae.selectionEnd] : null, rep = foc === '[data-rep]' ? ae.value : null;
  const sideY = $('#side')?.scrollTop || 0;
  $('#root').innerHTML = shell();
  $('#side').scrollTop = sideY;
  const pg = page === 'teklifler' && a ? folderPage(a) : page === 'prosedurler' && a ? draftPage(a) : page === 'dokuman' ? docPage(a) : page === 'programlar' && a ? progPage(a) : page === 'firmalar' && a ? firmPage(a) : typeof PAGES[page] === 'function' ? PAGES[page](a) : PAGES[page].top() + `<div id="list">${PAGES[page].list()}</div>`;
  $('#page').innerHTML = pg;
  if (keep && $('form.quick')) {
    const f = $('form.quick');
    keep.v.forEach(([n, v]) => { if (f.elements[n]) f.elements[n].value = v; });
    if (keep.open) ACT.qmore();
    grow(f.elements.title);
  }
  if (foc && $(foc)) { const x = $(foc); if (rep != null) x.value = rep; x.focus({ preventScroll: true }); if (sel) try { x.setSelectionRange(...sel); } catch { /* bazı alanlar desteklemez */ } }
  document.querySelectorAll('#page .seg').forEach((g) => { const b = $('[aria-pressed=true]', g); if (b) g.scrollLeft = b.offsetLeft - (g.clientWidth - b.offsetWidth) / 2; });
  document.querySelectorAll('textarea.big').forEach(growBig);
  if (page === 'prosedurler' && a) { if (D) gaps(); } else if (D && !D.dirty && !D.busy) D = null;
  if (rec) drawMic();
  scrollTo(0, route === lastRoute ? y : 0);
  lastRoute = route;
}

function reportForm() {
  const n = new Date(), first = isoDay(new Date(n.getFullYear(), n.getMonth(), 1));
  form({
    title: 'Checklist raporu', btn: 'PDF indir', ok: 'Rapor hazır',
    fields: [{ k: 'listId', l: 'Liste', t: 'sel', req: 1, w: 1, def: '*', opts: [['*', 'Tüm listeler'], ...S.cl_lists.map((l) => [l.id, l.name + (l.deleted_at ? ' (kapalı)' : '')])] },
      { k: 'from', l: 'Başlangıç', t: 'date', req: 1, def: first }, { k: 'to', l: 'Bitiş', t: 'date', req: 1, def: isoDay() }],
    save: async (d) => {
      const from = asDate(d.from), to = asDate(d.to);
      if (from > to) throw new Error('Başlangıç, bitişten sonra olamaz.');
      if (to - from > 800 * 864e5) throw new Error('En fazla iki yıllık rapor alabilirsiniz.');
      await needReport();
      await window.Report.pdf(S, { listId: d.listId === '*' ? null : d.listId, from, to });
    },
  });
}

const needReport = async () => {
  if (!window.Report) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/report.js'; s.onload = ok; s.onerror = () => no(new Error('Rapor bileşeni yüklenemedi.')); document.head.append(s); });
};
const busy = (fn, ok) => run(async () => { F.busy = true; render(); try { await fn(); } finally { F.busy = false; render(); } }, ok);
const saveRep = async (id, text, marks) => {
  const r = S.reports.find((x) => x.id === id), m = marks ? JSON.stringify(marks) : r?.marks || '[]';
  await api('report', 'POST', { id, text, marks: JSON.parse(m) });
  if (r) Object.assign(r, { text, marks: m }); else S.reports.push({ id, text, marks: m });
};

// ---------- Sesle yazma: en çok 3 dakika, kayıt saklanmaz ----------
let rec = null;
const drawMic = () => document.querySelectorAll('.mic').forEach((b) => {
  b.classList.toggle('rec', !!rec); b.disabled = !!rec?.wait;
  b.innerHTML = rec?.wait ? 'Çevriliyor' : rec ? `${ic('stop')}${Math.floor(rec.sec / 60)}:${p2(rec.sec % 60)}` : MIC;
  b.setAttribute('aria-label', rec ? 'Kaydı bitir' : 'Sesle yaz');
});
const REC_MAX = 180;
function wav64(f) {
  const v = new DataView(new ArrayBuffer(44 + f.length * 2));
  const w = (o, x) => [...x].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + f.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, f.length * 2, true);
  for (let i = 0; i < f.length; i++) { const x = Math.max(-1, Math.min(1, f[i])); v.setInt16(44 + i * 2, x < 0 ? x * 32768 : x * 32767, true); }
  return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(new Blob([v])); });
}
// Uzun kaydı en fazla 50 saniyelik parçalara, sözün en sessiz yerinden böler
async function toParts(blob) {
  const AC = window.AudioContext || window.webkitAudioContext, ac = new AC();
  let buf;
  try { buf = await ac.decodeAudioData(await blob.arrayBuffer()); } finally { ac.close(); }
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * 16000)), 16000), src = off.createBufferSource();
  src.buffer = buf; src.connect(off.destination); src.start();
  const f = (await off.startRendering()).getChannelData(0), R = 16000, out = [];
  let a = 0;
  while (f.length - a > 50 * R) {
    let best = a + 50 * R, low1 = Infinity;
    for (let i = a + 38 * R; i < a + 50 * R - 4800; i += 1600) {
      let e = 0;
      for (let j = i; j < i + 4800; j += 4) e += f[j] * f[j];
      if (e < low1) { low1 = e; best = i + 2400; }
    }
    out.push(f.subarray(a, best)); a = best;
  }
  if (f.length - a > R / 2 || !out.length) out.push(f.subarray(a));
  return out;
}
// Ayrıştırılan işleri kaydetmeden önce gösterir; bölünebilir, birleştirilebilir.
// orig verilirse ilk iş o kaydın yerine geçer, diğerleri yeni kayıt olur.
const sentences = (t) => (t.match(/[^.!?;\n]+(?:[.!?;]+(?=\s|$)|[.!?;](?=\S)[^.!?;\n]*)*[.!?;]*/g) || [t]).map((x) => x.trim()).filter(Boolean)
  .reduce((l, x) => { if (l.length && /(^|\s)\d+\.$/.test(l.at(-1))) l.push(`${l.pop()} ${x}`); else l.push(x); return l; }, []);
function reviewItems(items, text, { warn = '', orig = null } = {}) {
  const td = isoDay(), base = orig?.done_at ? new Date(orig.done_at) : null, day0 = base ? isoDay(base) : td;
  let first = true;
  const row = (x) => {
    const date = x.kind === 'yapildi' && (!x.date || x.date > td) ? day0 : x.date;
    const f = document.createElement('div');
    f.className = 'rv'; f.setAttribute('role', 'group');
    f.innerHTML = `<div class="rvh"><b></b><span><button type="button" class="lnk" data-m>Üsttekiyle birleştir</button><button type="button" class="lnk" data-b>Böl</button><button type="button" class="ib s rvx" aria-label="Bu işi çıkar" title="Bu işi çıkar">${ic('trash')}</button></span></div><textarea name="t" rows="2" aria-label="İş" required>${esc(x.text)}</textarea>
      <div class="rvb"><select name="k" aria-label="Tür"><option value="yapildi" ${x.kind === 'yapildi' ? 'selected' : ''}>Yaptım</option><option value="yapilacak" ${x.kind === 'yapilacak' ? 'selected' : ''}>Yapılacak</option></select><input type="date" name="d" value="${date}" aria-label="Tarih"><label class="rvt rva" ${x.kind === 'yapilacak' ? '' : 'hidden'}>${ic('flag')}Acil<input type="checkbox" name="a" ${x.urgent ?? (saysUrgent(x.text) || QP === 'yuksek') ? 'checked' : ''}></label><label class="rvt" ${x.kind === 'yapilacak' ? '' : 'hidden'}>${ic('bell')}Hatırlat<input type="time" name="h" value="${x.time || ''}" aria-label="Hatırlatma saati"></label></div>`;
    return f;
  };
  dlg.innerHTML = `<form><div class="dh"><h2></h2><button type="button" class="ib s" data-close aria-label="Kapat">${ic('x')}</button></div>
    <div class="db"><div class="err" role="alert">${esc(warn)}</div><div class="rvs"></div>${!orig && QF.length ? `<p class="mute small" style="margin-bottom:8px">Seçtiğiniz ${QF.length} dosya ilk işe eklenecek.</p>` : ''}<details class="said"><summary>${orig ? 'Ayırmadan önceki metin' : 'Söylediğiniz metin'}</summary><p>${esc(text)}</p></details></div>
    <div class="df"><button type="button" class="btn" data-close>Vazgeç</button><button class="btn p"></button></div></form>`;
  const el = $('form', dlg), box = $('.rvs', el), all = () => [...box.children], sub = $('.btn.p', el), ta = (f) => $('[name=t]', f);
  const count = () => {
    const n = all().length;
    $('h2', el).textContent = n > 1 ? `${n} iş ayrıldı` : 'Kaydı kontrol edin';
    sub.textContent = orig ? 'Kaydet' : n > 1 ? `${n} işi ekle` : 'Ekle';
    all().forEach((f, i) => { $('.rvh b', f).textContent = n > 1 ? `${i + 1}. iş` : 'İş'; $('[data-m]', f).hidden = !i; $('[data-b]', f).hidden = sentences(ta(f).value).length < 2; grow(ta(f)); });
  };
  items.forEach((x) => box.append(row(x)));
  el.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => dlg.close(); });
  box.oninput = count;
  box.onchange = (e) => { if (e.target.name === 'k') e.target.closest('.rv').querySelectorAll('.rvt').forEach((y) => { y.hidden = e.target.value !== 'yapilacak'; }); };
  box.onclick = (e) => {
    const b = e.target.closest('button'), f = b?.closest('.rv');
    if (!f) return;
    const v = () => ({ kind: $('[name=k]', f).value, date: $('[name=d]', f).value, time: $('[name=h]', f).value, urgent: $('[name=a]', f).checked });
    if (b.matches('[data-b]')) { f.replaceWith(...sentences(ta(f).value).map((t) => row({ text: t, ...v() }))); } else if (b.matches('[data-m]')) {
      const up = ta(f.previousElementSibling); up.value = `${up.value.trim()} ${ta(f).value.trim()}`; f.remove();
    } else if (b.matches('.rvx')) f.remove();
    if (all().length) count(); else dlg.close();
  };
  el.onsubmit = async (e) => {
    e.preventDefault();
    if (sub.disabled) return;
    sub.disabled = true; $('.err', el).textContent = '';
    const ids = []; let n = 0, timed = false;
    try {
      for (const f of all()) {
        const title = ta(f).value.replace(/\s+/g, ' ').trim(), k = $('[name=k]', f).value, d = $('[name=d]', f).value;
        if (!title) throw new Error('Boş bırakılan iş var. Yazın veya çıkarın.');
        if (k === 'yapildi' && d > td) throw new Error('Yapılan işin tarihi gelecekte olamaz.');
        const at = base ? new Date(base) : new Date();
        if (d) { const x = asDate(d); at.setFullYear(x.getFullYear(), x.getMonth(), x.getDate()); }
        const h = k === 'yapilacak' ? $('[name=h]', f).value : '';
        let ra = null;
        if (h) {
          ra = d ? new Date(`${d}T${h}`) : new Date(`${td}T${h}`);
          if (!d && ra <= new Date()) ra.setDate(ra.getDate() + 1);
          if (ra <= new Date()) throw new Error('Hatırlatma saati geçmişte kalıyor.');
          timed = true;
        }
        const data = { title, ...(k === 'yapildi' ? { status: 'bitti', done_at: at.toISOString() } : { status: 'yapilacak', done_at: null, priority: $('[name=a]', f).checked ? 'yuksek' : 'normal', due: d || (ra ? isoDay(ra) : ''), remind_at: ra ? ra.toISOString() : null }) };
        const r = orig && first ? await api('t/tasks/' + orig.id, 'PUT', { ...data, description: null, raw: null, category_id: null, ai: 0 }) : await api('t/tasks', 'POST', { priority: 'normal', ...data });
        if (first && !orig && QF.length) { const fs = QF; QF = []; await sendFiles('tasks', r.id, fs); }
        first = false;
        // Yarıda hata olursa eklenenler ikinci denemede tekrar eklenmesin
        ids.push(r.id); n++; f.remove();
      }
      QP = 'normal';
      if (timed) pushHint();
      dlg.close(); toast(orig ? 'İşler ayrıldı' : n > 1 ? `${n} iş eklendi` : 'Eklendi');
    } catch (x) { count(); $('.err', el).textContent = x.message; $('.err', el).scrollIntoView({ block: 'nearest' }); sub.disabled = false; }
    if (ids.length) { await run(refresh); for (const id of ids) await aiCat('tasks', id); }
  };
  if (!dlg.open) dlg.showModal();
  count();
}
// Kayıtlı bir işi sonradan ayırır
async function splitTask(id, btn) {
  const t = find('tasks', id), text = [t.title, t.description].filter(Boolean).join('. ').replace(/\.\. /g, '. '), kind = t.status === 'bitti' ? 'yapildi' : 'yapilacak';
  btn.disabled = true; btn.textContent = 'Ayrılıyor';
  let items = [{ text, kind, date: t.due || '' }], warn = '';
  if (S.ai) try { ({ items } = await api('ai/split', 'POST', { text, today: isoDay(), kind })); } catch (e) { warn = `İşler otomatik ayrılamadı. ${e.message}`; }
  if (!btn.isConnected) return;
  // Kaydın kendi günü korunur
  if (kind === 'yapildi') items = items.map((x) => (x.kind === 'yapildi' ? { ...x, date: '' } : x));
  else items = items.map((x) => ({ ...x, kind, date: x.date || t.due || '' }));
  if (urgent(t)) items = items.map((x, i) => (i ? x : { ...x, urgent: true }));
  // Kurulu hatırlatma ilk işte kalsın
  if (kind === 'yapilacak' && t.remind_at && new Date(t.remind_at) > new Date() && !items.some((x) => x.time)) { const d = new Date(t.remind_at); items[0] = { ...items[0], date: isoDay(d), time: `${p2(d.getHours())}:${p2(d.getMinutes())}` }; }
  reviewItems(items, text, { warn, orig: t });
}
async function startRec() {
  let st;
  try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) {
    toast(e.name === 'NotAllowedError' ? 'Mikrofon izni verilmedi. Tarayıcı veya telefon ayarlarından izin verin.' : 'Mikrofon açılamadı.', true); return;
  }
  const mr = new MediaRecorder(st), parts = [], me = { sec: 0, wait: false, drop: false };
  const end = () => { clearInterval(me.t); st.getTracks().forEach((x) => x.stop()); };
  me.stop = () => { if (mr.state !== 'inactive') { me.wait = true; mr.stop(); drawMic(); } };
  me.cancel = () => { me.drop = true; if (mr.state !== 'inactive') mr.stop(); end(); rec = null; };
  mr.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
  mr.onstop = async () => {
    end();
    if (me.drop) return;
    try {
      if (me.sec < 1) throw new Error('Kayıt çok kısa oldu. Konuşup bitince düğmeye yeniden basın.');
      let ps;
      try { ps = await toParts(new Blob(parts, { type: mr.mimeType })); } catch { throw new Error('Ses kaydı okunamadı. Tekrar deneyin.'); }
      const said = [];
      for (const x of ps) {
        const { text } = await api('ai/speech', 'POST', new Blob([await wav64(x)], { type: 'text/plain' }));
        if (me.drop) return;
        if (text) said.push(text);
      }
      const text = said.join(' ');
      if (!text) throw new Error('Konuşma algılanamadı. Tekrar deneyin.');
      const i = $('form.quick [name=title]'), line = i?.closest('form').dataset.line;
      const put = () => { i.value = (i.value.trim() + ' ' + text).trim(); grow(i); toast('Kontrol edip gönderin'); };
      if (!i) return;
      if (!line) { put(); return; }
      let items = [{ text, kind: line === 'bitti' ? 'yapildi' : 'yapilacak', date: '' }], warn = '';
      try { ({ items } = await api('ai/split', 'POST', { text, today: isoDay(), kind: line === 'bitti' ? 'yapildi' : 'yapilacak' })); } catch (e) { warn = `İşler otomatik ayrılamadı. ${e.message}`; }
      if (me.drop) return;
      reviewItems(items, text, { warn });
    } catch (e) { if (!me.drop) toast(e.message, true); } finally { if (rec === me) rec = null; drawMic(); }
  };
  rec = me; mr.start();
  me.t = setInterval(() => { me.sec++; if (me.sec >= REC_MAX) me.stop(); else drawMic(); }, 1000);
  drawMic();
}
const ACT = {
  qprio: (d) => { QP = d.v; document.querySelectorAll('.qp button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === QP)); },
  prio: (d) => run(async () => { const on = find('tasks', d.id).priority === 'yuksek'; await api('t/tasks/' + d.id, 'PUT', { priority: on ? 'normal' : 'yuksek' }); await refresh(); toast(on ? 'Normale çevrildi' : 'Acil yapıldı, listenin başına alındı'); }),
  qfx: (d) => { QF.splice(Number(d.i), 1); drawQF(); },
  ansf: () => { FS.ans = null; render(); },
  scantog: () => {
    const set = async (on) => { await api('scan/setting', 'POST', { on }); await refresh(); if (on) scanLoop(); else FS.files = []; };
    if (S.scan.on) confirmBox('Dosya araması kapansın mı?', 'Dosyalardan okunan yazılar silinir, dosyalarınız kalır.', () => set(false), 'Kapat'); else run(() => set(true), 'Dosyalar taranıyor');
  },
  pushon: () => run(pushOn), pushoff: () => run(async () => { await pushOff(); render(); }, 'Bildirimler kapatıldı'),
  pushtest: () => run(() => api('push/test', 'POST', { endpoint: mySub.endpoint }), 'Gönderildi'),
  pushwe: () => run(async () => { await api('push/settings', 'POST', { hour: S.push.hour, weekend: !S.push.weekend }); await refresh(); }),
  prog: (d) => FORMS.prog(d.id), firm: (d) => FORMS.firm(d.id), fdoc: (d) => firmDocForm(d.fid, d.id),
  prog3: () => busy(async () => { for (const name of ['MATLAB', 'SolidWorks', 'Adobe']) await api('t/programs', 'POST', { name }); await reload(); }, 'Eklendi'),
  flow: (d) => flowForm(d.pid, d.i != null ? Number(d.i) : null, d.h),
  flowup: (d) => run(async () => { const x = find('programs', d.pid), l = flowsOf(x), i = Number(d.i); [l[i - 1], l[i]] = [l[i], l[i - 1]]; await saveFlows(x, l); }),
  copy: (d) => run(() => navigator.clipboard.writeText(d.v), 'Kopyalandı'),
  evadd: (d) => evForm(d.pid), evedit: (d) => evForm(d.pid, d.id),
  gofil: (d) => { F.pt = ''; F.ps = d.v; F.pk = ''; F.pq = ''; F.pc = ''; resetPages(); render(); },
  addtodo: (d) => run(async () => { const r = await api('t/tasks', 'POST', { title: d.t, status: 'yapilacak', priority: 'normal' }); await refresh(); aiCat('tasks', r.id); }, 'Yapılacaklara eklendi'),
  analyze: (d) => run(async () => {
    if (F.an) return;
    const t = $('[data-duty]'); if (t && t.value.trim() !== S.duties) { S.duties = t.value.trim(); await api('duties', 'POST', { text: S.duties }); }
    F.an = d.id || 'genel'; render();
    try { await api('ai/analyze', 'POST', { id: d.id, today: isoDay() }); await reload(); toast('Analiz hazır'); } finally { F.an = null; if (S) render(); }
  }),
  draft: (d) => FORMS.draft(d.id),
  undo: () => { const t = trash; if (!t) return; clearTimeout(t.timer); trash = null; $('#toast').className = ''; run(refresh); },
  swdel: (d) => { const [t, id] = d.v.split(':'); if (t === 'drafts' && D?.id === id) D = null; softDel(t, [id]); },
  selmode: () => { F.sel = F.sel ? null : new Set(); render(); },
  selone: (d) => { if (!F.sel.delete(d.id)) F.sel.add(d.id); render(); },
  selall: () => { const r = procRows().map(([p]) => p.id); F.sel = F.sel.size === r.length ? new Set() : new Set(r); render(); },
  seldel: () => { const ids = [...F.sel]; confirmBox(`${ids.length} doküman silinsin mi?`, 'Kontrol geçmişleri ve ekli dosyaları da silinir.', async () => { F.sel = null; await softDel('procedures', ids); }, 'Seçilenleri sil'); },
  implist: importList,
  dwrite: (d) => writeDraft(d.id), dstop: () => { D.busy = false; toast('Bu bölüm bitince duracak'); },
  done1: (d) => { const i = Number(d.i), go = () => writeDraft(D.id, i); if (D.l[i].t.trim()) confirmBox('Bölüm yeniden yazılsın mı?', 'Şu anki metnin yerine yeni metin gelir.', go, 'Yeniden yaz'); else go(); },
  dmv: (d) => { const i = Number(d.i); [D.l[i - 1], D.l[i]] = [D.l[i], D.l[i - 1]]; touchDraft(); render(); },
  ddel: (d) => { const i = Number(d.i), go = () => { D.l.splice(i, 1); touchDraft(); render(); }; if (D.l[i].t.trim()) confirmBox('Bu bölüm silinsin mi?', 'Bölümün metni kalıcı olarak silinir.', async () => go(), 'Bölümü sil'); else go(); },
  dstat: (d) => run(async () => { await flushDraft(); await api('t/drafts/' + D.id, 'PUT', { status: d.v }); await refresh(); }),
  dword: () => { const d = find('drafts', D.id), a = document.createElement('a'); a.href = URL.createObjectURL(window.Docs.docx(draftDoc(d))); a.download = fileName(d.name) + '.docx'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); },
  dpdf: () => run(async () => { await needReport(); const d = find('drafts', D.id); await window.Report.draft({ ...draftDoc(d), file: fileName(d.name) + '.pdf' }); }),
  dfile: () => fileDraft(),
  qmore: () => { const d = $('.quick .qd'); d.hidden = !d.hidden; $('.quick [data-act=qmore]').setAttribute('aria-expanded', !d.hidden); },
  rtype: (d) => { F.rt = d.v; F.rd = ''; render(); },
  roff: (d) => { F.rd = move1(F.rt || 'haftalik', F.rd, d.v); render(); },
  dmove: (d) => { F.dd = move1(F.dv, F.dd, d.v); resetPages(); render(); },
  pg: (d) => { F['p_' + d.k] = Number(d.v); render(); $('#list').scrollIntoView({ block: 'start' }); },
  ansx: () => { F.ans = null; render(); },
  unmark: (d) => run(async () => { const A = actNow(), R = repOf(A); await saveRep(repId(A), R.text, R.marks.map((t) => t.id).filter((i) => i !== d.id)); render(); }),
  mic: () => (rec ? rec.stop() : startRec()),
  actpdf: () => run(async () => { await needReport(); const A = actNow(); A.marks = repOf(A).marks.map((t) => ({ ...t, cat: cat(t.category_id) })); await window.Report.activity(S, A, $('[data-rep]').value.trim()); }, 'Rapor hazır'),
  aisum: () => {
    const A = actNow(), go = () => busy(async () => {
      const r = await aiReport(A);
      await saveRep(repId(A), r.text, r.marks);
    }, 'Özet yazıldı, kontrol edip düzenleyin');
    if (!A.done.length && !A.checks && !A.procs.length) toast('Bu dönemde özetlenecek kayıt yok.', true);
    else if ($('[data-rep]').value.trim()) confirmBox('Mevcut özet değişsin mi?', 'Yazdığınız özetin yerine yapay zekânın yazdığı metin gelir.', go, 'Değiştir');
    else go();
  },
  aitog: () => run(async () => { await api('ai-setting', 'POST', { on: !S.ai }); await refresh(); }),
  aiall: async () => {
    await busy(async () => {
      for (const t of AIT) for (const r of S[t].filter(noCat)) await api('ai/entry', 'POST', { table: t, id: r.id });
    }, 'Kayıtlar sınıflandırıldı');
    run(refresh);
  },
  menu: () => { const o = $('#side').classList.toggle('open'); $('#scrim').hidden = !o; },
  go: (d) => { location.hash = d.v; },
  theme: () => { applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); render(); },
  filter: (d) => { F[d.k] = d.v; resetPages(); render(); },
  task: (d) => FORMS.task(d.id), proc: (d) => FORMS.proc(d.id), order: (d) => FORMS.order(d.id), folder: (d) => FORMS.folder(d.id),
  offer: (d) => FORMS.offer(d.id, d.fid), list: (d) => FORMS.list(d.id), item: (d) => FORMS.item(d.id), cat: (d) => FORMS.cat(d.id), report: reportForm,
  toggle: (d) => {
    if (find('tasks', d.id).status === 'bitti') confirmBox('Bu iş yapılacaklara dönsün mü?', 'İşin tamamlanma tarihi silinir.', () => ACT.flip(d), 'Geri al');
    else ACT.flip(d);
  },
  flip: (d) => run(async () => {
    const t = find('tasks', d.id), fin = t.status !== 'bitti';
    await api('t/tasks/' + t.id, 'PUT', { status: fin ? 'bitti' : 'yapilacak', done_at: fin ? new Date().toISOString() : null });
    await refresh(); toast(fin ? 'Yaptığım İşler listesine taşındı' : 'Yapılacaklara geri alındı');
  }),
  off: (d) => { offs[d.id] = Math.min(0, (offs[d.id] || 0) + Number(d.v)); render(); },
  check: (d) => {
    const c = chk(d.id, d.k), go = async (v) => { await api('check', 'POST', { item_id: d.id, period_key: d.k, checked: v }); await refresh(); };
    if (c) confirmBox('İşareti kaldırmak istiyor musunuz?', `${fd(c.checked_at)} ${ft(c.checked_at)} tarihli kayıt ve notu silinir.`, () => go(false), 'Kaldır');
    else run(() => go(true));
  },
  cnote: (d) => form({ title: 'Kontrol notu', fields: [{ k: 'note', l: 'Not', t: 'area', w: 1 }], row: chk(d.id, d.k), save: async (v) => { await api('check', 'POST', { item_id: d.id, period_key: d.k, note: v.note }); await refresh(); } }),
  pcheck: (d) => form({ title: find('procedures', d.id).name, btn: 'Kontrol ettim', fields: [{ k: 'note', l: 'Not', t: 'area', w: 1 }], save: async (v) => { await api('t/procedure_checks', 'POST', { procedure_id: d.id, note: v.note }); await refresh(); } }),
  phist: (d) => {
    const h = S.procedure_checks.filter((c) => c.procedure_id === d.id).sort(by('created_at', -1));
    dlg.innerHTML = `<form method="dialog"><div class="dh"><h2>Kontrol geçmişi</h2></div><div class="db">${h.map((c) => `<div class="row"><div class="t"><b>${fd(c.created_at)}, saat ${ft(c.created_at)}</b>${c.note ? `<div class="desc">${esc(c.note)}</div>` : ''}</div><button type="button" class="ib s" data-act="delpc" data-id="${c.id}" aria-label="Kaydı sil">${ic('trash')}</button></div>`).join('') || '<p class="mute">Henüz kontrol kaydı yok.</p>'}</div><div class="df"><button class="btn">Kapat</button></div></form>`;
    dlg.showModal();
  },
  delpc: (d) => confirmBox('Kontrol kaydı silinsin mi?', 'Bu işlem geri alınamaz.', async () => { await api('t/procedure_checks/' + d.id, 'DELETE'); await refresh(); }),
  delfile: (d) => confirmBox('Dosya silinsin mi?', `${S.files.find((f) => f.id === d.id)?.name} kalıcı olarak silinir.`, async () => { await api('files/' + d.id, 'DELETE'); await refresh(); }),
  select: (d) => run(async () => { await api('select-offer', 'POST', { id: d.id }); await refresh(); }),
  toorder: (d) => {
    const o = find('offers', d.id), f = find('folders', o.folder_id);
    FORMS.order(null, { product: f.name, supplier: o.company, amount: o.amount, currency: o.currency, reason: f.reason || f.purpose, status: 'siparis', folder_id: f.id },
      () => api('t/folders/' + f.id, 'PUT', { stage: 'alindi' }));
  },
  move: (d) => run(async () => {
    const arr = d.t === 'cl_lists' ? lists() : items(find('cl_items', d.id).list_id), i = arr.findIndex((x) => x.id === d.id), j = i + Number(d.v);
    [arr[i], arr[j]] = [arr[j], arr[i]];
    await Promise.all(arr.map((x, n) => (x.sort === n ? null : api(`t/${d.t}/${x.id}`, 'PUT', { sort: n }))));
    await refresh();
  }),
  name: () => form({ title: 'Ad', fields: [{ k: 'name', l: 'Adınız', w: 1 }], row: S, save: async (v) => { await api('name', 'POST', v); await refresh(); } }),
  pass: () => form({
    title: 'Şifre değiştir', fields: [{ k: 'a', l: 'Mevcut şifre', t: 'password', ac: 'current-password', req: 1, w: 1 }, { k: 'b', l: 'Yeni şifre', t: 'password', req: 1, w: 1 }, { k: 'c', l: 'Yeni şifre (tekrar)', t: 'password', req: 1, w: 1 }],
    save: async (v) => {
      if (v.b !== v.c) throw new Error('Yeni şifreler aynı değil.');
      const s = newSalt(), st = await api('state');
      // Yanlış şifre uyarısında oturum kapanmasın diye S geçici olarak bırakılır
      const keep = S; S = null;
      try { await api('password', 'POST', { key: await derive(v.a, st.salt), newKey: await derive(v.b, s), newSalt: s }); } finally { S = keep; }
      S.push.subs = []; syncPush();
    },
  }),
  backup: () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }));
    a.download = `panel-yedek_${isoDay()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  },
  logout: () => run(async () => { await pushOff().catch(() => {}); await api('logout', 'POST'); S = null; boot(); }),
};

document.addEventListener('click', (e) => {
  if (e.target === dlg) { if (!$('.fgrid', dlg)) dlg.close(); return; }
  const b = e.target.closest('[data-act]');
  if (b) { ACT[b.dataset.act](b.dataset); return; }
  if (e.target.closest('.side a')) { $('#side').classList.remove('open'); $('#scrim').hidden = true; }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.matches?.('textarea.line')) { e.preventDefault(); e.target.form.requestSubmit(); }
  if (e.key === 'Escape' && $('#side')?.classList.contains('open')) ACT.menu();
});
document.addEventListener('input', (e) => {
  if (e.target.matches('textarea.line')) grow(e.target);
  if (D && e.target.dataset.dt) { D.l[e.target.dataset.dt].t = e.target.value; growBig(e.target); touchDraft(); }
  if (D && e.target.dataset.dh) { D.l[e.target.dataset.dh].h = e.target.value; touchDraft(); }
  const k = e.target.dataset?.f;
  if (k) { F[k] = e.target.value; resetPages(); if (k === 'aq') askFiles(); $('#list').innerHTML = PAGES[page].list(); }
});
document.addEventListener('change', (e) => {
  const el = e.target, d = el.dataset;
  if (d.qf && el.files.length) { run(() => { const n = [...el.files]; el.value = ''; tooBig(n); QF.push(...n); drawQF(); }); return; }
  if (d.bulk && el.files.length) { const fs = [...el.files]; run(() => bulkFiles(fs)); }
  if (d.listfile && el.files[0]) el.files[0].text().then((t) => { $('dialog [name=text]').value = t; });
  if (d.jump) {
    if (!el.value || el.value > isoDay()) { render(); return; }
    F[d.jump] = el.value; resetPages();
    if (d.jump === 'rf' && F.rz && F.rz < el.value) F.rz = el.value;
    if (d.jump === 'rz' && (F.rf || isoDay(Period.start('aylik', new Date()))) > el.value) F.rf = el.value;
    render();
  }
  if (d.push) run(async () => { await api('push/settings', 'POST', { hour: Number(el.value), weekend: S.push.weekend }); await refresh(); }, 'Kaydedildi');
  if (d.duty) run(async () => { S.duties = el.value.trim(); await api('duties', 'POST', { text: S.duties }); }, 'Kaydedildi');
  if (d.rep) run(() => saveRep(d.rep, el.value), 'Özet kaydedildi');
  if (d.stage) run(async () => { await api('t/folders/' + d.stage, 'PUT', { stage: el.value }); await refresh(); }, 'Aşama güncellendi');
  if (d.up && el.files.length) run(async () => {
    const fs = [...el.files];
    tooBig(fs);
    toast('Dosya yükleniyor');
    try {
      for (const f of fs) await api(`files?owner=${d.up}&id=${d.id}`, 'POST', f, { 'content-type': f.type || 'application/octet-stream', 'x-file-name': encodeURIComponent(f.name) });
    } finally { await refresh(); }
  }, 'Dosya eklendi').then(scanLoop);
});
document.addEventListener('submit', (e) => {
  if (e.target.dataset.addsec) {
    e.preventDefault();
    const h = e.target.elements.v.value.trim(); if (!h) return;
    D.l.push({ h, t: '' }); touchDraft(); render(); $('[data-addsec] input').focus({ preventScroll: true });
    return;
  }
  if (e.target.dataset.find) { e.preventDefault(); if (S.ai && !F.busy) run(askAI); return; }
  if (e.target.dataset.ask) {
    e.preventDefault();
    const q = e.target.elements.title.value.trim();
    if (!q || F.busy) return;
    busy(async () => {
      const g = await api('ai/range', 'POST', { q, today: isoDay() });
      const to = g.to > isoDay() ? isoDay() : g.to;
      if (g.from > to) throw new Error('Sorduğunuz dönem gelecekte görünüyor.');
      F.rt = 'ozel'; F.rf = g.from; F.rz = to; F.ans = null;
      const A = actNow();
      if (!A.done.length && !A.checks && !A.procs.length && !A.late.length) { F.ans = { q, text: `${A.label} arasında kayıt bulunmuyor.`, marks: [] }; return; }
      F.ans = { q, ...(await aiReport(A, q)) };
    });
    return;
  }
  const st = e.target.dataset.line;
  if (st) {
    e.preventDefault();
    const f = e.target, el = f.elements, title = el.title.value.replace(/\s+/g, ' ').trim();
    if (!title || f.dataset.busy) return;
    f.dataset.busy = 1;
    const cid = el.category_id.value;
    let at = null, pri = 'normal';
    run(async () => {
      let r;
      const fs = QF;
      if (st !== 'bitti') pri = QP === 'yuksek' || saysUrgent(title) ? 'yuksek' : 'normal';
      try {
        if (st !== 'bitti') {
          at = el.remind_at.value ? new Date(el.remind_at.value) : when(title);
          if (at && at <= new Date()) throw new Error('Hatırlatma saati geçmişte kalıyor.');
        }
        r = await api('t/tasks', 'POST', { title, description: el.description.value, category_id: cid, priority: pri, status: st,
          ...(st === 'bitti' ? { done_at: el.done_at.value ? new Date(el.done_at.value).toISOString() : new Date().toISOString() } : { due: el.due.value || (at ? isoDay(at) : ''), remind_at: at ? at.toISOString() : null }) });
      } finally { delete f.dataset.busy; }
      QF = []; QP = 'normal'; f.reset(); $('.qd', f).hidden = true;
      if (fs.length) await sendFiles('tasks', r.id, fs);
      await refresh(); $('form.quick [name=title]')?.focus({ preventScroll: true });
      if (at) pushHint();
      aiCat('tasks', r.id, true);
    }, () => `${pri === 'yuksek' ? 'Acil iş eklendi' : 'Eklendi'}${at ? `, ${atText(at)} hatırlatılacak` : ''}`);
    return;
  }
  const q = e.target.dataset.quick;
  if (!q) return;
  e.preventDefault();
  const v = e.target.elements.v.value.trim(), d = e.target.dataset, sel = `form[data-quick="${q}"]` + (d.list ? `[data-list="${d.list}"]` : `[data-type="${d.type}"]`);
  if (!v || e.target.dataset.busy) return;
  e.target.dataset.busy = 1;
  run(async () => {
    try { await api('t/' + q, 'POST', q === 'cl_items' ? { list_id: d.list, text: v, sort: items(d.list).length } : { type: d.type, name: v, sort: cats(d.type).length }); } finally { delete d.busy; }
    await refresh(); $(sel + ' input')?.focus();
  }, 'Eklendi');
});
addEventListener('pagehide', () => { flushTrash(true); flushDraft(); });
// ---------- Sola kaydırınca silme (dokunmatik) ----------
let sw = null, swOpen = null;
const swSet = (el, x, anim) => { el.classList.toggle('swa', !!anim); el.style.setProperty('--sx', x + 'px'); };
const swClose = (now) => { const el = swOpen; if (!el) return; swOpen = null; swSet(el, 0, !now); setTimeout(() => { if (swOpen !== el) { el.classList.remove('sw', 'swa'); $('.swdel', el)?.remove(); } }, now ? 0 : 200); };
document.addEventListener('touchstart', (e) => {
  const el = e.target.closest?.('[data-sw]');
  if (swOpen && !swOpen.contains(e.target)) swClose();
  if (!el || e.touches.length > 1 || e.target.closest('.swdel')) { sw = null; return; }
  sw = { el, x: e.touches[0].clientX, y: e.touches[0].clientY, b: swOpen === el ? -84 : 0, on: false };
}, { passive: true });
document.addEventListener('touchmove', (e) => {
  if (!sw) return;
  const dx = e.touches[0].clientX - sw.x, dy = e.touches[0].clientY - sw.y;
  if (!sw.on) {
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; }
    if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.4 || (dx > 0 && !sw.b)) return;
    sw.on = true;
    if (swOpen && swOpen !== sw.el) swClose(true);
    if (!$('.swdel', sw.el)) {
      const b = document.createElement(sw.el.tagName === 'TR' ? 'td' : 'div');
      b.className = 'swdel'; b.innerHTML = `<button data-act="swdel" data-v="${sw.el.dataset.sw}">${ic('trash')}Sil</button>`;
      sw.el.append(b); sw.el.classList.add('sw');
    }
  }
  e.preventDefault();
  sw.d = Math.max(-120, Math.min(0, sw.b + dx)); swSet(sw.el, sw.d);
}, { passive: false });
const swEnd = () => {
  if (!sw?.on) { sw = null; return; }
  const { el, d } = sw; sw = null;
  if (d < -42) { swOpen = el; swSet(el, -84, true); } else { swOpen = el; swClose(); }
  noClick = Date.now();
};
let noClick = 0;
document.addEventListener('touchend', swEnd); document.addEventListener('touchcancel', swEnd);
// Kaydırma biterken alttaki düğme çalışmasın
document.addEventListener('click', (e) => { if (!e.target.closest('.swdel') && (Date.now() - noClick < 350 || swOpen?.contains(e.target))) { e.stopPropagation(); e.preventDefault(); swClose(); } }, true);
addEventListener('hashchange', () => {
  flushDraft(); swOpen = null;
  rec?.cancel(); QF = []; QP = 'normal';
  if (location.hash === '#/arama') setTimeout(() => { scanLoop(); if (F.aq) askFiles(); }, 0); if (dlg.open) dlg.close(); render(); });
// Uygulama öne gelince diğer cihazdaki değişiklikleri al
let hid = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hid = Date.now(); flushTrash(true); flushDraft(); }
  else if (S && !dlg.open && !rec && !QF.length && Date.now() - hid > 36e5 && !$('form.quick [name=title]')?.value) location.reload();
  else if (S && !dlg.open && Date.now() - hid > 30000) run(async () => { if (!['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) await refresh(); });
});

// ---------- Giriş ----------
async function boot() {
  let st;
  try { st = await api('state'); } catch (e) {
    $('#root').innerHTML = `<div class="auth"><form><h1>Bağlanılamadı</h1><p>${esc(e.message)}</p><button class="btn p">Tekrar dene</button></form></div>`;
    $('#root form').onsubmit = (x) => { x.preventDefault(); boot(); };
    return;
  }
  if (st.auth) {
    try { await reload(); render(); syncPush(); scanLoop(); } catch (e) { toast(e.message, true); }
    return;
  }
  const s = !st.setup;
  $('#root').innerHTML = `<div class="auth"><form>${LOGO}<h1>${s ? 'Panelinizi kurun' : 'Giriş yapın'}</h1><p>${s ? 'Panele yalnızca bu şifreyle girilir. Unutulursa sıfırlama e-postası yoktur, güvenli bir yere not edin.' : 'Devam etmek için şifrenizi yazın.'}</p><div class="err" role="alert"></div>
    ${s ? field({ k: 'name', l: 'Adınız' }) : ''}<input type="text" name="u" value="panelim" autocomplete="username" hidden>${field({ k: 'p', l: 'Şifre', t: 'password', req: 1, ac: s ? 'new-password' : 'current-password' })}${s ? field({ k: 'p2', l: 'Şifre (tekrar)', t: 'password', req: 1 }) : ''}<button class="btn p">${s ? 'Paneli aç' : 'Giriş yap'}</button></form></div>`;
  const f = $('#root form'), b = $('.btn', f), err = $('.err', f);
  f.onsubmit = async (e) => {
    e.preventDefault(); b.disabled = true; err.textContent = '';
    try {
      const p = f.elements.p.value;
      if (s) {
        if (p !== f.elements.p2.value) throw new Error('Şifreler aynı değil.');
        const salt = newSalt();
        await api('setup', 'POST', { name: f.elements.name.value, salt, key: await derive(p, salt) });
      } else await api('login', 'POST', { key: await derive(p, st.salt) });
      await reload(); render(); syncPush();
    } catch (x) { err.textContent = x.message; b.disabled = false; }
  };
}
boot();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('message', (e) => { const h = String(e.data?.go || '').split('#')[1]; if (h && S) { location.hash = '#' + h; run(refresh); } });
}
})();
