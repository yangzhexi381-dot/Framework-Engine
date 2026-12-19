// Transparent Night: use the display's pixel density within a bounded GPU budget.
(()=>{
  'use strict';
  const tiers={
    low: {rest:[2,1400000],motion:[1.35,760000]},
    medium: {rest:[2.35,2600000],motion:[1.75,1550000]},
    high: {rest:[2.5,4200000],motion:[2,2500000]},
  };
  function ratio(width,height,dpr,quality,base,moving=false){
    const tier=tiers[quality]??tiers.medium;
    const [limit,pixels]=moving?tier.motion:tier.rest;
    return Math.max(base,Math.min(dpr,limit,Math.sqrt(pixels/(width*height))));
  }
  function create(toggle=window.document?.getElementById("night-uhd")){
    let moving=false,settleAt=0,yaw,pitch;
    return {
      pixelRatio:(w,h,dpr,quality,base)=>toggle?.checked&&window.lastDay?.uhdRatio
        ?window.lastDay.uhdRatio(w,h):ratio(w,h,dpr,quality,base,moving),
      resolutionMotion(player,paused,resize,now=performance.now()){
        const look=yaw!==undefined&&(
          Math.abs(Math.sin((player.yaw-yaw)/2))>.0015||Math.abs(player.pitch-pitch)>.003);
        yaw=player.yaw;
        pitch=player.pitch;
        if(paused)settleAt=0;
        else if(look||Math.hypot(player.vx,player.vz)>.12)settleAt=now+420;
        const active=now<settleAt;
        if(active!==moving){moving=active;if(!toggle?.checked)resize();}
      },
    };
  }
  window.atlasNightResolution=Object.freeze({ratio,create});
})();
