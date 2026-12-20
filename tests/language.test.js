import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

function language(file,value){
  const globals={
    window:{},localStorage:{getItem:()=>value},
    document:{readyState:'loading',addEventListener(){}},
    MutationObserver:class {},addEventListener(){}
  };
  for(const name of ['language',file]){
    runInNewContext(readFileSync(new URL('../site/'+name+'.js',import.meta.url),'utf8'),globals);
  }
  return globals.window.feLanguage;
}

test('no preference preserves the original edition and only supported locale keys are read',()=>{
  for(const locale of [null,'invalid','constructor']){
    const {translate}=language('between/language',locale);
    assert.equal(translate('中界大厅'),'中界大厅');
    assert.equal(translate('Navigation Terminal'),'Navigation Terminal');
  }
});
test('translated UI preserves numbers, spacing and unknown text',()=>{
  const en=language('between/language','en').translate;
  assert.equal(en(' 前往研究所 '),' Go to The Institute ');
  assert.equal(en('前往Central Station'),'Go to Central Station');
  assert.equal(en('2026.12.20'),'2026.12.20');
  const zh=language('between/language','zh').translate;
  assert.equal(zh('Go to Station West'),'前往站西街');
  assert.equal(zh('Navigation Terminal'),'导航终端');
  const studio=language('studio/studio-language','zh');
  assert.equal(studio.translate('Settings'),'设置');
  const atlas=language('studio/atlas-language','en');
  assert.equal(atlas.translate('透明之夜'),'The Night Beyond');
  assert.equal(atlas.translate('Valley Platform','zh'),'山谷候车台');
});
