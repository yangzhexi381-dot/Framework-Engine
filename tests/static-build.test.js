import { serveDemo } from '../scripts/serve.js';
import { cinemaPage } from '../scripts/hosted-cinema.mjs';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import test from 'node:test';
import { prepareHostedStory } from '../scripts/hosted-story.mjs';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('static build preserves the demo route and local module graph without publishing repository files', async () => {
  const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), 'fe-static-build-'));
  const output = path.join(temporaryRoot, 'site');
  try {
    const result = spawnSync(process.execPath, ['scripts/build-static.js', '--out-dir', output], {
      cwd: projectRoot,
      encoding: 'utf8'
    });
    assert.equal(result.status, 0, result.stderr);

    // Check the published bundles, including legacy links and the train shortcut.
    // Three.js contains its unused AudioContext class even in silent scenes.
    for (const file of [
      'between/app.js','between/endless/index.html','between/endless/main.js',
      'playground/story-runtime.js','studio/worlds/dream-atlas/emergence.js',
      ...['dream-atlas/index','dream-atlas/lightbound','two-seventeen/index',
        'two-seventeen/legacy','last-summer/index','last-summer/legacy'].map(name=>'studio/worlds/'+name+'.html'),
      'studio/worlds/dream-atlas/night-haven.js','studio/worlds/dream-atlas/last-day.js'
    ]) {
      const published = await readFile(path.join(output,file),'utf8');
      assert.doesNotMatch(published, /we\("mute"\)|createOscillator\(|new AudioContext|new Audio\(|speechSynthesis|<audio\b|<video\b|id="(?:audio|sound|mute|music)"|soundToggle|=window\.AudioContext/,file);
    }

    // A developer preview must render the same shaders and assets as Pages.
    for(const file of ['dream-atlas/index','dream-atlas/lightbound','last-summer/index','last-summer/legacy','two-seventeen/index','two-seventeen/legacy']){
      const name='studio/worlds/'+file+'.html';
      let status;
      const local=await new Promise(resolve=>serveDemo({method:'GET',url:'/'+name+'?quality=4k'},{
        writeHead(code){status=code;return this;},
        end(bytes){resolve(Buffer.from(bytes??''));}
      }));
      assert.equal(status,200,name);
      assert.deepEqual(local,await readFile(path.join(output,name)),name+' preview matches the publish bytes');
    }

    const atlasPage = await readFile(path.join(output,"studio/worlds/dream-atlas/index.html"),"utf8");
    assert.match(atlasPage, /let feLanding;function Ug/);
    const rootPage = await readFile(path.join(output, 'index.html'), 'utf8');
    const catalog = JSON.parse(await readFile(path.join(output, 'apps.json'), 'utf8'));
    assert.deepEqual(catalog, JSON.parse(await readFile(path.join(projectRoot, 'portal/apps.json'), 'utf8')));
    for (const app of catalog.apps) assert.ok(rootPage.includes('href="' + app.href + '"'));
    for (const retiredApp of ['结构化学', '丹尼尔电池模型', '灯塔值守']) {
      assert.equal(rootPage.includes(retiredApp), false, `${retiredApp} is absent from the public portal`);
    }
    assert.ok(rootPage.includes('href="https://yangzhexi381-dot.github.io/Chemistry-Framework/"'));
    assert.ok(rootPage.includes('href="https://yangzhexi381-dot.github.io/Chemistry-Framework/literature/read.html"'));
    assert.ok(rootPage.includes('href="./studio/"'));
    assert.ok(rootPage.includes('href="https://yangzhexi381-dot.github.io/Chemistry-Framework/"'));
    for (const world of ['last-summer', 'two-seventeen']) {
      assert.ok(rootPage.includes(`href="./studio/?world=${world}"`));
      assert.ok((await stat(path.join(output, 'studio/worlds', world, 'index.html'))).isFile());
      assert.ok((await stat(path.join(output, 'media', world + '.webp'))).isFile());
    }
    const valley = await readFile(path.join(output, 'studio/worlds/dream-atlas/gallery.html'), 'utf8');
    const train = await readFile(path.join(output, 'studio/worlds/dream-atlas/lightbound.html'), 'utf8');
    assert.match(valley, /href=".\/lightbound\.html\?world=train"/);
    assert.match(train, /<html lang="en">/);
    assert.doesNotMatch(train.split('<script>/* Three.js MIT License')[0], /\p{Script=Han}/u);
    const atlasPath = path.join('studio/worlds/dream-atlas', 'index.html');
    const atlas = await readFile(path.join(output, atlasPath), 'utf8');
    const atlasOriginal = await readFile(path.join(projectRoot, 'site', atlasPath), 'utf8');
    assert.match(atlas, /feAtlasLegacyMode/);
    assert.match(atlas, /feAtlasMaterial\(r,"terrazzo",/);
    assert.match(atlas, /feAtlasMaterial\(r,"frost",/);
    assert.match(atlas, /feRailWood/);
    for (const hook of ['feDreamArt', 'feDreamInstances', 'feDreamMeadow', 'feDreamRail', 'feDreamSchool', 'feNightTrim']) {
      assert.ok(atlas.includes(hook), hook + ' is hosted');
      assert.ok(!atlasOriginal.includes(hook), hook + ' leaves offline source intact');
    }
    assert.ok(atlas.includes('get("art")!=="first"'));
    assert.doesNotMatch(atlasOriginal, /feAtlasLegacyMode/);
    assert.match(atlas, /function feFilmRound\(/);
    assert.match(atlas, /function feFilmRail\(/);
    assert.doesNotMatch(atlasOriginal, /function feFilmRound\(/);
    // Empty external scripts can immediately precede the inline renderer.
    // Compile the complete source in process so a closed stdin cannot mask errors.
    for (const [filename, html] of [['index.html', atlas], ['lightbound.html', train]]) {
      const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
      const renderer = scripts.find(([, body]) => body.includes('function feFilmRound('));
      assert.ok(renderer, filename + ' includes the inline Atlas renderer');
      for (const name of ['atlas-surfaces.js', 'optics.js']) {
        assert.ok(html.slice(0, renderer.index).includes('src="./' + name + '?'), name + ' loads first');
      }
      new Script(renderer[1], { filename });
    }
    for (const filename of ['atlas-surfaces.js', 'optics.js']) {
      new Script(await readFile(path.join(output, 'studio/worlds/dream-atlas', filename), 'utf8'), { filename });
    }
    assert.ok(Buffer.byteLength(atlas) - Buffer.byteLength(atlasOriginal) < 26000,
      'hosted mode stays compact without image downloads');
    const craft = await readFile(path.join(output, 'studio/worlds/dream-atlas/railcraft.js'), 'utf8');
    assert.match(atlas, /railcraft\.js\?v=2/);
    assert.match(train, /railcraft\.js\?v=2/);
    assert.match(craft, /window\.feCraftRail/);
    assert.doesNotMatch(atlasOriginal, /railcraft\.js/);
    const summerPath = 'studio/worlds/last-summer';
    const summer = await readFile(path.join(output, summerPath, 'index.html'), 'utf8');
    assert.match(summer, /float terrace=smoothstep/);
    assert.match(summer, /const rows=Math.min\(5,Math.ceil\(Ke/);
    assert.deepEqual(await readFile(path.join(output, summerPath, 'legacy.html')),
      Buffer.from(cinemaPage('last-summer',await readFile(path.join(projectRoot, 'site', summerPath, 'legacy.html'),'utf8'))));
    const citySource = path.join('studio/worlds/two-seventeen', 'index.html');
    const cityHosted = await readFile(path.join(output, citySource), 'utf8');
    assert.match(cityHosted, /lightbound-east-quay/);
    assert.match(cityHosted, /RETURN PLATFORM/);
    assert.match(cityHosted, /float canopyShelter/);
    assert.match(cityHosted, /const noodle=S\.name/);
    const legacy = path.join('studio/worlds/two-seventeen', 'legacy.html');
    assert.deepEqual(await readFile(path.join(output, legacy)), Buffer.from(cinemaPage('two-seventeen',await readFile(path.join(projectRoot, 'site', legacy),'utf8'))));
    for (const name of ['story.html']) {
      assert.ok(rootPage.includes(`href="./playground/${name}"`));
      const relativePath = path.join('playground', name);
      const source = await readFile(path.join(projectRoot, relativePath), 'utf8');
      const prepared = prepareHostedStory(source);
      const html = await readFile(path.join(output, relativePath), 'utf8');
      const runtime = await readFile(path.join(output, 'playground/story-runtime.js'), 'utf8');
      assert.equal(html, prepared.html);
      assert.equal(runtime, prepared.runtime);
      assert.ok(html.length < 100000, 'initial HTML is small');
      assert.match(runtime, /from '\.\.\/src\/adapters\/story\/save-store\.js'/);
      assert.doesNotMatch(html + runtime, /data:(?:image\/(?:webp|svg\+xml)|text\/javascript);base64,/);
      for (const [name, bytes] of prepared.assets) {
        assert.deepEqual(await readFile(path.join(output, 'playground/story-assets', name)), bytes);
      }
      assert.ok(prepared.assets.size > 10);
      assert.ok((await stat(path.join(output, 'src/adapters/story/save-store.js'))).isFile());
    }
    assert.equal(rootPage.includes('href="./playground/structure.html"'), false);
    assert.ok((await stat(path.join(output, 'playground/structure.html'))).isFile());
    assert.ok((await stat(path.join(output, 'examples/index.html'))).isFile());
    assert.ok((await stat(path.join(output, 'examples/demo.js'))).isFile());
    assert.ok((await stat(path.join(output, 'examples/style.css'))).isFile());

    // The browser resolves ./examples/ relative to the hosted root, including a project subpath.
    for (const hostedRoot of ['/', '/project/']) {
      const resolvedEntry = new URL('./examples/', `https://example.test${hostedRoot}`);
      assert.equal(resolvedEntry.pathname, `${hostedRoot}examples/`);
    }

    const demo = await readFile(path.join(output, 'examples/demo.js'), 'utf8');
    assert.match(demo, /Chemistry-Framework\/#model\.daniell/);
    assert.match(demo, /playground\/story\.html/);
    assert.doesNotMatch(demo, /灯塔值守/);
    assert.ok((await stat(path.join(output, 'playground/story.html'))).isFile());

    for (const forbidden of ['package.json', 'README.md', 'tests', 'integrations', '.github', 'scripts', 'portal']) {
      await assert.rejects(stat(path.join(output, forbidden)));
    }
  } finally {
    await rm(temporaryRoot, { recursive: true, force: true });
  }
});
