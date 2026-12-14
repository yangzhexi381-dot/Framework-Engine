// Browser-only boundary for the single FE emergence ledger. No SF/WBS saves.
import { WINDOW_MS, evaluate, emptyLedger, decodeLedger, discover } from './engine.js?v=2';
const key='fe-emergence-v1';
const inPage=new EventTarget();

export function createBrowserEmergence(world,area){
  const query=new URLSearchParams(location.search);
  const debug=query.get('emergence-debug')==='1';
  let ledger=emptyLedger(), seed='between', enabled=true;
  const scope=e=>e?.snapshot.world===world&&e?.snapshot.area===area;
  try {
    const bytes=new Uint32Array(2);
    crypto.getRandomValues(bytes);
    seed=localStorage.getItem(key+':seed') ?? [...bytes].map(n=>n.toString(36)).join('-');
    localStorage.setItem(key+':seed',seed);
    enabled=localStorage.getItem(key+':enabled')!=='off';
  }catch{}
  function reload(){
    try{
      const raw=localStorage.getItem(key);
      if(raw)ledger=decodeLedger(JSON.parse(raw));
    }catch{}
  }
  reload();
  let replay=ledger.records.find(e=>e.id===query.get('emergence-replay')&&scope(e))??null;
  if(debug&&query.has('seed'))seed=query.get('seed');
  function result(state={}){
    const fixed=debug&&query.has('window')?Number(query.get('window')):null;
    return evaluate(seed,{world,area,window:fixed??Math.floor(Date.now()/WINDOW_MS),light:state.light,echoSeen:state.echoSeen});
  }
  const active=state=>enabled?replay??result(state).event:null;
  function save(){
    try{localStorage.setItem(key,JSON.stringify(ledger));inPage.dispatchEvent(new Event('ledger'));}catch{}
  }
  inPage.addEventListener('ledger',reload);
  inPage.addEventListener('toggle',event=>{enabled=event.detail;});
  addEventListener('storage',event=>{
    if(event.key===key+':enabled') enabled=event.newValue!=='off';
    if(event.key===key||event.key===null)reload();
  });
  return {
    active,
    clearReplay(){replay=null;},
    discover(event){
      if(!scope(event))return null;
      reload();
      ledger=discover(ledger,event,Math.max(event.createdAt,Date.now()));
      save();
      return event;
    },
    enabled:()=>enabled,
    toggle(){enabled=!enabled;replay=null;inPage.dispatchEvent(new CustomEvent('toggle',{detail:enabled}));try{localStorage.setItem(key+':enabled',enabled?'on':'off');}catch{}},
    records:()=>ledger.records,
    replay(id){if(enabled)replay=ledger.records.find(r=>r.id===id&&scope(r))??null;},
    favorite(id){
      reload();
      ledger=decodeLedger({version:1,records:ledger.records.map(r=>scope(r)&&r.id===id?{...r,favorite:!r.favorite}:r)});
      save();
    },
    export:()=>JSON.stringify(ledger,null,2),
    import(text){
      if(text.length>262144)throw Error('Ledger too large');
      const incoming=decodeLedger(JSON.parse(text));
      reload();
      const records=new Map([...incoming.records,...ledger.records].map(r=>[r.id,r]));
      ledger=decodeLedger({version:1,records:[...records.values()].sort((a,b)=>b.discoveredAt-a.discoveredAt||a.id.localeCompare(b.id)).slice(0,64)});
      save();
    },
    diagnostics:debug?state=>({seed,enabled,...result(state),active:active(state)?.id??null}):null
  };
}
