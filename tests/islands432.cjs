// node tests/islands432.cjs [optional JSON arrays of actual road polygons]
const assert=require('node:assert/strict');
const C=require('../js/clipper.js');
global.window=global;
require('../js/islands432.js');
const api=createIslands432(C);
const box=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
const toPath=r=>r.map(([x,y])=>({X:Math.round(x*1e4),Y:Math.round(y*1e4)}));
function noOverlap(a,b){
  const k=new C.Clipper(),out=[];
  k.AddPath(toPath(a),C.PolyType.ptSubject,true);
  k.AddPath(toPath(b),C.PolyType.ptClip,true);
  k.Execute(C.ClipType.ctIntersection,out);
  assert.equal(out.length,0);
}
function check(roads,n){
  const faces=api.detect(roads,64);
  if(n!==undefined)assert.equal(faces.length,n);
  const all=[];
  for(const f of faces){
    const blocked=[box(f.box[0]+.45,f.box[1]+.45,.95,.95)];
    for(const obstacles of [[],blocked]){
      const layout=api.plan(f,obstacles);
      const rings=layout.items.map(i=>i.ring);
      assert.deepEqual(rings,api.plan(f,obstacles).items.map(i=>i.ring));
      for(const [j,r] of rings.entries()){
        for(const other of [...roads,...obstacles,...rings.slice(0,j)])noOverlap(r,other);
      }
      if(!obstacles.length)all.push(...rings);
    }
  }
  console.log(faces.length,'islands,',all.length,'objects');
}
const edges=[box(0,0,8,1),box(0,0,1,8),[[8,0],[8,1],[1,8],[0,8]]];
check(edges,1);
check(edges.slice(0,2),0);
check([...edges,box(3,0,1,7)],2);
check([...edges,box(2,2,.5,.5)],1);
check([box(0,0,8,1),box(0,7,8,1),box(0,0,1,8),box(7,0,1,8)],0);
for(const file of process.argv.slice(2))check(JSON.parse(require('fs').readFileSync(file)));
