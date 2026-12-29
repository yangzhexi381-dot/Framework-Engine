// Screen-space budget only: do not alter materials, geometry or simulation.
export function motionRatio(rest,width,height,high,explicitUhd,moving) {
  if(!moving||explicitUhd||rest*rest*width*height<300000)return rest;
  return Math.min(rest,Math.max(.65,rest*(high?.80:.86)));
}
export function motionBudget(hold=350) {
  let previous,until=0,moving=false;
  return {
    update(pose,now) {
      if(previous&&(Math.hypot(pose[0]-previous[0],pose[1]-previous[1])>.003||
        Math.abs(Math.sin((pose[2]-previous[2])/2))>.001||
        Math.abs(pose[3]-previous[3])>.002))until=now+hold;
      previous=pose.slice();
      const next=now<until,changed=next!==moving;
      moving=next;
      return changed;
    },
    reset(pose) {previous=pose?.slice();until=0;moving=false;},
    get moving(){return moving;}
  };
}
