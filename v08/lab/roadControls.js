// UI-only geometry controls. Native RoadGraph remains the sole construction path.
import {line,solveThree} from '../../v07/lab/construction.js';
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
export const mid=(a,b)=>a.map((v,i)=>(v+b[i])/2);
export function endTangent(s){
 let v=sub(s.to,s.from);
 if(s.kind==='arc'){const r=sub(s.to,s.geometry.center),sign=Math.sign(s.geometry.sweep);v=[-r[1]*sign,r[0]*sign]}
 if(s.kind==='cubic')v=sub(s.to,s.geometry.controls[1]);
 const len=Math.hypot(...v);return len>1e-8?v.map(x=>x/len):null
}
export function rayGrade(graph,shape,sample,max=12){
 const u=endTangent(shape);if(!u)return null;
 const p=shape.to,q=p.map((x,i)=>x+u[i]*max);
 const bounds=[Math.min(p[0],q[0])-.1,Math.min(p[1],q[1])-.1,Math.max(p[0],q[0])+.1,Math.max(p[1],q[1])+.1];
 let best=null;
 for(const e of graph.getEdgesInBounds(bounds)){
  const rows=sample(graph,e,'fine');
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i],v=[b.x-a.x,b.y-a.y],w=[a.x-p[0],a.y-p[1]],d=cross(u,v);
   if(Math.abs(d)<1e-8)continue;
   const t=cross(w,v)/d,f=cross(w,u)/d;
   if(t<.05||t>max||f<0||f>1||best&&t>=best.distance)continue;
   const z=a.z+(b.z-a.z)*f,level=z/1.4;if(level< -1-1e-7||level>3+1e-7)continue;
   best={point:p.map((x,k)=>x+t*u[k]),level:Math.max(-1,Math.min(3,level)),distance:t,edge:e.id}
  }
 }
 return best
}
export function editableShape(points){return points.length===3?solveThree(...points):line(...points)}
export function tierColor(t){return t<-.005?'#b17de8':t<.005?'#80e6d2':t<1.005?'#f5c65c':t<2.005?'#ff9859':'#fb7185'}
