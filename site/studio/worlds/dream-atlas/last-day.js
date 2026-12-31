// 002 • A summer afternoon running downhill from the station to the inlet.
(()=>{
  'use strict';
  const pier=-8.12;
  // Tangent to the level quay at -108. A single height field drives walking and meshes.
  const height=(_,z)=>{
    const s=Math.max(0,z+108);
    return pier+(s<18?s*s/36:s-9)*.059;
  };
  const blocked=(x,z)=>z< -115.5&&(Math.abs(x+3)>4.25||z< -131.55);
  const seats=[{x:-7.6,z:-46,yaw:-1.57,name:'等一班车'},{x:-4.72,z:-128.6,yaw:-.12,name:'听海'}];
  const trees=[[-1,31],[1,26],[-1,22],[-1,12],[1,6],[-1,1],[1,-4],[-1,-13],[1,-17],
    [-1,-20],[1,-24],[-1,-31],[1,-36],[-1,-39],[1,-46],[-1,-55],[1,-60],[-1,-67],[1,-69],
    [-1,-76],[1,-84],[-1,-89],[1,-95],[-1,-103]];
  const rect=(x,z,w,d)=>({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
  const fixtures=[rect(-7.97,-46,1.46,6.05),rect(3.47,-44,2.03,7.64),rect(-4.72,-128.6,2.13,.68),
    rect(-1,-120,1.04,1.25),rect(-5.8,-117,1.02,.94)];
  function interaction(p){
    if(p.seated||p.mode==='bike')return null;
    const seat=seats.find(s=>Math.hypot(p.x-s.x,p.z-s.z)<1.64);
    if(!seat)return null;
    return {label:'坐下 · '+seat.name,action(){
      p.seated={x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch};
      Object.assign(p,{x:seat.x,z:seat.z,y:height(seat.x,seat.z),pitch:-.035,yaw:seat.yaw,vx:0,vz:0});
    }};
  }
  // Cap the added pixel load on tablets without reducing the original quality.
  function pixelRatio(width,height,dpr,quality,original,moving=false){
    const [limit,budget]=!moving
      ? (quality==='low'?[2,1400000]:quality==='high'?[2.5,4200000]:[2.25,2400000])
      : quality==='low'?[1.25,820000]:quality==='high'?[2.25,4200000]:[1.75,2200000];
    return Math.max(original,Math.min(Math.max(1,dpr),limit,Math.sqrt(budget/(width*height))));
  }
  // Fit the viewport inside a landscape or portrait UHD frame, even at DPR 1.
  function uhdRatio(w,h){
    return Math.min(3840/Math.max(1,w,h),2160/Math.max(1,Math.min(w,h)));
  }
  // Prefer the established adaptive renderer on handhelds and software
  // GPUs until visitors explicitly request UHD. A stored user choice wins.
  function defaultUhd(renderer,coarse=false,memory=undefined){
    return !coarse&&!(Number.isFinite(memory)&&memory<=4)
      &&!/swiftshader|llvmpipe|softpipe|software rasterizer/i.test(renderer||'');
  }
  // Camera movement includes gaze, not just forward walking. Do not rebuild
  // scene geometry or change reflection quality when the drawing buffer adapts.
  function motionController(hold=420){
    let moving=false,settleAt=0,yaw,pitch;
    return {
      get moving(){return moving},
      tick(player,paused,resize,now=performance.now()){
        const look=Number.isFinite(yaw)&&Number.isFinite(pitch)&&(
          Math.abs(Math.sin((player.yaw-yaw)/2))>.0015||Math.abs(player.pitch-pitch)>.003);
        yaw=player.yaw;pitch=player.pitch;
        if(paused)settleAt=0;
        else if(look||Math.hypot(player.vx,player.vz)>.12)settleAt=now+hold;
        const active=now<settleAt;
        if(active!==moving){moving=active;resize();}
      }
    };
  }
  // Each bird has two real landing sites. Hysteresis prevents repeated starts at the curb.
  function flight(b,u,p){
    const distance=p?Math.hypot(p.x-b.x,p.z-b.z,p.y-b.y):Infinity;
    const radius=(p?.mode==='bike'?4.65:2.24)+b.delay;
    const quiet=p?.seated||distance>radius+1.25;
    const near=p&&!p.seated&&distance<radius;
    if(!quiet)b.clear=u;
    if(!b.away&&near){
      b.away=true;
      b.clear=u;
    }else if(b.away&&quiet&&u-b.clear>3.8+b.delay*5){
      b.away=false;
    }
    const dt=Math.max(0,Math.min(.25,u-b.last));
    b.last=u;
    const old=b.progress;
    b.progress=Math.min(1,Math.max(0,old+dt*(b.away?1:-.76)/b.duration));
    return old===0&&b.progress>0;
  }
  // Mirror pass is shared by film and photography through the existing drawLake hook.
  // A moving camera never changes the reflection to a cheaper colour-only fallback.
  function coastReflection(T,scene,water,sky,density){
    const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,stencilBuffer:false});
    const uniforms=water.material.uniforms, level=water.position.y;
    uniforms.bankImage.value=target.texture;
    const clip=new T.Plane(new T.Vector3(0,1,0),-level+.025);
    let mirror,key='',lastTime=-Infinity;
    scene.userData.drawLake=(renderer,camera)=>{
      const {x,y,z}=camera.position,{x:pitch,y:yaw,z:roll=0}=camera.rotation;
      // The inlet begins just past the town. Do not render the whole city twice
      // in the avenue or while the water lies entirely behind the camera.
      if(y<=level||z> -82||(z> -116&&Math.cos(yaw)<-.32)){
        uniforms.bankVisible.value=0;return;
      }
      const max=density<.65?256:density<.9?448:768;
      const w=Math.max(1,Math.round(max*Math.min(1,camera.aspect)));
      const h=Math.max(1,Math.round(max*Math.min(1,1/camera.aspect)));
      const pose=[x,y,z,pitch,yaw,roll,camera.fov,camera.aspect,camera.zoom,camera.near,camera.far,w,h].join('/');
      const time=uniforms.time.value;
      // Update every camera move; refresh parked views slowly for the tram and sky.
      if(pose!==key||Math.abs(time-lastTime)>.095){
        if(!mirror)mirror=camera.clone();
        mirror.position.set(x,2*level-y,z);
        mirror.rotation.set(-pitch,yaw,-roll,'YXZ');
        mirror.projectionMatrix.copy(camera.projectionMatrix);
        mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
        target.setSize(w,h);
        const previous=renderer.getRenderTarget(), shadows=renderer.shadowMap.autoUpdate;
        const planes=renderer.clippingPlanes, skyOrigin=sky.position.clone(), visible=water.visible;
        water.visible=false;renderer.shadowMap.autoUpdate=false;
        renderer.clippingPlanes=[...(planes||[]),clip];
        try{
          sky.position.copy(mirror.position);
          renderer.setRenderTarget(target);renderer.render(scene,mirror);
          key=pose;lastTime=time;
        }finally{
          renderer.setRenderTarget(previous);renderer.clippingPlanes=planes;
          renderer.shadowMap.autoUpdate=shadows;sky.position.copy(skyOrigin);water.visible=visible;
        }
      }
      uniforms.bankVisible.value=1;
    };
    water.material.addEventListener('dispose',()=>target.dispose());
  }
  // Shared botanical branchlet. Every leaf has a petiole root, a raised
  // midrib and two narrowing blade halves. Side shoots actually meet the
  // central twig; no camera-facing sheet or alpha-cutout crown is needed.
  function branchlet(T,density=1,needle=false){
    const positions=[],colors=[],indices=[],stems=[];
    const v=(x,y,z)=>new T.Vector3(x,y,z);
    function vertex(p,tone){
      positions.push(...p.toArray());colors.push(tone,tone*.99,tone*.91);
      return positions.length/3-1;
    }
    function triangle(a,b,c){indices.push(a,b,c);}
    function frame(direction){
      const side=v(0,0,1).cross(direction).normalize();
      return [side,direction.clone().cross(side).normalize()];
    }
    const tap=u=>v(.052*u,u,.046*u);
    for(const [start,end,phase,pairs] of [
      [tap(0),tap(1),0,density<.9?5:8],
      [tap(.25),v(.48,.87,.19),1.37,density<.65?3:density<.9?4:5],
      [tap(.40),v(-.30,.97,.34),2.84,density<.65?3:density<.9?4:5]
    ]){
      const direction=end.clone().sub(start).normalize(),[side,normal]=frame(direction);
      stems.push([start.toArray(),end.toArray()]);
      // Two slender crossed stem surfaces, both reaching exact endpoints.
      for(const axis of [side,normal]){
        const a=vertex(start.clone().addScaledVector(axis,.009),.27);
        const b=vertex(start.clone().addScaledVector(axis,-.009),.30);
        const c=vertex(end.clone().addScaledVector(axis,.0018),.40);
        const d=vertex(end.clone().addScaledVector(axis,-.0018),.43);
        triangle(a,b,c);triangle(b,d,c);
      }
      for(let j=0;j<pairs;j++){
        for(const sign of [-1,1]){
          const u=.16+.75*(j+.24*(sign>0))/pairs;
          const base=start.clone().lerp(end,u),angle=phase+j*2.399+sign*.71;
          const sideways=side.clone().multiplyScalar(Math.cos(angle)).addScaledVector(normal,Math.sin(angle));
          const leafAxis=direction.clone().multiplyScalar(.46+.10*Math.sin(angle))
            .addScaledVector(sideways,sign*.91).normalize();
          const across=direction.clone().cross(leafAxis).normalize();
          const ridge=leafAxis.clone().cross(across).normalize();
          const length=(.127+.044*Math.sin(j*4.13+phase+sign))*(1.12-.22*u)*(needle?.70:.73);
          const width=length*(needle?.086:.255+.048*Math.cos(angle));
          const middle=base.clone().addScaledVector(leafAxis,length*.44);
          const tip=base.clone().addScaledVector(leafAxis,length).addScaledVector(ridge,-length*.045);
          const tone=.78+.20*(.5+.5*Math.sin(angle*2.37));
          const b=vertex(base,.67*tone);
          const left=vertex(middle.clone().addScaledVector(across,width),.86*tone);
          const mid=vertex(middle.clone().addScaledVector(ridge,width*.28),1.08*tone);
          const right=vertex(middle.clone().addScaledVector(across,-width),.93*tone);
          const tipIndex=vertex(tip,.95*tone);
          triangle(b,left,mid);triangle(b,mid,right);
          triangle(left,tipIndex,mid);triangle(mid,tipIndex,right);
        }
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    geometry.userData.stems=stems;
    return geometry;
  }
  // Three small, folded branch-spray lobes sharing a rooted upright axis.
  // A lobe is a four-triangle curved rhombus, not a billboard or a
  // crown-sized rectangle. The surfaces face different spatial directions.
  function crownCluster(T,lobes=3){
    const points=[],uvs=[],indices=[];
    for(let j=0;j<lobes;j++){
      const angle=j*2.28+.34*j*j,radial=[Math.cos(angle),0,Math.sin(angle)];
      const sideways=[-radial[2],0,radial[0]],base=.08*j;
      const point=(r,w,y,u,v)=>{
        points.push(radial[0]*r+sideways[0]*w,y,radial[2]*r+sideways[2]*w);
        uvs.push(u,v);
      };
      const i=points.length/3,tip=.78+.08*j;
      point(0,0,base,.5,0);
      point(.23,-.39-.05*Math.sin(j*3),base+tip*(.45+.09*Math.sin(j*4)),0,.5);
      point(.39,0,base+tip*.53,.5,.5);
      point(.20,.43+.03*Math.cos(j*3),base+tip*(.54+.06*Math.cos(j*4)),1,.5);
      point(.50,0,base+tip,.5,1);
      indices.push(i,i+1,i+2,i,i+2,i+3,i+1,i+4,i+2,i+2,i+4,i+3);
    }
    const shape=new T.BufferGeometry();
    shape.setAttribute('position',new T.Float32BufferAttribute(points,3));
    shape.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    shape.setIndex(indices);shape.computeVertexNormals();
    return shape;
  }
  function build(T,scene,root,quality,{road,sky,sun,fill,axis,blocks,lots,palms=[],spires=[]}){
    blocks.push(...fixtures);
    const pi=Math.PI,tau=2*pi,low=(quality.vegetation??1)<.65;
    const still=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let seed=4155427135; // Continue the original street population sequence.
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const pick=a=>a[Math.floor(rand()*a.length)];
    const t={value:0},cream='#fff2d1',ink='#35495a',copper='#429494',gold='#e8ae52',wood='#915342';
    const cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,7),round=new T.CylinderGeometry(1,1,1,24);
    const oval=new T.SphereGeometry(1,14,9),leaf=new T.OctahedronGeometry(),plane=new T.PlaneGeometry();
    const basic=new T.MeshBasicMaterial({side:T.DoubleSide}),lit=new T.MeshLambertMaterial({side:T.DoubleSide});
    const batches=new Map(),obj=new T.Object3D(),up=new T.Vector3(0,1,0);
    function add(geo,c,x,y,z,w,h,d,mat=lit,rot){
      const key=geo.id+'/'+mat.id;
      if(!batches.has(key))batches.set(key,{geo,mat,items:[]});
      obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,0,0);
      if(rot?.isQuaternion)obj.quaternion.copy(rot);
      else if(rot?.isVector3)obj.quaternion.setFromUnitVectors(up,rot);
      else if(rot)obj.rotation.set(...rot);
      obj.updateMatrix();batches.get(key).items.push([obj.matrix.clone(),new T.Color(c)]);
    }
    const box=(...a)=>add(cube,...a);
    function line(a,b,r,c,mat=lit){
      const v=new T.Vector3(...b).sub(new T.Vector3(...a)),len=v.length();
      add(rod,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,mat,v.normalize());
    }
    function canvas(w,h,draw){
      const el=document.createElement('canvas');el.width=w;el.height=h;
      draw(el.getContext('2d'),w,h);const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;return map;
    }
    function sign(x,y,z,yaw,w,h,words,bg){
      const map=canvas(768,144,(g,W,H)=>{
        g.fillStyle=bg;g.fillRect(0,0,W,H);g.strokeStyle=cream;g.lineWidth=4;g.strokeRect(9,9,W-18,H-18);
        g.fillStyle=cream;g.textAlign='center';g.textBaseline='middle';g.font='bold 72px serif';g.fillText(words,W/2,H/2+4,W-52);
      });
      const m=new T.Mesh(plane,new T.MeshBasicMaterial({map}));m.scale.set(w,h,1);m.position.set(x,y,z);m.rotation.y=yaw;root.add(m);
    }
    // Blue atmospheric perspective, high sun and a band of convective cloud.
    scene.fog.color.set('#c4dfef');scene.fog.density=.0073;
    sun.position.set(-19,24,-44);sun.color.set('#fff0d1');sun.intensity=3.12;
    fill.color.set('#f1f9ff');fill.groundColor.set('#b7b1ab');fill.intensity=1.68;
    // Sample a continuous direction on the dome so that looking back or up has no seam.
    const noiseTile=new Uint8Array(256*256);
    let cloudSeed=417;
    for(let i=0;i<noiseTile.length;i++){
      cloudSeed=(Math.imul(cloudSeed,1664525)+1013904223)>>>0;
      noiseTile[i]=cloudSeed>>>24;
    }
    const grain=new T.DataTexture(noiseTile,256,256,T.RedFormat);
    grain.wrapS=grain.wrapT=T.RepeatWrapping;
    grain.magFilter=grain.minFilter=T.LinearFilter;
    grain.needsUpdate=true;
    sky.material.uniforms.cloudNoise={value:grain};
    sky.material.uniforms.dayTime=t;
    // The dome and the avenue share the same advected cloud coordinates.
    // Project only the two broad octaves to soften the penumbra on the ground.
    const drift='vec2(.0052,.0017)*dayTime';
    const cloudLight=`
      uniform float dayTime;
      uniform sampler2D stone;
      float dayCell(vec2 p){
        vec2 f=fract(p);
        return texture2D(stone,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
      }
      float dayShade(vec3 point){
        vec3 sunRay=normalize(vec3(-.34,.68,-1.06));
        vec2 q=(point.xz+sunRay.xz*(42.-point.y)/sunRay.y)/42.;
        vec2 uv=(q*sunRay.y/(sunRay.y+.105)-${drift})*1.32+vec2(3.1,12.3);
        float mass=.52*dayCell(uv)+.25*dayCell(mat2(1.68,1.24,-1.24,1.68)*uv+19.)+.1235;
        return smoothstep(.46,.68,mass);
      }
    `;
    sky.material.fragmentShader=`
      uniform float dayTime;
      varying vec3 direction;
      uniform sampler2D cloudNoise;
      float noise(vec2 p){
        vec2 f=fract(p);
        return texture2D(cloudNoise,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
      }
      float clouds(vec2 p){
        mat2 r=mat2(1.68,1.24,-1.24,1.68);
        float a=.52*noise(p);p=r*p+19.;
        a+=.25*noise(p);p=r*p+7.;
        a+=.13*noise(p);p=r*p;
        a+=.064*noise(p);p=r*p;
        return a+.036*noise(p)+.017*noise(r*p);
      }
      void main(){
        vec3 d=normalize(direction);
        float h=max(d.y,0.);
        vec3 light=normalize(vec3(-.34,.68,-1.06));
        float l=max(0.,dot(d,light));
        vec3 c=mix(vec3(.90,.939,.995),vec3(.11,.46,.86),1.-exp(-6.1*h));
        c=mix(c,vec3(.047,.31,.72),smoothstep(.4,1.,h)*.72);
        vec2 p=d.xz/(h+.105)-${drift};
        float veil=clouds(p*vec2(1.73,5.3)+71.);
        c=mix(c,vec3(.97,.978,1.),.21*smoothstep(.46,.76,veil));
        vec2 uv=p*1.32+vec2(3.1,12.3);
        float a=clouds(uv);
        float depth=clouds(uv+vec2(-.076,-.15));
        float cover=smoothstep(.53,.642,a)*smoothstep(.018,.13,h);
        float edge=clamp(.57+3.4*(a-depth)-1.7*(a-.6),0.,1.);
        vec3 cloud=mix(vec3(.61,.755,.91),vec3(1.,.994,.957),edge);
        c=mix(c,cloud,cover);
        c+=vec3(1.,.84,.58)*(1.-.68*cover)*(.086*pow(l,9.)+.33*pow(l,95.)+.93*pow(l,1700.));
        gl_FragColor=vec4(c,1.);
      }`;
    // Tileable micro-relief, one byte per texel. Keep the larger moisture
    // field independent of this tile so damp patches don't repeat every 3 m.
    const size=low?512:2048;
    const bits=new Uint8Array(size*size);
    let n=31415;
    const sample=()=>((n=Math.imul(n,1664525)+1013904223>>>0)>>>24);
    for(let i=0;i<bits.length;i++)bits[i]=(sample()+sample())>>1;
    const paving=new T.DataTexture(bits,size,size,T.RedFormat);
    paving.magFilter=T.LinearFilter;
    paving.minFilter=T.LinearMipmapLinearFilter;
    paving.generateMipmaps=true;
    paving.needsUpdate=true;
    paving.wrapS=paving.wrapT=T.RepeatWrapping;
    paving.colorSpace=T.NoColorSpace;
    paving.anisotropy=4;
    const asphalt=road.material;
    Object.assign(asphalt,{map:null,bumpMap:paving,bumpScale:.0019,roughnessMap:null,roughness:.73,metalness:0});
    asphalt.color.set('#999594');
    const breezeGLSL=`
      float air(float z){
        return sin(dayTime*.29+z*.23)+.36*sin(dayTime*.51+z*.47);
      }
    `;
    const windGLSL='uniform float dayTime;\n'+breezeGLSL;
    // Sample broad cloud cover per vertex on the fine branch and frond meshes.
    // Reuse the street texture and time, including the reduced-motion clock.
    function shadePlant(shader,wind=false){
      shader.uniforms.dayTime=t;
      shader.uniforms.stone={value:grain};
      shader.vertexShader=cloudLight+(wind?breezeGLSL:'')+shader.vertexShader.replace('#include <project_vertex>',`
        vec4 dayPoint=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          dayPoint=instanceMatrix*dayPoint;
        #endif
        vec3 dayWorld=(modelMatrix*dayPoint).xyz;
        float shadeAmount=dayShade(dayWorld);
        vColor.rgb*=mix(vec3(1.025,1.01,.97),vec3(.76,.84,.94),shadeAmount);
        #include <project_vertex>
      `);
    }
    // Broken reflections of the open sky and the two banks of houses.
    asphalt.onBeforeCompile=shader=>{
      shader.uniforms.dayTime=t;
      shader.uniforms.stone={value:grain};
      shader.vertexShader='varying vec3 street;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstreet=position;');
      shader.fragmentShader=cloudLight+'varying vec3 street;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        vec2 p=street.xz;
        vec2 seed=p/256.;
        float mineral=texture2D(bumpMap,vBumpMapUv).r;
        float broad=texture2D(stone,seed*.64).r;
        float fine=texture2D(stone,seed*4.8).r;
        float wet=smoothstep(.53,.74,.64*broad+.26*fine+.1*mineral);
        float edge=abs(p.x-1.65*sin((24.-p.y)*.031)*sin((p.y+114.)*.025));
        float gutter=smoothstep(3.91,4.53,edge);
        diffuseColor.rgb*=mix(.55,1.42,mineral)*(1.-.48*wet-.39*gutter);
        roughnessFactor=mix(.82,.38,wet);
      `).replace('#include <opaque_fragment>',`
        outgoingLight*=mix(vec3(1.04,1.015,.985),vec3(.74,.82,.92),dayShade(street));
        vec3 eye=normalize(cameraPosition-street);
        vec3 ray=reflect(-eye,normalize(vec3(.048*(mineral-.5),1.,-.059+.035*(fine-.5))));
        float fresnel=pow(1.-clamp(dot(eye,normalize(vec3(0.,1.,-.059))),0.,1.),4.);
        float skyGap=smoothstep(.0,.24,ray.y-.84*abs(ray.x)+.07*ray.z+.09*(fine-.5));
        vec3 env=mix(vec3(.064,.11,.134),vec3(.52,.77,1.),skyGap);
        outgoingLight=mix(outgoingLight,env,(.11+.54*wet)*(.12+.85*fresnel));
        #include <opaque_fragment>`);
    };
    // Cutout sprays grow along forked twigs. Independent seed keeps the street layout stable.
    let bud=719;
    const next=()=>((bud=Math.imul(bud,1664525)+1013904223>>>0)/4294967296);
    const leaves=canvas(low?512:1024,low?512:1024,(g,w)=>{
      g.scale(w/512,w/512);
      for(let i=0;i<36;i++){
        const a=i*2.4,r=Math.sqrt(next())*201,x=256+r*Math.cos(a),y=256+r*Math.sin(a);
        g.strokeStyle='#746d56';g.lineWidth=1.4;
        g.beginPath();g.moveTo(256,256);g.quadraticCurveTo(x,256+(y-256)*.42,x,y);g.stroke();
        for(let j=0;j<25;j++){
          const u=x+(next()-.5)*94,v=y+(next()-.5)*86;
          const k=Math.floor(155+next()*75+35*(1-v/512));
          g.fillStyle='rgb('+k+','+k+','+(k*.88)+')';
          g.beginPath();g.ellipse(u,v,4+next()*8,2+next()*4,a+next()*2,0,tau);g.fill();
        }
      }
    });
    const foliage=new T.MeshBasicMaterial({map:leaves,side:T.DoubleSide,alphaTest:.28});
    foliage.onBeforeCompile=shader=>{
      shadePlant(shader,true);
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 stem=instanceMatrix[3].xyz;
        float gust=air(stem.z);
        float tip=clamp(length(position.xy)*1.55,0.,1.);
        float flutter=sin(dayTime*.74+stem.x*1.7+stem.y+stem.z);
        float heightWeight=smoothstep(.2,6.,stem.y);
        vec3 sway=vec3(.08*gust+.042*flutter*tip,.033*flutter*tip,.032*gust);
        // Convert the world-space breeze into the local frame of each spray.
        mat3 basis=mat3(instanceMatrix);
        transformed+=transpose(basis)*sway*mix(.13,1.,heightWeight)/
          vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
        float scatter=pow(max(0.,dot(normalize(stem-cameraPosition),normalize(vec3(-34.,68.,-106.)))),6.);
        vColor.rgb*=1.+heightWeight*(.1+.09*gust+.085*flutter*tip);
        vColor.rgb+=heightWeight*scatter*vec3(.25,.17,.052)*(.3+tip);
      `);
    };
    // Volumetric hierarchy: real folded leaves describe the visible tips;
    // fine botanical clusters fill the intervening crown and cast its
    // dappled shade. All clusters grow out of the actual terminal limbs.
    const richCrown=(quality.vegetation??1)>=.9;
    const branchlets=branchlet(T,richCrown?.72:.48);
    const needleBranchlets=branchlet(T,richCrown?.72:.48,true);
    const crownLobes=crownCluster(T,richCrown?3:2);
    let clusterSeed=3935846;
    const clusterRand=()=>((clusterSeed=Math.imul(clusterSeed,1664525)+1013904223>>>0)/4294967296);
    const clusterMap=canvas(low?512:1024,low?512:1024,(g,w)=>{
      g.scale(w/512,w/512);g.lineCap='round';
      const blade=(x,y,a,r)=>{
        const c=Math.floor(170+clusterRand()*80);
        g.save();g.translate(x,y);g.rotate(a);g.scale(r,r);
        g.fillStyle='rgb('+c+','+c+','+Math.floor(c*.93)+')';
        g.beginPath();g.moveTo(0,0);g.bezierCurveTo(.29,-.38,.64,-.27,1,-.045);
        g.bezierCurveTo(.7,.19,.37,.38,0,0);g.fill();
        g.fillStyle='#625c3930';g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.46,-.12,1,-.045);
        g.bezierCurveTo(.7,.19,.37,.38,0,0);g.fill();g.restore();
      };
      // Round, asymmetric clusters of small paired leaves, rather than
      // a regular comb tracing the rhombus edge. The woody root is real.
      for(let i=0;i<12;i++){
        const a=i*2.39996,l=113+clusterRand()*94;
        const stem=(u,b)=>[256+l*u*Math.cos(a)-b*Math.sin(a),270+l*u*Math.sin(a)+b*Math.cos(a)];
        g.lineWidth=1.8;g.strokeStyle='#aa9f83';g.beginPath();g.moveTo(...stem(.12,-5));
        g.quadraticCurveTo(...stem(.45,-19),...stem(1,0));g.stroke();
        for(let j=0;j<7;j++){
          const side=j%2?1:-1,u=.20+j*.108;
          const base=stem(u,-39*u*(1-u)),b=a+side*(.52+clusterRand()*.81),d=31+clusterRand()*45;
          const dx=d*Math.cos(b),dy=d*Math.sin(b);
          g.lineWidth=1.;g.beginPath();g.moveTo(...base);g.lineTo(base[0]+dx,base[1]+dy);g.stroke();
          for(let q=0;q<10;q++){
            const m=(q+1)/10;
            blade(base[0]+m*dx,base[1]+m*dy,b+(q%2?1:-1)*(.53+clusterRand()*.79),11+clusterRand()*13);
          }
        }
      }
    });
    clusterMap.anisotropy=4;
    const leafMaterial=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    const clusterMaterial=new T.MeshLambertMaterial({map:clusterMap,side:T.DoubleSide,alphaTest:.27});
    function crownWind(shader){
      shader.uniforms.stone={value:grain};
      shader.uniforms.dayTime=t;
      shader.vertexShader=windGLSL+'varying vec3 leafPoint;varying float leafTransmission;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 stem=instanceMatrix[3].xyz;
        float gust=air(stem.z);
        float flex=clamp(position.y,0.,1.25);flex*=flex;
        float flutter=sin(dayTime*.91+stem.x*1.7+stem.y+stem.z+position.y*3.);
        vec3 sway=vec3(.07*gust+.033*flutter,.023*flutter,.031*gust)*flex;
        mat3 basis=mat3(instanceMatrix);
        transformed+=transpose(basis)*sway/
          vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
        leafPoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        vec3 toLeaf=leafPoint-cameraPosition;
        leafTransmission=pow(max(0.,dot(normalize(toLeaf),normalize(vec3(-34.,68.,-106.)))),4.);
      `);
      shader.fragmentShader=cloudLight+'varying vec3 leafPoint;varying float leafTransmission;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float cloudDim=dayShade(leafPoint);
        outgoingLight*=mix(vec3(1.),vec3(.79,.86,.95),cloudDim);
        outgoingLight+=diffuseColor.rgb*(.36+vec3(1.,.94,.48)*.63*leafTransmission*(1.-.76*cloudDim));
        #include <opaque_fragment>
      `);
    }
    leafMaterial.customProgramCacheKey=()=>'last-day-rooted-branchlet-v3';
    clusterMaterial.customProgramCacheKey=()=>'last-day-rooted-crown-cluster-v3';
    leafMaterial.onBeforeCompile=clusterMaterial.onBeforeCompile=crownWind;
    function canopyCluster(anchor,destination,tone,size,slender=false){
      const direction=new T.Vector3(...destination).sub(new T.Vector3(...anchor));
      const len=direction.length();
      if(len<.035)direction.set(.18,1.,.02);
      direction.normalize();
      const stretch=slender?Math.min(1.55,Math.max(.72,len+size*.36)):Math.min(2.60,Math.max(1.45,len*1.60+size*.44));
      const spread=slender?.46+size*.22:(1.15+size*.35)*(richCrown?1:1.04);
      // Deterministic roll around the actual shoot direction breaks the
      // repeating fan silhouette without changing any tree or branch anchor.
      const spin=6.283*(.5+.5*Math.sin(anchor[0]*1.37+anchor[1]*2.17+anchor[2]*.91));
      const orientation=new T.Quaternion().setFromUnitVectors(up,direction)
        .multiply(new T.Quaternion().setFromAxisAngle(up,spin));
      add(crownLobes,tone,...anchor,spread,stretch,spread,clusterMaterial,orientation);
    }
    function sprout(anchor,destination,tone,size,geometry=branchlets){
      const direction=new T.Vector3(...destination).sub(new T.Vector3(...anchor));
      const length=direction.length();
      if(length<.035)direction.set(.18,1.,.02);
      direction.normalize();
      const stretch=Math.min(2.65,Math.max(1.05,length*1.30+size*.28));
      const spread=.84+size*.29;
      add(geometry,tone,...anchor,spread,stretch,spread,leafMaterial,direction);
    }
    bud=1994758315; // Original crown seed keeps each tree in its own silhouette.
    // Seamless bark. Broad exfoliating plates, twisting grooves and fine
    // longitudinal fibres share one height/albedo field and one UV scale.
    function barkTexture(w){
      const h=2*w,bytes=new Uint8Array(w*h*4);
      function noise(u,v,n,m){
        const x=u*n,y=v*m,i=Math.floor(x),j=Math.floor(y);
        const s=x-i,t=y-j,a=s*s*(3-2*s),b=t*t*(3-2*t);
        const i0=i&(n-1),i1=(i+1)&(n-1),j0=(j&(m-1))*256,j1=((j+1)&(m-1))*256;
        return ((1-b)*((1-a)*noiseTile[j0+i0]+a*noiseTile[j0+i1])+
          b*((1-a)*noiseTile[j1+i0]+a*noiseTile[j1+i1]))/255;
      }
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const v=j/h,u=i/w,k=(j*w+i)*4;
        const x=u+.093*noise(u,v,4,8)+.015*noise(u,v,32,16);
        const ripple=noise(x,v,128,64);
        const plates=noise(x,v,8,16)+.37*noise(x,v,32,64)+.21*ripple;
        const groove=Math.abs(noise(x+.005*ripple,v,32,16)-.5);
        const fissure=Math.max(0,1-10*groove);
        const fleck=noiseTile[(j%256)*256+i%256]/255;
        const flake=plates>.98?48:plates>.76?18:plates>.73?-15:0;
        const value=80+44*plates+flake+34*(ripple-.5)-fissure*42+22*fleck;
        bytes[k]=value;bytes[k+1]=value*.9+flake*.08;bytes[k+2]=value*.78+8;bytes[k+3]=255;
      }
      const map=new T.DataTexture(bytes,w,h);
      map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
      map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
      map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true;
      return map;
    }
    const barkMap=barkTexture(low?256:1024);
    const bark=new T.MeshStandardMaterial({map:barkMap,roughness:.93,vertexColors:true,
      bumpMap:low?null:barkMap,bumpScale:.013});
    // Broad patches span fork seams in world space. Fine grain remains
    // tangent to each branch, even where the limb turns horizontal.
    bark.onBeforeCompile=shader=>{
      shadePlant(shader);
      shader.vertexShader='varying vec3 treePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ntreePoint=position;');
      shader.fragmentShader='varying vec3 treePoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 fibre=texture2D(map,vMapUv).rgb;
        vec2 base=treePoint.xy*vec2(.72,.39);
        vec3 layer=texture2D(map,base+treePoint.z*vec2(.55,.013)).rgb;
        vec3 plate=texture2D(map,base*vec2(-1.,1.)+treePoint.z*vec2(.63,-.014)).rgb;
        diffuseColor.rgb*=(.53*fibre+.29*layer+.18*plate)*vec3(1.36,1.29,1.21);
      `);
    };
    // Sweep rings along each curved limb. Transport the frame from one
    // tangent to the next so that fluting, light and grain stay continuous.
    const woodPos=[],woodUV=[],woodTint=[],woodIndex=[];
    function limb(path,radii,sides,phase,palm=false){
      const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
      curve.arcLengthDivisions=Math.max(12,radii.length*2);
      const count=radii.length-1,frame=curve.computeFrenetFrames(count,false);
      const center=new T.Vector3(),offset=new T.Vector3(),prev=new T.Vector3();
      let distance=0;
      for(let j=0;j<=count;j++){
        const q=j/count,start=woodPos.length/3;
        curve.getPointAt(q,center);
        if(j)distance+=center.distanceTo(prev);
        prev.copy(center);
        // Tuck the first ring into the parent and round off fork junctions.
        if(!j&&!palm)center.addScaledVector(frame.tangents[j],-radii[j]*.49);
        for(let i=0;i<=sides;i++){
          const a=tau*i/sides,f=Math.cos(a*5+phase+q*1.5)+.54*Math.sin(a*3-q+phase);
          const r=radii[j]*(1+f*(palm?.018:.046+.085*(1-q)**6));
          offset.copy(frame.normals[j]).multiplyScalar(Math.cos(a)).addScaledVector(frame.binormals[j],Math.sin(a));
          const edge=.78+.19*q+.06*f;
          const occlusion=palm&&j%2===1?.71:1;
          const l=edge*occlusion;
          woodTint.push(l,l*.98,l*.9);
          offset.multiplyScalar(r).add(center);
          woodPos.push(offset.x,offset.y,offset.z);
          woodUV.push(i/sides+phase,distance*.29+phase);
          if(i>0&&i<sides-1&&(j===0||j===count)){
            if(j===0)woodIndex.push(start,start+i+1,start+i);
            else woodIndex.push(start,start+i,start+i+1);
          }
          if(i<sides&&j){
            const b=start+i,c=b-sides-1;
            woodIndex.push(c,c+1,b,b,c+1,b+1);
          }
        }
      }
    }
    function finishWood(){
      const shape=new T.BufferGeometry();
      shape.setAttribute('position',new T.Float32BufferAttribute(woodPos,3));
      shape.setAttribute('uv',new T.Float32BufferAttribute(woodUV,2));
      shape.setAttribute('color',new T.Float32BufferAttribute(woodTint,3));
      shape.setIndex(woodIndex);shape.computeVertexNormals();
      root.add(new T.Mesh(shape,bark));
      woodPos.length=woodTint.length=woodUV.length=woodIndex.length=0;
    }
    function tree(x,z,h,autumn){
      const y=height(x,z),lean=-Math.sign(x)*(.38+next()*.78);
      const fork=[x+lean*.56,y+h*.35,z+next()*.35];
      const bend=[x+lean*.14,y+h*.16,z-.15];
      const blossom=z===26||z===22||z===-31||z===-36;
      const hues=blossom?['#a9616d','#e897ac','#ffcbd8','#fff3e5']:autumn?['#a64221','#d67622','#ffbd3e','#ffe671']:['#336e4d','#74ae4f','#c0e15e','#f3ff99'];
      const top=[fork[0]+lean*.46,fork[1]+1.17,fork[2]-.14];
      const scale=.94+.12*Math.sin(z);
      limb([[x,y-.13,z],bend,fork,top],
        [.5,.406,.34,.303,.28,.27,.26,.268,.257,.18,.04].map(r=>r*scale),low?9:18,z);
      for(let j=0;j<5;j++){
        const a=j*2.4+next()*.47;
        const elbow=[x+lean+Math.cos(a)*1.04,y+h*(.47+next()*.14),z+Math.sin(a)*1.14];
        const origin=[fork[0]+lean*(j-1)*.085,fork[1]-.48+j*.29,fork[2]-.026*j];
        elbow[1]=Math.max(elbow[1],origin[1]+.87);
        const mid=[(origin[0]+elbow[0])*.5+.15*Math.cos(a),origin[1]+(elbow[1]-origin[1])*.47,(origin[2]+elbow[2])*.5+.12*Math.sin(a)];
        limb([origin,mid,elbow],[.19,.17,.137,.119,.1],low?6:10,z+j);
        for(let k=-1;k<=1;k++){
          const angle=a+k*.68,r=1.3+next()*2.08;
          const tip=[x+lean*1.78+Math.cos(angle)*r,y+h*(.71+next()*.36),z+Math.sin(angle)*r];
          const twig=tip.map((v,i)=>v*.67+elbow[i]*.33);
          twig[0]+=.29*Math.cos(angle);twig[2]+=.32*Math.sin(angle);
          const end=[tip[0]+.84*Math.sin(angle),tip[1]-.52,tip[2]-.86*Math.cos(angle)];
          limb([elbow,twig,tip],[.096,.071,.051,.032,.008],low?4:6,angle);
          const terminalCurve=new T.CatmullRomCurve3([elbow,twig,tip].map(p=>new T.Vector3(...p)));
          limb([twig,end],[.045,.01],4,angle);
          for(let b=0;b<(low?4:7);b++){
            const dy=next()*2.25-1.13,dx=next()*2.5-1.25;
            const tone=Math.max(0,Math.min(3,Math.floor(1.3+dy*.94-dx*.5+next())));
            const size=1.72+next()*1.49;
            const dz=next()*2.5-1.25,roll=next()*2.9;
            // Preserve each original crown seed, but distribute small
            // curved sprays from actual branch roots, rather than placing
            // disconnected broad cards around a branch tip.
            const u=.22+.69*b/Math.max(1,(low?4:7)-1);
            const anchor=terminalCurve.getPoint(.5+.45*u).toArray();
            const target=[tip[0]+dx,tip[1]+dy+.32+.16*Math.sin(roll),tip[2]+dz];
            canopyCluster(anchor,target,hues[tone],size);
            if(richCrown?b%3===0:b===0&&k===0)sprout(anchor,target,hues[tone],size);
          }
          // Short drooping lateral shoots break up the underside of the crown.
          for(let b=0;b<(low?1:2);b++){
            const p=b===1?end:twig;
            canopyCluster(p,[end[0]+.15*Math.sin(angle+b),end[1]-.30,end[2]+.34*Math.cos(angle+b)],hues[b],1.65);
            if(richCrown&&b===0)sprout(p,[end[0],end[1]-.30,end[2]],hues[0],1.65);
          }
        }
      }
    }
    // Keep trunk obstacles at the new planting positions.
    for(const [s,z] of trees){
      const x=axis(z)+s*5.78;
      tree(x,z,7.38+rand()*2.57,z< -83);
      blocks.push(rect(x,z,.52,.52));
    }
    finishWood();
    // Ribbed fronds stand out in silhouette as the road opens onto the water.
    const palmVertices=[],palmColors=[];
    const frondColor=new T.Color();
    function leaflet(a,b,c,tone){
      palmVertices.push(...a,...b,...c);
      frondColor.set(tone);
      palmColors.push(frondColor.r,frondColor.g,frondColor.b,frondColor.r,frondColor.g,frondColor.b,frondColor.r,frondColor.g,frondColor.b);
    }
    // A fan of older, drooping fronds around a brighter upright centre.
    for(let k=0;k<(low?11:16);k++){
      const yaw=k*2.4,x=Math.cos(yaw),z=Math.sin(yaw);
      const age=k/(low?10:15),length=1.05+1.48*Math.sin(age*2.22)+.26*Math.sin(k*17);
      const stem=(q,w=0)=>[x*q*length-z*w,q*(2.74-age*1.8)-q*q*(.48+age*1.86),z*q*length+x*w];
      const count=low?12:17;
      const tone=age>.78?'#668448':age>.33?'#78aa44':'#bad557';
      for(let j=0;j<count;j++){
        const q=j/count,u=(j+1)/count;
        const a=stem(q),b=stem(u),c=stem(q,.048*(1-q)),d=stem(u,.048*(1-u));
        leaflet(a,c,b,'#a9b663');leaflet(b,c,d,'#a9b663');
        if(j<2)continue;
        const width=(.27+.28*age)*Math.sin(q*pi)**.64;
        for(const sign of [-1,1]){
          const spread=width*(1+.21*Math.sin(j*35+k*3+sign)+.08*Math.cos(4*j+k));
          const tip=stem(q+.1+.11*(1-q)+.024*Math.sin(k+j*12),sign*spread);
          tip[1]-=spread*(.64+age*.43+.18*Math.cos(j*13));
          const fold=stem((q+u)*.5+.041,sign*spread*.58);
          fold[1]-=spread*.22;
          leaflet(a,fold,b,tone);
          leaflet(a,tip,fold,j%4?tone:'#9dbc4d');
          leaflet(fold,tip,b,age>.7?'#537540':'#689348');
        }
      }
    }
    const fan=new T.BufferGeometry();
    fan.setAttribute('position',new T.Float32BufferAttribute(palmVertices,3));
    fan.setAttribute('color',new T.Float32BufferAttribute(palmColors,3));fan.computeVertexNormals();
    const palmLeaf=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    palmLeaf.onBeforeCompile=shader=>{
      shadePlant(shader,true);
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float flex=smoothstep(.4,2.6,length(position.xz));
        float wave=air(instanceMatrix[3].z+position.z*1.5);
        transformed.y+=flex*.19*wave;
        vColor.rgb*=1.+flex*(.35+.11*wave);
        vColor.rgb+=vec3(.035,.07,.014)*flex;
        transformed.z+=flex*.12*sin(dayTime*1.65+position.x);
        vec3 frondRay=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz-cameraPosition;
        float through=pow(max(0.,dot(normalize(frondRay),normalize(vec3(-34.,68.,-106.)))),5.);
        vColor.rgb+=vec3(.18,.14,.024)*flex*through;
      `);
    };
    function palm(x,z,h,lean){
      const y=height(x,z),size=h/6.8;
      const knot=q=>[x+lean*q*q,y+q*h,z+.34*q];
      const rings=low?28:52;
      limb([knot(0),knot(.42),knot(1)],Array.from({length:rings+1},(_,j)=>
        size*(.255-.11*j/rings+.023*(j%2))),low?7:10,z,true);
      add(oval,'#716040',x+lean,y+h-.06,z+.34,.29,.37,.29);
      add(fan,'#ffffff',x+lean,y+h,z+.34,size,size,size,palmLeaf,[0,z,0]);
    }
    for(const [side,z,size] of [[1,-79,.91],[-1,-86,1.08],[1,-98,1.17],[-1,-109,.91],[1,-112,1.03]]){
      const x=axis(z)+side*7.25;
      palm(x,z,6.8*size,-side*.78*size);
      blocks.push(rect(x,z,.45,.45));
    }
    for(const args of palms)palm(...args);
    // The small evergreens at the quay retain a narrow silhouette.
    for(const [x,z,h] of spires){
      const y=height(x,z);
      limb([[x,y,z],[x+.1,y+h*.5,z],[x+.19,y+h*.95,z+.12]],[.19,.13,.06,.005],7,z);
      for(let j=0;j<(low?14:24);j++){
        const u=j/(low?14:24),a=j*2.4+z,r=h*(.105-.088*u);
        const Y=y+h*(.42+.49*u);
        const anchor=[x+.13,Y,z+.07],target=[x+.13+r*Math.sin(a),Y+.34,z+r*Math.cos(a)];
        const tone=['#377352','#618c41','#85a957'][j%3];
        if(richCrown||j%4===0)sprout(anchor,target,tone,.42+r,needleBranchlets);
        else canopyCluster(anchor,target,tone,.42+r,true);
      }
    }
    finishWood();
    for(let z=26;z>=-97;z-=5.7){
      const x=axis(z)+(rand()-.5)*2.2;
      box('#f7e5ac',axis(z),height(x,z)+.024,z,.085,.009,1.63,lit,[-.059,0,0]);
      for(let j=0;j<28;j++){
        const q=z+rand()*5,u=axis(q)+(rand()<.5?-1:1)*(3.1+rand()*1.3);
        add(leaf,pick(['#ffdac9','#eba369','#cf8b4d','#d7cf75']),u,height(u,q)+.028,q,.035,.007,.079,basic,[0,rand()*pi,0]);
      }
    }
    // Bed each kerbstone and paint stripe on the grade. Leave small joints
    // between blocks, with recessed iron slots at the rainwater inlets.
    for(let z=-112;z<50;z+=1.225){
      const yaw=Math.atan2(axis(z+1)-axis(z-1),2);
      const pitch=-Math.atan((height(0,z+1)-height(0,z-1))*.5);
      for(const s of [-1,1]){
        const x=axis(z)+s*4.58,y=height(x,z),rot=[pitch,yaw,0];
        box('#b6a48c',x,y+.075,z,.21,.172,1.21,lit,rot);
        box('#e5cda6',x,y+.167,z,.176,.017,1.207,lit,rot);
        box('#625f57',x-s*.212,y+.013,z,.215,.01,1.214,lit,rot);
        if(Math.abs(z%9.8)<.62){
          box('#252a30',x-s*.306,y+.023,z,.36,.015,.67,lit,rot);
          for(let j=-4;j<=4;j++){
            const Z=z+.066*j;
            box('#656459',axis(Z)+s*4.274,height(x,Z)+.034,Z,.317,.013,.025,lit,rot);
          }
        }
      }
    }
    for(const z of [25,-32,-84])for(let j=-4;j<=4;j++){
      box('#f7e9c9',axis(z)+j*.88,height(0,z)+.012,z,.43,.009,2.12,lit,[-.059,0,0]);
    }
    // Paired sprays keep individual florets visible from both the bike
    // and the pavement without adding a mesh per petal.
    const bloomMap=canvas(256,256,g=>{
      for(let j=0;j<38;j++){
        const r=Math.sqrt(37-j)*16,a=j*2.4,x=128+r*Math.cos(a),y=128+r*Math.sin(a);
        for(let i=0;i<5;i++){
          const b=a+tau*i/5,v=Math.floor(210+31*Math.sin(b)-.29*(y-128));
          g.fillStyle='rgb('+v+','+v+','+v+')';
          g.beginPath();g.ellipse(x+10*Math.cos(b),y+10*Math.sin(b),12,8,b,0,tau);g.fill();
        }
        g.fillStyle='#ffe685';g.beginPath();g.arc(x,y,5,0,tau);g.fill();
      }
    });
    const blooms=new T.MeshBasicMaterial({map:bloomMap,alphaTest:.34,side:T.DoubleSide});
    function blossom(c,x,y,z,r){
      for(const angle of [0,pi/2])add(plane,c,x,y,z,r,r,1,blooms,[-.44,angle+x,0,'YXZ']);
    }
    // Tree wells on the pavement, with planted borders and enamel lamps.
    const shadeDisc=canvas(128,128,g=>{
      const grad=g.createRadialGradient(64,64,4,64,64,64);
      grad.addColorStop(0,'#142435ac');grad.addColorStop(1,'#24404800');
      g.fillStyle=grad;g.fillRect(0,0,128,128);
    });
    const soft=new T.MeshBasicMaterial({map:shadeDisc,transparent:true,depthWrite:false,side:T.DoubleSide});
    const shadeAt=(x,z,w,d)=>add(plane,'#ffffff',x,height(x,z)+.147,z,w,d,1,soft,[-pi/2-.059,0,0]);
    for(const [i,[side,z]] of trees.entries()){
      const x=axis(z)+side*5.78,y=height(x,z);
      shadeAt(x+.39,z+.34,3.6,3.8);
      add(round,'#604f45',x,y+.108,z,.63,.12,.63);
      for(let j=0;j<12;j++){
        const a=j*tau/12;
        add(cube,'#aa9786',x+.66*Math.sin(a),y+.16,z+.66*Math.cos(a),.35,.14,.12,lit,[0,a,0]);
        const X=x+.47*Math.sin(a),Z=z+.47*Math.cos(a);
        add(plane,j%2?'#609546':'#8bb956',X,y+.37,Z,.68,.62,1,foliage,[.34,a,0]);
        if(j%2)blossom(i%3?'#fff0ac':'#ffbacc',X,y+.51+.09*Math.sin(j),Z,.205);
      }
      if(i%3===1||z===-39||z===-46)continue;
      const Z=z-2.12,X=axis(Z)+side*5.36,Y=height(X,Z);
      blocks.push(rect(X,Z,.28,.28));
      shadeAt(X,Z,1.2,1.3);
      for(const [v,r,h,c] of [[.43,.161,.71,ink],[1.99,.062,2.83,ink],[.83,.11,.12,gold],[3.31,.11,.12,gold],[3.54,.071,.48,ink]]){
        add(rod,c,X,Y+v,Z,r,h,r);
      }
      const head=X-side*.63;
      for(let j=0;j<8;j++){
        const at=k=>[X-side*.315*(1-Math.cos(k*pi/8)),Y+3.58+.32*Math.sin(k*pi/8),Z];
        line(at(j),at(j+1),.037,ink);
      }
      add(oval,'#ffe5ad',head,Y+3.34,Z,.197,.279,.197);
      for(let k=0;k<4;k++){
        const a=k*pi/2+.4;
        line([head+.191*Math.sin(a),Y+3.49,Z+.191*Math.cos(a)],
          [head+.1*Math.sin(a),Y+3.1,Z+.1*Math.cos(a)],.012,ink);
      }
      add(round,ink,head,Y+3.56,Z,.226,.072,.226);
      add(oval,gold,head,Y+3.62,Z,.137,.083,.137);
      add(round,ink,head,Y+3.08,Z,.083,.081,.083);
    }
    // Layers of shutters, climbing roses and turquoise copperwork.
    function flowers(x,y,z,r){
      for(let j=0;j<7;j++){
        const a=j*2.4,cx=x+r*Math.sin(a),cz=z+r*Math.cos(a),cy=y+rand()*.46;
        add(plane,pick(['#4a783d','#5e8f56','#305a42']),cx,cy,cz,1.1,.92,1,foliage,[0,a,0]);
        blossom(pick(['#ffbdab','#f18795','#f6e1ec','#afabef']),cx+.15*Math.sin(a),cy+.19,cz+.14*Math.cos(a),.309);
      }
    }
    // Laundry pinned above a few inhabited balconies. The top edge stays on the line.
    const linen=new T.PlaneGeometry(1,1,10,10);
    const weave=canvas(128,128,g=>{
      g.fillStyle='#fffcf3';g.fillRect(0,0,128,128);
      g.fillStyle='#aca998';for(const y of [109,116])g.fillRect(0,y,128,3);
    });
    const cloth=new T.MeshLambertMaterial({map:weave,side:T.DoubleSide});
    cloth.onBeforeCompile=shader=>{
      shader.uniforms.dayTime=t;
      shader.vertexShader=windGLSL+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 pin=instanceMatrix[3].xyz;
        float drop=1.-uv.y;
        float wave=air(pin.z)+.25*sin(dayTime*.93+pin.z+uv.x*4.);
        float fold=sin(uv.x*19.+drop*wave);
        transformed.z+=drop*(.16*wave+.044*fold);
        transformed.y+=drop*(.023*wave*wave+.013*fold);
        vColor.rgb*=.94+.095*fold;
      `);
    };
    // A virtual recess behind the original mullions. The far wall and drapes
    // move at different depths, with sky reflection strongest at grazing angles.
    const glass=new T.MeshBasicMaterial();
    glass.onBeforeCompile=shader=>{
      shader.uniforms.skyNoise={value:grain};
      const vary='varying vec2 pane;varying vec3 world;varying float turn;\n';
      shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        pane=uv;
        world=(instanceMatrix*vec4(position,1.)).xyz;
        turn=sign(instanceMatrix[2].x);
      `);
      shader.fragmentShader=vary+'uniform sampler2D skyNoise;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eye=normalize(cameraPosition-world);
        vec2 slope=vec2(turn*eye.z,-eye.y)/max(.22,abs(eye.x));
        vec2 uvRoom=pane+slope*vec2(.56,.37);
        float warmth=vColor.r;
        float back=1.-smoothstep(.41,.52,max(abs(uvRoom.x-.5),abs(uvRoom.y-.5)));
        vec3 room=mix(vec3(.024,.038,.045),vec3(.83,.42,.135),warmth);
        room*=.16+back*(.6+.36*smoothstep(.05,.8,uvRoom.y));
        float shelf=1.-smoothstep(.0,.023,abs(uvRoom.y-.38));
        float books=step(.38,uvRoom.y)*step(uvRoom.y,.46+.09*fract(sin(floor(uvRoom.x*16.))*733.));
        room*=1.-back*(.67*shelf+.55*books*(.6+.35*sin(floor(uvRoom.x*16.))));
        float fold=pane.x+.037*slope.x;
        float drape=smoothstep(.27,.32,abs(fold-.5)+.04*sin(pane.y*6.+warmth));
        room=mix(room,vec3(.74,.54,.32)*(.13+.21*warmth)*(.72+.28*cos(fold*81.)),drape);
        vec2 sky=vec2(eye.z,-eye.y)+vec2(world.z*.023,world.y*.033);
        float canopy=texture2D(skyNoise,sky*.061).r+.33*texture2D(skyNoise,sky*.25).r;
        float gap=smoothstep(.54,.79,canopy-eye.y*.72);
        vec3 image=mix(vec3(.028,.113,.097),vec3(.215,.45,.67),gap);
        float rim=pow(1.-abs(eye.x),3.);
        outgoingLight=mix(room,image,.16+.68*rim);
        outgoingLight*=.46+.54*smoothstep(0.,.075,min(min(pane.x,1.-pane.x),1.-pane.y));
        #include <opaque_fragment>`);
    };
    const arch=new T.Shape();
    arch.moveTo(-.5,0);arch.lineTo(-.5,.66);
    arch.absellipse(0,.66,.5,.34,pi,0,true);arch.lineTo(.5,0);
    const curved=new T.ShapeGeometry(arch,16),flat=new T.PlaneGeometry().translate(0,.5,0);
    const st=curved.attributes.uv;
    for(let i=0;i<st.count;i++)st.setX(i,st.getX(i)+.5);
    function storefront(lot,front,y,s){
      const bays=Math.floor(lot.width/2.4),pitch=lot.width/bays;
      for(let f=0;f<lot.floors;f++)for(let i=0;i<bays;i++){
        const z=lot.z+s*((i+.5)*pitch-lot.width/2);
        const door=!f&&(i===Math.floor(bays/2)||lot.shop&&i%2===0);
        const bow=door||f===lot.floors-1&&lot.style%2===0;
        const h=door?2.67:!f&&lot.shop?2.1:1.69;
        const w=door?1.43:!f&&lot.shop?1.39:1.05;
        const base=y-.42+(door?.7:f?f*3.04+1.14:1.08);
        const warm=!f&&lot.shop||Math.sin(z*67+f*173)>.83;
        add(bow?curved:flat,warm?'#efbe82':'#524846',front-s*(bow?.098:.132),
          base+(bow?.1:.09),z,w-(bow?.16:.15),h-(bow?.21:.18),1,glass,[0,-s*pi/2,0]);
        if(!f&&lot.shop){
          // Timber kick plate and brass edging under the shop windows.
          const X=front-s*.168;
          box('#583932',X,base+.19,z,.045,.39,w-.09);
          box('#bd9457',X,base+.39,z,.058,.025,w-.065);
          box('#845442',X-s*.032,base+.2,z,.026,.26,w-.24);
        }
      }
    }
    let balcony=0;
    for(const lot of lots){
      const {x,z,width,depth,floors}=lot,s=Math.sign(x),front=x-s*depth/2,y=height(x,z);
      if(z> -65)storefront(lot,front,y,s);
      const top=y+.58+floors*3.04;
      box(cream,front-s*.18,top,z,.62,.26,width+.68);
      for(let f=1;f<floors;f++){
        const Y=y+f*3.04+.68;
        box(cream,front-s*.15,Y,z,.35,.14,width);
        if((f+floors)%2)continue;
        for(const j of [-1,1]){
          const Z=z+j*width*.29;
          box('#a36351',front-s*.35,Y+.16,Z,.58,.31,2.1);
          flowers(front-s*.59,Y+.24,Z,.47);
        }
      }
      // Bent downpipes, balcony rails and a row of shaded street-facing windows.
      const edge=z-width*.46;
      line([front-s*.16,y,edge],[front-s*.16,top,edge],.073,'#4e756e');
      for(let f=1;f<floors;f++){
        const Y=y+f*3.04+.7;
        for(const j of [-1,1]){
          const Z=z+j*width*.29;
          box(ink,front-s*.72,Y+.75,Z,.056,.054,2.16);
          for(let k=-3;k<=3;k++)box(ink,front-s*.72,Y+.39,Z+k*.34,.037,.73,.036);
          box(cream,front-s*.39,Y,Z,.79,.12,2.24);
        }
      }
      if(floors>=2&&(balcony++%4===1||Math.abs(z+46.1)<.2)){
        const Y=y+5.26,X=front-s*1.04,Z=z+(z< -40?-1:1)*width*.29;
        for(const j of [-1,1]){
          line([front,Y,Z+j*1.31],[X,Y,Z+j*1.31],.024,ink);
        }
        line([X,Y,Z-1.31],[X,Y,Z+1.31],.009,wood);
        for(let k=0;k<3;k++){
          const h=[.64,1.06,.48][k],w=[.54,.86,.41][k],q=Z+[-.82,0,.8][k];
          add(linen,[cream,balcony%8===2?'#97c5de':'#ffb694','#fcf7df'][k],
            X,Y-h/2,q,w,h,1,cloth,[0,pi/2,0]);
          for(const j of [-1,1])box('#ac7244',X,Y-.015,q+j*w*.39,.044,.103,.026);
        }
      }
      if(z>0||z< -65)for(let i=0;i<5;i++)flowers(front-s*.32,y+.46+i*.66,z+width*.44+.27*Math.sin(i),.39);
      if(z< -20&&z> -57)continue;
      for(let j=-1;j<=1;j++)for(let f=0;f<floors;f++){
        const X=x+j*depth*.29,Y=y+1.58+f*3.04,Z=z+width*.5;
        box('#40576a',X,Y,Z+.045,1.19,1.92,.084);
        for(const b of [-1,1]){
          box(copper,X+b*.89,Y,Z+.09,.49,1.98,.085);
          for(let k=0;k<6;k++)box('#376263',X+b*.89,Y+.29*k-.77,Z+.14,.46,.047,.06);
        }
        box(cream,X,Y-.96,Z+.09,1.55,.13,.23);
        box(cream,X,Y+.24,Z+.12,1.22,.059,.06);box(cream,X,Y,Z+.13,.06,1.9,.05);
      }
    }
    function belvedere(x,z,y,r,h,roof){
      add(round,'#f4dec3',x,y+h/2,z,r,h,r);
      for(let j=0;j<12;j++){
        const a=j*tau/12,dx=Math.sin(a),dz=Math.cos(a);
        for(let k=0;k<3;k++){
          const Y=y+(k+.5)*h/3;
          add(cube,'#4e697a',x+dx*r,Y,z+dz*r,r*.29,h*.19,.095,lit,[0,a,0]);
          add(cube,cream,x+dx*(r+.09),Y,z+dz*(r+.09),.067,h*.19,.07,lit,[0,a,0]);
        }
      }
      for(let j=0;j<=3;j++)add(round,cream,x,y+j*h/3,z,r*1.09,.23,r*1.09);
      add(oval,roof,x,y+h,z,r*1.04,r*1.23,r*1.04);
      add(round,copper,x,y+h+r*1.2,z,r*.24,r*.47,r*.24);
      add(oval,gold,x,y+h+r*1.5,z,r*.24,r*.28,r*.24);
      line([x,y+h+r,z],[x,y+h+r*2,z],.042,gold);
      for(let i=0;i<8;i++){
        const a=i*pi/4;
        add(oval,cream,x+r*.93*Math.cos(a),y+h+r*.52,z+r*.93*Math.sin(a),.31,.39,.31);
      }
    }
    belvedere(18.91,25.24,height(19,25)-.18,2.83,10.4,'#e68c76');
    blocks.push(rect(18.91,25.24,5.54,5.54));
    belvedere(-13.87,-63.1,height(-14,-63)-.31,2.56,11.3,copper);
    blocks.push(rect(-13.87,-63.1,4.98,4.98));
    // Curved contact wires lead through the valley town.
    for(const s of [-1,1]){
      const pole=i=>[axis(-57-i*12)+s*6.77,height(0,-57-i*12)+6.37,-57-i*12];
      for(let i=0;i<5;i++){
        const a=pole(i);line([a[0],a[1]-6.4,a[2]],a,.093,'#514944');
        line([a[0]-.86,a[1]-.24,a[2]],[a[0]+.86,a[1]-.24,a[2]],.068,ink);
        blocks.push(rect(a[0],a[2],.22,.22));
        if(i===4)break;
        const b=pole(i+1);
        for(const u of [-.64,.64]){
          const at=q=>[a[0]+(b[0]-a[0])*q+u,a[1]+(b[1]-a[1])*q-.14-2.76*q*(1-q),a[2]-12*q];
          for(let j=0;j<10;j++)line(at(j/10),at((j+1)/10),.018,ink);
        }
      }
    }
    function bench(x,z,side){
      const y=height(x,z)+(side ? .075 : .04);
      function part(a,h,b,w,v,d,c){box(c,x+(side?b:a),y+h,z+(side?a:(-b)),side?d:w,v,side?w:d)}
      for(let j=-2;j<=2;j++)part(0,.4,j*.122,2.14,.075,.112,wood);
      for(let j=0;j<3;j++)part(0,.62+.155*j,-.285,2.14,.12,.075,wood);
      for(const j of [-1,1]){
        part(j*.85,.46,-.29,.078,.92,.078,ink);
        part(j*.85,.19,.23,.078,.38,.078,ink);
      }
    }
    bench(-7.6,-46,true);bench(-4.72,-128.6,false);
    // A parked bus and shelter outside the central riding line.
    const stop=height(0,-46);
    for(const z of [-48.88,-43.12]){
      for(const x of [-8.63,-6.91])box(ink,x,stop+1.68,z,.083,3.35,.083);
    }
    box('#275756',-7.84,stop+3.32,-46,2.64,.19,6.75);
    box(cream,-6.53,stop+3.24,-46,.071,.22,6.68);
    sign(-6.43,stop+2.77,-46,pi/2,3.76,.72,'山麓站   ·   往旧港','#2c625a');
    box(ink,-8.66,stop+1.58,-46,.08,2.94,6);
    for(let j=0;j<5;j++)box(j%2?'#7db4aa':'#d6c997',-8.6,stop+1.75,-48.32+j*1.16,.05,1.77,1.06);
    const bus=(c,x,y,z,w,h,d,m)=>add(cube,c,3.47+x,height(x,-44+z)+y,-44+z,w,h,d,m,[-.059,0,0]);
    bus('#608c7e',0,.76,0,2,1.06,7.52);bus('#fff2cc',0,1.99,0,2.04,1.72,7.55);
    bus('#f5b244',0,1.21,0,2.08,.17,7.61);bus('#e2e4d5',0,2.93,0,2.13,.17,7.67);
    for(const s of [-1,1]){
      bus('#274858',0,2,s*3.79,1.82,1.07,.06);
      bus(cream,s*.72,.73,3.8,.29,.18,.09,basic);
      for(let i=-3;i<=3;i++){
        bus('#314e5a',s*1.03,2.04,i*1.04,.052,1.16,.93);
        bus('#81b0b3',s*1.065,2.4,i*1.04,.018,.26,.9);
      }
      for(const z of [-2.42,2.42])for(const [r,c] of [[.46,ink],[.23,'#abaea5']])
        add(round,c,3.47+s*(r>.3?1:1.05),height(0,-44+z)+.46,-44+z,r,.16,r,lit,[0,0,pi/2]);
    }
    bus(ink,0,.35,3.82,2.07,.17,.12);
    bus('#cbd8d2',0,2.29,3.84,1.8,.12,.045);
    bus(ink,0,1.94,3.85,.043,.97,.04);
    for(let j=0;j<4;j++)bus(ink,0,.63+j*.081,3.82,.84,.04,.06);
    for(const s of [-1,1]){
      bus(ink,s*1.1,2.46,3.63,.41,.046,.09);
      bus(ink,s*1.26,2.29,3.64,.15,.31,.095);
      bus('#f09d37',s*.73,.94,3.81,.26,.085,.072,basic);
      line([3.47+s*.14,height(0,-40)+1.49,-40.08],
        [3.47+s*.79,height(0,-40)+1.72,-40.08],.017,ink);
    }
    sign(3.47,height(0,-40.17)+2.65,-40.13,0,1.56,.28,'02  ·  山 麓','#233b45');
    // Wooden pier with a landing that can be reached without opening the fields portal.
    box(wood,-3,pier-.26,-123.84,9.24,.49,16.36);
    const timber=canvas(1024,96,(g,w,h)=>{
      g.fillStyle='#dfc1a1';g.fillRect(0,0,w,h);
      for(let i=0;i<460;i++){
        const x=next()*w,y=next()*h;
        g.strokeStyle=i%3?'#64331c33':'#fff5dc70';
        g.beginPath();g.moveTo(x-220,y);g.bezierCurveTo(x-55,y-4,x+130,y+5,x+280,y);g.stroke();
      }
      for(const x of [18,340,684,1006])for(const y of [17,78]){
        g.fillStyle='#473528';g.beginPath();g.arc(x,y,3,0,tau);g.fill();
      }
    });
    const deck=new T.MeshLambertMaterial({map:timber});
    for(let i=0;i<62;i++)box(i%3?'#c59269':'#b3815d',-3,pier+.009,-115.81-i*.265,9.24,.075,.253,deck);
    for(const x of [-7.48,1.47]){
      for(let i=0;i<=6;i++)box(wood,x,pier+.13,-116-i*2.64,.19,1.62,.19);
      box(ink,x,pier+.8,-124,.085,.075,16.22);
    }
    for(const [x,z] of [[-1,-120],[-5.8,-117]]){
      box(wood,x,pier+.44,z,1,.81,.88);
      for(const k of [-1,1])box(cream,x+k*.37,pier+.45,z,.058,.825,.905);
    }
    sign(-4.48,pier+2.13,-115.38,0,3.21,.64,'栈桥  ↑    ·    麦田  →','#2f6a72');
    box(ink,-5.89,pier+1.06,-115.5,.099,2.12,.099);
    blocks.push(rect(-5.89,-115.5,.12,.12));
    for(const s of [-1,1])for(let x=2;x<=35;x+=2){
      const X=s<0?-6-x:x;
      box('#dac9ab',X,pier+.23,-115.82,1.98,.55,.42);
      box(cream,X,pier+.56,-115.82,2,.11,.49);
    }
    const water=new T.Mesh(new T.PlaneGeometry(312,112),new T.ShaderMaterial({
      uniforms:{time:t,bankImage:{value:null},bankVisible:{value:0},grain:{value:grain}},
      vertexShader:`varying vec3 p;varying vec4 clip;
        void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=clip=projectionMatrix*viewMatrix*w;}`,
      fragmentShader:`varying vec3 p;varying vec4 clip;
        uniform float time,bankVisible;uniform sampler2D bankImage,grain;
        float band(float phase){return 1.-smoothstep(.7,3.14,fwidth(phase));}
        void main(){
          vec3 eye=normalize(cameraPosition-p);
          // Multiple independent travelling waves with screen-footprint filtering.
          float a=dot(p.xz,vec2(1.42,2.3))-time*1.44;
          float b=dot(p.xz,vec2(-3.73,5.91))-time*2.67;
          float c=dot(p.xz,vec2(11.7,14.2))-time*4.1;
          float d=dot(p.xz,vec2(-19.1,9.1))+time*4.7;
          vec2 slope=vec2(.022,.035)*cos(a)*band(a)+vec2(-.028,.045)*cos(b)*band(b)
            +vec2(.018,.022)*cos(c)*band(c)+vec2(-.013,.009)*cos(d)*band(d);
          vec3 n=normalize(vec3(slope.x,1.,slope.y));
          vec3 ray=reflect(-eye,n);
          float facing=clamp(dot(eye,n),0.,1.);
          float fresnel=.0204+.9796*pow(1.-facing,5.);
          float detail=texture2D(grain,p.xz*.023+slope*.12).r;
          vec3 deep=mix(vec3(.035,.19,.22),vec3(.057,.24,.255),detail);
          // The shallow landing and pilings absorb less blue-green light.
          float landing=(1.-smoothstep(.4,5.5,abs(p.x+3.)))*smoothstep(-134.,-129.,p.z)*(1.-smoothstep(-118.,-114.,p.z));
          float shore=(1.-smoothstep(0.,8.,abs(p.z+116.)))+landing*.45;
          vec3 below=mix(deep,vec3(.13,.29,.26),clamp(shore,0.,1.));
          float h=max(0.,ray.y);
          vec3 reflected=mix(vec3(.77,.86,.91),vec3(.24,.49,.69),1.-exp(-4.4*h));
          if(bankVisible>.001){
            vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
            vec2 border=min(uv,1.-uv);
            float warp=smoothstep(.0,.028,min(border.x,border.y));
            vec2 offset=slope*vec2(.11,.28)*warp;
            reflected=texture2D(bankImage,clamp(uv+offset,.001,.999)).rgb;
          }
          // Water stays blue-green at steep incidence and mirrors the actual sky,
          // boats and bridge at grazing incidence; no artificial cyan wash.
          vec3 color=mix(below,reflected,clamp(.17+.81*fresnel,0.,.98));
          vec3 sunlight=normalize(vec3(-.34,.68,-1.06));
          float glint=pow(max(0.,dot(n,normalize(eye+sunlight))),210.);
          float silver=.62+.38*cos(c+b);
          color+=vec3(.92,.77,.53)*glint*silver*.36;
          float span=abs(p.z+149.);
          float arch=abs(mod(p.x+.16*slope.x+3.6,7.2)-3.6);
          color*=1.-.23*smoothstep(2.65,3.45,arch)*exp(-.19*span);
          float haze=1.-exp(-.0035*length(cameraPosition-p));
          gl_FragColor=vec4(mix(color,vec3(.60,.76,.85),haze*.62),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }));
    water.rotation.x=-pi/2;water.position.set(0,pier-.61,-171.76);root.add(water);
    coastReflection(T,scene,water,sky,quality.vegetation??1);
    // Tapered hulls, wheelhouses, a foremast and mooring lines.
    function boat(x,z,c){
      const y=pier-.54;
      for(let i=0;i<22;i++){
        const a=i/21,w=1.41*(1-.94*Math.pow(Math.abs(2*a-1),2.3));
        box(c,x,y+.21,z+i*.42-4.41,2*w,.84,.423);
        box(cream,x,y+.59,z+i*.42-4.41,2*w+.07,.11,.43);
        box(wood,x,y+.65,z+i*.42-4.41,1.87*w,.04,.43);
      }
      box(cream,x,y+1.45,z-.68,1.88,1.7,2.67);
      box('#2d6571',x,y+1.75,z-.68,1.92,.69,2.69);
      box(c,x,y+2.38,z-.68,2.28,.16,2.98);
      for(const s of [-1,1])for(let j=-1;j<2;j++)box(cream,x+s*.966,y+1.75,z-.68+j*1.21,.08,.87,.084);
      line([x,y,z-2.3],[x,y+6.42,z-2.3],.049,wood);
      for(const s of [-1,1])line([x,y+6.22,z-2.3],[x,y+.83,z+s*4],.016,ink);
      box(c,x+.59,y+5.87,z-2.3,1.2,.62,.03);
    }
    boat(4.21,-123.64,'#bd5440');boat(-11.1,-129,copper);boat(19,-142,'#d78b50');
    // Displaced foothills taper into the haze behind the old town.
    const ridges=canvas(1024,512,(g,w,h)=>{
      g.fillStyle='#d6ded7';g.fillRect(0,0,w,h);
      for(let j=0;j<27000;j++){
        const x=next()*w,y=next()*h,r=1+next()*5;
        g.fillStyle=j%3?'#2446433c':'#ffefab65';
        g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*.71,y+r);g.lineTo(x-r*.71,y+r);g.fill();
      }
    });
    ridges.wrapS=ridges.wrapT=T.RepeatWrapping;ridges.repeat.set(6,2);
    const mountains=new T.MeshBasicMaterial({map:ridges,vertexColors:true,side:T.DoubleSide});
    for(let k=0;k<3;k++){
      const ridge=new T.PlaneGeometry(310,1,low?210:360,24);
      const points=ridge.attributes.position,colors=[];
      for(let i=0;i<points.count;i++){
        const x=points.getX(i),v=points.getY(i)+.5;
        const peak=19+9*k+5*Math.sin(.085*x+k)+3*Math.sin(.2*x+2*k)+1.1*Math.cos(x*.55)+next()*1.4;
        points.setXYZ(i,x,pier-6+peak*v,-185-25*k-10*v+2*Math.cos(x*.16+v*3));
        const shade=.74+.17*Math.sin(x*.28-v*4)+.13*Math.sin(x*.62+v*3)+next()*.17;
        const col=new T.Color(['#478e77','#4f8ca3','#5783b0'][k]).multiplyScalar(shade+.28*v);
        colors.push(col.r,col.g,col.b);
      }
      ridge.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      root.add(new T.Mesh(ridge,mountains));
    }
    // A terraced town on the opposite shore, visible through the street canyon.
    for(let i=-15;i<=15;i++){
      const x=i*7,z=-171-rand()*12,h=6+rand()*7;
      const y=pier-1+Math.abs(i)*.41;
      box('#b4ac94',x,(y+pier-2)/2,z-3,7.12,y-pier+2,16);
      box(pick(['#f5d0a1','#f4e2cd','#efb8a2','#c3deda']),x,y+h/2,z,6.8,h,8);
      for(const s of [-1,1])add(cube,'#bd6b53',x+s*1.81,y+h+.54,z,4.11,.24,8.61,lit,[0,0,-s*.36]);
      for(let j=-1;j<=1;j++)for(let f=1;f<h/2.5;f++)box(ink,x+j*1.73,y+2.45*f,z+4.04,.79,1.29,.09);
      const shutter=pick(['#427075','#668878','#48658a']),pot=rand();
      for(const dir of [-1,1]){
        const X=x+dir*1.73;
        box(cream,X,y+1.74,z+4.2,1.36,.12,.45);
        box(shutter,X+.59*dir,y+2.45,z+4.1,.32,1.29,.08);
        box(ink,X,y+2.13,z+4.51,1.51,.07,.05);
        for(let a=-2;a<=2;a++)box(ink,X+a*.32,y+1.95,z+4.5,.033,.47,.04);
        if(pot>.36)box('#c65d44',X,y+1.86,z+4.34,.91,.19,.25);
      }
      box(cream,x+2.3,y+h+1.13,z,.55,1.85,.64);
      box('#874c3e',x+2.3,y+h+2.04,z,.73,.13,.79);
      for(let j=0;j<6;j++){
        const a=j*2.4;
        add(plane,j%2?'#78a04b':'#357768',x+3.2+.59*Math.sin(a),y+1.5+next(),z+4.81,3.1,4,1,foliage,[.2,a,0]);
      }
    }
    belvedere(-6,-155,pier-.9,3.75,17.6,'#609caa');
    box('#e2cdae',12,pier,-172,6.3,4.1,6.3);
    belvedere(12,-172,pier+2,2.65,21.4,'#bd8253');
    for(let i=-6;i<=6;i++){
      const x=i*7.2;
      box('#efe3ce',x,pier+2,-149,7.26,.56,2.04);
      box('#dbceac',x+3.6,pier+.44,-149,1.13,3.2,2);
      for(let k=0;k<12;k++){
        const pt=j=>[x+3.55*Math.cos(j*pi/12),pier-.31+2.13*Math.sin(j*pi/12),-147.98];
        line(pt(k),pt(k+1),.28,cream);
      }
    }
    for(const s of [-1,1])for(let k=0;k<15;k++){
      const z=41-k*10.9,x=s*(54+rand()*16);
      add(oval,pick(['#639887','#548d81','#81a075']),x,-11,z,21,17+rand()*18,25);
      if(z< -49){
        const u=s*(25+rand()*7),y=height(u,z)-1,h=7+rand()*7;
        box('#eee1cd',u,y+h/2,z,7,h,8.72);
        box('#526478',u,y+h,z,7.35,.28,9.1);
        for(let f=1;f<4;f++)for(const j of [-1,0,1])box('#5d8290',u-s*3.51,y+f*1.74,z+j*2.1,.08,1.12,1.25);
        blocks.push(rect(u,z,7,8.72));
      }
    }
    // Shafts are anchored to gaps on the sunny side. Fade before crossing the camera.
    const shafts=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
      uniforms:{dayTime:t},
      vertexShader:windGLSL+`
        varying vec2 st;varying float strength;
        void main(){
          st=uv;
          vec4 p=instanceMatrix*vec4(position,1.);
          float gust=air(instanceMatrix[3].z);
          p.x+=.14*gust;
          vec4 view=modelViewMatrix*p;
          strength=(.81+.16*gust)*smoothstep(.6,3.,-view.z)*(1.-smoothstep(16.,48.,-view.z));
          gl_Position=projectionMatrix*view;
        }`,
      fragmentShader:`
        varying vec2 st;varying float strength;
        void main(){
          float x=(st.x-.5)*mix(1.45,2.1,st.y);
          float beam=exp(-7.*x*x)+.58*exp(-205.*(x-.23)*(x-.23))+.41*exp(-103.*(x+.37)*(x+.37));
          float fade=smoothstep(0.,.33,st.y)*(1.-smoothstep(.59,1.,st.y));
          vec3 light=mix(vec3(.88,.95,.99),vec3(1.,.94,.73),st.y);
          gl_FragColor=vec4(light,.146*strength*beam*fade);
        }`});
    for(const [s,z] of trees){
      if(s>0)continue;
      add(plane,cream,axis(z)-1.5,height(0,z)+3.9,z+4,4.2,10.4,1,shafts,[0,0,.58]);
    }
    // A soft, sparse layer of backlit seeds. One instanced draw for the avenue.
    const pollen=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{dayTime:t},
      vertexShader:windGLSL+`
        varying vec2 st;varying float glow;
        void main(){
          st=uv;
          vec3 p=instanceMatrix[3].xyz;
          float phase=p.z*3.7+p.x;
          float gust=air(p.z);
          p.x+=.65*gust+.36*sin(phase+dayTime*.21);
          p.y+=.31*sin(phase+dayTime*.32);
          p.z+=.48*sin(dayTime*.19+phase);
          vec4 view=modelViewMatrix*vec4(p,1.);
          glow=(.58+.42*sin(dayTime*.52+phase))*smoothstep(.4,1.7,-view.z)*(1.-smoothstep(8.,26.,-view.z));
          view.xy+=position.xy*instanceMatrix[0].x;
          gl_Position=projectionMatrix*view;
        }`,
      fragmentShader:`
        varying vec2 st;varying float glow;
        void main(){
          vec2 d=st-.5;float r=dot(d,d);
          gl_FragColor=vec4(1.,.96,.73,glow*(.4*exp(-18.*r)+.7*exp(-124.*r)));
        }`});
    const coastSeed=bud;
    for(let i=0;i<(low?340:610);i++){
      const z=36-next()*152,r=.085+next()*.138;
      add(plane,cream,axis(z)+next()*11-5.5,height(0,z)+.42+next()*5.8,z,r,r,1,pollen);
    }
    // The film picks up the sky above, a darker horizon and two moving highlights.
    const film=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{dayTime:t},
      vertexShader:`varying vec3 n,eye;varying float phase;
        void main(){
          vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
          phase=instanceMatrix[3].z*1.7;
          n=normalMatrix*normal;eye=-p.xyz;gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`uniform float dayTime;varying vec3 n,eye;varying float phase;
        void main(){
          vec3 N=normalize(n),V=normalize(eye);
          float facing=clamp(dot(N,V),0.,1.);
          float rim=pow(1.-facing,1.42);
          float drift=sin(phase+dayTime*.31+2.*N.x);
          float thickness=2.7*abs(N.y+.31*N.x)+.68*drift+.43*sin(9.*N.x-5.*N.y);
          vec3 tint=.62+.38*cos(7.*facing+thickness+vec3(.1,2.2,4.3));
          float glint=pow(max(0.,dot(N,normalize(vec3(-.48+.07*drift,.6,.64)))),99.);
          float arc=pow(max(0.,dot(N,normalize(vec3(.29,-.8,.46)))),37.);
          float skyBand=smoothstep(.12,.75,N.y);
          vec3 col=mix(tint,vec3(.86,.96,1.),.4*skyBand)+vec3(.8,.67,.48)*glint+.5*arc;
          float fade=smoothstep(.38,1.25,eye.z)*(1.-smoothstep(19.,40.,eye.z));
          gl_FragColor=vec4(col,fade*(.018+.14*skyBand+.82*rim+glint+.36*arc));
        }`});
    const bubbles=[
      {x:2.3,z:28,phase:1.4,r:.171},{x:2.86,z:28.4,phase:2.3,r:.077},
      {x:-3.8,z:-47,phase:2.92,r:.137},{x:-3.4,z:-46,phase:1.42,r:.08},
      {x:-2.73,z:-46.6,phase:1.91,r:.049}
    ];
    const drifting=low?32:52;
    const bubbleMesh=new T.InstancedMesh(new T.SphereGeometry(1,low?16:richCrown?28:22,low?12:richCrown?18:14),film,drifting+bubbles.length);
    bubbleMesh.frustumCulled=false;root.add(bubbleMesh);
    for(let i=0;i<drifting;i++){
      const z=31-157*Math.floor(i/2)/(drifting/2-1);
      const x=z< -112?-3:axis(z)+3.2*Math.sin(1.34*Math.floor(i/2)-.7);
      bubbles.push({x:x+i%2*.74,z:z+i%2*1.18,phase:next()*tau,r:i%2?.042+next()*.052:.105+next()*.096});
    }
    bud=coastSeed;
    // Extend the old viaduct into grass headlands. The tram reverses behind the ridge.
    for(const s of [-1,1]){
      for(let j=0;j<5;j++){
        const x=s*(59+j*9),z=-149+Math.sin(j*2)*4,h=11+j*1.15;
        add(oval,'#849da0',x,pier-4,z,13,h,14);
        add(oval,j%2?'#97bb69':'#81ac68',x,pier-2.6,z,12.9,h,13.9);
        for(let n=0;n<7;n++){
          const X=x+(next()-.5)*10,Z=z+(next()-.5)*8,Y=pier+h-3.6;
          line([X,Y-1,Z],[X,Y+2,Z],.12,wood);
          for(let f=0;f<4;f++)add(plane,f%2?'#488661':'#96b954',X,Y+1.9+.26*f,Z,3.2,3.6,1,foliage,[.25,f*1.57,.32*f]);
        }
      }
    }
    for(const s of [-1,1]){
      box(ink,0,pier+2.31,-149+s*.56,96,.1,.09);
      box('#55606e',0,pier+3,-149+s*.96,96,.052,.054);
      for(let x=-46;x<=46;x+=2)box(ink,x,pier+2.62,-149+s*.96,.043,.78,.05);
    }
    for(let x=-45;x<=45;x+=9){
      line([x,pier+2,-149.89],[x,pier+6.32,-149.89],.047,ink);
      box(ink,x,pier+6,-149,.068,.072,2.13);
      if(x<45)for(let j=0;j<4;j++){
        const point=i=>[x+2.25*i,pier+5.97-.24*Math.sin(i*pi/4),-149];
        line(point(j),point(j+1),.018,ink);
      }
    }
    // A striped beacon sits on its own breakwater, to the right of the pier.
    const beacon=25,reef=-143;
    for(let i=0;i<27;i++){
      const a=i*2.4,r=1.29*Math.sqrt(i);
      add(leaf,i%2?'#72848c':'#a4b1ae',beacon+r*Math.cos(a),pier-.33,reef+r*.68*Math.sin(a),1.85,1.93-r*.12,1.72);
    }
    for(let i=0;i<5;i++){
      const r=2.1-.19*i;
      add(new T.CylinderGeometry(r-.19,r,2.12,24),i%2?'#cd5742':'#fff5dc',beacon,pier+1.84+i*2.11,reef,1,1,1);
      box(ink,beacon,pier+1.95+i*2.11,reef+r-.09,.39,.72,.16);
    }
    add(round,ink,beacon,pier+11.41,reef,1.84,.24,1.84);
    add(round,'#fff3ac',beacon,pier+12.38,reef,1.09,1.74,1.09,basic);
    for(let i=0;i<10;i++)add(rod,ink,beacon+1.12*Math.cos(i*tau/10),pier+12.38,reef+1.12*Math.sin(i*tau/10),.05,1.8,.05);
    add(new T.ConeGeometry(1.65,1.64,24),'#bd4937',beacon,pier+14,reef,1,1,1);
    add(rod,ink,beacon,pier+15,reef,.055,1.6,.055);
    // Separate moving meshes keep all windows, bogies and doors in one coordinate frame.
    const tram=new T.Group();root.add(tram);
    function flush(parent){
      for(const {geo,mat,items} of batches.values()){
        const mesh=new T.InstancedMesh(geo,mat,items.length);
        items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c)});
        mesh.computeBoundingSphere();parent.add(mesh);
      }
      batches.clear();
    }
    flush(root);
    // Cache sunlight in world space. Only the stationary street participates
    // in the bake, so bicycles, trams and birds never leave frozen shadows.
    const target=sun.target;
    target.position.set(0,0,-28); root.add(target);
    sun.position.set(-34,68,-106).add(target.position);
    sun.castShadow=true;
    const sh=sun.shadow;
    Object.assign(sh.camera,{left:-49,right:49,bottom:-58,top:58,near:12,far:232});
    sh.camera.updateProjectionMatrix();
    sh.normalBias=.024;sh.bias=-.00011;sh.radius=1.65;
    sh.autoUpdate=false;sh.needsUpdate=true;
    for(const mesh of root.children){
      const m=mesh.material;
      if(!mesh.isMesh||!m||m.transparent)continue;
      mesh.castShadow=(mesh.isInstancedMesh&&m!==glass)||m===palmLeaf||m===bark;
      mesh.receiveShadow=(!low||!mesh.isInstancedMesh)&&(m.isMeshLambertMaterial||m.isMeshStandardMaterial);
    }
    asphalt.addEventListener('dispose',()=>sh.dispose());
    let previous;
    scene.onBeforeRender=renderer=>{
      previous=renderer.shadowMap.enabled;
      renderer.shadowMap.enabled=true;
      if(!sh.map){
        const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
        const software=ext&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
        const limit=Math.min(renderer.capabilities.maxTextureSize,software?1536:low?2048:4096);
        sh.mapSize.set(limit,limit);
      }
    };
    scene.onAfterRender=renderer=>{renderer.shadowMap.enabled=previous};

    for(const center of [-4.55,4.55]){
      box('#267a73',center,1.34,0,8.89,2.07,1.68);
      box('#fff3cf',center,1.74,0,8.93,1.23,1.71);
      box('#5b707e',center,2.43,0,8.94,.18,1.78);
      box('#9caeb4',center,2.61,0,3.7,.25,1.29);
      for(const s of [-1,1]){
        box(ink,center+3*s,.23,0,1.47,.41,1.36);
        box('#254257',center+4.48*s,1.74,0,.04,.91,1.48);
        for(let j=-3;j<=3;j++){
          const x=center+j*1.215;
          if(Math.abs(j)===2)box('#42887a',x,1.31,s*.864,1.09,1.91,.041);
          box('#23405a',x,1.76,s*.89,.97,.89,.036);
          box('#95cddb',x,2.05,s*.914,.94,.22,.019);
        }
        box('#f7c461',center,.95,s*.86,8.9,.091,.038);
      }
      line([center,2.72,0],[center+.91,3.16,0],.039,ink);
      line([center+.91,3.16,0],[center,3.59,0],.039,ink);
    }
    flush(tram);
    const wings=new T.InstancedMesh(plane,new T.MeshBasicMaterial({side:T.DoubleSide,color:'#425e76'}),28);
    wings.frustumCulled=false;root.add(wings);
    const petalMap=canvas(64,64,g=>{
      g.fillStyle='#fff8f3';g.beginPath();g.moveTo(2,32);
      g.bezierCurveTo(20,1,62,-8,60,25);g.lineTo(54,32);
      g.bezierCurveTo(72,51,37,78,2,32);g.fill();
    });
    const petals=new T.InstancedMesh(plane,new T.MeshBasicMaterial({side:T.DoubleSide,map:petalMap,alphaTest:.35,color:'#ffdbdc'}),low?55:130);
    petals.frustumCulled=false;root.add(petals);
    const gustAt=(u,z)=>Math.sin(u*.29+z*.23)+.36*Math.sin(u*.51+z*.47);
    function breeze(u){
      tram.position.set(69*Math.sin(u*.082-.23),pier+2.36,-149);
      for(let i=0;i<7;i++){
        const a=u*.165+i*.16,x=17*Math.sin(a)-9+i*1.67,y=8.5+Math.sin(i*4.6)+Math.cos(a)*2.6,z=-152+Math.cos(a)*10-i;
        for(let j=0;j<4;j++){
          const side=j<2?-1:1,tip=j%2,flap=.36+.38*Math.sin(u*4.3+i);
          obj.position.set(x+side*(.17+tip*.29),y+.17*Math.sin(flap)+tip*.049,z+tip*.055);
          obj.rotation.set(.94,0,side*(flap-tip*.73));
          obj.scale.set(tip ? .29 : .39,tip ? .065 : .115,1);
          obj.updateMatrix();wings.setMatrixAt(i*4+j,obj.matrix);
        }
      }
      wings.instanceMatrix.needsUpdate=true;
      for(let i=0;i<petals.count;i++){
        const a=i*7.23+u*.42,fall=(u*(.041+.009*Math.sin(i))+i*.618)%1;
        const z=(i%2?24:-34)+11*Math.cos(i*3.7)+fall*3;
        obj.position.set(4.6*Math.sin(i*1.67)+1.27*gustAt(u,z)+.46*Math.sin(a),height(0,z)+6.7*(1-fall),z);
        const size=Math.min(1,fall*10,(1-fall)*12);
        obj.rotation.set(a,i,a*.4);obj.scale.set(.085*size,.058*size,1);
        obj.updateMatrix();petals.setMatrixAt(i,obj.matrix);
      }
      petals.instanceMatrix.needsUpdate=true;
    }
    // Street birds share two batches, including their contact shadows.
    const flock=[];
    function feeding(x,z,perch,count,curb=0){
      for(let i=0;i<count;i++){
        const X=x+(i-1)*.45,Z=z+[.42,-.38,.12][i],y=height(X,Z)+curb;
        const [px,py,pz]=perch(i);
        flock.push({x:X,y,z:Z,px,py,pz,phase:flock.length*2.39,delay:i*.23,
          duration:1.42+.13*i,progress:0,away:false,last:0,clear:0});
      }
    }
    // A pair of landing points on each lamp's curved arm.
    for(const [index,z] of [[0,29],[5,3],[9,-18],[15,-56],[18,-71],[21,-91]]){
      const [s,treeZ]=trees[index],Z=treeZ-2.12,X=axis(Z)+s*5.36;
      feeding(axis(z)+s*1.1,z,i=>[X-s*.315*(1-Math.cos((i+1)*pi/3)),
        height(X,Z)+3.61+.32*Math.sin((i+1)*pi/3),Z],2);
    }
    feeding(-5.48,-46,i=>[-6.84,stop+3.42,-46+(i-1)*.56],3,.14);
    const birds=new T.InstancedMesh(new T.SphereGeometry(1,10,7),lit,flock.length*24);
    const footprints=new T.InstancedMesh(plane,soft,flock.length);
    for(const m of [birds,footprints]){m.frustumCulled=false;root.add(m)}
    const pose=new T.Object3D(),pigment=new T.Color();
    let drawn=0;
    function part(color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
      obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);
      obj.updateMatrix();obj.matrix.premultiply(pose.matrix);
      birds.setColorAt(drawn,pigment.set(color));birds.setMatrixAt(drawn++,obj.matrix);
    }
    function animateBirds(u,player){
      drawn=0;let shadows=0;
      for(const b of flock){
        flight(b,u,still?null:player);
        const distance=player?Math.hypot(player.x-b.x,player.z-b.z):0;
        if(distance>32)continue;
        const a=u+b.phase,q=b.progress,s=q*q*(3-2*q),lift=Math.sin(pi*q);
        const step=a%5.7,hop=step<.68?Math.abs(Math.sin(step*pi/.34)):0;
        const peck=Math.max(0,Math.sin(a*3.6))**8*(1-s)*(1-lift);
        const x=b.x+(b.px-b.x)*s+.13*Math.cos(Math.min(1,step/.68)*2*pi)*(1-s);
        const z=b.z+(b.pz-b.z)*s;
        const y=b.y+(b.py-b.y)*s+.76*lift+.063*hop*(1-s);
        const heading=Math.atan2(b.px-b.x,b.pz-b.z);
        const turn=b.away?Math.max(0,1-6*q):Math.min(1,6*(1-q));
        const flying=Math.min(1,lift*5);
        pose.position.set(x,y,z);
        pose.rotation.set(0,heading+pi*turn+(1-flying)*(.72*Math.sin(a*.84)+.32*Math.sin(a*2.1)),0);
        pose.updateMatrix();
        const chest='#f5ddae',cap='#93502e',dark='#34272a',wing='#764730';
        part(wing,0,.124,0,.076,.079,.139,-.23);
        part(chest,0,.108,.038,.069,.063,.108,-.17);
        part(dark,0,.13,-.15,.046,.015,.098,.18);
        const head=.215-.112*peck-.025*flying+.006*Math.sin(a*5);
        part(chest,0,head,.091,.065,.061,.062);
        part(cap,0,head+.024,.084,.067,.051,.068);
        part(dark,0,head-.003,.158,.022,.016,.039,peck*.8);
        for(const side of [-1,1]){
          part(dark,side*.057,head+.005,.113,.013,.012,.013);
          part('#fffbde',side*.066,head+.01,.118,.004,.004,.004);
          part(dark,side*.061,head-.017,.082,.009,.016,.02);
          part('#a36737',side*.029,.039,.012,.007,.046,.007,-.26);
          part('#964f31',side*.029,.007,.03,.009,.007,.034);
          const flap=Math.sin(q*41)*1.02,span=.066+.088*flying;
          const dx=side*span*Math.cos(flap)*flying,dy=span*Math.sin(flap)*flying;
          const angle=side*(pi/2*(1-flying)+flying*flap);
          part(wing,side*.062+dx,.144+dy,-.029,.069+.1*flying,.022,.117-.05*flying,0,0,angle);
          part(dark,side*.064+dx*2,.145+2*dy,-.091,.042+.065*flying,.017,.082-.045*flying,0,0,angle);
          part('#e4bb88',side*.083+dx,.153+dy,-.032,.049+.067*flying,.024,.012,0,0,angle);
        }
        if(q<.42){
          const k=1-q/.42;
          obj.position.set(x,b.y+.016,z);obj.rotation.set(-pi/2-.059,0,0);
          obj.scale.set(.52*k,.4*k,1);obj.updateMatrix();footprints.setMatrixAt(shadows++,obj.matrix);
        }
      }
      birds.count=drawn;footprints.count=shadows;
      birds.instanceMatrix.needsUpdate=footprints.instanceMatrix.needsUpdate=true;
      if(birds.instanceColor)birds.instanceColor.needsUpdate=true;
    }
    function update(time,player){
      const u=still?0:time;t.value=u;
      breeze(u);
      animateBirds(u,player);
      for(let i=0;i<bubbles.length;i++){
        const {x,z,phase,r}=bubbles[i];
        const gust=gustAt(u,z);
        const lift=(u*.136+phase/tau)%1;
        obj.position.set(x+.7*gust+.49*Math.sin(phase+u*.17),
          height(x,z)+1.05+2.62*lift+.18*gust,z+.73*Math.sin(phase+u*.13));
        obj.rotation.set(0,0,0);
        obj.scale.setScalar(r*Math.min(1,lift*12,(1-lift)*12));
        obj.updateMatrix();bubbleMesh.setMatrixAt(i,obj.matrix);
      }
      bubbleMesh.instanceMatrix.needsUpdate=true;
    }
    update(0);
    const uhd=document.getElementById('last-day-uhd');
    const controller=motionController();
    function motion(player,paused,resize){
      controller.tick(player,paused,()=>{if(!uhd.checked)resize()});
    }
    const ratio=(w,h,dpr,mode,base)=>uhd.checked?uhdRatio(w,h):pixelRatio(w,h,dpr,mode,base,controller.moving);
    return {update,interaction,blocked,ratio,motion,resolutionActive:()=>!uhd.checked&&controller.moving};
  }
  window.lastDay=Object.freeze({height,blocked,interaction,seats,fixtures,flight,pixelRatio,uhdRatio,defaultUhd,motionController,coastReflection,branchlet,crownCluster,build});
})();
