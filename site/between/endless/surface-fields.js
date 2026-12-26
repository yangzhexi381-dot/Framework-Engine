// Tileable, neutral material fields. Instance colours still author each scene's
// palette; height and roughness are data, not dark pixels baked into a colour map.
// Sources: Three.js MeshStandardMaterial and Filament's material model.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const wrap = (x, n) => ((x % n) + n) % n;
const fract = x => x - Math.floor(x);
const smooth = (a,b,x) => { const t=clamp((x-a)/(b-a)); return t*t*(3-2*t); };
const mix = (a,b,t) => a+(b-a)*t;
function hash(x,y,seed) {
  let h = Math.imul(x+seed, 374761393) ^ Math.imul(y+23, 668265263);
  h = Math.imul(h ^ (h>>>13),1274126177);
  return ((h^(h>>>16))>>>0)/4294967295;
}
function noise(u,v,nx,ny,seed) {
  const x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y);
  const fx=smooth(0,1,fract(x)),fy=smooth(0,1,fract(y));
  const a=wrap(i,nx),b=wrap(i+1,nx),c=wrap(j,ny),d=wrap(j+1,ny);
  return mix(mix(hash(a,c,seed),hash(b,c,seed),fx),mix(hash(a,d,seed),hash(b,d,seed),fx),fy);
}
export const surfaceTypes=['wood','stone','brick','plaster','velvet','curtain','tile'];
export const relief=Object.freeze({wood:.018,stone:.026,brick:.038,plaster:.009,velvet:.008,curtain:.052,tile:.014});
export function surfaceSample(kind,u,v) {
  u=fract(u);v=fract(v);
  const broad=noise(u,v,4,4,31), mid=noise(u,v,16,16,67),
    fine=noise(u,v,128,128,119);
  let base=.75, height=.5, roughness=.7;
  if(kind==='wood') {
    // Long, warped fibres and growth-ring bands, separate from board joints.
    const warp=noise(u,v,4,12,32);
    const fibre=noise(u,v,8,128,51),grain=.5+.5*Math.sin(2*Math.PI*(48*v+1.4*warp));
    const row=fract(v*8), joint=smooth(.008,.04,Math.min(row,1-row));
    const board=hash(1,Math.floor(v*8),188);
    base=(.70+.12*(board-.5)+.12*(fibre-.5)+.06*(grain-.5)+.06*(broad-.5))*(.52+.48*joint);
    height=(.45+.14*(fibre-.5)+.09*(grain-.5))*joint;
    roughness=mix(.87,.41+.16*(fibre-.5)+.1*(broad-.5),joint);
  } else if(kind==='brick' || kind==='stone' || kind==='tile') {
    const cols=kind==='brick'?12:4,rows=kind==='brick'?24:4;
    const y=v*rows, row=Math.floor(y);
    const x=u*cols+(kind==='brick' && row%2 ? .5:0);
    const col=wrap(Math.floor(x),cols);
    const edgeY=Math.min(fract(y),1-fract(y)),edgeX=Math.min(fract(x),1-fract(x));
    const edge=Math.min(edgeX,edgeY*(cols/rows));
    const irregular=kind==='tile'?0:.008*(mid-.5);
    const face=smooth(.012,.027,edge+irregular);
    const piece=hash(col,row,kind==='brick'?92:74);
    const pore=noise(u,v,84,84,19);
    const detail=kind==='tile'?.035:.105;
    const plate=.73+.11*(piece-.5)+detail*(mid-.5)+.06*(pore-.5);
    base=mix(.37+.035*(fine-.5),plate,face);
    height=mix(.1+.04*(fine-.5),.69+.13*(mid-.5)+.08*(pore-.5),face);
    roughness=mix(.93,(kind==='brick'?.81:kind==='stone'?.68:.35)+.16*(pore-.5)+.07*(broad-.5),face);
  } else if(kind==='plaster') {
    const pores=noise(u,v,64,64,77);
    base=.71+.10*(broad-.5)+.065*(mid-.5)+.035*(fine-.5);
    height=.5+.16*(pores-.5)+.08*(fine-.5);
    roughness=.82+.08*(pores-.5);
  } else if(kind==='velvet'||kind==='curtain') {
    const fibre=noise(u,v,112,128,61);
    const weave=.5+.5*Math.cos(2*Math.PI*128*u)*Math.cos(2*Math.PI*128*v);
    base=.49+.075*(mid-.5)+.046*(fibre-.5);
    height=.5+.11*(weave-.5)+.12*(fibre-.5);
    if(kind==='curtain'){
      // Broad pleats have true relief; preserve the dim, absorptive theatre cloth.
      const fold=.5+.5*Math.sin(2*Math.PI*(8*u+.17*Math.sin(2*Math.PI*3*u)));
      base=.43+.13*fold+.045*(fibre-.5);
      height=.16+.71*fold+.05*(weave-.5);
    }
    roughness=.87+.06*(fibre-.5);
  }
  return {base:clamp(base),height:clamp(height),roughness:clamp(roughness,.045,1)};
}
