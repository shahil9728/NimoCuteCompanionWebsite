// Tell Bing (and the other IndexNow engines: Yandex, Seznam, Naver) which pages changed,
// so they recrawl within minutes instead of whenever they next visit. Bing's index also
// feeds ChatGPT search and Copilot.
//
// Run AFTER a deploy, once the key file is live:
//   npm run indexnow                      -> every URL in public/sitemap.xml
//   npm run indexnow -- /nimo-vs-timo /   -> just these paths
//
// The key is public by design: IndexNow checks that https://www.heynimo.in/<key>.txt
// contains it, which proves we own the site.
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOST = 'www.heynimo.in';
const KEY = '668842433e4c9bd12a4c261ddffb5a95';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const args = process.argv.slice(2);
const urls = args.length
  ? args.map((p) => `https://${HOST}${p.startsWith('/') ? p : `/${p}`}`)
  : [...readFileSync(resolve(root, 'public/sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

const keyLocation = `https://${HOST}/${KEY}.txt`;
const live = await fetch(keyLocation).then((r) => (r.ok ? r.text() : '')).catch(() => '');
if (live.trim() !== KEY) {
  console.error(`indexnow: ${keyLocation} isn't live yet. Deploy first, then run this again.`);
  process.exit(1);
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation, urlList: urls }),
});
// 200 = accepted, 202 = accepted, key check pending. Anything else is an error.
console.log(`indexnow: HTTP ${res.status} for ${urls.length} URL(s)`);
urls.forEach((u) => console.log('  ' + u));
if (res.status !== 200 && res.status !== 202) {
  console.error(await res.text());
  process.exit(1);
}
