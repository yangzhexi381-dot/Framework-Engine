import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import {hostedAtlas} from '../scripts/hosted-atlas.mjs';
const read=file=>readFileSync(new URL('../site/studio/worlds/dream-atlas/'+file,import.meta.url),'utf8');
const window={};
runInNewContext(read('floors.js'),{window});
const {itemAt,blocked,exhibits,graze}=window.feFloors;
test('eight exhibits repeat independently of the six storey pool',()=>{
  assert.equal(new Set(exhibits).size,8);
  assert.equal(exhibits[itemAt(0)],'吃草的积分号');
  assert.equal(exhibits[itemAt(1)],'悬浮菠萝');
  for(let start=0;start<128;start++){
    assert.equal(new Set(Array.from({length:6},(_,i)=>itemAt(start+i))).size,6);
    assert.equal(itemAt(start+8),itemAt(start));
  }
});
test('grass shortens when the integral bends and grows back',()=>{
  assert.equal(graze(0).bend,0);
  assert.equal(graze(3).bend,1);
  assert.ok(graze(3.1).grass<.26);
  assert.ok(graze(5).grass>graze(4).grass);
  assert.deepEqual(graze(6),graze(0));
});
test('atrium blocks the void and dais but leaves the central landing open',()=>{
  for(const level of [0,1,6,137]){
    for(let z=.1;z<=13.2;z+=.05)assert.ok(!blocked(0,z,level));
    assert.ok(blocked(-1.29,3.99,level));
    assert.ok(blocked(0,-4,level));
    assert.ok(!blocked(5.5,-4,level));
  }
  assert.ok(blocked(2,1,3));
});
test('hosted hall keeps the original stair controller, saves and classic branch',()=>{
  const src=read('index.html'),html=hostedAtlas(src);
  assert.ok(!src.includes('floors.js'));
  for(const anchor of ['floors.js?v=5','hall.sync(O)','hall.update(time,Y,player,state.quality)','hall?null:classic()','canSave:()=>!j,save:()=>({level:z})'])assert.ok(html.includes(anchor),anchor);
});
test('hosted spiral climbs beyond both pools, descends and restores the train exit',()=>{
  const html=hostedAtlas(read('index.html'));
  const start=html.indexOf('var os=Math.PI*2,Ea=3.65'),end=html.indexOf('var df=-26',start);
  assert.ok(start>0&&end>start);
  let base;
  const hall={sync:n=>base=n,blocked,title:level=>exhibits[itemAt(level)]};
  const sandbox={feFilm:()=>true,feFilmMode:'film',window:{feFloors:{create:()=>hall}},An:(...args)=>args,Sr:false};
  const world=runInNewContext(html.slice(start,end)+';mg({}, {})',sandbox);
  const p={x:0,z:.78,yaw:0};
  let level=0;
  for(const dir of [...Array(10).fill(1),...Array(10).fill(-1)]){
    world.interaction(p).action();
    assert.ok(!world.canSave()&&!world.allowPortal());
    for(let i=0;i<85;i++)world.move(p,{forward:dir},.05);
    world.move(p,{forward:0},.05);
    world.interaction(p).action();
    level+=dir;
    assert.equal(world.save().level,level);
    assert.equal(world.allowPortal(),level===0);
    assert.equal(base,Math.max(0,level-1));
    assert.equal(world.status(),'第 '+(level+1)+' 层 · '+exhibits[itemAt(level)]);
  }
  world.restore({level:137});
  assert.equal(world.height(),137*3.65);
  assert.equal(world.save().level,137);
  world.restore({level:-1});
  assert.ok(world.allowPortal());
});
test('travelling exhibits clear the stairwell, plinth, walls and reading seats',()=>{
  const {hunt,drift}=window.feFloors;
  for(const level of [0,1,6,137]){
    for(let i=0;i<7;i++){
      let minX=7,maxX=-7,minZ=14,maxZ=-10;
      for(let n=-2;n<800;n++){
        const {x,z}=i<3?hunt(n*.08,level,i):drift(n*.08,level,i-3);
        assert.ok(Math.abs(x)<5.6&&z<13.1&&z>3.3);
        assert.ok(!blocked(x,z,level));
        minX=Math.min(x,minX);maxX=Math.max(x,maxX);
        minZ=Math.min(z,minZ);maxZ=Math.max(z,maxZ);
      }
      assert.ok(maxX-minX>3||maxZ-minZ>5);
    }
  }
});
test('a bite turns a function into its primitive then the next meal spawns',()=>{
  const {hunt,menu}=window.feFloors;
  for(let i=0;i<menu.length;i++){
    const before=hunt(5.6*(i+.55),0,0),after=hunt(5.6*(i+.88),0,0);
    assert.equal(before.label,menu[i][0]);
    assert.equal(after.label,menu[i][1]);
    assert.ok(after.done&&!before.done&&after.label.endsWith('+ C'));
    assert.ok(hunt(5.6*(i+.76),0,0).size<.001);
  }
});
test('all four courses stay populated after recycling and restoring high floors',()=>{
  const {lesson}=window.feFloors;
  for(let n=0;n<180;n++){
    const titles=Array.from({length:4},(_,k)=>lesson(n,k)[0]);
    assert.equal(new Set(titles).size,4);
    for(let k=0;k<4;k++){
      assert.notEqual(lesson(n,k),lesson(n+1,k));
      assert.ok(lesson(n,k).every(Boolean));
    }
  }
});
test('stone reflection fades out before the mirror changes storeys',()=>{
  const {floorWeight}=window.feFloors;
  for(const floor of [0,1,6,137]){
    assert.equal(floorWeight(floor),1);
    assert.equal(floorWeight(floor+.125),.5);
    for(const delta of [.25,.49,.5,.51,.75])assert.equal(floorWeight(floor+delta),0);
    assert.equal(floorWeight(floor+.875),.5);
  }
});
test('reflection target is bounded for portrait, landscape and 4K',()=>{
  const {reflectionScale}=window.feFloors;
  for(const [w,h] of [[3840,2160],[720,1280],[390,760],[760,390],[1,1]]){
    for(const low of [true,false]){
      const ratio=reflectionScale(w,h,low);
      assert.ok(ratio>0&&ratio<=.52);
      assert.ok(Math.round(Math.max(w,h)*ratio)<=(low?320:768));
    }
  }
});
test('polished slab separates colour lighting from microheight and roughness',()=>{
  const src=read('floors.js');
  assert.ok(src.includes('stoneData.colorSpace=T.NoColorSpace'));
  assert.ok(src.includes('roughnessMap:stoneData,bumpMap:stoneData'));
  assert.ok(!src.includes('bumpMap:tile'));
  assert.ok(src.includes("stoneData.dispose()"));
  assert.ok(src.includes('2.25*roughnessFactor'));
});
