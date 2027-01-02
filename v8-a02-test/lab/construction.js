import {RoadGraph,check} from '../../v8-m31-test/lab/graph.js';
import {collectDirty} from './dirty.js';
import {buildChunks,buildGhost,findSurfaceConflict} from '../../v8-m32f-test/lab/meshBuilder.js';

export const PRESETS=Object.freeze({
 '2':Object.freeze({lanes:2,width:.5,asphalt:.19,walk:.26,gap:0,dual:false}),
 '2+2':Object.freeze({lanes:2,width:.65,asphalt:.34,walk:.26,gap:.3,dual:true}),
 '4+4':Object.freeze({lanes:4,width:1,asphalt:.585,walk:.26,gap:.3,dual:true})
});
const epsilon=1e-7,tau=2*Math.PI;
const diff=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const det=(a,b)=>a[0]*b[1]-a[1]*b[0];
const distance=(a,b)=>Math.hypot(...diff(a,b));
const mod=x=>(x%tau+tau)%tau;
const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
export function line(a,b){
 check(valid(a)&&valid(b)&&distance(a,b)>.1,'Đoạn đường quá ngắn');
 return {kind:'line',from:a.slice(),to:b.slice(),geometry:{}}
}
export function solveThree(a,b,c){
 check([a,b,c].every(valid)&&distance(a,b)>.05&&distance(b,c)>.05&&distance(a,c)>.1,'Ba điểm phải khác nhau');
 const u=diff(b,a),v=diff(c,a),d=2*det(u,v),vv=v[0]**2+v[1]**2;
 if(Math.abs(d)<.002*vv){
  const t=(u[0]*v[0]+u[1]*v[1])/vv;
  check(t>0&&t<1,'Điểm giữa phải nằm giữa hai đầu');return line(a,c)
 }
 const uu=u[0]**2+u[1]**2,center=[a[0]+(uu*v[1]-vv*u[1])/d,a[1]+(u[0]*vv-v[0]*uu)/d];
 const angle=p=>Math.atan2(p[1]-center[1],p[0]-center[0]),start=angle(a),mid=mod(angle(b)-start),end=mod(angle(c)-start),sweep=mid<=end?end:end-tau;
 check(Math.abs(sweep)<1.95*Math.PI,'Cung gần vòng kín chưa hỗ trợ');
 return {kind:'arc',from:a.slice(),to:c.slice(),geometry:{center,sweep}}
}
function unit(v){const l=Math.hypot(...v);check(l>epsilon,'Hướng đường không hợp lệ');return v.map(x=>x/l)}
function endDirection(s){
 if(s.kind==='line')return unit(diff(s.to,s.from));
 const r=diff(s.to,s.geometry.center),sign=Math.sign(s.geometry.sweep);
 return unit([-r[1]*sign,r[0]*sign]);
}
function chainShape(request,preset,old){
 if(!old)return request;
 check(old.preset===preset&&distance(old.point,request.from)<epsilon,'Đổi preset hoặc đầu nối: bắt đầu chuỗi mới');
 check(request.kind==='line','D-Pad cần hướng và chiều dài');
 const u=old.direction,v=unit(diff(request.to,request.from)),dot=u[0]*v[0]+u[1]*v[1],turn=det(u,v);
 check(dot>-1+epsilon,'Không quay ngược vào đường vừa xây');
 if(!PRESETS[preset].dual||Math.abs(turn)<epsilon)return request;
 const sweep=Math.atan2(turn,dot),sign=Math.sign(sweep),p=PRESETS[preset],r=distance(request.from,request.to);
 check(r>2*p.width+p.gap/2+.08,'Tăng L: bán kính cua đường đôi quá nhỏ');
 const from=request.from.slice(),center=[from[0]-u[1]*sign*r,from[1]+u[0]*sign*r],q=diff(from,center),co=Math.cos(sweep),si=Math.sin(sweep);
 return {kind:'arc',from,to:[center[0]+q[0]*co-q[1]*si,center[1]+q[0]*si+q[1]*co],geometry:{center,sweep}};
}
function offsetShape(s,d){
 if(s.kind==='line'){
  const [x,y]=diff(s.to,s.from),l=Math.hypot(x,y),move=p=>[p[0]-y/l*d,p[1]+x/l*d];
  return {...s,from:move(s.from),to:move(s.to)}
 }
 const {center,sweep}=s.geometry,r=distance(s.from,center),nr=r-Math.sign(sweep)*d;
 check(nr>epsilon,'Bán kính đường đôi quá nhỏ');
 const move=p=>[center[0]+(p[0]-center[0])*nr/r,center[1]+(p[1]-center[1])*nr/r];
 return {...s,from:move(s.from),to:move(s.to),geometry:{center:center.slice(),sweep}}
}
export function carriageways(shape,preset){
 const p=PRESETS[preset];check(p,'Preset không hợp lệ');
 return (p.dual?[-p.width-p.gap/2,p.width+p.gap/2]:[0]).map((offset,i)=>{
  const s=offsetShape(shape,offset);
  if(s.kind==='arc')check(distance(s.from,s.geometry.center)>p.width+.08,'Bán kính quá nhỏ so với bề rộng');
  return {shape:s,reverse:p.dual&&i===1,profile:{halfWidth:p.width,asphaltHalfWidth:p.asphalt,sidewalkWidth:p.walk,joinMargin:.25,laneCount:p.lanes,direction:p.dual?'oneway':'both',roadClass:p.dual?'divided':'street',medianWidth:p.gap}}
 })
}
function combine(meshes){
 const n=meshes.reduce((s,m)=>s+m.vertexCount,0),k=meshes.reduce((s,m)=>s+m.indexCount,0),vertices=new Float32Array(n*4),indices=n>65536?new Uint32Array(k):new Uint16Array(k);
 let v=0,i=0;for(const m of meshes){vertices.set(m.vertices,v*4);for(const a of m.indices)indices[i++]=a+v;v+=m.vertexCount}
 return {vertices,indices,vertexCount:n,indexCount:k}
}

export class Construction{
 constructor(graph,occupied=null){this.occupied=occupied;this.graph=graph;this.serial=0;this.history=[];this.tail=null}
 endChain(){this.tail=null}
 #prepare(requestShape,preset,chain){
  check(PRESETS[preset],'Preset không hợp lệ');
  const old=chain?this.tail:null,shape=chainShape(requestShape,preset,old),ways=carriageways(shape,preset);
  // Only the existing single-road cardinal junction needs overlap exemption.
  // Dual tangent joins share their mouth exactly and are tested against existing surfaces.
  const temp=new RoadGraph({chunkSize:this.graph.chunkSize}),nodes=[],edges=[],ends=[],allowed=new Set(PRESETS[preset].dual?[]:old?.edges||[]),prefix='build:'+this.serial+':';
  for(let i=0;i<ways.length;i++){
   const w=ways[i],s=w.shape,id=prefix+i,a=old?.ends[i]||id+':a',b=id+':b';
   if(old){const n=this.graph.getNode(a);check(n&&distance([n.x,n.y],s.from)<epsilon,'Đầu nối không khớp')}
   for(const [nodeId,pt,isNew] of [[a,s.from,!old],[b,s.to,true]]){
    const n={id:nodeId,x:pt[0],y:pt[1],z:0};temp.addNode(n);if(isNew)nodes.push(n)
   }
   const profile={...w.profile};
   if(PRESETS[preset].dual){profile.runId=old?.runId||prefix+'pair';profile.runKind='dualRoad'}
   const geometry=s.kind==='arc'?{center:s.geometry.center.slice(),sweep:s.geometry.sweep}:{};if(w.reverse&&s.kind==='arc')geometry.sweep*=-1;
   const e={id,from:w.reverse?b:a,to:w.reverse?a:b,kind:s.kind,geometry,profile},record=temp.addEdge(e);
   check(record.bounds[0]>=0&&record.bounds[1]>=0&&record.bounds[2]<=120&&record.bounds[3]<=120,'Ngoài bản đồ');
   if(this.occupied){
    const [x,y,r,b]=record.bounds,pad=record.profile.joinMargin;
    check(!this.occupied([x+pad,y+pad,r-pad,b-pad]),'Vùng xây có công trình');
   }
   const conflict=findSurfaceConflict(this.graph,temp,record,allowed);
   check(conflict===null,'Mặt đường chồng lấn: '+conflict);
   edges.push(e);ends.push(b)
  }
  return {temp,nodes,edges,ends,shape,requestShape,preset,chain,serial:this.serial,previousTail:this.tail}
 }
 draft(shape,preset,{chain=false}={}){
  const {temp,...d}=this.#prepare(shape,preset,chain);
  return {...d,mesh:d.edges.length===1?buildGhost(temp,temp.getEdge(d.edges[0].id)):combine(d.edges.map(e=>buildGhost(temp,temp.getEdge(e.id))))}
 }
 commit(draft,{profile=null}={}){
  check(draft.serial===this.serial,'Draft hết hạn');
  const validationStart=performance.now(),d=this.#prepare(draft.requestShape,draft.preset,draft.chain),start=performance.now(),validationMs=start-validationStart,nodes=[],edges=[];
  try{
   for(const n of d.nodes){this.graph.addNode(n);nodes.push(n.id)}
   for(const e of d.edges){this.graph.addEdge(e);edges.push(e.id)}
   const dirty=collectDirty(this.graph,{edgeIds:edges}),dirtyMs=performance.now()-start,t=performance.now(),meshStats={},chunks=buildChunks(this.graph,dirty.roadChunks,profile,meshStats),meshMs=performance.now()-t;
   this.history.push({nodes,edges,previousTail:d.previousTail});
   this.tail=d.chain?{point:d.shape.to,direction:endDirection(d.shape),ends:d.ends,edges,preset:d.preset,runId:d.edges[0].profile.runId}:null;this.serial++;
   return {dirty,chunks,dirtyMs,meshMs,meshStats,validationMs,addedEdges:edges.length}
  }catch(e){for(const id of edges)this.graph.removeEdge(id);for(const id of nodes)this.graph.removeNode(id);throw e}
 }
 undo(){
  const item=this.history.at(-1);check(item,'Chưa có đường để lùi');const start=performance.now(),dirty=collectDirty(this.graph,{edgeIds:item.edges}),dirtyMs=performance.now()-start;
  for(const id of item.edges)this.graph.removeEdge(id);for(const id of item.nodes)this.graph.removeNode(id);
  const t=performance.now(),meshStats={},chunks=buildChunks(this.graph,dirty.roadChunks,null,meshStats);this.history.pop();this.tail=item.previousTail;this.serial++;
  return {dirty,chunks,dirtyMs,meshStats,meshMs:performance.now()-t,removedEdges:item.edges.length}
 }
}
