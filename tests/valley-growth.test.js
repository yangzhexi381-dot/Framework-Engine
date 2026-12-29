import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const window={};runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/valley.js',import.meta.url),'utf8'),{window});
const {branchGrowth,meadowHabitat,flowerSpike}=window.atlasValley({});
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
test('近景树木的两段主枝遵循长度、连接点与向上生长约束',()=>{
 for(let i=0;i<100;i++){
  const azimuth=i*2.4,tilt=.12+i%20*.057,length=1+i%7*.4;
  const b=branchGrowth(4,2,-7,azimuth,tilt,length,.17*Math.sin(i));
  assert.ok(Math.abs(distance(b.origin,b.middle)-length*.62)<1e-9);
  assert.ok(Math.abs(distance(b.middle,b.tip)-length*.38)<1e-9);
  assert.ok(b.origin[1]<b.middle[1]&&b.middle[1]<b.tip[1]);
  const fork=branchGrowth(...b.middle,azimuth+1.07,1.06,length*.45,-.12);
  assert.equal(distance(fork.origin,b.middle),0);
  assert.ok(distance(fork.tip,b.tip)> .1);
 }
});

import * as T from '../site/between/vendor/three.module.min.js';
test('meadow habitat follows water, slope and smooth deterministic colony patches',()=>{
 const near=meadowHabitat(6,14,1.03,.06),far=meadowHabitat(6,14,1.3,.06),steep=meadowHabitat(6,14,1.03,.6);
 assert.ok(near.wet>far.wet&&near.height>far.height&&steep.soil<near.soil&&steep.height<near.height);
 assert.ok(Math.abs(meadowHabitat(6.01,14,1.03,.06).colony-near.colony)<.01);
 assert.deepEqual(meadowHabitat(6,14,1.03,.06),near);
});
test('each close flower spike has actual non-coplanar folded geometry and different leaf and petal colors',()=>{
 const g=flowerSpike(T,'#a69ae8'),p=g.attributes.position,c=g.attributes.color;
 assert.equal(p.count,102);assert.equal(c.count,p.count);
 assert.equal(g.attributes.uv.count,p.count);assert.equal(g.attributes.normal.count,p.count);
 assert.ok([...p.array].every(Number.isFinite));
 g.computeBoundingBox();assert.ok(g.boundingBox.max.z-g.boundingBox.min.z>.1);
 assert.ok(g.boundingBox.max.x-g.boundingBox.min.x>.1);
 assert.ok(c.array[1]>c.array[2]); // stem green, petals lavender
 assert.ok(c.array[c.array.length-1]>c.array[c.array.length-2]);
});

const {grassTuftGeometry,grassDetailCohort}=window.atlasValley({});
test('近地草叶折叠中脉有真实深度，保留四叶高度、根部和三角预算',()=>{
 const heights=[.61,.78,.91,.72];
 const base=grassTuftGeometry(T,heights),rich=grassTuftGeometry(T,heights,true);
 assert.equal(base.index.count/3,7);
 assert.equal(rich.index.count/3,25);
 assert.ok([...rich.attributes.normal.array].every(Number.isFinite));
 for(let j=0;j<3;j++){
  const b=j*8, p=rich.attributes.position;
  const L=new T.Vector3().fromBufferAttribute(p,b+1), M=new T.Vector3().fromBufferAttribute(p,b+2), R=new T.Vector3().fromBufferAttribute(p,b+3);
  assert.ok(M.distanceTo(L.clone().add(R).multiplyScalar(.5))>.02,'folded midrib is not planar');
  assert.equal(p.getY(b+7),Math.fround(heights[j]));
 }
 const index=rich.index.array,p=rich.attributes.position;
 for(let i=0;i<index.length;i+=3){
  const [a,b,c]=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,index[i+j]));
  assert.ok(b.sub(a).cross(c.sub(a)).length()>1e-5,'nondegenerate triangle');
 }
});
test('细节草丛只在固定近路、近岸和观景台带内选取，移动不改变分组',()=>{
 const poses=Array.from({length:9000},(_,i)=>[2+i%200*.015,0,i/200,.24,0,null]);
 const params=[poses,1,()=>0,()=>1,()=>1.2];
 const a=grassDetailCohort(...params),b=grassDetailCohort(...params);
 assert.equal(a.size,1400);assert.deepEqual([...a],[...b]);
 assert.equal(grassDetailCohort(poses,.5,()=>0,()=>1,()=>1.2).size,0);
 assert.equal(grassDetailCohort([[100,0,100,.3]],1,()=>0,()=>1,()=>1.2).size,0);
});

test('全域经济型草丛的七片真叶跨多个方向，根部铺开而非贴图',()=>{
 const g=grassTuftGeometry(T,[.61,.78,.91,.72],'compact'),p=g.attributes.position;
 assert.equal(g.index.count/3,7);assert.equal(p.count,21);
 const directions=new Set();
 for(let i=0;i<p.count;i+=3){
  const a=new T.Vector3().fromBufferAttribute(p,i),b=new T.Vector3().fromBufferAttribute(p,i+1),c=new T.Vector3().fromBufferAttribute(p,i+2);
  assert.ok(a.y<0&&b.y<0&&c.y>.3);
  const n=b.sub(a).cross(c.sub(a));assert.ok(n.length()>.001);
  directions.add(Math.round(Math.atan2(n.x,n.z)*10));
 }
 assert.ok(directions.size>=5);
 g.computeBoundingBox();assert.ok(g.boundingBox.max.x-g.boundingBox.min.x>.65);
 assert.ok([...g.attributes.normal.array].every(Number.isFinite));
});
test('四季原野全域草丛不再依赖固定矩形内的几何切换',()=>{
 const source=readFileSync(new URL('../site/studio/worlds/dream-atlas/valley.js',import.meta.url),'utf8');
 assert.match(source,/if\(nearGrass\)\{\s*const scale=h/);
 assert.match(source,/grass=nearGrass\?null:spray\('grass'\)/);
 assert.doesNotMatch(source,/nearGrass&&z> -32/);
});

test('外部草甸使用更小的四片立体叶片及独立根部而非矩形草地贴图',()=>{
 const g=grassTuftGeometry(T,[.61,.78,.91,.72],'fine');
 assert.equal(g.index.count/3,4);
 assert.equal(g.attributes.position.count,12);
 assert.ok([...g.attributes.normal.array].every(Number.isFinite));
 const p=g.attributes.position;
 for(let i=0;i<p.count;i+=3){
  assert.ok(p.getY(i)<0&&p.getY(i+1)<0&&p.getY(i+2)>.3);
 }
});

test('rail meadow roots interpolate the actual two triangles of the rendered slope',()=>{
 const {railGround}=window.atlasValley({});
 const f=(x,z)=>Math.sin(x*.37)*Math.cos(z*.29);
 const ground=new T.PlaneGeometry(244,132,80,48).rotateX(-Math.PI/2);
 const positions=ground.attributes.position;
 for(let i=0;i<positions.count;i++)positions.setY(i,f(positions.getX(i),positions.getZ(i)));
 const mesh=new T.Mesh(ground,new T.MeshBasicMaterial({side:T.DoubleSide}));
 mesh.updateMatrixWorld();
 const ray=new T.Raycaster();
 for(let i=0;i<80;i++){
  const x=-50+i*1.17,z=-60+(i*37%119);
  ray.set(new T.Vector3(x,10,z),new T.Vector3(0,-1,0));
  const [hit]=ray.intersectObject(mesh);
  assert.ok(hit);
  assert.ok(Math.abs(railGround(x,z,f)-hit.point.y)<2e-5,'root adheres to triangle');
 }
});
test('Lightbound uses a shared rooted blade mesh and keeps track clearance',()=>{
 const s=readFileSync(new URL('../site/studio/worlds/dream-atlas/valley.js',import.meta.url),'utf8');
 assert.match(s,/valleyPlants\(r,undefined,density\),swardMaterial=railSwardMaterial\(r\)/);
 assert.match(s,/plants\(group,i\+517,sward\.add\)/);
 assert.match(s,/if\(railGrass&&Math\.abs\(x\)>17\.5\+3\*Math\.sin/);
 assert.match(s,/for\(let j=0;j<2;j\+\+\)put\(grass/);
 assert.match(s,/railGround\(x,z,height\)-\.022/);
 assert.match(s,/if\(x<0&&Math\.abs\(x-route\(z,i\)\)<2\.1\)continue/);
});

test('rail tussock profiles contain slender independent leaves at bounded heights',()=>{
 const {railTuftGeometry}=window.atlasValley({});
 for(const count of [6,12]){
  const g=railTuftGeometry(T,count),p=g.attributes.position;
  assert.equal(g.index.count/3,count);
  for(let i=0;i<p.count;i+=3){
   const a=new T.Vector3().fromBufferAttribute(p,i),b=new T.Vector3().fromBufferAttribute(p,i+1),c=new T.Vector3().fromBufferAttribute(p,i+2);
   assert.ok(a.y<0&&b.y<0&&c.y>.39&&c.y<=1);
   assert.ok(a.distanceTo(b)<.095);
   assert.ok(b.sub(a).cross(c.sub(a)).length()>1e-5);
  }
 }
});
