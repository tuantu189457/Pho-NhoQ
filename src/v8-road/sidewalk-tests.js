import {RoadGraph,check} from './graph.js';
import {buildChunks,allRoadChunks,meshTotals,crossSection,junctionPolygons,SIDEWALK_RISE} from './meshBuilder.js';
import {streets} from './city.js';
const profile={halfWidth:.5,asphaltHalfWidth:.19,sidewalkWidth:.26};
check(Math.abs(.5-crossSection(profile).curb-.26)<1e-9,'walk width');
for(const dirs of [[[1,0],[0,1]],[[1,0],[-1,0],[0,1]],[[1,0],[-1,0],[0,1],[0,-1]]]){
 const polys=junctionPolygons({patch:true,node:{x:10,y:10,z:0},arms:dirs.map(([x,y])=>({x,y,edge:{profile}}))});
 const area=polys.reduce((sum,[p])=>sum+Math.abs(p.reduce((v,q,i)=>v+q[0]*p[(i+1)%p.length][1]-q[1]*p[(i+1)%p.length][0],0))/2,0);
 check(Math.abs(area-1)<1e-8,'junction area');
 for(const [poly] of polys)for(const [x,y,z] of poly)check(x>=9.5-1e-8&&x<=10.5+1e-8&&y>=9.5-1e-8&&y<=10.5+1e-8&&z>=0&&z<=SIDEWALK_RISE+1e-8,'junction bounds');
}
const graph=new RoadGraph();for(const _ of streets(graph,10000,true)){}
const chunks=buildChunks(graph,allRoadChunks(graph)),seen=new Set();let marks=0;
for(const levels of chunks.values())for(const level of Object.values(levels))for(const p of level.packets.values()){
 if(seen.has(p))continue;seen.add(p);
 for(let i=0;i<p.vertices.length;i+=4){const v=p.vertices.subarray(i,i+4);check([...v].every(Number.isFinite)&&v[3]>=0&&v[3]<=5,'vertex');if(v[3]===5)marks++}
 for(const i of p.indices)check(i<p.vertexCount,'index range');
}
check(marks>0,'centre marking');console.log({packets:seen.size,marks,mesh:meshTotals(chunks)});
