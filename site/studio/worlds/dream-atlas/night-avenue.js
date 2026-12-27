// Street-facing rooms are display windows. Walkable interiors remain on the quay.
(function(){
  const lots=[
    [-1,1,'books'], [1,3,'coffee'], [-1,5,'cinema'],
    [-1,7,'crossing'], [1,7,'crossing'], [-1,9,'market'], [1,10,'green']
  ];
  const replaces=(side,index)=>lots.some(([s,i])=>s===side&&i===index);
  const boards=[[3.1,-34],[-3.1,-80],[0,-103.3]];
  const solids=[...boards,[-4.25,-47.55],[4.25,-47.55]].map(([x,z])=>({minX:x-.11,maxX:x+.11,minZ:z-.12,maxZ:z+.12}));
  function build(T,parent,detail){
    const root=new T.Group();parent.add(root);
    const ribbon=new T.PlaneGeometry(),cube=new T.BoxGeometry(),ball=new T.OctahedronGeometry(1),globe=new T.SphereGeometry(1,16,10),disc=new T.CylinderGeometry(1,1,1,10);
    const dark='#192733',oak='#673d2e',cream='#ffdb91',gold='#ffac51',mint='#75eada',red='#ff554e';
    let seed=371;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const batches=new Map(),obj=new T.Object3D();
    function shape(geo,color,x,y,z,w,h,d,lit=false,angle=0,tilt=0){
      // Cull small fittings by distance while retaining the architectural silhouettes.
      const zone=y>7||Math.max(w,h,d)>1.1?'fixed':Math.round(z/12);
      const key=zone+':'+geo.id+':'+lit;
      if(!batches.has(key))batches.set(key,{geo,lit,zone,items:[]});
      obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(tilt,geo===ribbon?-Math.sign(x)*Math.PI/2:0,angle);obj.updateMatrix();
      batches.get(key).items.push([obj.matrix.clone(),new T.Color(color)]);
    }
    const box=(...a)=>shape(cube,...a);
    const orb=(c,x,y,z,r)=>shape(ball,c,x,y,z,r,r,r,true);
    function texture(w,h,paint){
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      paint(canvas.getContext('2d'),w,h);
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;return map;
    }
    function panel(map,x,y,z,w,h,yaw=0){
      const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
      mesh.position.set(x,y,z);mesh.rotation.y=yaw;root.add(mesh);
    }
    function lettering(lines,ink,bg){
      return texture(768,lines.length*128,(c,w,h)=>{
        c.fillStyle=bg;c.fillRect(0,0,w,h);c.strokeStyle=ink;c.lineWidth=5;c.strokeRect(10,10,w-20,h-20);
        c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
        lines.forEach((line,i)=>{c.font='bold 74px sans-serif';c.fillText(line,w/2,i*128+67,w-54)});
      });
    }
    const preview=lettering(['下一站  ·  河岸','望远镜  /  便利店','过桥  ·  Starry River'],'#ffe3af','#293144');
    const turn=lettering(['←  观星台  ·  走外梯','便利店  →','绕过花园  ·  过桥去清吧'],'#ffdfa3','#14303b');
    const guide=lettering(['前方花园 · 左右分流','左侧外梯  /  望远镜','右侧街角  /  便利店','绕园过桥  /  清吧'],'#ffdfa3','#14303b');
    for(const [x,z] of boards){
      box(dark,x,1.35,z,.09,2.7,.09);
      box(dark,x,2.04,z,1.86,1.26,.12);
      panel(z===-34?preview:z< -100?turn:guide,x,2.04,z+.065,1.84,1.24);
      box(cream,x,2.7,z,1.9,.035,.16,true);
    }
    // Soft spill and broken vertical glints over the wet asphalt.
    const wet=texture(256,512,(c,w,h)=>{
      const g=c.createRadialGradient(128,256,0,128,256,128);
      g.addColorStop(0,'#fff');g.addColorStop(1,'transparent');
      c.scale(1,2);c.translate(0,-128);c.fillStyle=g;c.fillRect(0,128,w,256);
      c.globalCompositeOperation='source-atop';c.fillStyle='#161616aa';c.fillRect(0,128,w,256);
      c.fillStyle='#ffffff9c';for(let i=0;i<680;i++){
        const x=random()*w,y=128+random()*256,rx=1+random()*8,ry=.175+random()*.65;
        c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fill();
      }
    });
    function spill(x,z,c,w=5,d=10){
      const material=new T.MeshBasicMaterial({map:wet,color:c,transparent:true,opacity:.67,depthWrite:false,blending:T.AdditiveBlending});
      // The emissive storefront lies behind the curb, about window height.
      window.atlasNightCity?.wetSpill(T,material,new T.Vector3(Math.sign(x)*6.1,2.75,z));
      const mesh=new T.Mesh(new T.PlaneGeometry(w,d),material);
      mesh.rotation.x=-Math.PI/2;mesh.position.set(x,.037,z);root.add(mesh);
    }
    const glowMap=texture(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      for(const [p,a] of [[0,.75],[.24,.41],[.63,.11],[1,0]])g.addColorStop(p,'rgba(255,193,106,'+a+')');
      c.fillStyle=g;c.fillRect(0,0,128,128);
    });
    const softLamp=new T.SpriteMaterial({map:glowMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    function glimmer(x,y,z,w){
      const m=new T.Sprite(softLamp);m.position.set(x,y,z);m.scale.set(w,w,1);root.add(m);
    }
    const names={books:['晚风书局',cream,'#392516'],coffee:['雨声  /  COFFEE',mint,'#601b20'],cinema:['今夜放映',gold,'#4e1931'],green:['河岸花房  ↑',mint,'#113b30']};
    for(const [s,i,kind] of lots){
      const z=14-8.5*i+(s===1?1.45:0);
      const wall=(c,x,y,u,w,h,d,lit=false,angle=0,tilt=0)=>box(c,s*x,y,z+u,w,h,d,lit,s*angle,tilt);
      if(kind==='crossing')continue;
      if(kind==='market'){
        wall(dark,9.3,1.67,0,.26,3.34,7.2);
        for(let j=-1;j<=1;j++){
          const u=j*2.3;
          wall(oak,7.6,.47,u,2,.94,2.05);
          for(const k of [-1,1])wall(dark,6.68,1.37,u+k*.96,.08,2.74,.08);
          wall(['#ca5742','#4b9096','#c39347'][j+1],7.55,2.64,u,2.56,.16,2.25,false,.18);
          for(let k=-2;k<=2;k++){
            orb(k%2?red:cream,s*6.42,2.2,z+u+k*.39,.135);
            for(let l=0;l<3;l++)orb([gold,'#b6c464','#da5730'][j+1],s*(6.85+l*.21),1.05,z+u+k*.34,.11);
          }
        }
        spill(s*4,z,gold);continue;
      }
      const [title,accent,base]=names[kind],book=kind==='books',coffee=kind==='coffee',cinema=kind==='cinema';
      const height=book?6.1:cinema?5:3.35;
      wall(base,9.55,height/2,0,2.5,height,7.5);
      wall(base,7.5,.15,0,2.6,.3,7.5);
      wall(base,7.5,2.97,0,2.8,.66,7.5);
      for(const u of [-3.62,-1.15,1.15,3.62])wall(base,7.43,1.42,u,2.26,2.84,.14);
      // A sheltered display bay with a built-up cornice and ribbed soffit.
      wall(dark,7.29,height+.082,0,2.61,.159,7.67);
      wall(accent,6.018,height+.166,0,.065,.037,7.68,true);
      wall(dark,6.096,2.52,0,.71,.121,7.58);
      for(let k=-13;k<=13;k++)wall(oak,6.08,2.435,.274*k,.66,.053,.055);
      for(const k of [-3.62,-1.15,1.15,3.62]){
        wall(dark,6.231,1.37,k,.207,2.38,.182);
        wall('#b68b62',6.118,1.37,k,.032,2.38,.055,true);
      }
      for(const k of [-1,0,1])wall('#f0bd82',6.04,2.39,k*2.39,.086,.026,1.36,true);
      wall(accent,6.13,2.64,0,.09,.05,7.5,true);
      panel(lettering([title],accent,base),s*6.08,3,z,3.85,.6,-s*Math.PI/2);
      wall(base,5.7,3.1,2.9,1.78,.66,.14);
      panel(lettering([title],accent,base),s*5.7,3.1,z+2.98,1.76,.62);
      if(book){
        // The shop has closed one blind. A shaded reading lamp remains on above it.
        for(let n=0;n<7;n++)wall('#704331',6.055,5.49-n*.105,2.36,.045,.078,1.34);
        wall(dark,6.03,4.075,0,.074,.39,.034);
        wall(dark,6.02,3.91,0,.14,.048,.28);
        wall('#fff1ba',6.01,4.32,0,.11,.17,.38,true);
        wall('#e1873d',6.01,4.425,0,.14,.05,.43,true);
        glimmer(-5.86,4.32,z,1.65);
        spill(-4.82,z+1.6,'#ffc476',3.6,7.2);
        wall('#d4b799',7.47,4.7,0,2.3,2.8,7.48);
        for(const a of [-1,1])wall('#304151',8.52,6.98,1.92*a,5,.2,4.56,false,0,.49*a);
        wall(oak,9.64,7.38,2.34,.65,2.6,.7);
        for(let k=-1;k<=1;k++){
          wall(oak,6.28,4.72,k*2.36,.16,2.82,1.68);
          wall('#efac61',6.18,4.72,k*2.36,.06,1.65,1.34,true);
          wall(oak,6.12,4.72,k*2.36,.08,1.72,.07);
          wall(oak,6.12,4.93,k*2.36,.08,.07,1.38);
          wall('#446242',6,3.78,k*2.36,.47,.3,1.74);
          for(let l=0;l<16;l++)orb(l%3?'#698b50':'#e99576',s*(5.76+random()*.31),3.87+random()*.19,z+k*2.36+random()*1.56-.78,.09);
        }
      }
      if(cinema){
        for(let k=-3;k<=3;k++)wall(k%2?red:cream,7.4,4,k*.56,1.56,1.95-Math.abs(k)*.34,.16,true);
        for(let k=-12;k<=12;k++)orb(cream,s*6,2.49,z+k*.28,.052);
      }
      for(let j=-1;j<=1;j++){
        const u=j*2.38;
        wall(book?'#a46537':coffee?'#19535e':cinema?'#502238':'#26443e',8.27,1.46,u,.1,2.3,2.27,true);
        if(book){
          for(let row=0;row<4;row++){
            wall(oak,7.28,.44+row*.51,u,1.12,.07,2.25);
            for(let n=0;n<12;n++){
              const h=.26+random()*.19;
              wall(['#dc985b','#96574a','#558486','#eac085','#bd7750'][Math.floor(random()*5)],7.03,.48+row*.51+h/2,u+(n-5.5)*.175,.4,h,.15,true);
            }
          }
        }else if(coffee){
          shape(disc,'#955936',s*7.27,.9,z+u,.62,.09,.62,true);
          glimmer(6.61,2.19,z+u,1.77);
          if(j===0)glimmer(7.02,1.06,z+u,.52);
          for(let n=0;n<5;n++)shape(disc,'#d88e4f',6.81,2.23+n*.044,z+u,.26-.034*n,.046,.26-.034*n,true);
          for(let k=0;k<9;k++)wall(k%3?'#69432f':'#855337',8.14,1.42,u+(k-4)*.24,.04,2.19,.224,true);
          wall('#3b2724',8.07,1.52,u,.16,.052,2.21,true);
          wall(dark,7.27,.59,u,.12,.6,.12);
          if(j===0)shape(disc,cream,s*7.14,1.05,z+u,.095,.2,.095,true);
          for(const k of [-1,1]){
            wall(base,7.38,.58,u+k*.83,.62,.54,.46);
            wall(base,7.61,1.01,u+k*.83,.1,.68,.48);
          }
          wall('#74968d',6.22,1.5,u-1.08,.08,2.27,.035,true);
        }else if(cinema){
          wall('#e6ad79',6.55,1.45,u,.08,1.78,1.34,true);
          wall(['#403758','#784236','#204556'][j+1],6.49,1.45,u,.06,1.71,1.26,true);
          shape(disc,cream,s*6.43,1.7,z+u,.38,.04,.38,true,Math.PI/2);
          for(let k=0;k<9;k++){
            const h=random()*.75+.18;
            wall(dark,6.39,.6+h/2,u+(k-4)*.13,.05,h,.13);
          }
        }else{
          for(let k=0;k<15;k++){
            const x=6.68+random(),v=u+random()*1.86-.93,h=.48+random();
            wall('#699556',x,.3+h/2,v,.04,h,.04,true);
            orb(k%2?'#ffa59a':cream,s*x,.3+h,z+v,.105);
          }
        }
        if(coffee){
          if(j===0){
            // A single unfinished cup and an open book at the window.
            wall('#fff0cc',7.05,.966,u+.28,.32,.022,.16,true,.05);
            wall('#ceb583',7.05,.966,u+.45,.32,.022,.17,true,-.05);
            wall('#93362b',7.05,.98,u+.369,.35,.012,.022);
          }
          wall('#b63227',6.39,2.4,u,.26,.16,2.28,true);
          wall('#8d4637',7.27,.88,u,1.07,.08,.72,true);
        }
        wall(dark,6.81,2.45,u,.025,.42,.025);
        orb(cream,s*6.81,2.22,z+u,.143);
      }
      spill(s*4.15,z,coffee?gold:accent);
      if(coffee)spill(s*3.5,z+2.2,cream,3,8);
    }
    // Festoon lights lead out of the market and into the wider square.
    for(const z of [-60,-65,-71]){
      for(let k=-10;k<=10;k++){
        const x=k*.54,h=4.38+x*x*.039;
        box(dark,x,h,z,.56,.027,.026,false,Math.atan(.078*x));
        orb(k%3?cream:red,x,h-.096,z,k%3?.057:.114);
      }
      for(const x of [-5.5,5.5])box(dark,x,5.55,z,1.5,.062,.075);
    }
    // One cross street cuts through both rows. Keep vehicles off the walking strip.
    for(let j=-5;j<=5;j++)box('#a6abaf',0,.019,-44.8+j*.59,5.9,.012,.29);
    for(const s of [-1,1]){
      box('#293340',s*24,-.02,-44.8,35,.05,6.6);
      for(let i=0;i<9;i++)box('#ccbd91',s*(8+4*i),.014,-44.8,1.8,.012,.09);
      for(let i=0;i<3;i++){
        const x=s*(10+7*i),z=-44.8+(i%2?1.42:-1.42);
        box(i===1?'#bc633b':'#b2bfcd',x,.58,z,4,.74,1.72);
        box('#294157',x,1.13,z,2.28,.56,1.61);
        for(const k of [-1,1]){
          box(i===1?red:cream,x-s*2.02,.58,z+k*.57,.07,.24,.41,true);
          for(const a of [-1,1])shape(disc,dark,x+a*1.28,.36,z+k*.84,.35,.18,.35,false,0,Math.PI/2);
        }
      }
      const x=s*4.25,z=-47.55;
      box(dark,x,1.72,z,.09,3.44,.09);
      box(dark,x,3.05,z,.42,1.16,.38);
      for(let j=-1;j<=1;j++)orb(j===-1?mint:'#493538',x,3.05+j*.35,z+.2,.133);
      spill(x,-45,'#9581ff');
      for(let j=0;j<14;j++){
        const x=s*((j>7?34:16)+random()*18),z=-51-j*5,h=8+random()*19;
        box('#22344b',x,h/2,z,4.3,h,4.1);
        for(let y=3;y<h;y+=1.45)shape(ribbon,j%3?'#608799':'#f3bc86',x-s*2.16,y,z,3.78,.088,1,true);
      }
      for(let j=0;j<10;j++){
        const t=j/9,x=s*(4.31+6.6*t*t);
        orb(cream,x,.046,-92-11*t,.059);
      }
      for(let j=0;j<23;j++){
        const z=-4-j*4;
        orb(j%3?mint:cream,s*4.31,.04,z,.047);
      }
    }
    // The beacon stays on the same bearing all the way to the garden.
    for(const x of [-6,-4])box('#9d4d52',x,12,-113,.5,24,.5,true);
    box('#d88054',-5,21,-113,.24,31,.24,true);
    for(const [y,r] of [[16,2.55],[26,1.7]]){
      shape(globe,'#be515f',-5,y,-113,r,r,r,true);
      for(let j=-2;j<=2;j++)for(let k=0;k<12;k++){
        const a=k*Math.PI/6,d=r*Math.sqrt(1-j*j*.09);
        orb(cream,-5+d*Math.sin(a),y+r*j*.3,-113+d*Math.cos(a),.069);
      }
    }
    orb(red,-5,36.5,-113,.16);
    const shaded=new T.MeshStandardMaterial({roughness:.69}),emissive=new T.MeshBasicMaterial();
    const zones=[];
    for(const {geo,lit,zone,items} of batches.values()){
      const mesh=new T.InstancedMesh(geo,lit?emissive:shaded,items.length);
      items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
      mesh.computeBoundingSphere();root.add(mesh);zones.push({mesh,zone});
    }
    const steamTime={value:0};
    const steam=new T.Mesh(new T.PlaneGeometry(.42,.62),new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{clock:steamTime},
      vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 st;uniform float clock;void main(){
        float y=st.y;
        float x=st.x-.5-.14*y*sin(6.*y-clock*1.1)-.074*sin(11.*y-clock*1.7);
        float width=.041+.145*y;
        float density=exp(-x*x/(width*width))*(1.-y)*smoothstep(0.,.12,y);
        gl_FragColor=vec4(1.,.92,.79,density*(.26+.11*sin(9.*y-clock*2.)));
      }`
    }));
    steam.position.set(7.14,1.46,-10.05);steam.rotation.y=-Math.PI/2;root.add(steam);
    // A small spray of light beside the stalls. Never flash the whole screen.
    const count=detail<.65?35:72;
    const sparks=new T.InstancedMesh(cube,emissive,count);
    sparks.frustumCulled=false;root.add(sparks);
    const hot=new T.Color(cream),cool=new T.Color(red),tone=new T.Color();
    const still=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let time=0;
    function update(player,dt){
      for(const {mesh,zone} of zones)mesh.visible=zone==='fixed'||Math.abs(player.z-12*zone)<38;
      steam.visible=Math.abs(player.z+10.05)<13;
      if(!still)steamTime.value+=dt;
      sparks.visible=Math.abs(player.z+60)<29;
      if(!sparks.visible||still&&time)return;
      time+=still?1:Math.min(dt,.08);
      for(let i=0;i<count;i++){
        const t=(time*.8+i*.618)%1,a=i*2.4,v=1.6+Math.sin(i)*.7;
        obj.position.set(-5.41+Math.cos(a)*t*v,.12+t*(6.5+Math.cos(i)-6.8*t),-60+Math.sin(a)*t*v);
        obj.scale.set(.016,.14*(1-t)+.025,.016);
        obj.rotation.set(0,0,-Math.atan2(Math.cos(a)*v,6.5+Math.cos(i)-13.6*t));
        obj.updateMatrix();sparks.setMatrixAt(i,obj.matrix);
        sparks.setColorAt(i,tone.copy(hot).lerp(cool,t));
      }
      sparks.instanceMatrix.needsUpdate=sparks.instanceColor.needsUpdate=true;
    }
    spill(-4.8,-60,red,3,5);
    return {replaces,update};
  }
  window.nightAvenue={build,replaces,solids};
})();
