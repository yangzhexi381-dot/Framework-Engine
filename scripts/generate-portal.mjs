import { readFileSync, writeFileSync } from 'node:fs';
import { loadPortal } from './portal-registry.mjs';
const file = new URL('../playground/index.html', import.meta.url);
const { html } = loadPortal();
if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8') !== html) throw new Error('Portal is stale. Run npm run portal:generate.');
  console.log('Portal registry and generated HTML match.');
} else {
  writeFileSync(file, html);
  console.log('Generated playground/index.html from portal/apps.json.');
}
