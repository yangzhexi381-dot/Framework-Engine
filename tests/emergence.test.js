import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,discover,decodeLedger,emptyLedger,WINDOW_MS} from '../site/emergence/engine.js';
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
  assert.ok(!evaluate(seed,{...snapshot(0),area:'archive'}).event);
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
