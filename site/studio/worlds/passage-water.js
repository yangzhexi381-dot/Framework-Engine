import {seaLevel} from './coastal-bank.js?v=1';

// Reuse the inlet's slope spectrum and scale on both sides of the crossing.
// All sampling is in metres. No noise, plank UVs or time tied to screen pixels.
export function passageWater(T,{bank,waves,terrain,sunDirection,daylight,time,length}){
  const water=new T.Mesh(new T.PlaneGeometry(260,220),new T.ShaderMaterial({
    defines:terrain?{INLET:1}:{},
    uniforms:{bank:{value:bank.texture},time,waves:{value:waves},
      bed:{value:terrain?.bed},bedUV:{value:terrain?.projection},
      sunDirection:{value:sunDirection},daylight:{value:daylight}},
    vertexShader:`varying vec3 wp;varying vec4 clip;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=clip=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`
      uniform sampler2D bank,waves,bed;
      uniform vec4 bedUV;
      uniform float time,daylight;
      uniform vec3 sunDirection;
      varying vec3 wp;varying vec4 clip;
      vec2 wave(vec2 k,float offset){
        float a=dot(wp.xz,k)+offset;
        return normalize(k)*cos(a)*(1.-smoothstep(.78,3.1,fwidth(a)));
      }
      void main(){
        vec2 xz=wp.xz;
        vec3 eye=normalize(cameraPosition-wp);
        vec4 a=texture2D(waves,xz*.193+time*vec2(.017,-.048));
        vec4 b=texture2D(waves,mat2(.42,.26,-.26,.42)*xz+time*vec2(.032,-.061));
        vec2 slope=.097*(a.rg-.5)+.054*(b.rg-.5)
          +.025*wave(vec2(.76,2.26),-1.81*time+.5*sin(wp.x*.64))
          +.020*wave(vec2(-3.2,2.91),2.42*time+.53*sin(wp.z*.93))
          +.017*wave(vec2(1.75,6.6),-2.61*time);
        vec3 n=normalize(vec3(slope.x,1.,slope.y));
        float facing=clamp(dot(n,eye),0.,1.);
        float distanceToEye=distance(wp,cameraPosition);
        #ifdef INLET
          float depth=5.*texture2D(bed,xz*bedUV.xy+bedUV.zw).r;
          float across=abs(xz.x-1.55*sin(.12083*xz.y));
          float shade=mix(.48,1.,smoothstep(.94,3.82,across));
          vec3 ray=refract(-eye,n,.751);
          float path=depth/max(.1,-ray.y);
          vec2 bottom=xz+ray.xz*path;
          vec4 sand=texture2D(waves,.091*bottom);
          float caustic=smoothstep(.46,.94,.54*a.a+.46*b.a);
          vec3 floorColor=mix(vec3(.147,.126,.084),vec3(.37,.32,.195),sand.b)*(.85+.42*caustic);
          vec3 scatter=mix(vec3(.068,.254,.209),vec3(.026,.155,.17),smoothstep(.5,4.1,path));
          vec3 below=mix(scatter,floorColor,exp(-path*vec3(1.29,.70,.83)))*shade;
          float wash=exp(-depth*6.4)*smoothstep(.37,.78,.45*a.b+.31*b.a+.24*b.b);
        #else
          float shade=mix(.45,1.,smoothstep(.95,3.1,abs(xz.x-.46*sin(.10472*xz.y))));
          vec3 below=vec3(.012,.032,.078)*(.78+.35*a.b)*shade;
          float wash=0.;
        #endif
        // A flat surface projects into the mirror with inverted screen Y.
        // Transform the perturbed ray in the view basis to avoid UV sliding
        // in the wrong direction as the player turns around.
        vec3 r=reflect(-eye,n);
        vec3 delta=r-reflect(-eye,vec3(0.,1.,0.));
        vec2 distortion=(mat3(viewMatrix)*vec3(delta.x,-delta.y,delta.z)).xy;
        vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
        vec2 border=min(uv,1.-uv);
        float margin=smoothstep(0.,.05,min(border.x,border.y));
        vec3 reflection=texture2D(bank,uv+margin*distortion*vec2(.13,-.22)).rgb;
        float fresnel=.025+.94*pow(1.-facing,5.);
        vec3 color=mix(below,reflection,.095+.85*fresnel);
        float highlight=max(0.,dot(n,normalize(eye+sunDirection)));
        float glint=.27*pow(highlight,160.)+1.6*pow(highlight,1030.);
        vec3 light=mix(vec3(.34,.5,.85),vec3(1.,.71,.36),daylight);
        color+=light*glint*daylight*shade;
        color=mix(color,vec3(.78,.85,.74),wash*.64);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  water.rotation.x=-Math.PI/2;water.position.set(0,seaLevel,length*.5);
  return water;
}

// Every change to the eye or projection invalidates the reflection, including
// touch movement. An unchanged pose can reuse the bank while the waves travel.
export function mirrorPass(T,renderer,scene,water,bank,sky,limit){
  const mirror=new T.PerspectiveCamera(),size=new T.Vector2();
  const lastPose=new T.Matrix4(),lastLens=new T.Matrix4();
  let valid=false;
  return camera=>{
    camera.updateMatrixWorld();
    renderer.getDrawingBufferSize(size);
    const scale=Math.min(.88,limit/Math.max(1,size.x,size.y));
    const w=Math.max(1,Math.round(size.x*scale)),h=Math.max(1,Math.round(size.y*scale));
    if(valid&&lastPose.equals(camera.matrixWorld)&&lastLens.equals(camera.projectionMatrix)
       &&bank.width===w&&bank.height===h)return;
    valid=false;
    bank.setSize(w,h);
    mirror.copy(camera);
    mirror.layers.disable(1);
    mirror.position.y=2*water.position.y-camera.position.y;
    mirror.rotation.set(-camera.rotation.x,camera.rotation.y,-camera.rotation.z,'YXZ');
    const saved=renderer.getRenderTarget();
    water.visible=false;
    try{
      sky.position.copy(mirror.position);
      renderer.setRenderTarget(bank);
      renderer.render(scene,mirror);
      lastPose.copy(camera.matrixWorld);lastLens.copy(camera.projectionMatrix);valid=true;
    }finally{
      renderer.setRenderTarget(saved);sky.position.copy(camera.position);water.visible=true;
    }
  };
}

  // Periodic wave slopes. Low and high use identical phases. Mipmaps average
  // unresolved normals, so distant ripples lose contrast instead of sparkling.
  export function waveMap(T,low){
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
