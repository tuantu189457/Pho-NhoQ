import assert from 'node:assert/strict';
import {RoadGraph} from './graph.js';
import {Construction,line,solveThree} from './construction.js';
const g=new RoadGraph(),core=new Construction(g);
const put=(s,p='2',o)=>core.commit(core.draft(s,p,o));
put(line([20,20],[40,20]),'one');
put(line([27,13],[32,28]),'alley',{cross:true});
assert.equal(g.edgeCount,4);core.undo();
core.edit('build:0:0',[30,24]);assert.equal(g.snapshot().edges[0].kind,'arc');core.undo();
core.edit('build:0:0');assert.equal(g.nodeCount,0);core.undo();core.undo();
put({kind:'ring',from:[30,30],to:[35,30]});
put(line([30,35],[30,45]),'2',{cross:true});
assert.equal(g.edgeCount,5);core.undo();core.undo();
put(solveThree([20,30],[30,20],[40,30]));
put(line([30,14],[30,28]),'2',{cross:true});
assert.equal(g.edgeCount,4);core.undo();core.undo();
const grade=(a,b,l,h)=>({...line(a,b),levels:[l,h]});
put(line([10,30],[40,30]),'2+2');
put(grade([30,10],[30,40],1,1),'2+2');
put({...line([20,29.2],[29.2,20]),mode:'link'});
const ramp=g.snapshot().edges.find(e=>e.profile.roadClass==='ramp');
assert.equal(g.getNode(ramp.to).z,1.4);
core.undo();core.undo();
put(grade([30,10],[30,40],-1,-1));core.undo();
assert.throws(()=>put(grade([30,10],[30,12],0,1)),/dốc/);
core.undo();
for(const l of [-1,1,2,3]){put(grade([20,20],[45,20],0,l));core.undo()}
import {interchange} from './interchange.js';
const joins=interchange(core,()=>{});
assert.equal(joins.length,8);assert.equal(g.edgeCount,20);
for(let i=0;i<8;i++)core.undo();
assert.equal(g.edgeCount,0);
import {cityLots} from './city.js';
import {readFileSync} from 'node:fs';
const catalog=JSON.parse(readFileSync(new URL('atlas/catalog.json',import.meta.url))).catalog;
const base=cityLots(catalog,1000,true);
assert.equal(interchange(new Construction(new RoadGraph(),base.occupied),()=>{},109.5,66).length,8)
import {Lots,encode,decode} from './town.js';
const lots=new Lots(catalog),model=catalog.findIndex(m=>m.type==='house'&&m.w*m.h===1);
put(line([10,20],[30,20]));
const plan=lots.plan(g,'front',[[12,19],[18,22]],model);
assert.equal(plan.lots.length,14);lots.change(plan,()=>{});
assert.throws(()=>lots.plan(g,'place',[[14,19]],model));
assert.throws(()=>lots.plan(g,'place',[[14,20]],model));
const data=encode(g,lots,{x:10,y:5,scale:15},core.serial);
const restored=decode(data,catalog);assert.deepEqual(restored.graph.snapshot(),g.snapshot());
assert.deepEqual(restored.lots.serialize(),lots.serialize());
assert.throws(()=>decode('{}',catalog));
lots.change({...plan,add:false},()=>{});assert.equal(lots.items.size,0);
core.undo();
import {Works} from './works.js';
import {buildChunks,allRoadChunks} from './meshBuilder.js';
const w=g.works=new Works();
for(const [kind,ps] of [['rail',[[21,20],[31,20]]],['station',[[26,20]]],['wire',[[30,25],[30,33]]],['signal',[[21,21]]],['pond',[[17,35],[21,38]]]]){
 const change=w.plan(kind,ps,g,lots),keys=w.apply(change);
 assert.ok([...buildChunks(g,keys).values()].some(c=>c.fine.packets.has('w:'+change.add[0].id)))
}
assert.ok(w.blocked([18,36,19,37]));
w.apply(w.plan('fill',[[17,35],[21,38]],g,lots));
assert.ok(!w.blocked([18,36,19,37]));
const back=decode(encode(g,lots,{x:22,y:22,scale:20},core.serial,{works:w.json()}),catalog);
assert.deepEqual(back.graph.works.json(),w.json());
assert.ok(allRoadChunks(back.graph).length);
const housing=new Lots(catalog);
housing.set({x:110,y:66,m:catalog[model]},true);
assert.throws(()=>w.plan('rail',[[103,65.58],[116,65.58]],g,housing),/chắn tuyến/);
for(const preset of ['2+2','4+4']){
 const ring=solveThree([20,40],[40,20],[60,40]);
 const y=preset==='2+2'?19.2:18.85;
 put(ring,preset);
 for(const [mode,a,b] of [['split',[40,y],[49,13]],['merge',[31,13],[40,y]]]){
  const before=g.edgeCount;
  put({...line(a,b),mode},'2');
  assert.equal(g.edgeCount,before+2);
  const parts=g.snapshot().edges.filter(e=>e.profile.flare);
  assert.equal(parts.length,2);
  assert.ok(Math.abs(parts.reduce((t,e)=>t+e.geometry.sweep,0)-Math.PI)<1e-8);
  core.undo()
 }
 core.undo()
}
