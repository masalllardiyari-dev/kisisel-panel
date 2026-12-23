// Paneli Cloudflare'e yayınlar: giriş, veritabanı (D1), dosya deposu (KV), Worker.
// Tekrar çalıştırmak güvenlidir; var olan veriler korunur, yalnızca kod güncellenir.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
process.chdir(root);
const NAME = 'kisisel-panel', DB = 'kisisel-panel-db', KV = 'kisisel-panel-dosyalar';
const CLI = join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' };
const wr = (args, show = false) => {
  const r = spawnSync(process.execPath, [CLI, ...args], { env, encoding: 'utf8', stdio: show ? 'inherit' : ['ignore', 'pipe', 'pipe'] });
  return { ok: r.status === 0, out: r.stdout || '', err: (r.stderr || '') + (r.stdout || '') };
};
const stop = (m, detail) => { console.error('\nHATA: ' + m); if (detail) console.error('\n' + detail.trim().slice(-1500)); process.exit(1); };
const parse = (s, open) => { try { return JSON.parse(s.slice(s.indexOf(open))); } catch { return null; } };
const [maj, min] = process.versions.node.split('.').map(Number);
if (maj < 22 || (maj === 22 && min < 19)) stop(`Node.js ${process.versions.node} eski, en az 22.19 gerekiyor. YAYINLA.bat ile çalıştırın.`);
const step = (m) => console.log('\n> ' + m);

step('Cloudflare hesabı kontrol ediliyor');
let who = parse(wr(['whoami', '--json']).out, '{');
if (!who?.loggedIn) {
  console.log('Tarayıcıda Cloudflare açılacak. Giriş yapıp "Allow" düğmesine basın.');
  wr(['login'], true);
  who = parse(wr(['whoami', '--json']).out, '{');
  if (!who?.loggedIn) stop('Cloudflare girişi tamamlanmadı. Dosyayı yeniden çalıştırıp tekrar deneyin.');
}
const acc = who.accounts || [];
if (!acc.length) stop('Bu girişte Cloudflare hesabı bulunamadı.');
let a = acc[0];
if (acc.length > 1) {
  acc.forEach((x, i) => console.log(`  ${i + 1}) ${x.name}`));
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  a = acc[Number(await rl.question('Hangi hesapta yayınlansın? Numara yazın: ')) - 1];
  rl.close();
  if (!a) stop('Geçersiz seçim.');
}
env.CLOUDFLARE_ACCOUNT_ID = a.id;
console.log('Hesap: ' + a.name);

step('Veritabanı hazırlanıyor');
const dbs = () => { const r = wr(['d1', 'list', '--json']), j = parse(r.out, '['); if (!r.ok || !j) stop('Veritabanları listelenemedi.', r.err); return j.find((x) => x.name === DB); };
let db = dbs();
if (!db) {
  if (wr(['deployments', 'list', '--name', NAME]).ok) stop(`Hesabınızda "${NAME}" adlı başka bir Worker var. Üzerine yazmamak için durduruldu.`);
  const r = wr(['d1', 'create', DB]);
  if (!r.ok) stop('Veritabanı oluşturulamadı.', r.err);
  db = dbs();
}
step('Dosya deposu hazırlanıyor');
const kvs = () => { const r = wr(['kv', 'namespace', 'list']), j = parse(r.out, '['); if (!r.ok || !j) stop('Dosya depoları listelenemedi.', r.err); return j.find((x) => x.title === KV); };
let kv = kvs();
if (!kv) {
  const r = wr(['kv', 'namespace', 'create', KV]);
  if (!r.ok) stop('Dosya deposu oluşturulamadı.', r.err);
  kv = kvs();
}
if (!db?.uuid || !kv?.id) stop('Kaynak kimlikleri okunamadı. Birkaç saniye sonra yeniden çalıştırın.');

step('Panel yayınlanıyor');
const cfg = JSON.parse(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, ''));
cfg.account_id = a.id;
Object.assign(cfg.d1_databases[0], { database_name: DB, database_id: db.uuid });
cfg.kv_namespaces[0].id = kv.id;
writeFileSync('wrangler.yayin.json', JSON.stringify(cfg, null, 2));
const log = join(root, '.yayin-sonuc.ndjson');
rmSync(log, { force: true });
env.WRANGLER_OUTPUT_FILE_PATH = log;
if (!wr(['deploy', '-c', 'wrangler.yayin.json'], true).ok) stop('Yayınlama tamamlanamadı. Yukarıdaki mesajı Claude ile paylaşabilirsiniz.');
let url = '';
if (existsSync(log)) {
  for (const l of readFileSync(log, 'utf8').split('\n')) { try { const j = JSON.parse(l); if (j.type === 'deploy') url = (j.targets || []).find((t) => /workers\.dev/.test(t)) || ''; } catch { /* boş satır */ } }
  rmSync(log, { force: true });
}
if (url && !/^https:\/\//.test(url)) url = 'https://' + url;
console.log('\n=============================================');
console.log(' PANEL YAYINDA' + (url ? ': ' + url : '. Adres yukarıda yazıyor.'));
console.log(' Hemen açıp şifrenizi belirleyin.');
console.log('=============================================');
if (url && process.platform === 'win32') spawnSync('explorer.exe', [url]);
