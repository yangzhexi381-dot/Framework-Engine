import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const checkout = process.argv[2];
assert.ok(checkout, 'Usage: node scripts/check-cf-portal.mjs /path/to/CF');
const git = (...args) => execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8' });
const head = git('rev-parse', 'HEAD').trim();
const read = path => git('show', head + ':' + path);
const root = 'https://yangzhexi381-dot.github.io/Chemistry-Framework/';
const portal = readFileSync(new URL('../playground/index.html', import.meta.url), 'utf8');
const lab = readFileSync(new URL('../playground/structure.html', import.meta.url), 'utf8');
const legacyRoutes = readFileSync(new URL('../examples/demo.js', import.meta.url), 'utf8');
const index = JSON.parse(read('data/curriculum/index.json'));
const structure = index.chapters.filter(chapter => chapter.bookId === 'structure');
const sections = new Map();
for (const chapter of structure) {
  const data = JSON.parse(read(chapter.path));
  assert.equal(data.sections.length, chapter.sectionCount, chapter.id + ' section count');
  for (const section of data.sections) {
    assert.ok(!sections.has(section.id), 'Duplicate section ' + section.id);
    sections.set(section.id, section);
  }
}
for (const chapter of [4, 5, 6]) {
  const id = 'sc.' + chapter + '.1';
  assert.ok(lab.includes(root + '#learn/' + id), 'Missing lab link ' + id);
  assert.ok(sections.has(id), 'Missing CF lesson ' + id);
}
assert.ok(!portal.includes('href="./playground/structure.html"'), 'Retired standalone structure entry remains in portal');
assert.ok(!portal.includes('丹尼尔电池模型') && !portal.includes('电化学'), 'Retired electrochemistry entry remains in portal');
assert.ok(!portal.includes('灯塔值守'), 'Retired Lighthouse Watch entry remains in portal');
assert.ok(legacyRoutes.includes(root + '#model.daniell'), 'Legacy Daniell route does not target the CF model');
assert.ok(read('src/curriculum.js').includes("'model.daniell': ['workbench', 'daniell-cell']"), 'CF model route is missing');
assert.ok(read('index.html').includes('id="daniell-cell"'), 'CF Daniell model anchor is missing');
const combined = portal + '\n' + lab;
for (const match of combined.matchAll(/https:\/\/yangzhexi381-dot\.github\.io\/Chemistry-Framework\/#learn\/(sc\.\d+\.\d+)/g)) {
  assert.ok(sections.has(match[1]), 'Broken lesson route ' + match[1]);
}
assert.ok(portal.includes(root + 'literature/read.html'), 'Missing literature entry');
assert.ok(read('literature/read.html').includes('<'), 'Missing CF reader document');
console.log('CF portal route contract passed at ' + head);
