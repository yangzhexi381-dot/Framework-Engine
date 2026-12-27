// Atlas paints its own tiles at scene creation. The stock Three materials and
// the scene's normal texture disposal path own the resulting GPU resources.
(()=>{
  'use strict';
  const palette={
    veneer:['#a97a56','#382019','#dbb486'],
    limestone:['#b0bab5','#68736e','#e6e9db'],
    terrazzo:['#9faeab','#4c6766','#d9dfcf'],
    frost:['#deead8','#718055','#fbfcf6'],
    asphalt:['#454650','#20222a','#9296a1'],
    concrete:['#737582','#45434a','#b4afb2'],
    warmWall:['#ded7c1','#8c7c65','#f4ebe0'],
    dampRoad:['#a2a39b','#45484c','#ddd4bf'],
    plaster:['#cbbda5','#726754','#f0e1c7'],
    wornOak:['#8f7252','#463926','#d6b888'],
    floor:['#807364','#33261d','#cdb695']
  };
  const relief={veneer:.0016,wornOak:.0025,floor:.004,plaster:.003,
    limestone:.004,terrazzo:.0015,concrete:.007,asphalt:.009,warmWall:.0045};
  const layers=new WeakMap();

  function tile(T,kind,data,size,format,rx,ry){
    const map=new T.DataTexture(data,size,size,format);
    map.name='FE Archive Materials / '+kind;
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(rx,ry);
    map.minFilter=T.LinearMipmapLinearFilter;
    map.magFilter=T.LinearFilter;
    map.generateMipmaps=true;
    map.anisotropy=4;
    map.needsUpdate=true;
    return map;
  }
  const {abs,exp,floor,imul,max,min,PI,round,sin}=Math;
  const clamp=t=>max(0,min(1,t));
  const smooth=t=>t*t*(3-2*t);
  const joint=(coord,width)=>1-smooth(clamp(abs(coord-round(coord))/width));
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));

  function create(T,kind,rx,ry,quality){
    const size=kind==='warmWall'?(quality==='high'?2048:quality==='medium'?1024:512):quality==='high'?512:quality==='medium'?256:128;
    const [base,dark,light]=palette[kind].map(rgb);
    const color=new Uint8Array(size*size*4);
    const detail=size>=256&&relief[kind]?new Uint8Array(size*size*2):null;
    // The 107 m avenue and its 2.2 m sidewalks previously stretched the
    // aggregate lengthwise by up to 24x. Match the world footprint on top.
    if(kind==='asphalt')ry=36;
    if(kind==='concrete'){rx=1;ry=48}

    // All tiers sample the same periodic lattice so veins and wet areas
    // stay put after a quality change. Only texel grain changes frequency.
    const side=128,field=new Float32Array(side*side);
    let seed=917;
    for(const c of kind)seed=imul(seed,31)+c.charCodeAt(0);
    const random=()=>(seed=imul(seed,1664525)+1013904223|0)/2147483648;
    for(let i=0;i<field.length;i++)field[i]=random();
    function noise(u,v,n,m=n){
      const x=u*n,y=v*m,i=floor(x),j=floor(y);
      const a=i&(n-1),b=(i+1)&(n-1),c=(j&(m-1))*side,d=((j+1)&(m-1))*side;
      const fx=smooth(x-i),fy=smooth(y-j);
      const top=field[a+c]+fx*(field[b+c]-field[a+c]);
      const bottom=field[a+d]+fx*(field[b+d]-field[a+d]);
      return top+fy*(bottom-top);
    }
    const wood=kind==='veneer'||kind==='wornOak'||kind==='floor';
    const road=kind==='asphalt'||kind==='dampRoad';
    const boards=kind==='floor'?8:3;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=x+y*size,u=(x+.5)/size,v=(y+.5)/size;
      const broad=noise(u,v,4),middle=noise(u+.37,v+.61,16);
      const fine=noise(u+.17,v+.28,64),grain=random();
      let tone,height,rough;
      if(wood){
        // Bent fibres follow the growth rings. A recessed join catches
        // the grazing window light without drawing a black grid.
        const dx=u-.42,dy=v-.53;
        const knot=exp(-63*dx*dx-520*dy*dy);
        const warped=v+.012*broad+.004*middle+.037*knot;
        const rings=sin(2*PI*(warped*28+.21*noise(u,v,4,8)));
        const fibres=noise(u,warped,8,128);
        const row=v*boards+.13,index=floor(row)%boards;
        const width=max(.004,1/size);
        const butt=kind==='floor'?joint(u+index*.382,width):0;
        const join=max(butt,joint(row,boards*width));
        const figure=kind==='floor'?.28*rings+.72*noise(u,warped,4,64):rings;
        tone=.09*broad+.12*figure+.105*fibres+.04*grain-.35*knot-.43*join+.078*field[index];
        height=.57+.075*figure+.07*fibres-.38*join;
        rough=.84-.08*figure+.06*fibres+.16*join;
      }else if(road){
        const wet=smooth(clamp(.29-.89*broad-.37*middle));
        const aggregate=.65*grain+.35*fine;
        tone=.12*middle+.29*aggregate-.21*wet;
        height=.49+.34*aggregate+.13*middle;
        rough=.92-.37*wet+.08*aggregate;
      }else if(kind==='concrete'){
        const seam=max(joint(2*u+.25,.012),joint(2*v+.25,.012));
        const pits=clamp((-fine-grain-1.03)*1.8);
        tone=.1*broad+.08*middle+.13*grain-.33*pits-.32*seam;
        height=.62+.085*grain-.32*pits-.41*seam;
        rough=.93+.05*fine+.1*pits;
      }else if(kind==='terrazzo'||kind==='limestone'){
        const chips=smooth(clamp((abs(fine)-.43)*7));
        const vein=joint(3*u+2*v+.41*broad+.09*middle,.065);
        const terrazzo=kind==='terrazzo';
        tone=.09*broad+.08*middle+.08*grain+(terrazzo?.64*chips*Math.sign(fine):.13*fine-.19*vein);
        height=.48+.09*grain+.09*middle+.12*chips-.14*vein;
        rough=.93+.04*middle-(terrazzo?.24*chips:.1*vein);
      }else if(kind==='warmWall'){
        // Sun-dried lime plaster: mineral grains, irregular float strokes
        // and sparse pinholes. Material colours remain supplied by each lot.
        const stroke=noise(u+.018*middle,v+.012*broad,32,8);
        const pores=smooth(clamp((-fine-grain-.72)*2.2));
        tone=.13*broad+.13*stroke+.09*fine+.065*grain-.14*pores;
        height=.54+.13*stroke+.12*fine+.07*grain-.22*pores;
        rough=.88+.065*stroke+.045*pores;
      }else{
        // A shallow plaster float, or a lighter wind-scoured field below
        // the valley's vertex colours and its existing relief shader.
        const frost=kind==='frost';
        const stroke=noise(u+.014*middle,v+.017*broad,32,8);
        tone=(.115*broad+.085*stroke+.055*fine+.065*grain)*(frost?.45:1);
        height=.51+.14*stroke+.11*fine+.09*grain;
        rough=.91+.08*stroke;
      }
      const tint=tone<0?dark:light,amount=min(1,abs(tone));
      for(let c=0;c<3;c++)color[i*4+c]=round(base[c]+amount*(tint[c]-base[c]));
      color[i*4+3]=255;
      if(detail){
        // Three samples height from R and roughness from G. Only the
        // albedo is sRGB, so dark pigment cannot turn into a deep cavity.
        detail[i*2]=round(255*clamp(height));
        detail[i*2+1]=round(255*clamp(rough));
      }
    }
    const map=tile(T,kind,color,size,T.RGBAFormat,rx,ry);
    map.colorSpace=T.SRGBColorSpace;
    if(detail){
      const surface=tile(T,kind+' relief',detail,size,T.RGFormat,rx,ry);
      layers.set(map,{bumpMap:surface,bumpScale:relief[kind],roughnessMap:surface});
    }
    return map;
  }

  // Apply only to the authored Last Day wall/roof-gable batch. World-space
  // projection keeps the plaster footprint the same on each building and
  // avoids stretching a single 256px tile across an entire facade.
  function worldFacade(T,color,map){
    const m=new T.MeshStandardMaterial({
      color,map,side:T.DoubleSide,metalness:0,roughness:1,...layers.get(map)
    });
    m.customProgramCacheKey=()=>'fe-last-day-world-plaster-1';
    m.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 plasterWorld;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        mat4 plasterBasis=modelMatrix;
        #ifdef USE_INSTANCING
          plasterBasis=plasterBasis*instanceMatrix;
        #endif
        plasterWorld=(plasterBasis*vec4(position,1.)).xyz;
        vec3 plasterN=normalize(mat3(plasterBasis)*normal);
        vec2 plasterST=abs(plasterN.y)>.7?plasterWorld.xz:
          vec2(dot(plasterWorld.xz,normalize(vec2(plasterN.z,-plasterN.x))),plasterWorld.y);
        plasterST*=.5;
        vMapUv=plasterST;
        #ifdef USE_BUMPMAP
          vBumpMapUv=plasterST;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv=plasterST;
        #endif
      `);
      shader.fragmentShader='varying vec3 plasterWorld;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        // Broad uneven weathering, not noise tied to screen pixels.
        float plasterWear=sin(plasterWorld.x*.39+plasterWorld.z*.31)*sin(plasterWorld.y*.65+plasterWorld.z*.11);
        diffuseColor.rgb*=1.+.055*plasterWear;
      `);
    };
    return m;
  }

  // The top face of a Three box has v=0 at +Z. Bake one non-repeating
  // visibility map independently of the repeating wood and its relief.
  function school(T,room,material,desks,sun){
    const slab=room.children.find(o=>o.material===material);
    const size=material.map.image.width*2;
    const pixels=new Uint8Array(size*size).fill(255);
    const sx=slab.scale.x/size,sz=slab.scale.z/size;
    const left=slab.position.x-slab.scale.x/2,south=slab.position.z+slab.scale.z/2;
    function stamp(x,z,w,d,spread,strength){
      const radiusX=w/2+spread,radiusZ=d/2+spread;
      const u0=max(0,floor((x-left-radiusX)/sx)),u1=min(size,(x-left+radiusX)/sx);
      const v0=max(0,floor((south-z-radiusZ)/sz)),v1=min(size,(south-z+radiusZ)/sz);
      for(let v=v0;v<v1;v++)for(let u=u0;u<u1;u++){
        const dx=max(0,abs(left+(u+.5)*sx-x)-w/2);
        const dz=max(0,abs(south-(v+.5)*sz-z)-d/2);
        const amount=strength*(1-smooth(clamp(Math.hypot(dx,dz)/spread)));
        const i=v*size+u;
        pixels[i]=round(pixels[i]*(1-amount));
      }
    }
    for(const o of room.children){
      if(o.geometry?.type!=='BoxGeometry'||o===slab)continue;
      const {position:p,scale:s}=o;
      if(abs(p.y-s.y/2)<.025)stamp(p.x,p.z,s.x,s.z,.16,.76);
    }
    for(const b of desks){
      const w=b.maxX-b.minX,d=b.maxZ-b.minZ;
      const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2;
      const top=w<1?.42:w<2?.79:1.11;
      stamp(x,z,w,d,.32,.32);
      // The broad window projects a soft second lobe away from the key.
      stamp(x-top*sun.x/sun.y,z-top*sun.z/sun.y,w,d,.34*top,.37);
    }
    const map=new T.DataTexture(pixels,size,size,T.RedFormat);
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
    map.generateMipmaps=true;map.needsUpdate=true;
    material.aoMap=map;
    material.customProgramCacheKey=()=>'fe-school-floor-1';
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        #ifdef USE_AOMAP
          reflectedLight.directDiffuse*=mix(1.,ambientOcclusion,.60);
        #endif`);
    };
  }

  // Preserve the previous painted textures for the art comparison links.
  function archive(T,kind,rx,ry,canvas,random){
    const [base,dark,light]=palette[kind],wood=kind==='veneer'||kind==='wornOak';
    const seed=random(kind.charCodeAt(0)*257+kind.length*421);
    const texture=canvas(T,256,256,(ctx,w,h)=>{
      ctx.fillStyle=base;ctx.fillRect(0,0,w,h);
      for(let i=0;i<480;i++){
        const x=seed()*w,y=seed()*h,radius=4+seed()*19;
        const soft=ctx.createRadialGradient(x,y,0,x,y,radius);
        soft.addColorStop(0,(i%3?dark:light)+'16');soft.addColorStop(1,(i%3?dark:light)+'00');
        ctx.fillStyle=soft;ctx.fillRect(x-radius,y-radius,2*radius,2*radius);
      }
      for(let i=0;i<(wood?720:2400);i++){
        const x=seed()*w,y=seed()*h,size=.4+seed()*1.3;
        ctx.fillStyle=(seed()>.53?dark:light)+(wood?'29':kind==='terrazzo'?'4c':'2a');
        ctx.fillRect(x,y,wood?9+seed()*53:size*(kind==='frost'?1.7:1),wood?.55:size);
      }
      if(wood)for(const y of [2,86,171]){
        ctx.fillStyle=dark+'4a';ctx.fillRect(0,y,w,1);
        ctx.fillStyle=light+'36';ctx.fillRect(0,y+1,w,1);
      }
    });
    texture.name='FE Archive Materials / '+kind;
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.repeat.set(rx,ry);
    return texture;
  }
  window.feAtlasSurfaces=Object.freeze({create,archive,school,worldFacade,layers:map=>layers.get(map)});
})();
