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
 plan(graph,mode,points,index,blocked=box=>!dryBounds(box)){
  const [[x,y],[x2,y2]=[x,y]]=points.map(p=>p.map(Math.round));
  if(mode==='bulldoze'){
   const lot=this.grid.get(key(x,y));check(lot,'Chạm vào chân công trình');
   return {lots:[lot],add:false}
  }
  const m=this.catalog[index];check(m,'Chưa chọn mẫu');
  const group=[],taken=new Set(),add=(x,y,front=false)=>{
   const l={x,y,m},box=rect(l);
   if(x<1||y<1||x+m.w>120||y+m.h>120||this.occupied(box)||blocked(box))return;
   let busy=false;cells(l,id=>{if(taken.has(id))busy=true});if(busy)return;
   let near=false;
   const [a,b,c,d]=box;
   for(const e of graph.getEdgesInBounds([a-1,b-1,c+1,d+1])){
    if(e.profile.tunnel)continue;
    const rows=sampleEdge(graph,e);
    for(let j=1;j<rows.length;j++){
     const u=rows[j-1],v=rows[j],n=Math.ceil(Math.hypot(v.x-u.x,v.y-u.y)*8);
     for(let k=0;k<=n;k++){
      const f=k/n,X=u.x+(v.x-u.x)*f,Y=u.y+(v.y-u.y)*f;
      const clearance=Math.hypot(Math.max(a-X,0,X-c),Math.max(b-Y,0,Y-d))-e.profile.halfWidth;
      if(clearance<-.0001)return;
      if(clearance<.85&&u.z===0&&v.z===0)near=true
     }
    }
   }
   if(front&&!near)return;
   cells(l,id=>taken.add(id));group.push(l)
  };
  if(mode==='place')add(x,y);
  else{
   const X=Math.max(x,x2),Y=Math.max(y,y2);
   check((Math.abs(x2-x)+1)*(Math.abs(y2-y)+1)<=1600,'Mỗi lượt tối đa 1.600 ô');
   for(let j=Math.min(y,y2);j+m.h-1<=Y;j++)for(let i=Math.min(x,x2);i+m.w-1<=X;i++)add(i,j,mode==='front')
  }
  check(group.length,'Không có lô trống phù hợp');
  return {lots:group,add:true}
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
