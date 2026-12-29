import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as T from '../site/between/vendor/three.module.min.js';

const window={};
// Inspect the mesh builders without changing the production Atlas API.
const source=readFileSync(new URL('../site/studio/worlds/dream-atlas/valley.js',import.meta.url),'utf8');
runInNewContext(source.replace('return {rail:valleyRail','return {orchardFork,groveSpace,fieldRanges,refineShore,patches,rail:valleyRail'),{window});
const Mr=(x,z)=>({radius:Math.hypot((x-23)/25,(z+17)/34)});
const bed=(x,z)=>Math.tanh((Mr(x,z).radius-.97)*12);
const {orchardFork,groveSpace,fieldRanges,refineShore,patches}=window.atlasValley({
  sg:seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),
  xn:(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a))),Mr,_n:bed
});

function topology(g){
  const edges=new Map(),p=g.attributes.position,index=g.index.array;
  for(let i=0;i<index.length;i+=3)for(let j=0;j<3;j++){
    const a=index[i+j],b=index[i+(j+1)%3];
    assert.ok(a!==b&&a<p.count&&b<p.count);
    const id=Math.min(a,b)*p.count+Math.max(a,b);
    edges.set(id,(edges.get(id)||0)+1);
  }
  let boundary=0;
  for(const n of edges.values()){assert.ok(n===1||n===2);if(n===1)boundary++;}
  return boundary;
}

test('subdivided shoreline shares every interior edge and follows the analytic bed',()=>{
  const g=new T.PlaneGeometry(84,94,84,94);
  g.rotateX(-Math.PI/2);g.translate(23,0,-17);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,bed(p.getX(i),p.getZ(i)));
  g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(3*p.count),3));
  refineShore(T,g);
  const q=g.attributes.position;
  assert.ok(q.count>p.count);
  assert.equal(topology(g),2*(84+94));
  for(const key of ['color','normal','uv'])assert.equal(g.attributes[key].count,q.count);
  for(let i=p.count;i<q.count;i++)assert.ok(Math.abs(bed(q.getX(i),q.getZ(i))-q.getY(i))<1e-5);
});

test('each mountain ring has just two buried boundary loops and a continuous crest',()=>{
  for(const density of [.48,1]){
    const group=new T.Group();fieldRanges(T,group,density);
    assert.equal(group.children.length,4);
    for(const {geometry:g} of group.children.slice(0,3)){
      const stride=density<.65?14:17,p=g.attributes.position;
      assert.equal(topology(g),2*p.count/stride);
      for(let i=0;i<p.count;i+=stride){
        assert.ok(p.getY(i)<0&&p.getY(i+stride-1)<0);
        assert.ok(p.getY(i+stride-5)>0);
      }
    }
    assert.ok(group.children[3].geometry.index.count>0);
  }
});

test('wind patch partition preserves all roots exactly once',()=>{
  const roots=Array.from({length:1600},(_,i)=>[i%40*6-120,Math.floor(i/40)*6-120]);
  const groups=Array.from(patches(roots,x=>x));
  assert.equal(groups.length,4);
  assert.equal(groups.flat().length,roots.length);
  assert.equal(new Set(groups.flat()).size,roots.length);
});

test('outer grove forks grow inside the tapered stem and spread to distinct tips',()=>{
  for(const h of [3,7,19])for(let angle=0;angle<6.28;angle+=.17){
    const tips=[];
    for(let k=0;k<5;k++){
      const {origin,middle,tip,radius}=orchardFork(3,2,-55,h,angle,k);
      const t=(origin[1]-2)/(.4*h);
      assert.ok(t>0&&t<=1+1e-9&&origin[0]===3&&origin[2]===-55);
      if(k===4)assert.ok(Math.abs(t-1)<1e-9);
      assert.ok(radius<=.020*h*(1-.78*t)+1e-9);
      assert.ok(origin[1]<middle[1]&&middle[1]<tip[1]);
      assert.ok(tips.every(p=>p.distanceTo(new T.Vector3(...tip))>.07*h));
      tips.push(new T.Vector3(...tip));
    }
  }
});

test('waterfall grove spacing considers both tree sizes',()=>{
  const trees=[[0,-53,16,'green'],[6,-55,4,'green']];
  assert.ok(!groveSpace(trees,1,-54,13));
  assert.ok(groveSpace(trees,3,-54,10));
  assert.ok(!groveSpace(trees,6,-55,3));
});
