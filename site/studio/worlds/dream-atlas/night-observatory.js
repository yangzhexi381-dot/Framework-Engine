// Dream Atlas 003. The eyepiece uses the roof sky and the host's perspective camera.
(() => {
  'use strict';
  const x=-19.25,z=-117.25,floor=6.61,layer=5;
  const solids=[{minX:x-.5,maxX:x+.5,minZ:z-.51,maxZ:z+.51},
    {minX:-15.86,maxX:-15.48,minZ:-118.83,maxZ:-118.45}];
  const near=p=>Math.abs(p.y-floor)<.32&&Math.hypot(p.x-x,p.z-z)<2.05;
  const bound=(v,min,max)=>Math.max(min,Math.min(max,v));
  const field=(fov,mag)=>360/Math.PI*Math.atan(Math.tan(fov*Math.PI/360)/mag);

  // The skyline uses roof-local coordinates. Keep both rows, including projecting
  // window trim, behind the far-bank premises. Preserve the original RNG sequence.
  function skylineDepth(localZ,halfDepth){
    return Math.min(localZ,(window.starryRiver?.rear ?? -167.5)-z-halfDepth-.6);
  }

  function observatory(T,parent,detail){
    const root=new T.Group();
    parent.add(root);root.name='West roof · Star terrace';
    root.position.set(x,floor,z);
    const up=new T.Vector3(0,1,0),pi=Math.PI;
    let seed=441;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const metal=new T.MeshStandardMaterial({roughness:.39,metalness:.23,emissive:'#191933',emissiveIntensity:.52});
    const luminous=new T.MeshBasicMaterial({toneMapped:false});
    const ink='#272539',gold='#cb9255',ivory='#e8dfc7',steel='#76778b';
    const batches=new Map(),obj=new T.Object3D();
    const cylinder=new T.CylinderGeometry(1,1,1,20),cube=new T.BoxGeometry();
    function put(geo,mat,color){
      const key=geo.id+' '+mat.id;
      if(!batches.has(key))batches.set(key,{geo,mat,items:[]});
      obj.updateMatrix();batches.get(key).items.push([obj.matrix.clone(),new T.Color(color)]);
    }
    function line(a,b,r,c,mat=metal,geo=cylinder){
      const v=new T.Vector3(...b).sub(new T.Vector3(...a));
      obj.position.set(...a).addScaledVector(v,.5);
      obj.scale.set(r,v.length(),r);obj.quaternion.setFromUnitVectors(up,v.normalize());put(geo,mat,c);
    }
    function box(a,b,c,w,h,d,t,m=metal){
      obj.position.set(a,b,c);obj.scale.set(w,h,d);obj.rotation.set(0,0,0);put(cube,m,t);
    }
    // Hardwood laid north-south, with staggered board ends and countersunk fasteners.
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#271a23';ctx.fillRect(0,0,1024,1024);
    for(let i=0;i<32;i++){
      const u=i*32;
      for(let j=-1;j<4;j++){
        const v=j*256+(i%3)*85;
        ctx.fillStyle=['#96634b','#825445','#966451','#ad7656','#81504a'][Math.floor(random()*5)];
        ctx.fillRect(u+1,v+1,31,255);
        for(let k=0;k<145;k++){
          ctx.fillStyle=k%3?'#3a18211d':'#ffd3982a';
          ctx.fillRect(u+2+random()*29,v+random()*238,.35+random(),4+random()*49);
        }
        for(const dx of [6,26]){ctx.fillStyle='#271c20';ctx.fillRect(u+dx,v+5,1.8,1.8)}
      }
    }
    const planks=new T.CanvasTexture(canvas);planks.colorSpace=T.SRGBColorSpace;planks.anisotropy=4;
    const deck=new T.Mesh(new T.PlaneGeometry(10.95,13.98),new T.MeshStandardMaterial({map:planks,roughness:.47}));
    deck.rotation.x=-pi/2;deck.position.set(-.25,.013,4.25);root.add(deck);
    for(const y of [.55,.73,.96]){
      for(const v of [-2.75,11.25])box(-.25,y,v,11,.035,.04,y>.9?gold:ink);
      box(5.25,y,4.25,.04,.035,14,ink);
      for(const [v,d] of [[-.25,5],[8.25,6]])box(-5.75,y,v,.04,.035,d,ink);
    }
    for(let j=0;j<8;j++)for(const u of [-5.75,5.25]){
      if(u<0&&j===3)continue;
      box(u,.68,-2.75+2*j,.06,.57,.06,ink);
    }
    // Three splayed legs with sliding sections, tray, altitude bearings and slow motion knobs.
    for(let i=0;i<3;i++){
      const a=.44+i*2*pi/3;
      const leg=t=>[Math.cos(a)*(.64-.53*t),.04+1.12*t,Math.sin(a)*(.64-.53*t)];
      line(leg(0),leg(.52),.028,steel);line(leg(.46),leg(1),.05,ivory);
      for(const t of [.02,.46,.95])line(leg(t),leg(t+.05),.058,t===0.02?ink:gold);
      line(leg(.38),[0,.47,0],.016,ink);
    }
    line([0,.435,0],[0,.47,0],.21,ink);
    for(const [a,b,r,c] of [[1.11,1.19,.19,ink],[1.19,1.23,.155,gold],[1.23,1.36,.081,steel]])
      line([0,a,0],[0,b,0],r,c);
    line([-.245,1.39,0],[.245,1.39,0],.091,ink);
    for(const s of [-1,1]){
      line([.22*s,1.39,0],[.27*s,1.39,0],.071,gold);
      line([.27*s,1.39,0],[.295*s,1.39,0],.047,ink);
    }
    const along=(t,h=0)=>[-.337*t,1.56+.372*t+h,-.865*t];
    for(const [a,b,r,c] of [[-.78,-.62,.05,ink],[-.66,-.627,.055,gold],[-.62,-.44,.078,steel],[-.45,-.33,.13,ink],[-.34,.57,.127,ivory],[.55,.84,.148,ink],[.8,.844,.153,gold],[.844,.85,.135,'#3a6893']])
      line(along(a),along(b),r,c);
    for(const i of [-.29,-.126,.15,.51])line(along(i),along(i+.031),.139,i<0?ink:gold);
    for(const i of [-.26,-.02])line(along(i,.1),along(i,.216),.018,ink);
    line(along(-.36,.215),along(.065,.215),.038,steel);
    line(along(.058,.215),along(.105,.215),.044,gold);

    // Soft bloom stays attached to the lamp. The point source lights the wood below.
    const glow=document.createElement('canvas');glow.width=glow.height=128;
    const g=glow.getContext('2d'),halo=g.createRadialGradient(64,64,0,64,64,64);
    for(const [k,a] of [[0,1],[.19,.55],[.36,.17],[1,0]])halo.addColorStop(k,'rgba(255,175,87,'+a+')');
    g.fillStyle=halo;g.fillRect(0,0,128,128);
    const lamp=(u,v)=>{
      const at=h=>[u,h,v];
      for(const [a,b,r,c] of [[0,.18,.17,ink],[.18,.35,.11,gold],[.35,2.49,.053,ink],[2.24,2.34,.112,gold],[2.4,2.48,.18,ink]])
        line(at(a),at(b),r,c);
      line(at(2.48),at(2.96),1,'#ffdc9d',luminous,new T.CylinderGeometry(.215,.142,1,6));
      for(let i=0;i<6;i++){
        const a=i*pi/3;
        line([u+.14*Math.sin(a),2.48,v+.14*Math.cos(a)],[u+.22*Math.sin(a),2.96,v+.22*Math.cos(a)],.014,ink);
      }
      line(at(2.95),at(3.2),1,ink,metal,new T.ConeGeometry(.34,1,6));
      line(at(3.16),at(3.31),.039,gold);
      const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(glow),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
      sprite.position.set(u-.15,2.71,v+.24);sprite.scale.setScalar(2.2);root.add(sprite);
      const light=new T.PointLight('#ffac5e',19,8,1.7);light.position.set(...at(2.59));root.add(light);
    };
    lamp(3.58,-1.39);
    // Extend the ground beyond the walkable river edge. Leave the existing water open.
    box(0,-7.06,2,260,.47,230,'#172135');
    const slate=new T.MeshBasicMaterial({color:'#263257',fog:true});
    for(let j=0;j<38;j++){
      const u=(j-18)*5.6,depth=skylineDepth(-47-random()*14,3.56),h=4+random()*5;
      box(u,-6.61+h/2,depth,5.8,h,7,'#888796',slate);
      for(let k=0;k<5;k++)if(random()<.62)box(u-2+k,h-8.1,depth+3.53,.46,.48,.05,k%2?'#aa9a81':'#7390ad',luminous);
    }
    // A distant physical skyline beyond the existing river blocks, broken into unequal setbacks.
    for(let i=0;i<36;i++){
      const a=(i-18)*.069,r=56+random()*23,h=6+random()**2*21;
      const u=Math.sin(a)*r,v=skylineDepth(-Math.cos(a)*r,2.61);
      box(u,h/2-6.61,v,4.6,h,5.1,'#bab8c6',slate);
      // Stepped mechanical penthouses, side returns and corner fins.
      const crown=h-6.61,accent=i%3?'#939eb9':'#ffbe83';
      box(u,crown+.81,v,2.19,1.07,2.38,'#303956',luminous);
      box(u,crown+1.38,v,2.27,.046,2.48,accent,luminous);
      if(i%4===1){
        line([u,crown+1.36,v],[u,crown+3.77,v],.043,'#393d52',luminous);
        box(u,crown+3.78,v,.104,.104,.104,'#ff735a',luminous);
      }
      for(const side of [-1,1]){
        box(u+side*2.21,crown-h*.5,v+2.613,.082,h,.064,'#4d5976',luminous);
        for(let f=1;f<h-1;f+=2.2){
          for(let b=-1;b<=1;b++){
            const n=Math.sin(13*i+2.76*f+3.7*b+side);
            box(u+side*2.314,f-6.61,v+b*1.42,.036,.8,.86,
              n>.63?(i%2?'#bf987b':'#819fbc'):'#273650',luminous);
          }
        }
      }
      for(let j=-1;j<=1;j++){
        box(u+j*1.17-.526,crown-h*.5,v+2.594,.067,h,.061,i%2?'#455676':'#172439',luminous);
      }
      for(let k=2;k<h;k+=2.2)box(u,k-6.61,v,4.68,.11,5.2,ink);
      box(u,h-6.29,v,2.95,.71,3.1,ink);
      for(let k=3;k<h-1;k+=2.2)for(let j=-1;j<=1;j++){
        const lit=random()<.48;
        const pane=lit?(random()<.6?'#ffbd79':'#a3cafa'):(i%3?'#162539':'#22314f');
        box(u+j*1.17,k-6.61,v+2.58,i%3===0?.97:.74,i%2?.88:1.21,.04,pane,luminous);
        if(j===0&&random()<.42)box(u-Math.sign(u)*2.31,k-6.61,v,.04,.62,1.52,'#a3cafa',luminous);
      }
    }
    for(const {geo,mat,items} of batches.values()){
      const mesh=new T.InstancedMesh(geo,mat,items.length);
      items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
      mesh.computeBoundingSphere();root.add(mesh);
    }
    const sky=makeSky(T,parent,random,detail);
    let viewing=false;
    function offer(p,camera){
      return {label:'望远镜 · 观星',action(){
        if(viewing)return;
        viewing=true;
        observe(p,camera,()=>{viewing=false});
      }};
    }
    function update(p,dt,stage){
      root.visible=p.z< -76;
      const roof=p.y>6.15&&p.x< -13.5&&p.x> -29&&p.z< -105&&p.z> -121;
      sky.update(dt,roof&&stage<3,viewing);
    }
    return {offer,update};
  }

  // A single sky-space batch. Tracks are timed in seconds, angles in radians.
  function meteorShower(T,uniforms){
    const vertices=[],tracks=[];
    for(const track of [
      [.55,.24,.61,.56],[1.04,-.31,.72,.41],[2.3,1.45,.59,.51],
      [4.5,-.29,.46,.48],[5.2,-1.9,.76,.48],[6.7,.65,.84,.62],
      [7.13,.13,.49,.43],[7.42,-.36,.62,.58],[8.1,2.93,.46,.39],
      [10.8,-.72,.83,.55],[12.4,.02,.66,.59],[13.6,1.93,.54,.41],
      [15.2,-.38,.39,.38],[15.43,.42,.55,.48],[16.7,-1.24,.72,.55]
    ]){
      for(const [x,y] of [[-.28,-1],[.04,-1],[.04,1],[-.28,-1],[.04,1],[-.28,1]]){
        vertices.push(x,y,0);tracks.push(...track);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('track',new T.Float32BufferAttribute(tracks,4));
    return new T.Mesh(geo,new T.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
      vertexShader:`attribute vec4 track;uniform float epoch;varying vec2 trail;varying float light;
        void main(){
          float age=mod(epoch-track.x,18.);
          if(age>1.5){gl_Position=vec4(2.,2.,2.,1.);return;}
          float az=track.y+.13*sin(floor((epoch-track.x)/18.)*3.7+track.x);
          vec3 right=vec3(cos(az),0.,sin(az));
          vec3 origin=vec3(sin(az)*cos(track.z),sin(track.z),-cos(az)*cos(track.z));
          vec3 path=normalize(-right-cross(right,origin)*(.65+.37*sin(track.x*3.)));
          float theta=(age-.65)*track.w;
          trail=position.xy*vec2(1.,.032);
          vec3 dir=origin*cos(theta)+path*(sin(theta)+trail.x)+cross(origin,path)*trail.y;
          light=smoothstep(0.,.22,age)*(1.-smoothstep(.78,1.5,age))*smoothstep(.08,.26,dir.y);
          vec4 q=projectionMatrix*viewMatrix*vec4(dir,0.);
          gl_Position=vec4(q.xy,q.w*.99998,q.w);
        }`,
      fragmentShader:`uniform float fade;varying vec2 trail;varying float light;
        void main(){
          float y=abs(trail.y),r=length(trail);
          float taper=smoothstep(-.28,0.,trail.x)*(1.-smoothstep(0.,.003,trail.x));
          float wake=taper*taper*(.96*exp(-y*840.)+.23*exp(-y*155.));
          float glint=exp(-r*130.)*(.58+exp(-min(abs(trail.x),y)*820.));
          vec3 c=vec3(.29,.76,1.)*(wake+glint)+vec3(1.,.98,.86)*exp(-r*360.)*2.;
          gl_FragColor=vec4(c,fade*light);
        }`
    }));
  }

  function makeSky(T,parent,rand,detail){
    const pole=new T.Vector3(.11,.65,-.75).normalize();
    const normal=new T.Vector3(.48,-.73,-.47).normalize();
    const u=new T.Vector3().crossVectors(normal,pole).normalize(),v=new T.Vector3().crossVectors(normal,u);
    const spin=new T.Matrix3(),rot=new T.Matrix4(),motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    const uniforms={spin:{value:spin},fade:{value:0},focus:{value:0},epoch:{value:0},density:{value:1}};
    const dome=new T.Mesh(new T.SphereGeometry(1,32,18),new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,transparent:true,uniforms,
      vertexShader:`varying vec3 ray;
        void main(){ray=position;vec4 q=projectionMatrix*viewMatrix*vec4(position,0.);gl_Position=q.xyww;}`,
      fragmentShader:`varying vec3 ray;uniform mat3 spin;uniform float fade,focus;
        float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
        float noise(vec2 p){
          vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
          return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),b.x),b.y);
        }
        float clouds(vec2 p){
          float f=0.,g=.54;
          for(int i=0;i<6;i++){
            float footprint=max(length(dFdx(p)),length(dFdy(p)));
            f+=mix(noise(p),.5,smoothstep(.5,1.5,footprint))*g;
            p=mat2(1.62,1.28,-1.28,1.62)*p+2.7;g*=.5;
          }
          return f;
        }
        void main(){
          vec3 d=normalize(ray),s=spin*d;
          float h=max(d.y,0.);
          vec3 c=mix(vec3(.024,.061,.174),vec3(.002,.006,.046),smoothstep(.02,.84,h));
          c+=vec3(.51,.18,.1)*exp(-h*10.)*(.32+.68*max(0.,-d.z));
          vec2 p=vec2(s.x+s.z*.51,s.y+s.z*.27);
          float g=dot(s,normalize(vec3(.48,-.73,-.47)));
          float n=clouds(p*7.),w=clouds(p*27.+7.),dust=clouds(p*115.);
          float lane=g+.12*(n-.5)+.048*(w-.5);
          float band=exp(-lane*lane*62.);
          float streak=exp(-abs(lane+.031*(dust-.5))*62.);
          float darkLane=(lane-.052+.076*(n-.5))/.042;
          float darkCloud=exp(-darkLane*darkLane);
          vec3 nebula=mix(vec3(.075,.16,.37),vec3(.28,.15,.36),n);
          c+=nebula*band*pow(1.7*w,2.)*(.19+dust)*(.45+.55*n)*exp(-1.20*streak-.62*darkCloud)*(.68+focus*.28);
          // Curl the outer emission fronts around the existing dark galactic lane.
          float edge=abs(g+.42*(n-.5)+.11*(w-.5))-.21;
          float veil=exp(-abs(edge)*9.)*smoothstep(.26,.79,w+.35*(dust-.5));
          float rim=exp(-abs(edge+.023*(dust-.5))*66.);
          float warm=smoothstep(.39,.73,noise(p*3.+9.)+.24*(.5-h));
          vec3 gas=mix(vec3(.018,.255,.43),vec3(.39,.135,.19),warm);
          c+=gas*(veil*(.58+.58*rim)+.064*rim)*smoothstep(.08,.33,h);
          gl_FragColor=vec4(c,fade);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }));
    const coords=[],colors=[],sizes=[];
    for(let i=0;i<(detail<.6?9800:21500);i++){
      const angle=rand()*2*Math.PI,lat=i%3===0?rand()*2-1:(rand()+rand()+rand()-1.5)*.24;
      const r=Math.sqrt(1-lat*lat);
      const star=normal.clone().multiplyScalar(lat).addScaledVector(u,r*Math.cos(angle)).addScaledVector(v,r*Math.sin(angle));
      coords.push(star.x,star.y,star.z);
      const bright=rand()**8,tint=new T.Color(rand()<.14?'#ffd7ae':'#cee6ff');
      colors.push(...tint.multiplyScalar(.24+bright*.9).toArray());sizes.push(.78+bright*2.7+(i%163===0?5:0));
    }
    const geo=new T.BufferGeometry();
    for(const [name,data,n] of [['position',coords,3],['color',colors,3],['size',sizes,1]])
      geo.setAttribute(name,new T.Float32BufferAttribute(data,n));
    const field=new T.Points(geo,new T.ShaderMaterial({
      uniforms,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:`uniform mat3 spin;uniform float density,epoch,focus;attribute float size;varying vec3 tint;varying float shine;
        void main(){
          vec3 d=position*spin;vec4 q=projectionMatrix*viewMatrix*vec4(d,0.);
          gl_Position=vec4(q.xy,q.w*.99999,q.w);
          float diameter=density*size*clamp(sqrt(projectionMatrix[1][1])*.88,1.,3.4);
          // Looking through the telescope is a distinct exposure, not a
          // magnified roof render. Keep tiny stellar cores visible on
          // a low-resolution eyepiece without restoring broad halos.
          gl_PointSize=max(mix(1.,1.28,focus),diameter);
          float collected=mix(1.,1.63,focus);
          float covered=min(1.,diameter*diameter);
          tint=color*(.96+.05*sin(epoch*(1.2+position.x)+position.y*320.))*smoothstep(0.,.18,d.y)*collected*mix(covered,max(.72,covered),focus);shine=size;
        }`,
      fragmentShader:`uniform float fade;varying vec3 tint;varying float shine;
        void main(){vec2 p=abs(gl_PointCoord*2.-1.);float a=exp(-dot(p,p)*5.8);
          if(shine>5.)a+=.20*exp(-min(p.x,p.y)*16.)*max(0.,1.-length(p));
          gl_FragColor=vec4(tint,a*fade);
          #include <colorspace_fragment>
        }`
    }));
    const buffer=new T.Vector2();
    field.onBeforeRender=renderer=>{
      renderer.getDrawingBufferSize(buffer);
      uniforms.density.value=bound(Math.min(buffer.x,buffer.y)/720,.52,3);
    };
    const meteors=meteorShower(T,uniforms);
    for(const m of [dome,field,meteors]){
      m.frustumCulled=false;m.visible=false;m.layers.enable(layer);m.renderOrder=m===dome?-9:m===field?-8:-7;parent.add(m);
    }
    let angle=0;
    return {update(dt,on,viewing){
      const f=uniforms.fade;
      f.value=viewing?1:bound(f.value+(on?1:-1)*dt*1.6,0,1);
      dome.visible=field.visible=f.value>0;
      meteors.visible=dome.visible&&!motion.matches;
      if(!dome.visible){uniforms.epoch.value=0;return;}
      if(meteors.visible)uniforms.epoch.value+=dt;
      if(!motion.matches)angle=window.atlasNightSky.advance(angle,dt,viewing?.24:.45);
      spin.setFromMatrix4(rot.makeRotationAxis(pole,-angle));
      uniforms.focus.value=viewing?1:0;
    }};
  }

  function observe(p,camera,done){
    const pose={x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch};
    const mask=camera.layers.mask,fov=camera.fov;
    const hud=document.getElementById('hud'),aim=document.getElementById('aim'),hidden=aim.hidden;
    const mode=document.getElementById('camera'),previous=mode.value;
    document.exitPointerLock?.();hud.hidden=aim.hidden=true;mode.value='first';
    p.seated=pose;p.vx=p.vz=0;p.yaw=.37;p.pitch=.38;camera.layers.set(layer);
    const panel=document.createElement('div');
    panel.id='roof-scope';panel.tabIndex=-1;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','天台望远镜');
    panel.style.cssText='position:fixed;inset:0;z-index:10000;touch-action:none;outline:none;cursor:grab;background:radial-gradient(circle closest-side,transparent 67%,#0003 87%,#090c18ed 99%,#060916 100%)';
    panel.innerHTML='<div style="position:absolute;bottom:max(16px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);display:flex;gap:8px;align-items:center;color:#fff;background:#090e1cbb;border:1px solid #b9d6ff42;border-radius:30px;padding:4px 8px;white-space:nowrap"><button aria-label="缩小">−</button><output style="min-width:44px;text-align:center"></output><button aria-label="放大">＋</button><button>退出观星</button></div>';
    const [minus,plus,leave]=panel.querySelectorAll('button');
    for(const button of [minus,plus,leave])button.style.cssText='position:static;border:none;background:transparent;color:white;min-width:42px;height:42px;padding:0 9px;font-size:16px;cursor:pointer';
    document.body.append(panel);panel.focus();
    const events=new AbortController(),pointers=new Map();
    let zoom=3;
    function lens(m){
      zoom=bound(m,2,12);camera.fov=field(fov,zoom);camera.updateProjectionMatrix();
      panel.querySelector('output').textContent=Number(zoom.toFixed(1))+'×';
    }
    function close(){
      events.abort();panel.remove();p.seated=null;Object.assign(p,pose);camera.layers.mask=mask;
      camera.fov=fov;camera.updateProjectionMatrix();mode.value=previous;hud.hidden=false;aim.hidden=hidden;done();
    }
    lens(zoom);minus.onclick=()=>lens(zoom-1);plus.onclick=()=>lens(zoom+1);leave.onclick=close;
    panel.onwheel=e=>{e.preventDefault();lens(zoom*Math.exp(-e.deltaY*.001))};
    const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)};
    panel.onpointerdown=e=>{
      if(e.target!==panel||pointers.size===2)return;
      panel.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    };
    panel.onpointermove=e=>{
      const old=pointers.get(e.pointerId);if(!old)return;
      const last=pointers.size===2?distance():0;
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(last>0)lens(zoom*distance()/last);
      else{p.look((e.clientX-old.x)/zoom,(e.clientY-old.y)/zoom);p.pitch=bound(p.pitch,.26,1.22)}
    };
    panel.onpointerup=panel.onpointercancel=panel.onlostpointercapture=e=>pointers.delete(e.pointerId);
    window.addEventListener('keydown',e=>{
      e.stopImmediatePropagation();
      if(e.key==='Tab'){
        e.preventDefault();
        const buttons=[minus,plus,leave],i=buttons.indexOf(document.activeElement);
        buttons[(i+(e.shiftKey?2:1))%3].focus();return;
      }
      if(e.key==='Enter'||e.key===' ')return;
      e.preventDefault();
      if(e.code==='KeyE'||e.key==='Escape')close();
      else if(e.key==='+'||e.key==='=')lens(zoom+1);
      else if(e.key==='-')lens(zoom-1);
      else if(e.key.startsWith('Arrow')){
        p.look(((e.key==='ArrowLeft')-(e.key==='ArrowRight'))*24/zoom,((e.key==='ArrowDown')-(e.key==='ArrowUp'))*24/zoom);
        p.pitch=bound(p.pitch,.26,1.22);
      }
    },{capture:true,signal:events.signal});
  }
  window.atlasObservatory={observatory,near,solids,field,skylineDepth};
})();
