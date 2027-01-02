import {RoadGraph,check} from './graph.js';
import {Construction,line,solveThree} from './construction.js';
import {RoadLab,createLabFixture} from './adapters.js';
import {sampleEdge} from './meshBuilder.js';
export function runConstructionTests(){
 let tests=0;const assert=(ok,msg)=>{tests++;check(ok,msg)};
 function add(g,a,b,kind='line',geometry={},id='existing'){
  g.addNode({id:id+':a',x:a[0],y:a[1]});g.addNode({id:id+':b',x:b[0],y:b[1]});
  return g.addEdge({id,from:id+':a',to:id+':b',kind,geometry,profile:{halfWidth:.4,joinMargin:.25}});
 }
 function rejects(core,shape,preset,pattern,options){
  const before=JSON.stringify(core.graph.snapshot());let error='';
  try{core.draft(shape,preset,options)}catch(e){error=e.message}
  assert(pattern.test(error),'Expected rejection: '+error);
  assert(JSON.stringify(core.graph.snapshot())===before,'Rejected draft mutated graph');
 }
 const g=new RoadGraph(),e=add(g,[10,10],[20,10]),c=new Construction(g);
 const parallel=line([10,10.95],[20,10.95]);
 assert(g.getEdgesInBounds([9.35,10.3,20.65,11.6]).some(x=>x.id===e.id),'Fixture broad-phase overlap');
 const d=c.draft(parallel,'2');assert(d.mesh.indexCount>0,'False positive removed');
 const n=g.edgeCount;assert(c.commit(d).addedEdges===1&&g.edgeCount===n+1,'Parallel commit');
 c.undo();assert(g.edgeCount===n,'Undo restores edge count');
 assert(c.draft(line([10,10.8],[20,10.8]),'2').mesh.indexCount>0,'Exact edge contact allowed');
 rejects(c,line([10,10.7],[20,10.7]),'2',/chồng lấn/);
 rejects(c,line([15,7],[15,13]),'2',/chồng lấn/);
 rejects(c,line([12,10],[18,10]),'2',/chồng lấn/);
 const gd=new RoadGraph();add(gd,[10,10],[20,20]);const cd=new Construction(gd);
 assert(cd.draft(line([10,19],[14,19]),'2').mesh.indexCount>0,'Disjoint diagonals with overlapping bounds');
 const ga=new RoadGraph();add(ga,[28,30],[32,30]);const ca=new Construction(ga);
 const arc=solveThree([25,30],[30,35],[35,30]);assert(ca.draft(arc,'2').mesh.indexCount>0,'Arc interior empty space');
 rejects(ca,solveThree([25,30],[30,30.1],[35,30]),'2',/chồng lấn/);
 const gc=new RoadGraph();add(gc,[25,30],[35,30],'cubic',{controls:[[25,36],[35,36]]});const cc=new Construction(gc);
 assert(cc.draft(line([28,30],[32,30]),'2').mesh.indexCount>0,'Cubic bounding box false positive removed');
 rejects(cc,line([30,33],[30,36]),'2',/chồng lấn/);
 const g2=new RoadGraph(),c2=new Construction(g2);
 rejects(c2,line([.1,1],[2,1]),'2',/Ngoài bản đồ/);
 for(const [i,p] of ['2','2+2','4+4'].entries()){
  const y=15+i*12,shape=solveThree([40,y],[45,y+4],[50,y]),before=g2.edgeCount;
  const draft=c2.draft(shape,p),result=c2.commit(draft);
  assert(result.addedEdges===(p==='2'?1:2),'Preset commits '+p);
  assert(result.dirty.roadChunks.length>0&&g2.edgeCount===before+result.addedEdges,'Local mesh '+p);
 }
 const chain=new Construction(new RoadGraph());
 chain.commit(chain.draft(line([70,70],[73,70]),'2',{chain:true}));
 chain.commit(chain.draft(line([73,70],[73,73]),'2',{chain:true}));
 assert(chain.graph.edgeCount===2,'D-Pad cardinal turn');
 rejects(chain,line([73,73],[73,70]),'2',/quay ngược/,{chain:true});
 chain.undo();assert(chain.graph.edgeCount===1&&chain.tail.point[0]===73&&chain.tail.point[1]===70,'Undo chain');
 for(const p of ['2+2','4+4']){
  const dual=new Construction(new RoadGraph());
  dual.commit(dual.draft(line([70,70],[73,70]),p,{chain:true}));
  dual.commit(dual.draft(line([73,70],[76,70]),p,{chain:true}));
  assert(dual.graph.edgeCount===4,'D-Pad dual straight '+p);
 }
 for(const p of ['2+2','4+4'])for(const sign of [-1,1]){
  const dual=new Construction(new RoadGraph());
  dual.commit(dual.draft(line([70,70],[74,70]),p,{chain:true}));
  const before=JSON.stringify(dual.graph.snapshot()),tail=dual.tail;
  const d=dual.draft(line(tail.point,[74,70+sign*4]),p,{chain:true});
  assert(d.shape.kind==='arc'&&Math.abs(d.shape.to[0]-78)<1e-7&&Math.abs(d.shape.to[1]-(70+sign*4))<1e-7,'Resolved quarter arc '+p);
  dual.commit(d);assert(dual.graph.edgeCount===4,'Dual turn commit '+p);
  for(let i=0;i<2;i++){
   const n=dual.graph.getNode(tail.ends[i]);assert(n.edgeIds.length===2,'Shared seam node');
   const arms=n.edgeIds.map(id=>{const e=dual.graph.getEdge(id),rows=sampleEdge(dual.graph,e),first=e.from===n.id,r=first?rows[0]:rows.at(-1);return [r.tx*(first?1:-1),r.ty*(first?1:-1)]});
   assert(Math.hypot(arms[0][0]+arms[1][0],arms[0][1]+arms[1][1])<1e-7,'G1 seam');
  }
  const q=dual.tail.point;dual.commit(dual.draft(line(q,[q[0],q[1]+sign*4]),p,{chain:true}));
  assert(dual.graph.edgeCount===6,'Continue after turn');
  dual.undo();dual.undo();assert(JSON.stringify(dual.graph.snapshot())===before,'Undo restores entire dual chain state');
  if(p==='4+4')rejects(dual,line(tail.point,[74,70+sign*1.5]),p,/bán kính cua/,{chain:true});
 }
 for(const target of [2000,5000,10000]){
  const f=createLabFixture(target);assert(f.graph.edgeCount===target,'Exact load '+target);
  const core=new Construction(f.graph),d=core.draft(solveThree([102,55],[106,59],[110,55]),'2');
  const r=core.commit(d);assert(r.addedEdges===1&&r.dirty.roadChunks.length<=6,'Local build at '+target);core.undo();assert(f.graph.edgeCount===target,'Load undo '+target);
 }
 const lab=new RoadLab(),core=new Construction(lab.graph),initial=lab.graph.edgeCount;
 for(const [p,y] of [['2',55],['2+2',67],['4+4',79]])core.commit(core.draft(solveThree([102,y],[106,y+4],[110,y]),p));
 core.commit(core.draft(line([103,93],[106,93]),'2',{chain:true}));
 core.commit(core.draft(line([106,93],[106,96]),'2',{chain:true}));
 assert(lab.graph.edgeCount===initial+7,'Full original auto-build fixture');
 return {tests,fixtureEdges:initial,afterBuild:lab.graph.edgeCount};
}
console.log(JSON.stringify(runConstructionTests(),null,2));
