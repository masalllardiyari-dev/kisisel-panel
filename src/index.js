// Panelim - Cloudflare Worker API (D1: veriler, KV: dosyalar, Workers AI: kategori ve özet)
import '../public/search.js';
import { analyzeAll, analyzeDoc, answer, readImage, terms, classify, range, readFiles, section, speech, split, steps, summary } from './ai.js';
import { newVapid, send, validSub } from './push.js';
import { build, trNow } from './remind.js';

const TABLES = {
  categories: ['type', 'name', 'sort'],
  tasks: ['title', 'description', 'category_id', 'priority', 'status', 'due', 'done_at', 'ai', 'raw', 'remind_at'],
  cl_lists: ['name', 'description', 'period', 'sort'],
  cl_items: ['list_id', 'text', 'sort'],
  procedures: ['name', 'code', 'description', 'category_id', 'period_months', 'link', 'ai', 'kind', 'scope', 'published', 'revised', 'rev', 'retention'],
  evidence: ['procedure_id', 'title', 'date', 'note'],
  programs: ['name', 'vendor', 'url', 'account', 'secret_place', 'license', 'seats', 'expires', 'owner', 'support', 'note', 'flows'],
  firms: ['name', 'contact', 'phone', 'email', 'note'],
  firm_docs: ['firm_id', 'title', 'kind', 'date', 'valid_until', 'note'],
  drafts: ['name', 'kind', 'notes', 'sections', 'status', 'procedure_id'],
  procedure_checks: ['procedure_id', 'note'],
  orders: ['product', 'quantity', 'supplier', 'amount', 'currency', 'category_id', 'order_date', 'status', 'reason', 'note', 'folder_id', 'ai'],
  folders: ['name', 'category_id', 'stage', 'purpose', 'destination', 'reason', 'note', 'ai'],
  offers: ['folder_id', 'company', 'amount', 'currency', 'vat', 'offer_date', 'valid_until', 'note', 'selected'],
};
const REQUIRED = {
  categories: 'name', tasks: 'title', cl_lists: 'name', cl_items: 'text', procedures: 'name',
  procedure_checks: 'procedure_id', drafts: 'name', evidence: 'title', programs: 'name', firms: 'name', firm_docs: 'title', orders: 'product', folders: 'name', offers: 'company',
};
// Geçmiş raporlar bozulmasın diye silinmez, arşivlenir
const SOFT = new Set(['cl_lists', 'cl_items']);
const FILE_OWNERS = { programs: 1, firm_docs: 1, evidence: 1, tasks: 1, procedures: 1, orders: 1, folders: 1, offers: 1 };
const MAX_FILE = 20 * 1024 * 1024;
const SESSION_DAYS = 90;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)`,
  `CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, expires INTEGER)`,
  `CREATE TABLE IF NOT EXISTS attempts (ip TEXT PRIMARY KEY, n INTEGER, until INTEGER)`,
  `CREATE TABLE IF NOT EXISTS categories (id TEXT PRIMARY KEY, type TEXT, name TEXT, sort INTEGER DEFAULT 0, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS tasks (id TEXT PRIMARY KEY, title TEXT, description TEXT, category_id TEXT, priority TEXT, status TEXT, due TEXT, done_at TEXT, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS cl_lists (id TEXT PRIMARY KEY, name TEXT, description TEXT, period TEXT, sort INTEGER DEFAULT 0, created_at TEXT, deleted_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS cl_items (id TEXT PRIMARY KEY, list_id TEXT, text TEXT, sort INTEGER DEFAULT 0, created_at TEXT, deleted_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS cl_checks (item_id TEXT, period_key TEXT, checked_at TEXT, note TEXT, PRIMARY KEY (item_id, period_key))`,
  `CREATE TABLE IF NOT EXISTS procedures (id TEXT PRIMARY KEY, name TEXT, code TEXT, description TEXT, category_id TEXT, period_months INTEGER, link TEXT, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS procedure_checks (id TEXT PRIMARY KEY, procedure_id TEXT, note TEXT, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, product TEXT, quantity TEXT, supplier TEXT, amount REAL, currency TEXT, category_id TEXT, order_date TEXT, status TEXT, reason TEXT, note TEXT, folder_id TEXT, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS folders (id TEXT PRIMARY KEY, name TEXT, category_id TEXT, stage TEXT, purpose TEXT, destination TEXT, reason TEXT, note TEXT, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS offers (id TEXT PRIMARY KEY, folder_id TEXT, company TEXT, amount REAL, currency TEXT, vat TEXT, offer_date TEXT, valid_until TEXT, note TEXT, selected INTEGER DEFAULT 0, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY, owner TEXT, owner_id TEXT, name TEXT, mime TEXT, size INTEGER, created_at TEXT)`,
];

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
class Fail extends Error {
  constructor(status, msg) { super(msg); this.status = status; }
}
const now = () => new Date().toISOString();
const uid = () => crypto.randomUUID();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const safeEq = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

// Yayındaki veritabanını bozmadan yeni alanları ekler
const MIGRATIONS = {
  2: ['tasks', 'procedures', 'orders', 'folders'].map((t) => `ALTER TABLE ${t} ADD COLUMN ai INTEGER DEFAULT 0`).concat(
    `ALTER TABLE tasks ADD COLUMN postponed INTEGER DEFAULT 0`,
    `CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, text TEXT, updated_at TEXT)`),
  3: [`ALTER TABLE tasks ADD COLUMN raw TEXT`, `ALTER TABLE reports ADD COLUMN marks TEXT`],
  4: ['kind', 'scope', 'published', 'revised', 'rev', 'retention'].map((c) => `ALTER TABLE procedures ADD COLUMN ${c} TEXT`).concat(
    `CREATE TABLE IF NOT EXISTS drafts (id TEXT PRIMARY KEY, name TEXT, kind TEXT, notes TEXT, sections TEXT, status TEXT, procedure_id TEXT, created_at TEXT)`),
  5: [`CREATE TABLE IF NOT EXISTS evidence (id TEXT PRIMARY KEY, procedure_id TEXT, title TEXT, date TEXT, note TEXT, created_at TEXT)`,
    `CREATE TABLE IF NOT EXISTS analyses (id TEXT PRIMARY KEY, data TEXT, updated_at TEXT)`],
  6: [`CREATE TABLE IF NOT EXISTS programs (id TEXT PRIMARY KEY, name TEXT, vendor TEXT, url TEXT, account TEXT, secret_place TEXT, license TEXT, seats TEXT, expires TEXT, owner TEXT, support TEXT, note TEXT, flows TEXT, created_at TEXT)`,
    `CREATE TABLE IF NOT EXISTS firms (id TEXT PRIMARY KEY, name TEXT, contact TEXT, phone TEXT, email TEXT, note TEXT, created_at TEXT)`,
    `CREATE TABLE IF NOT EXISTS firm_docs (id TEXT PRIMARY KEY, firm_id TEXT, title TEXT, kind TEXT, date TEXT, valid_until TEXT, note TEXT, created_at TEXT)`],
  7: [`CREATE TABLE IF NOT EXISTS push_subs (id TEXT PRIMARY KEY, endpoint TEXT, p256dh TEXT, auth TEXT, created_at TEXT)`],
  8: [`ALTER TABLE tasks ADD COLUMN remind_at TEXT`, `ALTER TABLE tasks ADD COLUMN reminded INTEGER DEFAULT 0`,
    `CREATE INDEX IF NOT EXISTS tasks_remind ON tasks (remind_at) WHERE reminded=0 AND remind_at IS NOT NULL`],
  9: [`CREATE TABLE IF NOT EXISTS file_texts (file_id TEXT PRIMARY KEY, status TEXT, tries INTEGER DEFAULT 0, text TEXT, norm TEXT, updated_at TEXT)`],
  // Yazısı bulunamayan PDF'ler bu sürümde sayfa görüntüsünden yeniden okunur
  10: [`DELETE FROM file_texts WHERE status='empty'`],
};
const VERSION = 10;
async function migrate(db, from) {
  for (let v = from + 1; v <= VERSION; v++) {
    for (const q of MIGRATIONS[v]) {
      try { await db.prepare(q).run(); } catch (e) { if (!/duplicate column/i.test(String(e))) throw e; }
    }
    await db.prepare(`INSERT OR REPLACE INTO meta (k,v) VALUES ('schema',?)`).bind(String(v)).run();
  }
}

let ready = false;
async function init(db) {
  if (ready) return;
  try {
    const r = await db.prepare(`SELECT v FROM meta WHERE k='schema'`).first();
    if (r) {
      if (Number(r.v) < VERSION) await migrate(db, Number(r.v));
      ready = true;
      return;
    }
  } catch (e) { if (!/no such table: meta/i.test(String(e))) throw e; }
  await db.batch(SCHEMA.map((s) => db.prepare(s)));
  const t = now();
  const seed = [
    ['is-genel', 'tasks', 'Genel', 0], ['pr-genel', 'procedures', 'Genel', 0],
    ['sp-genel', 'orders', 'Genel', 0], ['tk-genel', 'folders', 'Genel', 0],
  ].map((c) => db.prepare(`INSERT OR IGNORE INTO categories (id,type,name,sort,created_at) VALUES (?,?,?,?,?)`).bind(...c, t));
  seed.push(
    db.prepare(`INSERT OR IGNORE INTO cl_lists (id,name,description,period,sort,created_at) VALUES ('ornek','Prosedür Kontrolleri','','aylik',0,?)`).bind(t),
    db.prepare(`INSERT OR IGNORE INTO cl_items (id,list_id,text,sort,created_at) VALUES ('ornek-1','ornek','Prosedür kontrollerini yaptım',0,?)`).bind(t),
    db.prepare(`INSERT OR REPLACE INTO meta (k,v) VALUES ('schema','1')`),
  );
  await db.batch(seed);
  await migrate(db, 1);
  ready = true;
}

const getMeta = async (db, k) => (await db.prepare(`SELECT v FROM meta WHERE k=?`).bind(k).first())?.v ?? null;

function cookieToken(req) {
  const m = /(?:^|;\s*)panel_s=([a-f0-9]{64})/.exec(req.headers.get('cookie') || '');
  return m ? m[1] : null;
}
async function isAuthed(req, db) {
  const t = cookieToken(req);
  if (!t) return false;
  const r = await db.prepare(`SELECT expires FROM sessions WHERE hash=?`).bind(await sha(t)).first();
  return !!r && r.expires > Date.now();
}
async function newSession(db) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await db.batch([
    db.prepare(`DELETE FROM sessions WHERE expires < ?`).bind(Date.now()),
    db.prepare(`INSERT INTO sessions VALUES (?,?)`).bind(await sha(token), Date.now() + SESSION_DAYS * 864e5),
  ]);
  return { 'set-cookie': `panel_s=${token}; Path=/; Max-Age=${SESSION_DAYS * 86400}; HttpOnly; Secure; SameSite=Strict` };
}
const isKey = (s) => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
const isSalt = (s) => typeof s === 'string' && /^[a-f0-9]{32}$/.test(s);

// Şifre tarayıcıda PBKDF2 ile güçlendirilir; burada yalnızca özetinin özeti saklanır.
async function checkKey(req, db, key) {
  const ip = req.headers.get('cf-connecting-ip') || 'yerel';
  const a = await db.prepare(`SELECT n, until FROM attempts WHERE ip=?`).bind(ip).first();
  const active = a && a.until > Date.now();
  if (active && a.n >= 8) throw new Fail(429, 'Çok fazla hatalı deneme. 15 dakika sonra tekrar deneyin.');
  const ok = isKey(key) && safeEq(await sha('panel:' + key), await getMeta(db, 'key'));
  if (ok) {
    if (a) await db.prepare(`DELETE FROM attempts WHERE ip=?`).bind(ip).run();
    return;
  }
  await db.prepare(`INSERT INTO attempts (ip,n,until) VALUES (?1,1,?2) ON CONFLICT(ip) DO UPDATE SET n = CASE WHEN until > ?3 THEN n+1 ELSE 1 END, until=?2`)
    .bind(ip, Date.now() + 9e5, Date.now()).run();
  throw new Fail(401, 'Şifre hatalı.');
}

function clean(table, body, partial) {
  const out = {};
  for (const c of TABLES[table]) {
    if (!(c in body)) continue;
    let v = body[c];
    if (typeof v === 'boolean') v = v ? 1 : 0;
    if (typeof v === 'string') v = c === 'sections' || c === 'flows' ? v : v.trim().slice(0, 20000);
    if ((c === 'sections' || c === 'flows') && v && v.length > 500000) throw new Fail(413, 'Doküman çok uzun.');
    if (v === '' || v === undefined) v = null;
    if (c === 'remind_at' && v !== null) {
      const x = Date.parse(v);
      if (Number.isNaN(x)) throw new Fail(400, 'Geçersiz hatırlatma zamanı.');
      v = new Date(x).toISOString();
    }
    if (v !== null && typeof v !== 'string' && !(typeof v === 'number' && Number.isFinite(v))) throw new Fail(400, 'Geçersiz veri.');
    out[c] = v;
  }
  const r = REQUIRED[table];
  if ((!partial || r in out) && !out[r]) throw new Fail(400, 'Zorunlu alan boş bırakılamaz.');
  return out;
}

async function removeFiles(env, where, ...args) {
  const { results } = await env.DB.prepare(`SELECT id FROM files WHERE ${where}`).bind(...args).all();
  for (const f of results) {
    await env.DB.batch([env.DB.prepare(`DELETE FROM files WHERE id=?`).bind(f.id), env.DB.prepare(`DELETE FROM file_texts WHERE file_id=?`).bind(f.id)]);
    await env.FILES.delete(f.id);
  }
}

async function removeRow(env, table, id) {
  const db = env.DB;
  if (SOFT.has(table)) {
    const t = now();
    const q = [db.prepare(`UPDATE ${table} SET deleted_at=? WHERE id=? AND deleted_at IS NULL`).bind(t, id)];
    if (table === 'cl_lists') q.push(db.prepare(`UPDATE cl_items SET deleted_at=? WHERE list_id=? AND deleted_at IS NULL`).bind(t, id));
    await db.batch(q);
    return;
  }
  if (table === 'folders') {
    await removeFiles(env, `owner='offers' AND owner_id IN (SELECT id FROM offers WHERE folder_id=?)`, id);
    await db.batch([
      db.prepare(`DELETE FROM offers WHERE folder_id=?`).bind(id),
      db.prepare(`UPDATE orders SET folder_id=NULL WHERE folder_id=?`).bind(id),
    ]);
  }
  if (table === 'firms') {
    await removeFiles(env, `owner='firm_docs' AND owner_id IN (SELECT id FROM firm_docs WHERE firm_id=?)`, id);
    await db.prepare(`DELETE FROM firm_docs WHERE firm_id=?`).bind(id).run();
  }
  if (table === 'procedures') {
    await removeFiles(env, `owner='evidence' AND owner_id IN (SELECT id FROM evidence WHERE procedure_id=?)`, id);
    await db.batch([db.prepare(`DELETE FROM evidence WHERE procedure_id=?`).bind(id), db.prepare(`DELETE FROM analyses WHERE id=?`).bind(id), db.prepare(`DELETE FROM procedure_checks WHERE procedure_id=?`).bind(id), db.prepare(`UPDATE drafts SET procedure_id=NULL WHERE procedure_id=?`).bind(id)]);
  }
  if (table === 'categories') {
    await db.batch(['tasks', 'procedures', 'orders', 'folders'].map((t) => db.prepare(`UPDATE ${t} SET category_id=NULL WHERE category_id=?`).bind(id)));
  }
  if (FILE_OWNERS[table]) await removeFiles(env, `owner=? AND owner_id=?`, table, id);
  await db.prepare(`DELETE FROM ${table} WHERE id=?`).bind(id).run();
}

async function aiCall(fn) {
  try { return await fn(); } catch (e) {
    console.error('AI', e?.message);
    if (/4006|neurons|daily|limit|3040/i.test(String(e?.message))) throw new Fail(429, 'Yapay zekânın günlük ücretsiz sınırı doldu veya servis yoğun. Daha sonra tekrar deneyin.');
    throw new Fail(503, 'Yapay zekâ şu an yanıt vermiyor. Daha sonra tekrar deneyin.');
  }
}
const AI_TEXT = { tasks: ['title', 'description'], procedures: ['name', 'description'], orders: ['product', 'reason'], folders: ['name', 'purpose'] };
async function processEntry(env, table, id, wantFix) {
  if (!Object.hasOwn(AI_TEXT, table || '')) throw new Fail(400, 'Geçersiz istek.');
  const db = env.DB, [a, b] = AI_TEXT[table];
  const row = await db.prepare(`SELECT ${a} AS a, ${b} AS b, category_id FROM ${table} WHERE id=?`).bind(id).first();
  if (!row) throw new Fail(404, 'Kayıt bulunamadı.');
  const fix = wantFix && table === 'tasks', needCat = !row.category_id;
  if (!fix && !needCat) return { ok: true };
  const { results: cats } = await db.prepare(`SELECT id, name FROM categories WHERE type=? ORDER BY sort`).bind(table).all();
  // Kullanıcının elle seçtiği kategorilerden öğrenir
  const { results: ex } = await db.prepare(`SELECT t.${a} AS text, c.name FROM ${table} t JOIN categories c ON c.id=t.category_id WHERE COALESCE(t.ai,0)=0 ORDER BY t.created_at DESC LIMIT 20`).all();
  const res = await aiCall(() => classify(env, { table, title: row.a.slice(0, 2000), description: row.b?.slice(0, 4000), names: cats.map((c) => c.name), examples: ex.map((e) => ({ text: e.text.slice(0, 160), name: e.name })), fix: fix && row.a.length <= 2000 && (row.b || '').length <= 4000, needCat }));
  if (res.title || res.description) {
    // Bu arada elle değiştirilmişse dokunma; orijinal metin saklanır
    await db.prepare(`UPDATE tasks SET title=?1, description=?2, raw=?3 WHERE id=?4 AND title=?5 AND COALESCE(description,'')=?6`)
      .bind(res.title || row.a, res.description || row.b, JSON.stringify({ title: row.a, description: row.b }), id, row.a, row.b || '').run();
  }
  if (res.category) {
    let cid = cats.find((c) => c.name === res.category)?.id;
    if (!cid) {
      // Aynı anda gelen istekler aynı kategoriyi iki kez açmasın
      await db.prepare(`INSERT INTO categories (id,type,name,sort,created_at) SELECT ?1,?2,?3,?4,?5 WHERE NOT EXISTS (SELECT 1 FROM categories WHERE type=?2 AND name=?3)`).bind(uid(), table, res.category, cats.length, now()).run();
      cid = (await db.prepare(`SELECT id FROM categories WHERE type=? AND name=?`).bind(table, res.category).first()).id;
    }
    await db.prepare(`UPDATE ${table} SET category_id=?, ai=1 WHERE id=? AND category_id IS NULL`).bind(cid, id).run();
  }
  return { ok: true };
}

const saveAnalysis = async (db, id, data) => {
  await db.prepare(`INSERT OR REPLACE INTO analyses (id,data,updated_at) VALUES (?,?,?)`).bind(id, JSON.stringify(data), now()).run();
  return data;
};
const READABLE = /\.(pdf|docx|xlsx|xlsm|xls)$/i;
// Tek doküman: metindeki gereklilikleri kanıtlarla karşılaştırır
async function analyzeOne(env, id, today) {
  const db = env.DB, q = (sql, ...a) => db.prepare(sql).bind(...a).all().then((x) => x.results);
  const doc = await db.prepare(`SELECT * FROM procedures WHERE id=?`).bind(id).first();
  if (!doc) throw new Fail(404, 'Doküman bulunamadı.');
  const ev = await q(`SELECT * FROM evidence WHERE procedure_id=? ORDER BY date DESC LIMIT 60`, id);
  const evFiles = await q(`SELECT owner_id, name FROM files WHERE owner='evidence' AND owner_id IN (SELECT id FROM evidence WHERE procedure_id=?)`, id);
  const last = await db.prepare(`SELECT MAX(created_at) AS d FROM procedure_checks WHERE procedure_id=?`).bind(id).first();
  const files = (await q(`SELECT * FROM files WHERE owner='procedures' AND owner_id=? ORDER BY created_at DESC`, id)).filter((f) => READABLE.test(f.name) && f.size < 10e6).slice(0, 2);
  const data = [];
  for (const f of files) { const x = await env.FILES.get(f.id, 'arrayBuffer'); if (x) data.push({ name: f.name, mime: f.mime, data: x }); }
  const read = await readFiles(env, data, 32000);
  const items = await aiCall(async () => analyzeDoc(env, {
    code: doc.code, name: doc.name, kind: doc.kind, duties: (await getMeta(db, 'duties'))?.slice(0, 3000), today, last: last?.d?.slice(0, 10), text: read.map((x) => x.text).join('\n\n'),
    evidence: ev.map((e) => ({ ...e, files: evFiles.filter((f) => f.owner_id === e.id).map((f) => f.name) })),
  }));
  return saveAnalysis(db, id, { items, source: read.map((x) => x.name), cut: read.some((x) => x.cut), unread: files.length > 0 && !read.length });
}
// Genel: sorumluluk başlıkları, dokümanlar ve kanıtlar
async function analyzeEvery(env, today) {
  const db = env.DB;
  const { results } = await db.prepare(`SELECT p.id, p.code, p.name, p.kind,
    (SELECT COUNT(*) FROM files f WHERE f.owner='procedures' AND f.owner_id=p.id) AS files,
    (SELECT COUNT(*) FROM evidence e WHERE e.procedure_id=p.id) AS ev, (SELECT MAX(date) FROM evidence e WHERE e.procedure_id=p.id) AS evLast,
    (SELECT MAX(created_at) FROM procedure_checks c WHERE c.procedure_id=p.id) AS last FROM procedures p ORDER BY p.name LIMIT 250`).all();
  if (!results.length) throw new Fail(400, 'Önce dokümanlarınızı ekleyin.');
  const items = await aiCall(async () => analyzeAll(env, { today, duties: (await getMeta(db, 'duties')) || '', docs: results }));
  return saveAnalysis(db, 'genel', { items });
}

// ---------- Dosya içeriği tarama ----------
const TEXTY = /\.(txt|csv|tsv|md|log)$/i, IMAGE = /\.(jpe?g|png|webp|gif|heic|heif|bmp|tiff?)$/i;
const isImage = (f) => /^image\//.test(f.mime || '') || IMAGE.test(f.name);
async function saveText(db, id, raw) {
  const text = String(raw || '').normalize('NFC').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 150000), status = text.length > 10 ? 'ok' : 'empty';
  // Dosya bu arada silindiyse metni de saklama
  await db.prepare(`INSERT OR REPLACE INTO file_texts (file_id,status,tries,text,norm,updated_at) SELECT ?1,?2,1,?3,?4,?5 WHERE EXISTS (SELECT 1 FROM files WHERE id=?1)`)
    .bind(id, status, status === 'ok' ? text : null, status === 'ok' ? Search.fold(text) : null, now()).run();
  return status;
}
const markText = (db, id, status) => db.prepare(`INSERT INTO file_texts (file_id,status,tries,updated_at) VALUES (?1,?2,1,?3) ON CONFLICT(file_id) DO UPDATE SET status=?2, tries=tries+1, updated_at=?3`).bind(id, status, now()).run();
// Sıradaki bir dosyayı okur; görseller telefonda küçültülüp ayrıca gönderilir
async function scanNext(env) {
  const db = env.DB;
  const { results } = await db.prepare(`SELECT f.* FROM files f LEFT JOIN file_texts t ON t.file_id=f.id WHERE t.file_id IS NULL OR (t.status='fail' AND t.tries<3 AND t.updated_at<?) ORDER BY f.created_at DESC LIMIT 200`).bind(new Date(Date.now() - 36e5).toISOString()).all();
  const f = results.find((x) => !isImage(x));
  if (!f) return null;
  if (!(READABLE.test(f.name) || TEXTY.test(f.name)) || f.size > 12e6) { await markText(db, f.id, 'skip'); return { id: f.id, status: 'skip' }; }
  const data = await env.FILES.get(f.id, 'arrayBuffer');
  if (!data) { await markText(db, f.id, 'fail'); return { id: f.id, status: 'fail' }; }
  if (TEXTY.test(f.name)) return { id: f.id, status: await saveText(db, f.id, new TextDecoder().decode(data)) };
  let res;
  try { const x = await env.AI.toMarkdown({ name: f.name, blob: new Blob([data], { type: f.mime }) }); res = Array.isArray(x) ? x[0] : x; } catch (e) { console.error('tarama', e?.message); }
  if (!res || res.format === 'error') { await markText(db, f.id, 'fail'); return { id: f.id, status: 'fail' }; }
  // Dönüştürücünün eklediği belge bilgileri aramayı kirletmesin
  const plain = String(res.data || '').replace(/^#\s*[^\n]*\.(pdf|docx|xlsx)\s*\n/i, '').replace(/##\s*Metadata[\s\S]*?(?=\n##\s|$)/i, '').replace(/^#+\s*(Contents|Page \d+)\s*$/gim, '').trim();
  // Taranmış PDF: yazı yok, sayfaları ekranda görüntüye çevrilip okunacak
  if (plain.length < 40 && /\.pdf$/i.test(f.name)) { await markText(db, f.id, 'pages'); return { id: f.id, status: 'pages' }; }
  return { id: f.id, status: await saveText(db, f.id, plain) };
}
async function searchFiles(db, b) {
  const list = (Array.isArray(b.terms) ? b.terms : []).flatMap((t) => Search.tokens(t)).filter((x, i, a) => a.indexOf(x) === i).slice(0, 8);
  if (!list.length) return [];
  const args = [], hit = list.map((t) => `(CASE WHEN ${Search.variants(t).map((v) => { args.push(v); return `instr(t.norm,?${args.length})>0`; }).join(' OR ')} THEN 1 ELSE 0 END)`);
  const need = b.any ? 1 : list.length;
  const { results } = await db.prepare(`SELECT * FROM (SELECT t.file_id, t.text, t.norm, ${hit.join('+')} AS n FROM file_texts t WHERE t.status='ok') WHERE n>=${need} ORDER BY n DESC LIMIT 30`).bind(...args).all();
  return results.map((x) => ({ id: x.file_id, n: x.n, text: Search.snippet(x.text, x.norm, list, b.wide ? 1300 : 220) }));
}

// ---------- Bildirimler ----------
const setMeta = (db, k, v) => db.prepare(`INSERT OR REPLACE INTO meta (k,v) VALUES (?,?)`).bind(k, String(v)).run();
async function vapid(db) {
  let v = await getMeta(db, 'vapid');
  if (!v) {
    // Aynı anda iki istek gelirse ilk yazılan anahtar geçerlidir
    await db.prepare(`INSERT OR IGNORE INTO meta (k,v) VALUES ('vapid',?)`).bind(JSON.stringify(await newVapid())).run();
    v = await getMeta(db, 'vapid');
  }
  return JSON.parse(v);
}
const pushSettings = async (db) => ({ hour: Number((await getMeta(db, 'push_hour')) ?? 16), weekend: (await getMeta(db, 'push_weekend')) === '1' });
async function pushAll(db, data, only, urgent) {
  const { results } = await db.prepare(only ? `SELECT * FROM push_subs WHERE id=?` : `SELECT * FROM push_subs ORDER BY created_at DESC LIMIT 20`).bind(...(only ? [only] : [])).all();
  if (!results.length) return { ok: 0, fail: 0 };
  const v = await vapid(db), origin = await getMeta(db, 'push_origin'), c = { ok: 0, fail: 0 };
  for (const x of results) {
    const r = await send(x, data, v, origin, urgent).catch((e) => { console.error('bildirim', e?.message); return 'fail'; });
    if (r === 'ok') c.ok++; else { c.fail++; if (r === 'gone') await db.prepare(`DELETE FROM push_subs WHERE id=?`).bind(x.id).run(); }
  }
  return c;
}
// Saati gelen hatırlatmalar: her biri bir kez, dakikasında gönderilir
async function remindTimed(env, ms) {
  const db = env.DB;
  await init(db);
  const at = new Date(ms).toISOString(), old = new Date(ms - 6 * 36e5).toISOString();
  const { results } = await db.prepare(`SELECT id, title, remind_at FROM tasks WHERE reminded=0 AND remind_at IS NOT NULL AND remind_at<=? AND status<>'bitti' ORDER BY remind_at LIMIT 8`).bind(at).all();
  const out = [];
  for (const x of results) {
    if (!(await db.prepare(`UPDATE tasks SET reminded=1 WHERE id=? AND reminded=0 AND remind_at=?`).bind(x.id, x.remind_at).run()).meta.changes) continue;
    // Altı saatten eskisi artık gönderilmez (ör. bildirimler o sırada kapalıydı)
    if (x.remind_at < old) { out.push('eski'); continue; }
    const c = await pushAll(db, { title: 'Hatırlatma', body: x.title.slice(0, 300), tag: 'is-' + x.id, url: '/#/yapilacaklar' }, null, true);
    if (!c.ok) await db.prepare(`UPDATE tasks SET reminded=0 WHERE id=? AND remind_at=?`).bind(x.id, x.remind_at).run(); // sonraki dakikada yeniden dene
    out.push(c.ok ? 'gönderildi' : 'gönderilemedi');
  }
  return out;
}
async function remind(env, ms) {
  const db = env.DB;
  await init(db);
  if (!(await db.prepare(`SELECT id FROM push_subs LIMIT 1`).first())) return 'cihaz yok';
  const set = await pushSettings(db), t = trNow(ms), wd = t.date.getDay();
  // Saat kaçırılırsa üç saat içinde telafi edilir
  if (t.hour < set.hour || t.hour > set.hour + 3) return 'saati değil';
  if (!set.weekend && (wd === 0 || wd === 6)) return 'hafta sonu';
  await db.prepare(`INSERT OR IGNORE INTO meta (k,v) VALUES ('push_last','')`).run();
  if (!(await db.prepare(`UPDATE meta SET v=?1 WHERE k='push_last' AND v<>?1`).bind(t.day).run()).meta.changes) return 'bugün bakıldı';
  const q = (sql, ...a) => db.prepare(sql).bind(...a), since = new Date(ms - 36 * 36e5).toISOString();
  const r = (await db.batch([
    q(`SELECT status, due, priority FROM tasks WHERE status<>'bitti' AND (due IS NOT NULL OR priority='yuksek')`), q(`SELECT id, period FROM cl_lists WHERE deleted_at IS NULL`), q(`SELECT id, list_id FROM cl_items WHERE deleted_at IS NULL`),
    q(`SELECT item_id, period_key FROM cl_checks WHERE checked_at > ?`, new Date(ms - 400 * 864e5).toISOString()),
    q(`SELECT period_months, (SELECT MAX(created_at) FROM procedure_checks c WHERE c.procedure_id=p.id) AS last FROM procedures p WHERE period_months IS NOT NULL`),
    q(`SELECT name || ' lisansı' AS n, expires AS d FROM programs WHERE expires IS NOT NULL UNION ALL SELECT COALESCE(f.name || ', ','') || x.title, x.valid_until FROM firm_docs x LEFT JOIN firms f ON f.id=x.firm_id WHERE x.valid_until IS NOT NULL`),
    q(`SELECT done_at AS d FROM tasks WHERE status='bitti' AND done_at > ?1 UNION ALL SELECT checked_at FROM cl_checks WHERE checked_at > ?1 UNION ALL SELECT created_at FROM procedure_checks WHERE created_at > ?1 UNION ALL SELECT created_at FROM evidence WHERE created_at > ?1`, since),
  ])).map((x) => x.results);
  const lines = build({ tasks: r[0], lists: r[1], items: r[2], checks: r[3], procs: r[4], ends: r[5], active: r[6].map((x) => x.d) }, t, set.weekend);
  if (!lines.length) return 'hatırlatacak şey yok';
  const c = await pushAll(db, { title: 'Bugünün hatırlatmaları', body: lines.join('\n') });
  return `gönderildi ${c.ok}/${c.ok + c.fail}: ${lines.join(' | ')}`;
}

async function handle(req, env) {
  const url = new URL(req.url);
  const p = url.pathname.replace(/^\/api\/?/, '').split('/');
  const m = req.method;
  const db = env.DB;
  await init(db);

  // Başka sitelerden gelen değişiklik isteklerini engelle
  if (m !== 'GET' && req.headers.get('x-panel') !== '1') throw new Fail(403, 'İzin verilmedi.');
  const body = async () => {
    const b = await req.json().catch(() => null);
    if (!b || typeof b !== 'object') throw new Fail(400, 'Geçersiz istek.');
    return b;
  };

  if (p[0] === 'state' && m === 'GET') {
    const salt = await getMeta(db, 'salt');
    return json({ setup: !!salt, salt, auth: salt ? await isAuthed(req, db) : false });
  }
  if (p[0] === 'setup' && m === 'POST') {
    const b = await body();
    if (!isKey(b.key) || !isSalt(b.salt)) throw new Fail(400, 'Geçersiz istek.');
    const r = await db.prepare(`INSERT OR IGNORE INTO meta (k,v) VALUES ('key',?)`).bind(await sha('panel:' + b.key)).run();
    if (!r.meta.changes) throw new Fail(409, 'Panel zaten kurulmuş.');
    await db.batch([
      db.prepare(`INSERT OR REPLACE INTO meta (k,v) VALUES ('salt',?)`).bind(b.salt),
      db.prepare(`INSERT OR REPLACE INTO meta (k,v) VALUES ('name',?)`).bind(String(b.name || '').trim().slice(0, 80)),
    ]);
    return json({ ok: true }, 200, await newSession(db));
  }
  if (p[0] === 'login' && m === 'POST') {
    await checkKey(req, db, (await body()).key);
    return json({ ok: true }, 200, await newSession(db));
  }

  if (!(await isAuthed(req, db))) throw new Fail(401, 'Oturum açmanız gerekiyor.');

  if (p[0] === 'logout' && m === 'POST') {
    await db.prepare(`DELETE FROM sessions WHERE hash=?`).bind(await sha(cookieToken(req))).run();
    return json({ ok: true }, 200, { 'set-cookie': 'panel_s=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict' });
  }
  if (p[0] === 'password' && m === 'POST') {
    const b = await body();
    if (!isKey(b.newKey) || !isSalt(b.newSalt)) throw new Fail(400, 'Geçersiz istek.');
    await checkKey(req, db, b.key);
    await db.batch([
      db.prepare(`UPDATE meta SET v=? WHERE k='key'`).bind(await sha('panel:' + b.newKey)),
      db.prepare(`UPDATE meta SET v=? WHERE k='salt'`).bind(b.newSalt),
      db.prepare(`DELETE FROM sessions`),
      db.prepare(`DELETE FROM push_subs`),
    ]);
    return json({ ok: true }, 200, await newSession(db));
  }
  if (p[0] === 'name' && m === 'POST') {
    await db.prepare(`INSERT OR REPLACE INTO meta (k,v) VALUES ('name',?)`).bind(String((await body()).name || '').trim().slice(0, 80)).run();
    return json({ ok: true });
  }

  if (p[0] === 'search' && m === 'POST') return json({ files: await searchFiles(db, await body()) });
  if (p[0] === 'scan' && m === 'POST') {
    if (p[1] === 'setting') {
      const on = !!(await body()).on;
      await setMeta(db, 'scan', on ? '1' : '0');
      if (!on) await db.prepare(`DELETE FROM file_texts`).run();
      return json({ ok: true });
    }
    if ((await getMeta(db, 'scan')) === '0') throw new Fail(403, 'Dosya tarama kapalı.');
    if (p[1] === 'next') return json((await scanNext(env)) || { done: true });
    if (p[1] === 'text') {
      const b = await body(), f = await db.prepare(`SELECT id FROM files WHERE id=?`).bind(p[2] || '').first();
      if (!f) throw new Fail(404, 'Dosya bulunamadı.');
      return json({ id: f.id, status: await saveText(db, f.id, b.text) });
    }
    if (p[1] === 'page') {
      const data = await req.text();
      if (data.length > 3e6 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data.slice(0, 200) + '=')) throw new Fail(400, 'Sayfa okunamadı.');
      return json({ text: await aiCall(() => readImage(env, data)) });
    }
    if (p[1] === 'image') {
      const f = await db.prepare(`SELECT id FROM files WHERE id=?`).bind(p[2] || '').first();
      if (!f) throw new Fail(404, 'Dosya bulunamadı.');
      const data = await req.text();
      if (data === 'fail') { await markText(db, f.id, 'skip'); return json({ id: f.id, status: 'skip' }); }
      if (data.length > 3e6 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data.slice(0, 200) + '=')) throw new Fail(400, 'Görsel okunamadı.');
      const text = await aiCall(() => readImage(env, data));
      return json({ id: f.id, status: await saveText(db, f.id, text) });
    }
  }
  if (p[0] === 'push' && m === 'POST') {
    const b = await body();
    if (p[1] === 'sub') {
      const x = { endpoint: String(b.endpoint || ''), p256dh: String(b.p256dh || ''), auth: String(b.auth || '') };
      if (!validSub(x)) throw new Fail(400, 'Bu tarayıcının bildirim servisi desteklenmiyor.');
      await db.prepare(`INSERT OR REPLACE INTO push_subs VALUES (?,?,?,?,?)`).bind(await sha(x.endpoint), x.endpoint, x.p256dh, x.auth, now()).run();
      await setMeta(db, 'push_origin', url.origin);
      return json({ ok: true });
    }
    if (p[1] === 'unsub') {
      await db.prepare(`DELETE FROM push_subs WHERE id=?`).bind(await sha(String(b.endpoint || ''))).run();
      return json({ ok: true });
    }
    if (p[1] === 'settings') {
      const h = Number(b.hour);
      if (!Number.isInteger(h) || h < 7 || h > 21) throw new Fail(400, 'Geçersiz saat.');
      await setMeta(db, 'push_hour', h); await setMeta(db, 'push_weekend', b.weekend ? '1' : '0');
      return json({ ok: true });
    }
    if (p[1] === 'test') {
      const c = await pushAll(db, { title: 'Panelim', body: 'Bildirimler çalışıyor.' }, await sha(String(b.endpoint || '')));
      if (!c.ok) throw new Fail(502, 'Bildirim gönderilemedi. Kapatıp yeniden açmayı deneyin.');
      return json({ ok: true });
    }
  }
  if (p[0] === 'duties' && m === 'POST') {
    await db.prepare(`INSERT OR REPLACE INTO meta (k,v) VALUES ('duties',?)`).bind(String((await body()).text || '').trim().slice(0, 6000)).run();
    return json({ ok: true });
  }
  if (p[0] === 'ai-setting' && m === 'POST') {
    await db.prepare(`INSERT OR REPLACE INTO meta (k,v) VALUES ('ai',?)`).bind((await body()).on ? '1' : '0').run();
    return json({ ok: true });
  }
  if (p[0] === 'report' && m === 'POST') {
    const b = await body();
    if (!/^(gunluk|haftalik|aylik|yillik|ozel):[\dW_-]{4,21}$/.test(b.id || '')) throw new Fail(400, 'Geçersiz istek.');
    await db.prepare(`INSERT OR REPLACE INTO reports (id,text,marks,updated_at) VALUES (?,?,?,?)`).bind(b.id, String(b.text || '').slice(0, 10000), JSON.stringify((Array.isArray(b.marks) ? b.marks : []).map(String).slice(0, 20)), now()).run();
    return json({ ok: true });
  }
  if (p[0] === 'ai' && m === 'POST') {
    if ((await getMeta(db, 'ai')) === '0') throw new Fail(403, 'Yapay zekâ ayarlardan kapatılmış.');
    if (p[1] === 'speech') {
      // Ses doğrudan metin olarak gelir (base64 WAV), saklanmaz
      const audio = await req.text();
      if (audio.length < 1000 || audio.length > 3.2e6 || !/^[A-Za-z0-9+/=]{100}/.test(audio)) throw new Fail(400, 'Ses kaydı okunamadı.');
      return json({ text: await aiCall(() => speech(env, audio)) });
    }
    const b = await body();
    if (p[1] === 'entry') return json(await processEntry(env, b.table, String(b.id), b.fix === true));
    if (p[1] === 'split') {
      const text = String(b.text || '').trim().slice(0, 6000);
      if (!text) throw new Fail(400, 'Metin boş.');
      const today = /^\d{4}-\d{2}-\d{2}$/.test(b.today) ? b.today : now().slice(0, 10);
      return json({ items: await aiCall(() => split(env, text, today, b.kind === 'yapilacak' ? 'yapilacak' : 'yapildi')) });
    }
    if (p[1] === 'analyze') {
      const today = /^\d{4}-\d{2}-\d{2}$/.test(b.today) ? b.today : now().slice(0, 10);
      return json(await (b.id ? analyzeOne(env, String(b.id), today) : analyzeEvery(env, today)));
    }
    if (p[1] === 'terms') {
      const q = String(b.q || '').trim().slice(0, 300);
      if (!q) throw new Fail(400, 'Soru boş.');
      return json({ terms: await aiCall(() => terms(env, q)) });
    }
    if (p[1] === 'answer') {
      const src = (Array.isArray(b.sources) ? b.sources : []).slice(0, 14);
      if (!b.q || !src.length) throw new Fail(400, 'Kaynak bulunamadı.');
      return json(await aiCall(() => answer(env, String(b.q).slice(0, 300), String(b.today || '').slice(0, 10), src)));
    }
    if (p[1] === 'steps') {
      const text = String(b.text || '').trim().slice(0, 8000);
      if (!text) throw new Fail(400, 'Önce işin nasıl yapıldığını yazın.');
      return json({ steps: await aiCall(() => steps(env, { name: String(b.name || '').slice(0, 200), title: String(b.title || '').slice(0, 200), text })) });
    }
    if (p[1] === 'section') {
      const cutS = (v, n) => String(v || '').slice(0, n);
      if (!b.name || !b.heading) throw new Fail(400, 'Başlık boş.');
      return json({ text: await aiCall(() => section(env, { name: cutS(b.name, 300), kind: cutS(b.kind, 60) || 'Prosedür', notes: cutS(b.notes, 6000), heading: cutS(b.heading, 200), headings: (Array.isArray(b.headings) ? b.headings : []).slice(0, 40).map((h) => cutS(h, 200)), others: cutS(b.others, 9000) })) });
    }
    if (p[1] === 'range') {
      const r = await aiCall(() => range(env, String(b.q || '').slice(0, 300), /^\d{4}-\d{2}-\d{2}$/.test(b.today) ? b.today : now().slice(0, 10)));
      if (!r) throw new Fail(422, 'Tarih aralığını anlayamadım. "Aralık ayında" veya "geçen hafta" gibi yazın.');
      return json(r);
    }
    if (p[1] === 'summary') {
      const facts = String(b.facts || '').slice(0, 42000);
      if (!facts) throw new Fail(400, 'Özetlenecek kayıt yok.');
      return json(await aiCall(() => summary(env, facts, b.q ? String(b.q).slice(0, 300) : '')));
    }
  }

  if (p[0] === 'all' && m === 'GET') {
    const names = [...Object.keys(TABLES), 'cl_checks', 'files', 'reports', 'analyses'];
    const res = await db.batch(names.map((n) => db.prepare(`SELECT * FROM ${n}`)));
    const out = { name: await getMeta(db, 'name'), ai: (await getMeta(db, 'ai')) !== '0', duties: (await getMeta(db, 'duties')) || '',
      push: { key: (await vapid(db)).pub, ...(await pushSettings(db)), subs: (await db.prepare(`SELECT id FROM push_subs`).all()).results.map((x) => x.id) } };
    out.scan = { on: (await getMeta(db, 'scan')) !== '0', list: (await db.prepare(`SELECT file_id, status, tries FROM file_texts`).all()).results };
    names.forEach((n, i) => { out[n] = res[i].results; });
    return json(out);
  }

  if (p[0] === 'check' && m === 'POST') {
    const b = await body();
    if (typeof b.item_id !== 'string' || !/^\d{4}(-(W?\d{2}|Q\d)(-\d{2})?)?$/.test(b.period_key || '')) throw new Fail(400, 'Geçersiz istek.');
    const note = b.note ? String(b.note).trim().slice(0, 2000) : null;
    if (b.checked === false) {
      await db.prepare(`DELETE FROM cl_checks WHERE item_id=? AND period_key=?`).bind(b.item_id, b.period_key).run();
    } else if (b.checked === true) {
      const it = await db.prepare(`SELECT id FROM cl_items WHERE id=?`).bind(b.item_id).first();
      if (!it) throw new Fail(404, 'Madde bulunamadı.');
      await db.prepare(`INSERT OR IGNORE INTO cl_checks VALUES (?,?,?,?)`).bind(b.item_id, b.period_key, now(), note).run();
    } else {
      await db.prepare(`UPDATE cl_checks SET note=? WHERE item_id=? AND period_key=?`).bind(note, b.item_id, b.period_key).run();
    }
    return json({ ok: true });
  }

  if (p[0] === 'import' && m === 'POST') {
    const b = await body(), t = now(), str = (v) => (v ? String(v).trim().slice(0, 500) : null);
    const rows = (Array.isArray(b.rows) ? b.rows : []).slice(0, 1000).filter((x) => x && x.code && x.name)
      .map((x) => ({ id: uid(), code: str(x.code), name: str(x.name), kind: str(x.kind), scope: str(x.scope), published: str(x.published), revised: str(x.revised), rev: str(x.rev), retention: str(x.retention) }));
    if (!rows.length) throw new Fail(400, 'Listede doküman bulunamadı.');
    const f = (k) => `json_extract(value,'$.${k}')`, cols = ['kind', 'scope', 'published', 'revised', 'rev', 'retention'];
    const data = JSON.stringify(rows);
    // Kod zaten varsa yayın bilgileri güncellenir; ad, dosya ve kontrol geçmişi korunur
    const [up, ins] = await db.batch([
      db.prepare(`UPDATE procedures SET ${cols.map((c) => `${c}=(SELECT ${f(c)} FROM json_each(?1) WHERE ${f('code')}=procedures.code)`).join(',')} WHERE code IN (SELECT ${f('code')} FROM json_each(?1))`).bind(data),
      db.prepare(`INSERT INTO procedures (id,code,name,${cols.join(',')},created_at) SELECT ${f('id')},${f('code')},${f('name')},${cols.map(f).join(',')},?2 FROM json_each(?1) WHERE ${f('code')} NOT IN (SELECT code FROM procedures WHERE code IS NOT NULL)`).bind(data, t),
    ]);
    return json({ added: ins.meta.changes, updated: up.meta.changes });
  }
  if (p[0] === 'bulk-delete' && m === 'POST') {
    const b = await body(), ids = JSON.stringify((Array.isArray(b.ids) ? b.ids : []).map(String).slice(0, 1000));
    const inn = `IN (SELECT value FROM json_each(?))`, fq = `(owner='procedures' AND owner_id ${inn}) OR (owner='evidence' AND owner_id IN (SELECT id FROM evidence WHERE procedure_id ${inn}))`;
    const { results } = await db.prepare(`SELECT id FROM files WHERE ${fq}`).bind(ids, ids).all();
    await db.batch([
      db.prepare(`DELETE FROM files WHERE ${fq}`).bind(ids, ids),
      db.prepare(`DELETE FROM evidence WHERE procedure_id ${inn}`).bind(ids),
      db.prepare(`DELETE FROM analyses WHERE id ${inn}`).bind(ids),
      db.prepare(`DELETE FROM procedure_checks WHERE procedure_id ${inn}`).bind(ids),
      db.prepare(`UPDATE drafts SET procedure_id=NULL WHERE procedure_id ${inn}`).bind(ids),
      db.prepare(`DELETE FROM procedures WHERE id ${inn}`).bind(ids),
      db.prepare(`DELETE FROM file_texts WHERE file_id NOT IN (SELECT id FROM files)`),
    ]);
    for (const f of results) await env.FILES.delete(f.id);
    return json({ ok: true });
  }
  if (p[0] === 'select-offer' && m === 'POST') {
    const b = await body();
    const o = await db.prepare(`SELECT id, folder_id, selected FROM offers WHERE id=?`).bind(String(b.id)).first();
    if (!o) throw new Fail(404, 'Teklif bulunamadı.');
    await db.prepare(`UPDATE offers SET selected = CASE WHEN id=?1 THEN ?2 ELSE 0 END WHERE folder_id=?3`).bind(o.id, o.selected ? 0 : 1, o.folder_id).run();
    return json({ ok: true });
  }

  if (p[0] === 't' && Object.hasOwn(TABLES, p[1] || '')) {
    const table = p[1];
    if (m === 'POST' && !p[2]) {
      const d = clean(table, await body(), false);
      const id = uid();
      const cols = ['id', ...Object.keys(d), 'created_at'];
      await db.prepare(`INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`).bind(id, ...Object.values(d), now()).run();
      return json({ id });
    }
    if (m === 'PUT' && p[2]) {
      const d = clean(table, await body(), true);
      if (table === 'tasks' && d.due) {
        // Hesap verebilirlik: son tarih ileri alınırsa say
        await db.prepare(`UPDATE tasks SET postponed = COALESCE(postponed,0)+1 WHERE id=? AND due IS NOT NULL AND due < ?`).bind(p[2], d.due).run();
      }
      if (table === 'tasks' && 'remind_at' in d) {
        // Zaman değişirse yeniden hatırlatılır
        await db.prepare(`UPDATE tasks SET reminded=0 WHERE id=?1 AND COALESCE(remind_at,'')<>COALESCE(?2,'')`).bind(p[2], d.remind_at).run();
      }
      const cols = Object.keys(d);
      if (cols.length) {
        const r = await db.prepare(`UPDATE ${table} SET ${cols.map((c) => c + '=?').join(',')} WHERE id=?`).bind(...Object.values(d), p[2]).run();
        if (!r.meta.changes) throw new Fail(404, 'Kayıt bulunamadı.');
      }
      return json({ id: p[2] });
    }
    if (m === 'DELETE' && p[2]) {
      await removeRow(env, table, p[2]);
      return json({ ok: true });
    }
  }

  if (p[0] === 'files') {
    if (m === 'POST') {
      const owner = url.searchParams.get('owner') || '';
      const ownerId = url.searchParams.get('id') || '';
      if (!Object.hasOwn(FILE_OWNERS, owner)) throw new Fail(400, 'Geçersiz istek.');
      if (!(await db.prepare(`SELECT id FROM ${owner} WHERE id=?`).bind(ownerId).first())) throw new Fail(404, 'Kayıt bulunamadı.');
      if (Number(req.headers.get('content-length') || 0) > MAX_FILE) throw new Fail(413, 'Dosya en fazla 20 MB olabilir.');
      const buf = await req.arrayBuffer();
      if (!buf.byteLength) throw new Fail(400, 'Dosya boş.');
      if (buf.byteLength > MAX_FILE) throw new Fail(413, 'Dosya en fazla 20 MB olabilir.');
      let name = 'dosya';
      try { name = decodeURIComponent(req.headers.get('x-file-name') || 'dosya'); } catch { /* varsayılan ad */ }
      name = name.replace(/[\u0000-\u001f\\/"]/g, '_').slice(0, 200);
      const id = uid();
      await env.FILES.put(id, buf);
      await db.prepare(`INSERT INTO files VALUES (?,?,?,?,?,?,?)`)
        .bind(id, owner, ownerId, name, req.headers.get('content-type') || 'application/octet-stream', buf.byteLength, now()).run();
      return json({ id });
    }
    const f = p[1] && (await db.prepare(`SELECT * FROM files WHERE id=?`).bind(p[1]).first());
    if (!f) throw new Fail(404, 'Dosya bulunamadı.');
    if (m === 'DELETE') {
      await removeFiles(env, 'id=?', f.id);
      return json({ ok: true });
    }
    if (m === 'GET') {
      const data = await env.FILES.get(f.id, 'stream');
      if (!data) throw new Fail(404, 'Dosya henüz hazır değil, birazdan tekrar deneyin.');
      const inline = /^(application\/pdf|image\/(png|jpeg|gif|webp))$/.test(f.mime);
      return new Response(data, {
        headers: {
          'content-type': inline ? f.mime : 'application/octet-stream',
          'content-length': String(f.size),
          'content-disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(f.name).replace(/['()*]/g, (c) => '%' + c.charCodeAt(0).toString(16))}`,
          'x-content-type-options': 'nosniff',
          'cache-control': 'private, no-store',
        },
      });
    }
  }
  throw new Fail(404, 'Bulunamadı.');
}

export default {
  async scheduled(event, env) {
    const t = await remindTimed(env, event.scheduledTime);
    if (t.length) console.log('saatli:', t.join(', '));
    // Taranmamış dosyalar arka planda, dakikada bir tane
    if ((await getMeta(env.DB, 'scan')) !== '0' && (await getMeta(env.DB, 'ai')) !== '0') {
      const x = await scanNext(env).catch((e) => console.error('tarama', e?.message));
      if (x) console.log('tarama:', x.status);
    }
    // Günlük özet beş dakikada bir yoklanır, günde bir kez gider
    if (new Date(event.scheduledTime).getUTCMinutes() % 5 === 0) {
      const r = await remind(env, event.scheduledTime);
      if (r.startsWith('gönderildi') || event.debug) console.log('hatırlatma:', r);
    }
  },
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      return await handle(req, env);
    } catch (e) {
      if (e instanceof Fail) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'Sunucuda bir hata oluştu. Lütfen tekrar deneyin.' }, 500);
    }
  },
};
