import {rampPlan} from './ramps.js';
import {RoadGraph,check} from './graph.js';
import {collectDirty,mergeDirty} from './dirty.js';
import {locatePiers,buildChunks,buildGhost,findSurfaceConflict} from './meshBuilder.js';

export const PRESETS=Object.freeze({
 alley:Object.freeze({lanes:1,width:1/3,asphalt:.14,walk:.15,gap:0,dual:false}),
 one:Object.freeze({lanes:2,width:.44,asphalt:.29,walk:.10,gap:0,dual:false}),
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
 check((old.preset===preset||PRESETS[old.preset].dual&&PRESETS[preset].dual)&&distance(old.point,request.from)<epsilon,'Đổi preset hoặc đầu nối: bắt đầu chuỗi mới');
 check(request.kind==='line','D-Pad cần hướng và chiều dài');
 const u=old.direction,v=unit(diff(request.to,request.from)),dot=u[0]*v[0]+u[1]*v[1],turn=det(u,v);
 check(dot>-1+epsilon,'Không quay ngược vào đường vừa xây');
 if(!PRESETS[preset].dual||Math.abs(turn)<epsilon)return request;
 check(old.preset===preset,"Đổi làn trên đoạn thẳng trước khi cua");
 const sweep=Math.atan2(turn,dot),sign=Math.sign(sweep),p=PRESETS[preset],r=distance(request.from,request.to);
 check(r>2*p.width+p.gap/2+.08,'Tăng L: bán kính cua đường đôi quá nhỏ');
 const from=request.from.slice(),center=[from[0]-u[1]*sign*r,from[1]+u[0]*sign*r],q=diff(from,center),co=Math.cos(sweep),si=Math.sin(sweep);
 return {kind:'arc',from,to:[center[0]+q[0]*co-q[1]*si,center[1]+q[0]*si+q[1]*co],geometry:{center,sweep}};
}
function offsetShape(s,d){
 if(s.kind==='cubic'){check(!d,'Đường Bézier dùng mặt cắt đơn');return s}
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
  return {shape:s,reverse:p.dual&&i===1,profile:{halfWidth:p.width,asphaltHalfWidth:p.asphalt,sidewalkWidth:p.walk,joinMargin:.25,laneCount:p.lanes,direction:p.dual||preset==='one'?'oneway':'both',roadClass:p.dual?'divided':'street',medianWidth:p.gap}}
 })
}
function transition(ways,shape,old){
 const prior=carriageways(shape,old.preset),len=distance(shape.from,shape.to);
 check(len>=3,'Tăng L lên ít nhất 3 ô để chuyển làn');
 for(const [i,w] of ways.entries()){
  const from=prior[i].shape.from,to=w.shape.to,u=old.direction;
  const controls=[from.map((x,k)=>x+u[k]*len/3),to.map((x,k)=>x-u[k]*len/3)];
  w.shape={kind:'cubic',from,to,geometry:{controls:w.reverse?controls.reverse():controls}};
  const ends=[prior[i].profile,w.profile];
  w.profile={...w.profile,halfWidth:Math.max(...ends.map(p=>p.halfWidth)),transition:w.reverse?ends.reverse():ends}
 }
}
function combine(meshes){
 const n=meshes.reduce((s,m)=>s+m.vertexCount,0),k=meshes.reduce((s,m)=>s+m.indexCount,0),vertices=new Float32Array(n*4),indices=n>65536?new Uint32Array(k):new Uint16Array(k);
 let v=0,i=0;for(const m of meshes){vertices.set(m.vertices,v*4);for(const a of m.indices)indices[i++]=a+v;v+=m.vertexCount}
 return {vertices,indices,vertexCount:n,indexCount:k}
}

export class Construction{
 constructor(graph,occupied=null){this.occupied=occupied;this.graph=graph;this.serial=0;this.history=[];this.tail=null}
 endChain(){this.tail=null}
 #prepare(requestShape,preset,chain,cross){
  if(requestShape.kind==='ring'){
   const {from,to}=requestShape,r=distance(from,to);
   check(r>=2&&r<45,'Bán kính vòng xuyến 2–45 ô');
   const temp=new RoadGraph(),nodes=[],edges=[],prefix='build:'+this.serial+':ring';
   for(let i=0;i<4;i++){
    const t=i*Math.PI/2,n={id:prefix+i,x:from[0]+r*Math.cos(t),y:from[1]+r*Math.sin(t),z:0};
    check(Math.min(n.x,n.y,120-n.x,120-n.y)>1,'Ngoài bản đồ');nodes.push(n);temp.addNode(n)
   }
   for(let i=0;i<4;i++){
    const e=temp.addEdge({id:prefix+i,from:prefix+i,to:prefix+((i+1)%4),kind:'arc',geometry:{center:from,sweep:Math.PI/2},profile:{halfWidth:.5,asphaltHalfWidth:.31,sidewalkWidth:.14,laneCount:2,roadClass:'roundabout',direction:'oneway'}});
    check(!findSurfaceConflict(this.graph,temp,e,new Set())&&!this.occupied?.(e.bounds),'Vòng xuyến bị vướng');
    edges.push(e)
   }
   return {temp,preview:edges,requestShape,shape:requestShape,preset,chain:false,removed:[],nodes,edges,serial:this.serial,previousTail:this.tail}
  }
  if(requestShape.mode)return {...rampPlan(this.graph,requestShape,this.serial,this.occupied),previousTail:this.tail};
  check(PRESETS[preset],'Preset không hợp lệ');
  const levels=requestShape.levels??[0,0];
  check(levels.length===2&&levels.every(n=>Number.isInteger(n)&&n>=-1&&n<=3),'Tầng không hợp lệ');
  const [z0,z1]=levels.map(n=>n*1.4);
  check(!cross||(!z0&&!z1),'Nút giao chỉ ở mặt đất');
  check(distance(requestShape.from,requestShape.to)>=Math.abs(z1-z0)*3,'Tăng chiều dài dốc');
  const old=chain?this.tail:null,shape=chainShape(requestShape,preset,old),ways=carriageways(shape,preset);
  if(old&&old.preset!==preset)transition(ways,shape,old);
  // Only the existing single-road cardinal junction needs overlap exemption.
  // Dual tangent joins share their mouth exactly and are tested against existing surfaces.
  const temp=new RoadGraph({chunkSize:this.graph.chunkSize}),nodes=[],edges=[],ends=[],allowed=new Set(PRESETS[preset].dual?[]:old?.edges||[]),prefix='build:'+this.serial+':';
  if(cross)check(!chain&&!PRESETS[preset].dual&&shape.kind==='line','Chọn đường đơn thẳng');
  const junction=cross?crossings(this.graph,shape,prefix,allowed):null;
  for(let i=0;i<ways.length;i++){
   const w=ways[i],s=w.shape,id=prefix+i,a=old?.ends[i]||id+':a',b=id+':b';
   if(old){const n=this.graph.getNode(a);check(n&&n.z===z0&&distance([n.x,n.y],s.from)<epsilon,'Đầu nối không khớp')}
   for(const [nodeId,pt,isNew] of [[a,s.from,!old],[b,s.to,true]]){
    const n={id:nodeId,x:pt[0],y:pt[1],z:nodeId===a?z0:z1};temp.addNode(n);if(isNew)nodes.push(n)
   }
   const profile={...w.profile};
   if(z0||z1){
    check(z0*z1>=0,'Qua mặt đất trước khi đổi từ cầu sang hầm');
    profile.bridge=Math.max(z0,z1)>0;profile.tunnel=Math.min(z0,z1)<0;profile.engineered=true;
    check(!profile.tunnel||!old||old.preset===preset,'Không đổi làn trong hầm')
   }
   if(PRESETS[preset].dual){profile.runId=old?.runId||prefix+'pair';profile.runKind='dualRoad'}
   const geometry=s.kind==='cubic'?s.geometry:s.kind==='arc'?{center:s.geometry.center.slice(),sweep:s.geometry.sweep}:{};if(w.reverse&&s.kind==='arc')geometry.sweep*=-1;
   const e={id,from:w.reverse?b:a,to:w.reverse?a:b,kind:s.kind,geometry,profile},record=temp.addEdge(e);
   check(record.bounds[0]>=0&&record.bounds[1]>=0&&record.bounds[2]<=120&&record.bounds[3]<=120,'Ngoài bản đồ');
   if(this.occupied&&!(profile.engineered&&this.allowWater)){
    const [x,y,r,b]=record.bounds,pad=record.profile.joinMargin;
    check(!this.occupied([x+pad,y+pad,r-pad,b-pad]),'Vùng xây có công trình');
   }
   const conflict=findSurfaceConflict(this.graph,temp,record,allowed);
   check(conflict===null,'Mặt đường chồng lấn: '+conflict);
   if(profile.bridge)profile.piers=locatePiers(this.graph,temp,record,allowed);
   edges.push(e);ends.push(b)
  }
  const preview=edges.slice();
  if(junction?.hits.length){
   const {hits,parts}=junction,edge=edges.pop();
   const ids=hits.map(h=>h.id);
   if(hits[0].t>epsilon)ids.unshift(edge.from);else nodes.shift();
   if(hits.at(-1).t<1-epsilon)ids.push(edge.to);else nodes.pop();
   nodes.push(...junction.nodes);
   for(let i=1;i<ids.length;i++)edges.push({...edge,id:prefix+'branch'+i,from:ids[i-1],to:ids[i]});
   edges.push(...parts)
  }
  return {temp,preview,cross,removed:junction?.removed||[],nodes,edges,ends,shape,requestShape,preset,chain,serial:this.serial,previousTail:this.tail}
 }
 draft(shape,preset,{chain=false,cross=false}={}){
  const {temp,preview,...d}=this.#prepare(shape,preset,chain,cross);
  if(d.mesh)return d;
  return {...d,mesh:preview.length===1?buildGhost(temp,temp.getEdge(preview[0].id)):combine(preview.map(e=>buildGhost(temp,temp.getEdge(e.id))))}
 }
 commit(draft,{profile=null}={}){
  check(draft.serial===this.serial,'Draft hết hạn');
  const validationStart=performance.now(),d=this.#prepare(draft.requestShape,draft.preset,draft.chain,draft.cross),start=performance.now(),validationMs=start-validationStart,nodes=d.nodes.map(n=>n.id),edges=d.edges.map(e=>e.id);
  const tail=d.chain?{level:d.requestShape.levels?.[1]??0,point:d.shape.to,direction:endDirection(d.shape),ends:d.ends,edges,preset:d.preset,runId:d.edges[0].profile.runId}:null;
  const prior=d.removed.length?collectDirty(this.graph,{edgeIds:d.removed.map(e=>e.id)}):null;
  const result=this.graph.transact({nodes:d.nodes,edges:d.edges,removeEdges:d.removed.map(e=>e.id)},view=>{
   const after=collectDirty(view,{edgeIds:edges}),dirty=prior?mergeDirty(prior,after):after,dirtyMs=performance.now()-start,t=performance.now(),meshStats={},chunks=buildChunks(view,dirty.roadChunks,profile,meshStats,this.graph),meshMs=performance.now()-t;
   return {dirty,chunks,dirtyMs,meshMs,meshStats,validationMs,addedEdges:edges.length};
  });
  this.history.push({nodes,edges,removed:d.removed,previousTail:d.previousTail});this.tail=tail;this.serial++;
  return result;
 }
 edit(id,mid=null){
  const g=this.graph,e=g.getEdge(id);check(e,'Không có đoạn đường');
  const a=g.getNode(e.from),b=g.getNode(e.to),removed=[e],edges=[],drop=[];
  check(!e.profile.flare&&e.profile.roadClass!=='ramp','Hoàn tác nhánh trước khi chỉnh tuyến');
  if(mid){
   check(!e.profile.runId&&!e.profile.engineered&&!e.profile.bridge&&a.edgeIds.length===1&&b.edgeIds.length===1,'Chỉ nắn đường đơn chưa nối');
   const shape=solveThree([a.x,a.y],mid,[b.x,b.y]);
   const candidate={...e,id:'build:'+this.serial+':edit',kind:shape.kind,geometry:shape.geometry};
   edges.push(candidate)
  }else for(const n of [a,b])if(n.edgeIds.length===1)drop.push(n);
  const dirty=collectDirty(g,{edgeIds:[id]});
  const result=g.transact({removeEdges:[id],removeNodes:drop.map(n=>n.id),edges},view=>{
   if(edges.length){
    const next=view.getEdge(edges[0].id);
    check(next.bounds.every(v=>v>=0&&v<=120)&&!this.occupied?.(next.bounds)&&!findSurfaceConflict(g,view,next,new Set([id])),'Đường mới bị vướng');
    Object.assign(dirty,mergeDirty(dirty,collectDirty(view,{edgeIds:[next.id]})))
   }
   return {dirty,chunks:buildChunks(view,dirty.roadChunks,null,{},g)}
  });
  this.history.push({nodes:[],edges:edges.map(q=>q.id),removed,restore:drop.map(({id,x,y,z,source})=>({id,x,y,z,source})),previousTail:this.tail});
  this.serial++;this.endChain();return result
 }
 undo(){
  const item=this.history.at(-1);check(item,'Chưa có đường để lùi');const start=performance.now(),dirty=collectDirty(this.graph,{edgeIds:item.edges}),dirtyMs=performance.now()-start;
  const result=this.graph.transact({removeEdges:item.edges,removeNodes:item.nodes,nodes:item.restore,edges:item.removed},view=>{
   if(item.removed.length)Object.assign(dirty,mergeDirty(dirty,collectDirty(view,{edgeIds:item.removed.map(e=>e.id)})));
   const t=performance.now(),meshStats={},chunks=buildChunks(view,dirty.roadChunks,null,meshStats,this.graph);
   return {dirty,chunks,dirtyMs,meshStats,meshMs:performance.now()-t,removedEdges:item.edges.length};
  });
  this.history.pop();this.tail=item.previousTail;this.serial++;return result;
 }
}

// Control handles are independent from the two end anchors.
export function freeCurve(a,b,c,d){
 check([a,b,c,d].every(valid)&&distance(a,d)>.1,'Cần bốn điểm');
 const axis=unit(diff(d,a));
 for(const v of [diff(b,a),diff(c,b),diff(d,c)])
  check(v[0]*axis[0]+v[1]*axis[1]>.01,'Tay nắm đảo chiều');
 return {kind:'cubic',from:a,to:d,geometry:{controls:[b,c]}}
}
export function parallel(graph,point,preset,gap=.06){
 const [x,y]=point,p=PRESETS[preset];
 check(p&&Number.isFinite(gap)&&gap>=0,'Khoảng cách mép');
 let best=null;
 for(const e of graph.getEdgesInBounds([x-3,y-3,x+3,y+3])){
  if(e.kind==='cubic'||e.profile.bridge)continue;
  const a=graph.getNode(e.from),b=graph.getNode(e.to);
  if(a.z||b.z)continue;
  const from=[a.x,a.y],to=[b.x,b.y],v=diff(point,from);
  let signed;
  if(e.kind==='line'){
   const u=unit(diff(to,from)),along=u[0]*v[0]+u[1]*v[1];
   if(along<0||along>distance(to,from))continue;
   signed=det(u,v)
  }else{
   const {center,sweep}=e.geometry,r=diff(from,center),q=diff(point,center);
   if(mod(Math.sign(sweep)*Math.atan2(det(r,q),r[0]*q[0]+r[1]*q[1]))>Math.abs(sweep)+epsilon)continue;
   signed=Math.sign(sweep)*(Math.hypot(...r)-Math.hypot(...q))
  }
  const score=Math.abs(Math.abs(signed)-e.profile.halfWidth);
  if(score<=3&&(!best||score<best.score))best={score,signed,e,from,to}
 }
 check(best,'Chạm sát mép đường thẳng hoặc cung');
 const {e,from,to,signed}=best;
 return offsetShape({kind:e.kind,geometry:e.geometry,from,to},(signed<0?-1:1)*(e.profile.halfWidth+gap+(p.dual?2*p.width+p.gap/2:p.width)))
}

// Intersections are opt-in. Only true at-grade crossings enter the transaction.
function crossings(graph,shape,prefix,allowed){
 const {from:a,to:b}=shape,u=diff(b,a),hits=[],removed=[],parts=[],nodes=[];
 const box=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];
 for(const e of graph.getEdgesInBounds(box)){
  if(!['line','arc'].includes(e.kind)||e.profile.bridge||e.profile.runId)continue;
  const p=graph.getNode(e.from),q=graph.getNode(e.to);
  if(p.z||q.z)continue;
  const cuts=[];
  if(e.kind==='line'){
   const v=[q.x-p.x,q.y-p.y],w=[p.x-a[0],p.y-a[1]],den=det(u,v);
   if(Math.abs(den)>epsilon)cuts.push([det(w,v)/den,det(w,u)/den])
  }else{
   const {center,sweep}=e.geometry,d=diff(a,center),v=diff([p.x,p.y],center);
   const A=u[0]**2+u[1]**2,B=u[0]*d[0]+u[1]*d[1],D=B*B-A*(d[0]**2+d[1]**2-v[0]**2-v[1]**2);
   if(D>epsilon)for(const t of [(-B-Math.sqrt(D))/A,(-B+Math.sqrt(D))/A]){
    const z=[d[0]+u[0]*t,d[1]+u[1]*t],ang=mod(Math.sign(sweep)*Math.atan2(det(v,z),v[0]*z[0]+v[1]*z[1]));
    cuts.push([t,ang>tau-epsilon?0:ang/Math.abs(sweep)])
   }
  }
  const inside=[];
  for(const [t,h] of cuts){
   if(t< -epsilon||t>1+epsilon||h< -epsilon||h>1+epsilon)continue;
   allowed.add(e.id);
   if(hits.some(r=>Math.abs(r.t-t)<epsilon))continue;
   const id=h<epsilon?p.id:h>1-epsilon?q.id:prefix+'j'+hits.length;
   hits.push({t,id});
   if(id===p.id||id===q.id)continue;
   nodes.push({id,x:a[0]+u[0]*t,y:a[1]+u[1]*t,z:0});inside.push({h,id})
  }
  if(!inside.length)continue;
  removed.push(e);
  const chain=[{h:0,id:e.from},...inside.sort((a,b)=>a.h-b.h),{h:1,id:e.to}];
  for(let j=1;j<chain.length;j++){
   const l=chain[j-1],r=chain[j],geometry={...e.geometry};
   if(e.kind==='arc')geometry.sweep*=r.h-l.h;
   parts.push({...e,id:prefix+'part'+parts.length,from:l.id,to:r.id,geometry})
  }
 }
 hits.sort((a,b)=>a.t-b.t);
 return {hits,removed,parts,nodes}
}
