// Seeded, static grove. One instanced batch per material, including the leaf shadows.
export function plantGrove(T,scene,tex,height,box,mat,refresh){
  let seed=8474;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const vec=(...args)=>new T.Vector3(...args);
  const up=vec(0,1,0),obj=new T.Object3D();
  const wood=[],leaves=[],petals=[];
  function add(list,p,q,w,h,d,color){
    obj.position.copy(p);obj.quaternion.copy(q);obj.scale.set(w,h,d);obj.updateMatrix();
    list.push([obj.matrix.clone(),new T.Color(color)]);
  }
  function batch(geometry,material,list,shadow){
    const mesh=new T.InstancedMesh(geometry,material,list.length);
    list.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
    mesh.castShadow=shadow;mesh.receiveShadow=shadow;scene.add(mesh);
  }
  const bark=tex(256,512,(c,W,H)=>{
    c.fillStyle='#b9a397';c.fillRect(0,0,W,H);
    for(let i=0;i<2800;i++){
      c.fillStyle=i%3?'#412e3544':'#ffdeb752';
      c.beginPath();c.ellipse(r()*W,r()*H,.4+r()*3,2+r()*42,(r()-.5)*.17,0,7);c.fill();
    }
  });
  // Leaves grow along forked twigs, separated by transparent gaps.
  const spray=tex(512,512,(c)=>{
    for(let i=0;i<28;i++){
      const a=r()*6.28,d=Math.sqrt(r())*190,x=256+d*Math.cos(a),y=256+d*Math.sin(a)*.87;
      c.strokeStyle='#514544ac';c.lineWidth=1.4;
      c.beginPath();c.moveTo(257,327);c.quadraticCurveTo(x,317,x,y);c.stroke();
      for(let j=0;j<21;j++){
        const rad=Math.sqrt(r())*46,angle=r()*6.28;
        const b=Math.floor(164+90*r()+(256-y)*.21);
        c.fillStyle='rgb('+b+','+b+','+Math.floor(.96*b)+')';
        c.beginPath();c.ellipse(x+rad*Math.cos(angle),y+rad*Math.sin(angle),3+r()*4,6+r()*9,angle+.6*r(),0,7);c.fill();
      }
    }
  });
  const greens=[0x286158,0x458151,0x76aa46,0xb1ce52,0xe1ef75];
  const pink=[0x974f79,0xe48aa2,0xffb3c6,0xffd4db,0xfff5ed];
  const honey=[0x914337,0xc45730,0xef8122,0xffb333,0xffe06a];
  function limb(a,b,radius){
    const delta=b.clone().sub(a);
    add(wood,a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(up,delta.clone().normalize()),radius,delta.length()+radius*.5,radius,0xa08a78);
  }
  function tuft(p,size,color){
    add(leaves,p,new T.Quaternion().setFromEuler(new T.Euler((r()-.5)*2.8,r()*6.28,r(),'YXZ')),size*1.27,size,1,color);
  }
  function tree(x,z,s,palette,close){
    const base=vec(x,height(x,z)-.18,z);
    const fork=base.clone().add(vec((r()-.5)*s,2.05*s,(r()-.5)*s));
    const bend=base.clone().lerp(fork,.52);bend.x+=.23*s;
    limb(base,bend,.36*s);limb(bend,fork,.27*s);
    const start=r()*6.28;
    for(let i=0;i<(close?10:5);i++){
      const a=start+i*2.4,d=(i%3===0?.8:2.1)+r();
      const knee=fork.clone().add(vec(Math.cos(a)*d*.52,.7+r()*1.3,Math.sin(a)*d*.52).multiplyScalar(s));
      const tip=fork.clone().add(vec(Math.cos(a)*d,5.8-d*1.12+r(),Math.sin(a)*d).multiplyScalar(s));
      limb(fork,knee,.105*s);limb(knee,tip,.098*s);
      for(let j=0;j<(close?5:2);j++){
        const angle=a+2.4*j,offset=vec(Math.cos(angle)*1.22,r()*1.7-.8,Math.sin(angle)*1.22);
        const end=tip.clone().addScaledVector(offset,s);
        if(close)limb(knee.clone().lerp(tip,.74),end,.04*s);
        for(let k=0;k<(close?3:2);k++){
          const pt=end.clone().addScaledVector(vec(r()-.5,r()-.5,r()-.5),s*1.35);
          const tone=Math.max(0,Math.min(4,Math.floor((pt.y-fork.y)/s-2.4+r()*1.9)));
          tuft(pt,(close?1.63:3.1)*s,palette[tone]);
        }
      }
    }
  }
  for(let i=0;i<9;i++){
    tree(-8.5,19-i*6.8,1.26+r()*.35,[greens,greens,pink,greens,pink,greens,honey,honey,pink][i],true);
    tree(13,19-i*6.9,1.36+r()*.39,[pink,greens,pink,pink,greens,greens,honey,greens,honey][i],true);
  }
  for(const x of [-12,-8,-5,5,8,12])tree(x,-46-r()*2,.72+r()*.35,Math.abs(x)===5?honey:greens,true);
  for(let i=0;i<110;i++){
    const x=(i%2?-1:1)*(14+r()*44),z=35-r()*96;
    tree(x,z,.65+r()*.99,i%11?greens:honey,false);
  }
  for(let i=0;i<720;i++){
    const x=(i%2?-1:1)*((i%2?8.3:12.7)+r()**2*23),z=28-r()*68;
    tuft(vec(x,height(x,z)+.32,z),.62+r()*1.45,greens[i%4]);
  }
  for(let i=0;i<1750;i++){
    const x=(r()<.5?-1:1)*(7.52-r()**2*7.5),z=21-r()*55;
    const p=vec(x,.211+r()*.004,z);
    add(petals,p,new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,r()*6.28)),.038,.081,1,(z<-17?honey:pink)[i%5]);
  }
  batch(new T.CylinderGeometry(.67,1,1,8),mat(0xffffff,{map:bark}),wood,true);
  batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:spray,alphaTest:.24,side:T.DoubleSide}),leaves,true);
  batch(new T.CircleGeometry(1,5),new T.MeshBasicMaterial({side:T.DoubleSide}),petals,false);

  // Warm enamel lanterns along the open portion of the platform.
  const iron=mat(0x204043),gold=mat(0xd99842),glass=new T.MeshBasicMaterial({color:0xfff1b9});
  for(const z of [-1.9,-10,-20,-30]){
    const x=-4.85;
    for(const [bottom,top,h,y,m] of [[.21,.13,.54,.47,iron],[.095,.058,2.54,1.98,iron],
      [.14,.14,.09,.79,gold],[.13,.13,.09,3.17,gold],[.125,.245,.45,3.45,glass],
      [.315,.04,.23,3.79,iron],[.045,.015,.15,3.96,gold]]){
      const lamp=new T.Mesh(new T.CylinderGeometry(top,bottom,h,8),m);
      lamp.position.set(x,y,z);lamp.castShadow=true;scene.add(lamp);
    }
  }
  // At the end of the walk a vermilion gate stands in a shallow reflecting pool.
  const lacquer=mat(0xb73b1c),ink=mat(0x223146);
  for(const x of [-2.43,2.43]){
    const post=new T.Mesh(new T.CylinderGeometry(.17,.23,5.64,16),lacquer);
    post.position.set(x,2.77,-40);post.rotation.z=Math.sign(x)*.048;scene.add(post);
    box(scene,x,.46,-40,.54,.88,.54,ink);
  }
  box(scene,0,4.33,-40,7,.24,.24,lacquer);
  box(scene,0,4.93,-40,.46,1,.23,gold);
  box(scene,0,5.51,-40,7.8,.33,.47,lacquer);
  box(scene,0,5.76,-40,8.3,.19,.68,ink);
  for(const d of [-1,1]){
    box(scene,d*4.52,5.85,-40,.91,.19,.68,ink).rotation.z=d*.19;
  }
  const pool=tex(1024,512,(c,W,H)=>{
    const g=c.createLinearGradient(0,0,0,H);
    g.addColorStop(0,'#ffc593');g.addColorStop(.24,'#ffdfaa');g.addColorStop(.66,'#6198ad');g.addColorStop(1,'#234e66');
    c.fillStyle=g;c.fillRect(0,0,W,H);
    for(let y=0;y<H;y++){
      const x=W/2+(r()-.5)*(3+y*.054);
      if(y>206){
        c.fillStyle='#71373aa6';for(const d of [-1,1])c.fillRect(x+d*154-13,y,26,1);
        if(y>371&&y<385||y>418&&y<439)c.fillRect(x-243,y,486,1);
      }
      for(let j=0;j<10;j++){
        c.fillStyle=j%2?'#ffffdd73':'#30506c32';c.fillRect(r()*W,y,3+r()*55,1);
      }
      c.fillStyle='#ffffc0aa';c.fillRect(x-r()*45,y,r()*88,1);
    }
  });
  const pond=new T.Mesh(new T.PlaneGeometry(16,9),new T.MeshBasicMaterial({map:pool}));
  pond.position.set(0,.13,-39);pond.rotation.x=-Math.PI/2;scene.add(pond);

  // Original travel prints on the back rail, loaded after the first frame.
  const prints=[[1000197939,709/1536],[1000161435,1536/834],[1000161388,1113/1536],
    [1000161773,1.6],[1000161545,1536/865],[1000196814,.75],[1000161333,16/9],[1000002937,.5]];
  const rail=mat(0x183735),trim=mat(0xe1b46c);
  const loader=new T.TextureLoader();
  let x=-7.44;
  for(const [id,aspect] of prints){
    const h=1.38,w=h*aspect;x+=w/2;
    box(scene,x,1.69,21.68,w+.13,h+.13,.095,rail);
    box(scene,x,1.69,21.62,w+.045,h+.045,.03,trim);
    box(scene,x,.62,21.68,.072,.85,.072,rail);
    const print=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:0xfff7ea}));
    print.position.set(x,1.69,21.59);print.rotation.y=Math.PI;scene.add(print);
    requestAnimationFrame(()=>loader.load(new URL('./prints/'+id+'.webp',import.meta.url).href,map=>{
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      print.material.map=map;print.material.needsUpdate=true;refresh();
    }));
    x+=w/2+.21;
  }
}
