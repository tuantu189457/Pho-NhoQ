import {frontageRoute,frontageSamples} from './lotRoute.js';
import {Works} from './works.js';
import {RoadGraph,check,chunkKeys} from './graph.js';
import {sampleEdge,buildChunks,allRoadChunks} from './meshBuilder.js';
import {dryBounds} from './geography.js';
const key=(x,y)=>x+120*y;
const rect=({x,y,m})=>[x-.5,y-.5,x+m.w-.5,y+m.h-.5];
function cells(lot,fn){
 for(let j=lot.y;j<lot.y+lot.m.h;j++)for(let i=lot.x;i<lot.x+lot.m.w;i++)fn(key(i,j))
}
export class Lots{
 constructor(catalog){
  this.catalog=catalog;this.items=new Map();this.grid=new Map();
 }
 occupied=([a,b,c,d])=>{
  for(let y=Math.max(0,Math.floor(b+.5));y<=Math.min(119,Math.floor(d+.5));y++)
   for(let x=Math.max(0,Math.floor(a+.5));x<=Math.min(119,Math.floor(c+.5));x++)
    if(this.grid.has(key(x,y)))return true;
  return false
 }
 set(lot,on){
  if(on)this.items.set(key(lot.x,lot.y),lot);else this.items.delete(key(lot.x,lot.y));
  cells(lot,id=>{if(on)this.grid.set(id,lot);else this.grid.delete(id)})
 }
 seed(order){
  order.forEach(({x,y,m,tree},i)=>{if(!tree)this.set({x,y,m,i},true)})
 }
 plan(graph,mode,points,index,blocked=()=>false,{preview=false,mixed=false}={}){
  const [[x,y],[x2,y2]=[x,y]]=points.map(p=>p.map(Math.round));
  const group=[],bad=[],taken=new Set(),seen=new Set(),samples=new Map(),result={lots:group,bad,add:mode!=='bulldoze',route:[],hint:''};
  const finish=()=>{if(!preview)check(group.length,result.hint||'Không có lô trống phù hợp');return result};
  if(mode==='bulldoze'){const lot=this.grid.get(key(x,y));if(lot)group.push(lot);else bad.push({x,y,m:{w:1,h:1}});result.hint=lot?'':'Chạm vào chân công trình';return finish()}
  const base=this.catalog[index];check(base,'Chưa chọn mẫu');
  const variants=mixed&&!base.planted?this.catalog.filter(m=>m.type===base.type&&m.w===base.w&&m.h===base.h&&m.rot===base.rot):[base];
  const model=(x,y)=>{let h=Math.imul(x,73856093)^Math.imul(y,19349663);h=Math.imul(h^(h>>>16),0x45d9f3b);return variants[((h^(h>>>16))>>>0)%variants.length]??base};
  const test=(l,front)=>{
   const {x,y,m}=l,box=rect(l);
   if(x<1||y<1||x+m.w>120||y+m.h>120||this.occupied(box)||!dryBounds(box)||blocked(box))return false;
   let busy=false;cells(l,id=>{if(taken.has(id))busy=true});if(busy)return false;
   let near=false;const [a,b,c,d]=box;
   for(const e of graph.getEdgesInBounds([a-1,b-1,c+1,d+1])){
    if(e.profile.tunnel)continue;
    let rows=samples.get(e);if(!rows){rows=sampleEdge(graph,e);samples.set(e,rows)}
    for(let j=1;j<rows.length;j++){const u=rows[j-1],v=rows[j],n=Math.max(1,Math.ceil(Math.hypot(v.x-u.x,v.y-u.y)*8));
     for(let k=0;k<=n;k++){const f=k/n,X=u.x+(v.x-u.x)*f,Y=u.y+(v.y-u.y)*f,clearance=Math.hypot(Math.max(a-X,0,X-c),Math.max(b-Y,0,Y-d))-e.profile.halfWidth;
      if(clearance<-.0001)return false;if(clearance<.85&&u.z===0&&v.z===0)near=true}
    }
   }return !front||near
  };
  const add=(l,front=false,mark=true)=>{
   const id=l.x+':'+l.y+':'+l.m.w+':'+l.m.h;if(seen.has(id))return false;seen.add(id);
   if(!test(l,front)){if(mark)bad.push(l);return false}cells(l,id=>taken.add(id));group.push(l);return true
  };
  if(mode==='place'||(mode==='area'&&points.length===1))add({x,y,m:base});
  else if(mode==='front'){
   const r=frontageRoute(graph,points[0],points.at(-1));
   if(!r){result.hint='Kéo dọc cùng một tuyến đường';bad.push({x,y,m:base});return finish()}
   result.route=r.route;
   for(const q of frontageSamples(r)){
    let m=model(Math.round(q.x),Math.round(q.y));const desired=Math.abs(q.nx)>Math.abs(q.ny)?1:0;
    const rotated=this.catalog.find(v=>v.type===m.type&&v.variant===m.variant&&v.rot===desired&&v.w===m.h&&v.h===m.w);if(m.rot!==desired&&rotated)m=rotated;
    const offset=q.w+(Math.abs(q.nx)*m.w+Math.abs(q.ny)*m.h)/2;let first=null,ok=false;
    for(const gap of [.15,.4,.65]){const l={x:Math.round(q.x+q.nx*(offset+gap)-(m.w-1)/2),y:Math.round(q.y+q.ny*(offset+gap)-(m.h-1)/2),m};first??=l;if(add(l,true,false)){ok=true;break}}
    if(!ok&&first&&!bad.some(v=>v.x===first.x&&v.y===first.y))bad.push(first)
   }
   result.bad=bad.filter(l=>{let overlap=false;cells(l,id=>{if(taken.has(id))overlap=true});return !overlap});
  }else{
   const X=Math.max(x,x2),Y=Math.max(y,y2),loX=Math.min(x,x2),loY=Math.min(y,y2);
   check((X-loX+1)*(Y-loY+1)<=1600,'Mỗi lượt tối đa 1.600 ô');
   for(let j=loY;j+base.h-1<=Y;j+=base.h)for(let i=loX;i+base.w-1<=X;i+=base.w)add({x:i,y:j,m:model(i,j)});
   if(!group.length&&!bad.length)bad.push({x:loX,y:loY,m:base})
  }return finish()
 }
 change(plan,upload){
  const keys=new Set();
  for(const l of plan.lots){
   this.set(l,plan.add);upload(l,plan.add);
   for(const k of chunkKeys(rect(l),8))keys.add(k)
  }
  return [...keys]
 }
 serialize(){return [...this.items.values()].map(l=>[l.x,l.y,this.catalog.indexOf(l.m)])}
 static restore(data,catalog){
  check(Array.isArray(data)&&data.length<=14400,'Số lô sai');
  const lots=new Lots(catalog);
  for(const row of data){
   check(Array.isArray(row)&&row.length===3&&row.every(Number.isInteger),'Lô không hợp lệ');
   const [x,y,i]=row,m=catalog[i];
   check(m&&x>=0&&y>=0&&x+m.w<=120&&y+m.h<=120,'Mẫu hoặc vị trí không hợp lệ');
   const l={x,y,m};cells(l,id=>check(!lots.grid.has(id),'Trùng lô'));lots.set(l,true)
  }
  return lots
 }
}
export function encode(graph,lots,camera,serial,extras={}){
 return JSON.stringify({format:'PhoNhoV8',schema:1,roads:graph.snapshot(),lots:lots.serialize(),camera,serial,extras})
}
export function decode(raw,catalog){
 check(typeof raw==='string'&&raw.length<=32000000,'Tệp quá lớn');
 const data=JSON.parse(raw),{camera,serial,roads}=data;
 check(data.format==='PhoNhoV8'&&data.schema===1&&roads.chunkSize===8,'Chỉ đọc save thành phố V8');
 check(Number.isSafeInteger(serial)&&serial>=0&&[camera.x,camera.y,camera.scale].every(Number.isFinite)&&camera.scale>0,'Thông số sai');
 check(roads.nodes.length<=60000&&roads.edges.length<=40000,'Quá nhiều đoạn');
 let next=serial;
 for(const n of roads.nodes)check(n.x>=0&&n.y>=0&&n.x<=120&&n.y<=120&&Math.abs(n.z)<=5,'Nút ngoài bản đồ');
 for(const e of roads.edges){
  check(e.profile.halfWidth>0&&e.profile.halfWidth<=3&&e.profile.joinMargin>=0&&e.profile.joinMargin<=3,'Độ rộng sai');
  const match=/^build:(\d+):/.exec(e.id);
  if(match)next=Math.max(next,Number(match[1])+1);
  const pts=e.geometry?.controls??[];
  check(pts.length<=2&&pts.every(p=>p.every(v=>Math.abs(v)<=500)),'Tay nắm sai');
  if(e.kind==='arc')check(e.geometry.center.every(v=>Math.abs(v)<=50000),'Cung sai')
 }
 check(Number.isSafeInteger(next),'Mã cạnh sai');
 const graph=RoadGraph.fromSnapshot(roads),lots=Lots.restore(data.lots,catalog);
 graph.works=new Works(data.extras?.works??[]);
 const chunks=buildChunks(graph,allRoadChunks(graph));
 return {graph,lots,camera,serial:next,chunks,extras:data.extras??{}}
}
