// The far bank, between the two existing houses. Coordinates in metres, +z faces the bridge.
(() => {
  const door=-157.5, half=2.92, rear=door-10;
  const stools=[2.2,3.63,5.06,6.49,7.92].map(d=>({x:.12,z:door-d}));
  const inside=(x,z)=>Math.abs(x)<=half&&z<=door+.24&&z>=rear;
  const rect=(minX,maxX,minZ,maxZ)=>({minX,maxX,minZ,maxZ});
  const solids=[rect(-half,-2.74,rear,door),rect(2.74,half,rear,door),
    rect(-half,half,rear,rear+.53),rect(-half,-1.55,door-.17,door),rect(.21,half,door-.17,door),
    rect(.62,2.74,door-8.9,door-1.38),rect(-2.74,-2.16,door-9.1,door-1),
    ...stools.map(s=>rect(s.x-.23,s.x+.23,s.z-.23,s.z+.23))];
  function interaction(p){
    const s=stools.reduce((best,seat)=>{
      const d=Math.hypot(p.x-seat.x,p.z-seat.z);
      return d<1.26&&(!best||d<Math.hypot(p.x-best.x,p.z-best.z))?seat:best;
    },null);
    if(!s)return null;
    return {label:'坐下 · Starry River',action(){
      p.seated={x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch};
      Object.assign(p,s,{vx:0,vz:0,yaw:-.49,pitch:.32});
    }};
  }

  function build(T,parent,detail){
    let seed=7319;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const group=new T.Group();group.name='Starry River';group.position.z=door;parent.add(group);
    const pi=Math.PI, amber='#ffbc67',brass='#a26b41',walnut='#502f35',ink='#181426';
    const prism=['#ff527c','#ff9253','#ffde79','#59f5ba','#33ceff','#5869ff','#be65ff'];
    const batch=new Map(),dummy=new T.Object3D();
    const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,16);
    const globe=new T.SphereGeometry(1,14,10),ring=new T.TorusGeometry(1,.045,5,24);
    const solid=new T.MeshStandardMaterial({roughness:.49,metalness:.18});
    const luminous=new T.MeshBasicMaterial({toneMapped:false});
    const glass=new T.MeshBasicMaterial({transparent:true,opacity:.14,depthWrite:false});
    function add(geo,mat,x,y,z,w,h,d,color,rx=0,ry=0,rz=0){
      const key=geo.id+'/'+mat.id;
      if(!batch.has(key))batch.set(key,{geo,mat,items:[]});
      dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.updateMatrix();
      batch.get(key).items.push([dummy.matrix.clone(),new T.Color(color)]);
    }
    const box=(x,y,z,w,h,d,c,m=solid)=>add(cube,m,x,y,z,w,h,d,c);
    const cyl=(x,y,z,r,h,c,m=solid)=>add(cylinder,m,x,y,z,r,h,r,c);
    const rim=(x,y,z,r,c,m=solid)=>add(ring,m,x,y,z,r,r,r,c,pi/2);
    function paint(w,h,draw){
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      draw(canvas.getContext('2d'),w,h);
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      return map;
    }
    function panel(map,x,y,z,w,h,rx=0,ry=0,fade=false){
      const m=new T.MeshBasicMaterial({map,toneMapped:false,transparent:fade,depthWrite:!fade});
      const plane=new T.Mesh(new T.PlaneGeometry(w,h),m);
      plane.position.set(x,y,z);plane.rotation.set(rx,ry,0,'YXZ');group.add(plane);return plane;
    }
    // Layered, seeded pigment field in the ceiling's own UVs. No external image assets.
    const stars=paint(detail<.6?512:1024,detail<.6?1024:2048,(c,w,h)=>{
      const g=c.createLinearGradient(0,h,0,0);
      ['#171434','#35216f','#0e2360','#241445'].forEach((v,i)=>g.addColorStop(i/3,v));
      c.fillStyle=g;c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';
      function cloud(x,y,r,color,a){
        const f=c.createRadialGradient(x,y,0,x,y,r);
        f.addColorStop(0,color);f.addColorStop(1,'transparent');c.fillStyle=f;c.globalAlpha=a;
        c.fillRect(x-r,y-r,r*2,r*2);
      }
      for(let i=0;i<1800;i++){
        const y=rand(),drift=(rand()+rand()+rand()-1.5)*.34;
        const x=.51+.31*Math.sin(9*y+1)+drift;
        cloud(w*x,h*y,w*(.006+rand()**3*.19),drift<0?'#167ce9':'#ad38e9',.036);
      }
      for(let i=0;i<8400;i++){
        const x=rand()*w,y=rand()*h,r=(.22+rand()**9*1.65)*w/1024;
        c.fillStyle=i%8?'#cfebff':'#ffe2af';c.globalAlpha=.24+rand()*.73;
        c.beginPath();c.arc(x,y,r,0,2*pi);c.fill();
        if(i%152===0){
          cloud(x,y,r*23+9,'#579fff',.68);
          c.save();c.translate(x,y);c.rotate(rand()*.7);
          c.globalAlpha=.8;c.fillStyle='#ffffff';
          for(let j=0;j<4;j++){
            c.rotate(pi/2);c.beginPath();c.moveTo(-1.6,0);c.lineTo(0,r*11+5);c.lineTo(1.6,0);c.fill();
          }
          c.restore();
        }
      }
    });
    panel(stars,0,3.46,-5,5.58,9.96,pi/2);
    const sign=paint(1024,158,(c,w,h)=>{
      c.fillStyle='#131325';c.fillRect(0,0,w,h);c.strokeStyle='#b18455';c.lineWidth=5;c.strokeRect(8,8,w-16,h-16);
      c.textAlign='center';c.font='italic 112px Georgia,serif';c.shadowColor='#9581ff';c.shadowBlur=18;
      c.fillStyle='#fff1ce';c.fillText('Starry River',512,117);
      for(const x of [129,895]){
        c.fillStyle='#96eaff';c.beginPath();
        for(let i=0;i<8;i++){const a=pi*i/4,r=i%2?7:34;c.lineTo(x+Math.cos(a)*r,79+Math.sin(a)*r)}
        c.fill();
      }
    });
    panel(sign,0,3.13,.13,4.9,.755);panel(sign,0,2.52,-9.43,3.12,.48);
    const wood=paint(512,1024,(c,w,h)=>{
      c.fillStyle='#20171f';c.fillRect(0,0,w,h);
      for(let j=0;j<16;j++){
        c.fillStyle=['#472e35','#362737','#45303a','#543945'][j%4];c.fillRect(j*32,0,31,h);
        for(let i=0;i<140;i++){
          c.fillStyle=rand()<.5?'#fff1cb14':'#110d161c';c.fillRect(j*32+rand()*31,rand()*h,.8,rand()*160);
        }
      }
    });
    panel(wood,0,.024,-5,5.78,10,-pi/2);
    box(0,3.59,-5,5.84,.22,10,ink);box(0,1.73,-9.89,5.84,3.46,.2,walnut);
    // Two stepped parapets carry a brass balustrade above the illuminated sign.
    box(0,3.82,-.07,6.07,.29,.33,walnut);
    box(0,4.024,-.07,6.15,.101,.41,brass);
    for(let j=-10;j<=10;j++)box(j*.278,4.36,-.135,.041,.64,.043,brass);
    box(0,4.672,-.14,5.82,.056,.083,brass);
    for(const s of [-1,1]){
      box(2.85*s,1.94,.076,.19,3.9,.23,ink);
      box(2.85*s,1.94,.21,.038,3.9,.034,brass);
      box(2.85*s,2.35,.27,.074,.83,.091,'#ffd79b',luminous);
    }
    // Header sits above the open doorway and glazed bays.
    for(const s of [-1,1]){
      box(s*2.83,1.73,-5,.18,3.46,10,walnut);
      box(s*2.69,3.31,-5,.17,.22,10,brass);
      box(s*2.63,3.37,-5,.045,.035,10,'#877cff',luminous);
      for(let i=0;i<7;i++)box(s*2.715,1.55,-.24-i*1.54,.095,3.1,.098,ink);
    }
    for(const [x,w] of [[-2.22,1.3],[1.56,2.67]]){
      box(x,1.47,-.07,w,2.42,.04,'#91c9ff',glass);
      box(x,.24,-.07,w,.48,.21,walnut);
      for(let i=0;i<=Math.round(w/.88);i++)box(x-w/2+i*w/Math.round(w/.88),1.38,0,.079,2.76,.2,brass);
      box(x,2.23,.01,w,.055,.21,brass);
    }
    box(0,3.12,0,5.87,.89,.22,ink);
    box(0,2.67,.23,5.99,.12,.81,walnut);
    for(let i=0;i<7;i++)box((i-3)*.83,2.596,.61,.83,.03,.047,prism[i],luminous);
    const spill=paint(384,512,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,w,0);prism.forEach((v,i)=>g.addColorStop(i/6,v));
      c.fillStyle=g;c.fillRect(0,0,w,h);c.globalCompositeOperation='destination-in';
      const f=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
      f.addColorStop(0,'#ffffffa8');f.addColorStop(1,'transparent');c.fillStyle=f;c.fillRect(0,0,w,h);
    });
    for(const z of [.5,-3,-6.8]){
      const m=panel(spill,0,.033,z,6,6,-pi/2,0,true).material;
      m.blending=T.AdditiveBlending;m.opacity=.47;
    }
    // Turned stools, brass foot rail and beadboard underneath a long polished top.
    box(1.22,.54,-5.14,.93,1.07,7.49,walnut);
    box(1.21,1.083,-5.14,1.18,.1,7.54,brass);
    box(1.21,1.148,-5.14,1.23,.058,7.56,'#77494b');
    box(.75,1.006,-5.14,.03,.026,7.42,'#ffac69',luminous);
    for(let i=0;i<27;i++)box(.742,.52,-1.52-i*.278,.03,.94,.024,brass);
    add(cylinder,solid,.59,.21,-5.14,.026,7.41,.026,brass,pi/2);
    for(const {x,z:worldZ} of stools){
      const z=worldZ-door;
      cyl(x,.734,z,.287,.1,'#874949');cyl(x,.672,z,.263,.035,brass);
      rim(x,.26,z,.222,brass);
      for(let j=0;j<4;j++){
        const a=j*pi/2+.785;
        add(cylinder,solid,x+.193*Math.cos(a),.353,z+.193*Math.sin(a),.032,.66,.032,walnut,0,-a,.135);
      }
    }
    // Indexed bottle profiles, varied fill, paper bands, corks and reflected slivers.
    const profiles=[[.66,.72,.86],[.44,.56,.68],[.77,.8,.89]].map(([a,b,c])=>
      new T.LatheGeometry([[0,0],[.88,0],[1,.04],[1,a],[.83,b],[.34,c],[.34,.96],[.44,.98],[.44,1],[0,1]]
        .map(([x,y])=>new T.Vector2(x,y)),detail<.6?8:14));
    const enamel=new T.MeshPhongMaterial({shininess:65,specular:0xdbeeff,emissive:0x171026});
    function bottle(x,y,z,i,s=1){
      const h=s*(.238+rand()*.205),r=s*(.048+rand()*.042),col=prism[i%7];
      add(profiles[i%3],enamel,x,y,z,r,h,r,col);
      cyl(x,y+h,z,r*.36,.033,brass);
      cyl(x,y+h*.342,z,r*1.024,h*.205,i%3?'#d3beac':ink);
      rim(x,y+.014,z,r,col,luminous);
      box(x-r*.94,y+h*.45,z+r*.17,.007,h*.31,.008,'#e5f5ff',luminous);
    }
    for(const side of [-1,1]){
      const x=side*2.48;
      box(x,.49,-5,.51,.97,8.1,walnut);
      for(let k=0;k<4;k++){
        const y=1.02+k*.56;
        box(x,y,-5,.55,.07,8.1,brass);
        for(let i=0;i<7;i++){
          const z=-1.56-i*1.15;
          box(x-side*.268,y-.042,z,.027,.026,1.14,prism[(i+2*k)%7],luminous);
          for(let j=0;j<(detail<.6?2:4);j++)bottle(x,y+.04,z-.38+j*.24,i+k+j);
        }
      }
    }
    for(let i=0;i<15;i++)bottle(1.56,1.18,-1.83-i*.46,2*i,1.11);
    // Little star jars on the counter. Pinpoints are inside the glass, not camera overlays.
    const dust=[],tints=[];
    const table=paint(256,1024,(c,w,h)=>{
      c.fillStyle='#462d38';c.fillRect(0,0,w,h);
      for(let i=0;i<4100;i++){
        c.fillStyle=rand()<.5?'#e59b5d18':'#13092534';c.fillRect(w*rand(),h*rand(),.7,110*rand());
      }
      c.globalCompositeOperation='screen';
      for(let k=0;k<7;k++){
        const f=c.createRadialGradient(w*.55,h*(k+.5)/7,0,w*.55,h*(k+.5)/7,135);
        f.addColorStop(0,prism[k]+'83');f.addColorStop(1,'transparent');c.fillStyle=f;c.fillRect(0,0,w,h);
      }
    });
    panel(table,1.21,1.179,-5.14,1.23,7.56,-pi/2);
    for(let i=0;i<5;i++){
      const z=-2.51-i*1.45,x=1.24,h=.28+.22*rand(),color=prism[(i+3)%7];
      cyl(x,1.18+h/2,z,.126,h,color,glass);rim(x,1.2,z,.126,color,luminous);
      rim(x,1.18+h,z,.126,'#c5e8ff',luminous);cyl(x,1.205+h,z,.107,.048,brass);
      for(let j=0;j<130;j++){
        const a=rand()*2*pi,r=.112*Math.sqrt(rand());
        dust.push(x+r*Math.cos(a),1.21+rand()**1.7*(h-.06),z+r*Math.sin(a));
        tints.push(...new T.Color(j%3?color:'#fff7dc').toArray());
      }
    }
    const specks=new T.BufferGeometry();
    specks.setAttribute('position',new T.Float32BufferAttribute(dust,3));
    specks.setAttribute('color',new T.Float32BufferAttribute(tints,3));
    group.add(new T.Points(specks,new T.PointsMaterial({size:.012,vertexColors:true,depthWrite:false,transparent:true,blending:T.AdditiveBlending})));
    const halo=paint(128,128,c=>{
      const f=c.createRadialGradient(64,64,0,64,64,64);
      for(const [k,a] of [[0,1],[.22,.47],[.5,.13],[1,0]])f.addColorStop(k,'rgba(255,213,136,'+a+')');
      c.fillStyle=f;c.fillRect(0,0,128,128);
    });
    const bulb=new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    for(let i=0;i<5;i++){
      const z=-1.82-1.53*i,y=2.42+Math.sin(i*5)*.12;
      cyl(.94,(3.46+y)/2,z,.012,3.46-y,ink);cyl(.94,y,z,.069,.17,brass);
      add(globe,luminous,.94,y-.154,z,.092,.126,.092,'#ffdf91');
      const sprite=new T.Sprite(bulb);sprite.scale.setScalar(.92);sprite.position.set(.94,y-.154,z);group.add(sprite);
      cyl(1.01,1.195,z,.133,.027,brass);
      cyl(1.01,1.282,z,.075,.16,amber,luminous);cyl(1.01,1.31,z,.111,.26,'#b8dfff',glass);
    }
    for(let i=0;i<6;i++){
      const x=-2+i*.8;
      box(x,1.55,-9.771,.055,.06,.25,brass);
      add(cylinder,solid,x,1.55,-9.62,.337,.05,.337,ink,pi/2);
      add(cylinder,luminous,x,1.55,-9.585,.116,.024,.116,prism[i],pi/2);
    }
    for(const {geo,mat,items} of batch.values()){
      const m=new T.InstancedMesh(geo,mat,items.length);
      items.forEach(([a,c],i)=>{m.setMatrixAt(i,a);m.setColorAt(i,c)});
      m.computeBoundingSphere();group.add(m);
    }
    // Emitters are confined to the shop and its threshold.
    for(const [x,y,z,col,power] of [[-1.2,2.26,-2,'#699eff',12],[1.14,2,-5,'#ff9953',9],[-1,2.2,-8,'#b572ff',12]]){
      const l=new T.PointLight(col,power,5.6,1.7);l.position.set(x,y,z);group.add(l);
    }
    return group;
  }
  window.starryRiver={inside,solids,interaction,build,rear,door,stools};
})();
