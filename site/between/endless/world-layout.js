import { bend, fork } from './rain.js?v=materials3';

// z increases toward the theatre. Offsets shift original scene geometry into
// one coordinate system; there is never a scene switch at a seam.
export const sections = Object.freeze([
  {id:'theatre', chapter:1, high:2.55, low:-12, origin:0, x:0, z:-1},
  {id:'backstage', chapter:5, high:-12, low:-19, origin:0, x:-1.95, z:-15},
  {id:'alley', chapter:7, high:-25.5, low:-53.8, origin:-28.8, x:0, z:-27.8},
  {id:'debate', chapter:9, high:-58, low:-76, origin:-61, x:0, z:-60},
  {id:'bar', chapter:10, high:-83, low:-101, origin:-86, x:-.62, z:-85},
  {id:'roads', chapter:12, high:-108, low:-Infinity, origin:-82, x:-.69, z:-108.4},
]);
export const passages = Object.freeze([
  { high:-19, low:-25.5, start:-3.5, end:bend(3.3), width:1.13, tone:0x685048 },
  { high:-53.8, low:-58, start:bend(-25), end:0, width:1.13, tone:0x677777 },
  { high:-76, low:-83, start:5.42, end:-.62, width:1.13, tone:0x514650 },
  { high:-101, low:-108, start:-.62, end:bend(-26), width:1.13, tone:0x394456 },
]);
export const guide = (path,z) => path.start+(path.end-path.start)*(path.high-z)/(path.high-path.low);
export function at(z) {
  const section=sections.find(s=>z<=s.high && z>=s.low);
  if(section)return section;
  // Transition corridors keep the label of the preceding place.
  const next=sections.findIndex(s=>z>s.high);
  return sections[Math.max(0,next-1)];
}
export function canWalk(x,z,collision={}) {
  const p=passages.find(p=>z<p.high && z>p.low);
  if(p)return Math.abs(x-guide(p,z))<p.width;
  const s=sections.find(i=>z>=i.low && z<=i.high);
  if(!s)return false;
  const local=z-s.origin;
  const seam=.32;
  for(const p of passages) {
    if(Math.abs(z-p.high)<seam && z>=p.high && Math.abs(x-p.start)>p.width*.89)return false;
    if(Math.abs(z-p.low)<seam && z<=p.low && Math.abs(x-p.end)>p.width*.89)return false;
  }
  if(s.id==='alley')return Math.abs(x-bend(local))<1.08;
  if(s.id==='roads')return local>-27 ? Math.abs(x-bend(local))<1.1 : Math.abs(Math.abs(x)-fork(local))<1.82;
  const half=s.id==='bar'?2.13:s.id==='debate'?5.82:s.id==='theatre'?6.62:5.72;
  return Math.abs(x)<half && !(collision[s.id]||[]).some(([a,b,c,d])=>x>a && x<b && local>c && local<d);
}
