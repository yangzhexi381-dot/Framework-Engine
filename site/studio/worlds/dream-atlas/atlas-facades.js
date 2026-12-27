// Architectural finishes in metres. One linear texture per world, shared by
// all lots. Filtration averages the slopes as well as the pigment at distance.
(()=>{
  'use strict';
  function mineral(T,detail){
    const size=detail<.65?256:detail<.9?512:1024;
    const {imul,max}=Math;
    const seed=new Float32Array(256*256);
    let state=355891;
    for(let i=0;i<seed.length;i++){
      state=imul(1664525,state)+1013904223|0;
      seed[i]=state/2147483648;
    }
    // Periodic float marks, lime flecks, fine aggregate and hairline pits.
    // The larger features stay in the same place at every quality level.
    function field(u,v,w,h=w){
      const x=u*w,y=v*h,i=x|0,j=y|0;
      const a=i&(w-1),b=(i+1)&(w-1),c=(j&(h-1))<<8,d=((j+1)&(h-1))<<8;
      const dx=x-i,dy=y-j;
      const s=dx*dx*(3-2*dx),t=dy*dy*(3-2*dy);
      const row=seed[c+a]+s*(seed[c+b]-seed[c+a]);
      return row+t*(seed[d+a]+s*(seed[d+b]-seed[d+a])-row);
    }
    const relief=new Float32Array(size*size);
    const data=new Uint8ClampedArray(4*size*size);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=(x+.5)/size,v=(y+.5)/size,i=y*size+x;
      const patch=field(u,v,8),swipe=field(u,v+.06+.037*patch,16,64);
      const sand=field(u,v,256);
      const grain=(state=imul(1664525,state)+1013904223|0)/2147483648;
      const pit=max(0,-1.08-sand-grain);
      relief[i]=.27*swipe+.19*sand+.17*grain-.77*pit;
      data[4*i+2]=128+37*patch+41*swipe+47*sand+42*grain-98*pit;
      data[4*i+3]=128+66*patch+44*field(u,v,64,8)+26*sand;
    }
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=y*size+x,mask=size-1;
      data[4*i]=127.5+104*(relief[y*size+((x-1)&mask)]-relief[y*size+((x+1)&mask)]);
      data[4*i+1]=127.5+104*(relief[((y-1)&mask)*size+x]-relief[((y+1)&mask)*size+x]);
    }
    const map=new T.DataTexture(new Uint8Array(data.buffer),size,size,T.RGBAFormat);
    map.name='Atlas facade mineral slopes, pigment and weathering';
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.generateMipmaps=true;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.magFilter=T.LinearFilter;
    map.anisotropy=detail>=.9?8:4;
    map.needsUpdate=true;
    return map;
  }

  // xy is the slope at a recessed joint, z the visibility, w the wear.
  // Measure the footprint BEFORE offsetting alternate rows; derivatives of
  // a staggered grid jump at every other course when viewed in motion.
  const masonry=`
    vec4 atlasCourse(vec2 uv,vec2 pixel,vec2 joint,float bond){
      uv.x+=bond*mod(floor(uv.y),2.);
      vec2 cell=floor(uv);
      vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.103,.0973));
      h+=dot(h,h.yzx+33.33);
      float variation=fract((h.x+h.y)*h.z)-.5;
      vec2 edge=fract(uv+.5)-.5;
      vec2 fade=1.-smoothstep(vec2(.24),vec2(.85),pixel);
      vec2 filterWidth=max(pixel*.6,vec2(.0001));
      vec2 seam=(1.-smoothstep(joint-filterWidth,joint+filterWidth,abs(edge)))*
                min(vec2(1.),joint/filterWidth)*fade;
      vec2 bevel=(1.-smoothstep(vec2(0.),joint*3.+filterWidth,abs(edge)))*
                 min(vec2(1.),joint*2./filterWidth)*fade;
      float pit=max(seam.x,seam.y);
      // Blend to the average tint as a pixel crosses a joint.
      vec2 coverage=fade*smoothstep(vec2(0.),filterWidth,abs(edge));
      return vec4(-sign(edge)*bevel*.35,1.-.37*pit+.23*variation*coverage.x*coverage.y,pit);
    }
  `;

  // A rotated roof slab uses its true sloping length. An extruded wall
  // uses height and width instead. Neither stretches the tile to box UVs.
  const vary='varying vec2 dayST,dayEdge,dayOffset; varying vec3 dayU,dayV;\n';
  const basis=`
    #include <begin_vertex>
    mat4 basis=modelMatrix*instanceMatrix;
    vec3 sizes=vec3(length(basis[0].xyz),length(basis[1].xyz),length(basis[2].xyz));
    vec3 across=abs(normal.x)>.5?vec3(0.,0.,1.):vec3(1.,0.,0.);
    vec3 along=abs(normal.y)>.5?vec3(0.,0.,1.):vec3(0.,1.,0.);
    vec3 local=position*sizes;
    dayST=vec2(dot(local,across),dot(local,along));
    dayEdge=sizes.y>1.5?sizes.y*vec2(.5+position.y,.5-position.y):vec2(10.);
    dayOffset=basis[3].xz*.137;
    dayU=normalize(mat3(viewMatrix*basis)*across);
    dayV=normalize(mat3(viewMatrix*basis)*along);
  `;
  const finishes={
    wall:`
      // Rain tracks below the cornice, dark damp lime above the plinth.
      float dayPlaster=texture2D(map,dayST*vec2(.26,.049)+dayOffset).a;
      float runoff=(1.-smoothstep(.22,2.7,dayEdge.y))*(1.-dayPlaster);
      float damp=1.-smoothstep(.86,1.37,dayEdge.x+.36*(mineral.a-.5)+.28*(dayPlaster-.5));
      diffuseColor.rgb*=vec3(.74,.685,.55)*(1.+.52*(mineral.b-.5)+.20*(mineral.a-.5));
      diffuseColor.rgb*=1.-vec3(.25,.23,.19)*damp-.29*runoff;
      diffuseColor.rgb*=.78+.22*smoothstep(.16,.68,dayEdge.y);
      finishRoughness-=.16*damp;
    `,
    stone:`
      vec2 cells=dayST/vec2(.598,.232);
      vec4 dayStone=atlasCourse(cells,fwidth(cells),vec2(.011,.027),.5);
      diffuseColor.rgb*=.78*dayStone.z*(1.+.57*(mineral.b-.5));
      finishSlope+=dayStone.xy;
      finishRoughness+=.1*dayStone.w;
    `,
    roof:`
      vec2 cells=dayST/vec2(.235,.347);
      vec2 pixel=fwidth(cells);
      vec4 dayRoof=atlasCourse(cells,pixel,vec2(.025,.028),0.);
      float wave=sin(cells.x*6.2831853)*(1.-smoothstep(.22,.85,pixel.x));
      diffuseColor.rgb*=.79*dayRoof.z*(1.+.31*(mineral.b-.5)+.079*wave);
      finishSlope+=dayRoof.xy+vec2(-.38*wave,.0);
      finishRoughness-=.13;
    `
  };
  function day(T,group,surfaces,detail){
    if(!surfaces)return;
    const tile=mineral(T,detail),materials=new Map();
    for(const mesh of group.children){
      const old=mesh.material;
      if(!mesh.isInstancedMesh||!old?.map||
        !(mesh.geometry.type==='BoxGeometry'||mesh.geometry.type==='ShapeGeometry'))continue;
      const kind=Object.keys(finishes).find(k=>old.map===surfaces[k]);
      if(!kind)continue;
      if(!materials.has(old)){
        const mat=new T.MeshStandardMaterial({map:tile,color:old.color,side:old.side,roughness:.85});
        mat.name='Atlas facade / '+kind;
        mat.customProgramCacheKey=()=>mat.name;
        mat.onBeforeCompile=shader=>{
          shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',basis);
          shader.fragmentShader=vary+masonry+shader.fragmentShader
            .replace('#include <map_fragment>',`
              vec4 mineral=texture2D(map,dayST*.46+dayOffset);
              vec2 finishSlope=.46*(mineral.rg-.5);
              float finishRoughness=.21*(mineral.a-.5);
              ${finishes[kind]}
            `)
            .replace('#include <roughnessmap_fragment>',`
              #include <roughnessmap_fragment>
              roughnessFactor=clamp(roughnessFactor+finishRoughness,.42,1.);
            `)
            .replace('#include <normal_fragment_maps>',`
              #include <normal_fragment_maps>
              normal=normalize(normal+dayU*finishSlope.x+dayV*finishSlope.y);
            `);
        };
        materials.set(old,mat);
      }
      mesh.material=materials.get(old);
    }
  }
  window.atlasFacades=Object.freeze({day,mineral,masonry});
})();
