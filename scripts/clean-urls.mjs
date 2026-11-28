// postbuild: give every content and legal page an extensionless twin, dist/<slug>.html -> dist/<slug>.
//
// Render serves a real file before any redirect or rewrite rule, and routes in render.yaml are
// not synced for this service (the live rules are whatever is saved in the Render dashboard),
// so /<slug> is only reliable if a file has exactly that name. render.yaml sets its
// Content-Type to text/html, since Render cannot infer one without an extension.
import { copyFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONTENT_PAGES, LEGAL_PAGES } from './content-pages.mjs';

const dist = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const pages = [...CONTENT_PAGES, ...LEGAL_PAGES];

for (const slug of pages) {
  const from = resolve(dist, `${slug}.html`);
  if (!existsSync(from)) {
    console.error(`clean-urls: ${slug}.html is missing from dist`);
    process.exit(1);
  }
  copyFileSync(from, resolve(dist, slug));
}
console.log(`clean-urls: ${pages.length} pages -> /${pages.join(', /')}`);
