// East basin. The original bridge and the arch form one walkable circuit.
(()=>{
  'use strict';
  const east=61,arch=46;
  const south=[-137.7,-131],north=[-155,-148.3];
  const onBridge=(x,z)=>Math.abs(x-arch)<=1.75&&Math.abs(z+143)<=5.4;
  const boardX=z=>53.2+Math.min(2.4,Math.abs(z+143)*.64);
  const onBoard=(x,z)=>Math.abs(z+143)<=5.4&&Math.abs(x-boardX(z))<=.95;
  const walkable=(x,z)=>x>=29.5&&x<=east&&
    (onBoard(x,z)||onBridge(x,z)||[south,north].some(([a,b])=>z>=a&&z<=b));
  const height=(x,z)=>onBridge(x,z) ? .65*Math.max(0,1-((z+143)/5.4)**2):0;
  const seats=[
    {x:57.8,z:-134.7,yaw:-1.31,pitch:.47,label:'看水'},
    {x:53,z:-153,yaw:2.52,label:'桥边花院'},
    {x:-18,z:-110,yaw:-.18,pitch:.34,label:'天台晚风'}
  ];
  const rect=(x,z,w,d)=>({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
  const tables=[[59,-135.49], [52.9,-151.6],[-17.1,-111.28]];
  const pots=[-22.25,-15.14];
  const beds=[[34,-131.54],[40,-131.54],[51,-131.54],[56,-131.54],[48,-154.48],[56,-154.48],[60,-154.48]];
  const solids=[rect(22.8,-137.56,.1,.1),...pots.map(x=>rect(x,-108,.84,.84)),...tables.map(([x,z])=>rect(x,z,1,.8)),...beds.map(([x,z])=>rect(x,z,1.85,.86)),
    ...seats.map(s=>rect(s.x,s.z,s.x===57.8?.76:1.85,s.x===57.8?1.85:.76)),
    ...[33,39,44,52,60].flatMap(x=>[-131.15,-137.67].map(z=>rect(x,z,.13,.13)))];
  function interaction(p){
    const seat=seats.find(s=>Math.abs((p.y??0)-(s.x<0?6.61:0))<.4&&Math.hypot(p.x-s.x,p.z-s.z)<1.48);
    if(!seat||p.seated)return null;
    return {label:'坐下 · '+seat.label,action(){
      p.seated={x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch};
      Object.assign(p,{x:seat.x,z:seat.z,yaw:seat.yaw,pitch:seat.pitch??-.06,vx:0,vz:0});
    }};
  }
  // World-space slopes. Filter each frequency before it becomes sub-pixel.
  const waterGLSL=`
    vec3 waterNormal(vec2 q,float t){
      vec4 phase=q.x*vec4(1.8,-3.4,8.7,19.3)+q.y*vec4(.87,2.8,4.2,-9.7)
        +t*vec4(1.29,1.96,-2.72,4.1);
      phase+=sin(phase.yxxy*.43+phase.xxyy*.3)*vec4(.45,.7,1.7,2.4);
      vec4 s=cos(phase)*(1.-smoothstep(vec4(.48),vec4(3.),fwidth(phase)));
      vec2 slope=vec2(dot(s,vec4(.016,-.019,.023,.017)),dot(s,vec4(.009,.016,.012,-.011)));
      vec3 cap=q.x*vec3(4.3,24.8,-13.)+q.y*vec3(-26.7,16.2,43.)+t*vec3(4.,-5.,6.);
      cap+=2.2*s.yxz;
      vec3 ripple=sin(cap)*(1.-smoothstep(vec3(.7),vec3(4.),fwidth(cap)));
      slope+=vec2(dot(ripple,vec3(.006,.013,-.007)),dot(ripple,vec3(-.021,.009,.012)));
      return normalize(vec3(slope.x,1.,slope.y));
    }
    vec3 riverSky(vec3 d,vec3 n,float dusk){
      float grazing=pow(1.-clamp(dot(-d,n),0.,1.),5.);
      vec3 deep=mix(vec3(.009,.038,.055),vec3(.002,.011,.024),dusk);
      vec3 horizon=mix(vec3(.145,.196,.31),vec3(.024,.052,.116),dusk);
      return mix(deep,horizon,.13+.75*grazing);
    }`;
  // Times are burst times in seconds. Each row gives time, lateral offset,
  // elevation, palette index, pattern and scale. Leave room for the embers to fall.
  const period=18;
  const score=[
    [1,-11,23,0,'peony',.84],[1.38,11,23,1,'peony',.84],
    [2.5,0,32,2,'willow',1.18],
    [5,-23,19,3,'ring',.8],[5.38,-12,24,1,'peony',.82],
    [5.76,0,29,0,'ring',1.08],[6.14,12,24,1,'peony',.82],[6.52,23,19,3,'ring',.8],
    [8.75,-16,29,2,'willow',1.03],[8.75,16,29,2,'willow',1.03],
    [10.2,0,24,3,'peony',.96],
    [12,-24,18,0,'peony',.8],[12,24,18,0,'peony',.8],
    [12.34,-14,26,1,'ring',1.05],[12.34,14,26,1,'ring',1.05],
    [12.78,0,37,2,'willow',1.38],
    [13.45,-20,20,2,'willow',.93],[13.45,20,20,2,'willow',.93],
    [13.97,0,25,3,'peony',1.06]
  ];
  score.forEach(Object.freeze);Object.freeze(score);
  const showAge=(clock,cue)=>(clock-cue+period)%period;
  function waterGeometry(T){
    // Both banks share the vertices at x=41. No overlapping transparent planes.
    const channel=new T.BufferGeometry();
    channel.setAttribute('position',new T.Float32BufferAttribute([
      -41,.025,-148, -41,.025,-138, 41,.025,-148, 41,.025,-138,
      41,.025,-179, 41,.025,-107, 108,.025,-179, 108,.025,-107
    ],3));
    channel.setIndex([0,1,2, 2,1,3, 4,2,6, 2,3,6, 3,7,6, 3,5,7]);
    return channel;
  }
  function build(T,parent,detail){
    const root=new T.Group();parent.add(root);root.visible=false;
    const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,10,7),leaf=new T.OctahedronGeometry(1);
    const rod=new T.CylinderGeometry(1,1,1,8),round=new T.CylinderGeometry(1,1,1,24);
    const iron='#213140',oak='#935437',gold='#ffb361',ivory='#ffe3ae',teal='#62dbe7';
    const paint=new T.MeshStandardMaterial({roughness:.68}),light=new T.MeshBasicMaterial();
    const batches=new Map(),obj=new T.Object3D(),up=new T.Vector3(0,1,0);
    let seed=733;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function place(geo,c,x,y,z,w,h,d,lit=false,dir){
      const key=geo.id+':'+lit;
      if(!batches.has(key))batches.set(key,{geo,lit,items:[]});
      obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,0,0);
      if(dir)obj.quaternion.setFromUnitVectors(up,dir);
      obj.updateMatrix();batches.get(key).items.push([obj.matrix.clone(),new T.Color(c)]);
    }
    const box=(...a)=>place(cube,...a);
    function line(a,b,r,c,lit=false){
      const v=new T.Vector3(...b).sub(new T.Vector3(...a)),len=v.length();
      place(rod,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,lit,v.normalize());
    }
    function canvas(w,h,paint){
      const el=document.createElement('canvas');el.width=w;el.height=h;
      paint(el.getContext('2d'),w,h);const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;return map;
    }
    const halo=canvas(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      for(const [r,a] of [[0,1],[.12,.56],[.33,.2],[.7,.045],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')');
      c.fillStyle=g;c.fillRect(0,0,128,128);
    });
    const glow=new T.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    const plane=new T.PlaneGeometry(),spills=[];
    function pool(x,y,z,w,d,c){spills.push([x,y,z,w,d,c])}
    function lamp(x,y,z){
      const ember=new T.Sprite(new T.SpriteMaterial({map:halo,color:gold,transparent:true,opacity:.62,depthWrite:false,blending:T.AdditiveBlending}));
      ember.position.set(x,y+.2,z);ember.scale.setScalar(1.04);root.add(ember);
      box(iron,x,y+.035,z,.31,.07,.31);
      for(const a of [-1,1])for(const b of [-1,1])line([x+a*.15,y+.05,z+b*.15],[x,y+.55,z],.014,iron);
      place(sphere,ivory,x,y+.19,z,.083,.148,.083,true);
      place(sphere,gold,x,y+.34,z,.034,.071,.034,true);
      for(let i=0;i<10;i++){
        const q=j=>[x+Math.cos(j*.628)*.06,y+.604+Math.sin(j*.628)*.06,z];
        line(q(i),q(i+1),.008,iron);
      }
      pool(x,y+.009,z,1.44,1.44,gold);
    }
    function sofa(x,z,side){
      const y=x<0?6.61:.06;
      function part(u,h,v,w,b,d,c){box(c,x+(side?v:u),y+h,z+(side?u:v),side?d:w,b,side?w:d)}
      const sign=side||x===53?-1:1;
      part(0,.24,0,1.9,.16,.77,oak);
      part(0,.415,0,1.84,.21,.73,'#9aa2b7');
      part(0,.73,.32*sign,1.88,.68,.19,'#51657a');
      for(const a of [-1,1]){
        part(.88*a,.55,0,.13,.25,.8,oak);
        part(.59*a,.699,.16*sign,.41,.4,.18,a<0?'#cf885e':'#719c9b');
        for(const b of [-1,1])part(.77*a,.11,.28*b,.08,.22,.08,iron);
      }
    }
    for(const s of seats)sofa(s.x,s.z,s.x===57.8);
    for(const [x,z] of tables){
      const y=x<0?6.61:.06;
      for(const a of [-1,1])for(const b of [-1,1])box(iron,x+.42*a,y+.29,z+.31*b,.043,.58,.043);
      box('#ad6840',x,y+.6,z,1.04,.07,.84,true);
      lamp(x-.22,y+.64,z);
      place(round,'#fdd7a1',x+.21,y+.717,z+.1,.079,.16,.079,true);
      place(round,oak,x+.21,y+.799,z+.1,.071,.005,.071);
    }
    // Leave the middle clear. The two approaches have different rhythms and surfaces.
    for(const z of [-134.4,-151.6]){
      box(iron,45.5,-.21,z,31.6,.42,6.8);
      for(let i=0;i<126;i++){
        const tone=rand();
        box(z> -140?(tone<.3?'#614344':tone<.7?'#764c3c':'#694339'):(i%2?'#283549':'#303c50'),
          29.88+i*.25,.027,z,.241,.054,6.8,true);
      }
      for(const k of [-1,1]){
        const edge=z+k*3.33;
        const spans=(z> -140?k<0:k>0)?[[29.8,44.05],[47.95,54.28],[56.92,61.25]]:[[29.8,61.25]];
        for(const [a,b] of spans){
          for(const y of [.23,.78])box(iron,(a+b)/2,y,edge,b-a,.049,.047);
          box(gold,(a+b)/2,.74,edge,b-a,.018,.025,true);
          box(iron,b,.41,edge,.055,.82,.055);
          for(let x=a;x<b-.1;x+=1.35)box(iron,x,.41,edge,.05,.82,.05);
        }
      }
      for(const y of [.21,.8])box(iron,61.19,y,z,.05,.055,6.76);
      for(let i=-3;i<=3;i++)box(iron,61.19,.42,z+i,.05,.84,.05);
    }
    for(const x of [33,39,44,52,60]){
      for(const z of [-131.15,-137.67]){
        const h=z< -135?1.06:3.18;
        box(iron,x,h/2,z,.1,h,.1);box(ivory,x,h,z,.19,.39,.19,true);
        box(iron,x,h+.21,z,.28,.06,.28);pool(x,.061,z,4.5,6,gold);
      }
    }
    // Folded timber crossing. Boards follow the very same centreline as collision.
    const timber=['#92644a','#80553f','#865c41','#986946','#725043'];
    const boards=new T.BufferGeometry(),vertices=[],uvs=[],stain=[],indices=[];
    const grain=canvas(1024,512,(ctx,w,h)=>{
      ctx.fillStyle='#f6eede';ctx.fillRect(0,0,w,h);
      for(let i=0;i<2100;i++){
        const x=(i*337)%w,y=(i*59.83)%h;
        ctx.strokeStyle=i%3?'#40211229':'#94533d52';
        ctx.lineWidth=.45+i%5*.18;
        ctx.beginPath();ctx.moveTo(x,y);
        ctx.bezierCurveTo(x+63,y+3,x+91,y-4,x+200+i%170,y+.8);ctx.stroke();
      }
    });
    grain.anisotropy=4;
    for(let j=0;j<54;j++){
      const z=-148.4+.2*j,x=boardX(z+.1);
      const tone=new T.Color(timber[(j*17+Math.floor(j/4))%5]);
      for(const end of [0,1])for(const side of [-1,1]){
        const v=z+.198*end;
        vertices.push(boardX(v)+side*1.18,.06,v);
        uvs.push(.5+.5*side,(j%8+end)/8);
        stain.push(tone.r,tone.g,tone.b);
      }
      const n=4*j;
      indices.push(n,n+2,n+1,n+2,n+3,n+1);
      for(const side of [-1,1]){
        const point=(v,h)=>[boardX(v)+side*1.12,h,v];
        line(point(z,.09),point(z+.2,.09),.05,oak);
        line(point(z,.121),point(z+.2,.121),.012,gold,true);
        if(j%6===3){
          place(round,iron,x+side*.93,-.31,z+.1,.1,.63,.1);
          box(ivory,x+side*1.12,.147,z+.1,.08,.054,.13,true);
        }
        for(const k of [.85,.96])place(round,iron,x+side*k,.062,z+.1,.014,.005,.014);
      }
    }
    boards.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    boards.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    boards.setAttribute('color',new T.Float32BufferAttribute(stain,3));
    boards.setIndex(indices);
    root.add(new T.Mesh(boards,new T.MeshBasicMaterial({map:grain,vertexColors:true})));
    // Six shallow spans, lit soffits and a line of amber lanterns on the far shore.
    const band=['#35c4ff','#9981ff','#ffad43','#ff6243','#ffcf4a','#41e594','#29bebb'];
    const bz=-111;
    // A continuous embankment closes the view through the spans.
    box('#192135',72,.35,-106.8,57,.79,1.1,true);
    for(let i=0;i<19;i++){
      const x=47+3*i,h=2.3+2.7*(1+Math.sin(i*4.13))+.84*Math.cos(i*7);
      box(i%3?'#26283b':'#1c2439',x,h/2,-102,2.97,h,4,true);
      box('#bf8959',x,h,-104.01,2.91,.053,.04,true);
      for(let floor=1;floor<h-.4;floor+=.79)for(let k=-2;k<=2;k++){
        if(Math.sin(i*33+floor*44+17*k)>.34)
          box(k%2?'#c4916e':'#758baf',x+.51*k,floor,-104.01,.24,.31,.035,true);
      }
    }
    for(let j=0;j<=6;j++){
      const x=55+5.5*j;
      box('#433b47',x,.69,bz,.64,1.55,2.42,true);
      box(band[j],x,.68,bz-1.23,.22,1.4,.055,true);
      box('#5c493e',x,.17,bz,1.04,.33,2.8,true);
      box(iron,x,3.5,bz-.94,.065,2.94,.065);
      place(sphere,'#ffdb8a',x,5,bz-.94,.132,.19,.132,true);
      const haze=new T.Sprite(new T.SpriteMaterial({map:halo,color:gold,transparent:true,
        opacity:.6,depthWrite:false,blending:T.AdditiveBlending}));
      haze.position.set(x,5,bz-1.09);haze.scale.setScalar(2.9);root.add(haze);
      box(iron,x,5.22,bz-.94,.38,.07,.38);
      if(j===6)break;
      box('#6a5046',x+2.75,2.05,bz,5.51,.32,2.42,true);
      box(gold,x+2.75,2.65,bz-1,5.5,.034,.034,true);
      for(let k=0;k<20;k++){
        const u=(k+.5)/20,xx=x+5.5*u;
        const base=.46+1.42*Math.sqrt(4*u*(1-u));
        const hue=new T.Color(band[j]).lerp(new T.Color(band[j+1]),u);
        box(hue.clone().multiplyScalar(.46),xx,(2+base)/2,bz,.28,2-base,2.37,true);
        const rim=t=>[x+5.5*t,.46+1.42*Math.sqrt(4*t*(1-t)),bz-1.25];
        line(rim(k/20),rim((k+1)/20),.085,hue,true);
        box(hue,xx,2.13,bz-1.23,.28,.126,.065,true);
        if(k%2===0)box(iron,xx,2.4,bz-1,.034,.51,.04);
      }
    }
    for(const [x,w] of [[48,14],[91,6]])box('#1b2431',x,1,bz,w,2.3,4,true);

    // Cupped ivory petals, with a cool rolled margin and warmer inner folds.
    const petals=[],tones=[],faces=[];
    function rose(x,y,z,size,spin){
      for(let j=0;j<24;j++){
        const a=spin+j*2.399963,open=j/23,start=petals.length/3;
        for(let v=0;v<=6;v++)for(let k=0;k<=10;k++){
          const t=v/6,s=k/5-1,theta=a+s*(.38+.4*t);
          const r=size*(.08+open*.29+t*(.13+.42*open)+.095*t*t*(1-s*s));
          const h=size*(t*(.94-.45*open-.17*s*s)+.042*Math.sin(5*theta+j)*t*t);
          petals.push(x+r*Math.cos(theta),y+h+.26*r*Math.cos(theta),z+r*Math.sin(theta));
          const col=new T.Color('#703d2b').lerp(new T.Color('#ffe29c'),t*t);
          col.lerp(new T.Color('#566fa4'),Math.pow(t,9)*(.28+.72*open));
          col.multiplyScalar(.68+.24*Math.cos(theta)+.08*Math.sin(j));
          tones.push(col.r,col.g,col.b);
          const n=start+v*11+k;
          if(k&&v)faces.push(n-12,n-1,n,n-12,n,n-11);
        }
      }
    }
    for(const [x,z] of tables.slice(0,2)){
      const u=x+.09,v=z-.15;
      place(round,'#354861',u,.837,v,.104,.28,.104,true);
      for(const h of [.715,.96,.98])place(round,gold,u,h,v,.109,.009,.109,true);
      for(let j=0;j<3;j++){
        const a=2.094*j+.4,b=u+.126*Math.cos(a),c=v+.126*Math.sin(a);
        line([u,.9,v],[b,1.071,c],.012,'#376646',true);
        place(sphere,'#386950',b,1.047,c,.12,.038,.09,true);
        rose(b,1.064,c,.141,j);
      }
    }
    const blooms=new T.BufferGeometry();
    blooms.setAttribute('position',new T.Float32BufferAttribute(petals,3));
    blooms.setAttribute('color',new T.Float32BufferAttribute(tones,3));
    blooms.setIndex(faces);blooms.computeVertexNormals();
    root.add(new T.Mesh(blooms,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
    // Tied arch with a shallow deck, gold hangers and a spectrum along the waterline.
    const spectrum=['#ff656c','#ffae53','#ffde82','#63deb9','#51c9fe','#ac90ff','#ef7bd0'];
    for(let j=0;j<36;j++){
      const z=-148.4+.3*j,y=height(arch,z+.15);
      box(j%3?'#775346':'#634539',arch,y-.069,z+.15,3.91,.24,.298,true);
      for(const dx of [-1.64,1.64])box(j%3?iron:ivory,arch+dx,y+.056,z+.15,.064,.012,.264,true);
      for(const side of [-1,1]){
        const x=arch+1.91*side;
        const top=v=>[x,.05+4.8*Math.sin(Math.PI*v/36),-148.4+v*.3];
        const rail=v=>[x,1+height(arch,-148.4+v*.3),-148.4+v*.3];
        line(top(j),top(j+1),.106,gold,true);
        line(rail(j),rail(j+1),.044,iron);
        if(j%3===0)line([x,y,z],j>2&&j<34?top(j):rail(j),.029,iron);
        box(spectrum[Math.floor(j*7/36)],x,y-.08,z+.15,.087,.114,.3,true);
      }
    }
    function plant(x,y,z,r){
      for(let j=0;j<13;j++){
        const a=j*2.4,v=new T.Vector3(Math.cos(a),.47+rand()*1.7,Math.sin(a)).normalize();
        const h=r*(.45+.5*rand());
        place(leaf,['#26645d','#467b64','#6a946a','#479c87'][j%4],x+v.x*h,y+v.y*h,z+v.z*h,h*.32,h,h*.19,true,v);
      }
    }
    for(const [x,z] of beds){
      box('#553938',x,.29,z,1.85,.53,.86);
      for(let j=-1;j<=1;j++)plant(x+j*.61,.54,z,.57+rand()*.52);
      for(let j=0;j<7;j++)place(leaf,j%2?'#ffaa9e':ivory,x+rand()*1.7-.85,1+rand()*.47,z+rand()*.53-.26,.08,.09,.09,true);
    }
    // Slatted garden canopy and suspended glass beads.
    for(const x of [48,56]){
      box(iron,x,1.85,-154.69,.16,3.7,.16);
      box(iron,x,3.66,-152.63,.17,.14,4.42);
    }
    for(let i=0;i<12;i++)box(oak,52,3.73,-154.9+i*.39,8.88,.095,.18);
    for(let j=0;j<13;j++){
      const x=48.3+.62*j,h=2.72+rand()*.46;
      line([x,3.7,-150.6],[x,h,-150.6],.011,iron);
      for(let k=0;k<3;k++)place(sphere,spectrum[(j+k)%7],x,h+.17*k,-150.6,.086,.074,.086,true);
    }
    function sign(x,y,z,words,c,angle,vertical=false){
      const map=canvas(vertical?144:768,vertical?576:160,(g,w,h)=>{
        g.fillStyle='#122034';g.fillRect(0,0,w,h);g.strokeStyle=c;g.lineWidth=6;g.strokeRect(8,8,w-16,h-16);
        g.textAlign='center';g.textBaseline='middle';g.font='bold 88px sans-serif';g.fillStyle=c;
        if(vertical)Array.from(words).forEach((a,i)=>g.fillText(a,w/2,(i+.5)*h/words.length));
        else g.fillText(words,w/2,h/2,w-40);
      });
      const mesh=new T.Mesh(plane,new T.MeshBasicMaterial({map}));
      mesh.scale.set(vertical?.54:3.6,vertical?2.16:.75,1);
      mesh.position.set(x,y,z);mesh.rotation.y=angle;root.add(mesh);
    }
    sign(22.8,1.61,-137.43,'东岸栈桥  →  听水',ivory,0);
    box(iron,22.8,1.27,-137.56,.077,2.54,.078);
    sign(22.8,1.61,-137.67,'←  东岸栈桥',teal,Math.PI);
    sign(31,2.45,-155.21,'花院  ·  拱桥  →',teal,0);
    // Warm windows under a narrow awning on the return walk.
    for(let j=0;j<4;j++){
      const x=31.3+j*3.82;
      box('#252942',x,2.18,-156.35,3.82,4.42,1.87);
      box(j%2?'#d57748':'#fac080',x,1.49,-155.39,3.4,2.55,.08,true);
      for(let i=-3;i<=3;i++)box(iron,x+i*.51,1.46,-155.31,.054,2.69,.08);
      for(const y of [.51,2.25,2.75])box(iron,x,y,-155.3,3.62,.08,.1);
      box('#5c3340',x,3.23,-155.04,3.78,.22,1.73);
      box(iron,x-1.44,2.72,-154.76,.59,2.22,.1);
      sign(x-1.44,2.72,-154.69,['夜半食堂','手作饺子','旧唱片','深夜茶房'][j],j%2?teal:ivory,0,true);
      for(let k=0;k<4;k++){
        const a=x-.72+k*.61;
        place(sphere,j%2?gold:'#f57252',a,2.71,-154.36,.185,.32,.185,true);
        for(let b=-2;b<=2;b++)place(round,'#8e422c',a,2.71+b*.096,-154.36,.19-b*b*.009,.013,.19-b*b*.009,true);
      }
      pool(x,.061,-154.3,4.85,6.72,j%2?gold:'#ec775c');
    }
    // A screen of plants and lit clerestory windows behind the garden.
    box('#192b37',54,2.58,-156.27,17.9,5.16,1.4,true);
    for(let j=0;j<8;j++){
      const x=46.5+j*2.04;
      box(j%3?'#43737a':'#dd975e',x,2.54,-155.53,1.86,3.17,.09,true);
      for(const y of [1.35,3.4])box(iron,x,y,-155.46,1.95,.067,.078);
      box(iron,x,2.54,-155.46,.07,3.24,.09);
      plant(x,.43,-155.12,1.43);
      pool(x,.063,-154.87,3.35,4,teal);
    }
    for(const x of pots){
      place(round,'#815442',x,6.92,-108,.42,.62,.42);
      plant(x,7.18,-108,.84);
    }
    box(iron,44.32,2.25,-156.36,.12,4.5,1.9);
    sign(44.4,2.19,-156.36,'灯影小巷',ivory,Math.PI/2,true);
    // The two apartment ends now face the new passage.
    for(const [x,z,sign,floors] of [[50,-128.93,-1,2],[37,-156.07,1,4]]){
      for(let f=0;f<floors;f++){
        const y=1.43+3.1*f;
        for(let j=-1;j<=1;j++){
          const u=x+j*2.43;
          box(iron,u,y,z,1.69,1.91,.086);
          box((f+2*j)%3===0?'#edb475':'#43617e',u,y,z+sign*.058,1.51,1.72,.045,true);
          box(iron,u,y,z+sign*.114,.067,1.84,.052);
          box(iron,u,y+.39,z+sign*.114,1.59,.052,.052);
          box('#696478',u,y-.94,z+sign*.14,1.89,.13,.38);
        }
        box('#42445a',x,y+1.51,z+sign*.09,8.18,.14,.22);
      }
      for(const u of [x-3.84,x+3.84])box(iron,u,floors*1.55,z+sign*.14,.12,floors*3.1,.12);
    }
    // Towers face the end of the pier. Their bands and water share the same palette.
    const colors=['#ffa077','#87cbff','#ffa6c9','#ffd784','#ba9bfd','#64dbde','#fc809f'];
    const highrise=new T.CylinderGeometry(3.91,3.91,1,64,1,true);
    const curtain=new T.InstancedMesh(highrise,new T.ShaderMaterial({
      vertexShader:`varying vec3 p,n;
        varying vec2 bay;
        varying float floorCount;
        void main(){
          p=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
          n=normal;
          floorCount=instanceMatrix[1].y;
          bay=uv*vec2(32.,floorCount);
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`varying vec3 p,n;
        varying vec2 bay;
        varying float floorCount;
        float pick(vec2 cell){
          vec3 q=fract(vec3(cell.xyx)*vec3(.1031,.1137,.0973));
          q+=dot(q,q.yzx+31.32);
          return fract((q.x+q.y)*q.z);
        }
        void main(){
          vec2 cell=floor(bay),f=fract(bay),aa=min(vec2(.24),fwidth(bay));
          vec2 border=smoothstep(vec2(.04)-aa,vec2(.06)+aa,min(f,1.-f));
          float pane=border.x*border.y;
          vec3 eye=normalize(cameraPosition-p);
          vec3 ray=reflect(-eye,normalize(n));
          float id=pick(cell+floorCount);
          float slat=.52+.48*cos(53.*f.x);
          float shade=smoothstep(.18,.82,f.y)*(.45+.32*slat);
          vec3 room=mix(vec3(.86,.43,.18),vec3(.31,.58,.84),step(.78,id));
          float lit=smoothstep(.63,.73,id)*(.23+.64*pick(cell.yx))*(1.-shade);
          vec3 blue=mix(vec3(.006,.011,.032),vec3(.053,.12,.23),smoothstep(-.28,.6,ray.y));
          blue+=vec3(.084,.066,.132)*pow(max(0.,1.-abs(ray.x+.4)),9.);
          vec3 result=mix(vec3(.014,.021,.04),blue*(.54+.46*id)+lit*room,pane);
          gl_FragColor=vec4(result,1.);
          #include <colorspace_fragment>
        }`
    }),7);
    root.add(curtain);
    for(let j=0;j<7;j++){
      const z=-173+j*10,h=[13,19,16,23,18,14,21][j],x=95+(j%2)*4;
      obj.position.set(x,h*.5,z);obj.rotation.set(0,0,0);obj.scale.set(1,h,1);
      obj.updateMatrix();curtain.setMatrixAt(j,obj.matrix);
      const cap=1.1+.52*(j%3);
      place(round,'#202d45',x,h+cap*.5,z,3.18,cap,3.18,true);
      place(round,'#374663',x,h+.05,z,4.19,.13,4.19,true);
      place(round,ivory,x,h+cap,z,3.35,.074,3.35,true);
      place(round,colors[j],x,h+cap*.66,z,3.22,.043,3.22,true);
      for(let k=0;k<24;k++){
        const a=k*Math.PI/12;
        const dx=Math.cos(a),dz=Math.sin(a);
        box(k%3?'#805e42':ivory,x+3.29*dx,h+cap*.5,z+3.29*dz,.058,cap,.058,true);
        if(k%3===0)box('#41516c',x+3.94*dx,h*.5,z+3.94*dz,.065,h,.065,true);
      }
      for(let i=0;i<h;i++){
        const hue=new T.Color(colors[j]).multiplyScalar(i%4===3?.96:.49);
        place(round,i===h-1?ivory:hue,x,i+.93,z,4.01,i===h-1?.105:.048,4.01,true);
      }
      // Glazed arcade with recessed shop lights at the waterline.
      box('#152034',89,1.36,z,2,2.75,10,true);
      box(teal,87.92,.27,z,.08,.094,10,true);
      box('#584333',87.86,2.64,z,.9,.23,10,true);
      box(gold,87.44,2.54,z,.032,.055,10,true);
      for(let k=0;k<6;k++){
        const u=z+(k+.5)*10/6-5;
        box((k+j)%3?'#c48253':'#405b73',87.95,1.44,u,.056,1.91,1.46,true);
        box('#23223b',87.86,1.44,u,.081,2.02,.066,true);
        box('#302c3b',87.86,1.93,u,.11,.064,1.55,true);
        box('#463438',87.55,1.38,u-.82,.18,2.44,.14,true);
      }
    }
    curtain.computeBoundingSphere();
    const time={value:12.35},night={value:0};
    const banks=`
      const float g=9.81;
      float heightAt(float b,float launch){
        return (8.4+3.5*cos(1.72*b-launch*.68)+1.12*sin(launch*.93+b))*(1.-.095*abs(b));
      }
      float speedAt(float b,float off,float age){
        return sqrt(2.*g*heightAt(b,time-age)*(1.-.048*off*off));
      }
      vec3 jet(float b,float off,float age,float speed){
        vec2 drift=vec2(.21*sin(.62*(time-age)+b),.19*off);
        return vec3(76.+age*drift.x,.025+age*(speed-.5*g*age),
          -143.+5.88*b+.84*off+age*drift.y);
      }
      float liftAt(float b,float side){return 2.3+.46*cos(b)+.31*side;}
      vec3 arc(float b,float side,float u){
        return vec3(71.+.43*side,.025+4.*u*(1.-u)*liftAt(b,side),
                    -143.+5.88*b+4.7*side*(u-.5));
      }
      vec3 lightAt(float b){
        float hue=.5+.5*sin(b*2.1+time*.38);
        return mix(vec3(.024,.62,1.),vec3(.78,.069,1.),hue);
      }
      // Seven vertical cannons, then two outwards-opening fans of six streams.
      // Gate at emission time, never at observation time: the airborne column
      // detaches from its nozzle and falls after the valve has closed.
      float gate(float t,float start,float duration){
        float a=mod(t-start,${period}.);
        return smoothstep(0.,.18,a)*(1.-smoothstep(duration-.24,duration,a));
      }
      // An always-on double crown in front of the high jets. Aim is sampled
      // at launch. The free jet follows a chord, with no mid-air steering.
      vec2 polar(float a){return vec2(cos(a),sin(a));}
      vec3 crown(float id,float u,float flight){
        float angle=(id-19.)*.392699082;
        float twist=.92+.52*sin(1.04719755*(time-u*flight)+2.*angle);
        vec2 q=mix(1.12*polar(angle),2.27*polar(angle+twist),u);
        return vec3(67.7+q.x,.025+.5*g*flight*flight*u*(1.-u),-143.+q.y);
      }
      float peak(float id){
        if(id>=19.)return 3.12+2.63*mod(id,2.);
        if(id<7.)return 32.-5.3*abs(id-3.);
        return 15.-1.35*mod(id-7.,6.);
      }
      float valve(float id,float launch){
        if(id>=19.)return 1.;
        float b=id-3.,wing=mod(id-7.,6.);
        if(id>=7.)return max(gate(launch,3.1+.23*wing,2.6),gate(launch,10.4+.14*wing,3.15));
        return max(max(gate(launch,-.88+.31*abs(b),1.84),
                       gate(launch,4.6+.46*(b+3.),1.35)),
                   gate(launch,10.8-.32*abs(b),3.05));
      }
      vec3 cannon(float id,float t,float vy){
        if(id>=19.)return crown(id,t*g/(2.*vy),2.*vy/g);
        float wing=mod(id-7.,6.),side=id<13.?-1.:1.;
        float z=id<7.?5.88*(id-3.):side*(8.6+.39*wing+t*(.96+1.06*wing));
        return vec3(id<7.?79.:73.6,.025+t*(vy-.5*g*t),-143.+z);
      }
      vec3 plumeColor(float id,float emission){
        if(id>=19.){
          float glint=.5+.5*cos(.78539816*id-2.0943951*emission);
          return mix(vec3(.018,.73,.97),vec3(1.,.48,.11),pow(glint,3.));
        }
        vec3 cool=mix(vec3(.024,.44,1.),vec3(.85,.08,.68),.5+.5*cos(1.2*id));
        float gold=smoothstep(9.5,10.8,mod(emission,${period}.))*
          (1.-smoothstep(.8,3.,abs(id-3.)));
        return mix(cool,vec3(1.,.40,.037),gold);
      }`;
    // One pass for the entire waterfront. Mirror eye and basis in y=.025,
    // reversing local X as well to preserve the camera's handedness.
    const mirror=new T.PerspectiveCamera(),vp=new T.Matrix4();
    const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
    const reflection={value:target.texture},mirrorVP={value:vp};
    const clear=new T.Color(),clip=new T.Plane(),q=new T.Vector4(),v=new T.Vector4();
    let lastSample=-1;
    const lastView=new T.Matrix4(),lastProjection=new T.Matrix4();
    const viewFrustum=new T.Frustum(),viewProjection=new T.Matrix4();
    const waterBounds=[[-41,41,-148,-138],[41,108,-179,-107]].map(([x,u,z,v])=>
      new T.Box3(new T.Vector3(x,.024,z),new T.Vector3(u,.026,v)));
    function reflectHaven(renderer,scene,camera){
      if(camera===mirror||camera.position.y<=.026)return;
      viewFrustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      if(!waterBounds.some(box=>viewFrustum.intersectsBox(box)))return;
      // Never reuse a stale projection while moving or turning.
      if(time.value>=lastSample&&time.value-lastSample<1/30&&
          lastView.equals(camera.matrixWorld)&&lastProjection.equals(camera.projectionMatrix))return;
      lastSample=time.value;lastView.copy(camera.matrixWorld);lastProjection.copy(camera.projectionMatrix);
      const prev=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
      renderer.getClearColor(clear);
      renderer.getDrawingBufferSize(size);
      const scale=Math.min(.8,(detail<.65?544:1280)/Math.max(size.x,size.y));
      target.setSize(Math.max(1,Math.floor(size.x*scale)),Math.max(1,Math.floor(size.y*scale)));
      mirror.matrixAutoUpdate=false;
      mirror.matrix.makeScale(1,-1,1).multiply(camera.matrixWorld);
      mirror.matrix.elements[13]+=.05;
      mirror.matrix.scale(flip);
      mirror.updateMatrixWorld(true);
      mirror.projectionMatrix.copy(camera.projectionMatrix);
      const e=mirror.projectionMatrix.elements;
      // Oblique near plane discards submerged foundations.
      clip.normal.set(0,1,0);clip.constant=-.024;
      clip.applyMatrix4(mirror.matrixWorldInverse);
      v.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant);
      q.set((Math.sign(v.x)+e[8])/e[0],(Math.sign(v.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
      v.multiplyScalar(2/v.dot(q));
      e[2]=v.x;e[6]=v.y;e[10]=v.z+1;e[14]=v.w;
      mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
      vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      basin.visible=false;
      try{
        renderer.setRenderTarget(target);
        renderer.setClearColor(0,0);
        renderer.clear();
        renderer.render(scene,mirror);
      }finally{
        renderer.setRenderTarget(prev);
        renderer.setClearColor(clear,alpha);
        basin.visible=true;
      }
    }
    const flip=new T.Vector3(-1,1,1);
    const channel=waterGeometry(T);
    const lanterns=window.nightQuay.riverLanterns;
    const basin=new T.Mesh(channel,new T.ShaderMaterial({
      uniforms:{time,night,reflection,mirrorVP,
        lanternSites:{value:lanterns.map(([x,z])=>new T.Vector2(x,z))},
        lanternColors:{value:lanterns.map(row=>new T.Color(row[3]))},
        band:{value:band.map(c=>new T.Color(c))}},
      vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:`varying vec3 p;uniform float time,night;
      uniform sampler2D reflection;
      uniform mat4 mirrorVP;
      uniform vec3 band[7];
      uniform vec2 lanternSites[${lanterns.length}];
      uniform vec3 lanternColors[${lanterns.length}];
      ${waterGLSL}
      void main(){
        vec3 d=normalize(p-cameraPosition);
        vec3 n=waterNormal(p.xz,time);
        float local=clamp(floor((p.z+143.)/5.88+.5),-3.,3.);
        float dz=p.z+143.-local*5.88;
        float side=dz<0.?-1.:1.;
        vec2 delta=vec2(p.x-71.-.43*side,dz-side*2.35);
        float r=length(delta);
        float phase=r*14.-time*6.4+local;
        float swell=exp(-1.2*r)*(1.-smoothstep(.8,3.,fwidth(phase)));
        n.xz*=mix(.35,.53,smoothstep(29.,57.,p.x));
        vec3 lamp=vec3(0.);
        if(abs(p.x)<12.){
          for(int i=0;i<${lanterns.length};i++){
            vec2 deltaL=p.xz-lanternSites[i];
            float rL=length(deltaL);
            float wL=exp(-1.9*rL);
            float ripple=cos(rL*18.-time*3.6+float(i)*2.4);
            n.xz+=.061*ripple*wL*deltaL/max(.025,rL);
            lamp+=lanternColors[i]*wL*(.14+.052*ripple);
          }
        }
        n.xz+=.14*delta/max(.03,r)*swell*cos(phase);
        n=normalize(n);
        vec4 uvh=mirrorVP*vec4(p,1.);
        vec2 uv=.5+.5*uvh.xy/uvh.w;
        float rough=1.-smoothstep(7.,39.,distance(p,cameraPosition));
        vec2 slope=vec2(dot(n.xz,vec2(-d.z,d.x)),dot(n.xz,d.xz));
        // The along-view slope stretches reflected lights; keep horizontal
        // motion smaller so nearby architecture stays recognizable.
        vec2 jitter=slope*vec2(.23,.72)*(.44+.56*rough);
        uv+=jitter;
        vec2 border=min(uv,1.-uv);
        float mask=smoothstep(0.,.024,min(border.x,border.y));
        vec4 light=texture2D(reflection,uv);
        // Short vertical filter breaks up thin reflections without smearing adjacent lamps.
        vec2 tap=vec2(.00045,.002+.004*rough);
        light=.52*light+.24*(texture2D(reflection,uv+tap)+texture2D(reflection,uv-tap));
        // Water-to-air reflectance is ~2% at normal incidence. Only
        // grazing paths approach a mirror; reflected sky replaces, not
        // adds to, the transmitted body colour.
        float mu=clamp(dot(-d,n),0.,1.);
        float fresnel=.0204+.9796*pow(1.-mu,5.);
        vec3 skyWater=riverSky(d,n,night);
        vec3 body=skyWater*.27;
        vec3 reflected=mix(skyWater,light.rgb,clamp(light.a*mask,0.,1.));
        vec3 c=mix(body,reflected,fresnel);
        float bankDistance=5.-abs(p.z+143.);
        float quay=1.-smoothstep(29.,41.,p.x);
        c*=1.-quay*.39*exp(-max(0.,bankDistance)*3.);
        c+=lamp;
        float span=clamp((p.x-55.)/5.5+.13*slope.x,0.,5.999);
        int pier=int(span);
        vec3 wash=mix(band[pier],band[pier+1],fract(span));
        c+=wash*exp(-.47*abs(p.z+112.25))*clamp(.28+2.4*slope.y,.08,.47)*
          smoothstep(54.,56.,p.x)*(1.-smoothstep(87.,89.,p.x));
        // Thin aerated slugs at the arch impact, broken into drifting
        // patches by the same wave field instead of a uniform emissive ring.
        float breakup=.64+.36*cos(delta.x*12.3+delta.y*17.1-time*2.7);
        c+=vec3(.39,.61,.76)*(.23*exp(-5.*r)+.10*swell*(1.+sin(phase)))*breakup;
        vec2 crownDelta=p.xz-vec2(67.7,-143.);
        float ring=abs(length(crownDelta)-2.27);
        float glints=.5+.5*cos(8.*atan(crownDelta.y,crownDelta.x+.0001)-2.0943951*time);
        c+=mix(vec3(.023,.38,.53),vec3(.68,.28,.056),glints)*
          exp(-4.9*ring)*(.49+.25*cos(24.*ring-6.8*time)+.16*sin(39.*slope.x));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
    }));
    basin.onBeforeRender=reflectHaven;
    basin.material.addEventListener('dispose',()=>target.dispose());
    root.add(basin);
    // Seven banks share their light and choreography with the water shader.
    const resolution={value:500},size=new T.Vector2();
    const resize=renderer=>{resolution.value=renderer.getRenderTarget()?.height??renderer.getDrawingBufferSize(size).y};
    // Keep the 49 streams, 14 low arches and 35 show jets in one draw.
    const tube=new T.CylinderGeometry(1,1,1,detail<.65?6:10,detail<.65?18:32,true);
    const cores=new T.InstancedMesh(tube,new T.ShaderMaterial({
      uniforms:{time},transparent:true,depthWrite:false,
      vertexShader:`uniform float time;varying vec3 hue;varying vec4 flow;varying float density;
      ${banks}
      void main(){
        float i=float(gl_InstanceID)-24.;
        bool arch=i>24.;
        float bank=arch?floor((i-25.)*.5)-3.:floor(i/7.+.5);
        float side=mod(i,2.)*2.-1.;
        float offset=i-bank*7.;
        float u=uv.y;
        float age=1.72*u;
        float a=uv.x*6.2831853;
        float f=sin(32.*u-9.*time+i)+.45*sin(5.*a+u*19.-6.*time);
        vec3 radial=vec3(sin(a),0.,cos(a));
        vec3 p;
        density=1.;
        hue=lightAt(bank);
        if(i>=58.){
          float id=i-39.,flight=sqrt(8.*peak(id)/g);
          p=crown(id,u,flight);
          vec3 axis=normalize(crown(id,u+.002,flight)-crown(id,u-.002,flight));
          vec3 across=normalize(cross(axis,vec3(1.,0.,0.)));
          radial=sin(a)*across+cos(a)*cross(across,axis);
          p+=radial*(.047+.043*u+.013*f);
          hue=plumeColor(id,time-u*flight);
          density=1.-.57*smoothstep(.49,1.,u);
          arch=true;
        }else if(i>=39.){
          float id=i-39.,vy=sqrt(2.*g*peak(id));
          // Fans stay coherent past their apex, thinning on the way down.
          age=u*vy/g*(id<7.?1.:1.72);
          density=valve(id,time-age);
          p=cannon(id,age,vy);
          float radius=id<7.?.48-.062*abs(id-3.):.143*(1.-.71*u);
          if(id>=7.){
            float side=id<13.?-1.:1.;
            vec3 axis=normalize(vec3(0.,vy-g*age,side*(.96+1.06*mod(id-7.,6.))));
            radial=vec3(sin(a),-cos(a)*axis.z,cos(a)*axis.y);
          }
          p+=radial*radius*(1.+.77*u+1.08*u*u*u)*(.98+.106*f);
          hue=plumeColor(id,time-age)*.81;
          arch=false;
        }else if(arch){
          float lift=liftAt(bank,side);
          vec3 tangent=normalize(vec3(0.,4.*lift*(1.-2.*u),side*4.7));
          radial=vec3(sin(a),0.,0.)+cos(a)*vec3(0.,-tangent.z,tangent.y);
          p=arc(bank,side,u);
          p+=radial*(.047+.012*f+.028*u);
        }else{
          float speed=speedAt(bank,offset,age);
          p=jet(bank,offset,age,speed);
          u=min(1.,age*g/speed);
          p+=radial*(.102+.054*u+.126*u*u*u)*(.99+.10*f);
        }
        flow=vec4(uv.x,u,abs(dot(radial,normalize(cameraPosition-p))),arch?1.:0.);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
      fragmentShader:`uniform float time;varying vec3 hue;varying vec4 flow;varying float density;
      void main(){
        float u=flow.y,a=flow.x*6.2831853;
        float phase=u*41.-time*10.;
        float thread=sin(11.*a+sin(phase*.64)+u*6.);
        float threadAA=1.-smoothstep(.8,4.,fwidth(11.*a+phase));
        float foam=clamp(.5+threadAA*(.22*thread+.16*sin(phase+3.*a)
          +.11*cos(phase*1.7-7.*a)),0.,1.);
        // Viewed through a longer chord, water takes on the submerged
        // lamp's hue. Aeration develops as the jet approaches its apex;
        // white is scattered light from entrained air, not emissive tubing.
        float chord=clamp(flow.z,0.,1.);
        float fresnel=.0204+.9796*pow(1.-chord,5.);
        float aeration=mix(.16,.73,smoothstep(.12,.93,u))*(.45+.55*foam);
        float tip=flow.w>.5?0.:smoothstep(.62,.94+.06*foam,u);
        float opticalDepth=(.7+1.5*aeration)*chord;
        float opacity=1.-exp(-opticalDepth);
        vec3 volume=mix(hue*.69,vec3(.59,.74,.83),aeration)*(.76+.24*foam);
        // A restrained specular edge leaves the body of the jet visible.
        vec3 lit=volume+fresnel*(.13+.12*foam)*mix(hue,vec3(.8,.87,.96),.56);
        gl_FragColor=vec4(lit,density*clamp(opacity+.12*fresnel,0.,.86)*(1.-tip));
        #include <colorspace_fragment>
      }`
    }),98);
    cores.frustumCulled=false;cores.renderOrder=-1;root.add(cores);
    const jets=new T.BufferGeometry(),points=[];
    const count=detail<.65?190:370;
    for(let i=-24;i<=24;i++)for(let k=0;k<count;k++){
      points.push(i,(k+rand())/count,rand()*Math.PI*2);
    }
    for(let id=0;id<35;id++){
      const amount=Math.ceil(count*(id<7?5:id<19?1:.58));
      for(let j=0;j<amount;j++)points.push(25+id,(j+rand())/amount,rand()*Math.PI*2);
    }
    jets.setAttribute('position',new T.Float32BufferAttribute(points,3));
    const softPoint=`varying vec3 color;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(color,exp(-5.*dot(p,p)));
      }`;
    // Spray scatters illumination rather than emitting it. Normal alpha
    // accumulation limits the opacity of overlapping mist, while the
    // separate additive firework shader below remains untouched.
    const waterPoint=`varying vec3 color;varying float opacity;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(color,opacity*exp(-4.5*dot(p,p)));
        #include <colorspace_fragment>
      }`;
    const spray=new T.Points(jets,new T.ShaderMaterial({uniforms:{time,resolution},
      transparent:true,depthWrite:false,blending:T.NormalBlending,
      vertexShader:`uniform float time,resolution;varying vec3 color;varying float opacity;
      ${banks}
      void main(){
        float i=position.x,a=position.z;
        if(i>=25.){
          float id=i-25.,seed=fract(a*43.1);
          float speed=sqrt(2.*g*peak(id))*(.91+.125*seed);
          float duration=2.*speed/g;
          float age=mod(position.y*duration+time,duration);
          float on=valve(id,time-age);
          if(on<.001){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
          float t=age/duration;
          bool fog=fract(9.31*a)<.26;
          float radius=id<7.?1.:id<19.?.49:.32;
          vec3 p=cannon(id,age,speed);
          p.xz+=radius*vec2(sin(a),cos(a))*(.08+age*(.15+.69*fract(a*3.7)))*(fog?1.54:1.);
          vec4 eye=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*eye;
          float diameter=(fog?1.42:.14+.12*seed)*radius*(.74+t);
          gl_PointSize=clamp(diameter*.5*resolution*projectionMatrix[1][1]/max(1.,-eye.z),1.,112.);
          vec3 tint=plumeColor(id,time-age);
          color=mix(tint*.70,vec3(.70,.80,.89),fog?.26:.39);
          opacity=clamp(on*(fog?.022:.34)*(1.-.48*t)*${(370/count).toFixed(3)},0.,.74);
          return;
        }
        float bank=floor(i/7.+.5),offset=i-bank*7.;
        float seed=fract(a*12.31);
        bool arch=seed<.21;
        bool mist=seed>.68;
        float side=sin(a)>0.?1.:-1.;
        vec2 dir=vec2(cos(a),sin(a));
        float duration=arch?sqrt(8.*liftAt(bank,side)/g):3.55;
        float age=mod(position.y*duration+time,duration);
        float t=age/duration;
        vec3 p;
        if(arch){
          p=arc(bank,side,t);
          p.xz+=dir*(.025+.107*age);
          if(seed<.055){
            float speed=1.15+1.62*fract(a*47.);
            float bounce=mod(position.y+time,2.*speed/g);
            p=arc(bank,side,1.);
            p.xz+=dir*bounce*(.38+.74*fract(a*31.));
            p.y+=bounce*(speed-.5*g*bounce);
          }
        }else{
          float speed=speedAt(bank,offset,age)*(.976+.057*sin(a*23.));
          t=age*g/(2.*speed);
          if(t>=1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
          p=jet(bank,offset,age,speed);
          p.xz+=dir*(.053+age*(mist?.91:.55)*(.65+.34*sin(a*37.)));
        }
        float y=4.*t*(1.-t);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        float diameter=arch?.108:(mist?.57+.83*t:.094+.133*t);
        gl_PointSize=clamp(diameter*.5*resolution*projectionMatrix[1][1]/max(1.,-eye.z),1.,112.);
        vec3 tint=mix(lightAt(bank),vec3(.82,.92,1.),.19+.34*y);
        color=mix(tint*.70,vec3(.68,.80,.88),mist?.28:.27);
        opacity=clamp((arch?.27:(mist?.030:.35))*(1.-.49*t+.34*smoothstep(.91,1.,t))*${(370/count).toFixed(3)},0.,.74);
      }`,fragmentShader:waterPoint
    }));
    spray.frustumCulled=false;spray.onBeforeRender=resize;root.add(spray);

    // Per-shell geometry lets us skip dormant salvos in both views.
    const fireworks=new T.Group(),salvos=[];
    root.add(fireworks);
    const cues=score.map(([when,z,h,palette])=>new T.Vector4(when,z,h,palette));
    const sparks=[],tails=[],styles=[];
    const steps=detail<.65?21:32;
    function ember(shell,kind,vx,vy,vz,seed){
      for(let j=0;j<(kind===5?1:steps);j++){
        sparks.push(vx,vy,vz);
        tails.push(shell,j/(steps-1),seed);
        styles.push(kind);
      }
    }
    for(let shell=0;shell<score.length;shell++){
      const [,,,,pattern,scale]=score[shell];
      // One ascending comet and a cluster of drifting, backlit smoke puffs.
      ember(shell,4,0,0,0,0);
      for(let j=0;j<8;j++)ember(shell,5,Math.cos(j*2.4),Math.sin(j*2.4),Math.cos(j*1.7),j/8);
      const willow=pattern==='willow';
      const total=detail<.65?108:180;
      if(pattern==='ring'){
        for(let k=0;k<total;k+=2){
          const a=2*Math.PI*k/total,v=scale*(15.2+.6*rand());
          ember(shell,6,2.2*Math.sin(a),v*Math.cos(a),v*Math.sin(a),rand());
        }
      }
      for(let i=0;i<total;i++){
        const angle=i*2.39996323;
        const y=willow?rand()*1.32-.34:1-(i+.5)*2/total;
        const r=Math.sqrt(1-y*y);
        const inner=!willow&&i%4===0;
        const speed=scale*(inner?6.8:willow?15.4:pattern==="ring"?9.5:13.8)*(.84+.2*rand());
        ember(shell,willow?1:inner?2:0,r*Math.cos(angle)*speed,y*speed,r*Math.sin(angle)*speed,rand());
      }
      if(shell%3===0||shell===11||shell===14){
        for(let i=-4;i<=4;i++)for(let k=0;k<4;k++){
          const a=i*.162+rand()*.025;
          ember(shell,3,-.5+rand(),Math.cos(a)*(17+rand()*2),Math.sin(a)*19,rand());
        }
      }
      const bursts=new T.BufferGeometry();
      bursts.setAttribute('position',new T.Float32BufferAttribute(sparks,3));
      bursts.setAttribute('tail',new T.Float32BufferAttribute(tails,3));
      bursts.setAttribute('kind',new T.Float32BufferAttribute(styles,1));
      salvos.push(bursts);
      sparks.length=tails.length=styles.length=0;
    }
    const fireMaterial=new T.ShaderMaterial({
      uniforms:{time,resolution,cues:{value:cues}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`uniform float time,resolution;attribute vec3 tail;attribute float kind;varying vec3 color;
      uniform vec4 cues[${score.length}];
      const float g=9.81;
      vec3 shellColor(float palette){
        if(palette==0.)return vec3(.18,.63,1.);
        if(palette==1.)return vec3(1.,.084,.53);
        if(palette==2.)return vec3(1.,.48,.072);
        return vec3(.72,.21,1.);
      }
      void main(){
        bool willow=kind==1.,fan=kind==3.;
        vec4 cue=cues[int(tail.x)];
        float age=mod(time-cue.x,${period}.);
        vec3 origin=vec3(85.,cue.z,-143.+cue.y);
        if(age>3.6&&kind!=4.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
        if(kind==4.){
          float u=age-${period}.-tail.y*.34;
          if(u< -1.75||u>0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
          vec3 launch=origin;
          launch.y+=u*((launch.y-.2)/1.75-.5*g*1.75)-.5*g*u*u;
          gl_Position=projectionMatrix*viewMatrix*vec4(launch,1.);
          gl_PointSize=clamp(resolution*.009,1.,18.);
          color=vec3(1.,.52,.18)*pow(1.-tail.y,2.);
          return;
        }
        if(kind==5.){
          if(tail.y>0.||age<0.||age>3.6){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
          vec3 smoke=origin+position*(1.+3.*tail.z)*(1.-exp(-2.*age));
          smoke.yz+=vec2(.46,.85)*age;
          gl_Position=projectionMatrix*viewMatrix*vec4(smoke,1.);
          gl_PointSize=clamp(resolution*(.1+.11*age)*27./distance(cameraPosition,smoke),1.,240.);
          color=mix(shellColor(cue.w),vec3(.57,.62,.76),smoothstep(.2,1.6,age))*
            (.038+.22*exp(-6.*age))*(1.-smoothstep(1.,3.6,age));
          return;
        }
        float life=(willow?3.54:fan?1.62:2.15)-.32*tail.z;
        float lag=tail.y*(willow?.92:fan?.57:.41);
        float t=age-lag;
        if(t<0.||age>life){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
        vec3 p=origin;
        // dv/dt = -g up - k(v-wind), integrated from the burst for each tail sample.
        float drag=fan?.32:(willow?1.12:1.48);
        vec3 terminal=vec3(.18,-g/drag,.85);
        vec3 initial=fan?position:position*(willow?1.32:1.58);
        if(fan)p.y=.23;
        p+=terminal*t+(initial-terminal)*(1.-exp(-drag*t))/drag;
        if(p.y<.025){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        float head=1.-smoothstep(0.,.09,tail.y);
        float width=(fan?.006:.0071)*clamp(31./distance(cameraPosition,p),.5,1.55);
        gl_PointSize=clamp(resolution*width*(1.+1.34*head),1.,52.);
        float glitter=.73+.27*sin(71.*tail.z+age*15.+tail.y*38.);
        float fade=(1.-smoothstep(.42*life,life,age))*pow(1.-tail.y,willow?.84:1.32);
        vec3 tint=kind==2.?vec3(1.,.78,.31):shellColor(cue.w);
        if(kind==6.)tint=mix(tint,vec3(1.,.79,.45),.74);
        if(willow)tint=mix(tint,vec3(1.,.81,.37),.52*tail.z);
        if(fan)tint=mix(vec3(.13,.86,1.),vec3(1.,.04,.18),step(0.,position.z));
        color=mix(tint,vec3(1.,.94,.78),head*(willow?.36:.23))*
          fade*glitter*(.68+head*1.24)*smoothstep(0.,.047,t);
      }`,fragmentShader:softPoint
    });
    for(const geometry of salvos){
      const burst=new T.Points(geometry,fireMaterial);
      burst.onBeforeRender=resize;burst.frustumCulled=false;
      fireworks.add(burst);
    }
    const wash=new T.InstancedMesh(plane,glow,spills.length);
    spills.forEach(([x,y,z,w,d,c],i)=>{
      obj.position.set(x,y,z);obj.rotation.set(-Math.PI/2,0,0);obj.scale.set(w,d,1);obj.updateMatrix();
      wash.setMatrixAt(i,obj.matrix);wash.setColorAt(i,new T.Color(c));
    });
    root.add(wash);
    for(const {geo,lit,items} of batches.values()){
      const mesh=new T.InstancedMesh(geo,lit?light:paint,items.length);
      items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
      mesh.computeBoundingSphere();root.add(mesh);
    }
    const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    return {update(p,dt,darkness){
      const still=motion?.matches;
      root.visible=p.z< -62;
      cores.visible=spray.visible=p.x>7;
      fireworks.visible=!still;
      if(still)time.value=3.1;
      else if(root.visible)time.value=(time.value+Math.min(dt,.1))%(period*60);
      for(let j=0;j<score.length;j++){
        const age=showAge(time.value,score[j][0]);
        fireworks.children[j].visible=age<3.6||age>period-1.75;
      }
      night.value=darkness;
    }};
  }
  window.nightHaven=Object.freeze({period,score,showAge,waterGLSL,waterGeometry,build,walkable,height,east,seats,solids,interaction});
})();
