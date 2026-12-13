/* Dream Atlas 003: a coherent sidereal-style rotation, not moving the camera. */
(function () {
  'use strict';
  const axis=Object.freeze([.11,.65,-.75]);
  const period=146; // Dream time, not the Earth's actual sidereal period.
  const centerZ=-21;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{const t=clamp(x);return t*t*(3-2*t)};
  function exposure(stage,progress){
    return stage<3?0:smooth((progress-.17)/.57);
  }
  function advance(angle,dt,amount,reduced=false){
    return reduced?0:(angle+Math.max(0,Math.min(dt,.1))*amount*Math.PI*2/period)%(Math.PI*2);
  }
  function create(THREE,scene,points,sky,quality){
    const pole=new THREE.Vector3(...axis).normalize();
    const center=new THREE.Vector3(0,0,centerZ);
    const spin=new THREE.Quaternion();
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
    const source=points.geometry.attributes.position;
    const tint=points.geometry.attributes.color;
    const coords=[],colors=[];
    const v=new THREE.Vector3(),end=new THREE.Vector3(),trail=new THREE.Quaternion();
    const steps=quality?.particles?5:3;
    // Sparse trails share the pole and follow their actual stars rather than
    // painting an unrelated spiral over the sky.
    for(let i=4;i<source.count;i+=quality?.particles?13:21){
      const brightness=tint.getR(i)+tint.getG(i)+tint.getB(i);
      if(brightness<1.44)continue;
      v.fromBufferAttribute(source,i).sub(center);
      for(let j=0;j<steps;j++){
        for(const [slice,gain] of [[j,1-j/steps],[j+1,1-(j+1)/steps]]){
          trail.setFromAxisAngle(pole,-.019*slice/steps);
          end.copy(v).applyQuaternion(trail);
          coords.push(end.x,end.y,end.z);
          colors.push(tint.getR(i)*gain,tint.getG(i)*gain,tint.getB(i)*gain);
        }
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    const material=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,fog:false,blending:THREE.AdditiveBlending});
    const streaks=new THREE.LineSegments(geo,material);
    streaks.position.copy(center);streaks.visible=false;scene.add(streaks);
    let angle=0,active=false;
    function update(dt,stage,progress){
      const amount=exposure(stage,progress);
      if(!amount&&!active)return; // The opening retains the original sky and star positions.
      active=amount>0;
      angle=active?advance(angle,dt,amount,reduce.matches):0;
      spin.setFromAxisAngle(pole,angle);
      points.quaternion.copy(spin);
      points.position.copy(center).sub(v.copy(center).applyQuaternion(spin));
      sky.uniforms.starAngle.value=angle;
      sky.uniforms.starReveal.value=amount;
      streaks.quaternion.copy(spin);
      streaks.visible=amount>0&&!reduce.matches;
      material.opacity=.29*amount;
    }
    return {update};
  }
  window.atlasNightSky=Object.freeze({create,exposure,advance});
})();
