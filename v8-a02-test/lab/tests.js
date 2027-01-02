import {RoadGraph,check,intersects} from "../../v8-m31-test/lab/graph.js";
import {collectDirty,mergeDirty,removeRoadSelection} from "./dirty.js";

function makeFixture(empty=false){
 const graph=new RoadGraph(),cells=new Set(),id=(x,y)=>`grid:${x}:${y}`;
 if(!empty){
 for(const y of [12,24,36,48,60,72,84,96])for(let x=10;x<=95;x++)cells.add(id(x,y));
 for(const x of [32,72])for(let y=7;y<=100;y++)cells.add(id(x,y));
 for(const key of cells){const [,x,y]=key.split(":");graph.addNode({id:key,x:+x,y:+y,z:0,source:{kind:"grid",x:+x,y:+y,type:"road"}})}
 for(const key of cells){const [,x,y]=key.split(":");for(const [dx,dy] of [[1,0],[0,1]]){const to=id(+x+dx,+y+dy);if(cells.has(to))graph.addEdge({id:`${key}>${to}`,from:key,to,kind:"line",profile:{halfWidth:.4,joinMargin:.25}})}}
 }
 for(const n of [{id:"arc-start",x:104,y:103},{id:"arc-end",x:108,y:107},{id:"cubic-end",x:114,y:112}])graph.addNode(n);
 graph.addEdge({id:"arc",from:"arc-start",to:"arc-end",kind:"arc",geometry:{center:[104,107],sweep:Math.PI/2},profile:{halfWidth:.5,joinMargin:.2}});
 graph.addEdge({id:"cubic",from:"arc-end",to:"cubic-end",kind:"cubic",geometry:{controls:[[112,107],[114,108]]},profile:{halfWidth:.5,joinMargin:.2}});
 return {graph,roadTiles:cells.size};
}

function runTests(){
 const report=[];let tests=0;const assert=(v,m)=>{tests++;check(v,m)};
 const {graph:g,roadTiles}=makeFixture();assert(roadTiles===860,"fixture tile count");assert(g.nodeCount===863,"nodes");const base=g.snapshot();
 const cases=[["one edge",{edgeIds:["grid:20:12>grid:21:12"]}],["one junction",{nodeIds:["grid:32:48"]}],["10x10",{bounds:[[28,43,37,52]]}],["one arc",{edgeIds:["arc"]}]];
 const queryFaces=b=>intersects(b,[28,43,37,52])?["fixture-face"]:[]; // mock index, not island detection
 for(const [name,edit] of cases){
  const graph=RoadGraph.fromSnapshot(base),remote=graph.getEdge("cubic");const d=removeRoadSelection(graph,{...edit,queryFaces});
  assert(d.removedEdgeIds.length>0,`${name}: removal`);assert(d.chunkIds.length<30,`${name}: locality`);assert(d.edgeIds.length<100,`${name}: bounded dependency`);
  assert(!d.edgeIds.includes("grid:94:96>grid:95:96"),`${name}: unrelated road`);assert(graph.getEdge("grid:94:96>grid:95:96")!==null,`${name}: remote survives`);assert(graph.getEdge("cubic")===remote,`${name}: unrelated edge identity`);
  for(const id of d.removedEdgeIds)assert(!graph.getEdge(id),`${name}: removed`);
  report.push({case:name,removedEdges:d.removedEdgeIds.length,affectedEdges:d.edgeIds.length,affectedNodes:d.nodeIds.length,chunks:d.chunkIds.length,faceIds:d.faceIds});
 }
 const r=new RoadGraph();for(let x=0;x<=24;x++)r.addNode({id:`r${x}`,x,y:5});
 for(let x=0;x<24;x++)r.addEdge({id:`e${x}`,from:`r${x}`,to:`r${x+1}`,kind:"line",profile:{runId:"median",runKind:"medianRail"}});
 const run=removeRoadSelection(r,{edgeIds:["e2"]});assert(run.edgeIds.join(",")==="e1,e2,e3","median mesh seam ring only");assert(run.runIds[0]==="median"&&r.getRunEdges("median").length===23,"run identity and index retained");
 const house=collectDirty(g,{buildings:[{before:{footprint:[10,10,12,13],shadowBounds:[10,10,24,18]},after:{footprint:[11,10,13,13],shadowBounds:[4,2,13,13]}}]});assert(house.roadChunks.length===0,"house not road");assert(house.shadowChunks.includes("3:2")&&house.shadowChunks.includes("0:0"),"old and new shadow");assert(house.faceResolution==="unresolved","no invented faces");
 const before=g.getEdge("arc");assert(g.getEdgesInBounds(before.bounds).some(e=>e.id==="arc"),"arc index");let invalid=false;try{g.updateEdge("arc",{geometry:{center:[0,0],sweep:1}})}catch{invalid=true}assert(invalid&&g.getEdge("arc")===before,"invalid edit atomic");
 const old=collectDirty(g,{edgeIds:["cubic"]}),moved=g.updateEdge("cubic",{geometry:{controls:[[112,107],[114,109]]}});assert(moved.revision===1,"edge revision");assert(RoadGraph.fromSnapshot(g.snapshot()).getEdge("cubic").revision===1,"revision roundtrip");assert(mergeDirty(old,collectDirty(g,{edgeIds:["cubic"]})).edgeIds.includes("cubic"),"old/new coverage");
 assert(Object.isFrozen(moved)&&Object.isFrozen(moved.profile),"immutable reads");
 return {tests,roadTiles,edges:base.edges.length,nodes:base.nodes.length,cases:report,medianRunEdges:run.edgeIds.length,shadowChunks:house.shadowChunks.length};
}

export {makeFixture,runTests};
if(typeof window==='undefined'?process.argv[1]?.endsWith('/tests.js'):location.pathname.endsWith('/test.html'))console.log(JSON.stringify(runTests(),null,2));
