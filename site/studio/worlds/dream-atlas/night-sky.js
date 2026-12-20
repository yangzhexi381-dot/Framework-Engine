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
          // Tangent coordinates in the rotating sky. Twist the dust lanes around
          // the direction of ascent, leaving a dark pocket at the pole.
          vec3 east=normalize(cross(pole,vec3(0.,1.,0.)));
          vec2 plane=vec2(dot(sidereal,east),dot(sidereal,cross(east,pole)));
          float radius=length(plane);
          float twist=radius*3.8;
          vec2 st=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*plane;
          vec2 cloud=st*7.+31.;
          cloud+=vec2(noiseField(cloud),noiseField(cloud+13.))*1.3;
          float gas=noiseField(cloud)*.48+noiseField(cloud*3.7)*.28+
            noiseField(cloud*14.)*.16+noiseField(cloud*46.)*.08;
          float ridges=abs(st.y+.42*(gas-.5)+.06*(n-.5));
          float arms=exp(-ridges*5.)+.48*exp(-abs(st.x+.24*(gas-.5))*8.);
          float holes=smoothstep(.012,.087,ridges)*.76+.24;
          float cloudLight=arms*holes*pow(gas*1.86,3.)*(.42+1.32*n);
          vec3 glow=mix(vec3(.035,.46,.82),vec3(.69,.23,.54),smoothstep(.32,.89,noiseField(st*4.+8.)));
          float reveal=starReveal*smoothstep(.015,.32,a);
          color=mix(color,color*.58+glow*cloudLight/(1.+.48*cloudLight)+vec3(.18,.21,.39)*gas*gas,reveal);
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
      uniforms:{scale,clock,starReveal:sky.uniforms.starReveal,darkness:sky.uniforms.darkness},transparent:true,depthWrite:false,
      blending:THREE.AdditiveBlending,vertexColors:true,
      vertexShader:`attribute float flux;uniform float scale,clock,darkness,starReveal;
      varying vec3 hue;varying float power;
      void main(){
        vec3 d=mat3(modelMatrix)*position;
        gl_Position=(projectionMatrix*viewMatrix*vec4(d,0.)).xyww;
        gl_PointSize=scale*(1.75+flux*3.+flux*flux*10.);
        power=flux;
        hue=color*smoothstep(.012,.14,d.y)*(.83+.30*darkness)*
          (.91+.09*sin(clock*1.6+position.x*793.))*(.31+flux);
        if(gl_VertexID>=${field*2})hue*=starReveal*1.65;
      }`,
      fragmentShader:`varying vec3 hue;varying float power;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        float gleam=power*power*(exp(-190.*p.x*p.x-7.*p.y*p.y)+exp(-190.*p.y*p.y-7.*p.x*p.x));
        gl_FragColor=vec4(hue,exp(-r*(3.+42.*power))+.19*power*exp(-4.*r)+.13*gleam);
      }`
    });
    const coords=[],colors=[],offsets=[];
    const v=new THREE.Vector3();
    const steps=quality?.particles?5:3;
    // Sparse trails share the pole and follow their actual stars rather than
    // painting an unrelated spiral over the sky.
    for(let i=4;i<source.count;i+=quality?.particles?13:21){
      if(flux[i]<.48)continue;
      v.fromBufferAttribute(source,i);
      for(let j=0;j<steps;j++){
        for(const [slice,gain] of [[j,1-j/steps],[j+1,1-(j+1)/steps]]){
          offsets.push(-.038*slice/steps);
          coords.push(v.x,v.y,v.z);
          colors.push(tint.getX(i)*gain,tint.getY(i)*gain,tint.getZ(i)*gain);
        }
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
    geo.setAttribute('arc',new THREE.Float32BufferAttribute(offsets,1));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    const material=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,fog:false,blending:THREE.AdditiveBlending});
    const streaks=new THREE.LineSegments(geo,material);
    material.onBeforeCompile=shader=>{
      shader.uniforms.pole=sky.uniforms.pole;
      shader.vertexShader='uniform vec3 pole;attribute float arc;\n'+shader.vertexShader.replace('#include <project_vertex>',
        `vec3 lag=transformed*cos(arc)+cross(pole,transformed)*sin(arc)+pole*dot(pole,transformed)*(1.-cos(arc));
         gl_Position=(projectionMatrix*modelViewMatrix*vec4(lag,0.)).xyww;`);
    };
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
      material.opacity=.29*amount;
    }
    return {update};
  }
  window.atlasNightSky=Object.freeze({create,exposure,advance});
})();
