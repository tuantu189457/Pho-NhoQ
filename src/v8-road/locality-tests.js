import {RoadGraph,check} from './graph.js';
import {collectDirty,mergeDirty,removeRoadSelection} from './dirty.js';
import {buildChunks,allRoadChunks,sampleEdge} from './meshBuilder.js';
import {LampIndex,chooseLamp} from './streetLights.js';
import {Construction,solveThree} from './construction.js';

export function runLocalityTests(){
 const profile=(kind='dualRoad')=>({halfWidth:.5,joinMargin:.25,asphaltHalfWidth:.19,sidewalkWidth:.26,runId:'r',runKind:kind});
 const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 const cells=Array.from({length:900},(_,i)=>i),results=[];
 const index=g=>{const i=new LampIndex();while(i.row<30)i.indexRow(g);return i};
 const lamps=(g,i,ids)=>{const cache=new WeakMap(),rows=e=>{if(!cache.has(e))cache.set(e,sampleEdge(g,e,'fine'));return cache.get(e)};return ids.map(k=>chooseLamp(i.inputs(k),k%30,Math.floor(k/30),rows,null))};
 function lineGraph(kind='dualRoad'){
  const g=new RoadGraph();
  for(let j=0;j<2;j++){
   for(let i=0;i<=50;i++)g.addNode({id:'n'+j+':'+i,x:2+i*2,y:30+j*2});
   for(let i=0;i<50;i++)g.addEdge({id:'e'+j+':'+i,from:'n'+j+':'+i,to:'n'+j+':'+(i+1),kind:'line',profile:profile(kind)});
  }return g;
 }
 function arcGraph(tracks=1){
  const g=new RoadGraph();
  for(let j=0;j<tracks;j++){
   const r=10+j*2;
   for(let i=0;i<=8;i++){const a=-Math.PI/2+i*Math.PI/8;g.addNode({id:'n'+j+':'+i,x:60+r*Math.cos(a),y:60+r*Math.sin(a)})}
   for(let i=0;i<8;i++)g.addEdge({id:'e'+j+':'+i,from:'n'+j+':'+i,to:'n'+j+':'+(i+1),kind:'arc',geometry:{center:[60,60],sweep:Math.PI/8},profile:profile()});
  }return g;
 }
 function compare(g,resident,i,values,dirty,chunks,label){
  for(const [key,v] of chunks)resident.set(key,v);
  const fresh=RoadGraph.fromSnapshot(g.snapshot()),full=buildChunks(fresh,allRoadChunks(fresh));
  let packets=0;
  for(const key of new Set([...resident.keys(),...full.keys()]))for(const lod of ['coarse','fine']){
   const a=resident.get(key)?.[lod]?.packets||new Map(),b=full.get(key)?.[lod]?.packets||new Map();
   check(a.size===b.size,label+' packet count '+key+' '+lod);
   for(const [id,p] of a){const q=b.get(id);check(q&&equal(p.vertices,q.vertices)&&equal(p.indices,q.indices),label+' packet '+id+' '+key+' '+lod);packets++}
  }
  const affected=i.refresh(g,dirty),updated=lamps(g,i,affected);affected.forEach((id,j)=>values[id]=updated[j]);
  const expected=lamps(fresh,index(fresh),cells);
  check(expected.every((v,j)=>equal(v,values[j])),label+' lamp slots');
  results.push({label,edges:dirty.edgeIds.length,chunks:dirty.roadChunks.length,packets,lampsChecked:900,affectedLampCells:affected.length});
 }
 function scenario(label,g,ids,edit,restore){
  const resident=buildChunks(g,allRoadChunks(g)),i=index(g),values=lamps(g,i,cells);
  for(const [phase,fn] of [['edit',edit],['restore',restore]]){
   const before=collectDirty(g,{edgeIds:ids});fn();
   const dirty=mergeDirty(before,collectDirty(g,{edgeIds:ids}));
   compare(g,resident,i,values,dirty,buildChunks(g,dirty.roadChunks),label+' '+phase);
  }
 }
 function deletion(label,g,ids){
  const edges=ids.map(id=>g.getEdge(id));
  scenario(label,g,ids,()=>removeRoadSelection(g,{edgeIds:ids}),()=>edges.forEach(e=>g.addEdge(e)));
 }
 for(const [label,k] of [['start',0],['middle',25],['end',49]])deletion('dual '+label,lineGraph(),['e0:'+k,'e1:'+k]);
 deletion('single tangent arc',arcGraph(),['e0:3']);
 deletion('dual tangent arc',arcGraph(2),['e0:3','e1:3']);
 for(const [label,k] of [['start',0],['middle',25],['end',49]])deletion('median '+label,lineGraph('medianRail'),['e0:'+k,'e1:'+k]);
 const t=lineGraph('medianRail');t.addNode({id:'branch',x:52,y:25});
 const branch={id:'branchE',from:'n0:25',to:'branch',kind:'line',profile:{halfWidth:.5,joinMargin:.25,asphaltHalfWidth:.19,sidewalkWidth:.26}};
 scenario('median cardinal T',t,['branchE'],()=>t.addEdge(branch),()=>t.removeEdge('branchE'));
 const a=arcGraph(),e=a.getEdge('e0:0');a.removeEdge('e0:1');
 const p=a.getNode(e.from),q=a.getNode(e.to),center=[(p.x+q.x)/2-(q.y-p.y)*1.1,(p.y+q.y)/2+(q.x-p.x)*1.1];
 let sweep=Math.atan2(q.y-center[1],q.x-center[0])-Math.atan2(p.y-center[1],p.x-center[0]);if(sweep>Math.PI)sweep-=2*Math.PI;if(sweep<-Math.PI)sweep+=2*Math.PI;
 scenario('arc curvature',a,[e.id],()=>a.updateEdge(e.id,{geometry:{center,sweep}}),()=>a.updateEdge(e.id,{geometry:e.geometry}));
 for(const preset of ['2','2+2','4+4']){
  const g=new RoadGraph(),c=new Construction(g),resident=new Map(),i=index(g),v=lamps(g,i,cells);
  for(const [phase,r] of [['commit',c.commit(c.draft(solveThree([20,20],[25,25],[30,20]),preset))]])compare(g,resident,i,v,r.dirty,r.chunks,preset+' '+phase);
  const r=c.undo();compare(g,resident,i,v,r.dirty,r.chunks,preset+' undo');
  check(g.edgeCount===0,'undo restores graph');
 }
 const long=lineGraph(),d=collectDirty(long,{edgeIds:['e0:25','e1:25']});
 check(d.edgeIds.length===6&&d.roadChunks.length===4&&d.runIds[0]==='r','100-edge locality contract');
 return {cases:results.length,packets:results.reduce((s,r)=>s+r.packets,0),lampSlots:results.length*900,results};
}
console.log(JSON.stringify(runLocalityTests(),null,2));
