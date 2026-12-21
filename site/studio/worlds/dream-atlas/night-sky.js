/* Dream Atlas 003: a coherent sidereal-style rotation, not moving the camera. */
(function () {
  'use strict';
  const axis=Object.freeze([.11,.65,-.75]);
  const period=146; // Dream time, not the Earth's actual sidereal period.

  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{const t=clamp(x);return t*t*(3-2*t)};
  function exposure(stage,progress){
    return stage<3?0:smooth((progress-.1)/.42);
  }
  function advance(angle,dt,amount,reduced=false){
    return reduced?0:(angle+Math.max(0,Math.min(dt,.1))*amount*Math.PI*2/period)%(Math.PI*2);
  }
  function create(THREE,scene,points,sky,quality){
    const pole=new THREE.Vector3(...axis).normalize();
    sky.uniforms.pole={value:pole};
    const spin=new THREE.Quaternion();
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
    let seed=731;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const noise=new THREE.DataTexture(Uint8Array.from({length:65536},()=>rand()*256),256,256,THREE.RedFormat);
    noise.wrapS=noise.wrapT=THREE.RepeatWrapping;
    noise.magFilter=noise.minFilter=THREE.LinearFilter;
    noise.needsUpdate=true;
    sky.defines.NIGHT_GRAIN=1;
    sky.fragmentShader=sky.fragmentShader.replace('/* NIGHT_BAND */',`
        vec2 uv=vec2(sidereal.x+sidereal.z,dot(sidereal,galacticPole))*18.;
        float n=noiseField(uv)*.4+noiseField(uv*3.1)*.29+noiseField(uv*11.)*.19+noiseField(uv*35.)*.12;
        float g=dot(sidereal,galacticPole)+.15*(n-.5);
        float lane=smoothstep(.002,.045,abs(g+.024+.04*(noiseField(uv*6.)-.5)));
        float core=pow(max(0.,dot(sidereal,normalize(vec3(.94,.59,.06)))),20.)+ .68*pow(max(0.,dot(sidereal,normalize(vec3(.27,.61,-.96)))),22.);
        float filament=noiseField(vec2(uv.x*3.3,uv.y*18.)+n*2.);
        float dust=(.25+1.8*n*n)*(.32+.68*lane)*(.46+.79*core)*(.74+.47*filament);
        color=mix(color,mix(vec3(.018,.063,.23),vec3(.004,.009,.053),darkness),
          smoothstep(.05,.44,a)*.78);
        color+=vec3(.36,.14,.025)*exp(-abs(a-.06)*14.)*(1.-darkness);
        color+=(vec3(.052,.078,.21)*exp(-g*g*27.)+
          mix(vec3(.11,.19,.31),vec3(.56,.38,.53),core)*exp(-g*g*254.))*
          dust*(.84+.5*darkness+.32*starReveal)*smoothstep(.025,.19,a);
        if(starReveal>0.){
          // A broken, oblique dust lane against a dark sky. No radial warp.
          vec3 east=normalize(cross(pole,vec3(0.,1.,0.)));
          vec2 st=vec2(dot(sidereal,east),dot(sidereal,cross(east,pole)));
          vec2 cloud=st*8.+31.;
          float gas=.45*noiseField(cloud)+.28*noiseField(3.3*cloud)
            +.17*noiseField(13.*cloud)+.10*noiseField(62.*cloud);
          float ridge=dot(st,vec2(.54,.84))-.23+.28*(gas-.5)+.08*(n-.5);
          float mist=exp(-ridge*ridge*34.)*pow(1.6*gas,3.)*(.12+1.9*n*n);
          float rift=smoothstep(.004,.065,abs(ridge+.025+.04*(filament-.5)));
          vec3 haze=mix(vec3(.038,.115,.32),vec3(.25,.11,.23),smoothstep(.41,.86,gas));
          vec3 deep=color*.27+vec3(.001,.004,.019)+haze*mist*(.2+.8*rift);
          color=mix(color,deep,starReveal*smoothstep(.015,.24,a));
        }
    `);
    sky.uniforms.grain={value:noise};
    const normal=new THREE.Vector3(-.55,.84,.38).normalize();
    sky.uniforms.galacticPole={value:normal};
    const tilt=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),normal);
    const dirs=[],flux=[],hues=[],dir=new THREE.Vector3();
    const field=quality?.particles?12000:7200;
    for(let i=0;i<field*2;i++){
      const belt=i>=field,az=rand()*Math.PI*2;
      const y=belt?(rand()+rand()+rand()-1.5)*.185:rand()*2-1;
      const r=Math.sqrt(1-y*y);
      dir.set(Math.cos(az)*r,y,Math.sin(az)*r);
      if(belt)dir.applyQuaternion(tilt);
      dirs.push(dir.x,dir.y,dir.z);
      flux.push(Math.pow(rand(),4.5)*(belt?.63:1));
      hues.push(...(rand()<.18?[1,.84,.69]:[.73+rand()*.24,.87,1]));
    }
    // Extra fine stars appear only in the ascent, in the same rotating frame.
    for(let i=0;i<field;i++){
      const y=rand()*2-1,r=Math.sqrt(1-y*y),az=rand()*Math.PI*2;
      dirs.push(r*Math.cos(az),y,r*Math.sin(az));
      flux.push(rand()**3*.46);
      hues.push(.84,.92,1.);
    }
    const source=new THREE.Float32BufferAttribute(dirs,3);
    const tint=new THREE.Float32BufferAttribute(hues,3);
    points.geometry.dispose();
    points.geometry=new THREE.BufferGeometry();
    points.geometry.setDrawRange(0,field*2);
    points.geometry.setAttribute('position',source);
    points.geometry.setAttribute('color',tint);
    points.geometry.setAttribute('flux',new THREE.Float32BufferAttribute(flux,1));
    const scale={value:1},clock={value:0},size=new THREE.Vector2();
    points.onBeforeRender=renderer=>{
      renderer.getDrawingBufferSize(size);
      scale.value=Math.max(1,Math.min(size.x,size.y)/500);
    };
    points.frustumCulled=false;
    points.material.dispose();
    points.material=new THREE.ShaderMaterial({
      uniforms:{scale,clock,pole:sky.uniforms.pole,starReveal:sky.uniforms.starReveal,darkness:sky.uniforms.darkness},transparent:true,depthWrite:false,
      blending:THREE.AdditiveBlending,vertexColors:true,
      vertexShader:`attribute float flux;uniform vec3 pole;uniform float scale,clock,darkness,starReveal;
      varying vec3 hue;varying float power;
      void main(){
        vec3 d=mat3(modelMatrix)*position;
        bool anchor=gl_VertexID==${field*3-1};
        if(anchor)d=pole;
        gl_Position=(projectionMatrix*viewMatrix*vec4(d,0.)).xyww;
        gl_PointSize=scale*(1.75+flux*3.+flux*flux*10.);
        power=flux;
        hue=color*smoothstep(.012,.14,d.y)*(.83+.30*darkness)*
          (.91+.09*sin(clock*1.6+position.x*793.))*(.31+flux);
        if(gl_VertexID>=${field*2})hue*=starReveal*1.65;
        if(anchor){gl_PointSize=scale*19.;power=1.;hue=vec3(1.1,1.24,1.35)*starReveal;}
      }`,
      fragmentShader:`varying vec3 hue;varying float power;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        float gleam=power*power*(exp(-190.*p.x*p.x-7.*p.y*p.y)+exp(-190.*p.y*p.y-7.*p.x*p.x));
        gl_FragColor=vec4(hue,exp(-r*(3.+42.*power))+.19*power*exp(-4.*r)+.13*gleam);
      }`
    });
    // One ribbon per selected star, sampled back along its own small circle.
    // Shared topology keeps the vertex buffers static even while the camera turns.
    const geo=new THREE.InstancedBufferGeometry();
    const strip=[],indices=[],directions=[],spectra=[],profiles=[];
    const steps=quality?.particles?32:22;
    for(let j=0;j<=steps;j++){
      strip.push(j/steps,-1,0,j/steps,1,0);
      const k=j*2;
      if(j)indices.push(k-2,k-1,k,k,k-1,k+1);
    }
    geo.setIndex(indices);
    geo.setAttribute('position',new THREE.Float32BufferAttribute(strip,3));
    for(let i=0;i<source.count-1;i++){
      const brightness=flux[i];
      if(brightness<.065||rand()>(quality?.particles ? .53 : .68))continue;
      directions.push(source.getX(i),source.getY(i),source.getZ(i));
      spectra.push(tint.getX(i),tint.getY(i),tint.getZ(i));
      profiles.push(.19+.53*rand()+.50*brightness,brightness);
    }
    geo.instanceCount=directions.length/3;
    for(const [key,data,n] of [['star',directions,3],['spectrum',spectra,3],['profile',profiles,2]])
      geo.setAttribute(key,new THREE.InstancedBufferAttribute(new Float32Array(data),n));
    const material=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,
      blending:THREE.AdditiveBlending,
      uniforms:{pole:sky.uniforms.pole,amount:sky.uniforms.starReveal,scale},
      vertexShader:`uniform vec3 pole;uniform float amount,scale;
        attribute vec3 star,spectrum;attribute vec2 profile;
        varying vec3 light;varying vec2 path;
        void main(){
          float arc=-profile.x*position.x*amount;
          vec3 center=pole*dot(pole,star);
          vec3 radius=(star-center)*cos(arc)+cross(pole,star)*sin(arc);
          vec3 d=center+radius;
          vec3 outward=normalize(cross(cross(pole,d),d)+vec3(1.e-8));
          float power=profile.y;
          float width=max(.0026/scale,.00185+.0021*power*power);
          vec3 edge=d+position.y*width*outward;
          gl_Position=(projectionMatrix*modelViewMatrix*vec4(edge,0.)).xyww;
          path=position.xy;
          float altitude=(mat3(modelMatrix)*d).y;
          light=spectrum*mix(vec3(.43,.73,1.35),vec3(1.,.94,.84),power)*smoothstep(.02,.19,altitude)*
            smoothstep(0.,.045,length(radius))*amount*(.26+.75*power*power);
        }`,
      fragmentShader:`varying vec3 light;varying vec2 path;
        void main(){
          float falloff=(1.-smoothstep(.15,1.,path.x))*(1.-path.x*.48);
          float r=path.y*path.y;
          gl_FragColor=vec4(light,falloff*(exp(-10.*r)+.14*exp(-3.6*r)));
        }`
    });
    const streaks=new THREE.Mesh(geo,material);
    streaks.frustumCulled=false;streaks.visible=false;scene.add(streaks);
    let angle=0,active=false;
    function update(dt,stage,progress,yaw=0){
      if(!reduce.matches)clock.value+=dt;
      const amount=exposure(stage,progress);
      if(!amount&&!active)return;
      if(!active&&amount>0){
        // Capture once so looking around never drags the whole sky.
        pole.set(-Math.sin(yaw)*Math.cos(.66),Math.sin(.66),-Math.cos(yaw)*Math.cos(.66));
      }
      active=amount>0;
      points.geometry.setDrawRange(0,active?source.count:field*2);
      angle=active?advance(angle,dt,amount*period/10,reduce.matches):0;
      spin.setFromAxisAngle(pole,angle);
      points.quaternion.copy(spin);
      sky.uniforms.starAngle.value=angle;
      sky.uniforms.starReveal.value=amount;
      streaks.quaternion.copy(spin);
      streaks.visible=amount>0&&!reduce.matches;
    }
    return {update};
  }
  window.atlasNightSky=Object.freeze({create,exposure,advance});
})();
