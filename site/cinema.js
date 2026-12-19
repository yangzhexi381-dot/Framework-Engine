// Shared by module scenes and by the hosted, self-contained Three builds.
// The global switch is explicit. Auto keeps each world's motion/low-power budget.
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
  function ratio(renderer,w,h,base,low=false){
    const {limit,soft,scale}=context(renderer),peak=fit(w,h,limit);
    if(enabled)return peak;
    if(low||soft||base<1||base>=peak)return Math.min(base,peak);
    const budget=(navigator.deviceMemory||8)<=4?2700000:6000000;
    return Math.min(peak,Math.max(base,Math.min(devicePixelRatio||1,Math.sqrt(budget/(w*h))))*scale);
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
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=y*n+x,k=i*4;
      const a=height[y*n+(x+1)%n],b=height[y*n+(x+n-1)%n];
      const c=height[(i+n)%height.length],d=height[(i+height.length-n)%height.length];
      bytes[k]=128+((a-b)>>1);bytes[k+1]=128+((c-d)>>1);
      bytes[k+2]=(height[i]*4+a+b+c+d)>>3;
      bytes[k+3]=255-Math.max(0,((a+b+c+d)>>2)-height[i]);
    }
    const texture=new T.DataTexture(bytes,n,n);
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;
    texture.magFilter=T.LinearFilter;texture.anisotropy=4;texture.needsUpdate=true;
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
  function finish(T,renderer,scene,id,resize){
    const ctx=context(renderer);
    if(resize&&!enabled&&!ctx.soft&&adapt(ctx,performance.now()))resize();
    const profile=id+(enabled?"-uhd":"-auto");
    if(ctx.seen.get(scene)===profile)return;
    ctx.seen.set(scene,profile);
    const rich=enabled||(!ctx.soft&&(navigator.deviceMemory||8)>4);
    const amount=({night:.48,city:.58,train:.46,school:.62,stairs:.55,fields:.74,between:.88,connected:.64})[id]??.7;
    // CPU rasterizers use authored maps in Auto. Avoid the additional texture
    // fetches on these devices unless the viewer explicitly selects UHD.
    const materials=new Set();
    scene.traverse(o=>{
      if(o.isDirectionalLight&&o.castShadow&&!o.shadow.map&&rich){
        const size=Math.min(ctx.limit,Math.max(o.shadow.mapSize.x,2048));
        o.shadow.mapSize.set(size,size);o.shadow.radius=1.6;
      }
      if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);
    });
    for(const m of materials){
      if(!m)continue;
      if(m.map?.isTexture&&!m.map.isRenderTargetTexture&&m.map.generateMipmaps){
        const samples=Math.min(renderer.capabilities.getMaxAnisotropy(),rich?8:4);
        if(m.map.anisotropy<samples){m.map.anisotropy=samples;m.map.needsUpdate=true}
      }
      if((ctx.soft&&!enabled)||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial)||m.wireframe||m.alphaMap||
        m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||ctx.maps.has(m))continue;
      const glass=m.transparent&&m.opacity<.85&&!m.map;
      if(m.transparent&&!glass)continue;
      ctx.maps.add(m);
      ctx.grain??=surface(T,rich&&ctx.limit>=2048?2048:512);
      const reflective=glass||m.metalness>.24||m.roughness<.42;
      m.customProgramCacheKey=()=> 'fe-surface-2-'+Number(reflective);
      m.onBeforeCompile=shader=>{
        shader.uniforms.feGrain={value:ctx.grain};
        shader.uniforms.feStrength={value:amount};
        shader.vertexShader='varying vec3 fePos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          #include <project_vertex>
          vec4 feLocal=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            feLocal=instanceMatrix*feLocal;
          #endif
          fePos=(modelMatrix*feLocal).xyz;`);
        shader.fragmentShader='varying vec3 fePos; uniform sampler2D feGrain; uniform float feStrength;\n'+shader.fragmentShader
          .replace('#include <color_fragment>',`
            #include <color_fragment>
            vec2 feUV=fePos.xz+fePos.y*vec2(.641,.832);
            vec4 grainFine=texture2D(feGrain,feUV*.18);
            vec4 grainWide=texture2D(feGrain,feUV*.013);
            vec4 feStone=mix(grainFine,grainWide,.38);
            diffuseColor.rgb*=1.+feStrength*((feStone.b-.5)*.29-(1.-feStone.a)*.22);`)
          .replace('#include <roughnessmap_fragment>',`
            #include <roughnessmap_fragment>
            roughnessFactor=clamp(roughnessFactor+feStrength*(feStone.b-.5)*.24,.05,1.);`)
          .replace('#include <normal_fragment_maps>',`
            #include <normal_fragment_maps>
            vec2 feSlope=(feStone.rg-.5)*feStrength*.135;
            normal=normalize(normal+mat3(viewMatrix)*vec3(feSlope.x,.641*feSlope.x+.832*feSlope.y,feSlope.y));`);
        if(reflective)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 feRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
          float feEdge=pow(1.-abs(dot(normalize(vViewPosition),normal)),4.);
          vec3 feBounce=mix(vec3(.085,.068,.05),vec3(.47,.56,.64),smoothstep(-.12,.46,feRay.y));
          outgoingLight+=feBounce*(.035+.39*feEdge)*feStrength;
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
  window.feCinema=Object.freeze({fit,ratio,finish,target,adapt,get enabled(){return enabled},set(value){
    enabled=!!value;
    try{sessionStorage.removeItem(key);localStorage.setItem(key,enabled?'on':'off')}catch{}
  }});
})();
