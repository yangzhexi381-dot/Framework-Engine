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
  Object.freeze({id:'unmarked-ticket', channel:'trace', kind:'trace', world:'between', area:'station', needs:'station.service-gap', weight:1, asset:'between.zero.ticket'})
]);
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
  if(world!=='between'||area!=='station') return reject('world-or-anchor');
  // At least two quiet windows between eligible openings. No wall-clock reads.
  if((window+hash32(seed+'|slot')%3)%3!==0) return reject('cooldown');
  const prefix=JSON.stringify([VERSION,seed,world,area,window]);
  if(hash32(prefix+'|presence')/4294967296>=.55) return reject('quiet-window');
  const signals=new Set(), groups=new Set(), chosen=[], rejected={};
  for(const slot of slots){
    const pool=RULES.filter(r=>r.channel===slot).filter(r=>{
      const why=r.needs&&!signals.has(r.needs)?'signal-missing':groups.has(r.group)?'conflict':null;
      if(why)rejected[r.id]=why;
      return !why;
    });
    if(!pool.length)continue;
    let pick=(hash32(prefix+'|'+slot)/4294967296)*pool.reduce((n,r)=>n+r.weight,0);
    const choice=pool.find(r=>(pick-=r.weight)<0)??pool.at(-1);
    if(choice.signal)signals.add(choice.signal);
    if(choice.group)groups.add(choice.group);
    chosen.push(choice);
    for(const r of pool)if(r!==choice)rejected[r.id]=r.group&&r.group===choice.group?'conflict':'weighted-alternative';
  }
  const record={
    id:['em',VERSION,world,area,seed,window].join(':'), traceId:['ticket',VERSION,world,area,seed,window].join(':'),
    algorithmVersion:VERSION, ruleVersion:1, seed, snapshot:{world,area,window},
    rules:chosen.map(r=>r.id), assets:chosen.map(r=>r.asset),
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
    return {...e,discoveredAt:raw.discoveredAt,status:'discovered'};
  })};
}
export function discover(ledger,event,now) {
  if(ledger.records.some(r=>r.id===event.id))return ledger;
  return decodeLedger({version:VERSION,records:[{...event,discoveredAt:now},...ledger.records].slice(0,CAPACITY)});
}
