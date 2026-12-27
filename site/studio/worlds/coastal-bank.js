// The bridge, shore plants and optical depth all use the same triangular bed.
// Coordinates are in metres. The outer ring sinks below the water before the
// mesh boundary so neither approach can see a vertical cut in a distant hill.
const radius=48,offset=18,segments=128,step=2*radius/segments;
export const seaLevel=-2.1;
function smooth(lo,hi,n){
  const t=Math.max(0,Math.min(1,(n-lo)/(hi-lo)));
  return t*t*(3-2*t);
}

function elevation(x,z,center){
  const inland=Math.abs(x-center(z));
  const fade=smooth(0,9,radius-Math.max(Math.abs(x),Math.abs(z-offset)));
  const ridge=Math.sin(x*.17+z*.07)+Math.sin(z*.24-x*.12)*.53+Math.cos(x*.49+z*.57)*.13;
  const folds=Math.sin(x*.95+z*.58)*Math.sin(z*.81-x*.51)*.17+.086*Math.cos(1.89*x-z*.54);
  const channel=1-smooth(1.5,3.87,inland+.45*Math.sin(z*.72+x*.63));
  const dune=.56+folds+(ridge*3.85+2.1*Math.sin(z*.072))*smooth(2.7,16,inland);
  return seaLevel-5+fade*(5+dune-2.4*channel);
}

export function shore(T,center){
  const ground=new T.PlaneGeometry(radius*2,radius*2,segments,segments);
  ground.rotateX(-Math.PI/2);
  const pos=ground.attributes.position,colors=[];
  const sand=new T.Color(0xc6af89),turf=new T.Color(0x848845),low=new T.Color(0x525f38);
  const stone=new T.Color(0x8c8070),wet=new T.Color(0x594c3d);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i)+offset,y=elevation(x,z,center);
    pos.setXYZ(i,x,y,z);
    const patch=Math.sin(.61*x-.39*z)*Math.cos(.39*x+z*.91);
    const light=.93+.14*patch+.09*Math.cos(1.34*x+2.11*z);
    const cover=smooth(.27,1.23,y-seaLevel+.29*patch);
    const blades=turf.clone().lerp(low,.45+.33*patch+.18*Math.cos(.47*z));
    const c=sand.clone().lerp(blades,cover).lerp(stone,smooth(2,4,y+patch));
    c.lerp(wet,1-smooth(.04,.47,y-seaLevel)).multiplyScalar(light);
    colors.push(c.r,c.g,c.b);
  }
  ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  ground.computeVertexNormals();
  // The diagonal in PlaneGeometry joins the upper right and lower left.
  // Interpolating the analytic function instead can leave entire tufts afloat.
  function height(x,z){
    const u=(x+radius)/step,v=(z-offset+radius)/step;
    if(u<0||v<0||u>segments||v>segments)return seaLevel-5;
    const col=Math.min(segments-1,Math.floor(u)),row=Math.min(segments-1,Math.floor(v));
    const a=row*(segments+1)+col,b=a+segments+1,s=u-col,t=v-row;
    return s+t<1
      ?pos.getY(a)*(1-s-t)+pos.getY(a+1)*s+pos.getY(b)*t
      :pos.getY(b+1)*(s+t-1)+pos.getY(a+1)*(1-t)+pos.getY(b)*(1-s);
  }
  const n=segments*2+1,data=new Uint8Array(n*n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const y=height(i*step*.5-radius,j*step*.5-radius+offset);
    data[j*n+i]=Math.round(255*Math.max(0,Math.min(1,(seaLevel-y)/5)));
  }
  const bed=new T.DataTexture(data,n,n,T.RedFormat);
  bed.magFilter=bed.minFilter=T.LinearFilter;bed.unpackAlignment=1;bed.needsUpdate=true;
  const projection=new T.Vector4(1/(n*step*.5),1/(n*step*.5),.5,.5-offset/(n*step*.5));
  return {ground,bed,projection,height};
}

// The lots and every edge of the 75 cm triangular grid meet on 25 cm
// increments. Include the crests inside each footprint as well as the corners.
export function shoreLots(height){
  const plots=[
    [-38,27.5,4,3,2.34],[-10,39,3.5,2.5,2.19],[-15,49.5,4,3,2.3],
    [32.5,35.5,4,3,2.42],[26.5,44.5,3.5,2.5,2.26],
    [-26.5,-7,4,3,2.32],[15,-12.5,4,3,2.18]
  ];
  const lots=[];
  for(const [x,z,w,d,h] of plots){
    let lo=Infinity,hi=-Infinity;
    for(let dx=-w/2;dx<=w/2;dx+=.25)for(let dz=-d/2;dz<=d/2;dz+=.25){
      const y=height(x+dx,z+dz);
      lo=Math.min(lo,y);hi=Math.max(hi,y);
    }
    if(lo<seaLevel+.6||hi-lo>1.25)continue;
    lots.push({x,z,w,d,h,bottom:lo-.13,floor:hi+.09});
  }
  return lots;
}

export function shoreHouses(T,height,box,{plaster,stone,trim,light}){
  const vertices=[],colors=[];
  for(const [i,{x,z,w,d,h,bottom,floor}] of shoreLots(height).entries()){
    const eave=floor+h,front=z>13?-1:1,side=x>0?-1:1;
    box(stone,x,(floor+bottom)/2,z,w,floor-bottom,d);
    box(plaster,x,(floor+eave)/2,z,w-.1,h,d-.1);
    box(stone,x,eave-.055,z,w+.26,.12,d+.28);
    box(plaster,x+w*.26,eave+.44,z,.36,1.16,.35);
    box(stone,x+w*.26,eave+1.056,z,.43,.09,.42);
    const facade=z+front*(d/2-.045),end=x+side*(w/2-.045);
    box(stone,x-.23*w,floor+.91,facade,.8,1.82,.055);
    box(stone,x+.16*w,floor+1.24,facade,.97,.9,.055);
    box(i%3?trim:light,x+.16*w,floor+1.24,facade+front*.031,.79,.71,.027);
    box(stone,end,floor+1.28,z,.055,.91,.76);
    box(trim,end+side*.031,floor+1.28,z,.027,.72,.58);

    // Four pitched planes join one ridge. The underside shades the eaves.
    const tile=new T.Color([0x8c4e37,0x505759,0x994931][i%3]);
    const u=w/2+.2,v=d/2+.21;
    const a=[x-u,eave,z-v],b=[x+u,eave,z-v],c=[x+u,eave,z+v],f=[x-u,eave,z+v];
    const l=[x-w*.19,eave+d*.24,z],r=[x+w*.19,eave+d*.24,z];
    for(const p of [a,l,r,a,r,b,b,r,c,c,r,l,c,l,f,f,l,a]){
      vertices.push(...p);colors.push(tile.r,tile.g,tile.b);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.87}));
}

export function plantShore(T,scene,bank,cover,center,time,waves,low){
  let seed=12673;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const soil=new T.MeshStandardMaterial({vertexColors:true,roughness:.91});
  soil.onBeforeCompile=s=>{
    s.uniforms.shoreNoise={value:waves};
    s.vertexShader='varying vec3 bankPos;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n bankPos=position;');
    s.fragmentShader='uniform sampler2D shoreNoise; varying vec3 bankPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(cameraPosition.y< -2.1&&bankPos.y< -2.1)discard;
      float fine=texture2D(shoreNoise,bankPos.xz*.47).b;
      float field=texture2D(shoreNoise,bankPos.xz*.029).b;
      float sand=1.-smoothstep(-1.96,-1.45,bankPos.y+.18*fine);
      diffuseColor.rgb*=.72+.32*fine+.21*field;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.093,.069,.044),sand*.46);
      diffuseColor.rgb*=.68+.32*smoothstep(1.,3.8,abs(bankPos.x-1.55*sin(bankPos.z*.12083)));
    `);
  };
  scene.add(new T.Mesh(bank.ground,soil));
  const plant=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  plant.onBeforeCompile=s=>{
    s.uniforms.coastTime=time;
    s.vertexShader='uniform float coastTime;\n'+s.vertexShader
      .replace('#include <defaultnormal_vertex>',`
        #include <defaultnormal_vertex>
        vec3 blade=normalize(mat3(instanceMatrix)*normal);
        transformedNormal=normalMatrix*normalize(vec3(0.,1.,0.)+.45*blade*sign(blade.y));`)
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 root=instanceMatrix[3].xz;
        float gust=sin(dot(root,vec2(.93,.36))-1.82*coastTime);
        vec2 side=normalize(instanceMatrix[0].xz);
        transformed.xz+=vec2(side.x,-side.y)*pow(max(0.,position.y),2.)*(.14+.11*gust);`);
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n normal *= faceDirection;');
  };
  const grass=[],broad=[],stems=[],rocks=[];
  const gold=new T.Color(0xc5ae61),olive=new T.Color(0x78823d),sage=new T.Color(0x4c672e);
  // Drifts follow shelter and moisture. Upright ears and spreading leaves
  // share the wind field and never move their roots off the terrain.
  for(let i=0;i<(low?4900:8500);i++){
    const z=rand()*49-11,side=i%2?1:-1;
    const reach=3.25+rand()**1.62*16,x=center(z)+side*reach;
    const y=bank.height(x,z),dry=y-seaLevel;
    if(dry<.13||dry>5.4)continue;
    const patch=.48+.23*Math.cos(.91*z+.4*x)+.27*Math.sin(1.33*x-.37*z);
    if(rand()>.46+.54*patch)continue;
    const h=(.19+.38*rand())*(.67+patch*.72)*(.68+.32*smooth(.13,.5,dry));
    const c=olive.clone().lerp(gold,.11+rand()*.42+.32*patch);
    const row=[x,y-.016,z,h,rand()*6.283,c];
    if(rand()<.16){
      row[3]*=1.38;row[5]=sage.clone().lerp(olive,rand());broad.push(row);
    }else{
      grass.push(row);
      if(patch>.43&&rand()<.14)stems.push([x,y-.016,z,h*1.12,rand()*6.283,gold]);
    }
  }
  const granite=new T.Color(0x756651),slate=new T.Color(0x464947);
  for(let i=0;i<4400;i++){
    const x=rand()*61-30,z=rand()*67-17;
    const y=bank.height(x,z),dry=y-seaLevel;
    if(Math.abs(dry)>.27||Math.abs(x-center(z))<3.25)continue;
    const r=.12+rand()**2*.73;
    rocks.push([x,y-r*.09,z,r,rand()*6.283,slate.clone().lerp(granite,rand())]);
  }
  function draw(name,geometry,rows,rock=false){
    const finish=rock?new T.MeshStandardMaterial({roughness:.67,flatShading:true}):plant;
    const mesh=new T.InstancedMesh(geometry,finish,rows.length),dummy=new T.Object3D();
    mesh.name=name;
    rows.forEach(([x,y,z,h,a,c],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(rock?.37*rand():0,a,rock?.53*rand():0);
      if(rock)dummy.scale.set(h,h*(.43+rand()*.46),h*(.63+rand()*.29));
      else dummy.scale.setScalar(h);
      dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,c);
    });
    mesh.computeBoundingSphere();
    // Occluded tiny blades do not need a second, mirrored pass.
    if(!rock){mesh.layers.set(1);mesh.boundingSphere.radius+=.45;}
    scene.add(mesh);
  }
  draw('Sand sedge',cover.leaves(T),grass);
  draw('Dune leaves',cover.leaves(T,true),broad);
  draw('Wild rye',cover.ears(T),stems);
  draw('Tidal rocks',new T.IcosahedronGeometry(1,0),rocks,true);
}

// Three planks per bay, with figure, end wear and recessed pairs of screws.
// Reuse the same filtered samples for relief and reflectance.
export function timber(T){
  const c=document.createElement('canvas');c.width=1024;c.height=768;
  const g=c.getContext('2d');
  let seed=31461;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  g.fillStyle='#49382e';g.fillRect(0,0,c.width,c.height);
  for(let plank=0;plank<12;plank++){
    const y=64*plank;
    g.save();g.translate(0,y);
    g.beginPath();g.rect(0,1.2,1024,61.6);g.clip();
    g.fillStyle=['#b4a089','#ba9d80','#c7ad90','#bba489','#baa78d'][plank%5];
    g.fillRect(0,0,1024,64);
    const knotX=173+rand()*667,knotY=9+rand()*46,phase=rand()*9;
    for(let j=0;j<145;j++){
      const v=rand()*72-4,u=rand()*1170-255,width=80+rand()**2*920;
      g.strokeStyle=rand()<.58?'#5f392731':'#ffefd542';
      g.lineWidth=.44+rand()*1.1;
      g.beginPath();
      for(let x=u;x<=u+width;x+=8){
        const flow=1.75*Math.sin(x*.023+phase+v*.09)+.88*Math.sin(x*.072+v*.19);
        const turn=(v-knotY)*Math.exp(-(((x-knotX)/53)**2+((v-knotY)/16)**2));
        g.lineTo(x,v+flow+turn*1.58);
      }
      g.stroke();
    }
    g.fillStyle='#603b28a1';g.beginPath();g.ellipse(knotX,knotY,14,3,-.049,0,7);g.fill();
    g.fillStyle='#ffe6c88a';g.fillRect(0,2,1024,1.6);
    const wear=g.createLinearGradient(0,0,1024,0);
    for(const [u,tint] of [[0,'#3e231289'],[.17,'#53341e00'],[.8,'#53341e00'],[1,'#3e231289']])wear.addColorStop(u,tint);
    g.fillStyle=wear;g.fillRect(0,0,1024,64);
    for(const x of [62,962])for(const v of [14,50]){
      g.fillStyle='#523b29';g.beginPath();g.arc(x,v,3.6,0,7);g.fill();
      g.fillStyle='#989489';g.beginPath();g.arc(x,v+1,2.2,0,7);g.fill();
    }
    g.restore();
  }
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}
