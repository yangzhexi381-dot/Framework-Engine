import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { loadPortal, validateRegistry, renderPortal } from '../scripts/portal-registry.mjs';

const { registry, html } = loadPortal();
const template = readFileSync(new URL('../portal/index.template.html', import.meta.url), 'utf8');

test('registry generates the checked-in accessible portal and preserves every entry', () => {
  assert.equal(html, readFileSync(new URL('../playground/index.html', import.meta.url), 'utf8'));
  for (const a of registry.apps) {
    assert.ok(html.includes('href="' + a.href + '"'), a.id);
    assert.ok(html.includes(a.role === 'hub' ? a.description : a.title), a.id);
  }
  for (const c of registry.categories) assert.ok(html.includes('href="#' + c.id + '"'));
});
test('public chemistry directory contains only CF and CF Literature', () => {
  const chemistry = registry.apps.filter(app => app.category === 'chemistry');
  assert.deepEqual(chemistry.map(app => app.id), ['cf', 'literature']);
  assert.deepEqual(registry.categories.find(category => category.id === 'chemistry').groups.map(group => group.id), ['knowledge']);
  assert.equal(registry.apps.some(app => ['structure', 'daniell', 'lighthouse'].includes(app.id)), false);
  assert.equal(registry.apps.some(app => app.title === '灯塔值守'), false);
  assert.equal(registry.apps.some(app => app.id === 'traitor'), true);
  assert.equal(registry.apps.some(app => app.category === 'worlds' && app.id === 'last-summer'), true);
  assert.equal(registry.apps.some(app => app.category === 'worlds' && app.id === 'two-seventeen'), true);
});
test('rejects duplicate IDs, missing group, unsafe URLs and parent cycles', () => {
  for (const mutate of [
    r => r.apps.push({...r.apps[0]}),
    r => { r.apps.find(a=>a.id==='cf').group='missing'; },
    r => { r.apps[0].href='./../secret.html'; },
    r => { r.apps.find(a=>a.id==='cf').href='javascript:alert(1)'; },
    r => { r.apps.find(a=>a.id==='cf').parent='literature'; },
    r => { r.apps.find(a=>a.id==='literature').parent='missing'; },
    r => { r.apps[0].href='//example.test/'; }
  ]) {
    const copy=structuredClone(registry); mutate(copy);
    assert.throws(()=>validateRegistry(copy), /Portal registry:/);
  }
});
test('new categories and apps render without manually editing the template', () => {
  const r=structuredClone(registry);
  r.categories.push({id:'mathematics',title:'数学',layout:'list'});
  r.apps.push({id:'linear-algebra',category:'mathematics',title:'线性代数 & <向量>',description:'示例',launch:'external',href:'https://example.test/math/'});
  const output=renderPortal(r,template);
  assert.ok(output.includes('href="#mathematics"'));
  assert.ok(output.includes('线性代数 &amp; &lt;向量&gt;'));
  assert.ok(output.includes('href="https://example.test/math/"'));
});
