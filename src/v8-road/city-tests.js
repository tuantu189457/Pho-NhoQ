import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {cityLots} from './city.js';
import {RoadLab} from './adapters.js';
import {Construction,line} from './construction.js';
import {allRoadChunks} from './meshBuilder.js';
import packer from './atlasPack.cjs';

const root=new URL('./atlas/',import.meta.url);
const {size,layers,tile,pad,extrude,catalog}=JSON.parse(fs.readFileSync(new URL('catalog.json',root)));
let passed=0;
function test(label,fn){fn();passed++;console.log('ok',passed,label)}
test('High catalog, source dimensions and legacy bank',()=>{
 assert.equal(catalog.length,374);
 assert.equal(new Set(catalog.map(m=>m.type)).size,103);
 assert.equal(new Set(catalog.map(m=>m.type+':'+m.variant)).size,catalog.length);
 assert.equal(catalog.filter(m=>m.type==='house').length,43);
 assert(catalog.some(m=>m.type==='intermediary_bank'&&m.variant===-1));
 for(const m of catalog)assert(m.width*m.height<=m.raw&&m.pw>0&&m.ph>0&&Number.isFinite(m.dx+m.dy+m.rise));
});
test('packer deterministic, overflow rejected',()=>{
 const entries=packer.packRects(catalog).flatMap(p=>p.items);
 assert.deepEqual(entries,catalog);
 assert.throws(()=>packer.packRects([{width:size,height:2}]),/Invalid/);
});
test('trimmed UVs, no overlap including guard bands at mip 2',()=>{
 assert(pad-extrude>=6);
 for(let i=0;i<catalog.length;i++){
  const a=catalog[i];
  assert(a.x>=pad&&a.y>=pad&&a.x+a.width+pad<=size&&a.y+a.height+pad<=size&&a.page<layers);
  for(const b of catalog.slice(0,i))if(a.page===b.page){
   assert(a.x>=b.x+b.width+2*pad||b.x>=a.x+a.width+2*pad||a.y>=b.y+b.height+2*pad||b.y>=a.y+a.height+2*pad);
  }
 }
});
test('two-pixel extrusion including corners and neutral gutters',()=>{
 for(const c of [1,4]){
  const out=new Uint8Array(100*c),src=Uint8Array.from({length:4*c},(_,i)=>i+1);
  packer.blit(out,src,10,{x:4,y:4,width:2,height:2},c);
  for(let y=0;y<10;y++)for(let x=0;x<10;x++)for(let k=0;k<c;k++){
   const expected=x<2||y<2||x>=8||y>=8?0:src[((y>=5?2:0)+(x>=5?1:0))*c+k];
   assert.equal(out[(y*10+x)*c+k],expected);
  }
 }
});
test('R8 mask bytes, 80 MiB ceiling with three levels',()=>{
 let bytes=0;
 for(let i=0;i<layers*4;i++){
  const m=gunzipSync(fs.readFileSync(new URL(i+'.mask',root)));assert.equal(m.length,tile*tile);bytes+=m.length;
  assert(fs.statSync(new URL(i+'.webp',root)).size>0);
 }
 assert.equal(bytes,12*1048576);assert(bytes*5*1.3125<=80*1048576);
});
for(const n of [1000,3000,5000]){
 const {order,occupied}=cityLots(catalog,n);
 test(n+' models, deterministic placement, no street or lot overlap',()=>{
  assert.deepEqual(cityLots(catalog,n).order,order);assert.equal(order.length,n);
  assert.equal(new Set(order.map(a=>a.m)).size,catalog.length);
  const keys=new Set();
  for(const {x,y,m} of order)for(let i=x;i<x+m.w;i++)for(let j=y;j<y+m.h;j++){
   assert(i>1&&j>1&&i<97&&j<115&&i%6!==1&&j%6!==1);
   assert(!keys.has(i+j*120));keys.add(i+j*120);
   assert(occupied([i,j,i,j]));
  }
 });
 test(n+' multi-tile painter order across rear edges',()=>{
  const idx=new Map();
  for(let z=0;z<n;z++){
   const {x,y,m}=order[z];
   for(let i=x;i<x+m.w;i++)for(let j=y;j<y+m.h;j++)idx.set(i+j*120,z);
  }
  for(const [k,z] of idx)for(const d of [1,120])assert((idx.get(k-d)??-1)<=z);
  assert(order.some(({m})=>m.w===2&&m.h===3)&&order.some(({m})=>m.h===2&&m.w===3));
 });
}
for(const n of [872,2000,5000,10000])test('city network '+n+' edges, mesh and local undo',()=>{
 const lab=new RoadLab(n,'city');for(const step of lab.steps)void step;
 assert.equal(lab.graph.edgeCount,n);
 const chunks=allRoadChunks(lab.graph);
 const {occupied,order}=cityLots(catalog,5000);
 const core=new Construction(lab.graph,occupied),{x,y}=order[0];
 assert.throws(()=>core.draft(line([x,y],[x+.3,y]),'2'),/công trình/);
 assert.equal(lab.buildAll().size,chunks.length);
 const r=core.commit(core.draft(line([102,55],[110,55]),'2'));assert(r.chunks.size<=6);
 core.undo();assert.deepEqual(allRoadChunks(lab.graph),chunks);
 assert.equal(lab.graph.edgeCount,n);
});
console.log('M3.0 unit tests passed:',passed);
