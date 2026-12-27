import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import {hostedAtlas} from '../scripts/hosted-atlas.mjs';
const source=readFileSync(new URL('../site/studio/worlds/dream-atlas/index.html',import.meta.url),'utf8');
const window={};
runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/night-haven.js',import.meta.url),'utf8'),{window});
runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/night-avenue.js',import.meta.url),'utf8'),{window});
runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/night-city.js',import.meta.url),'utf8'),{window});
test('night street trees are stable and detail is bounded',()=>{
  const plan=window.atlasNightCity.treePlan(5.49,-22,.72);
  assert.deepEqual(plan,window.atlasNightCity.treePlan(5.49,-22,.72));
  assert.notDeepEqual(plan,window.atlasNightCity.treePlan(-5.49,-22,.72));
  assert.ok(plan.branches.length>5&&plan.leaves.length>200&&plan.leaves.length<500);
  assert.ok(plan.leaves.every(leaf=>leaf.p.every(Number.isFinite)&&leaf.p[1]>2));
  assert.ok(window.atlasNightCity.treePlan(5.49,-22,.48).leaves.length<plan.leaves.length);
});
test('street tree forks meet their parents and detail changes retain every existing bud',async()=>{
  const T=await import('../site/between/vendor/three.core.min.js');
  const {treePlan}=window.atlasNightCity;
  const onWood=(p,lines)=>{
    const point=new T.Vector3(...p),closest=new T.Vector3();
    return lines.some(line=>line.closestPointToPoint(point,true,closest).distanceToSquared(point)<1e-14);
  };
  for(const [x,z] of [[-5.49,16.6],[5.49,9.55],[5.8,-111],[-7,-123.2],[14.6,-156.1]]){
    const [low,medium,high]=[.48,.72,1].map(d=>treePlan(x,z,d));
    assert.deepEqual(low.branches,medium.branches);
    assert.deepEqual(high.branches,medium.branches);
    const wood=[],twigs=[];
    for(const {a,b,radius,twig} of high.branches){
      if(wood.length)assert.ok(onWood(a,wood),'branch must start on existing wood');
      const line=new T.Line3(new T.Vector3(...a),new T.Vector3(...b));
      assert.ok(radius>0&&line.distance()>radius);
      wood.push(line);
      if(twig)twigs.push(line);
    }
    assert.ok(twigs.length>0);
    const buds=new Map(high.leaves.map(leaf=>[leaf.p.join(','),leaf]));
    for(const leaf of high.leaves)assert.ok(onWood(leaf.p,twigs),'floating leaf stem');
    for(const leaf of [...low.leaves,...medium.leaves])assert.deepEqual(leaf,buds.get(leaf.p.join(',')));
    assert.deepEqual(low.leaves.filter(l=>l.distant),high.leaves.filter(l=>l.distant));
  }
});
test('night canopy switches as one tree and far leaves stay on rendered twigs',async()=>{
  const T=await import('../site/between/vendor/three.module.min.js');
  const w={};
  runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/night-city.js',import.meta.url),'utf8'),{window:w});
  const group=new T.Group(),city=w.atlasNightCity.create(T,group,{vegetation:.72});
  // This trunk is within one crown radius of a 20 m batching boundary.
  city.tree(5.49,9.55);
  city.finish();
  const visible=()=>group.children.filter(m=>m.visible);
  const cost=()=>visible().reduce((sum,m)=>sum+m.count*m.geometry.index.count/3,0);
  const leaves=()=>visible().find(m=>m.geometry.type==='BufferGeometry');
  const shoots=visible().find(m=>m.geometry.type==='ConeGeometry');
  const matrix=new T.Matrix4();
  const twigs=Array.from({length:shoots.count},(_,i)=>{
    shoots.getMatrixAt(i,matrix);
    return new T.Line3(...[-.5,.5].map(y=>new T.Vector3(0,y,0).applyMatrix4(matrix)));
  });
  function inspect(mesh){
    assert.equal(visible().length,3);
    const positions=mesh.geometry.attributes.position;
    const root=new T.Vector3().fromBufferAttribute(positions,0);
    const attached=new Set();
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      const p=root.clone().applyMatrix4(matrix);
      const j=twigs.findIndex(line=>line.closestPointToPoint(p,true,new T.Vector3()).distanceTo(p)<1e-5);
      assert.ok(j>=0);
      attached.add(j);
    }
    assert.equal(attached.size,twigs.length);
    assert.ok(positions.getZ(1)!==positions.getZ(2)||positions.getZ(0)!==positions.getZ(1),'retain the fold');
  }
  const near=leaves(),nearCost=cost();
  assert.ok(nearCost<=1688);
  inspect(near);
  const move=z=>city.updateLight(.5,{z},1/60,0);
  move(-49);assert.equal(leaves(),near);
  move(-53);const far=leaves();
  assert.ok(far.count<near.count&&cost()<nearCost*.55);
  inspect(far);
  move(-49);assert.equal(leaves(),far);
  move(-45);assert.equal(leaves(),near);
});
test('hosted night art hooks preserve original dream runtime and spawn',()=>{
  const html=hostedAtlas(source);
  assert.ok(html.includes('src="./night-city.js?v=quays12"'));
  assert.ok(html.includes('nightCity?.facade(i,'));
  assert.ok(html.includes('nightCity?.street(i);nightCity?.expand(i,G,J);c();nightCity?.finish()'));
  assert.ok(html.includes('for(let Oe=0;Oe<49;Oe++)l()'));
  assert.ok(html.includes('spawn:{x:.1,z:12.6,yaw:0}'));
  assert.ok(html.includes('bounds:nightCity?.bounds??'));
  assert.ok(html.includes('allowPortal:()=>y<3'));
  assert.ok(html.includes('canSave:()=>y<3'));
});

test('city walkable layout connects original street, garden loop, store doorway and bridge',()=>{
 const {blocked,obstacles,bounds}=window.atlasNightCity;
 const walk=(x,z)=>!blocked(x,z)&&!obstacles.some(b=>x>b.minX-.21&&x<b.maxX+.21&&z>b.minZ-.21&&z<b.maxZ+.21);
 const segment=(a,b)=>{const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])*4);for(let i=0;i<=n;i++)assert.ok(walk(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n),'walk path '+a+' to '+b)};
 const route=[[0,12],[0,-95],[11,-95],[11,-112],[16,-112],[11,-112],[11,-128],[0,-128],[0,-152]];
 for(let i=1;i<route.length;i++)segment(route[i-1],route[i]);
 assert.equal(walk(0,-111),false);assert.equal(walk(12,-143),false);assert.equal(walk(14.18,-116),false);
 assert.equal(walk(-20,-112),true);assert.equal(walk(20,-85),false);
 assert.ok(bounds.minZ<-150);
});

test('roof staircase is continuous and reachable only through the west landing',()=>{
 const {height,obstacles,blocked}=window.atlasNightCity;
 const walk=(x,z)=>!blocked(x,z)&&!obstacles.some(b=>x>b.minX-.21&&x<b.maxX+.21&&z>b.minZ-.21&&z<b.maxZ+.21);
 for(let z=-135;z<=-115;z+=.1){assert.ok(walk(-27,z));assert.ok(height(-27,z)>=0&&height(-27,z)<=6.61);}
 for(let x=-27;x<=-20;x+=.1)assert.ok(walk(x,-113.5));
 assert.equal(height(-20,-113.5),6.61);
 assert.equal(walk(-14.1,-113),false);
 assert.equal(walk(-19.5,-120),false);
 assert.ok(height(-27,-115)>height(-27,-134));
});

test('Starry River opens onto the far bank with a clear aisle and five reversible seats',()=>{
  const window={};
  for(const file of ['starry-river','night-city']){
    runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/'+file+'.js',import.meta.url),'utf8'),{window});
  }
  const {blocked,obstacles}=window.atlasNightCity;
  const walk=(x,z)=>!blocked(x,z)&&!obstacles.some(b=>x>b.minX-.21&&x<b.maxX+.21&&z>b.minZ-.21&&z<b.maxZ+.21);
  const bar=window.starryRiver;
  for(let z=-139;z>-166.5;z-=.1)assert.ok(walk(-.7,z),'bridge to aisle '+z);
  assert.ok(!walk(1,-157.5)&&!walk(1,-163)&&!walk(4,-163));
  assert.equal(bar.interaction({x:-.7,z:-157.6}),null);
  assert.equal(bar.stools.length,5);
  for(const stool of bar.stools){
    const p={x:-.7,z:stool.z,yaw:.3,pitch:-.25,vx:1,vz:2};
    assert.ok(walk(p.x,p.z)&&!walk(stool.x,stool.z));
    const action=bar.interaction(p);assert.match(action.label,/Starry River/);
    action.action();assert.equal(p.x,stool.x);assert.equal(p.z,stool.z);
    assert.equal(p.seated.x,-.7);assert.equal(p.seated.yaw,.3);
    assert.equal(p.vx,0);assert.equal(p.vz,0);
  }
  const html=hostedAtlas(source);
  assert.ok(html.includes('window.starryRiver.interaction(R)'));
  assert.ok(html.includes('...((xt==="night"||xt==="city")&&Ie.seated)'));
});

test('public lamps stay illuminated after the sky darkens',()=>{
  const {eveningLight}=window.atlasNightCity;
  const dusk=eveningLight(0,-70),night=eveningLight(1,-70);
  assert.equal(dusk.avenue,1);
  assert.ok(night.avenue>.5 && night.avenue<dusk.avenue);
  assert.ok(eveningLight(1,4).avenue>night.avenue);
  assert.ok(night.district>=dusk.district && night.store>=dusk.store);
  assert.equal(eveningLight(2,-70).avenue,night.avenue);
});

test('sky is stationary until ascent and rotates continuously without frame-rate coupling',()=>{
 const window={};
 runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/night-sky.js',import.meta.url),'utf8'),{window});
 const {exposure,advance}=window.atlasNightSky;
 assert.equal(exposure(2,1),0);
 assert.equal(exposure(3,.1),0);
 assert.ok(exposure(3,.5)>0&&exposure(3,.5)<1);
 assert.equal(exposure(4,1),1);
 const integrate=count=>Array.from({length:count}).reduce(a=>advance(a,2/count,1),0);
 assert.ok(Math.abs(integrate(60)-integrate(144))<1e-10);
 assert.ok(integrate(60)>.08);
 assert.equal(advance(1,.1,1,true),0);
 assert.equal(advance(0,.1,exposure(2,0)),0);
 const html=hostedAtlas(source);
 for(const s of ['night-haven.js?v=quays9','night-sky.js?v=sidereal5','nightSky?.update(R,y,A,he.yaw)','nightCity&&window.atlasNightSky'])assert.ok(html.includes(s));
});

test('roof telescope supports optical zoom, respects height and leaves the landing clear',()=>{
 const window={};
 for(const name of ['night-observatory','night-city']){
   runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/'+name+'.js',import.meta.url),'utf8'),{window});
 }
 const {field,near,solids}=window.atlasObservatory;
 const {height,obstacles}=window.atlasNightCity;
 assert.equal(near({x:-20.3,y:0,z:-116}),false);
 assert.equal(near({x:-20.3,y:height(-20.3,-116),z:-116}),true);
 assert.equal(near({x:-27,y:6.61,z:-113}),false);
 assert.ok(solids.every(s=>obstacles.includes(s)));
 for(let x=-27;x<=-20.3;x+=.1)assert.ok(!obstacles.some(b=>x>b.minX-.21&&x<b.maxX+.21&&-113.5>b.minZ-.21&&-113.5<b.maxZ+.21));
 for(const zoom of [2,3,6,12]){
   const rad=Math.PI/360;
   assert.ok(Math.abs(Math.tan(field(65,zoom)*rad)*zoom-Math.tan(65*rad))<1e-8);
 }
 const html=hostedAtlas(source);
 assert.ok(html.includes('nightCity.scope.offer(R,St)'));
 assert.ok(!source.includes('night-observatory.js'));
});

test('both quay rooms admit the player from the square and preserve all six standing poses',()=>{
  const window={};
  for(const name of ['starry-river','night-quay','night-observatory','night-city']){
    runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/'+name+'.js',import.meta.url),'utf8'),{window});
  }
  const {obstacles,blocked}=window.atlasNightCity;
  const walk=(x,z)=>!blocked(x,z)&&!obstacles.some(b=>x>b.minX-.21&&x<b.maxX+.21&&z>b.minZ-.21&&z<b.maxZ+.21);
  for(const side of [-1,1]){
    for(let x=0;x<22;x+=.1)assert.ok(walk(side*x,-126));
    for(let x=0;x<28;x+=.1)assert.ok(walk(side*x,-136));
    assert.ok(!walk(side*13,-129)&&!walk(side*18,-130.5)&&!walk(side*18,-123.6));
    for(const x of [15.35,18.1,20.85]){
      const p={x:side*x,z:-127.1,yaw:.5,pitch:.15,vx:2,vz:1};
      assert.ok(walk(p.x,p.z)&&window.nightQuay.inside(p.x,p.z));
      const seat=window.nightQuay.interaction(p);
      assert.match(seat.label,side<0?/咖啡馆/:/书房/);
      seat.action();
      assert.ok(!walk(p.x,p.z)&&p.seated.z===-127.1&&p.seated.yaw===.5&&!p.vx&&!p.vz);
    }
  }
  assert.ok(hostedAtlas(source).includes('window.nightQuay.interaction(R)'));
  assert.ok(!source.includes('night-quay.js'));
});

test('roof scenery clears the rear of Starry River including projecting windows',()=>{
  const window={};
  for(const name of ['night-observatory','starry-river']){
    runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/'+name+'.js',import.meta.url),'utf8'),{window});
  }
  const {skylineDepth}=window.atlasObservatory;
  for(const half of [3.56,2.61]){
    for(const depth of [-20,-47,-47.717707456,-52,-68]){
      const adjusted=skylineDepth(depth,half);
      assert.ok(-117.25+adjusted+half<window.starryRiver.rear);
      assert.ok(adjusted<=depth);
    }
    assert.equal(skylineDepth(-68,half),-68);
  }
  assert.ok(hostedAtlas(source).includes('night-observatory.js?v=quays9'));
});

test('fluorescent décor is bounded to river and quay, uses no new collision or route hooks',()=>{
 const w={};
 runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/night-quay.js',import.meta.url),'utf8'),{window:w});
 const {riverLanterns,figurineColors}=w.nightQuay;
 assert.equal(riverLanterns.length,8);
 assert.ok(riverLanterns.every(([x,z,r,color])=>Math.abs(x)-r>2.3&&z-r> -148&&z+r< -138&&/^#[0-9a-f]{6}$/.test(color)));
 assert.equal(new Set(figurineColors).size,4);
 assert.ok(Object.isFrozen(riverLanterns)&&riverLanterns.every(Object.isFrozen));
 const html=hostedAtlas(source);
 assert.ok(html.includes('src="./night-quay.js?v=quays9"'));
 assert.ok(html.includes('spawn:{x:.1,z:12.6,yaw:0}'));
});

test('avenue breaks both rows at the same junction and keeps the central approach open',()=>{
  const {replaces,solids}=window.nightAvenue;
  for(const side of [-1,1]){
    assert.ok(replaces(side,7));
    assert.ok(!replaces(side,6));
  }
  assert.ok(replaces(-1,1)&&replaces(1,3));
  assert.ok(solids.every(s=>window.atlasNightCity.obstacles.includes(s)));
  assert.ok(solids.every(s=>s.maxZ<=-103||s.maxX< -2.5||s.minX>2.5));
  const html=hostedAtlas(source);
  assert.ok(html.includes('night-avenue.js?v=quays10'));
  assert.ok(html.includes('nightCity?.avenue?.replaces(R,H)'));
});

test('east pier, tied arch and lantern walk form a continuous route back to the original bridge',()=>{
  const {bounds,blocked,obstacles,height}=window.atlasNightCity;
  const clear=(x,z)=>!blocked(x,z)&&!obstacles.some(b=>x>b.minX-.21&&x<b.maxX+.21&&z>b.minZ-.21&&z<b.maxZ+.21);
  const loop=[[0,-135],[56.7,-135],[46,-135],[46,-150],[53,-150],[0,-150],[0,-135]];
  for(let i=1;i<loop.length;i++){
    const [x,z]=loop[i-1],[u,v]=loop[i];
    for(let k=0;k<=300;k++)assert.ok(clear(x+(u-x)*k/300,z+(v-z)*k/300),'segment '+i);
  }
  assert.equal(bounds.maxX,61);
  for(const x of [31,40,43,49,59,62])assert.ok(blocked(x,-143));
  assert.ok(blocked(62,-135)&&blocked(53,-129)&&blocked(53,-157));
  assert.equal(height(46,-143),.65);
  for(let z=-150;z< -136;z+=.1)assert.ok(Math.abs(height(46,z)-height(46,z+.1))<.03);
});
test('haven seats offer rest only on their own level and retain a valid return pose',()=>{
  const {interaction,seats}=window.nightHaven;
  for(const [i,[x,z,y]] of [[56.7,-134.7,0],[53,-152,0],[-18,-109,6.61]].entries()){
    const p={x,z,y,yaw:1,pitch:.05};
    assert.equal(interaction({...p,y:y+2}),null);
    assert.equal(window.atlasNightCity.blocked(x,z),false);
    const offer=interaction(p);
    assert.ok(offer.label.includes(seats[i].label));
    offer.action();
    assert.equal(p.x,seats[i].x);assert.equal(p.z,seats[i].z);
    if(i!==1)assert.ok(p.pitch>.2 && p.pitch<.5);
    assert.deepEqual({...p.seated},{x,z,yaw:1,pitch:.05});
    assert.equal(interaction(p),null);
  }
});

test('the far bank winds down in stages while a reading light stays on',()=>{
  const {homeLight,obstacles}=window.atlasNightCity;
  const count=d=>[0,1,2,3].filter(i=>homeLight(d,i)>.1).length;
  assert.deepEqual([0,.4,.7,1].map(count),[4,3,2,1]);
  const solid=(x,z)=>obstacles.some(b=>x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ);
  assert.ok(solid(13.44,-108.36)&&solid(23.8,-112));
  assert.ok(!solid(13.44,-112)&&!solid(14.2,-112));
});

test('observatory shares the sky with the eyepiece and respects reduced motion',async()=>{
  const T=await import('../site/between/vendor/three.module.min.js');
  const motion={matches:false},window={matchMedia:()=>motion,atlasNightSky:{advance:a=>a}};
  const src=readFileSync(new URL('../site/studio/worlds/dream-atlas/night-observatory.js',import.meta.url),'utf8');
  runInNewContext(src.replace('window.atlasObservatory={','window.atlasObservatory={makeSky,'),{window});
  const root=new T.Group();
  const sky=window.atlasObservatory.makeSky(T,root,()=>.42,.5);
  const [,stars,meteors]=root.children;
  const {density,epoch}=stars.material.uniforms;
  stars.onBeforeRender({getDrawingBufferSize:v=>v.set(3840,2160)});
  assert.equal(density.value,3);
  sky.update(.1,false,true);
  assert.ok(root.children.every(m=>m.visible&&m.layers.isEnabled(5)));
  assert.equal(epoch.value,.1);
  motion.matches=true;
  sky.update(.1,true,false);
  assert.ok(stars.visible&&!meteors.visible);
  assert.equal(epoch.value,.1);
  sky.update(1,false,false);
  assert.ok(root.children.every(m=>!m.visible));
  assert.equal(epoch.value,0);
});

test('ascent locks its pole, rotates independently of the roof and restores street stars',async()=>{
  const T=await import('../site/between/vendor/three.module.min.js');
  const motion={matches:false},window={matchMedia:()=>motion};
  runInNewContext(readFileSync(new URL('../site/studio/worlds/dream-atlas/night-sky.js',import.meta.url),'utf8'),{window});
  const sky=new T.ShaderMaterial({uniforms:{starAngle:{value:0},starReveal:{value:0},darkness:{value:1}}});
  const scene=new T.Scene(),stars=new T.Points();
  const {update}=window.atlasNightSky.create(T,scene,stars,sky,{particles:false});
  const count=stars.geometry.drawRange.count;
  const trails=scene.children[0];
  assert.ok(!trails.visible);
  assert.ok(trails.geometry.isInstancedBufferGeometry);
  assert.ok(trails.geometry.instanceCount>1000);
  assert.equal(trails.geometry.attributes.star.count,trails.geometry.instanceCount);
  update(.1,3,.6,-2.12);
  const axis=sky.uniforms.pole.value.clone();
  for(let i=0;i<9;i++)update(.1,4,1,0);
  assert.ok(sky.uniforms.pole.value.equals(axis));
  assert.ok(trails.visible&&trails.quaternion.equals(stars.quaternion));
  assert.equal(trails.material.uniforms.pole,sky.uniforms.pole);
  assert.ok(Math.abs(sky.uniforms.starAngle.value-Math.PI/5)<1e-6);
  assert.equal(stars.geometry.drawRange.count,count*1.5);
  motion.matches=true;
  update(.1,4,1,0);
  assert.equal(sky.uniforms.starAngle.value,0);
  assert.equal(scene.children[0].visible,false);
  update(.1,2,0,0);
  assert.equal(sky.uniforms.starReveal.value,0);
  assert.equal(stars.geometry.drawRange.count,count);
});

test('folded timber crossing connects both piers without exposing the adjacent water',()=>{
  const {blocked,obstacles,height}=window.atlasNightCity;
  for(let k=0;k<=240;k++){
    const z=-149+k*.05,x=53.2+Math.min(2.4,.64*Math.abs(z+143));
    for(const dx of [-.66,0,.66]){
      assert.equal(blocked(x+dx,z),false);
      assert.equal(height(x+dx,z),0);
      assert.ok(!obstacles.some(b=>x+dx>b.minX-.21&&x+dx<b.maxX+.21&&z>b.minZ-.21&&z<b.maxZ+.21));
    }
    if(Math.abs(z+143)<5)for(const dx of [-1.3,1.3])assert.ok(blocked(x+dx,z));
  }
});

test('the river show has a symmetric finale, a dark interval and seamless launch timing',()=>{
  const {period,score,showAge}=window.nightHaven;
  assert.equal(score.length,19);
  assert.ok(score.every(([t,z,h])=>t>=0&&t<period&&Math.abs(z)<=24&&h>0));
  const active=t=>score.filter(([cue])=>showAge(t,cue)<2);
  const finale=active(13.99);
  assert.ok(finale.length>=8);
  assert.ok(finale.every(([,z,h])=>finale.some(([,x,y])=>x===-z&&h===y)));
  assert.ok(Math.max(...finale.map(row=>row[2]))>32);
  assert.ok(score.every(([cue])=>showAge(17.8,cue)>3.6));
  assert.equal(showAge(period-.25,1),period-1.25);
  assert.equal(showAge(period+1,1),0);
});

test('one coplanar river mesh spans the channel and basin with a welded seam',async()=>{
  const T=await import('../site/between/vendor/three.module.min.js');
  const mesh=window.nightHaven.waterGeometry(T);
  const pos=mesh.getAttribute('position'),idx=mesh.index.array;
  let area=0,shared=0;
  for(let i=0;i<idx.length;i+=3){
    const vertices=Array.from(idx.slice(i,i+3),k=>new T.Vector3().fromBufferAttribute(pos,k));
    const [a,b,c]=vertices;
    assert.ok(vertices.every(v=>Math.abs(v.y-.025)<1e-6));
    const cross=b.clone().sub(a).cross(c.clone().sub(a));
    assert.ok(cross.y>0);
    area+=cross.y/2;
    if(vertices.filter(v=>v.x===41&&Math.abs(v.z+143)===5).length===2)shared++;
  }
  assert.equal(area,82*10+67*72);
  assert.equal(shared,2);
  assert.equal(pos.count,8);
  mesh.dispose();
});

test('wet pavement specular lobe uses the real light position, view vector and filtered world ripples',async()=>{
  const T=await import('../site/between/vendor/three.module.min.js');
  const lamp=new T.Vector3(6.1,2.75,-20),base=new T.MeshBasicMaterial({transparent:true,depthWrite:false});
  const m=window.atlasNightCity.wetSpill(T,base,lamp);
  assert.equal(m,base);
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'};
  m.onBeforeCompile(shader);
  assert.equal(shader.uniforms.wetSourceUniform.value,lamp);
  assert.ok(shader.vertexShader.includes('attribute vec3 wetSource'));
  for(const part of ['cameraPosition-wetWorld','wetSourceWorld-wetWorld','dot(wetN,wetH)','dFdx(wetST)','wetF'])
    assert.ok(shader.fragmentShader.includes(part));
  assert.equal(m.depthWrite,false);assert.equal(m.transparent,true);
  assert.ok(hostedAtlas(source).includes('night-avenue.js?v=quays10'));
});
