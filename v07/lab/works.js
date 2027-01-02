import {check,chunkKeys} from './graph.js';
import {dryBounds} from './geography.js';
export const tools=['pond','fill','rail','wire','signal','station','removeWork'];
const zone=t=>t==='pond'||t==='fill';
const extent=(a,b,p)=>[Math.min(a[0],b[0])-p,Math.min(a[1],b[1])-p,Math.max(a[0],b[0])+p,Math.max(a[1],b[1])+p];
const hits=([a,b,c,d],[x,y,r,s])=>x<c&&y<d&&r>a&&s>b;
function nearest(f,p){
 const {a,b}=f,dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
 const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(length*length||1)));
 const q=[a[0]+t*dx,a[1]+t*dy];
 return {q,t,length,d:Math.hypot(q[0]-p[0],q[1]-p[1])}
}
function make(kind,a,b,id){
 check(tools.includes(kind)&&kind!=='removeWork'&&[a,b].every(p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=120)),'Hạ tầng ngoài bản đồ');
 const box=extent(a,b,zone(kind)?.5:1);
 if(['rail','wire','station'].includes(kind))check(Math.hypot(a[0]-b[0],a[1]-b[1])>=1,'Tuyến quá ngắn');
 return {kind,a,b,id,box,keys:chunkKeys(box,8)}
}
export class Works{
 constructor(data=[]){
  check(Array.isArray(data)&&data.length<10001,'Dữ liệu hạ tầng sai');
  this.items=new Map();this.bins=new Map();this.serial=0;
  for(const [kind,a,b] of data)this.apply({add:[make(kind,a,b,this.serial++)],remove:[]})
 }
 json(){return [...this.items.values()].map(f=>[f.kind,f.a,f.b])}
 apply({add,remove}){
  const keys=new Set();
  for(const [list,on] of [[remove,false],[add,true]])for(const f of list){
   if(on)this.items.set(f.id,f);else this.items.delete(f.id);
   for(const k of f.keys){
    keys.add(k);let bin=this.bins.get(k);
    if(on){if(!bin)this.bins.set(k,bin=new Set());bin.add(f)}
    else if(bin){bin.delete(f);if(!bin.size)this.bins.delete(k)}
   }
  }
  return keys
 }
 inBox(box){
  const result=new Set();
  for(const k of chunkKeys(box,8))for(const f of this.bins.get(k)??[])if(hits(f.box,box))result.add(f);
  return result
 }
 blocked(box,ground=true){
  let dry=!ground||dryBounds(box);
  for(const f of this.inBox(box)){
   if(f.kind==='pond'&&ground)return true;
   if(f.kind==='fill'&&box.every((x,i)=>i<2?x>=f.box[i]:x<=f.box[i]))dry=true;
   if(!zone(f.kind)){
    const [x,y,u,v]=box;
    const {q}=nearest(f,[(x+u)/2,(y+v)/2]);
    if(Math.hypot(Math.max(x-q[0],0,q[0]-u),Math.max(y-q[1],0,q[1]-v))<(f.kind==='station'?.75:.24))return true
   }
  }
  return !dry
 }
 plan(kind,points,graph,town){
  let [a,b=a]=points;
  const remove=[];
  if(kind==='removeWork'||kind==='station'){
   const candidates=[...this.inBox(extent(a,a,1))].filter(f=>kind!=='station'||f.kind==='rail').map(f=>({f,...nearest(f,a)}));
   for(const c of candidates)if(zone(c.f.kind)&&hits(c.f.box,extent(a,a,.01)))c.d=.4;
   const c=candidates.sort((l,r)=>l.d-r.d)[0];
   check(c&&c.d<=1,kind==='station'?'Chạm vào tuyến metro':'Chạm sát hạ tầng');
   if(kind==='removeWork'){
    remove.push(c.f);
    if(c.f.kind==='rail')for(const f of this.inBox(c.f.box))if(f.kind==='station'&&nearest(c.f,f.a).d<.01)remove.push(f);
    return {add:[],remove}
   }
   check(c.length>=3,'Ga cần đoạn ray ≥3 ô');
   const t=Math.max(1.5/c.length,Math.min(1-1.5/c.length,c.t));
   const at=d=>c.f.a.map((x,i)=>x+(c.f.b[i]-x)*(t+d/c.length));
   a=at(-1.5);b=at(1.5)
  }
  if(zone(kind)){a=a.map(Math.round);b=b.map(Math.round)}
  const f=make(kind,a,b,this.serial++);
  if(zone(kind)){
   check(!town.occupied(f.box)&&!graph.getEdgesInBounds(f.box).some(e=>!e.profile.bridge&&!e.profile.tunnel),'Đất có nhà hoặc đường');
   for(const old of this.inBox(f.box)){
    check(zone(old.kind)&&old.box.every((v,i)=>i<2?v>=f.box[i]:v<=f.box[i]),'Khoanh trọn vùng cũ trước khi thay');
    remove.push(old)
   }
  }else{
   const l=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1]) * 3)||1;
   for(let k=0;k<=l;k++){
    const q=a.map((x,i)=>x+(b[i]-x)*k/l);
    check(!town.occupied(extent(q,q,kind==='station'?.7:.16)),'Có nhà chắn tuyến')
   }
  }
  return {add:[f],remove}
 }
}
export function geometry({a,b,kind,box}){
 const out=[],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),u=L?dx/L:1,v=L?dy/L:0;
 const p=(t,w,z)=>[a[0]+t*u-w*v,a[1]+t*v+w*u,z];
 const face=(m,...pts)=>out.push([pts,m]);
 const strip=(t,s,j,k,h,m)=>face(m,p(t,j,h),p(s,j,h),p(s,k,h),p(t,k,h));
 function beam(t,s,j,k,z,h,m){
  strip(t,s,j,k,h,m);
  for(const w of [j,k])face(6,p(t,w,z),p(s,w,z),p(s,w,h),p(t,w,h));
  for(const q of [t,s])face(7,p(q,j,z),p(q,k,z),p(q,k,h),p(q,j,h))
 }
 if(zone(kind)){
  const [x,y,r,s]=box,z=kind==='pond'?.03:.009;
  const tile=(d,m,h)=>face(m,[x+d,y+d,h],[r-d,y+d,h],[r-d,s-d,h],[x+d,s-d,h]);
  if(kind==='pond'){tile(0,12,.018);tile(.09,9,z);tile(.16,10,.037)}else tile(0,11,z)
 }else if(kind==='rail'){
  beam(0,L,-.36,.36,1.86,2,7);
  for(let t=.12;t<L;t+=.22)strip(t-.04,t+.04,-.31,.31,2.016,6);
  for(const j of [-.24,-.08,.08,.24])strip(0,L,j-.019,j+.019,2.03,4);
  for(let t=.55;t<L;t+=3.5){beam(t-.12,t+.12,-.11,.11,0,1.8,1);beam(t-.18,t+.18,-.35,.35,1.72,1.88,1)}
 }else if(kind==='station'){
  for(const j of [-.72,.36]){beam(0,L,j,j+.36,1.8,2.12,0);strip(.08,L-.08,j+.14,j+.18,2.13,12)}
  for(const t of [.25,L-.25])for(const j of [-.61,.61])beam(t-.04,t+.04,j-.04,j+.04,2.12,2.85,7);
  beam(-.04,L+.04,-.77,.77,2.8,2.9,13);
  for(const j of [-.64,0,.64])strip(0,L,j-.045,j+.045,2.92,4)
 }else if(kind==='signal'){
  beam(-.035,.035,-.035,.035,0,1.25,6);beam(0,.56,-.04,.04,1.18,1.25,6);
  beam(.3,.58,-.09,.09,.69,1.25,3);
  for(const [i,m] of [14,12,15].entries()){
   const h=1.12-i*.16;
   face(m,p(.37,.092,h),p(.51,.092,h),p(.51,.092,h-.105),p(.37,.092,h-.105))
  }
 }else{
  const n=Math.ceil(L/4);
  for(let i=0;i<=n;i++){
   const t=i*L/n;
   beam(t-.04,t+.04,-.04,.04,0,1.63,7);beam(t-.045,t+.045,-.31,.31,1.48,1.54,6);
   if(i===n)break;
   for(const j of [-.26,0,.26])for(let k=0;k<10;k++){
    const at=(q,w)=>p(t+L*q/n,j+w,1.56-.64*q*(1-q));
    const l=k/10,r=(k+1)/10;
    face(3,at(l,-.012),at(l,.012),at(r,.012),at(r,-.012))
   }
  }
 }
 return out
}
