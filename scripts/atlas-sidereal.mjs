import { SHARED_SIGNALS } from '../site/emergence/engine.js';
export const pole = 'vec3('+SHARED_SIGNALS['night.sidereal'].pole.map(v=>v.toFixed(2)).join(',')+')';
export const dust = direction => `float galaxy=dot(${direction},normalize(vec3(.45,.86,.34)));
        float dust=.56+.2*sin(${direction}.x*29.+${direction}.z*41.)+.13*sin(${direction}.x*67.-${direction}.z*93.);`;
export const sidereal = (direction,angle) => `${direction}*cos(${angle})-cross(pole,${direction})*sin(${angle})+pole*dot(pole,${direction})*(1.-cos(${angle}))`;
