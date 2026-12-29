import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as T from '../site/between/vendor/three.module.min.js';
const window={};
runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/valley.js',import.meta.url),'utf8'),{window});
const {ridgeProfile,cragGeometry,crownClusterGeometry}=window.atlasValley({});
test('mountain rings stay continuous with authored skyline heights',()=>{
 for(let l=0;l<3;l++)for(const k of [0,.25,.5,.75,1]){
  const a=ridgeProfile(l,0,k),b=ridgeProfile(l,Math.PI*2,k);
  assert.ok(Math.abs(a.h-b.h)<1e-9&&Math.abs(a.radius-b.radius)<1e-9);
  assert.ok(a.radius>140&&a.radius<260);
 }
 const a=ridgeProfile(1,1,1);assert.equal(a.h,-5+8+a.crest*19*1.92);
});
test('eroded rock duplicate vertices use continuous normals, with bounded triangle budget',()=>{
 for(const detail of [3,4]){
  const g=cragGeometry(T,detail),p=g.attributes.position,n=g.attributes.normal,groups=new Map();
  assert.ok(p.count/3<=500);
  for(let i=0;i<p.count;i++){
   const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*100000)).join('/');
   const a=new T.Vector3().fromBufferAttribute(n,i);assert.ok(Math.abs(a.length()-1)<1e-5);
   if(groups.has(k))assert.ok(groups.get(k).distanceTo(a)<1e-6);else groups.set(k,a);
  }
  assert.ok(groups.size<p.count);
 }
});
test('all crown profiles are rooted, three-dimensional, finite, bounded geometry',()=>{
 for(const compact of [false,true,'far']){
  const g=crownClusterGeometry(T,compact),pos=g.attributes.position,ix=g.index.array;
  assert.ok(ix.length/3<=(compact==='far'?22:compact?37:46));
  const uv=g.attributes.uv;assert.ok([...uv.array].some(v=>v<.04)&&[...uv.array].some(v=>v>.8));
  assert.equal(pos.count,g.attributes.normal.count);
  for(const val of pos.array)assert.ok(Number.isFinite(val));
  g.computeBoundingBox();assert.ok(g.boundingBox.min.y<=.02&&g.boundingBox.max.y>.7);
  assert.ok(g.boundingBox.max.z-g.boundingBox.min.z>.25);
  assert.ok(g.boundingBox.max.x-g.boundingBox.min.x>.25);
  for(let i=0;i<ix.length;i+=3){
   const [a,b,c]=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(pos,ix[i+j]));
   assert.ok(b.sub(a).cross(c.sub(a)).length()>1e-8);
  }
 }
});
