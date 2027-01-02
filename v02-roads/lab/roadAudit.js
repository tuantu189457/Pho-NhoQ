import {check} from './graph.js';
import {line,freeCurve,parallel,solveThree} from './construction.js';

// Run on the loaded scene after timing. Every case must restore the same live graph.
export function roadAudit(core,apply,capture){
 const g=core.graph,depth=core.history.length,initial=[g.edgeCount,g.nodeCount],tail=core.tail;
 const cases=[];
 function run(name,fn){
  const record={name,chunks:[],ok:false};cases.push(record);
  core.endChain();
  function put(shape,preset='2',options){
   const d=core.draft(shape,preset,options);
   const r=core.commit(d);apply(r);
   record.chunks.push(r.chunks.size);
   check(r.chunks.size<=16&&d.mesh.indexCount>0,'Chunk / preview');
  }
  try{
   fn(put);record.edges=g.edgeCount-initial[0];
   if(capture)record.image=capture(name);
   record.ok=true
  }catch(e){record.error=String(e)}
  finally{
   while(core.history.length>depth)apply(core.undo());
   core.tail=tail;
   check(initial[0]===g.edgeCount&&initial[1]===g.nodeCount,'Undo '+name)
  }
 }
 run('free',put=>{
  put(freeCurve([102,46],[106,43],[113,49],[117,46]));
  put(solveThree([104,50],[109,48],[114,50]));
  put(parallel(g,[109,49],'2'))
 });
 run('junction',put=>{
  put(line([102,47],[117,47]));
  put(line([106,43],[112,51]),'2',{cross:true});
  check(g.getNodesInBounds([108.9,46.9,109.1,47.1])[0]?.edgeIds.length===4,'Nút giao')
 });
 run('lanes',put=>{
  for(const [x,preset] of [[102,'2+2'],[106,'4+4'],[110,'4+4'],[114,'2+2']])
   put(line([x,47],[x+4,47]),preset,{chain:true})
 });
 run('split',put=>{
  put(line([102,49],[117,49]),'4+4');
  put({...line([108,48],[115,43]),mode:'split'})
 });
 run('merge',put=>{
  put(line([102,49],[117,49]),'2+2');
  put({...line([104,43],[112,48]),mode:'merge'})
 });
 run('link',put=>{
  put(line([102,51],[109,51]),'2+2');
  put(line([116,48],[116,42]),'2+2');
  put({...line([106,50.2],[115.2,45]),mode:'link'});
  check(g.edgeCount-initial[0]===7,'Thiếu nhánh')
 });
 return {initial,cases,restored:true,passed:cases.filter(r=>r.ok).length}
}
