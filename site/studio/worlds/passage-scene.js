import '../../cinema.js?v=1';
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
  const asphalt=color(coast?0xc6a579:0x343d50,{roughness:coast?.94:.37}),edge=color(coast?0xc9b292:0x54627b);
  const wear=new T.CanvasTexture((()=>{
    const c=document.createElement('canvas');c.width=192;c.height=128;
    const g=c.getContext('2d');g.fillStyle='#c0beae';g.fillRect(0,0,192,128);
    for(let j=0;j<850;j++){
      const x=(j*71)%192,y=(j*111)%128;
      g.fillStyle=j%3?'#dfdbccaa':'#615e5266';g.fillRect(x,y,2+j%7,1+j%3);
    }
    for(let k=0;k<4;k++){g.fillStyle='#68665b8c';g.fillRect(k*48,0,1,128);}
    return c;
  })());wear.colorSpace=T.SRGBColorSpace;
  asphalt.map=wear;asphalt.bumpMap=wear;asphalt.bumpScale=coast?.035:.012;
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
      if(coast)for(let j=0;j<3;j++)box(edge,s*(half+.54+j*.28)+center(z),climb(z)-.15-j*.26,z,.32,.24,1.64,slope,Math.atan(tangent(z)));
    }
  }
  if(coast){
    // The land falls away under the elevated steps. Joints in the rock sheets
    // build real shadows and leave open windows onto both arms of the coast.
    const sand=color(0xa79770),hillGeometry=new T.PlaneGeometry(43,83,42,74);
    for(const side of [-1,1]){
      const ground=hillGeometry.clone();ground.rotateX(-Math.PI/2);
      const pos=ground.attributes.position,colors=[],sandColor=new T.Color(0xc7b28b),green=new T.Color(0x7a8256);
      for(let k=0;k<pos.count;k++){
        const x=pos.getX(k)+side*24.5,z=pos.getZ(k)+18;
        const ridge=(Math.sin(x*.17+z*.07)+Math.sin(z*.24-x*.12)*.53+Math.cos(x*.49+z*.57)*.13);
        const edgeFall=Math.max(0,Math.min(1,(Math.abs(x)-2.5)/14));
        pos.setXYZ(k,x,-1.5+ridge*3.85*edgeFall+2.1*Math.sin(z*.072)*edgeFall,z);
        const c=sandColor.clone().lerp(green,Math.max(0,Math.min(1,.55+ridge*.3)));
        colors.push(c.r,c.g,c.b);
      }
      ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));ground.computeVertexNormals();
      const surface=sand.clone();surface.color.set(0xffffff);surface.vertexColors=true;scene.add(new T.Mesh(ground,surface));
    }
    const shrubs=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),color(0xffffff),44);
    for(let j=0;j<44;j++){
      const z=rand()*35-4,side=j%2?1:-1,x=center(z)+side*(2.3+rand()*4.2),r=.17+rand()*.66;
      d.position.set(x,-.88+rand()*.62,z);d.scale.set(r,r*.68,r*.8);d.rotation.set(rand()*.2,rand()*3,0);d.updateMatrix();
      shrubs.setMatrixAt(j,d.matrix);shrubs.setColorAt(j,new T.Color([0x68774a,0x7b8b5a,0xb2975d,0x839363][j%4]));
    }
    shrubs.computeBoundingSphere();scene.add(shrubs);
  }else{
    for(let j=0;j<5;j++){
      const z=4.8+j*5,H=climb(z),h=2.9+1.2*Math.sin(j*Math.PI/4);
      for(const s of [-1,1]){
        box(rail,s*(half+.14)+center(z),H+h*.5,z,.15,h,.18);
        box(j<2?lampWarm:lampCool,s*(half-.11)+center(z),H+1.34,z,.24,.105,.12);
        box(edge,s*(half+.1)+center(z),H+h*.79,z+1.05,.064,2.22,.065,.54);
      }
      box(rail,center(z),H+h,z,half*2+.43,.15,.16);
    }
  }
  // Reflect the actual bridge and skyline; the shallow bed is sampled along
  // the refracted ray. Only the surface ripples when the viewpoint is still.
  const bank=new T.WebGLRenderTarget(1,1),mirror=camera.clone();
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const water=new T.Mesh(new T.PlaneGeometry(260,220),new T.ShaderMaterial({
    uniforms:{bank:{value:bank.texture},time:{value:0},bed:{value:wear},
      tint:{value:new T.Color(coast?0x457f81:0x1f355f)}},
    vertexShader:`varying vec3 wp; varying vec4 clip;
      void main(){wp=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=clip=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader:`uniform sampler2D bank,bed;uniform float time;uniform vec3 tint;
      varying vec3 wp;varying vec4 clip;
      void main(){
        vec3 v=normalize(cameraPosition-wp);
        vec2 ripple=vec2(sin(dot(wp.xz,vec2(2.4,3.9))+time),cos(wp.z*6.-time*.7+sin(wp.x*.85)));
        ripple+=.46*sin(wp.zx*vec2(21.,15.)+time*1.4);
        vec3 n=normalize(vec3(.035*ripple.x,1.,.051*ripple.y));
        vec3 r=refract(-v,n,.751);
        vec3 below=tint*(.73+.42*texture2D(bed,(wp.xz+r.xz/max(.1,-r.y))*.14).r);
        vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
        vec3 sky=texture2D(bank,clamp(uv+ripple*vec2(.003,.012),.002,.998)).rgb;
        float edge=pow(1.-clamp(dot(v,n),0.,1.),5.);
        gl_FragColor=vec4(mix(below,sky,.23+.62*edge),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  let previous='',lastMirror=0;
  function reflect(ms){
    if(!calm)water.material.uniforms.time.value=ms*.00072;
    const pose=[pos,px,yaw,pitch,camera.aspect].join('/');
    if(previous===pose)return;
    if(previous&&held&&!drag&&!feCinema.enabled&&ms-lastMirror<115)return;
    lastMirror=ms;
    previous=pose;
    const limit=feCinema.enabled?1280:320;
    bank.setSize(Math.round(limit*Math.min(1,camera.aspect)),Math.round(limit*Math.min(1,1/camera.aspect)));
    mirror.copy(camera);mirror.position.y=2*water.position.y-camera.position.y;
    mirror.rotation.x=-camera.rotation.x;
    const saved=renderer.getRenderTarget();
    water.visible=false;
    try{sky.position.copy(mirror.position);renderer.setRenderTarget(bank);renderer.render(scene,mirror)}
    finally{renderer.setRenderTarget(saved);sky.position.copy(camera.position);water.visible=true}
  }
  water.rotation.x=-Math.PI/2;water.position.set(0,-2.1,length*.5);scene.add(water);
  for(let j=0;j<(coast?23:66);j++){
    const s=j%2===0?-1:1;
    const x=s*((coast?17:13)+rand()*65),z=rand()*112-37;
    const h=coast?.75+rand()*3.8:1.8+rand()*21, w=rand()*4+2, depth=2+rand()*4;
    box(walls[j%walls.length],x,h*.5-1.4,z,w,h,depth);
    if(!coast)for(let band=.4;band<h-1;band+=1.9){
      const y=band-1.15,m=rand()>.55?lampWarm:lampCool;
      for(const sign of [-1,1]){
        box(m,x,y,z+sign*(depth*.5+.012),w*.64,.19,.024);
        box(m,x+sign*(w*.5+.013),y,z,.026,.17,depth*.55);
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
    mesh.computeBoundingSphere();scene.add(mesh);
  }
  const skyUniforms={
    nearTint:{value:new T.Color()},farTint:{value:new T.Color()},
    sunDirection:{value:new T.Vector3(coast?-.31:-.49,coast?.15:.21,coast?.9:-.84).normalize()},
    daylight:{value:coast?1:.34}
  };
  const sky=new T.Mesh(new T.SphereGeometry(125,32,20),new T.ShaderMaterial({
    uniforms:skyUniforms,side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec3 ray;
      uniform vec3 nearTint,farTint,sunDirection;
      uniform float daylight;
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
        float cloud=.64*n(p)+.24*n(p*2.1+6.)+.12*n(p*5.7);
        float sheet=smoothstep(.51,.73,cloud)*smoothstep(-.07,.085,d.y)*(1.-smoothstep(.59,.84,d.y));
        col=mix(col,nearTint*1.18+vec3(.09,.06,.043),sheet*.38);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));sky.renderOrder=-100;scene.add(sky);
  scene.background=new T.Color();
  scene.fog=new T.Fog(new T.Color(),coast?24:17,coast?110:85);
  const first=new T.Color(coast?0xf0d2a1:0x433f67),last=new T.Color(coast?0x9db9ab:0x172e56),skylight=new T.Color(0xd8e4ef),zenith=new T.Color(coast?0x648db9:0x0e1b3c);
  const keys=new Set();let pos=direction>0?1.05:length-1.05,px=0,yaw=direction>0?Math.PI:0,pitch=0,drag=null,held=0,done=false,prev=performance.now();
  let tap=0,tapSign=1;
  function size(moving=false){
    const w=innerWidth,h=innerHeight;
    renderer.setPixelRatio(feCinema.ratio(renderer,w,h,Math.min(devicePixelRatio||1,1.8,Math.sqrt((moving===true?420000:1450000)/(w*h))),moving===true));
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
    skyUniforms.nearTint.value.copy(scene.background);
    skyUniforms.farTint.value.copy(scene.background).lerp(zenith,.76);
    camera.position.set(px+center(pos),climb(pos)+1.68,pos);
    camera.rotation.set(pitch,yaw+Math.atan(tangent(pos)),0,'YXZ');sky.position.copy(camera.position);
    const walking=!!(forward||side);
    if(document.body.hasAttribute('data-walking')!==walking){
      document.body.toggleAttribute('data-walking',walking);
      if(!feCinema.enabled)size(walking);
    }
    feCinema.finish(T,renderer,scene,route,size);reflect(ms);renderer.render(scene,camera);requestAnimationFrame(draw);
  }
  document.body.dataset.passageReady='true';requestAnimationFrame(draw);
}
try{main();}catch(error){
  q('hint').textContent='此设备暂时无法绘制三维步道。';q('move').hidden=true;q('back').hidden=true;q('backup').hidden=false;
  q('return').href=names?api.world(names[direction>0?0:1]).href:'../';
  console.warn(error);
}
