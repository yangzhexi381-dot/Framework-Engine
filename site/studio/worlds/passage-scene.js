import '../../cinema.js?v=4';
import './understory.js?v=1';
import './dream-atlas/harbour.js?v=1';
import {shore,plantShore,timber,seaLevel} from './coastal-bank.js?v=1';
import {passageWater,mirrorPass} from './passage-water.js?v=1';
import * as T from '../../between/vendor/three.module.min.js';
const api=window.fePassage,q=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const route=params.get('route'),names=Object.hasOwn(api.pairs,route)?api.pairs[route]:null;
const direction=params.get('from')==='1'?-1:1,coast=route==='coast';
function main(){
  if(!names)throw new Error('Unknown walking route');
  const source=names[direction>0?0:1],target=names[direction>0?1:0];
  q('route').textContent=coast?'潮汐栈道':'雨夜跨河步桥';
  q('dest').textContent='前往 '+api.endpoints[target].name;
  q('return').href=api.world(source).href;
  const renderer=new T.WebGLRenderer({canvas:q('view'),antialias:true,powerPreference:'high-performance'});
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(67,1,.06,210), light=new T.HemisphereLight(0xe2d8bb,0x424459,2);
  scene.add(light);
  const sun=new T.DirectionalLight(0xffe2ae,2.3);sun.position.set(-8,11,-7);scene.add(sun);
  const length=coast?26:30, half=coast?1.7:1.9;
  const climb=z=>Math.min(1,Math.max(0,z/length))*(coast?2.6:.72);
  const center=z=>coast?1.55*Math.sin(Math.PI*z/length):.46*Math.sin(Math.PI*z/length);
  const tangent=z=>(center(z+.15)-center(z-.15))/.3;
  const cube=new T.BoxGeometry(), color=(c,x={})=>new T.MeshStandardMaterial({color:c,roughness:.79,...x});
  const asphalt=color(coast?0xfff9ef:0x343d50,{roughness:coast?.94:.37}),edge=color(coast?0xc9b292:0x54627b);
  const wear=coast?timber(T):new T.CanvasTexture((()=>{
    const c=document.createElement('canvas');c.width=192;c.height=128;
    const g=c.getContext('2d');g.fillStyle='#c0beae';g.fillRect(0,0,192,128);
    for(let j=0;j<850;j++){
      const x=(j*71)%192,y=(j*111)%128;
      g.fillStyle=j%3?'#dfdbccaa':'#615e5266';g.fillRect(x,y,2+j%7,1+j%3);
    }
    for(let k=0;k<4;k++){g.fillStyle='#68665b8c';g.fillRect(k*48,0,1,128);}
    return c;
  })());wear.colorSpace=T.SRGBColorSpace;
  // The landing grain repeats along the boardwalk.
  wear.wrapS=wear.wrapT=T.RepeatWrapping;
  asphalt.map=wear;asphalt.bumpMap=wear;asphalt.bumpScale=coast?.013:.012;
  if(coast){
    asphalt.onBeforeCompile=s=>{
      s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        float row=mod(floor(instanceMatrix[3].z*(38./26.)),4.);
        vMapUv.y=(vMapUv.y+row)*.25;
        vBumpMapUv=vMapUv;`);
    };
  }else{
    // Broken specular pools around the five real pairs of rail lights.
    // The half-vector follows the eye in both directions across the bridge.
    asphalt.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 deck;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        deck=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`);
      shader.fragmentShader='varying vec3 deck;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eye=normalize(cameraPosition-deck);
        float grain=texture2D(map,vMapUv).r;
        for(int j=0;j<5;j++){
          float z=4.8+5.*float(j);
          float cx=.46*sin(3.141593*z/30.);
          vec3 ray=vec3(cx+sign(deck.x-cx)*1.83,1.33+.024*z,z)-deck;
          vec3 halfRay=normalize(eye+normalize(ray));
          float glint=pow(max(0.,halfRay.y),95.+grain*90.);
          vec3 tint=(j==0||j==4)?vec3(1.,.56,.19):vec3(.36,.60,1.);
          outgoingLight+=tint*(.17+glint*2.4)*grain/(1.+dot(ray,ray));
        }
        #include <opaque_fragment>`);
    };
  }
  const rail=color(coast?0x5e5543:0x25334c,{metalness:.34});
  const lampWarm=color(0xf7d493,{emissive:0xffb558,emissiveIntensity:1.1});
  const lampCool=color(0xa4ccfa,{emissive:0x598bf4,emissiveIntensity:1.25});
  const walls=[0x4c506d,0x586081,0x846d6a,0x667d9a,0x554860].map(x=>color(x));
  let seed=701;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const batches=new Map(),d=new T.Object3D();
  function box(m,x,y,z,w,h,b,rx=0,ry=0,rz=0){
    if(!batches.has(m))batches.set(m,[]);
    d.position.set(x,y,z);d.scale.set(w,h,b);d.rotation.set(rx,ry,rz);d.updateMatrix();
    batches.get(m).push(d.matrix.clone());
  }
  const low=(navigator.deviceMemory||8)<=4&&!feCinema.enabled;
  const waves=window.atlasHarbour.waveMap(T,low),time={value:0};
  const terrain=coast?shore(T,center):null;
  if(coast){
    // Fixed sun, deck and rails. Bake the shadow once even when the eye moves.
    sun.target.position.set(0,1,13);
    sun.position.set(-10,7,42);scene.add(sun.target);sun.castShadow=true;
    const px=low?1024:2048;
    sun.shadow.mapSize.set(px,px);
    Object.assign(sun.shadow.camera,{left:-11,right:11,top:9,bottom:-9,near:1,far:62});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias=-.00018;sun.shadow.normalBias=.014;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
    renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  }
  const steps=coast?38:42,slope=-Math.atan2(climb(length),length);
  for(let j=0;j<steps;j++){
    const z=(j+.5)/steps*length,H=climb(z);
    const tilt=tangent(z),angle=Math.atan(tilt),x0=center(z);
    box(asphalt,x0,H-.13,z,half*2,.25,length/steps+.03,slope,angle);
    for(const x of [-half,half]){
      box(edge,x+x0,H-.034,z,.20,.23,length/steps+.01,slope,angle);
      if(j%3===0)box(j<steps*.52?lampWarm:lampCool,x*.96+x0,H+.103,z,.06,.034,.27,slope);
    }
  }
  for(const s of [-1,1]){
    const x=s*(half+.04);
    for(let z=.35;z<length;z+=1.71){
      box(rail,x+center(z),climb(z)+.53,z,.085,1.13,.085);
      const next=Math.min(z+1.71,length);
      const zz=(z+next)/2,run=next-z,dx=center(next)-center(z);
      for(const y of [.46,1.03])box(rail,x+(center(next)+center(z))/2,climb(zz)+y,zz,.07,.055,Math.hypot(run,dx)+.03,slope,Math.atan2(dx,run));
      if(coast){
        const post=x+center(z),y=climb(z);
        box(rail,post,y+.105,z,.138,.116,.138);
        box(rail,post,y+1.108,z,.124,.033,.124);
        const bottom=terrain.height(post,z)-.3;
        box(rail,post,(bottom+y)*.5,z,.196,y-bottom,.196);
        box(rail,post,seaLevel+.03,z,.219,.27,.219);
        box(edge,post,y-.243,z,.36,.25,.35);
        if(s<0)box(rail,center(z),y-.31,z,3.84,.19,.19);
      }
    }
  }
  if(coast){
    camera.layers.enable(1);
    plantShore(T,scene,terrain,window.feUnderstory,center,time,waves,low);
  }else{
    const metal=color(0x495361,{metalness:.44,roughness:.58});
    function brace(x,ya,za,yb,zb,width=.085){
      const dx=center(zb)-center(za),dy=yb-ya,dz=zb-za;
      if(!batches.has(metal))batches.set(metal,[]);
      d.position.set(x+(center(za)+center(zb))*.5,(ya+yb)*.5,(za+zb)*.5);
      d.scale.set(width,Math.hypot(dx,dy,dz),width*1.22);
      d.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx,dy,dz).normalize());
      d.updateMatrix();batches.get(metal).push(d.matrix.clone());
    }
    for(let j=0;j<5;j++){
      const z=4.8+j*5,H=climb(z),h=2.9+1.2*Math.sin(j*Math.PI/4);
      for(const side of [-1,1]){
        const x=side*(half+.14),X=x+center(z);
        box(rail,X,H+(h-.68)*.5,z,.15,h+.68,.18);
        box(metal,X,H-.08,z,.27,.10,.34);
        box(metal,X,H+h-.17,z,.24,.31,.26);
        box(rail,X-side*.07,H+1.35,z,.255,.16,.19);
        box(j===0||j===4?lampWarm:lampCool,X-side*.21,H+1.33,z,.021,.062,.105);
        const za=z+(j===4?-.96:.96);
        brace(x,H+h-.79,z,H+.92,za,.075);
      }
      box(rail,center(z),H+h,z,half*2+.43,.15,.16);
    }
  }
  const bank=new T.WebGLRenderTarget(1,1);
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sunDirection=new T.Vector3(coast?-.31:-.49,coast?.15:.21,coast?.9:-.84).normalize();
  const daylight=coast?1:.34;
  const water=passageWater(T,{bank,waves,terrain,sunDirection,daylight,time,length});
  scene.add(water);
  if(coast){
    // Pair low, distant rooflines with the land instead of standing isolated
    // cuboids against the far water, keeping the sunset silhouette open.
    const renderRoof=color(0x8c674e),plaster=color(0xae9880);
    for(const [x,z,w,h] of [[-24,35,3.4,1.6],[-29,41,4.5,2],[-35,43,3.8,1.9],[-39,49,4.2,2.1],[-43,52,3.6,1.6],[22,60,4.2,1.8],[25,64,4,1.6]]){
      const y=terrain.height(x,z)-.3;
      if(y<water.position.y)continue;
      box(plaster,x,y+h*.39,z,w,h,2.8);
      box(renderRoof,x,y+h*.94,z,w+.25,.11,3.14,.018);
    }
  }else{
    const bankStone=color(0x323b49),bankCap=color(0x555c66),headhouse=color(0x394452);
    const windows=[color(0xb5a57b,{emissive:0x785528,emissiveIntensity:.72}),color(0x7591ad,{emissive:0x405877,emissiveIntensity:.59})];
    for(const side of [-1,1]){
      const x=side*32;
      box(bankStone,x,-1.94,12,41,.66,133);
      box(bankCap,side*11.72,-1.54,12,.68,.24,132.6);
      box(bankStone,side*13.05,-1.56,12,.89,.26,132.6);
      // A few old quay lamps, smaller and warmer than the bridge hardware.
      for(let j=0;j<16;j++){
        const z=-46+j*7.75+rand()*1.4, u=side*12.7;
        box(rail,u,-.56,z,.072,1.72,.072);
        box(windows[0],u,.34,z,.123,.081,.11);
      }
    }
    for(let j=0;j<60;j++){
      const side=j%2===0?-1:1,depth=rand()*38;
      const x=side*(15+depth),z=rand()*116-46;
      const near=depth<17,h=(near?1.55:4.1)+rand()*(near?5.7:13.9),w=rand()*4+2.5,d=2.6+rand()*4.2;
      const shell=walls[j%walls.length], y=-1.54;
      box(shell,x,y+h*.5,z,w,h,d);
      box(headhouse,x+.13*w,y+h+.28,z-.2,w*.44,.56,d*.57);
      if(near)box(bankStone,x,y+h-.18,z,w+.22,.19,d+.2);
      for(let band=1.1;band<h-.55;band+=1.18){
        // The two end elevations are seen on approach, and in the water.
        for(let col=0;col<Math.floor(w/.92);col++){
          const v=Math.sin(j*716+band*119+col*13.73);
          if(v>.62)box(windows[v>.92?0:1],x-w*.5+.48+col*.92,y+band,z+(z<15?1:-1)*(d*.5+.016),.36,.26,.022);
        }
        for(let col=0;col<Math.floor(d/.85);col++){
          const v=rand();
          if(v<.75)continue;
          const zz=z-d*.5+.45+col*.85;
          box(windows[v>.9?0:1],x-side*(w*.5+.016),y+band,zz,.022,.26,.35);
        }
      }
    }
  }
  // A small roofed landing and lamps define the far end from either direction.
  for(const z of [.78,length-.8]){
    const y=climb(z),x=center(z);
    for(const s of [-1,1]){
      box(rail,x+s*(half+.12),y+1.39,z,.11,2.9,.13);
      box(z<length/2?lampWarm:lampCool,x+s*(half-.09),y+2.08,z,.24,.18,.21);
    }
    box(coast?edge:rail,x,y+2.89,z,half*2+.42,.15,.8);
  }
  for(const [m,rows] of batches){
    const mesh=new T.InstancedMesh(cube,m,rows.length);rows.forEach((x,i)=>mesh.setMatrixAt(i,x));
    mesh.computeBoundingSphere();
    if(coast){
      mesh.castShadow=m===rail||m===edge;
      mesh.receiveShadow=m===asphalt||m===rail||m===edge;
    }
    scene.add(mesh);
  }
  const skyUniforms={
    nearTint:{value:new T.Color()},farTint:{value:new T.Color()},
    sunDirection:{value:sunDirection},
    daylight:{value:daylight}, drift:{value:0}
  };
  const sky=new T.Mesh(new T.SphereGeometry(125,32,20),new T.ShaderMaterial({
    uniforms:skyUniforms,side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec3 ray;
      uniform vec3 nearTint,farTint,sunDirection;
      uniform float daylight,drift;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 f=fract(p),i=floor(p),u=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1.,0.)),u.x),mix(h(i+vec2(0.,1.)),h(i+1.),u.x),u.y);}
      void main(){
        vec3 d=normalize(ray);
        vec3 col=mix(nearTint,farTint,smoothstep(-.02,.67,d.y));
        float s=max(0.,dot(d,sunDirection));
        col+=vec3(.39,.19,.064)*pow(s,22.)*daylight;
        col+=vec3(1.,.72,.29)*smoothstep(.99916,.99955,s)*daylight;
        vec2 p=d.xz/(.22+max(d.y,0.))*4.;
        float cloud=.64*n(p+vec2(drift,.1*drift))+.24*n(p*2.1+6.+vec2(drift*.63,0.))+.12*n(p*5.7);
        float sheet=smoothstep(.51,.73,cloud)*smoothstep(-.07,.085,d.y)*(1.-smoothstep(.59,.84,d.y));
        col=mix(col,nearTint*1.18+vec3(.09,.06,.043),sheet*.38);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));sky.renderOrder=-100;scene.add(sky);
  const reflect=mirrorPass(T,renderer,scene,water,bank,sky,feCinema.enabled?1280:low?512:896);
  scene.background=new T.Color();
  scene.fog=new T.Fog(new T.Color(),coast?24:17,coast?110:85);
  const first=new T.Color(coast?0xf0d2a1:0x433f67),last=new T.Color(coast?0x9db9ab:0x172e56),skylight=new T.Color(0xd8e4ef),zenith=new T.Color(coast?0x648db9:0x0e1b3c);
  const keys=new Set();let pos=direction>0?1.05:length-1.05,px=0,yaw=direction>0?Math.PI:0,pitch=0,drag=null,held=0,done=false,prev=performance.now();
  let tap=0,tapSign=1;
  const prevCloud=performance.now();
  function size(){
    const w=innerWidth,h=innerHeight;
    renderer.setPixelRatio(feCinema.ratio(renderer,w,h,Math.min(devicePixelRatio||1,1.8,Math.sqrt(1450000/(w*h)))));
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  addEventListener('resize',size);size();
  const allowed=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
  addEventListener('keydown',e=>{if(allowed.has(e.code)){e.preventDefault();keys.add(e.code);}});
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>{keys.clear();held=0;drag=null;});
  const canvas=q('view');
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];});
  canvas.addEventListener('pointermove',e=>{
    if(!drag)return;yaw-=(e.clientX-drag[0])*.005;pitch=T.MathUtils.clamp(pitch-(e.clientY-drag[1])*.004,-1.1,1.1);drag=[e.clientX,e.clientY];
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>drag=null);
  for(const [id,sign] of [['move',1],['back',-1]]){
    const pad=q(id);
    pad.addEventListener('pointerdown',e=>{pad.setPointerCapture(e.pointerId);held=sign;});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(event,()=>{if(held===sign)held=0;});
    pad.addEventListener('click',e=>{if(e.detail===0){tap=.27;tapSign=sign;}});
    pad.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();held=sign;}});
    pad.addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='Enter')held=0;});
  }
  function travel(id){done=true;document.body.dataset.arriving=id;location.assign(api.world(id).href);}
  function draw(ms){
    if(done)return;
    const dt=Math.min(.07,(ms-prev)/1000);prev=ms;
    tap=Math.max(0,tap-dt);
    const forward=held||(tap>0?tapSign:Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown')));
    const side=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
    pos+=forward*direction*dt*3.15;
    px=T.MathUtils.clamp(px-side*dt*direction*2.35,-half+.32,half-.32);
    if(pos<.15||pos>length-.15){travel(names[pos<.15?0:1]);return;}
    scene.background.copy(first).lerp(last,pos/length);
    scene.fog.color.copy(scene.background);
    sun.intensity=(coast?2.5:1.27)-(coast?.66:.48)*(pos/length);
    light.color.copy(scene.background).lerp(skylight,.44);
    skyUniforms.drift.value=calm?0:(ms-prevCloud)*.000012;
    skyUniforms.nearTint.value.copy(scene.background);
    skyUniforms.farTint.value.copy(scene.background).lerp(zenith,.76);
    camera.position.set(px+center(pos),climb(pos)+1.68,pos);
    camera.rotation.set(pitch,yaw+Math.atan(tangent(pos)),0,'YXZ');sky.position.copy(camera.position);
    const walking=!!(forward||side);
    if(document.body.hasAttribute('data-walking')!==walking){
      document.body.toggleAttribute('data-walking',walking);
    }
    time.value=calm?0:(ms-prevCloud)*.001;
    feCinema.finish(T,renderer,scene,route,size);
    reflect(camera);
    renderer.render(scene,camera);requestAnimationFrame(draw);
  }
  document.body.dataset.passageReady='true';requestAnimationFrame(draw);
}
try{main();}catch(error){
  q('hint').textContent='此设备暂时无法绘制三维步道。';q('move').hidden=true;q('back').hidden=true;q('backup').hidden=false;
  q('return').href=names?api.world(names[direction>0?0:1]).href:'../';
  console.warn(error);
}
