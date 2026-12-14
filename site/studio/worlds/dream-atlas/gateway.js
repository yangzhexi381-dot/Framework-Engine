import * as T from '../../../between/vendor/three.module.min.js';

const routes = [
  ['fields',-6,5,0x769c55],['city',6,5,0xcb7f53],
  ['stairs',-6,-5,0x77969e],['night',6,-5,0x6a709c],
  ['school',-6,-15,0xb09563],['departure',6,-15,0x647f83],
  ['last-summer',-6,-25,0x90ac62],['two-seventeen',6,-25,0x597c91],
  ['train',0,-30,0x385b55],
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
  const camera=new T.PerspectiveCamera(57,1,.08,245);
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
      p.setY(i,top?Math.max(7,shape):-11);p.setZ(i,z+3*Math.cos(x*.09));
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
    const x=(rand()-.5)*21,z=20-rand()*54;if(Math.abs(x)<2.8||routes.some(([,gx,gz])=>Math.abs(x-gx)<2&&Math.abs(z-gz)<1.9))continue;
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
  const gates=[];
  for(const [id,x,z,color] of routes){
    const w=worlds.find(o=>o.id===id);if(!w)continue;
    const g=new T.Group();g.position.set(x,ground(x,z),z);
    g.rotation.y=id==='train'?0:x<0?1.12:-1.12;
    const shade=mat(color),glass=mat(color,{emissive:color,emissiveIntensity:.19});
    box(g,0,.06,0,3.8,.15,2.6,masonry);
    for(const s of [-1,1]){
      box(g,s*1.49,1.52,0,.35,3.05,.58,masonry);
      box(g,s*1.49,2.9,.08,.47,.26,.66,trim);
      box(g,s*1.18,1.17,.1,.1,1.75,.2,shade);
    }
    box(g,0,3.01,0,3.34,.44,.59,shade);
    box(g,0,3.3,-.09,3.66,.16,.87,trim);
    box(g,0,.55,-.3,2.52,.73,.14,glass);
    box(g,0,.87,-.26,2.54,.09,.2,trim);
    const labelTexture=tex(640,182,(ctx,W,H)=>{
      ctx.fillStyle='#23362f';ctx.fillRect(0,0,W,H);
      ctx.strokeStyle='#e5d09c';ctx.lineWidth=5;ctx.strokeRect(12,10,W-24,H-20);
      ctx.fillStyle='#fff1cb';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='600 67px sans-serif';ctx.fillText(w.title,W/2,73,W-60);
      ctx.font='27px sans-serif';ctx.fillText(w.name,W/2,132,W-50);
    });
    const sign=new T.Mesh(new T.PlaneGeometry(2.53,.72),new T.MeshBasicMaterial({map:labelTexture,side:T.DoubleSide}));
    sign.position.set(0,2.44,.34);g.add(sign);
    const hit=new T.Mesh(new T.BoxGeometry(3.35,3.2,1.4),new T.MeshBasicMaterial({visible:false}));hit.position.y=1.63;hit.userData.world=w;g.add(hit);pick.push(hit);
    gates.push({w,x,z});scene.add(g);
  }
  const start=q('gateway-start'), status=q('gateway-status'), view=q('gateway-view'), walk=q('gateway-walk'), enter=q('gateway-enter');
  let active=false,yaw=0,pitch=-.10,x=0,z=14,near=null,drag=null,last=0,dirty=true;
  const pressed=new Set();const speed=4.65;
  const controls=new Map([['KeyW','forward'],['ArrowUp','forward'],['KeyA','left'],['ArrowLeft','left'],['KeyS','back'],['ArrowDown','back'],['KeyD','right'],['ArrowRight','right']]);
  function reset(){ x=0;z=14;yaw=0;pitch=-.10;pressed.clear();dirty=true; }
  function closest(){let best=3.65, result=null;for(const g of gates){const d=Math.hypot(g.x-x,g.z-z);if(d<best){best=d;result=g.w;}}return result;}
  function tick(ms){
    const dt=Math.min(.13,(ms-(last||ms))/1000);last=ms;
    if(active && !dirty && !pressed.size){requestAnimationFrame(tick);return;}
    if(active){
      const f=Number(pressed.has('forward'))-Number(pressed.has('back'));
      const s=Number(pressed.has('right'))-Number(pressed.has('left')), amount=dt*speed/Math.max(1,Math.hypot(f,s));
      x=T.MathUtils.clamp(x+(-Math.sin(yaw)*f+Math.cos(yaw)*s)*amount,-7.85,7.85);
      z=T.MathUtils.clamp(z+(-Math.cos(yaw)*f-Math.sin(yaw)*s)*amount,-28,18);
      const next=closest();
      if(next!==near){near=next;enter.hidden=!near;if(near){enter.href=near.launch;enter.textContent=near.id==='train'?'登上永光列车':'进入「'+near.title+'」';}}
      camera.position.set(x,ground(x,z)+1.66,z);camera.rotation.set(pitch,yaw,0,'YXZ');
    }else{
      const r=camera.aspect<.9 ? 1.25 : 1;
      camera.position.set(0,6.5,26*r);camera.lookAt(0,2,-10);
    }
    backdrop.position.copy(camera.position);
    renderer.render(scene,camera);dirty=false;
    if(active)requestAnimationFrame(tick);
  }
  function resize(){
    const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.4,900/w,625/h));
    renderer.setSize(w,h,false);dirty=true;camera.aspect=w/h;camera.updateProjectionMatrix();
    if(!active)requestAnimationFrame(tick);
  }
  new ResizeObserver(resize).observe(view);resize();
  canvas.hidden=false;start.hidden=false;status.textContent='山间入口 · 向前是梦境门，山路尽头是永光列车。';
  start.onclick=()=>{reset();active=true;start.hidden=true;walk.hidden=false;view.classList.add('is-walking');last=0;canvas.focus();requestAnimationFrame(tick);status.textContent='在门前可进入对应的梦境。按 E 或点门。';};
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
    if(hit&&hit.distance<8)location.assign(hit.object.userData.world.launch);
  });
  window.addEventListener('blur',()=>pressed.clear());
}
