import { WINDOW_MS, evaluate, emptyLedger, decodeLedger, discover } from '../emergence/engine.js?v=1';

const key='fe-emergence-v1';
export function bindEmergence(){
  const query=new URLSearchParams(location.search);
  const debug=query.get('emergence-debug')==='1';
  let ledger=emptyLedger(), seed='between', enabled=true, pin=null, replay=null;
  try {
    const bytes=new Uint32Array(2);
    crypto.getRandomValues(bytes);
    seed=localStorage.getItem(key+':seed') ?? [...bytes].map(n=>n.toString(36)).join('-');
    localStorage.setItem(key+':seed',seed);
    enabled=localStorage.getItem(key+':enabled')!=='off';
    ledger=decodeLedger(JSON.parse(localStorage.getItem(key)??'{"version":1,"records":[]}'));
  }catch{}
  if(debug&&query.has('seed'))seed=query.get('seed');
  function result() {
    const fixed=debug&&query.has('window')?Number(query.get('window')):null;
    return evaluate(seed,{world:'between',area:'station',window:fixed??Math.floor(Date.now()/WINDOW_MS)});
  }
  function active(){return pin ?? (enabled ? replay ?? result().event : null);}
  function save(){try{localStorage.setItem(key,JSON.stringify(ledger));}catch{}}
  return {
    active,
    resume(recordId){pin=ledger.records.find(r=>r.id===recordId)??active();return pin;},
    enter(){pin=active();if(pin){ledger=discover(ledger,pin,Math.max(pin.createdAt,Date.now()));save();}return pin;},
    exit(){pin=null;replay=null;},
    enabled:()=>enabled,
    toggle(){enabled=!enabled;replay=null;try{localStorage.setItem(key+':enabled',enabled?'on':'off');}catch{}},
    records:()=>ledger.records,
    replay(id){if(enabled) replay=ledger.records.find(r=>r.id===id)??null;},
    export:()=>JSON.stringify(ledger,null,2),
    import(text){
      if(text.length>262144)throw Error('Ledger too large');
      const incoming=decodeLedger(JSON.parse(text));
      const records=new Map([...incoming.records,...ledger.records].map(r=>[r.id,r]));
      ledger=decodeLedger({version:1,records:[...records.values()].sort((a,b)=>b.discoveredAt-a.discoveredAt||a.id.localeCompare(b.id)).slice(0,64)});
      save();
    },
    diagnostics:debug?()=>({seed,enabled,...result(),active:active()?.id??null}):null
  };
}
