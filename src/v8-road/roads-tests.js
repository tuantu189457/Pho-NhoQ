import assert from 'node:assert/strict';
import {RoadGraph} from './graph.js';
import {Construction,line,solveThree,parallel,freeCurve} from './construction.js';
const g=new RoadGraph(),c=new Construction(g);
const build=(s,p='2',o)=>c.commit(c.draft(s,p,o));
build(freeCurve([10,10],[13,12],[16,8],[19,10]));
assert.equal(g.getEdge('build:0:0').kind,'cubic');c.undo();
assert.throws(()=>freeCurve([10,10],[9,10],[12,10],[13,10]));
build(solveThree([10,20],[15,15],[20,20]));
for(const y of [14,16]){
 const s=parallel(g,[15,y],'2');
 assert.ok(Math.abs(s.to[0]-(y===14?21.06:18.94))<1e-6);
 build(s);c.undo()
}
c.undo();build(line([20,20],[30,20]));
build(parallel(g,[26,21],'2+2'),'2+2');c.undo();c.undo();
assert.equal(g.edgeCount,0);
for(const dy of [4,7,10,-8]){
 build(line([10,20],[30,20]));
 const orig=g.snapshot();
 build(line([15,20-dy],[25,20+dy]),'2',{cross:true});
 assert.equal(g.edgeCount,4);
 assert.equal(g.getNodesInBounds([19,19,21,21])[0].edgeIds.length,4);
 c.undo();assert.deepEqual(g.snapshot(),orig);c.undo()
}
build(line([10,20],[30,20]));
build(line([20,20],[25,25]),'2',{cross:true});assert.equal(g.edgeCount,3);
c.undo();c.undo();
import {sampleEdge} from './meshBuilder.js';
for(const first of ['2+2','4+4']){
 const next=first==='2+2'?'4+4':'2+2';
 build(line([15,15],[20,15]),first,{chain:true});
 const before=g.snapshot();
 assert.throws(()=>build(line([20,15],[22,15]),next,{chain:true}),/Tăng L/);
 build(line([20,15],[24,15]),next,{chain:true});
 for(const id of c.tail.edges){
  const e=g.getEdge(id),rows=sampleEdge(g,e);
  assert.deepEqual([rows[0].section.width,rows.at(-1).section.width],e.profile.transition.map(p=>p.halfWidth));
  assert.equal(Math.abs(rows.at(-1).ty),0)
 }
 build(line([24,15],[28,15]),next,{chain:true});
 c.undo();c.undo();assert.deepEqual(g.snapshot(),before);c.undo()
}
for(const preset of ['2+2','4+4']){
 const y=preset==='2+2'?29.2:28.85;
 build(line([10,30],[26,30]),preset);
 for(const [mode,a,b] of [['split',[16,y],[23,25]],['merge',[13,25],[20,y]],['split',[20,60-y],[14,35]]]){
  const before=g.edgeCount;
  const r=build({...line(a,b),mode});
  const taper=g.snapshot().edges.find(e=>e.profile.flare?.auxiliary);
  const rows=sampleEdge(g,taper);
  if(mode==='merge')rows.reverse();
  assert.equal(rows[0].section.width,taper.profile.halfWidth);
  assert.equal(rows.at(-1).section.width,taper.profile.halfWidth+.32);
  assert.equal(g.edgeCount,before+2);assert.ok(r.chunks.size<10);
  c.undo();assert.equal(g.edgeCount,before)
 }
 c.undo()
}
build(line([10,30],[20,30]),'2+2');
build(line([24,20],[34,20]),'2+2');
assert.throws(()=>build({...line([16,29],[28,19]),mode:'link'}),/cùng chiều/);
c.undo();c.undo()
build(line([10,30],[20,30]),'2+2');
build(line([28,24],[28,14]),'2+2');
build({...line([16,29.2],[27.2,20]),mode:'link'});
assert.equal(g.edgeCount,7);
assert.equal(g.getNodesInBounds([15,19,28,30]).filter(n=>n.edgeIds.length===3).length,2);
c.undo();c.undo();c.undo();assert.equal(g.edgeCount,0);
import {roadAudit} from './roadAudit.js';
import {RoadLab} from './adapters.js';
import {dryBounds} from './geography.js';
const city=new RoadLab(10000,'city',true);
for(const step of city.steps){}
const audit=roadAudit(new Construction(city.graph,b=>!dryBounds(b)),()=>{});
console.log(audit.cases);
assert.equal(audit.passed,6);
// Check lane coordinates on both sides of a chunk cut in the same directed strip.
const painted=build(line([12,18],[21,18]),'4+4');
for(const lod of ['coarse','fine']){
 const seam=[];
 for(const chunk of painted.chunks.values()){
  const marks=[];
  for(const {vertices:v} of chunk[lod].packets.values())
   for(let i=0;i<v.length;i+=4)if(v[i]===16&&v[i+3]>3&&v[i+3]<4)marks.push([v[i+1],v[i+3]]);
  if(marks.length)seam.push(marks.sort())
 }
 assert.equal(seam.length,2);
 assert.deepEqual(seam[0],seam[1])
}
c.undo();
