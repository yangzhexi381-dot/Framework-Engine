import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import * as T from '../site/between/vendor/three.core.min.js';

const window={};
runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/valley.js',import.meta.url),'utf8'),{window});
const sg=s=>()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296;
const terrain=(x,z)=>.34*x-.18*z+.1*Math.sin(z);
const {treePlan,treeWood}=window.atlasValley({sg,_n:terrain});
const tree=(kind,density=1,x=7,z=19)=>treePlan(T,x,terrain(x,z),z,7.3,kind,density);

test('root tips follow the hillside and every fork and bud touches its parent wood',()=>{
  for(const kind of ['green','gold','bare','fir'])for(const x of [-4.6,7,11,25,38,49]){
    const {limbs,buds}=tree(kind,1,x);
    const spans=[];
    const touches=p=>spans.some(line=>line.closestPointToPoint(p,true,new T.Vector3()).distanceTo(p)<1e-7);
    for(const {points,radii} of limbs){
      if(spans.length)assert.ok(touches(points[0]),kind+' has a detached limb');
      assert.equal(radii.length,points.length);
      for(let i=1;i<points.length;i++){
        assert.ok(radii[i]<radii[i-1]&&radii[i]>=0);
        spans.push(new T.Line3(points[i-1],points[i]));
      }
    }
    for(const {points:[,end]} of limbs.slice(1,6))assert.ok(end.y<terrain(end.x,end.z));
    assert.ok(buds.length>0);
    for(const bud of buds){
      assert.ok(touches(bud.p),kind+' has floating foliage');
      assert.ok(bud.width>0&&bud.height>0&&Number.isFinite(bud.tilt));
    }
    if(kind==='bare')assert.ok(buds.every(b=>b.type==='bare'));
    if(kind==='fir')assert.ok(buds.every(b=>b.type==='fir'));
  }
});

test('higher detail adds three-dimensional shoots without moving existing branches or leaves',()=>{
  const a=tree('green',.48),b=tree('green',.72),c=tree('green');
  assert.deepEqual(a.limbs,b.limbs);
  assert.deepEqual(b.limbs,c.limbs);
  assert.notDeepEqual(a.limbs,tree('green',.48,-4.6,27.9).limbs);
  const foliage=plan=>plan.buds.filter(v=>v.type!=='shoot');
  assert.deepEqual(foliage(a),foliage(c));
  const shoots=plan=>plan.buds.filter(v=>v.type==='shoot').length;
  assert.ok(shoots(a)>0&&shoots(a)<shoots(b)&&shoots(b)<shoots(c));
});

test('swept valley bark has no zero-area faces or inverted rings and a bounded triangle count',()=>{
  const data=treeWood(T,['green','bare','fir'].flatMap(kind=>tree(kind).limbs));
  const {position,normal,uv}=data.attributes;
  assert.equal(normal.count,position.count);
  assert.equal(uv.count,position.count);
  assert.ok(data.index.count>0&&data.index.count/3<=700);
  const read=(a,i)=>new T.Vector3().fromBufferAttribute(a,data.index.getX(i));
  for(let i=0;i<data.index.count;i+=3){
    const a=read(position,i),b=read(position,i+1),c=read(position,i+2);
    const cross=b.sub(a).cross(c.sub(a));
    assert.ok(cross.lengthSq()>1e-14);
    assert.ok(cross.dot(read(normal,i).add(read(normal,i+1)).add(read(normal,i+2)))>0);
  }
});
