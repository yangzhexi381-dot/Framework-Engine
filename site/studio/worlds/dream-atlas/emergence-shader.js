// WBS submerged projection of the public night.sidereal signal.
window.atlasEmergenceShader=`
    uniform vec4 lakeEcho;
    vec2 starCell(vec2 p){
      return fract(sin(vec2(dot(p,vec2(113.7,271.9)),dot(p,vec2(269.5,173.3))))*43758.5453);
    }
    vec3 echoNight(vec3 dir,vec2 waves){
      vec3 pole=normalize(vec3(.11,.65,-.75));
      vec3 sidereal=dir*cos(lakeEcho.y)-cross(pole,dir)*sin(lakeEcho.y)+pole*dot(pole,dir)*(1.-cos(lakeEcho.y));
      float galaxy=dot(sidereal,normalize(vec3(.45,.86,.34)));
      float dust=.56+.2*sin(sidereal.x*29.+sidereal.z*41.)+.13*sin(sidereal.x*67.-sidereal.z*93.);
      vec2 uv=vec2(atan(sidereal.z,sidereal.x)*.15915494,sidereal.y*.5)*124.;
      uv+=waves*mix(.15,.43,lakeEcho.w);
      vec2 offset=starCell(floor(uv));
      float band=exp(-galaxy*galaxy*85.);
      float d=length(fract(uv)-(.17+.66*offset));
      float point=(1.-smoothstep(.062,.21,d))*step(.89-.16*band,offset.y);
      vec3 tint=mix(vec3(.73,.79,.98),vec3(.41,.61,1.),lakeEcho.z);
      return tint*(.87+.59*offset.x)*point+vec3(.075,.068,.12)*dust*band+vec3(.027,.043,.109);
    }
`;
window.atlasEmergenceWater=`
    if(lakeEcho.x>.001){
      float windowOnWater=(1.-smoothstep(.67,.90,shore))*smoothstep(.011,.078,reflected.y);
      sky=mix(sky,echoNight(reflected,normal.xz*6.),lakeEcho.x*windowOnWater*.91);
    }
`;
window.atlasEmergenceRail=`
    if(lakeEcho.x>.001)
      sky=mix(sky,echoNight(d,vec2(0.)),lakeEcho.x*smoothstep(-.045,.14,d.y));
`;
