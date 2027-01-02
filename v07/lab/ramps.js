import {check,RoadGraph} from './graph.js';
import {locatePiers,findSurfaceConflict,buildGhost,sampleEdge} from './meshBuilder.js';

const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const move=(a,u,t)=>[a[0]+u[0]*t,a[1]+u[1]*t];
const xy=n=>[n.x,n.y];
const vertex=(id,[x,y])=>({id,x,y,z:0});
const half=.26;

// Carriageways run in opposite directions. Their outside is always -N.
function receiver(graph,point,split){
 const [x,y]=point;
 let best;
 for(const edge of graph.getEdgesInBounds([x-2,y-2,x+2,y+2])){
  const p=edge.profile;
  if(!['line','arc'].includes(edge.kind)||p.direction!=='oneway'||p.runKind!=='dualRoad'||p.flare)continue;
  const a=graph.getNode(edge.from),b=graph.getNode(edge.to);
  if(a.z!==b.z||a.z<0)continue;
  const circle=edge.kind==='arc',origin=edge.geometry?.center;
  let length,project,position,tangent;
  if(circle){
   const radial=sub(xy(a),origin),w=sub(point,origin),radius=Math.hypot(...radial);
   const {sweep}=edge.geometry,sign=Math.sign(sweep);
   if(radius<p.halfWidth+1)continue;
   length=radius*Math.abs(sweep);
   const theta=Math.atan2(radial[1],radial[0]);
   let angle=sign*Math.atan2(radial[0]*w[1]-radial[1]*w[0],dot(radial,w));
   if(angle<0&&angle+Math.PI*2<=Math.abs(sweep)+1e-6)angle+=Math.PI*2;
   project=radius*angle;
   const at=s=>theta+sign*s/radius;
   position=s=>[origin[0]+radius*Math.cos(at(s)),origin[1]+radius*Math.sin(at(s))];
   tangent=s=>[-sign*Math.sin(at(s)),sign*Math.cos(at(s))]
  }else{
   const v=sub(xy(b),xy(a));length=Math.hypot(...v);
   const dir=v.map(q=>q/length);
   project=dot(sub(point,xy(a)),dir);
   position=s=>move(xy(a),dir,s);tangent=()=>dir
  }
  if(length<4)continue;
  const station=Math.max(split?3:.9,Math.min(length-(split?.9:3),project));
  const center=position(station),u=tangent(station),outside=[u[1],-u[0]],delta=sub(point,center);
  const side=dot(delta,outside),score=Math.hypot(...delta);
  if(side< -p.halfWidth||side>p.halfWidth+1.4)continue;
  if(score>2||best&&best.score<=score)continue;
  best={edge,a,b,u,outside,center,score,fraction:station/length,station,tip:move(center,outside,p.halfWidth+half)}
 }
 check(best,'Chạm phía ngoài đường đôi dài ≥ 4 ô');
 return best
}
export function rampPlan(graph,requestShape,serial,occupied){
 const {from,to,mode}=requestShape,prefix='build:'+serial+':r',temp=new RoadGraph({chunkSize:graph.chunkSize});
 const start=mode==='merge'?null:receiver(graph,from,true),end=mode==='split'?null:receiver(graph,to,false);
 check(!start||!end||start.edge.id!==end.edge.id,'Cần hai tuyến nhận riêng');
 const a=start?.tip??from,b=end?.tip??to,v=sub(b,a),length=Math.hypot(...v);
 check(length>2,'Nhánh quá ngắn');
 const direction=v.map(x=>x/length),nodes=[],edges=[],removed=[],allowed=new Set();
 const controls=[move(a,start?.u??direction,length*.36),move(b,end?.u??direction,-length*.36)];
 for(const [i,r] of [start,end].entries()){
  const id=prefix+i;
  nodes.push({...vertex(id,r?.center??(i?b:a)),z:r?.a.z??0});
  if(!r)continue;
  const {edge,u,outside}=r;
  check(dot(direction,u)>.1&&dot(direction,outside)*(i?-1:1)>.04,'Nhánh phải đi cùng chiều và nằm ngoài tuyến');
  removed.push(edge);allowed.add(edge.id);
  for(const n of [r.a,r.b])if(!temp.getNode(n.id))temp.addNode(n);
  for(const j of [0,1]){
   const flare={atStart:j===1,auxiliary:i===j,extraWidth:2*half};
   const profile={...edge.profile,flare,joinMargin:edge.profile.joinMargin+2*half};
   const geometry={...edge.geometry};
   if(edge.kind==='arc')geometry.sweep*=j?1-r.fraction:r.fraction;
   if(j)profile.station=(profile.station??0)+r.station;
   edges.push({...edge,geometry,id:id+':'+j,from:j?id:edge.from,to:j?edge.to:id,profile})
  }
 }
 const shape={kind:'cubic',from:a,to:b,geometry:{controls}};
 const branch={id:prefix,kind:'cubic',from:prefix+0,to:prefix+1,geometry:{controls,ports:[a,b]},
  profile:{engineered:!!(start?.a.z||end?.a.z),bridge:!!(start?.a.z||end?.a.z),halfWidth:half,asphaltHalfWidth:.215,sidewalkWidth:.02,laneCount:1,direction:'oneway',roadClass:'ramp',mode}};
 check(length>=3*Math.abs(nodes[0].z-nodes[1].z),'Nhánh dốc quá ngắn');
 nodes.forEach(n=>temp.addNode(n));
 edges.push(branch);
 for(const input of edges){
  const e=temp.addEdge(input),[x,y,X,Y]=e.bounds;
  check(x>=0&&y>=0&&X<=120&&Y<=120,'Ngoài bản đồ');
  if(input.profile.bridge)input.profile.piers=locatePiers(graph,temp,e,allowed);
  if(input!==branch&&!input.profile.flare.auxiliary)continue;
  if(occupied)check(!occupied([x+.25,y+.25,X-.25,Y-.25],input.profile),'Vùng xây có công trình');
  const conflict=findSurfaceConflict(graph,temp,e,allowed);
  check(conflict===null,'Nhánh chồng lấn: '+conflict)
 }
 const record=temp.getEdge(prefix);
 for(const row of sampleEdge(temp,record))for(const r of [start,end])if(r){
  const delta=sub([row.x,row.y],r.center);
  const distance=r.edge.kind==='arc'
    ?Math.sign(r.edge.geometry.sweep)*(Math.hypot(...sub([row.x,row.y],r.edge.geometry.center))-Math.hypot(...sub(r.center,r.edge.geometry.center)))
    :dot(delta,r.outside);
  check(distance>=r.edge.profile.halfWidth+half-1e-6,'Nhánh lấn tuyến nhận')
 }
 return {shape,requestShape,preset:'2',chain:false,serial,removed,nodes,edges,mesh:buildGhost(temp,record)}
}
