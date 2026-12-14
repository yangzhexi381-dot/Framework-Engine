import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,discover,decodeLedger,emptyLedger,WINDOW_MS,archivePossibility,trainBroadcast} from '../site/emergence/engine.js';
import {outgoing,passage} from '../site/between/network.js';
const snapshot = window=>({world:'between',area:'station',window});
const seed='zero-proof';
const events=Array.from({length:144},(_,i)=>evaluate(seed,snapshot(i)).event).filter(Boolean);
test('seeded outcomes replay exactly and independently compose lights and air',()=>{
  assert.ok(events.length>8);
  for(const event of events){
    assert.deepEqual(evaluate(seed,event.snapshot).event,event);
    assert.equal(event.rules.length,4);
    assert.equal(event.createdAt,event.snapshot.window*WINDOW_MS);
    assert.ok(event.traceId.startsWith('ticket:'));
    assert.ok(!evaluate(seed,snapshot(event.snapshot.window+1)).event);
    assert.ok(!evaluate(seed,snapshot(event.snapshot.window+2)).event);
  }
  assert.equal(new Set(events.map(e=>JSON.stringify(e.parameters))).size,4);
  assert.ok(!evaluate(seed,{...snapshot(0),area:'institute'}).event);
});
test('bounded separate ledger restores and reconstructs from rule version, not supplied prose',()=>{
 const e=events[0], now=e.createdAt+1;
 const a=discover(emptyLedger(),e,now);
 assert.strictEqual(discover(a,e,now+1),a);
 assert.deepEqual(decodeLedger(JSON.parse(JSON.stringify(a))),a);
 assert.throws(()=>decodeLedger({version:2,records:[]}));
 assert.throws(()=>decodeLedger({version:1,records:[{...a.records[0],id:'tampered'}]}));
 assert.throws(()=>decodeLedger({version:1,records:[...a.records,...a.records]}));
 const clean=decodeLedger({version:1,records:[{...a.records[0],parameters:{weather:'bad'},privateText:'never'}]});
 assert.deepEqual(clean,a);
});
test('registered gate closes to arrivals but always permits returning',()=>{
 assert.ok(!outgoing('station').some(x=>x.to==='zero'));
 assert.ok(outgoing('station',true).some(x=>x.to==='zero'));
 assert.equal(passage('station',4.9,-19.45,5.1,-19.45),null);
 assert.equal(passage('station',4.9,-19.45,5.1,-19.45,.24,true),'zero');
 assert.equal(passage('zero',5.1,-19.45,4.9,-19.45),'station');
 assert.equal(passage('station',4.9,-20.35,5.1,-20.35,.24,true),null);
});
test('lake composes only allowlisted night-sidereal assets without mutating the source or station',()=>{
  const windows=Array.from({length:144},(_,window)=>({world:'fields',area:'lake',window}));
  const lake=windows.map(s=>evaluate(seed,s).event).filter(Boolean);
  assert.ok(lake.length>8);
  assert.ok(lake.every(e=>e.assets.includes('wbs.night.sidereal')&&e.traceId.startsWith('star-chart:')));
  assert.equal(new Set(lake.map(e=>JSON.stringify(e.parameters))).size,4);
  assert.ok(windows.every(s=>!evaluate(seed,{...s,world:'night'}).event));
  const mixed=[...events.slice(0,4),...lake.slice(0,4)].reduce((l,e)=>discover(l,e,e.createdAt+1),emptyLedger());
  assert.deepEqual(decodeLedger(JSON.parse(JSON.stringify(mixed))),mixed);
  // Pin a v1 station fixture: adding subscriber worlds must not rewrite this record.
  const fixed=evaluate(seed,snapshot(2)).event;
  assert.equal(fixed.id,'em:1:between:station:zero-proof:2');
  assert.deepEqual(fixed.rules,['station-service-gap','clear-air-between-trains','amber-departure','unmarked-ticket']);
  assert.deepEqual(fixed.parameters,{weather:'clear',lights:'amber'});
});

test('train snapshots preserve coarse environment and prior discoveries without exposing private data',()=>{
  const windows=Array.from({length:144},(_,window)=>({world:'train',area:'fields',window,light:'night',echoSeen:true,privateText:'x'}));
  const events=windows.map(snapshot=>evaluate(seed,snapshot).event).filter(Boolean);
  assert.ok(events.length>6&&events.some(e=>e.parameters.lights==='repeat'));
  for(const e of events){
    assert.deepEqual(evaluate(seed,e.snapshot).event,e);
    assert.ok(!JSON.stringify(e).includes('privateText'));
    assert.equal(trainBroadcast(e).filter(Boolean).length,2);
    assert.ok(!evaluate(seed,{...e.snapshot,area:'night'}).event);
    assert.notEqual(evaluate(seed,{...e.snapshot,echoSeen:false}).event?.parameters.lights,'repeat');
  }
});
test('SF possible records are not works, expose only curated public descriptions, and preserve favorites',()=>{
  const e=Array.from({length:144},(_,window)=>evaluate(seed,{world:'between',area:'archive',window}).event).find(Boolean);
  assert.match(archivePossibility(e).label,/非正史/);
  const ledger=decodeLedger({version:1,records:[{...e,discoveredAt:e.createdAt+1,favorite:true,privateText:'forged'}]});
  assert.equal(ledger.records[0].favorite,true);
  assert.ok(!Object.hasOwn(ledger.records[0],'privateText'));
  assert.deepEqual(decodeLedger(JSON.parse(JSON.stringify(ledger))),ledger);
  assert.equal(archivePossibility(events[0]),null);
});
