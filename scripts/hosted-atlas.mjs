import { hostedAtlasFilm } from './hosted-atlas-film.mjs';
import { hostedAtlasArt } from './hosted-atlas-art.mjs';
import { hostedAtlasMaterials } from './hosted-atlas-materials.mjs';
import { hostedPassages } from './hosted-passages.mjs';
import { hostedCoastalArt } from './hosted-coastal-art.mjs';
import { hostedNightArrival } from './hosted-night-arrival.mjs';
import { studioStops } from '../site/studio/worlds/dream-atlas/catalog.js';

// Atlas 0.5 ships as one offline bundle. Extend its timetable, never its
// scene/save registry (Si). Stop the build on upstream contract drift.
export function hostedAtlas(source) {
  const intro = source.indexOf('<div id="intro">');
  if (intro < 0) throw new Error('Missing Atlas intro');
  let html = source.slice(intro);
  function patch(anchor, replacement, count = 1) {
    if (html.split(anchor).length !== count + 1) throw new Error('Atlas hook changed: ' + anchor);
    html = html.replaceAll(anchor, () => replacement);
  }
  const lobby = '<a class="return-link" href="../../">世界大厅</a>';
  patch(lobby, lobby + '<a class="return-link" href="../../../#space=station">返回中央车站</a>', 2);

  const stops = studioStops.map(({ id, title, name, color, launch }) =>
    ({ id, label: title + ' · ' + name, color, launch }));
  patch('bi=Object.freeze(of.map(r=>Object.freeze({id:r,label:Aa(r).title})))',
    `studioRail=${JSON.stringify(stops)},studioById=new Map(studioRail.map(stop=>[stop.id,stop])),
    bi=Object.freeze([...of.map(r=>Object.freeze({id:r,label:Aa(r).title})),...studioRail])`);
  patch('Si[ft.stop].label', '(studioById.get(ft.stop)??Si[ft.stop]).label', 2);
  patch('Si[e.id].color', '(studioById.get(e.id)??Si[e.id]).color');
  patch('function Tg(r){if(hi)return;', `function Tg(r){if(hi)return;
    const transfer=studioById.get(r);
    if(transfer && xt==="train" && !ft.moving && ft.stop===r){
      ci();
      location.assign(transfer.launch + (r === 'two-seventeen' ? '&arrival=lightbound' : ''));
      return;
    }`);
  // Starting from a WBS platform advances to its actual successor in the loop.
  patch('we("start").onclick=()=>pf(!1,Bl)', `we("start").onclick=()=>{
    const origin=Ig.get("from");
    if(Bl==="train" && studioById.has(origin)){
      ft.restore(Lg()?.service);
      ft.board(origin);
    }
    pf(!1,Bl);
  }`);
  html = hostedAtlasFilm(hostedAtlasArt(hostedAtlasMaterials(source.slice(0, intro) + html)));
  patch('<script>/* Three.js', '<script src="./optics.js?v=2"></script><script>/* Three.js');
  const size = 'us.setSize(t.x,t.y)';
  const optics = 'feFilm()&&feFilmMode!=="legacy-film"&&!Sr&&window.feAtlasOptics';
  patch(size, `${optics}?feAtlasOptics.resize(Cu,Ft,us,t,ds,window.feCinema?.enabled):${size}`);
  const disk = `c*=.24;
        for(int i=0;i<8;i++){
          float a=float(i)*.785398;
          c+=.095*texture2D(image,point+r*vec2(cos(a),sin(a)));
        }`;
  patch(disk, '${' + optics + '?feAtlasOptics.lens:' + JSON.stringify(disk) + '}');
  return html;
}

// Apply the portal preference only to vertical one-finger look. No pointer
// coordinate rewriting, so pinch, joystick, mouse and director controls stay native.
const dragHooks = {
  'dream-atlas': ['c', 'Ie.look(c.clientX-t,c.clientY-n)', 'c.clientY-n'],
  'last-summer': ['M', '_.targetPitch-(G-B.y)*.0041', 'G-B.y'],
  'two-seventeen': ['K', 'ae-(K.clientY-z.y)*He', 'K.clientY-z.y'],
};
export const hostedWorlds = Object.keys(dragHooks);
export function hostedWorld(id, source) {
  const html = id === 'dream-atlas' ? hostedAtlas(source) : id === 'two-seventeen' ? hostedNightArrival(source) : hostedCoastalArt(source);
  const [pointer, anchor, delta] = dragHooks[id];
  if (html.split(anchor).length !== 2) throw new Error('Camera hook changed: ' + id);
  const sign = `(${pointer}.pointerType==="touch" && window.feReverseTouch ? -1 : 1)`;
  return hostedPassages(id,html).replace(anchor, anchor.replace(delta, '(' + delta + ')*' + sign))
    .replace('</head>', `<script>
      try { window.feReverseTouch = localStorage.getItem('fe-between-v1-touchPitch') === 'reverse'; } catch {}
    </script></head>`);
}
