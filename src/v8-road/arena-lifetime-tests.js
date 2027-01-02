import {RoadGraph,check} from './graph.js';
import {RoadGpuRenderer} from './gpuRenderer.js';
import {STRIDE,LODS,buildChunks,allRoadChunks} from './meshBuilder.js';
import {RoadLab} from './adapters.js';
import {Construction,line,solveThree} from './construction.js';

function fakeGL(){
 let bound={},vao=null;const buffers=new Set(),draws=[];
 return new Proxy({ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,DYNAMIC_DRAW:3,FLOAT:4,UNSIGNED_INT:5,UNSIGNED_SHORT:6,TRIANGLES:7,createVertexArray:()=>({}),createBuffer:()=>{const b={};buffers.add(b);return b},
 bindVertexArray:x=>{vao=x;if(x)bound[2]=x.ibo},bindBuffer:(t,b)=>{bound[t]=b;if(t===2&&vao)vao.ibo=b},
 bufferData:(t,data)=>{bound[t].data=typeof data==='number'?new Uint8Array(data):new Uint8Array(data.buffer,data.byteOffset,data.byteLength).slice()},
 bufferSubData:(t,at,data)=>bound[t].data.set(new Uint8Array(data.buffer,data.byteOffset,data.byteLength),at),
 deleteBuffer:b=>check(buffers.delete(b),'double deletion'),drawElements:()=>draws.push(vao),buffers,draws,
 getShaderParameter:()=>true,getProgramParameter:()=>true,createProgram:()=>({}),createShader:()=>({}),getUniformLocation:()=>({})},
 {get:(o,k)=>k in o?o[k]:(()=>{})});
}
function makeRenderer(){const gl=fakeGL(),canvas={width:1435,height:466,getContext:()=>gl,addEventListener(){},removeEventListener(){}};return new RoadGpuRenderer(canvas)}
function verify(r,chunks){
 for(const [key,levels] of chunks)for(const lod of LODS){
  const c=r.chunks.get(key),m=c?.mode==='empty'?null:c?.mode==='shared'?c.coarse:c?.[lod],level=levels[lod];
  if(!level.indexCount){check(!m||m.retireAt!=null,'empty active');continue}
  check(m&&m.retireAt==null,'missing active slot');const a=m.arena,ib=new a.Type(m.ibo.data.buffer),vb=new Float32Array(m.vbo.data.buffer);
  check(a.slots.size===level.packets.size,'packet count');
  for(const [id,p] of level.packets){const q=a.slots.get(id);check(q,'missing packet');for(let j=0;j<p.vertices.length;j++)check(vb[q.v*STRIDE+j]===p.vertices[j],'vertex data');for(let j=0;j<p.indices.length;j++)check(ib[q.i+j]===p.indices[j]+q.v,'index data')}
  // Deleted index intervals must be zero, never stale triangles.
  for(const h of a.i.free)for(let j=h.at;j<Math.min(h.at+h.n,a.i.end);j++)check(ib[j]===0,'stale index');
 }
}
function bytes(r){const a=[...r.gl.buffers].reduce((s,b)=>s+b.data.length,0)-r.stats.ghostReservedBytes;check(a===r.resident().uniqueReservedBytes,'buffer byte mismatch');return a}
export function runArenaTests(){
 const lab=new RoadLab(10000,'city',true);for(const _ of lab.steps){}const graph=lab.graph,core=new Construction(graph),r=makeRenderer();
 for(const key of allRoadChunks(graph))r.apply(buildChunks(graph,[key]));
 for(const [p,y] of [['2',55],['2+2',67],['4+4',79]])r.apply(core.commit(core.draft(solveThree([102,y],[106,y+4],[110,y]),p)).chunks);
 for(const [a,b] of [[[103,93],[106,93]],[[106,93],[106,96]]])r.apply(core.commit(core.draft(line(a,b),'2',{chain:true})).chunks);
 const before={...r.stats},initial=bytes(r),counts=[];let peak=initial;
 for(let i=0;i<24;i++){let q;const n=r.stats.arenaRepacks;if(i%2===0){core.endChain();q=core.commit(core.draft(solveThree([102,43],[106,47],[110,43]),['2','2+2','4+4'][i/2%3]))}else q=core.undo();r.apply(q.chunks);verify(r,q.chunks);counts.push(r.stats.arenaRepacks-n);peak=Math.max(peak,bytes(r))}
 const restored=bytes(r),retained=r.resident().retainedReservedBytes;
 const delta=Object.fromEntries(Object.keys(before).map(k=>[k,r.stats[k]-before[k]]));
 check(delta.arenaRepacks<=12&&counts.slice(6).every(n=>n===0),'warm repacks');
 check(delta.staticFullCalls===2*delta.arenaRepacks&&delta.staticUploadBytes<997698,'upload regression');
 // Force the clock deadline on existing slots; exercise the real draw cleanup.
 for(const c of r.chunks.values())for(const k of LODS)if(c[k]?.retireAt!=null)c[k].retireAt=-1;
 r.draw({x:60,y:60,scale:12});const expired=bytes(r);check(r.resident().retainedReservedBytes===0&&expired===restored-retained,'expiry');
 r.dispose();check(r.gl.buffers.size===0&&r.arenaLife.reservedBytes===0,'dispose');
 // Many empty chunks exceed the cap: excess must be released immediately.
 const stress=makeRenderer(),g=new RoadGraph();
 for(let i=0;i<240;i++){const x=(i%12)*8+2,y=Math.floor(i/12)*8+2;g.addNode({id:'a'+i,x,y});g.addNode({id:'b'+i,x:x+4,y});g.addEdge({id:'e'+i,from:'a'+i,to:'b'+i,kind:'line',profile:{halfWidth:.5}})}
 const keys=allRoadChunks(g);stress.apply(buildChunks(g,keys));const heavy=bytes(stress);for(let i=0;i<240;i++)g.removeEdge('e'+i);stress.apply(buildChunks(g,keys));const held=bytes(stress);
 check(heavy>512*1024&&held<heavy&&held<=512*1024&&held===stress.resident().retainedReservedBytes,'retention cap');
 for(const c of stress.chunks.values())for(const k of LODS)if(c[k]?.retireAt!=null)c[k].retireAt=-1;
 stress.draw({x:60,y:60,scale:12});check(bytes(stress)===0&&stress.gl.draws.length===0,'empty cleanup/no stale draws');stress.dispose();check(stress.gl.buffers.size===0,'cleanup');
 return {initial,peak,restored,retained,expired,delta,counts,heavy,held};
}
console.log(JSON.stringify(runArenaTests(),null,2));
