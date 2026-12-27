// Transparent Night: use the display's pixel density within a bounded GPU budget.
(()=>{
  'use strict';
  const tiers={low:[2,1400000],medium:[2.35,2600000],high:[2.5,4200000]};
  function ratio(width,height,dpr,quality,base){
    const [limit,pixels]=tiers[quality]??tiers.medium;
    return Math.max(base,Math.min(dpr,limit,Math.sqrt(pixels/(width*height))));
  }
  function create(toggle=window.document?.getElementById("night-uhd")){
    return {
      pixelRatio:(w,h,dpr,quality,base)=>toggle?.checked&&window.lastDay?.uhdRatio
        ?window.lastDay.uhdRatio(w,h):ratio(w,h,dpr,quality,base),
    };
  }
  window.atlasNightResolution=Object.freeze({ratio,create});
})();
