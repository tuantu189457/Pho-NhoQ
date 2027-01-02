import {RoadGraph,check} from './graph.js';
import {Construction,line,solveThree} from './construction.js';
import {buildChunks,allRoadChunks} from './meshBuilder.js';
export function runTransactionTests(){
 let tests=0;const assert=(v,m)=>{tests++;check(v,m)},snap=g=>JSON.stringify(g.snapshot());
 const g=new RoadGraph(),c=new Construction(g);const state=()=>JSON.stringify([snap(g),c.serial,c.history,c.tail]);
 const fail=(fn,re)=>{let e;try{fn()}catch(x){e=x}assert(e&&re.test(e.message),'Expected rejection '+e)};
 c.commit(c.draft(line([20,20],[24,20]),'2',{chain:true}));
 const before=state(),existing=g.getEdge(c.tail.edges[0]),tip=c.tail.point;
 const bad=c.draft(line(tip,[21,20.1]),'2',{chain:true});
 fail(()=>c.commit(bad),/Góc giao quá hẹp/);
 assert(state()===before&&g.getEdge(existing.id)===existing,'Rejected commit leaves graph/history/tail intact');
 const end=c.tail.ends[0];g.addNode({id:'foreign',x:24,y:24});g.addEdge({id:'foreignEdge',from:end,to:'foreign',kind:'line'});
 const foreignState=state();fail(()=>c.undo(),/unrelated edges/);assert(state()===foreignState,'Rejected undo preserves external edge and history');g.removeEdge('foreignEdge');g.removeNode('foreign');
 const stable=state();let viewEdge;
 fail(()=>g.transact({removeEdges:[existing.id]},view=>{viewEdge=view.getEdge(existing.id);throw Error('injected mesh failure')}),/injected mesh failure/);
 assert(viewEdge===null&&state()===stable&&g.getEdge(existing.id)===existing,'Failed preparation leaves live graph untouched');
 fail(()=>g.transact({nodes:[{id:'staged',x:50,y:50}]},()=>g.addNode({id:'illegal',x:1,y:1})),/preparation in progress/);
 assert(state()===stable&&!g.getNode('staged')&&!g.getNode('illegal'),'Preparation cannot mutate live graph');
 g.addNode({id:'j',x:22,y:23});g.addNode({id:'a',x:22,y:25});g.addNode({id:'b',x:22.1,y:23});
 g.addEdge({id:'ja',from:'j',to:'a',kind:'line',profile:{halfWidth:.4}});g.addEdge({id:'jb',from:'j',to:'b',kind:'line',profile:{halfWidth:.6}});
 const beforeUndo=state();fail(()=>c.undo(),/Edge too short/);assert(state()===beforeUndo,'Mesh failure during undo leaves graph/history intact');
 g.removeNode('j');g.removeNode('a');g.removeNode('b');c.undo();assert(g.edgeCount===0&&g.nodeCount===0&&c.history.length===0,'Valid undo after failure');
 const m=new RoadGraph(),b=new Construction(m),resident=new Map();
 function apply(r){for(const [k,v] of r.chunks)resident.set(k,v);const fresh=RoadGraph.fromSnapshot(m.snapshot()),full=buildChunks(fresh,allRoadChunks(fresh));for(const k of new Set([...resident.keys(),...full.keys()]))for(const lod of ['coarse','fine']){const a=resident.get(k)?.[lod]?.packets||new Map(),z=full.get(k)?.[lod]?.packets||new Map();assert(a.size===z.size,'packet count');for(const [id,p] of a){const q=z.get(id);assert(q&&p.vertices.length===q.vertices.length&&p.indices.length===q.indices.length&&p.vertices.every((v,i)=>v===q.vertices[i])&&p.indices.every((v,i)=>v===q.indices[i]),'exact packet '+id)}}}
 for(const preset of ['2','2+2','4+4']){apply(b.commit(b.draft(solveThree([30,30],[34,34],[38,30]),preset)));apply(b.undo())}
 let staged;const r=m.transact({nodes:[{id:'a',x:1,y:1},{id:'b',x:2,y:1}],edges:[{id:'e',from:'a',to:'b',kind:'line'}]},view=>{staged=view.getEdge('e');return view.getNode('a').edgeIds[0]});
 assert(r==='e'&&m.getEdge('e')===staged,'Published edge identity matches staged mesh identity');
 return {tests};
}
console.log(JSON.stringify(runTransactionTests()));
