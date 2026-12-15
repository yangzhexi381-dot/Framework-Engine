// Lightbound carriage materials and fixture batches.
(()=>{
  'use strict';
  window.feCraftRail=function(r,scene,{feFilmMask,feFilmQuads,feDreamInstances,feFilmRound}){
    const shadows=[], light=[], upper=[], panels=[], spread=[], metal=[], pockets=[], slips=[], racks=[], bags=[], bagTrim=[], piping=[], nets=[];
    // Curved roof reads as the shell of a carriage, not a rectangular tunnel.
    // A cross-section curtain with longitudinal spacing and vertex colors acts
    // as softly bounced light without creating dozens of dynamic light sources.
    const pos=[],colors=[],idx=[];
    const colorsAt=['#8f8b70','#c8b693','#e2cfac','#e1cba5','#e2cfac','#c8b693','#8f8b70'];
    for(let j=0;j<=7;j++)for(let k=0;k<=24;k++){
      const turn=k/24*Math.PI;
      pos.push(-1.634*Math.cos(turn),2.18+.43*Math.sin(turn),-17.49+j*(34.98/7));
      const c=new r.Color(colorsAt[Math.round(k/4)]);
      c.multiplyScalar(.92+.075*Math.sin(j*1.6+k*.24));colors.push(c.r,c.g,c.b);
      const a=j*25+k;if(j&&k)idx.push(a,a-25,a-26,a,a-26,a-1);
    }
    const shell=new r.BufferGeometry();shell.setAttribute('position',new r.Float32BufferAttribute(pos,3));
    shell.setAttribute('color',new r.Float32BufferAttribute(colors,3));shell.setIndex(idx);shell.computeVertexNormals();
    scene.add(new r.Mesh(shell,new r.MeshStandardMaterial({vertexColors:true,side:r.DoubleSide,roughness:.72})));
    for(const side of [-1,1])for(let j=0;j<12;j++){
      const z=-15.95+j*2.9;
      if(side===1&&(j===4||j===8))continue;
      shadows.push([side*1.04,.042,z,.99,1.17,-Math.PI/2,0,0]);
      // Lower walnut wall panels, inset molding and soft warm upholstery highlights.
      panels.push([side*1.551,.46,z,.035,.44,2.35,0,0,j%2?'#916e4c':'#856345']);
      metal.push([side*1.488,.87,z,.022,.024,2.46,0,0,'#ba965e']);
      upper.push([side*.79,2.501,z,.046,.026,1.98,0,0,'#eac79c']);
      pockets.push([side*1.04,.68,z+.467,1,1,1,0,0,j%3?'#4d6a60':'#5f7260']);
      if((j+side)%4===0)slips.push([side*1.04+.065,.757,z+.485,.207,.139,.007,0,.10,'#c9b390']);
      spread.push([side*.83,.041,z+.28,1.45,1.1,-Math.PI/2,0,side*.21]);
      if(j%3===0)light.push([side*1.48,1.56,z-.34,.012,.47,.052,0,0,'#d9b889']);
    }
    for(const side of [-1,1])for(let j=0;j<12;j++){
      if(side===1&&(j===4||j===8))continue;
      const z=-15.95+j*2.9;
      // Angled supports tie each shelf visibly into the jamb; no aisle protrusions.
      for(const edge of [-.69,.69]){
        racks.push([side*1.31,2.069,z+edge,.36,.026,.037,0,side*.57,'#b99461']);
        racks.push([side*1.486,2.032,z+edge,.038,.19,.055,0,0,'#7d654b']);
      }
      racks.push([side*.928,2.266,z,.022,.052,1.76,0,0,'#b49a68']);
      const x=side*1.04;
      for(const k of [-1,1])piping.push([x+k*.365,.936,z+.442,.017,.52,.022,0,0,'#8da897']);
      piping.push([x,1.17,z+.426,.742,.019,.023,0,0,'#a0b4a2']);
      nets.push([x,.718,z+.507,.46,.19,0,0,0]);
      if((j+(side>0?2:0))%5===1){
        const k=side*1.171,b=z+.21;
        bags.push([k,2.325,b,.37,.203,.57,0,0,j%2?'#aa8054':'#59666e']);
        for(const n of [-1,1])bagTrim.push([k,2.43,b+n*.174,.37,.018,.035,0,0,'#c8a478']);
        bagTrim.push([k,2.456,b,.028,.026,.16,0,0,'#584936']);
      }
    }
    feDreamInstances(r,scene,new r.BoxGeometry(),[...racks,...bagTrim,...piping],0xffffff);
    feDreamInstances(r,scene,feFilmRound(r,1,1,1,.09),bags,0xffffff);
    const netCanvas=document.createElement('canvas');netCanvas.width=256;netCanvas.height=112;
    const ng=netCanvas.getContext('2d');
    ng.strokeStyle='#202f2b';ng.lineWidth=3;
    for(let x=-112;x<360;x+=17){
      ng.beginPath();ng.moveTo(x,0);ng.lineTo(x+112,112);ng.stroke();
      ng.beginPath();ng.moveTo(x,0);ng.lineTo(x-112,112);ng.stroke();
    }
    ng.strokeStyle='#344739';ng.lineWidth=9;ng.strokeRect(1,1,254,110);
    const net=new r.CanvasTexture(netCanvas);net.colorSpace=r.SRGBColorSpace;
    feFilmQuads(r,scene,nets,new r.MeshBasicMaterial({map:net,transparent:true,opacity:.83,depthWrite:false,side:r.DoubleSide}));
    const glowMap=feFilmMask(r);
    const shadow=new r.MeshBasicMaterial({map:glowMap,color:'#201b19',transparent:true,opacity:.57,depthWrite:false});
    const wash=new r.MeshBasicMaterial({map:glowMap,color:'#e7ae69',transparent:true,opacity:.17,depthWrite:false,blending:r.AdditiveBlending});
    feFilmQuads(r,scene,shadows,shadow);
    feFilmQuads(r,scene,spread,wash);
    feDreamInstances(r,scene,new r.BoxGeometry(),[...panels,...metal,...light],0xffffff);
    feDreamInstances(r,scene,feFilmRound(r,.46,.19,.042,.022),pockets,0xffffff);
    feDreamInstances(r,scene,new r.BoxGeometry(),slips,0xffffff);
    const ribbon=feDreamInstances(r,scene,new r.BoxGeometry(),upper,0xffffff);
    ribbon.material.emissive.set('#d7a271');ribbon.material.emissiveIntensity=.52;
  };
})();
