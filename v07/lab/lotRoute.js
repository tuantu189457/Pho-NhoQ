// Native RoadGraph, bounded local frontage route. No legacy engine dependency.
import {sampleEdge} from './meshBuilder.js';
const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
export function frontageRoute(graph,a,b){
 const pad=8,records=[];
 for(const e of graph.getEdgesInBounds([Math.min(a[0],b[0])-pad,Math.min(a[1],b[1])-pad,Math.max(a[0],b[0])+pad,Math.max(a[1],b[1])+pad])){
  if(e.profile.tunnel||e.profile.bridge||e.profile.roadClass==='ramp')continue;
  const rows=sampleEdge(graph,e,'fine');if(rows.some(r=>Math.abs(r.z)>1e-7))continue;
  const s=[0];for(let i=1;i<rows.length;i++)s.push(s[i-1]+len(rows[i],rows[i-1]));
  if(s.at(-1)>0)records.push({e,rows,s,L:s.at(-1)});if(records.length>1200)return null;
 }
 const locate=p=>{let best=null;for(const r of records)for(let i=1;i<r.rows.length;i++){
  const a=r.rows[i-1],b=r.rows[i],dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;if(!d)continue;
  const t=Math.max(0,Math.min(1,((p[0]-a.x)*dx+(p[1]-a.y)*dy)/d)),q=mix(a,b,t),miss=Math.hypot(p[0]-q.x,p[1]-q.y);
  if(miss<=4&&(!best||miss<best.miss))best={r,miss,s:r.s[i-1]+t*Math.sqrt(d)};
 }return best};
 const A=locate(a),B=locate(b);if(!A||!B)return null;
 const section=(r,s0,s1)=>{
  const at=s=>{let i=1;while(i<r.s.length-1&&r.s[i]<s)i++;return mix(r.rows[i-1],r.rows[i],Math.max(0,Math.min(1,(s-r.s[i-1])/Math.max(1e-9,r.s[i]-r.s[i-1]))))};
  const lo=Math.min(s0,s1),hi=Math.max(s0,s1),p=[at(lo),...r.rows.filter((_,i)=>r.s[i]>lo&&r.s[i]<hi),at(hi)].map(q=>({x:q.x,y:q.y,w:r.e.profile.halfWidth}));
  return s0<=s1?p:p.reverse()
 };
 let route;
 if(A.r===B.r)route=section(A.r,A.s,B.s);
 else{
  const adj=new Map(),put=(x,y,r,reverse)=>{if(!adj.has(x))adj.set(x,[]);adj.get(x).push({y,r,reverse})};
  for(const r of records){put(r.e.from,r.e.to,r,false);put(r.e.to,r.e.from,r,true)}
  const dist=new Map(),prev=new Map(),open=new Set();
  for(const [id,cost,end] of [[A.r.e.from,A.s,0],[A.r.e.to,A.r.L-A.s,A.r.L]])if(cost<(dist.get(id)??Infinity)){dist.set(id,cost);prev.set(id,{start:true,end});open.add(id)}
  let goal=null,best=Infinity;
  while(open.size){
   let x=null,d=Infinity;for(const q of open)if(dist.get(q)<d){x=q;d=dist.get(q)}open.delete(x);if(d>best||d>180)break;
   for(const [id,cost,end] of [[B.r.e.from,B.s,0],[B.r.e.to,B.r.L-B.s,B.r.L]])if(x===id&&d+cost<best){best=d+cost;goal={x,end}}
   for(const edge of adj.get(x)??[]){const nd=d+edge.r.L;if(nd<(dist.get(edge.y)??Infinity)){dist.set(edge.y,nd);prev.set(edge.y,{x,...edge});open.add(edge.y)}}
  }
  if(!goal)return null;const chain=[];let p=prev.get(goal.x);
  while(p&&!p.start){chain.push(section(p.r,p.reverse?p.r.L:0,p.reverse?0:p.r.L));p=prev.get(p.x)}
  if(!p)return null;route=[...section(A.r,A.s,p.end),...chain.reverse().flat(),...section(B.r,goal.end,B.s)];
 }
 route=route.filter((q,i)=>!i||len(q,route[i-1])>1e-6);if(route.length<2)return null;
 const p=route[0],q=route[1],side=Math.sign((q.x-p.x)*(a[1]-p.y)-(q.y-p.y)*(a[0]-p.x))||1;return {route,side}
}
export function frontageSamples({route,side}){
 const out=[];let s=0,next=0;
 for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],L=len(a,b);if(L<1e-8)continue;
  while(next<=s+L&&out.length<400){out.push({...mix(a,b,(next-s)/L),nx:side*(a.y-b.y)/L,ny:side*(b.x-a.x)/L,w:Math.max(a.w,b.w)});next+=.5}s+=L
 }return out
}
