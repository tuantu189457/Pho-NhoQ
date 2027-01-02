import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cityLots} from './city.js';
import {RoadLab} from './adapters.js';
import {RoadGraph} from './graph.js';
import {Construction,line,solveThree} from './construction.js';
import {buildChunks,sampleEdge,crossSection,SIDEWALK_RISE} from './meshBuilder.js';
import {lakes,lift,river,wet,dryBounds,peaks,ridge} from './geography.js';
import {landMeshes,vegetation} from './landscapeMesh.js';
import {sceneOrder,refreshPlants} from './landscape.js';
globalThis.window=globalThis;
await import('../../js/landscape433.js');
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));
const {catalog}=read('atlas/catalog.json'),trees=read('land/trees.json');
let passed=0;
function test(name,fn){fn();console.log('ok',++passed,name)}
test('28 guarded High tree crops fit one 1024 sheet',()=>{
 const all=Object.values(trees);
 assert.equal(all.length,28);
 for(const a of all){
  assert.equal(a.page,0);
  assert(a.x>=8&&a.y>=8&&a.x+a.width<=1016&&a.y+a.height<=1016);
  for(const b of all)if(a!==b)assert(a.x+a.width+16<=b.x||b.x+b.width+16<=a.x||a.y+a.height+16<=b.y||b.y+b.height+16<=a.y);
 }
});
test('Water and mountains reject ground construction',()=>{
 for(const [x,y] of [...lakes,...peaks,[river(42),42]])assert(!dryBounds([x-.1,y-.1,x+.1,y+.1]));
 assert(dryBounds([102,42,112,49]));
});
const terrain=landMeshes();
test('Bounded terrain packets, projected chunk extents and colours',()=>{
 let total=0;
 for(const key of ['mountains','water','bridges']){
  const {v,chunks}=terrain[key];total+=v.byteLength;
  const bytes=new Uint8Array(v.buffer);
  let prev=-Infinity,last=0;
  for(const c of chunks){
   assert(c.min>=prev&&c.first===last&&c.end>c.first&&(c.end-c.first)%3===0);
   for(let j=c.first;j<c.end;j++){
    const sy=(v[j*4]+v[j*4+1])*.5-v[j*4+2];
    assert(sy>=c.min-.0001&&sy<=c.max+.0001&&bytes[j*16+15]>0);
   }
   prev=c.min;last=c.end;
  }
  assert.equal(last*4,v.length);
 }
 assert(total+5505024+6285312<16*1048576);
});
test('Valley plants resolve to the original palette at their terrain height',()=>{
 assert(terrain.plants.length>4000);
 for(const p of terrain.plants)assert(trees[p.species+p.variant]&&p.z>=0&&Number.isFinite(p.z));
});
for(const n of [1000,3000,5000])test(n+' lots with all 374 originals, dry roots and stable painter order',()=>{
 const lots=cityLots(catalog,n,true),plants=vegetation(lots.cells,natural433.layout);
 const scene=sceneOrder(lots,plants,terrain.plants,trees);
 assert.equal(new Set(lots.order.map(o=>o.m)).size,374);
 assert.equal(scene.order.length,n+plants.length+terrain.plants.length);
 assert.deepEqual(scene.order.filter(o=>!o.tree),lots.order);
 for(const {x,y,m} of lots.order)for(let i=0;i<m.w;i++)for(let j=0;j<m.h;j++)assert(!wet(x+i,y+j,.7));
 for(const p of plants){
  const x=Math.round(p.gx),y=Math.round(p.gy);
  assert(!wet(x,y,.48)&&!ridge(x,y,peaks)&&!lots.cells[y*120+x]);
 }
 assert(plants.length>500&&scene.index.size>100);
 assert(scene.landscape.treeInstanceBytes+14941728<=16*1048576);
});
test('Trees behind and in front of a multi-tile house',()=>{
 const lot={x:7,y:7,m:{w:2,h:3}},pine={species:'pine',variant:0,s:1};
 const {order}=sceneOrder({order:[lot]},[{...pine,gx:8,gy:10},{...pine,gx:6,gy:8}],[],trees);
 assert.equal(order[1],lot);
 assert.equal(order[0].x,6);
});
test('Chunk seam, bridge height retained on both LODs',()=>{
 const g=new RoadGraph();
 g.addNode({id:'a',x:7,y:9,z:0});g.addNode({id:'b',x:9,y:9,z:.96});
 const e=g.addEdge({id:'r',kind:'line',from:'a',to:'b',profile:{halfWidth:.4,bridge:true}});
 assert.equal(sampleEdge(g,e).at(-1).z,.96);
 for(const pair of buildChunks(g,['0:1','1:1']).values())for(const lod of ['fine','coarse']){
  const v=pair[lod].packets.get('e:r').vertices;let seam=0;
  for(let i=0;i<v.length;i+=4)if(v[i]===8){const s=crossSection(e.profile),r=Math.abs(v[i+1]-9),rise=SIDEWALK_RISE*Math.min(1,Math.max(0,(r-s.gutter)/(s.curb-s.gutter)));assert(Math.abs(v[i+2]-.48-rise)<1e-5);seam++}
  assert(seam);
 }
});
test('Dirty chunks hide roots once and undo restores across seam',()=>{
 const g=new RoadGraph(),core=new Construction(g);
 const plant={gx:8.01,gy:8.9,s:1,radius:.27,species:'pine',variant:0};
 const {index}=sceneOrder({order:[]},[plant,{...plant,gx:42}],[],trees);
 assert.equal(index.get('0:1')[0],index.get('1:1')[0]);
 const writes=[],apply=r=>refreshPlants(index,r.chunks.keys(),g,(i,v)=>writes.push([i,v]));
 const edit=core.commit(core.draft(line([7.4,6],[7.4,11]),'2'));
 apply(edit);apply(edit);apply(core.undo());
 assert.deepEqual(writes,[[0,false],[0,true]]);
});
test('10k network, 20 elevated river spans, three deck levels, local restore',()=>{
 const lab=new RoadLab(10000,'city',true);
 for(const step of lab.steps){}
 const g=lab.graph,levels=new Set();
 for(let j=0;j<20;j++){
  const p=g.getNode('c7:'+j);
  assert.equal(p.z,lift(p.y));assert.equal(p.edgeIds.length,2);levels.add(p.z);
  for(const id of p.edgeIds)assert(g.getEdge(id).profile.bridge);
 }
 assert.equal(levels.size,3);assert.equal(g.edgeCount,10000);
 const core=new Construction(g,b=>!dryBounds(b));
 for(const preset of ['2','2+2','4+4']){
  const r=core.commit(core.draft(solveThree([102,43],[106,47],[110,43]),preset));
  assert(r.chunks.size<=8);core.undo();assert.equal(g.edgeCount,10000);
 }
});
console.log({passed});
