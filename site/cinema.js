// Shared by module scenes and by the hosted, self-contained Three builds.
// Auto follows measured frame time, independent of keyboard, pointer or touch input.
(()=>{
  'use strict';
  const key='fe.cinema.uhd';
  let enabled=false;
  try{enabled=localStorage.getItem(key)==='on'}catch{}
  let query=new URLSearchParams(location.search);
  try{if(window.parent!==window&&!query.has('quality'))query=new URLSearchParams(parent.location.search)}catch{}
  if(query.has('quality'))enabled=query.get('quality')==='4k';
  // A link opts into UHD for this tab. The portal button also saves it
  // across visits. Do not persist transient frame-rate reductions.
  try{
    if(query.has('quality'))sessionStorage.setItem(key,enabled?'on':'off');
    else if(sessionStorage.getItem(key)!==null)enabled=sessionStorage.getItem(key)==='on';
  }catch{}
  const contexts=new WeakMap();
  function fit(w,h,limit=3840){
    return Math.min(Math.min(3840,limit)/Math.max(w,h,1),2160/Math.max(1,Math.min(w,h)));
  }
  function context(renderer){
    if(!contexts.has(renderer)){
      const gl=renderer.getContext(),vp=gl.getParameter(gl.MAX_VIEWPORT_DIMS);
      const limit=Math.min(...vp,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),renderer.capabilities.maxTextureSize);
      const info=gl.getExtension('WEBGL_debug_renderer_info');
      const soft=info&&/swiftshader|llvmpipe|softpipe|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
      contexts.set(renderer,{limit,soft,scale:1,slow:0,fast:0,seen:new WeakMap(),maps:new WeakSet()});
    }
    return contexts.get(renderer);
  }
  function ratio(renderer,w,h,base,low=false,landing,sceneUhd=false){
    const ctx=context(renderer),peak=fit(w,h,ctx.limit);
    // A native 4K viewport can also reach the limit in Auto. Only an
    // explicit UHD request should bypass the arrival and frame-time caps.
    ctx.sceneUhd=sceneUhd;
    const locked=enabled||sceneUhd;
    let full=locked?peak:Math.min(peak,base);
    if(!locked&&!ctx.soft&&!low&&base>=1&&base<peak){
      const budget=(navigator.deviceMemory||8)<=4?2700000:6000000;
      full=Math.min(peak,Math.max(base,Math.min(devicePixelRatio||1,Math.sqrt(budget/(w*h)))));
    }
    if(landing&&!locked)full=landing.cap(full,w,h);
    // Attachment formats use the nominal resolution. Reducing the buffer
    // under load must never promote it to a more expensive sample count.
    ctx.nominalPixels=Math.floor(w*full)*Math.floor(h*full);
    if(locked||ctx.soft)return full;
    return full*(low||base<1?Math.max(.8,ctx.scale):ctx.scale);
  }
  // Periodic mineral grain. RG encodes signed height gradients, B roughness,
  // A cavity visibility. Mips remove high frequencies as footprints grow.
  function surface(T,n){
    const bytes=new Uint8Array(n*n*4),height=new Uint8Array(n*n);
    let state=0x735fab;
    for(let i=0;i<height.length;i++){
      state=Math.imul(1664525,state)+1013904223|0;
      height[i]=state>>>24;
    }
    // Periodic value noise. The same height field drives long mineral
    // variations, micro slopes and cavities across tile boundaries.
    const field=new Uint8Array(n*n);
    function grain(x,y,period){
      const mask=n-1,u=x&(period-1),v=y&(period-1);
      const left=x-u,right=(left+period)&mask;
      const top=(y-v)*n,bottom=((y-v+period)&mask)*n;
      const a=height[top+left]*(period-u)+height[top+right]*u;
      const b=height[bottom+left]*(period-u)+height[bottom+right]*u;
      return (a*(period-v)+b*v)/(period*period);
    }
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=y*n+x;
      field[i]=height[i]*.48+grain(x,y,4)*.24+grain(x,y,16)*.16+grain(x,y,64)*.12;
    }
    height.set(field);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=y*n+x,k=i*4;
      const a=height[y*n+(x+1)%n],b=height[y*n+(x+n-1)%n];
      const c=height[(i+n)%height.length],d=height[(i+height.length-n)%height.length];
      bytes[k]=128+Math.round((a-b)*.8);bytes[k+1]=128+Math.round((c-d)*.8);
      bytes[k+2]=(height[i]*4+a+b+c+d)>>3;
      bytes[k+3]=255-Math.max(0,((a+b+c+d)>>2)-height[i]);
    }
    const texture=new T.DataTexture(bytes,n,n);
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;
    texture.magFilter=T.LinearFilter;texture.anisotropy=n>=1024?4:2;texture.needsUpdate=true;
    return texture;
  }
  function adapt(ctx,now){
    const elapsed=now-ctx.previous;ctx.previous=now;
    if(!(elapsed>0&&elapsed<180)){ctx.fast=ctx.slow=0;return false}
    ctx.slow=elapsed>38?ctx.slow+1:Math.max(0,ctx.slow-2);
    ctx.fast=elapsed<21?ctx.fast+1:Math.max(0,ctx.fast-4);
    const old=ctx.scale;
    if(ctx.slow>=36||ctx.fast>=150){
      ctx.scale=Math.min(1,Math.max(.7,old+(ctx.slow>=36?-.15:.1)));
      ctx.slow=ctx.fast=0;
    }
    return old!==ctx.scale;
  }
  // A local volume in the window light or the theatre followspot. No
  // independent render loop. Depth tests keep the dust behind solid props.
  function motes(T,scene,id){
    if(!['school','theatre','connected'].includes(id)||scene.getObjectByName('feWindowDust'))return;
    const school=id==='school',positions=[];
    let state=419;
    const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
    for(let i=0;i<180;i++){
      const y=1+rand()*2.06;
      positions.push(school?-5.7+(3.2-y)*1.6+rand()*1.9:(rand()-.5)*3.7,
        y,school?rand()*9-4.5:-6-rand()*4);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    const material=new T.ShaderMaterial({
      uniforms:{clock:{value:0},pixels:{value:1}},
      depthWrite:false,transparent:true,blending:T.AdditiveBlending,
      vertexShader:`
        uniform float clock,pixels;
        varying float light;
        void main(){
          float phase=position.x*7.3+position.z*3.1;
          vec3 p=position+.09*vec3(sin(clock+phase),cos(.63*clock+phase),sin(phase+.5*clock));
          vec4 v=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*v;
          gl_PointSize=clamp(pixels*.009/max(.6,-v.z),1.,10.);
          light=(.27+.21*sin(.84*clock+phase))*smoothstep(.6,1.6,-v.z);
        }`,
      fragmentShader:`
        varying float light;
        void main(){
          float r=length(gl_PointCoord-.5);
          gl_FragColor=vec4(1.,.83,.51,light*(1.-smoothstep(.03,.5,r)));
        }`
    });
    const dust=new T.Points(geometry,material);
    dust.name='feWindowDust';
    const calm=matchMedia('(prefers-reduced-motion: reduce)');
    dust.onBeforeRender=r=>{
      material.uniforms.pixels.value=r.domElement.height;
      material.uniforms.clock.value=calm.matches?0:performance.now()*.00034;
    };
    scene.add(dust);
  }
  function finish(T,renderer,scene,id,resize){
    const ctx=context(renderer);
    if(resize&&!enabled&&!ctx.sceneUhd&&!ctx.soft&&adapt(ctx,performance.now()))resize();
    const profile=id+(enabled?"-uhd":"-auto");
    if(ctx.seen.get(scene)===profile)return;
    ctx.seen.set(scene,profile);
    if(!query.has("art")&&!query.has("classic"))motes(T,scene,id);
    const rich=enabled||(!ctx.soft&&(navigator.deviceMemory||8)>4);
    const amount=({night:.48,city:.58,train:.46,school:.62,stairs:.55,fields:.74,between:.88,connected:.64})[id]??.7;
    // CPU rasterizers use authored maps in Auto. Avoid the additional texture
    // fetches on these devices unless the viewer explicitly selects UHD.
    const materials=new Set();
    // Borrow the active world's fill colours. Keep authored probe reflections.
    let fill;
    scene.traverse(o=>{if(o.isHemisphereLight&&!fill)fill=o});
    const sky=fill?.color??scene.fog?.color??new T.Color(0xcbd6e2);
    const floor=fill?.groundColor??new T.Color(0x75695c);
    scene.traverse(o=>{
      if(o.isDirectionalLight&&o.castShadow&&!o.shadow.map&&rich){
        const size=Math.min(ctx.limit,Math.max(o.shadow.mapSize.x,2048));
        o.shadow.mapSize.set(size,size);o.shadow.radius=1.6;
      }
      if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);
    });
    for(const m of materials){
      if(!m)continue;
      for(const map of [m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.aoMap,m.bumpMap]){
        if(!map?.isTexture||map.isRenderTargetTexture||!map.generateMipmaps||map.isVideoTexture)continue;
        const samples=Math.min(renderer.capabilities.getMaxAnisotropy(),rich?8:4);
        if(map.anisotropy<samples){map.anisotropy=samples;map.needsUpdate=true}
      }
      if((ctx.soft&&!enabled)||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial)||m.wireframe||m.alphaMap||
        m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||ctx.maps.has(m))continue;
      const glass=m.transparent&&m.opacity<.85&&!m.map;
      if(m.transparent&&!glass)continue;
      ctx.maps.add(m);
      ctx.grain??=surface(T,rich&&ctx.limit>=2048?2048:512);
      const reflective=!m.envMap&&!scene.environment&&(glass||m.metalness>.24||m.roughness<.42);
      // Keep polished panes clean. Suppress extra relief on authored finishes.
      const relief=glass?0:(m.normalMap||m.bumpMap)?0.12:m.map?0.45:1;
      m.customProgramCacheKey=()=> 'fe-surface-4-'+Number(reflective)+'-'+Number(glass);
      m.onBeforeCompile=shader=>{
        shader.uniforms.feStrength={value:amount};
        shader.uniforms.feSky={value:sky};
        shader.uniforms.feFloor={value:floor};
        shader.fragmentShader='uniform float feStrength; uniform vec3 feSky,feFloor;\n'+shader.fragmentShader;
        if(!glass){
          shader.uniforms.feGrain={value:ctx.grain};
          shader.uniforms.feRelief={value:relief};
          // Object coordinates travel with props. Account for nonuniform scales
          // without baking camera, instance or world rotation into the texture.
          const vars='varying vec3 fePos,feAxis;\n';
          shader.vertexShader=vars+shader.vertexShader.replace('#include <project_vertex>',`
            #include <project_vertex>
            mat3 feBasis=mat3(modelMatrix);
            #ifdef USE_INSTANCING
              feBasis=feBasis*mat3(instanceMatrix);
            #endif
            #ifdef USE_BATCHING
              feBasis=feBasis*mat3(batchingMatrix);
            #endif
            vec3 feScale=max(vec3(.00001),vec3(length(feBasis[0]),length(feBasis[1]),length(feBasis[2])));
            fePos=position*feScale;
            feAxis=normalize(normal/feScale);`);
          shader.fragmentShader=vars+'uniform sampler2D feGrain; uniform float feRelief;\n'+shader.fragmentShader
            .replace('#include <color_fragment>',`
              #include <color_fragment>
              vec3 feW=feAxis*feAxis;
              feW*=feW;
              feW/=max(dot(feW,vec3(1.)),.00001);
              vec3 feP=fePos*.085;
              vec4 feX=texture2D(feGrain,feP.yz+vec2(.27,.63));
              vec4 feY=texture2D(feGrain,feP.xz);
              vec4 feZ=texture2D(feGrain,feP.xy+vec2(.71,.19));
              vec4 feStone=feW.x*feX+feW.y*feY+feW.z*feZ;
              float feDetail=feStrength*feRelief;
              diffuseColor.rgb*=1.+feDetail*((feStone.b-.5)*.38-(1.-feStone.a)*.30);`)
            .replace('#include <roughnessmap_fragment>',`
              #include <roughnessmap_fragment>
              #ifndef USE_ROUGHNESSMAP
                roughnessFactor=clamp(roughnessFactor+feDetail*(feStone.b-.5)*.32,.045,1.);
              #endif`)
            .replace('#include <normal_fragment_maps>',`
              #include <normal_fragment_maps>
              // Transform local height slopes into a view-space surface gradient.
              vec3 feG=vec3(0.,feX.rg-.5)*feW.x+vec3(feY.r-.5,0.,feY.g-.5)*feW.y
                        +vec3(feZ.rg-.5,0.)*feW.z;
              vec3 feDx=dFdx(-vViewPosition),feDy=dFdy(-vViewPosition);
              vec3 feR=cross(feDy,normal),feS=cross(normal,feDx);
              float feDet=dot(feDx,feR);
              vec3 feGrad=(feR*dot(feG,dFdx(fePos))+feS*dot(feG,dFdy(fePos)))
                          *sign(feDet)/max(abs(feDet),1.e-10);
              normal=normalize(normal-feGrad*(.22*feDetail/max(1.,length(feGrad))));`);
        }
        if(reflective)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 feView=normalize(vViewPosition);
          vec3 feRay=inverseTransformDirection(reflect(-feView,normal),viewMatrix);
          float feEdge=pow(clamp(1.-abs(dot(feView,normal)),0.,1.),5.);
          #ifdef STANDARD
            float feBlur=roughnessFactor*roughnessFactor;
            vec3 feF0=mix(vec3(.04),diffuseColor.rgb,metalnessFactor);
          #else
            float feBlur=.06;
            vec3 feF0=vec3(.04);
          #endif
          float feWidth=.075+.72*feBlur;
          vec3 feBounce=mix(feFloor*.55,feSky*.68,smoothstep(-feWidth,feWidth,feRay.y));
          feBounce+=feSky*.13*(1.-feBlur)*exp(-abs(feRay.y)*8.);
          outgoingLight+=feBounce*mix(feF0,vec3(.58),feEdge)*(1.-.72*feBlur)*feStrength;
          #include <opaque_fragment>`);
      };
      m.needsUpdate=true;
    }
  }
  function target(T,renderer){
    const gl=renderer.getContext();
    // Keep HDR through grading where floating point attachments are renderable.
    return {depthBuffer:true,type:enabled&&gl.getExtension('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType};
  }
  window.feCinema=Object.freeze({fit,ratio,finish,target,adapt,
    nominalPixels:renderer=>contexts.get(renderer)?.nominalPixels,
    get enabled(){return enabled},set(value){
    enabled=!!value;
    try{sessionStorage.removeItem(key);localStorage.setItem(key,enabled?'on':'off')}catch{}
  }});
})();
