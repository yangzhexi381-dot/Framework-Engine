import * as T from '../../../between/vendor/three.module.min.js';

const routes = [
  ['fields',-6,5,0x769c55],['city',6,5,0xcb7f53],
  ['stairs',-6,-5,0x77969e],['night',6,-5,0x6a709c],
  ['school',-6,-15,0xb09563],['departure',6,-15,0x647f83],
  ['last-summer',-6,-25,0x90ac62],['two-seventeen',6,-25,0x597c91],
  ['train',6.9,16.2,0x84c4aa],
];
const ground = (x,z) => .23*Math.sin(z*.18) + .045*Math.cos(x*.32)*Math.sin(z*.14);
const q = id => document.getElementById(id);
const ephemeral = x => Math.min(1,Math.max(0,x));
function tex(w,h,paint){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  paint(canvas.getContext('2d'),w,h);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;return map;
}

export function mountGateway(canvas, worlds) {
  const renderer=new T.WebGLRenderer({canvas,context:canvas.getContext('webgl2'),antialias:true});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=false;
  const scene=new T.Scene();scene.fog=new T.FogExp2(0xb9d7d9,.013);
  const camera=new T.PerspectiveCamera(59,1,.08,245);
  scene.add(new T.HemisphereLight(0xe5f3fe,0x77855b,2.35));
  const sun=new T.DirectionalLight(0xffecc8,2.25);sun.position.set(-12,20,8);scene.add(sun);
  const backdrop=new T.Mesh(new T.SphereGeometry(190,24,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
      float fb(vec2 p){float a=0.,w=.56;for(int i=0;i<5;i++){a+=w*n(p);p=mat2(1.58,1.14,-1.14,1.58)*p+6.3;w*=.49;}return a;}
      void main(){vec3 v=normalize(d);float h=max(v.y,0.);vec3 c=mix(vec3(.80,.91,.94),vec3(.25,.59,.84),pow(h,.46));vec2 p=v.xz/(max(.05,v.y)+.22);float f=fb(p*2.7+vec2(2.5,7.));float cloud=smoothstep(.54,.70,f)*smoothstep(.015,.19,h);vec3 light=mix(vec3(.84,.89,.91),vec3(1.,.986,.944),smoothstep(.53,.76,f+fb(p*3.9)*.11));c=mix(c,light,cloud*.91);gl_FragColor=vec4(c,1.);}`
  }));
  backdrop.renderOrder=-20;scene.add(backdrop);
  const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.87,...extra});
  const masonry=mat(0xd8caaa),trim=mat(0xf5e9c8),roof=mat(0x466664),wood=mat(0x977652);
  const unit=new T.BoxGeometry(1,1,1);const pick=[];
  const box=(group,x,y,z,w,h,d,m)=>{const o=new T.Mesh(unit,m);o.position.set(x,y,z);o.scale.set(w,h,d);group.add(o);return o;};
  const groundGeometry=new T.PlaneGeometry(157,148,99,93);groundGeometry.rotateX(-Math.PI/2);
  const gp=groundGeometry.attributes.position, gcolors=[];
  const green=new T.Color(0x839a54),earth=new T.Color(0xd7b98a);
  for(let i=0;i<gp.count;i++){
    const x=gp.getX(i),z=gp.getZ(i)-19;
    const roll=Math.max(0,Math.abs(x)-10)*(.10+.11*Math.sin(z*.085+x*.12))+Math.max(0,-z-36)*.17;
    gp.setZ(i,z);gp.setY(i,ground(x,z)+roll);
    const track=1-ephemeral((Math.abs(x)-1.7)/1.0);
    const crossing=(z>=-26&&z<=6)?Math.max(...routes.slice(0,8).map(([,gx,gz])=>Math.sign(x)===Math.sign(gx)?1-ephemeral((Math.abs(z-gz)-.55)/.8):0)):0;
    const path=Math.max(track, crossing*(1-ephemeral((Math.abs(x)-5.4)/1.8)));
    const c=green.clone().lerp(earth,path).multiplyScalar(.89+.11*Math.sin(x*1.16)*Math.cos(z*.91)+.08*Math.cos((x-z)*.35));
    gcolors.push(c.r,c.g,c.b);
  }
  groundGeometry.computeVertexNormals();groundGeometry.setAttribute('color',new T.Float32BufferAttribute(gcolors,3));
  scene.add(new T.Mesh(groundGeometry, mat(0xffffff,{vertexColors:true})));
  for(const [r,z,c] of [[82,-94,0x91b6a7],[78,-78,0x81a99d],[46,-57,0x789b79]]){
    const ridge=new T.PlaneGeometry(183,40,73,1);
    const p=ridge.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),top=p.getY(i)>0;
      const shape=(.39+.24*Math.sin(x*.052+r)+.17*Math.cos(x*.114+r*.42)+.1*Math.sin(x*.23))*r;
      p.setY(i,top?Math.max(5,shape*.57):-11);p.setZ(i,z+3*Math.cos(x*.09));
    }
    ridge.computeVertexNormals();scene.add(new T.Mesh(ridge,new T.MeshBasicMaterial({color:c,side:T.DoubleSide})));
  }
  let seed=123048;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const branch=mat(0x756a44),leaves=[mat(0x618344),mat(0x879a50),mat(0x9aa75f)];
  const crownGeometry = new T.IcosahedronGeometry(1,1);
  for(let i=0;i<52;i++){
    const x=(rand()<.52?-1:1)*(8+Math.pow(rand(),1.4)*39),z=25-rand()*79;
    const y=ground(x,z)+Math.max(0,Math.abs(x)-10)*(.10+.11*Math.sin(z*.085+x*.12))+Math.max(0,-z-36)*.17,r=.48+rand()*1.22;
    box(scene,x,y+r*.85,z,r*.17,r*1.8,r*.17,branch);
    for(let j=0;j<2;j++){
      const tree=new T.Mesh(crownGeometry,leaves[(i+j)%3]);
      tree.scale.setScalar(r*(1-j*.27));tree.scale.y*=1.22;tree.position.set(x+j*.37*r,y+r*(1.93+j*.73),z);scene.add(tree);
    }
  }
  const grass=new T.InstancedMesh(new T.ConeGeometry(.07,.5,3),mat(0x839b51),1400);
  const temp=new T.Object3D();let count=0;
  for(let i=0;i<1700&&count<1400;i++){
    const x=(rand()-.5)*21,z=20-rand()*54;if((x>=-3.8&&x<=8.9&&z>=9.4&&z<=20.8)||Math.abs(x)<2.8||routes.some(([,gx,gz])=>Math.abs(x-gx)<2&&Math.abs(z-gz)<1.9))continue;
    const size=.32+rand()*.88;
    temp.position.set(x,ground(x,z)+.12*size,z);temp.rotation.set(.16,rand()*6,.13);temp.scale.set(1,size,1);temp.updateMatrix();
    grass.setMatrixAt(count,temp.matrix);grass.setColorAt(count++,new T.Color([0xd1d782,0x9da955,0xf5df9a,0xc8cb74][i%4]));
  }
  grass.count=count;scene.add(grass);
  for(let i=0;i<18;i++){
    const x=-38+i*4.1,z=-48-Math.sin(i*.73)*5,y=2.2,h=1.3+rand()*3;
    box(scene,x,y+h/2,z,1.9,h,2.15,masonry);
    const g=new T.Mesh(new T.ConeGeometry(1.55,1.12,4),i%3?roof:mat(0xb17555));g.rotation.y=Math.PI/4;g.position.set(x,y+h+.55,z);scene.add(g);
  }
  // The playable area starts on a platform; track and carriage stay beyond its edge.
  const stone=mat(0xaaa79a), post=mat(0x324947), cream=mat(0xf5db9a), iron=mat(0x69817f,{metalness:.48});
  const baseH=.18;
  const floorHeight=(x,z)=>z>=9.4&&z<=20.8&&x>=-3.8&&x<=8.9 ? baseH : ground(x,z);
  box(scene,2.55,-.04,15.1,12.7,.44,11.4,stone);
  box(scene,8.65,.197,15.1,.25,.035,11.4,cream);
  for(let i=0;i<12;i++)box(scene,2.45,.183,9.65+i*.93,12.3,.012,.024,iron);
  box(scene,10.65,-.07,0,3,.18,63,wood);
  const sleepers=new T.InstancedMesh(unit,post,94);
  temp.rotation.set(0,0,0);temp.scale.set(2.45,.12,.18);
  for(let i=0;i<sleepers.count;i++){
    temp.position.set(10.65,.035,-30+i*.66);temp.updateMatrix();sleepers.setMatrixAt(i,temp.matrix);
  }
  scene.add(sleepers);
  for(const x of [9.98,11.31])box(scene,x,.16,0,.095,.16,62,iron);
  for(const z of [10.7,14.7,19]){
    for(const x of [3.65,8.04])box(scene,x,1.95,z,.12,3.55,.13,post);
    box(scene,5.84,3.72,z,4.65,.13,.16,post);
  }
  for(const dir of [-1,1]){
    const canopy=box(scene,5.85+dir*1.2,3.87,14.85,2.51,.13,9.55,roof);
    canopy.rotation.z=-dir*.18;
  }
  for(const z of [12.15,18.45]){
    box(scene,7.55,.72,z,.66,.12,2.12,wood);
    box(scene,7.84,1.04,z,.13,.49,2.12,wood);
    for(const dz of [-.74,.74])box(scene,7.55,.45,z+dz,.47,.44,.1,post);
  }
  const ticket=tex(600,200,(ctx,W,H)=>{
    ctx.fillStyle='#284747';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#dbbd79';ctx.lineWidth=5;ctx.strokeRect(11,11,W-22,H-22);
    ctx.textAlign='center';ctx.fillStyle='#fff1cd';ctx.font='64px sans-serif';ctx.fillText('山谷候车台',W/2,90);
    ctx.font='30px sans-serif';ctx.fillText('永光列车  ·  01',W/2,151);
  });
  const board=new T.Mesh(new T.PlaneGeometry(3.05,1.02),new T.MeshBasicMaterial({map:ticket,side:T.DoubleSide}));
  board.position.set(5.81,2.92,19.04);scene.add(board);
  const trainBody=mat(0x34534d), trainBand=mat(0xe7cc87), lit=mat(0xddc58e,{emissive:0xe4b763,emissiveIntensity:.19});
  box(scene,11.06,1.46,14.9,2.25,2.35,10.8,trainBody);
  box(scene,11.06,2.69,14.9,2.35,.24,10.9,post);
  box(scene,9.919,1.34,14.9,.035,.09,10.5,trainBand);
  for(const z of [10.6,12.1,13.6,15.8,17.4,18.9])box(scene,9.92,1.99,z,.035,.63,1.02,lit);

  const blank=new T.DataTexture(new Uint8Array([225,235,221,255]),1,1);
  blank.needsUpdate=true;
  const loader=new T.TextureLoader();
  const gates=[];
  for(const [id,x,z,color] of routes){
    const w=worlds.find(o=>o.id===id);if(!w)continue;
    const g=new T.Group();g.position.set(x,floorHeight(x,z),z);
    g.rotation.y=id==='train'?-Math.PI*.5:x<0?1.12:-1.12;
    const tint=new T.Color(color).lerp(new T.Color(0xe0ffe8),.32);
    const membrane=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,
      uniforms:{image:{value:blank},tint:{value:tint},hasImage:{value:0}},
      vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 p;uniform vec3 tint;uniform sampler2D image;uniform float hasImage;
        void main(){
          vec2 uv=p*2.-1.;
          float r=length(vec2(uv.x*(1.+.16*sin(7.*p.y)),uv.y*.96));
          float edge=1.-smoothstep(.90,1.,r);
          float rim=smoothstep(.69,.93,r)*(1.-smoothstep(.94,1.,r));
          float vein=pow(.5+.5*sin(39.*p.y+4.*sin(p.x*9.)),13.)*.11;
          vec2 refractUv=vec2(p.x*.67+.165+.027*sin(p.y*17.),p.y*.94+.03);
          vec3 view=texture2D(image,refractUv).rgb;
          vec3 shade=mix(tint*.87+.13,view*.63+tint*.37,hasImage*.66);
          shade=mix(shade,vec3(.95,1.,.95),rim*.66+vein);
          float opacity=edge*(.29+rim*.44+vein+hasImage*.08);
          gl_FragColor=vec4(shade,opacity);
          #include <colorspace_fragment>
        }`
    });
    const portal=new T.Mesh(new T.PlaneGeometry(2.85,3.02),membrane);
    portal.position.set(0,1.59,.09);
    portal.userData.world=w;g.add(portal);pick.push(portal);
    if(w.cover)loader.load(w.cover, texture=>{
      texture.colorSpace=T.SRGBColorSpace;
      membrane.uniforms.image.value=texture;membrane.uniforms.hasImage.value=1;invalidate();
    },undefined,()=>{});
    const labelTexture=tex(640,182,(ctx,W,H)=>{
      ctx.fillStyle='#28423e';ctx.fillRect(0,0,W,H);
      ctx.strokeStyle='#e5d09c';ctx.lineWidth=5;ctx.strokeRect(12,10,W-24,H-20);
      ctx.fillStyle='#fff1cb';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='600 67px sans-serif';ctx.fillText(w.title,W/2,73,W-60);
      ctx.font='27px sans-serif';ctx.fillText(w.name,W/2,132,W-50);
    });
    const sign=new T.Mesh(new T.PlaneGeometry(2.53,.72),new T.MeshBasicMaterial({map:labelTexture,side:T.DoubleSide}));
    sign.scale.set(.76,.76,1);sign.position.set(0,3.37,.12);g.add(sign);
    gates.push({w,x,z});scene.add(g);
  }
  const start=q('gateway-start'), status=q('gateway-status'), view=q('gateway-view'), walk=q('gateway-walk'), enter=q('gateway-enter');
  let active=false,yaw=0,pitch=-.10,x=0,z=14,near=null,drag=null,last=0,dirty=true;
  let previewFrame=0;
  function invalidate(){
    dirty=true;
    if(!active&&!previewFrame)previewFrame=requestAnimationFrame(ms=>{previewFrame=0;if(!active)tick(ms);});
  }
  const pressed=new Set();const speed=4.65;
  const controls=new Map([['KeyW','forward'],['ArrowUp','forward'],['KeyA','left'],['ArrowLeft','left'],['KeyS','back'],['ArrowDown','back'],['KeyD','right'],['ArrowRight','right']]);
  function reset(){ x=0;z=14;yaw=0;pitch=-.10;pressed.clear();dirty=true; }
  function closest(){let best=3.65, result=null;for(const g of gates){const d=Math.hypot(g.x-x,g.z-z);if(d<best){best=d;result=g.w;}}return result;}
  function tick(ms){
    const dt=Math.min(.13,(ms-(last||ms))/1000);last=ms;
    if(canvas.hidden)return;
    if(active && !dirty && !pressed.size){requestAnimationFrame(tick);return;}
    if(active){
      const f=Number(pressed.has('forward'))-Number(pressed.has('back'));
      const s=Number(pressed.has('right'))-Number(pressed.has('left')), amount=dt*speed/Math.max(1,Math.hypot(f,s));
      x=T.MathUtils.clamp(x+(-Math.sin(yaw)*f+Math.cos(yaw)*s)*amount,-7.85,7.85);
      z=T.MathUtils.clamp(z+(-Math.cos(yaw)*f-Math.sin(yaw)*s)*amount,-28,18);
      const next=closest();
      if(next!==near){near=next;enter.hidden=!near;if(near){enter.href=near.launch;enter.textContent=near.id==='train'?'登上永光列车':'进入「'+near.title+'」';}}
      camera.position.set(x,floorHeight(x,z)+1.66,z);camera.rotation.set(pitch,yaw,0,'YXZ');
    }else{
      camera.position.set(-1.8,4.3,25.5);camera.lookAt(camera.aspect<.8?3.2:2.7,1.9,4);
    }
    backdrop.position.copy(camera.position);
    renderer.render(scene,camera);dirty=false;
    if(active)requestAnimationFrame(tick);
  }
  function resize(){
    const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.35,1050/w,730/h));
    renderer.setSize(w,h,false);dirty=true;camera.aspect=w/h;camera.updateProjectionMatrix();
    invalidate();
  }
  new ResizeObserver(resize).observe(view);resize();
  canvas.hidden=false;start.hidden=false;status.textContent='沿站台向前是梦境入口，右侧停着永光列车。';
  start.onclick=()=>{reset();active=true;start.hidden=true;walk.hidden=false;view.classList.add('is-walking');last=0;canvas.focus();requestAnimationFrame(tick);status.textContent='拖动转身 · 靠近光幕，点入口或按 E';};
  q('gateway-reset').onclick=()=>{reset();canvas.focus();};
  canvas.addEventListener('blur',()=>pressed.clear());
  canvas.addEventListener('keydown',e=>{
    if(!active)return;
    if(controls.has(e.code)){e.preventDefault();pressed.add(controls.get(e.code));}
    if(e.code==='KeyE'&&near){e.preventDefault();enter.click();}
  });
  canvas.addEventListener('keyup',e=>pressed.delete(controls.get(e.code)));
  for(const button of walk.querySelectorAll('[data-move]')){
    const key=button.dataset.move;
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);pressed.add(key);});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,()=>pressed.delete(key));
    button.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();pressed.add(key);}});
    button.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter')pressed.delete(key);});
  }
  canvas.addEventListener('pointerdown',e=>{if(active){canvas.focus();canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,p:e.pointerId,d:0};}});
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.p!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.d+=Math.abs(dx)+Math.abs(dy);
    dirty=true;yaw-=dx*.004;pitch=T.MathUtils.clamp(pitch-dy*.004,-.85,.65);
  });
  canvas.addEventListener('pointercancel',()=>{drag=null;});
  canvas.addEventListener('pointerup',e=>{
    const click=drag&&drag.d<7;drag=null;if(!click)return;
    const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);
    const hit=ray.intersectObjects(pick,false)[0];
    if(hit&&hit.distance<8&&hit.uv&&Math.hypot(hit.uv.x*2-1,hit.uv.y*2-1)<.96)location.assign(hit.object.userData.world.launch);
  });
  window.addEventListener('blur',()=>pressed.clear());
}
