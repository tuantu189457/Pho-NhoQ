import {RoadGraph,check} from './graph.js';
import {buildChunks,allRoadChunks,meshTotals} from './meshBuilder.js';
import {streets} from './city.js';
const g=new RoadGraph();for(const _ of streets(g,10000,true)){}
const chunks=buildChunks(g,allRoadChunks(g)),seen=new Set();let raised=0,paint=0;
for(const levels of chunks.values())for(const level of Object.values(levels))for(const p of level.packets.values()){
 if(seen.has(p))continue;seen.add(p);
 for(let i=0;i<p.vertices.length;i+=4){const [x,y,z,mat]=p.vertices.subarray(i,i+4);check([x,y,z,mat].every(Number.isFinite),'nonfinite vertex');check(Number.isInteger(mat)&&mat>=0&&mat<=4,'invalid material');if(mat===4)paint++;if(mat===0&&z>.03)raised++}
 for(const i of p.indices)check(i<p.vertexCount,'index range');
}
check(raised>0&&paint>0,'missing sidewalk or edge paint');
console.log({edges:g.edgeCount,packets:seen.size,raised,paint,mesh:meshTotals(chunks)});
