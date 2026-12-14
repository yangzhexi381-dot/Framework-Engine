// Renderer-independent, versioned emergence engine. No wall clock, DOM, or visitor identity.
export const VERSION = 1;
export const WINDOW_MS = 15 * 60_000;
export const CAPACITY = 64;
export const RULES = Object.freeze([
  Object.freeze({id:'station-service-gap', channel:'place', kind:'spatial', world:'between', area:'station', group:'platform-door', weight:1, asset:'between.zero', signal:'station.service-gap'}),
  Object.freeze({id:'mist-from-another-world', channel:'weather', kind:'environment', world:'between', area:'station', needs:'station.service-gap', group:'platform-air', weight:3, asset:'between.zero.mist', value:'mist'}),
  Object.freeze({id:'clear-air-between-trains', channel:'weather', kind:'environment', world:'between', area:'station', needs:'station.service-gap', group:'platform-air', weight:2, asset:'between.zero.clear', value:'clear'}),
  Object.freeze({id:'silver-departure', channel:'lights', kind:'environment', world:'between', area:'station', needs:'station.service-gap', weight:2, asset:'between.zero.silver', value:'silver'}),
  Object.freeze({id:'amber-departure', channel:'lights', kind:'environment', world:'between', area:'station', needs:'station.service-gap', weight:1, asset:'between.zero.amber', value:'amber'}),
  Object.freeze({id:'unmarked-ticket', channel:'trace', kind:'trace', world:'between', area:'station', needs:'station.service-gap', weight:1, asset:'between.zero.ticket'}),
  Object.freeze({id:'night-sky-through-water', channel:'place', kind:'environment', world:'fields', area:'lake', weight:1, asset:'wbs.night.sidereal', signal:'night.sidereal'}),
  Object.freeze({id:'lake-quiet-ripple', channel:'weather', kind:'environment', world:'fields', area:'lake', needs:'night.sidereal', weight:3, asset:'wbs.fields.water', value:'quiet'}),
  Object.freeze({id:'lake-broken-ripple', channel:'weather', kind:'environment', world:'fields', area:'lake', needs:'night.sidereal', weight:2, asset:'wbs.fields.water', value:'broken'}),
  Object.freeze({id:'silver-lake-stars', channel:'lights', kind:'environment', world:'fields', area:'lake', needs:'night.sidereal', weight:2, asset:'wbs.night.sidereal', value:'silver'}),
  Object.freeze({id:'blue-lake-stars', channel:'lights', kind:'environment', world:'fields', area:'lake', needs:'night.sidereal', weight:1, asset:'wbs.night.sidereal', value:'blue'}),
  Object.freeze({id:'lake-star-chart', channel:'trace', kind:'trace', world:'fields', area:'lake', needs:'night.sidereal', weight:1, asset:'wbs.fields.star-chart'}),
  Object.freeze({id:'sf-hypothetical-register', channel:'place', kind:'narrative', world:'between', area:'archive', weight:1, asset:'sf.archive.dossier', signal:'night.sidereal'}),
  Object.freeze({id:'sf-lake-recollection', channel:'weather', kind:'narrative', world:'between', area:'archive', needs:'night.sidereal', weight:2, asset:'wbs.fields.water', value:'lake'}),
  Object.freeze({id:'sf-window-recollection', channel:'weather', kind:'narrative', world:'between', area:'archive', needs:'night.sidereal', weight:1, asset:'wbs.train.window', value:'window'}),
  Object.freeze({id:'sf-night-before', channel:'lights', kind:'temporal', world:'between', area:'archive', needs:'night.sidereal', weight:2, asset:'wbs.night.sidereal', value:'before'}),
  Object.freeze({id:'sf-night-after', channel:'lights', kind:'temporal', world:'between', area:'archive', needs:'night.sidereal', weight:2, asset:'wbs.night.sidereal', value:'after'}),
  Object.freeze({id:'sf-ink-anchor', channel:'trace', kind:'trace', world:'between', area:'archive', needs:'night.sidereal', weight:1, asset:'sf.archive.dossier'}),
  Object.freeze({id:'train-field-signal', channel:'place', kind:'temporal', world:'train', area:'fields', weight:1, asset:'wbs.night.sidereal', signal:'night.sidereal'}),
  Object.freeze({id:'train-glass-night', channel:'weather', kind:'environment', world:'train', area:'fields', needs:'night.sidereal', weight:2, asset:'wbs.train.window', value:'night'}),
  Object.freeze({id:'train-glass-lake', channel:'weather', kind:'environment', world:'train', area:'fields', needs:'night.sidereal', weight:3, asset:'wbs.train.window', value:'lake'}),
  Object.freeze({id:'train-new-arrival', channel:'lights', kind:'narrative', world:'train', area:'fields', needs:'night.sidereal', weight:2, asset:'wbs.train.broadcast', value:'notice'}),
  Object.freeze({id:'train-repeat-signal', channel:'lights', kind:'narrative', world:'train', area:'fields', needs:'night.sidereal', needsVisit:true, weight:4, asset:'wbs.train.broadcast', value:'repeat'}),
  Object.freeze({id:'train-distance-signal', channel:'lights', kind:'narrative', world:'train', area:'fields', needs:'night.sidereal', weight:2, asset:'wbs.train.broadcast', value:'distance'}),
  Object.freeze({id:'train-broadcast-slip', channel:'trace', kind:'trace', world:'train', area:'fields', needs:'night.sidereal', weight:1, asset:'wbs.train.broadcast'})
]);
// Only these public, renderer-independent signals may cross a world boundary.
export const SHARED_SIGNALS = Object.freeze({
  'night.sidereal':Object.freeze({source:'night', subscribers:Object.freeze(['fields:lake','between:archive','train:fields']),
    pole:Object.freeze([.11,.65,-.75]), period:146})
});
const contexts = Object.freeze({
  'between:station':Object.freeze({trace:'ticket', chance:.55}),
  'fields:lake':Object.freeze({trace:'star-chart', chance:.43}),
  'between:archive':Object.freeze({trace:'possible-record', chance:.36}),
  'train:fields':Object.freeze({trace:'broadcast-slip',chance:.36,contextual:true})
});
const slots = ['place','weather','lights','trace'];
const seedPattern = /^[0-9a-z_-]{1,48}$/i;
const validSeed = seed => typeof seed === 'string' && seedPattern.test(seed);
export function hash32(input) {
  let h=2166136261;
  for(let i=0;i<input.length;i++) h=Math.imul(h^input.charCodeAt(i),16777619);
  h^=h>>>16; h=Math.imul(h,0x7feb352d); h^=h>>>15; h=Math.imul(h,0x846ca68b);
  return (h^(h>>>16))>>>0;
}
export function evaluate(seed, snapshot) {
  const {world,area,window} = snapshot ?? {};
  const reject=reason=>({event:null,rejected:Object.fromEntries(RULES.map(r=>[r.id,reason]))});
  if(!validSeed(seed)||!Number.isSafeInteger(window)||window<0||window>100_000_000) return reject('invalid-input');
  if(typeof world!=='string'||typeof area!=='string'||!seedPattern.test(world)||!seedPattern.test(area)) return reject('world-or-anchor');
  const context=contexts[world+':'+area];
  if(!context)return reject('world-or-anchor');
  // At least two quiet windows between eligible openings. No wall-clock reads.
  if((window+hash32(seed+'|slot')%3)%3!==0) return reject('cooldown');
  const modifiers=context.contextual?{
    light:snapshot.light==='night'?'night':'day',
    echoSeen:snapshot.echoSeen===true
  }:{};
  const suffix=context.contextual?[modifiers.light,modifiers.echoSeen?'seen':'fresh']:[];
  const prefix=JSON.stringify([VERSION,seed,world,area,window,...suffix]);
  if(hash32(prefix+'|presence')/4294967296>=context.chance+(modifiers.light==='night'?.12:0)) return reject('quiet-window');
  const signals=new Set(), groups=new Set(), chosen=[], rejected={};
  for(const slot of slots){
    const pool=RULES.filter(r=>r.channel===slot).filter(r=>{
      const why=r.world!==world||r.area!==area?'world-or-anchor':r.needsVisit&&!modifiers.echoSeen?'visit-missing':r.needs&&!signals.has(r.needs)?'signal-missing':groups.has(r.group)?'conflict':null;
      if(why)rejected[r.id]=why;
      return !why;
    });
    if(!pool.length)continue;
    let pick=(hash32(prefix+'|'+slot)/4294967296)*pool.reduce((n,r)=>n+r.weight,0);
    const choice=pool.find(r=>(pick-=r.weight)<0)??pool.at(-1);
    if(choice.signal&&(!Object.hasOwn(SHARED_SIGNALS,choice.signal)||
      SHARED_SIGNALS[choice.signal].subscribers.includes(world+':'+area)))signals.add(choice.signal);
    if(choice.group)groups.add(choice.group);
    chosen.push(choice);
    for(const r of pool)if(r!==choice)rejected[r.id]=r.group&&r.group===choice.group?'conflict':'weighted-alternative';
  }
  const record={
    id:['em',VERSION,world,area,seed,window,...suffix].join(':'), traceId:[context.trace,VERSION,world,area,seed,window,...suffix].join(':'),
    algorithmVersion:VERSION, ruleVersion:1, seed, snapshot:{world,area,window,...modifiers},
    rules:chosen.map(r=>r.id), assets:[...new Set(chosen.map(r=>r.asset))],
    parameters:Object.fromEntries(chosen.filter(r=>r.value).map(r=>[r.channel,r.value])),
    createdAt:window*WINDOW_MS, endsAt:(window+1)*WINDOW_MS, discoveredAt:null, status:'generated'
  };
  return {event:record,rejected};
}
export const emptyLedger=()=>({version:VERSION,records:[]});
export function decodeLedger(input) {
  if(!input||input.version!==VERSION||!Array.isArray(input.records)||input.records.length>CAPACITY)throw Error('Unsupported emergence ledger');
  const seen=new Set();
  return {version:VERSION,records:input.records.map(raw=>{
    const e=evaluate(raw?.seed,raw?.snapshot).event;
    if(!e||e.id!==raw.id||seen.has(e.id)||raw.algorithmVersion!==VERSION||raw.ruleVersion!==1||!Number.isSafeInteger(raw.discoveredAt)||raw.discoveredAt<e.createdAt)throw Error('Invalid emergence event');
    seen.add(e.id);
    return {...e,discoveredAt:raw.discoveredAt,status:'discovered',...(e.snapshot.area==='archive'&&raw.favorite===true?{favorite:true}:{})};
  })};
}
export function discover(ledger,event,now) {
  if(ledger.records.some(r=>r.id===event.id))return ledger;
  return decodeLedger({version:VERSION,records:[{...event,discoveredAt:now},...ledger.records].slice(0,CAPACITY)});
}

const archiveScreen = Object.freeze({
  lake:'四季原野的芦苇湾里，水下星图先于天空出现。',
  window:'永光列车的车窗掠过一片没有登在星历上的星群。'
});
const archiveTime = Object.freeze({
  before:'登记时刻：透明之夜的星群开始转动以前。',
  after:'登记时刻：透明之夜的星群结束转动以后。'
});
export function archivePossibility(event){
  if(event?.snapshot.world!=='between'||event.snapshot.area!=='archive')return null;
  const detail=archiveScreen[event.parameters.weather], timing=archiveTime[event.parameters.lights];
  return detail&&timing?Object.freeze({label:'未发生记录 · 世界假想（非正史）',detail,timing}):null;
}

const trainOpen=Object.freeze({notice:'本次经过原野时',repeat:'还记得那片湖吗？这一次',distance:'请不要用站名辨认远处'});
const trainClose=Object.freeze({night:'车窗外的星群比天空先到。',lake:'一小片湖色会暂时留在玻璃里。'});
export function trainBroadcast(event){
  if(event?.snapshot.world!=='train')return null;
  return [trainOpen[event.parameters.lights],trainClose[event.parameters.weather]];
}
