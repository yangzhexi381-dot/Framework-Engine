// Keep world sources usable offline and concentrate the hosted pass on actual scene materials.
export function hostedCoastalArt(html){
  const patch=(before,after)=>{
    if(html.split(before).length!==2)throw Error('Last Summer art hook changed: '+before);
    html=html.replace(before,()=>after);
  };
  // Add the dry scrub and exposed strata to the existing GPU terrain material,
  // only away from pavement and sand, without creating another render pass.
  patch('diffuseColor.rgb*=1.0+(grains-.48)*${st}+(stains-.48)*.22;',`
            diffuseColor.rgb*=1.0+(grains-.48)*\${st}+(stains-.48)*.22;
            vec2 rockUV=surfacePoint.xz+surfacePoint.y*vec2(.21,.36);
            float mineral=texture2D(surfaceNoise,rockUV*.59).g-.5;
            float closeUp=1.-smoothstep(7.,29.,distance(cameraPosition,surfacePoint));
            diffuseColor.rgb*=1.+closeUp*mineral*.18;
            float terrace=smoothstep(3.2,13.,surfacePoint.y)*(1.-step(.6,\${Ot}));
            float seam=surfacePoint.y*1.8+surfacePoint.x*.06+stains*5.;
            float strata=sin(seam);
            // Pale wind-scoured edges on exposed rock, fading below a pixel.
            float ledge=smoothstep(.74,.96,cos(seam*2.+mineral*.7));
            float resolved=1.-smoothstep(.28,1.4,fwidth(seam));
            diffuseColor.rgb+=vec3(.041,.036,.026)*terrace*ledge*resolved;
            float scrub=texture2D(surfaceNoise,surfacePoint.xz*vec2(.055,.16)).r;
            diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.11,.98,.83),terrace*smoothstep(.42,.68,scrub)*.63);
            diffuseColor.rgb*=1.+terrace*(.14*strata*(stains*.85)+.21*(scrub-.56));`);
  // Filter celestial silhouettes at their projected scale. Broaden subpixel
  // stars while keeping their total light proportional to their original area.
  patch('float star=(1.-smoothstep(.025,.13,length(starCenter)))*smoothstep(.966,.998,starGate);',`
    float starScale=clamp(5.*max(fwidth(a),fwidth(b)),1.,3.8);
    float star=(1.-smoothstep(.025,.13,length(starCenter)/starScale))*
      smoothstep(.966,.998,starGate)/(starScale*starScale);`);
  patch('float disk=smoothstep(.999933,.999957,sunDot);',`
    float sunEdge=max(.000012,.5*fwidth(sunDot));
    float disk=smoothstep(.999945-sunEdge,.999945+sunEdge,sunDot);`);
  patch('float moon=smoothstep(.99988,.99992,moonDot)*(1.-smoothstep(.99987,.99992,dot(ray,notch))*.84);',`
    float moonEdge=max(.00002,.5*fwidth(moonDot));
    float shadowDot=dot(ray,notch);
    float shadowEdge=max(.000025,.5*fwidth(shadowDot));
    float moon=smoothstep(.99990-moonEdge,.99990+moonEdge,moonDot)*
      (1.-smoothstep(.999895-shadowEdge,.999895+shadowEdge,shadowDot)*.84);`);
  // Filter the two wave bands separately. Looking along the water a pixel can
  // span several ripples even near the camera, especially on narrow screens.
  patch('float shortWave=(1.-smoothstep(30.,260.,distanceToEye))*(1.+humidity*.54);',`
        float rippleCoverage=1.-smoothstep(.75,3.14,max(fwidth(fineA),fwidth(fineB)));
        float swellCoverage=1.-smoothstep(.8,3.14,max(fwidth(coarseA),fwidth(coarseB)));
        float shortWave=(1.-smoothstep(30.,260.,distanceToEye))*(1.+humidity*.54)*rippleCoverage;`);
  patch('vec3 normal=normalize(vec3(-dx,1.,-dz));',`
        dx*=swellCoverage;
        dz*=swellCoverage;
        vec3 normal=normalize(vec3(-dx,1.,-dz));`);
  patch('(.052*cos(coarseA)+rippleB*.32+rippleA*.08)',
    '(.052*cos(coarseA)*swellCoverage+(rippleB*.32+rippleA*.08)*rippleCoverage)');
  // Shallow, sunlit breakers transmit more of the blue-green light than the
  // troughs. Use the same phase as the moving wave rather than a second clock.
  patch('color=mix(color,skyReflection,fresnel);',`
        float crest=smoothstep(.35,1.12,sin(coarseA)+.46*cos(coarseB))*swellCoverage;
        float backlit=max(0.,dot(-view.xz,sunDir.xz));
        float transmitted=coast*day*(1.-rain)*(.14+.58*backlit*backlit);
        color+=shoalColor*transmitted*(.35+crest);
        color=mix(color,skyReflection,fresnel);`);
  // Broaden the unresolved solar glints while preserving integrated brightness.
  patch('float glints=pow(max(0.,dot(halfSun,normal)),395.)*(.55+rippleA*.75);',`
        float sharpness=mix(92.,395.,rippleCoverage);
        float glints=pow(clamp(dot(halfSun,normal),0.,1.),sharpness)*
          ((sharpness+1.)/396.)*(.55+rippleA*.75*rippleCoverage);`);
  patch('float swash=exp(-pow((shoreDistance-.54-.26*sin(worldTime*1.7+p.x*.11))/.44,2.))*(.19+field*.34);',`
        // Break up the leading edge, and leave a thin, receding foam line
        // behind it. Squaring explicitly is defined on both sides of the crest.
        float front=shoreDistance-.54-.26*sin(worldTime*1.7+p.x*.11)+(field-.5)*.65;
        float swash=exp(-front*front*5.17)*(.19+field*.34);
        float wake=abs(front-.9-shoreDistance*.05+(lace-.5)*.28);
        float foam=(1.-smoothstep(.025,.17,wake))*smoothstep(.28,.7,lace);
        swash+=foam*.38*rippleCoverage;`);

  const wall='d(F,we+ne/2,bt,z,ne,M,tt.wall,0,"solid",!0)';
  patch(wall,`(()=>{${wall};
    // Limewashed elevations are expressed in the same instance batches as their houses.
    if(B>1&&(U%3!==1||H>28)){
      const bay=z*(.23+O(U+11)*.17), bx=F+(U%2?.19:-.19)*z;
      const floor=we+Mt+.18, shade=U%2?0x537877:0xa9674d;
      d(bx,floor,et-.41,bay,.14,.86,w(tt.trim,.90));
      d(bx,floor+.04,et-.41,bay-.08,.034,.78,tt.trim);
      for(let k=0;k<7;k++)d(bx+(k/6-.5)*(bay-.12),floor+.435,et-.815,.039,.68,.037,p,0,"metal");
      d(bx,floor+.79,et-.815,bay,.058,.067,p,0,"metal");
      for(const side of [-1,1])d(bx+side*(bay-.07)*.5,floor+.78,et-.41,.056,.055,.82,p,0,"metal");
      if(U%4!==3){
        const count=9,width=bay+.24;
        for(let k=0;k<count;k++){
          const px=bx+(k/8-.5)*(width-width/count);
          f("box",px,floor+2.4,et-.43,width/count+.008,.045,.96,k%2?shade:0xe6d5ac,0,-.23,"solid",!0);
          d(px,floor+2.248,et-.89,width/count+.008,.13,.032,k%2?shade:0xe6d5ac);
        }
      }
    }
    // The overlook faces the rear of the boulevard: cap the street-side rhythm
    // with a quieter set of shaded sea-facing balconies and planting trays.
    if(B>1&&H<42&&U%3!==2){
      const x=F+(U%2?.13:-.16)*z, rear=et+M, y0=we+Mt+.11, bw=Math.min(3.3,z*.48);
      d(x,y0,rear+.45,bw,.15,.91,w(tt.trim,.89));
      d(x,y0+.69,rear+.906,bw,.062,.053,p,0,"metal");
      for(let j=0;j<7;j++)d(x+(j/6-.5)*(bw-.09),y0+.37,rear+.906,.044,.65,.044,p,0,"metal");
      for(const side of [-1,1]){
        d(x+side*bw*.48,y0+.69,rear+.44,.056,.053,.91,p,0,"metal");
        d(x+side*bw*.19,y0+.46,rear+.857,bw*.31,.22,.23,0xa46b52);
        for(let q=0;q<4;q++)f("round",x+side*bw*.19+(q-1.5)*bw*.065,y0+.62+.028*(q%2),rear+.857,bw*.09,.23,.28,0x64845b);
      }
      if(U%4!==1){
        const width=bw+.21, shade=U%2?0x597b79:0xb87356;
        for(let j=0;j<9;j++){
          const sx=x+(j-4)*width/9;
          f("box",sx,y0+2.05,rear+.43,width/9+.01,.042,.89,j%2?shade:0xe1cbab,0,.225,"solid",!0);
          d(sx,y0+1.905,rear+.865,width/9+.01,.13,.036,j%2?shade:0xe1cbab);
        }
      }
    }
    if(H>30&&Ke>.34){
      // Exposed retaining rubble anchors hillside houses without adding collision.
      const rows=Math.min(5,Math.ceil(Ke/.31));
      for(let j=0;j<rows;j++)for(let k=0;k<10;k++){
        const q=O(U*17+j*23+k*7);
        d(F+(k/9-.5)*(z-.36),we-.41-j*.31,et-.124-(j%2)*.014,z*.095,.285,.135,
          w(0xbcaf95,.79+.26*q));
      }
      d(F,we-.235,et-.123,z+.22,.115,.225,w(tt.trim,.85));
    }
  })()`);
  return html;
}
