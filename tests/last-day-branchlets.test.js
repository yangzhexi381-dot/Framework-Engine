import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import * as T from '../site/between/vendor/three.module.min.js';
const window={};
const source=readFileSync(new URL('../site/studio/worlds/dream-atlas/last-day.js',import.meta.url),'utf8');
runInNewContext(source,{window});
const {branchlet,crownCluster}=window.lastDay;
test('walkable crown branchlets retain true folded leaf surfaces at every quality tier',()=>{
 for(const density of [.48,.72,1]){
  const mesh=branchlet(T,density),p=mesh.attributes.position,n=mesh.attributes.normal;
  const leaves=density<.65?[10,6,6]:density<.9?[10,8,8]:[16,10,10];
  assert.equal(mesh.index.count/3,12+4*leaves.reduce((a,b)=>a+b,0));
  assert.ok([...p.array,...n.array].every(Number.isFinite));
  assert.equal(mesh.attributes.color.count,p.count);
  assert.equal(mesh.attributes.uv,undefined,'opaque geometry has no crown texture');
  const vec=i=>new T.Vector3().fromBufferAttribute(p,i);
  const centre=mesh.userData.stems[0].map(p=>new T.Vector3(...p));
  const axis=centre[1].clone().sub(centre[0]);
  for(const [base] of mesh.userData.stems.slice(1)){
    const point=new T.Vector3(...base),t=point.clone().sub(centre[0]).dot(axis)/axis.lengthSq();
    assert.ok(point.distanceTo(centre[0].clone().addScaledVector(axis,t))<1e-6,'lateral shoot joins central twig');
  }
  let offset=0;
  for(let stem=0;stem<3;stem++){
    const [a,b]=mesh.userData.stems[stem].map(p=>new T.Vector3(...p));
    const segment=b.clone().sub(a);
    offset+=8; // two crossed twig surfaces.
    for(let j=0;j<leaves[stem];j++,offset+=5){
      const root=vec(offset),left=vec(offset+1),mid=vec(offset+2),right=vec(offset+3),tip=vec(offset+4);
      const t=root.clone().sub(a).dot(segment)/segment.lengthSq();
      assert.ok(t>=0&&t<=1&&root.distanceTo(a.clone().addScaledVector(segment,t))<1e-6,'petiole joins its twig');
      assert.ok(mid.distanceTo(left.clone().lerp(right,.5))>.0014,'folded midrib has physical depth');
      assert.ok(tip.distanceTo(root)>.05&&tip.distanceTo(root)<.18,'individual leaf size is bounded');
    }
  }
  assert.equal(offset,p.count);
  for(let i=0;i<mesh.index.count;i+=3){
    const [a,b,c]=[0,1,2].map(j=>vec(mesh.index.array[i+j]));
    assert.ok(b.sub(a).cross(c.sub(a)).length()>1e-7,'triangle is nondegenerate');
  }
 }
});
test('evergreen blades remain narrow and non-planar while sharing connected twig geometry',()=>{
 const broad=branchlet(T,1),needle=branchlet(T,1,true);
 const v=(g,i)=>new T.Vector3().fromBufferAttribute(g.attributes.position,i);
 assert.equal(needle.index.count,broad.index.count);
 assert.ok(v(needle,9).distanceTo(v(needle,11))<.4*v(broad,9).distanceTo(v(broad,11)));
 assert.ok(v(needle,10).distanceTo(v(needle,9).lerp(v(needle,11),.5))>.001);
 assert.doesNotMatch(source,/add\(spray,hues/);
 assert.match(source,/add\(geometry,tone,\.\.\.anchor/);
});

test('economy crown layer is a rooted non-planar cluster of three bounded folded sprays',()=>{
  const mesh=crownCluster(T),p=mesh.attributes.position;
  assert.equal(mesh.index.count/3,12);
  assert.equal(p.count,15);
  assert.equal(mesh.attributes.uv.count,15);
  const vec=i=>new T.Vector3().fromBufferAttribute(p,i);
  for(let i=0;i<15;i+=5){
    const [root,left,mid,right,tip]=[0,1,2,3,4].map(j=>vec(i+j));
    assert.ok(Math.hypot(root.x,root.z)<1e-6&&root.y<.2,'spray joins the rooted axis');
    assert.ok(mid.distanceTo(left.clone().lerp(right,.5))>.12,'non-planar fold');
    assert.ok(left.distanceTo(right)<1&&tip.distanceTo(root)<1.3,'bounded branch-scale surface');
  }
  assert.match(source,/canopyCluster\(anchor,target,hues\[tone\],size\)/);
});

test('mobile and medium economy tree batches fit the whole-avenue geometry increment gate',()=>{
  const micro=crownCluster(T,2);
  assert.equal(micro.index.count/3,8);
  const blade=branchlet(T,.48).index.count/3;
  const needle=branchlet(T,.48,true).index.count/3;
  // At worst count every added medium triangle with no credit for removed old cards.
  const broadleafSolid=24*5*blade,clusters=24*15*9*8;
  const spires=5*(6*needle+18*8);
  assert.ok(broadleafSolid+clusters+spires<47065);
  assert.match(source,/richCrown\?b%3===0:b===0&&k===0/);
  assert.match(source,/richCrown\|\|j%4===0/);
});
