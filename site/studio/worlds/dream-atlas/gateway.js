import '../../../cinema.js?v=3';
import { plantGrove } from './grove.js?v=grove1';
import { buildPlatform } from './platform-art.js?v=cinema-art-2';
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
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  const scene=new T.Scene();scene.fog=new T.FogExp2(0xbdc9d2,.0068);
  const camera=new T.PerspectiveCamera(59,1,.08,245);
  scene.add(new T.HemisphereLight(0xc6dbff,0xbba795,2.05));
  const sun=new T.DirectionalLight(0xffeed0,3.12);sun.position.set(-17,32,-21);
  sun.target.position.set(0,0,-6);scene.add(sun,sun.target);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-32,right:32,top:24,bottom:-24,near:.5,far:85});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.normalBias=.035;sun.shadow.bias=-.00023;
  const backdrop=new T.Mesh(new T.SphereGeometry(190,24,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
      float fb(vec2 p){float a=0.,w=.56;for(int i=0;i<5;i++){a+=w*n(p);p=mat2(1.58,1.14,-1.14,1.58)*p+6.3;w*=.49;}return a;}
      void main(){
        vec3 v=normalize(d);float h=max(v.y,0.0);
        vec3 sun=normalize(vec3(-.78,.14,-.6));
        float sundot=max(dot(v,sun),0.);
        vec3 c=mix(vec3(.82,.93,.99),vec3(.095,.42,.83),pow(h,.48));
        c=mix(c,vec3(.99,.73,.53),pow(sundot,7.)*exp(-h*4.)*.56);
        vec2 p=v.xz/(max(.045,v.y)+.17);
        float main=fb(p*1.44+vec2(5.5,1.8));
        float wisps=fb(p*vec2(1.4,3.7)+12.4);
        float f=main*.71+wisps*.29;
        float cloud=smoothstep(.465,.666,f)*smoothstep(.007,.11,h);
        float edge=clamp((f-fb(p*1.44+vec2(5.61,1.89))*.71-wisps*.29)*6.+.45,0.,1.);
        vec3 low=mix(vec3(.52,.68,.87),vec3(.88,.71,.63),pow(sundot,2.)*.74);
        vec3 light=mix(vec3(1.,.99,.95),vec3(1.,.82,.62),pow(sundot,2.)*.55);
        c=mix(c,mix(low,light,edge),cloud*.99);
        c+=vec3(1.,.73,.43)*(.075*pow(sundot,22.)+.42*smoothstep(.9994,.9998,sundot));
        gl_FragColor=vec4(c,1.);
      }`
  }));
  backdrop.renderOrder=-20;scene.add(backdrop);
  const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.87,...extra});
  const unit=new T.BoxGeometry(1,1,1),pick=[];
  const box=(group,x,y,z,w,h,d,m)=>{const o=new T.Mesh(unit,m);o.position.set(x,y,z);o.scale.set(w,h,d);group.add(o);return o;};
  let seed=123048;const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const groundHeight=(x,z)=>{
    const distance=Math.max(0,Math.abs(x)-8.8);
    const behind=Math.max(0,-z-32.5);
    const slope=x<0?-Math.min(distance*.52,10):distance*.195;
    return -.24+ground(x,z)*.12+slope+behind*.048+
      Math.min(1,distance/16)*((Math.sin(x*.123+z*.083)+Math.cos(x*.129-z*.155))*2.1);
  };
  const land=new T.PlaneGeometry(151,147,119,112);land.rotateX(-Math.PI/2);
  const lp=land.attributes.position, cols=[];
  const grasses=[0x687649,0x77885d,0x6f7951,0x8d916f].map(c=>new T.Color(c));
  for(let i=0;i<lp.count;i++){
    const x=lp.getX(i),z=lp.getZ(i)-22;
    lp.setZ(i,z);lp.setY(i,groundHeight(x,z));
    const blend=.5+.28*Math.sin(x*.243+z*.09)+.19*Math.cos(x*.087-z*.35);
    const c=grasses[0].clone().lerp(grasses[1],blend).lerp(grasses[2],rand()*.6).multiplyScalar(.83+rand()*.22);
    cols.push(c.r,c.g,c.b);
  }
  land.computeVertexNormals();land.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  scene.add(new T.Mesh(land,mat(0xffffff,{vertexColors:true})));
  const valleyFloor=new T.Mesh(new T.PlaneGeometry(358,298),mat(0x819282));
  valleyFloor.rotation.x=-Math.PI/2;valleyFloor.position.set(0,-18.5,-39);scene.add(valleyFloor);
  // Layered sculpted ridges and the valley's water and city below the tracks.
  const forest=tex(1024,512,(ctx,w,h)=>{
    ctx.fillStyle='#edece6';ctx.fillRect(0,0,w,h);
    for(let i=0;i<24000;i++){
      const x=rand()*w,y=rand()*h,s=1+rand()*5;
      ctx.fillStyle=i%2?'#25475642':'#ffffd68a';
      ctx.beginPath();ctx.moveTo(x,y-s);ctx.lineTo(x+s*.7,y+s);ctx.lineTo(x-s*.7,y+s);ctx.fill();
    }
  });
  forest.wrapS=forest.wrapT=T.RepeatWrapping;forest.repeat.set(4,3);
  for(const [k,z,w,h,c] of [[0,-134,318,40,0x879aab],[1,-112,302,33,0x738891],[2,-89,286,28,0x54858b],[3,-68,260,22,0x498468]]){
    const geo=new T.PlaneGeometry(w,40,320,38),p=geo.attributes.position,cc=[];
    const base=new T.Color(c),warm=new T.Color(0x9b9b74);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),v=(p.getY(i)+20)/40;
      const rid=.38+.21*Math.sin(x*.049+k*1.35)+.15*Math.cos(x*.093+k*.97)+.095*Math.sin(x*.151+k*2.65)+.03*Math.sin(x*.411)+.013*Math.sin(x*1.28+k)+.012*rand();
      const y=Math.pow(v,1.8)*(h*rid*1.65+31)-31;
      p.setXYZ(i,x,y,z+(1-v)*13+9*Math.sin(x*.029+k*.67)+2.5*Math.cos(x*.17));
      const color=base.clone().lerp(warm,(.10+.09*Math.sin(x*.21+k))*v).multiplyScalar(.69+.28*v+.15*Math.sin(x*.24+v*8)+.07*Math.cos(x*.91-v*4)+.18*rand());
      cc.push(color.r,color.g,color.b);
    }
    geo.computeVertexNormals();geo.setAttribute('color',new T.Float32BufferAttribute(cc,3));
    scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:forest,vertexColors:true,side:T.DoubleSide})));
  }
  const streamPts=[[-60,-41],[-45,-42],[-31,-47],[-20,-50],[-11,-50],[4,-54],[27,-58],[54,-60]];
  const verts=[];
  streamPts.forEach(([x,z],i)=>{const wide=2.2+i*.14;for(const d of [-wide,wide])verts.push(x,groundHeight(x,z+d)+.10,z+d);});
  const gi=[];
  for(let i=0;i<streamPts.length-1;i++)gi.push(2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2);
  const river=new T.BufferGeometry();river.setAttribute('position',new T.Float32BufferAttribute(verts,3));river.setIndex(gi);river.computeVertexNormals();
  scene.add(new T.Mesh(river,mat(0x749fa7,{metalness:.36,roughness:.4,side:T.DoubleSide})));
  const temp=new T.Object3D();
  const fillInstances=(geometry,material,rows)=>{
    const batch=new T.InstancedMesh(geometry,material,rows.length);
    rows.forEach(([x,y,z,sx,sy,sz,ry,c],n)=>{
      temp.position.set(x,y,z);temp.scale.set(sx,sy,sz);temp.rotation.set(0,ry,0);temp.updateMatrix();
      batch.setMatrixAt(n,temp.matrix);if(c!==undefined)batch.setColorAt(n,new T.Color(c));
    });scene.add(batch);
  };
  const walls=[],roofs=[];
  for(let i=0;i<62;i++){
    const x=-53+rand()*52,z=-35-rand()*20;
    if(Math.abs(x)<9||Math.abs(z-(-47+(x+30)*-.13))<3.6) continue;
    const y=groundHeight(x,z), w=.67+rand()*2.05,d=.8+rand()*1.45,h=.6+rand()*Math.max(1.7,4-Math.abs(x+27)*.06);
    const rot=rand()<.5?.05:.22;
    walls.push([x,y+h*.5,z,w,h,d,rot,[0xc4b5a1,0xa7afa5,0xafabb0,0xaaa88d][i%4]]);
    roofs.push([x,y+h+.13,z,w*.78,.63,d*.76,Math.PI*.25+rot,[0x66716a,0x616664,0x9b715f][i%3]]);
  }
  fillInstances(unit,mat(0xffffff),walls);
  fillInstances(new T.ConeGeometry(1,1,4),mat(0xffffff),roofs);
  const surface=buildPlatform(T,scene,routes,tex,box,mat);
  scene.traverse(o=>{
    if(o.isMesh && o.material.isMeshStandardMaterial){
      o.receiveShadow=true;
      o.castShadow=!o.material.transparent && o.geometry===unit && o.scale.z<20;
    }
  });
  plantGrove(T,scene,tex,groundHeight,box,mat,invalidate);
  const floorHeight=(x,z)=>surface(x,z)??groundHeight(x,z);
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
          // A luminous arch with a soft foot at platform level.
          float r=max(length(vec2(uv.x*1.19,max(0.,uv.y-.21)*1.29)),-uv.y);
          r+=.009*sin(uv.y*17.+uv.x*2.);
          float edge=1.-smoothstep(.94,1.,r);
          float rim=smoothstep(.84,.93,r)*(1.-smoothstep(.94,1.,r));
          float waves=sin(23.*p.y+5.*sin(p.x*7.))+sin(51.*p.x-11.*p.y)*.34;
          float vein=pow(max(0.,waves*.67),5.)*.13;
          float droplets=pow(max(0.,sin(64.*p.y+6.*sin(21.*p.x))*sin(53.*p.x)),17.)*.11;
          vec2 refractUv=vec2(p.x*.67+.165+.027*sin(p.y*17.),p.y*.94+.03);
          vec3 view=texture2D(image,refractUv).rgb;
          vec3 shade=mix(tint*.71+.11,view*.82+tint*.18,hasImage*.80);
          shade=mix(shade,mix(tint,vec3(.93,.99,1.),.67),rim*.52+vein+droplets);
          float opacity=edge*(.24+rim*.59+vein+droplets+hasImage*.38);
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
      ctx.font='600 67px sans-serif';ctx.fillText(w.name,W/2,73,W-60);
      ctx.font='27px sans-serif';ctx.fillText(w.id === 'train' ? 'BOARDING' : 'DREAM GATE',W/2,132,W-50);
    });
    const sign=new T.Mesh(new T.PlaneGeometry(1.32,.376),new T.MeshBasicMaterial({map:labelTexture,side:T.DoubleSide}));
    sign.position.set(-1.22,.88,.42);g.add(sign);
    box(g,-1.22,.43,.40,.055,.86,.061,mat(0x4d564f));
    gates.push({w,x,z});scene.add(g);
  }
  const start=q('gateway-start'), status=q('gateway-status'), view=q('gateway-view'), walk=q('gateway-walk'), enter=q('gateway-enter');
  let active=false,yaw=0,pitch=-.035,x=0,z=14,near=null,drag=null,last=0,dirty=true;
  let previewFrame=0;
  function invalidate(){
    dirty=true;
    if(!active&&!previewFrame)previewFrame=requestAnimationFrame(ms=>{previewFrame=0;if(!active)tick(ms);});
  }
  const pressed=new Set();const speed=4.65;
  const controls=new Map([['KeyW','forward'],['ArrowUp','forward'],['KeyA','left'],['ArrowLeft','left'],['KeyS','back'],['ArrowDown','back'],['KeyD','right'],['ArrowRight','right']]);
  function reset(){ x=0;z=14;yaw=0;pitch=-.035;pressed.clear();dirty=true; }
  function closest(){let best=3.65, result=null;for(const g of gates){const d=Math.hypot(g.x-x,g.z-z);if(d<best){best=d;result=g.w;}}return result;}
  let fullRatio=1,moving=false;
  function tick(ms){
    const dt=Math.min(.20,(ms-(last||ms))/1000);last=ms;
    if(canvas.hidden)return;
    const motion=active && (pressed.size>0 || !!drag);
    if(moving!==motion){
      moving=motion;
      renderer.setPixelRatio(moving&&!feCinema.enabled?Math.min(fullRatio,1,Math.sqrt(480000/(view.clientWidth*view.clientHeight))):fullRatio);
      dirty=true;
    }
    if(active && !dirty && !pressed.size){requestAnimationFrame(tick);return;}
    if(active){
      const f=Number(pressed.has('forward'))-Number(pressed.has('back'));
      const s=Number(pressed.has('right'))-Number(pressed.has('left')), amount=dt*speed/Math.max(1,Math.hypot(f,s));
      x=T.MathUtils.clamp(x+(-Math.sin(yaw)*f+Math.cos(yaw)*s)*amount,-7.85,7.85);
      z=T.MathUtils.clamp(z+(-Math.cos(yaw)*f-Math.sin(yaw)*s)*amount,-28,18);
      const next=closest();
      if(next!==near){near=next;enter.hidden=!near;if(near){enter.href=near.launch;enter.textContent=near.id==='train'?'Board Lightbound':'Enter '+near.name;}}
      camera.position.set(x,floorHeight(x,z)+1.66,z);camera.rotation.set(pitch,yaw,0,'YXZ');
    }else{
      const portrait=camera.aspect<.75;
      camera.position.set(portrait?1.6:3.2,2.28,portrait?-2.6:2.1);
      camera.lookAt(portrait?-2.7:-3.8,portrait?4.4:2.85,-17);
    }
    backdrop.position.copy(camera.position);
    feCinema.finish(T,renderer,scene,'valley');
    renderer.render(scene,camera);dirty=false;
    if(active)requestAnimationFrame(tick);
  }
  function resize(){
    const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;
    fullRatio=feCinema.ratio(renderer,w,h,Math.min(devicePixelRatio,2.5,Math.sqrt(2600000/(w*h)),2560/Math.max(w,h)));
    moving=false;renderer.setPixelRatio(fullRatio);
    renderer.setSize(w,h,false);dirty=true;camera.aspect=w/h;camera.fov=camera.aspect<.75?70:59;camera.updateProjectionMatrix();
    invalidate();
  }
  new ResizeObserver(resize).observe(view);resize();
  canvas.hidden=false;start.hidden=false;status.textContent='Dream gates are ahead. Lightbound is on your right.';
  start.onclick=()=>{reset();active=true;start.hidden=true;walk.hidden=false;view.classList.add('is-walking');last=0;canvas.focus();requestAnimationFrame(tick);status.textContent='Drag to look around. The exhibition is behind you. Approach a gate to enter.';};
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
    if(hit&&hit.distance<8&&hit.uv&&Math.hypot((hit.uv.x*2-1)*1.19,Math.max(0,hit.uv.y*2-1.21)*1.29)<.96)location.assign(hit.object.userData.world.launch);
  });
  window.addEventListener('blur',()=>pressed.clear());
}
