// East basin. The original bridge and the arch form one walkable circuit.
(()=>{
  'use strict';
  const east=61,arch=46;
  const south=[-137.7,-131],north=[-155,-148.3];
  const onBridge=(x,z)=>Math.abs(x-arch)<=1.75&&Math.abs(z+143)<=5.4;
  const walkable=(x,z)=>x>=29.5&&x<=east&&
    (onBridge(x,z)||[south,north].some(([a,b])=>z>=a&&z<=b));
  const height=(x,z)=>onBridge(x,z) ? .65*Math.max(0,1-((z+143)/5.4)**2):0;
  const seats=[
    {x:57.8,z:-134.7,yaw:-1.34,pitch:.31,label:'看水'},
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
      float grazing=pow(1.-clamp(dot(-d,n),0.,1.),4.);
      vec3 deep=mix(vec3(.009,.038,.055),vec3(.002,.011,.024),dusk);
      vec3 horizon=mix(vec3(.145,.196,.31),vec3(.024,.052,.116),dusk);
      return mix(deep,horizon,.13+.75*grazing);
    }`;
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
        const spans=(z> -140?k<0:k>0)?[[29.8,44.05],[47.95,61.25]]:[[29.8,61.25]];
        for(const [a,b] of spans){
          for(const y of [.23,.78])box(iron,(a+b)/2,y,edge,b-a,.049,.047);
          box(gold,(a+b)/2,.74,edge,b-a,.018,.025,true);
          for(let x=a;x<=b;x+=1.35)box(iron,x,.41,edge,.05,.82,.05);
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
    for(let j=0;j<7;j++){
      const z=-173+j*10,h=[13,19,16,23,18,14,21][j],x=95+(j%2)*4;
      place(round,'#192441',x,h/2,z,3.91,h,3.91,true);
      for(let i=0;i<h;i++){
        place(round,i===h-1?ivory:colors[j],x,i+.9,z,4.01,i===h-1?.23:.052,4.01,true);
        for(let k=-4;k<=4;k++)if(rand()>.53){
          const a=k*.31;
          box(rand()>.55?'#f0c68e':'#5288af',x-3.95*Math.cos(a),i+.45,z+3.95*Math.sin(a),.29,.32,.36,true);
        }
      }
      box('#23304a',89,1.36,z,2,2.75,10,true);
      box(teal,87.92,.27,z,.08,.13,10,true);
      for(let k=0;k<6;k++)box('#b09075',87.93,1.38,z+k*1.6-4,.1,1.97,.85,true);
    }
    const time={value:0},night={value:0};
    const banks=`
      float heightAt(float b){
        return (9.1+3.7*cos(1.72*b-time*.92)+1.45*sin(time*1.55+b))*(1.-.095*abs(b));
      }
      vec3 lightAt(float b){
        float hue=.5+.5*sin(b*2.1+time*.38);
        return mix(vec3(.024,.62,1.),vec3(.78,.069,1.),hue);
      }
      // Interleave the central and right-bank salvos. Both passes use the same clock.
      float elapsed(float shell){float since=time-.28-shell*1.14+.41*mod(shell,2.);
        return since<0.?-1.:mod(since,8.);}
      vec3 shellColor(float shell){
        if(shell==1.||shell==4.)return vec3(.26,.69,1.);
        if(shell==2.||shell==5.)return vec3(1.,.21,.39);
        return vec3(1.,.49,.11);
      }
      vec3 origin(float shell){
        float cycle=floor((time-elapsed(shell)+.01)/8.);
        float z=shell<2.?-115.:(shell<4.?-143.:-122.);
        return vec3(87.,28.+4.*sin(shell*2.+cycle),z+4.*sin(cycle*2.4+shell)-mod(shell,2.)*8.);
      }`;
    const basin=new T.Mesh(new T.PlaneGeometry(67,72),new T.ShaderMaterial({
      uniforms:{time,night,tint:{value:colors.map(c=>new T.Color(c))}},
      vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:`varying vec3 p;uniform float time,night;uniform vec3 tint[7];
      ${banks}
      ${waterGLSL}
      void main(){
        vec3 d=normalize(p-cameraPosition);
        vec3 n=waterNormal(p.xz,time);
        // The two fans in each bank land on either side of its centre.
        float local=clamp(floor((p.z+143.)/5.88+.5),-3.,3.);
        vec2 delta=vec2(p.x-71.,abs(p.z+143.-local*5.88)-2.35);
        float r=length(delta);
        float phase=r*14.-time*6.4+local;
        float swell=exp(-1.2*r)*(1.-smoothstep(.8,3.,fwidth(phase)));
        n.xz+=.13*delta/max(.03,r)*vec2(1.,sign(p.z+143.-local*5.88))*swell*cos(phase);
        n=normalize(n);
        vec3 ray=reflect(d,n);
        float wave=clamp((n.x+.42*n.z)*12.,-.8,.8);
        vec3 c=riverSky(d,n,night);
        float facing=smoothstep(.04,.5,ray.x);
        float t=(88.-p.x)/max(.04,ray.x);
        float q=p.z+t*ray.z+173.;
        int id=int(clamp(floor(q*.1+.5),0.,6.));
        float w=abs(q-10.*float(id));
        float b=abs(mod(q+.83,1.66)-.83);
        float level=max(0.,t*ray.y);
        float shine=facing*(1.-smoothstep(32.,36.,abs(q-30.)))*(1.-smoothstep(2.4,4.2,w))*exp(-.11*level);
        float stripe=abs(fract(level+.1)-.5);
        c+=shine*((.043+.36*pow(2.*stripe,9.))*tint[id]+vec3(.21,.11,.045)/(.37+12.*b*b));
        float bridge=abs(p.x-46.+wave);
        c+=vec3(.94,.43,.11)*.21/(.45+bridge*bridge)*(.8+wave);
        float range=(76.-p.x)/max(.08,ray.x);
        float z=p.z+range*ray.z;
        float bank=clamp(floor((z+143.)/5.88+.5),-3.,3.);
        float edge=abs(z+143.-bank*5.88);
        float h=heightAt(bank);
        float y=range*ray.y/h;
        float trail=facing*smoothstep(-.16,.12,y)*(1.-smoothstep(.65,1.1,y+.048*edge*edge));
        float filament=abs(mod(edge+.42,.84)-.42);
        c+=lightAt(bank)*trail*(1.-smoothstep(2.3,3.1,edge))*
          (.095+.49/(1.+55.*filament*filament))*(.76+.55*wave);
        c+=mix(lightAt(local),vec3(1.),.45)*(.48*exp(-5.*r)+.22*swell*(1.+sin(phase)));
        c+=lightAt(local)*.32*exp(-abs(p.x-76.))*(1.-smoothstep(19.,21.,abs(p.z+143.)));
        for(int j=0;j<6;j++){
          float age=elapsed(float(j));
          float dz=z+11.*ray.z/max(.08,ray.x)-origin(float(j)).z;
          c+=shellColor(float(j))*smoothstep(0.,.22,age)*(1.-smoothstep(.65,mod(float(j),3.)==0.?2.9:2.,age))*
            max(0.,.27+.42*wave)*facing*exp(-.055*abs(28.-(87.-p.x)*ray.y/max(.08,ray.x)))/(1.+.072*dz*dz);
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
    }));
    basin.rotation.x=-Math.PI/2;basin.position.set(74.5,.025,-143);root.add(basin);
    // Seven banks share their light and choreography with the water shader.
    const resolution={value:500},size=new T.Vector2();
    const resize=renderer=>{resolution.value=renderer.getDrawingBufferSize(size).y};
    // 49 rising streams and 14 lower arcs share a single instanced draw.
    const tube=new T.CylinderGeometry(1,1,1,detail<.65?6:10,detail<.65?18:32,true);
    const cores=new T.InstancedMesh(tube,new T.ShaderMaterial({
      uniforms:{time},transparent:true,depthWrite:false,
      vertexShader:`uniform float time;varying vec3 hue;varying vec4 flow;
      ${banks}
      void main(){
        float i=float(gl_InstanceID)-24.;
        bool arch=i>24.;
        float bank=arch?floor((i-25.)*.5)-3.:floor(i/7.+.5);
        float side=mod(i,2.)*2.-1.;
        float offset=i-bank*7.;
        float u=uv.y;
        float h=heightAt(bank)*(1.-.048*offset*offset);
        float a=uv.x*6.2831853;
        float f=sin(32.*u-9.*time+i)+.45*sin(5.*a+u*19.-6.*time);
        vec3 radial=vec3(sin(a),0.,cos(a));
        vec3 p;
        if(arch){
          float lift=2.35+.63*cos(bank+time);
          vec3 tangent=normalize(vec3(0.,4.*lift*(1.-2.*u),side*4.7));
          radial=vec3(sin(a),0.,0.)+cos(a)*vec3(0.,-tangent.z,tangent.y);
          p=vec3(71.,.035+4.*u*(1.-u)*lift,-143.+bank*5.88+side*4.7*(u-.5));
          p+=radial*(.047+.012*f+.028*u);
        }else{
          p=vec3(76.,.035+u*h,-143.+i*.84);
          p.xz+=u*u*vec2(.36*sin(bank+time*.65)+.09*f,.25*offset+.14*sin(i+time));
          p+=radial*(.123+.085*u+.18*u*u*u)*(.99+.12*f);
        }
        hue=lightAt(bank);
        flow=vec4(uv.x,u,abs(dot(radial,normalize(cameraPosition-p))),arch?1.:0.);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
      fragmentShader:`uniform float time;varying vec3 hue;varying vec4 flow;
      void main(){
        float u=flow.y,a=flow.x*6.2831853;
        float phase=u*41.-time*10.;
        float thread=sin(11.*a+sin(phase*.64)+u*6.);
        float foam=.5+.22*thread+.16*sin(phase+3.*a)+.11*cos(phase*1.7-7.*a);
        float rim=pow(1.-flow.z,2.);
        float tip=flow.w>.5?0.:smoothstep(.62,.94+.06*foam,u);
        vec3 lit=mix(hue,vec3(.88,.97,1.),.16+.5*foam+.26*rim);
        gl_FragColor=vec4(lit*(.56+.48*foam+.35*rim),(.56+.42*foam)*(1.-tip));
        #include <colorspace_fragment>
      }`
    }),63);
    cores.frustumCulled=false;cores.renderOrder=-1;root.add(cores);
    const jets=new T.BufferGeometry(),points=[];
    const count=detail<.65?190:370;
    for(let i=-24;i<=24;i++)for(let k=0;k<count;k++){
      points.push(i,(k+rand())/count,rand()*Math.PI*2);
    }
    jets.setAttribute('position',new T.Float32BufferAttribute(points,3));
    const softPoint=`varying vec3 color;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(color,exp(-5.*dot(p,p)));
      }`;
    const spray=new T.Points(jets,new T.ShaderMaterial({uniforms:{time,resolution},
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`uniform float time,resolution;varying vec3 color;
      ${banks}
      void main(){
        float i=position.x,a=position.z;
        float bank=floor(i/7.+.5),offset=i-bank*7.;
        float seed=fract(a*12.31);
        bool arch=seed<.21;
        bool mist=seed>.68;
        float side=sin(a)>0.?1.:-1.;
        float t=fract(position.y+time*(arch?.73:.36)+.07*sin(a));
        float h=arch?2.35+.63*cos(bank+time):heightAt(bank)*(1.-.048*offset*offset);
        vec2 dir=vec2(cos(a),sin(a));
        float y=4.*t*(1.-t);
        vec3 p=vec3(76.,.045+h*y,-143.+i*.84);
        if(arch){
          p.xz=vec2(71.,-143.+bank*5.88+side*4.7*(t-.5))+dir*(.04+.23*t*t);
          p.y+=.12*y*sin(a*53.);
          if(seed<.055){
            float bounce=fract(position.y+time*2.3);
            p.xz=vec2(71.,-143.+bank*5.88+side*2.35)+dir*bounce*(.31+.44*fract(a*31.));
            p.y=.04+4.*bounce*(1.-bounce)*(.08+.33*fract(a*47.));
          }
        }else{
          p.y*=.96+.089*sin(a*23.)+.04*cos(4.*time+i);
          p.xz+=y*y*vec2(.36*sin(bank+time*.65),.25*offset+.14*sin(i+time));
          p.xz+=dir*(.06+t*(mist?2.12:1.44)*(.65+.34*sin(a*37.)));
        }
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        float diameter=arch?.108:(mist?.57+.83*t:.094+.133*t);
        gl_PointSize=clamp(diameter*.5*resolution*projectionMatrix[1][1]/max(1.,-eye.z),1.,112.);
        vec3 tint=mix(lightAt(bank),vec3(.82,.92,1.),.19+.34*y);
        color=tint*(arch?.37:(mist?.042:.54))*(1.-.49*t+.34*smoothstep(.91,1.,t))*${(370/count).toFixed(3)};
      }`,fragmentShader:softPoint
    }));
    spray.frustumCulled=false;spray.onBeforeRender=resize;root.add(spray);

    // Sample each ember's path back in time. A single batch includes the low
    // fans, so their trails share the same perspective and clock as the crowns.
    const sparks=[],tails=[],styles=[];
    const steps=detail<.65?21:32;
    function ember(shell,kind,vx,vy,vz,seed){
      for(let j=0;j<steps;j++){
        sparks.push(vx,vy,vz);
        tails.push(shell,j/(steps-1),seed);
        styles.push(kind);
      }
    }
    for(let shell=0;shell<6;shell++){
      const willow=shell===0||shell===3;
      const total=detail<.65?120:192;
      for(let i=0;i<total;i++){
        const angle=i*2.39996323;
        const y=willow?rand()*1.32-.34:1-(i+.5)*2/total;
        const r=Math.sqrt(1-y*y);
        const inner=!willow&&i%4===0;
        const speed=(inner?6.8:willow?14.8:13.2)*(.84+.2*rand());
        ember(shell,willow?1:inner?2:0,r*Math.cos(angle)*speed,y*speed,r*Math.sin(angle)*speed,rand());
      }
      if(shell%2===0){
        for(let i=-4;i<=4;i++)for(let k=0;k<4;k++){
          const a=i*.162+rand()*.025;
          ember(shell,3,-.5+rand(),Math.cos(a)*(17+rand()*2),Math.sin(a)*19,rand());
        }
      }
    }
    const bursts=new T.BufferGeometry();
    bursts.setAttribute('position',new T.Float32BufferAttribute(sparks,3));
    bursts.setAttribute('tail',new T.Float32BufferAttribute(tails,3));
    bursts.setAttribute('kind',new T.Float32BufferAttribute(styles,1));
    const fireworks=new T.Points(bursts,new T.ShaderMaterial({
      uniforms:{time,resolution},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`uniform float time,resolution;attribute vec3 tail;attribute float kind;varying vec3 color;
      ${banks}
      void main(){
        bool willow=kind==1.,fan=kind==3.;
        float age=elapsed(tail.x);
        float life=(willow?2.95:fan?1.62:2.05)-.32*tail.z;
        float lag=tail.y*(willow?1.04:fan?.79:.5);
        float t=age-lag;
        if(t<0.||age>life){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
        vec3 p=origin(tail.x);
        if(fan){
          p.y=1.;
          p+=position*t;
          p.y-=5.4*t*t;
        }else{
          p+=position*(1.-exp(-(willow?1.74:2.15)*t));
          p.y-=(willow?3.48:2.28)*t*t;
          p.z+=.52*t*t;
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        float head=1.-smoothstep(0.,.09,tail.y);
        float width=fan?.0056:.0048;
        gl_PointSize=clamp(resolution*width*(1.+1.34*head),1.,52.);
        float glitter=.73+.27*sin(71.*tail.z+age*15.+tail.y*38.);
        float fade=(1.-smoothstep(.42*life,life,age))*pow(1.-tail.y,willow?.84:1.32);
        vec3 tint=kind==2.?vec3(1.,.78,.31):shellColor(tail.x);
        if(fan)tint=mix(vec3(.13,.86,1.),vec3(1.,.04,.18),step(0.,position.z));
        color=mix(tint,vec3(1.,.94,.78),head*(willow?.52:.34))*
          fade*glitter*(.46+head*.94)*smoothstep(0.,.115,t);
      }`,fragmentShader:softPoint
    }));
    fireworks.onBeforeRender=resize;fireworks.frustumCulled=false;root.add(fireworks);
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
      root.visible=p.z< -71;
      cores.visible=spray.visible=p.x>7;
      fireworks.visible=!still;
      if(still)time.value=0;
      else if(root.visible)time.value+=Math.min(dt,.1);
      night.value=darkness;
    }};
  }
  window.nightHaven=Object.freeze({waterGLSL,build,walkable,height,east,seats,solids,interaction});
})();
