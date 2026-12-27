import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import * as T from '../site/between/vendor/three.core.min.js';

const window={};
runInNewContext(readFileSync(new URL('../site/studio/worlds/understory.js',import.meta.url),'utf8'),{window});
const {leaves,ears,flowers}=window.feUnderstory;
const species=[
  ['blades',()=>leaves(T),8],
  ['rosettes',()=>leaves(T,true),20],
  ['seed heads',()=>ears(T),32],
  ['flowers',()=>flowers(T),36],
];

for(const [name,make,budget] of species){
  test(name+' have consistently wound faces and stable geometry within the instance budget',()=>{
    const geometry=make(),repeat=make();
    const {position,normal,color}=geometry.attributes;
    const indices=geometry.index.array;
    assert.ok(indices.length>0&&indices.length%3===0&&indices.length<=budget*3);
    assert.deepEqual(indices,repeat.index.array);
    for(const attr of [position,normal,color]){
      assert.equal(attr.count,position.count);
      assert.ok(attr.array.every(Number.isFinite));
    }
    assert.deepEqual(position.array,repeat.attributes.position.array);
    const vertex=(i,attr=position)=>new T.Vector3().fromBufferAttribute(attr,i);
    const edges=new Set();
    for(let i=0;i<indices.length;i+=3){
      const [a,b,c]=indices.subarray(i,i+3);
      for(const [u,v] of [[a,b],[b,c],[c,a]]){
        assert.ok(!edges.has(u+','+v),'adjacent triangles must traverse their shared edge in opposite directions');
        edges.add(u+','+v);
      }
      const face=vertex(b).sub(vertex(a)).cross(vertex(c).sub(vertex(a)));
      assert.ok(face.lengthSq()>1e-12,'a collapsed triangle cannot carry the leaf normal');
      const smooth=vertex(a,normal).add(vertex(b,normal)).add(vertex(c,normal));
      assert.ok(face.dot(smooth)>0,'averaged vertex normals must agree with the face');
    }
  });

  test(name+' have a continuous path to soil and retain depth when seen edge-on',()=>{
    const geometry=make(),p=geometry.attributes.position,index=geometry.index.array;
    const neighbours=Array.from({length:p.count},()=>new Set());
    for(let i=0;i<index.length;i+=3){
      const triangle=index.subarray(i,i+3);
      for(const v of triangle)for(const u of triangle)neighbours[v].add(u);
    }
    // Indexed neighbours stay joined under the vertex shader's wind bend.
    // Separate blades may duplicate their root to preserve a sharp crease.
    const connected=new Set();
    for(let i=0;i<p.count;i++)if(p.getY(i)<0)connected.add(i);
    for(const i of connected)for(const j of neighbours[i])connected.add(j);
    assert.equal(connected.size,p.count,'detached petal, seed or leaf');
    const read=i=>new T.Vector3().fromBufferAttribute(p,i);
    const faces=[];
    for(let i=0;i<index.length;i+=3){
      const base=read(index[i]);
      faces.push(read(index[i+1]).sub(base).cross(read(index[i+2]).sub(base)));
    }
    const projected=Array.from({length:24},(_,j)=>{
      const a=j*Math.PI/12,view=new T.Vector3(Math.sin(a),0,Math.cos(a));
      return faces.reduce((sum,n)=>sum+Math.abs(n.dot(view)),0);
    });
    assert.ok(Math.min(...projected)>.25*Math.max(...projected),'side views must retain visible leaf area');
  });
}
