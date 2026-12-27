import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import * as T from '../site/between/vendor/three.module.min.js';
import {hostedAtlas} from '../scripts/hosted-atlas.mjs';
const source=readFileSync(new URL('../site/studio/worlds/dream-atlas/index.html',import.meta.url),'utf8');
const window={};
runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/last-day.js',import.meta.url),'utf8'),{window});
const {height,blocked,seats,fixtures,interaction}=window.lastDay;
test('002 descends continuously to a level, walkable pier',()=>{
  for(let z=35;z>=-131;z-=.25){
    const drop=height(0,z)-height(0,z-.25);
    assert.ok(drop>=0&&drop<.015);
    assert.ok(z<=-108?drop===0:drop>0);
    const x=z>=-110?0:Math.max(-3,(z+110)*.6);
    assert.ok(!blocked(x,z));
    assert.ok(!fixtures.some(b=>x>b.minX-.4&&x<b.maxX+.4&&z>b.minZ-.4&&z<b.maxZ+.4));
  }
  assert.ok(blocked(2,-120)&&blocked(-8,-128)&&blocked(-3,-132));
});
test('both resting places remember the approach and exclude cyclists',()=>{
  for(const {x,z} of seats){
    const p={x:x+.8,z:z+.8,yaw:1,pitch:.1};
    assert.equal(interaction({...p,mode:'bike'}),null);
    const pose={...p};
    interaction(p).action();
    assert.deepEqual({...p.seated},pose);
    assert.equal(p.y,height(x,z));
    assert.equal(interaction(p),null);
  }
});
test('hosted film installs the coast once and keeps the depth fallback',()=>{
  const html=hostedAtlas(source);
  assert.equal(html.split('src="./last-day.js').length,2);
  assert.ok(html.includes('day?-132:-116')&&html.includes('coast?.interaction'));
});

test('all avenue forks and foliage attach to the rendered wood across quality tiers',t=>{
  const paint=new Proxy({},{get:()=>()=>paint});
  const context={
    window:{},Math,performance,AbortController,URLSearchParams,location:{search:''},matchMedia:()=>({matches:false}),
    document:{createElement:()=>({getContext:()=>paint}),getElementById:()=>({checked:false})}
  };
  for(const name of ['atlas-surfaces','atlas-facades','harbour','last-day']){
    runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/'+name+'.js',import.meta.url),'utf8'),context);
  }
  // Exercise the actual street axis, planting sequence and quality presets.
  // Stop at the hosted factory boundary, before the WebGL renderer is created.
  const html=hostedAtlas(source);
  const start=html.indexOf('<script>/* Three.js MIT License'),end=html.indexOf('try{Ft=new Dl',start);
  assert.ok(start>0&&end>start);
  const city=runInNewContext(html.slice(start+'<script>'.length,end)+`
    return tier=>{
      const scene=new Cu.Scene();
      Si.city.build(Cu,scene,Uu[tier]);
      return scene;
    };
  })();`,context);
  function build(tier){
    const scene=city(tier),limbs=scene.getObjectByName('Avenue limbs');
    const root=limbs.parent,wood=limbs.geometry,low=tier==='low';
    const crowns=root.children.filter(o=>o.material?.defines?.AVENUE_CROWN);
    assert.equal(crowns.length,2,'one batch for curved sprays and one for folded leaves');
    const card=crowns.find(o=>!o.material.defines.AVENUE_SHOOT);
    const shoot=crowns.find(o=>o.material.defines.AVENUE_SHOOT);
    const blades=shoot.geometry.attributes.position;
    assert.equal(blades.count/3,17);
    const forks=24*5*3,perCard=low?4:6,perShoot=low?1:2;
    // Five quay and ten station evergreens share the same spray batch.
    const evergreens=15,evergreenCards=evergreens*(low?14:24);
    assert.equal(shoot.count,forks*perShoot);
    assert.equal(card.count,forks*perCard+evergreenCards);
    const tris=wood.index.count/3+forks*perCard*card.geometry.index.count/3+shoot.count*blades.count/3;
    t.diagnostic(tier+' avenue triangles '+tris);
    assert.ok(tris<=(low?47000:71328),'avenue budget: '+tris);

    // Recover the swept centres by averaging each bark ring, excluding its
    // duplicate UV seam. The fluting can shift a mean by a few millimetres.
    let {position,uv}=wood.attributes,cursor=0;
    function ring(){
      const start=cursor,mean=new T.Vector3();
      while(cursor<position.count&&uv.getX(cursor)-uv.getX(start)<.999){
        mean.add(new T.Vector3().fromBufferAttribute(position,cursor++));
      }
      assert.ok(cursor<position.count&&cursor-start>=3);
      const sides=cursor-start;
      cursor++; // repeated seam
      return mean.divideScalar(sides);
    }
    function anchor(mesh,i,local=new T.Vector3()){
      const matrix=new T.Matrix4();mesh.getMatrixAt(i,matrix);
      return local.clone().applyMatrix4(matrix);
    }
    const center=new T.Vector3().fromBufferAttribute(card.geometry.attributes.position,4);
    const shared=[];
    let fork=0;
    for(let tree=0;tree<24;tree++){
      const trunk=Array.from({length:11},ring);
      for(let j=0;j<5;j++){
        const arm=Array.from({length:5},ring);
        const touches=trunk.slice(1).some((p,i)=>{
          const closest=new T.Line3(trunk[i],p).closestPointToPoint(arm[0],true,new T.Vector3());
          return closest.distanceTo(arm[0])<.12;
        });
        assert.ok(touches,'primary branch tucked inside its trunk');
        for(let k=0;k<3;k++,fork++){
          const branch=Array.from({length:5},ring);
          assert.ok(arm[4].distanceTo(branch[0])<.06);
          const [base,end,start,spur]=Array.from({length:4},ring);
          assert.ok(base.distanceTo(branch[2])<.025&&start.distanceTo(branch[3])<.02);
          const nodes=[branch[4],end,spur,branch[2],branch[4],spur];
          for(let b=0;b<perCard;b++){
            const p=anchor(card,perCard*fork+b,center);
            assert.ok(p.distanceTo(nodes[b])<.005,'canopy attached at its curved centre');
            if(b<4)shared.push(p);
          }
          for(let b=0;b<perShoot;b++){
            const p=anchor(shoot,perShoot*fork+b);
            assert.ok(p.distanceTo(b===0?end:spur)<.005,'folded leaves rooted on the fork');
            if(!b)shared.push(p);
          }
        }
      }
    }
    assert.equal(cursor,position.count);
    // Each evergreen follows the palm trunks in the second bark mesh. A
    // four-ring trunk has seven sides, and each two-ring twig has three.
    const conifers=root.getObjectByName('Palms and evergreens').geometry;
    ({position,uv}=conifers.attributes);
    cursor=position.count-evergreens*(4*8+14*2*4);
    let n=forks*perCard;
    for(let tree=0;tree<evergreens;tree++){
      const trunk=Array.from({length:4},ring);
      shared.push(...trunk);
      for(let j=0;j<14;j++){
        const start=ring(),end=ring();
        assert.ok(trunk.slice(1).some((p,i)=>
          new T.Line3(trunk[i],p).closestPointToPoint(start,true,new T.Vector3()).distanceTo(start)<.027
        ),'evergreen branches start inside their parent');
        const point=anchor(card,n++,center);
        assert.ok(point.distanceTo(end)<.001,'spray anchored at the evergreen tip');
        shared.push(point);
        if(!low&&j%3!==2){
          const middle=anchor(card,n++,center);
          assert.ok(middle.distanceTo(start.lerp(end,.5))<.003,'secondary spray centred on wood');
        }
      }
    }
    assert.equal(n,card.count);
    assert.equal(cursor,position.count);
    return shared;
  }
  const medium=build('medium');
  assert.deepEqual(build('low'),medium);
  assert.deepEqual(build('high'),medium);
});
test('002 scales dense displays by quality and limits additional pixels on large screens',()=>{
  const {pixelRatio}=window.lastDay;
  for(const [quality,base,target] of [['low',.85,2],['medium',1.15,2.25],['high',1.65,2.5]]){
    assert.equal(pixelRatio(393,736,3,quality,base,true),target);
    assert.equal(pixelRatio(736,393,3,quality,base,true),target);
    assert.equal(pixelRatio(3840,2160,3,quality,base),base);
    assert.equal(pixelRatio(960,540,1,quality,Math.min(base,1)),1);
  }
  assert.equal(pixelRatio(390,844,2,'low',.85),2);
  assert.equal(pixelRatio(844,390,2,'low',.85),2);
  assert.ok(pixelRatio(1200,900,2,'medium',1.15)**2*1200*900<=2400001);
  assert.equal(pixelRatio(1200,900,2,'medium',1.15,true),pixelRatio(1200,900,2,'medium',1.15));
  const html=hostedAtlas(source);
  assert.ok(html.includes('$e?.pixelRatio?.(r,e,devicePixelRatio||1,ds,'));
  assert.ok(html.includes('cityEdges.value=xt==="city"&&!!$e.pixelRatio'));
});
test('002 fits UHD in both orientations without changing shared adaptive tiers',()=>{
  const {uhdRatio}=window.lastDay;
  for(const [w,h] of [[960,540],[1920,1080],[3840,2160],[7680,4320]]){
    assert.equal(w*uhdRatio(w,h),3840);
    assert.equal(h*uhdRatio(h,w),2160);
  }
  assert.equal(uhdRatio(390,844),3840/844);
  assert.equal(uhdRatio(1024,768),2160/768);
  const html=hostedAtlas(source);
  assert.ok(html.includes('id="last-day-uhd" checked'));
  assert.ok(html.includes('we("last-day-setting").hidden=xt!=="city"'));
  assert.ok(html.includes('toggle.onchange='));
});
test('street birds give bikes more space, wait above a walker and return to a quiet stop',()=>{
  const {flight}=window.lastDay;
  const bird=()=>({x:0,y:0,z:0,delay:0,progress:0,away:false,last:0,clear:0,duration:1.5});
  const b=bird(),p={x:3.6,y:0,z:0,mode:'walk'};
  assert.equal(flight(b,.1,p),false);
  assert.equal(flight(bird(),.1,{...p,mode:'bike'}),true);
  p.x=1;
  assert.equal(flight(b,.2,p),true);
  p.x=2.7;
  for(let i=3;i<=80;i++)assert.equal(flight(b,i/10,p),false);
  assert.equal(b.progress,1);
  p.seated=true;
  for(let i=81;i<=110;i++)flight(b,i/10,p);
  assert.equal(b.progress,1);
  for(let i=111;i<=150;i++)flight(b,i/10,p);
  assert.equal(b.progress,0);
  assert.equal(b.away,false);
  const high=bird();
  flight(high,1,{...p,seated:false,x:0,y:9});
  assert.equal(high.progress,0);
});
