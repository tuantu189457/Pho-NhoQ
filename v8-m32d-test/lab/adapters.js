import {streetTiles,streets} from '../../v8-m31-test/lab/city.js';
import {check} from '../../v8-m31-test/lab/graph.js';
import {collectDirty,mergeDirty,removeRoadSelection} from '../../v8-m31-test/lab/dirty.js';
import {makeFixture} from '../../v8-m31-test/lab/tests.js';
import {buildChunks,buildGhost,allRoadChunks} from './meshBuilder.js';
export function preserveLegacyRoad(record){check(record&&typeof record==='object','Invalid legacy record');return JSON.parse(JSON.stringify(record))}
export function makeRoadAdapter(graph){return Object.freeze({
 getEdge:id=>graph.getEdge(id),getNode:id=>graph.getNode(id),getEdgesInBounds:b=>graph.getEdgesInBounds(b),
 getNearestCurb(){throw Error('Curb adapter deferred to M2')},getTrafficRoutes(){throw Error('Traffic adapter deferred to M3')},getMetroSupports(){throw Error('Metro adapter deferred to M3')},getShadowBounds(){throw Error('Shadow adapter deferred to M3')},importLegacy(){throw Error('Production migration deferred pending parity')}
})}
export function createLabFixture(target=872,layout='parallel',scenic=false){
 check([872,2000,5000,10000].includes(target)&&['parallel','grid','city'].includes(layout),'Unsupported fixture size/layout');
 const {graph,roadTiles}=makeFixture(layout==='city');
 // Keep a tangent connection at the arc/cubic join.
 graph.updateEdge('cubic',{geometry:{controls:[[108,110],[114,109]]}});
 const cx=105,cy=35,r=3,points=[[cx+r,cy],[cx,cy+r],[cx-r,cy],[cx,cy-r]];
 points.forEach(([x,y],i)=>graph.addNode({id:'round:'+i,x,y,z:0,source:preserveLegacyRoad({type:'roundabout'})}));
 for(let i=0;i<4;i++)graph.addEdge({id:'round-edge:'+i,from:'round:'+i,to:'round:'+((i+1)%4),kind:'arc',geometry:{center:[cx,cy],sweep:Math.PI/2},profile:{halfWidth:.5,joinMargin:.25,roadClass:'roundabout',roundabout:true},source:preserveLegacyRoad({type:'roundabout'})});
 if(layout==='city')return {graph,roadTiles:streetTiles-(scenic?95:0),steps:streets(graph,target,scenic)};
 if(target===872&&layout==='parallel')return {graph,roadTiles,roundabout:'closed ring; approaches deferred'};
 // Dense parallel, non-overlapping unit edges on the left; preserve the right-hand test plot.
 for(const n of graph.snapshot().nodes)if(n.id.startsWith('grid:'))graph.removeNode(n.id);
 let tiles=0;
 if(layout==='grid'){
  const profile={halfWidth:.4,joinMargin:.25};
  for(let cy=8;cy<=104;cy+=8)for(const cx of [91,97]){
   const r=2,ps=[[cx+r,cy],[cx,cy+r],[cx-r,cy],[cx,cy-r]],tag='load-ring:'+cx+':'+cy+':';
   for(let i=0;i<4;i++){graph.addNode({id:tag+i,x:ps[i][0],y:ps[i][1]});tiles++}
   for(let i=0;i<4;i++)graph.addEdge({id:tag+'e'+i,from:tag+i,to:tag+((i+1)%4),kind:'arc',geometry:{center:[cx,cy],sweep:Math.PI/2},profile});
  }
  const step=target<=2000?3:target<=5000?2:1;
  const id=(x,y)=>'gridload:'+x+':'+y;
  for(let y=2;y<=117&&graph.edgeCount<target;y+=step)for(let x=2;x<=88&&graph.edgeCount<target;x+=step){
   graph.addNode({id:id(x,y),x,y});tiles++;
   for(const [px,py] of [[x-step,y],[x,y-step]])if(graph.edgeCount<target&&graph.getNode(id(px,py)))graph.addEdge({id:id(px,py)+'>'+id(x,y),from:id(px,py),to:id(x,y),kind:'line',profile});
  }
  check(graph.edgeCount===target,'Grid fixture capacity exceeded');return {graph,roadTiles:tiles,roundabout:'closed rings; approaches deferred'};
 }
 for(let y=2;y<=117&&graph.edgeCount<target;y++){
  let prev=null;
  for(let x=2;x<=98&&graph.edgeCount<target;x++){
   const id='load:'+x+':'+y;graph.addNode({id,x,y,z:0});tiles++;
   if(prev)graph.addEdge({id:prev+'>'+id,from:prev,to:id,kind:'line',profile:{halfWidth:.4,joinMargin:.25}});
   prev=id;
  }
 }
 check(graph.edgeCount===target,'Fixture capacity exceeded');
 return {graph,roadTiles:tiles,roundabout:'closed ring; approaches deferred'};
}
export const EDITS=Object.freeze({edge:{edgeIds:['grid:20:12>grid:21:12']},junction:{nodeIds:['grid:32:48']},area:{bounds:[[68,67,77,76]]}});
export class RoadLab{
 constructor(target=872,layout='parallel',scenic=false){const f=createLabFixture(target,layout,scenic);this.steps=f.steps;this.graph=f.graph;this.roadTiles=f.roadTiles;this.adapter=makeRoadAdapter(this.graph)}
 buildAll(){return buildChunks(this.graph,allRoadChunks(this.graph))}
 remove(kind){check(EDITS[kind],'Unknown edit');const start=performance.now(),dirty=removeRoadSelection(this.graph,EDITS[kind]),dirtyMs=performance.now()-start,t=performance.now(),chunks=buildChunks(this.graph,dirty.roadChunks);return {dirty,chunks,dirtyMs,meshMs:performance.now()-t}}
 ghostEdge(x,y){const old=this.graph.getEdge('cubic');check(old,'Curve missing');return {...old,geometry:{controls:[old.geometry.controls[0].slice(),[Math.max(111,Math.min(115,x)),Math.max(108,Math.min(110.5,y))]]}}}
 preview(x,y){const edge=this.ghostEdge(x,y);return {edge,mesh:buildGhost(this.graph,edge)}}
 commitGhost(edge){
  check(edge.id==='cubic','Unexpected ghost');buildGhost(this.graph,edge);
  const t=performance.now(),before=collectDirty(this.graph,{edgeIds:[edge.id]}),old=this.graph.getEdge(edge.id);
  this.graph.updateEdge(edge.id,{geometry:edge.geometry});
  try{const dirty=mergeDirty(before,collectDirty(this.graph,{edgeIds:[edge.id]})),dirtyMs=performance.now()-t,u=performance.now(),chunks=buildChunks(this.graph,dirty.roadChunks);return {dirty,chunks,dirtyMs,meshMs:performance.now()-u}}
  catch(e){this.graph.updateEdge(edge.id,{geometry:old.geometry});throw e}
 }
}
