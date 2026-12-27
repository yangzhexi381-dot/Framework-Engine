// The Last Day. A sheltered inlet shared by the quay and the walking connection.
(()=>{
  'use strict';
  // Extra vertices at the landing and boats, decreasing out to the headlands.
  // The two outer edges still cover the entire original 312 x 112 m inlet.
  function surface(T,low){
    const grid=new T.PlaneGeometry(312,112,low?48:84,low?24:40);
    const points=grid.attributes.position;
    for(let i=0;i<points.count;i++){
      const u=points.getX(i)/156,v=.5-points.getY(i)/112;
      points.setXYZ(i,156*u*(.16+.84*u*u),56-112*v*(.3+.7*v),0);
    }
    grid.rotateX(-Math.PI/2);
    return grid;
  }

  // Periodic wave slopes. Low and high use identical phases. Mipmaps average
  // unresolved normals, so distant ripples lose contrast instead of sparkling.
  function waveMap(T,low){
    const n=low?128:256,mask=n-1,bytes=new Uint8ClampedArray(4*n*n);
    const height=new Float32Array(n*n),cos=new Float32Array(n);
    for(let i=0;i<n;i++)cos[i]=Math.cos(2*Math.PI*i/n);
    for(let k=0;k<28;k++){
      const a=1+k*.73,x=Math.round(a*Math.cos(k*2.4)),z=Math.round(a*Math.sin(k*2.4)*1.68);
      const phase=Math.floor(n*(k*.732+Math.sin(k*16.4)));
      for(let j=0;j<n;j++)for(let i=0;i<n;i++)
        height[j*n+i]+=cos[(i*x+j*z+phase)&mask]/Math.sqrt(a);
    }
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const p=j*n+i,l=height[j*n+((i-1)&mask)],r=height[j*n+((i+1)&mask)];
      const d=height[((j-1)&mask)*n+i],u=height[((j+1)&mask)*n+i];
      bytes[p*4]=127.5+(l-r)*n*.49;
      bytes[p*4+1]=127.5+(d-u)*n*.49;
      bytes[p*4+2]=127.5+height[p]*47;
      bytes[p*4+3]=127.5+(l+r+d+u-4*height[p])*n*n*.010;
    }
    const map=new T.DataTexture(new Uint8Array(bytes.buffer),n,n,T.RGBAFormat);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
    map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
    return map;
  }

  // Join the two ends of the viaduct to the ridges running along the town.
  // Each bank has twice the sampling density by the water. Erosion is in
  // world space so the silhouette does not get re-seeded on a quality change.
  function headlands(T,level,low,peaks=[]){
    const cols=low?24:36,rows=cols*2,stride=cols+1;
    const positions=[],colors=[],indices=[];
    const shale=new T.Color(0x777368),grass=new T.Color(0x82a552),forest=new T.Color(0x3f765c);
    const {clamp,smoothstep}=T.MathUtils;
    const color=new T.Color();
    for(const side of [-1,1]){
      const ridges=peaks.filter(p=>p.x*side>0);
      for(let j=0;j<5;j++)ridges.push({
        x:side*(59+j*9),z:-149+Math.sin(j*2)*4,h:11+j*1.15,w:15,d:14.5
      });
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const x=side*(28+86*i/cols),z=j<=cols?-182+72*j/cols:-110+182*(j-cols)/cols;
        const fold=Math.sin(.63*z+.38*x)+.68*Math.cos(.51*z-.84*x);
        const u=x+1.32*Math.sin(z*.29)+fold*.42,v=z+1.21*Math.sin(x*.24);
        let h=-6;
        for(const p of ridges){
          const r=((u-p.x)/p.w)**2+((v-p.z)/p.d)**2;
          if(r<1.35)h=Math.max(h,p.h*(1-r)-2.12);
        }
        const edge=Math.min(i,cols-i,j,rows-j);
        const crag=.85*Math.sin(.28*x+.39*z)+.7*fold+.34*Math.cos(2.6*z+.73*x);
        h=-6+(6+h+crag)*smoothstep(edge,0,3);
        // The ends of the line must enter solid hillside before the tram reverses.
        const track=Math.hypot((Math.abs(x)-58)/15.4,(z+149)/13);
        h=Math.max(h,11.4*(1-track*track)+crag*.32);
        const canopy=clamp(.42+.21*fold+.25*Math.cos(.27*x-.16*z)+.3*smoothstep(h,6,22),0,1);
        color.copy(grass).lerp(forest,canopy).lerp(shale,1-smoothstep(h+crag*.38,.24,2.96));
        color.multiplyScalar((.86+.075*fold+.06*Math.sin(x*1.89+z))*smoothstep(h,-1.2,.48));
        const a=positions.length/3,b=a+stride;
        positions.push(x,level+h,z);colors.push(color.r,color.g,color.b);
        if(i<cols&&j<rows){
          if(side===1)indices.push(a,b,a+1,b,b+1,a+1);
          else indices.push(a,a+1,b,b,a+1,b+1);
        }
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true}));
    mesh.name='Viaduct headlands';
    const pos=geometry.attributes.position;
    function height(x,z){
      const u=(Math.abs(x)-28)*cols/86,v=z<=-110?(z+182)*cols/72:cols+(z+110)*cols/182;
      if(u<0||u>=cols||v<0||v>=rows)return level-6;
      const i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j;
      const a=((x>0?rows+1:0)+j)*stride+i,b=a+stride;
      return s+t<1?pos.getY(a)*(1-s-t)+pos.getY(a+1)*s+pos.getY(b)*t
        :pos.getY(b+1)*(s+t-1)+pos.getY(a+1)*(1-t)+pos.getY(b)*(1-s);
    }
    // A one-metre bathymetry map only covers the part of the inlet where
    // these slopes meet the water. Clamp-to-edge samples are deep offshore.
    const w=229,d=73,pixels=new Uint8Array(w*d);
    for(let j=0;j<d;j++)for(let i=0;i<w;i++)
      pixels[j*w+i]=Math.round(255*clamp((level-height(i-114,j-182))/5,0,1));
    const bed=new T.DataTexture(pixels,w,d,T.RedFormat);
    bed.magFilter=bed.minFilter=T.LinearFilter;bed.unpackAlignment=1;bed.needsUpdate=true;
    return {mesh,height,bed,projection:new T.Vector4(1/w,1/d,.5,182.5/d)};
  }

  // One waterline profile for the painted hull, the reflected hull and its
  // shadow on the shoal. The negative-Z stem is finer than the transom.
  const halfLength=4.62,halfBeam=1.33,bow=.96,stern=.37,power=2.3;
  function hulls(T,boats,level,low){
    const steps=low?14:22,positions=[],colors=[],faces=[];
    const timber=new T.Color('#995c42'),cream=new T.Color('#fff2d1'),rubber=new T.Color('#3b4142');
    function point(p,c){
      const i=positions.length/3;
      positions.push(...p);colors.push(c.r,c.g,c.b);return i;
    }
    function quad(a,b,c,d,side){
      if(side>0)faces.push(a,b,c,c,b,d);
      else faces.push(a,c,b,c,d,b);
    }
    for(const [x,z,paint] of boats){
      const enamel=new T.Color(paint),wet=enamel.clone().multiplyScalar(.35);
      const sections=[];
      for(let i=0;i<=steps;i++){
        const u=i*2/steps-1,run=Math.pow(Math.abs(u),power);
        const w=halfBeam*(1-(u<0?bow:stern)*run),rise=(u<0?.19:.054)*run;
        // Width, height and paint of each strake, from keel to deck.
        sections.push([
          [.24*w,-.54,wet],[.82*w,-.25,wet],[w,0,wet],[1.014*w,.075,enamel],
          [1.052*w,.58+rise,rubber],[1.083*w,.62+rise,cream],
          [1.073*w,.71+rise,cream],[1.01*w,.733+rise,timber]
        ]);
      }
      // Duplicate only the seams between finishes. Along the length of
      // each plank adjacent panels share both position and shading normals.
      function vertex(i,j,side,color){
        const [width,height]=sections[i][j];
        return point([x+side*width,level+height,z+halfLength*(2*i/steps-1)],color);
      }
      const top=sections[0].length-1;
      for(let j=0;j<top;j++){
        const color=sections[0][j][2];
        for(const side of [-1,1]){
          let a=vertex(0,j,side,color),b=vertex(0,j+1,side,color);
          for(let i=1;i<=steps;i++){
            const c=vertex(i,j,side,color),d=vertex(i,j+1,side,color);
            quad(a,b,c,d,side);a=c;b=d;
          }
        }
        for(const i of [0,steps]){
          quad(vertex(i,j,-1,color),vertex(i,j,1,color),
            vertex(i,j+1,-1,color),vertex(i,j+1,1,color),i?1:-1);
        }
      }
      for(const j of [0,top]){
        const color=sections[0][j][2];
        let a=vertex(0,j,-1,color),b=vertex(0,j,1,color);
        for(let i=1;i<=steps;i++){
          const c=vertex(i,j,-1,color),d=vertex(i,j,1,color);
          quad(a,b,c,d,j?-1:1);a=c;b=d;
        }
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(faces);geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true}));
    mesh.name='Harbour hulls';
    return mesh;
  }

  // Share silhouettes and morph-free geometry with the actual harbour. The
  // reflected view has no street foliage, shop interiors or shadow-map bake.
  function reflectionScene(T,{root,tram,sky,fill,sun,mountains,fog,hulls,coast}){
    const scene=new T.Scene(),dome=sky.clone(),train=new T.Group();
    const key=new T.DirectionalLight(sun.color,sun.intensity);
    key.position.subVectors(sun.position,sun.target.position);
    scene.add(dome,key,fill.clone(),train);scene.fog=fog;
    const simple=new T.MeshLambertMaterial({side:T.DoubleSide});
    const shapes=new Set(['BoxGeometry','CylinderGeometry','SphereGeometry','OctahedronGeometry','ConeGeometry']);
    function copyBuildings(parent,source){
      const matrix=new T.Matrix4(),tint=new T.Color();
      for(const obj of source.children){
        if(!obj.isInstancedMesh||!obj.instanceColor||!shapes.has(obj.geometry.type))continue;
        const indices=[];
        for(let i=0;i<obj.count;i++){
          // Local positions in the tram become world positions below.
          if(source===tram||obj.instanceMatrix.array[16*i+14]<-95)indices.push(i);
        }
        if(!indices.length)continue;
        const batch=new T.InstancedMesh(obj.geometry,simple,indices.length);
        indices.forEach((index,j)=>{
          obj.getMatrixAt(index,matrix);obj.getColorAt(index,tint);
          batch.setMatrixAt(j,matrix);batch.setColorAt(j,tint);
        });
        parent.add(batch);
      }
    }
    copyBuildings(scene,root);
    copyBuildings(train,tram);
    if(hulls)scene.add(hulls.clone());
    scene.add(coast.mesh.clone());
    const ridge=root.children.find(mesh=>mesh.material===mountains);
    if(ridge)scene.add(ridge.clone());
    return {scene,train,dome,dispose(){
      // Only the mirror's instance buffers and override finish are private.
      scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()});
      simple.dispose();
    }};
  }

  function create(T,opts){
    const {time,level,low,tram,boats,coast}=opts;
    const reflected=reflectionScene(T,opts);
    const target=new T.WebGLRenderTarget(1,1),mirror=new T.PerspectiveCamera();
    const mirrorVP=new T.Matrix4(),size=new T.Vector2(),flip=new T.Vector3(-1,1,1);
    const plane=new T.Plane(),v=new T.Vector4(),q=new T.Vector4();
    const frustum=new T.Frustum(),vp=new T.Matrix4();
    const box=new T.Box3(new T.Vector3(-65,level-.05,-181),new T.Vector3(65,level+.05,-115.76));
    const lastView=new T.Matrix4(),lastLens=new T.Matrix4();
    let lastTime=-Infinity;
    mirror.matrixAutoUpdate=false;
    const waves=waveMap(T,low);
    coast.mesh.material.onBeforeCompile=shader=>{
      shader.uniforms.erosion={value:waves};
      // Project onto the slope as well as the top. XZ alone stretches rock
      // and treetop detail into long streaks along the steep western bank.
      const vary='varying vec3 coastPos,coastNormal;\n';
      shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n coastPos=position;coastNormal=normal;');
      shader.fragmentShader=vary+`
        uniform sampler2D erosion;
        float hillside(vec3 p,vec3 blend){
          return dot(blend,vec3(texture2D(erosion,p.zy).b,texture2D(erosion,p.xz).b,texture2D(erosion,p.xy).b));
        }
      `+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 nBank=normalize(coastNormal);
        vec3 blend=nBank*nBank;
        float grove=hillside(coastPos*.041,blend);
        float grit=hillside(coastPos*.21,blend);
        float bare=1.-smoothstep(.37,.71,nBank.y+.34*(grove-.5)+.12*(grit-.5));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.157,.159,.134),bare*.84);
        diffuseColor.rgb*=.46+.6*grove+.47*grit;`);
    };
    const water=new T.Mesh(surface(T,low),new T.ShaderMaterial({
      uniforms:{time,mirrorVP:{value:mirrorVP},bank:{value:null},visibleBank:{value:0},
        bedDepth:{value:coast.bed},bedUv:{value:coast.projection},
        waves:{value:waves},moorings:{value:boats.map(([x,z])=>new T.Vector2(x,z))}},
      vertexShader:`
        varying vec3 p;
        uniform float time;
        void main(){
          p=(modelMatrix*vec4(position,1.)).xyz;
          p.y+=.024*sin(dot(p.xz,vec2(.33,.82))-1.22*time)
              +.014*sin(dot(p.xz,vec2(-.91,.36))-1.64*time);
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        varying vec3 p;
        uniform float time,visibleBank;
        uniform sampler2D bank,waves,bedDepth;
        uniform vec4 bedUv;
        uniform mat4 mirrorVP;
        uniform vec2 moorings[${boats.length}];

        float hullDistance(vec2 delta){
          float lengthwise=clamp(abs(delta.y)/${halfLength},0.,1.);
          float width=${halfBeam}*(1.-(delta.y<0.?${bow}:${stern})*pow(lengthwise,${power}));
          vec2 edge=abs(delta)-vec2(width,${halfLength});
          return length(max(edge,vec2(0.)));
        }
        vec2 harbourSlope(vec2 k,float phase){
          float theta=dot(p.xz,k)+phase;
          return cos(theta)*normalize(k)*(1.-smoothstep(.75,3.14,fwidth(theta)));
        }
        void main(){
          vec3 eye=normalize(cameraPosition-p);
          vec2 xz=p.xz;
          // A moving crossing sea. Both sets of wavelets move in metres,
          // independent of the viewport, the moving camera or the frame rate.
          vec4 a=texture2D(waves,xz*.193+time*vec2(.017,-.048));
          vec4 b=texture2D(waves,mat2(.42,.26,-.26,.42)*xz+time*vec2(.032,-.061));
          vec2 slope=.018*harbourSlope(vec2(.33,.82),-1.22*time)
                    +.013*harbourSlope(vec2(-.91,.36),-1.64*time)
                    +.025*harbourSlope(vec2(.76,2.26),-1.81*time+.5*sin(p.x*.64))
                    +.020*harbourSlope(vec2(-3.2,2.91),2.42*time+.53*sin(p.z*.93))
                    +.017*harbourSlope(vec2(1.75,6.6),-2.61*time);
          slope+=.097*(a.rg-.5)+.054*(b.rg-.5);
          vec3 n=normalize(vec3(slope.x,1.,slope.y));
          float facing=clamp(dot(n,eye),0.,1.);
          float quay=max(0.,-116.-p.z);
          vec2 jetty=max(abs(xz+vec2(3.,123.84))-vec2(4.62,8.18),vec2(0.));
          float deck=length(jetty);
          float hull=40.;
          for(int i=0;i<${boats.length};i++)hull=min(hull,hullDistance(xz-moorings[i]));
          float arch=abs(mod(p.x+3.6,7.2)-3.6);
          float stone=max(abs(p.x)-47.4,length(max(vec2(3.04-arch,abs(p.z+149.)-1.),vec2(0.))));
          float slopeDepth=5.*texture2D(bedDepth,xz*bedUv.xy+bedUv.zw).r;
          float edge=min(slopeDepth,min(min(quay,stone),min(hull,deck)));
          float shade=(1.-.43*exp(-1.5*deck))*(1.-.54*exp(-1.8*hull))
                     *(1.-.44*exp(-.8*stone))*(1.-.36*exp(-1.65*quay));

          // Trace a refracted path through the shoal. Warmer bottom scatter
          // fades into blue-green deep water as the optical distance grows.
          vec3 ray=refract(-eye,n,.751);
          float depth=min(.69+3.6*smoothstep(0.,20.,quay)+.38*a.b,slopeDepth);
          float path=depth/max(.1,-ray.y);
          vec2 bed=xz+ray.xz*path;
          vec4 sand=texture2D(waves,.087*bed);
          float caustic=smoothstep(.42,.94,.52*a.a+.48*b.a);
          vec3 bottom=mix(vec3(.22,.247,.139),vec3(.41,.43,.327),sand.b)*(.86+.39*caustic);
          vec3 scatter=mix(vec3(.069,.273,.235),vec3(.026,.155,.17),smoothstep(1.,4.9,path));
          vec3 through=mix(scatter,bottom,exp(-path*vec3(1.29,.70,.83)))*shade;

          // Project the reflected direction into the current mirror camera.
          // Overscan keeps the actual hulls and bridge in view at the edges.
          vec3 reflected=reflect(-eye,n);
          vec3 delta=reflected-reflect(-eye,vec3(0.,1.,0.));
          float range=distance(cameraPosition,p);
          vec4 clip=mirrorVP*vec4(p+delta*range*vec3(.33,.55,.33),1.);
          vec2 uv=.5+.5*clip.xy/max(.001,clip.w);
          vec2 inset=min(uv,1.-uv);
          float weight=visibleBank*smoothstep(0.,.05,min(inset.x,inset.y))*smoothstep(84.,103.,-cameraPosition.z);
          vec3 sky=mix(vec3(.71,.815,.88),vec3(.15,.47,.78),smoothstep(.03,.49,reflected.y));
          vec3 light=mix(sky,texture2D(bank,uv).rgb,weight);
          float fresnel=.025+.94*pow(1.-facing,5.);
          vec3 color=mix(through,light,.11+.81*fresnel);
          vec3 halfSun=normalize(eye+normalize(vec3(-34.,68.,-106.)));
          float sunDot=clamp(dot(n,halfSun),0.,1.);
          float sparkle=.29*pow(sunDot,175.)+1.31*pow(sunDot,1170.);
          color+=sparkle*vec3(1.,.91,.73)*shade;
          // Broken lines of bubbles collect along the piles and boat edges.
          float wash=exp(-edge*8.)*smoothstep(.48,.81,.36*a.b+.28*b.a+.36*b.b);
          color=mix(color,vec3(.75,.87,.82),wash*.65);
          color=mix(color,vec3(.62,.76,.81),1.-exp(-.000045*range*range));
          gl_FragColor=vec4(color,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }));
    water.position.set(0,level,-171.76);
    water.name='Last Day harbour';
    water.onBeforeRender=(renderer,scene,camera)=>{
      const {bank,visibleBank}=water.material.uniforms;
      visibleBank.value=0;
      if(camera.position.z>=-84||camera.position.y<=level)return;
      frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      if(!frustum.intersectsBox(box))return;
      visibleBank.value=1;
      renderer.getDrawingBufferSize(size);
      const scale=Math.min(.85,(low?512:1200)/Math.max(size.x,size.y));
      const w=Math.max(1,Math.floor(size.x*scale)),h=Math.max(1,Math.floor(size.y*scale));
      if(time.value>=lastTime&&time.value-lastTime<1/24&&w===target.width&&h===target.height&&
         lastView.equals(camera.matrixWorld)&&lastLens.equals(camera.projectionMatrix))return;
      lastTime=time.value;lastView.copy(camera.matrixWorld);lastLens.copy(camera.projectionMatrix);
      target.setSize(w,h);
      mirror.matrix.makeScale(1,-1,1).multiply(camera.matrixWorld);
      mirror.matrix.elements[13]+=2*level;
      mirror.matrix.scale(flip);
      mirror.updateMatrixWorld(true);
      mirror.projectionMatrix.copy(camera.projectionMatrix);
      const e=mirror.projectionMatrix.elements;
      e[0]*=.86;e[5]*=.86;
      // Clip submerged parts of the quay and foundations at the reflected near plane.
      plane.normal.set(0,1,0);plane.constant=-level;
      plane.applyMatrix4(mirror.matrixWorldInverse);
      v.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
      q.set((Math.sign(v.x)+e[8])/e[0],(Math.sign(v.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
      v.multiplyScalar(2/v.dot(q));
      e[2]=v.x;e[6]=v.y;e[10]=v.z+1;e[14]=v.w;
      mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
      mirrorVP.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      reflected.dome.position.setFromMatrixPosition(mirror.matrixWorld);
      reflected.train.position.copy(tram.position);
      const previous=renderer.getRenderTarget(),reset=renderer.info.autoReset;
      try{
        renderer.info.autoReset=false;
        renderer.setRenderTarget(target);
        renderer.render(reflected.scene,mirror);
        bank.value=target.texture;
      }finally{
        renderer.setRenderTarget(previous);
        renderer.info.autoReset=reset;
      }
    };
    water.material.addEventListener('dispose',()=>{
      target.dispose();waves.dispose();coast.bed.dispose();reflected.dispose();
    });
    return water;
  }
  window.atlasHarbour=Object.freeze({create,hulls,waveMap,headlands});
})();
