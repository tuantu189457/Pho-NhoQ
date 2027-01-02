import {geometry as worksGeometry} from './works.js';
import {check} from './graph.js';
export const LODS=Object.freeze(['coarse','fine']);
export const STRIDE=4; // x,y,z,material float32, 16 bytes
const EPS=1e-8;
// One continuous cross-section within the existing road footprint.
const materials=[0,1,2,4,3,4,2,1,0];
export const SIDEWALK_RISE=(2.2-.8)/34;
// Art dimensions only: V8 owns all geometry and indexing.
// For a one-tile street the raised flat walk is 0.26 on each side.
const sections=new WeakMap();
export function crossSection(profile){
 let section=sections.get(profile);if(section)return section;
 const w=profile.halfWidth,a=profile.asphaltHalfWidth??.65*w,curb=w-(profile.sidewalkWidth??.15*w),margin=curb-a;
 const paint=a+.25*margin,gutter=a+.65*margin;
 check(a>0&&curb<w&&margin>EPS,'Invalid sidewalk cross-section');
 const bands=[-w,-curb,-gutter,-paint,-a,a,paint,gutter,curb,w];
 section={bands,curb,gutter,paint,asphalt:a,width:w};sections.set(profile,section);return section;
}
export function sidewalkOffset(profile){const s=crossSection(profile);return (s.curb+s.width)*.5}
function sectionHeight(r,s){r=Math.abs(r);return r>=s.curb-1e-9?SIDEWALK_RISE:r<=s.gutter+1e-9?0:SIDEWALK_RISE*(r-s.gutter)/(s.curb-s.gutter)}
function sectionMaterial(r,s){r=Math.abs(r);return r<=s.asphalt?3:r<=s.paint?4:r<=s.gutter?2:r<=s.curb?1:0}
const norm=(x,y)=>{const n=Math.hypot(x,y);check(n>EPS,'Degenerate tangent');return [x/n,y/n]};
const lerp=(a,b,t)=>a+(b-a)*t;
export function sampleEdge(graph,edge,lod='fine'){
 check(LODS.includes(lod),'Unknown LOD');
 let a=graph.getNode(edge.from),b=graph.getNode(edge.to);
 const g=edge.geometry||{};
 if(g.ports){
  a={x:g.ports[0][0],y:g.ports[0][1],z:a.z};b={x:g.ports[1][0],y:g.ports[1][1],z:b.z}
 }
 const dx=b.x-a.x,dy=b.y-a.y;
 check((a.z===0&&b.z===0)||edge.profile.engineered||edge.profile.bridge&&edge.kind==='line','Unsupported elevation');
 const flare=edge.profile.flare;
 let span=Math.hypot(dx,dy);
 let n=flare||edge.profile.engineered?Math.ceil(Math.hypot(dx,dy)/.2):1;
 if(edge.kind==='arc'){
  const r=Math.hypot(a.x-g.center[0],a.y-g.center[1]);
  span=r*Math.abs(g.sweep);
  n=Math.max(flare?Math.ceil(span/.2):2,Math.ceil(Math.abs(g.sweep)/(lod==='fine'?.12:.35)),Math.ceil(r*Math.abs(g.sweep)/(lod==='fine'?.30:.90)));
 }else if(edge.kind==='cubic'){
  const [c,d]=g.controls,L=Math.hypot(c[0]-a.x,c[1]-a.y)+Math.hypot(d[0]-c[0],d[1]-c[1])+Math.hypot(b.x-d[0],b.y-d[1]);
  n=Math.max(lod==='fine'?12:4,Math.ceil(L/(lod==='fine'?.30:.90)));
 }
 check(n<=2048,'Curve exceeds M1 sample budget');
 const out=[];
 for(let i=0;i<=n;i++){
  const t=i/n,u=1-t;let x,y,tx,ty;
  if(edge.kind==='line'){x=lerp(a.x,b.x,t);y=lerp(a.y,b.y,t);tx=dx;ty=dy}
  else if(edge.kind==='arc'){const ang=g.sweep*t,c=Math.cos(ang),s=Math.sin(ang),rx=a.x-g.center[0],ry=a.y-g.center[1];x=g.center[0]+rx*c-ry*s;y=g.center[1]+rx*s+ry*c;tx=-(y-g.center[1])*g.sweep;ty=(x-g.center[0])*g.sweep}
  else{const [c,d]=g.controls;x=u*u*u*a.x+3*u*u*t*c[0]+3*u*t*t*d[0]+t*t*t*b.x;y=u*u*u*a.y+3*u*u*t*c[1]+3*u*t*t*d[1]+t*t*t*b.y;tx=3*(u*u*(c[0]-a.x)+2*u*t*(d[0]-c[0])+t*t*(b.x-d[0]));ty=3*(u*u*(c[1]-a.y)+2*u*t*(d[1]-c[1])+t*t*(b.y-d[1]))}
  if(i===0){x=a.x;y=a.y}if(i===n){x=b.x;y=b.y}
  const [vx,vy]=norm(tx,ty);const row={x,y,z:lerp(a.z,b.z,edge.profile.engineered?t*t*(3-2*t):t),tx:vx,ty:vy};
  if(flare){
   const s=crossSection(edge.profile),distance=(flare.atStart?t:1-t)*span;
   const f=Math.max(0,1-distance/(flare.auxiliary?3:.85)),k=f*f*f*(10+f*(-15+6*f));
   row.mouthDistance=distance;
   const extra=flare.extraWidth??.32;
    const width=s.width+(flare.auxiliary?extra:0)*k;
   const asphalt=lerp(s.asphalt,s.width+(flare.auxiliary?extra-.04:-.04),k);
   const curb=width-lerp(s.width-s.curb,.02,k);
   row.section={...s,width,asphalt,curb,gutter:asphalt+(curb-asphalt)*.65,bands:[-width,-curb,-(asphalt+(curb-asphalt)*.65),-(asphalt+(curb-asphalt)*.25),-asphalt,...s.bands.slice(5)],inner:s}
  }
  if(edge.profile.transition){
   const [p,q]=edge.profile.transition,f=t*t*(3-2*t);
   row.section=crossSection({halfWidth:lerp(p.halfWidth,q.halfWidth,f),asphaltHalfWidth:lerp(p.asphaltHalfWidth,q.asphaltHalfWidth,f),sidewalkWidth:lerp(p.sidewalkWidth,q.sidewalkWidth,f)})
  }
  out.push(row);
 }
 return out;
}
const endpointCache=new WeakMap();
function endpointTangents(graph,e){
 let p=endpointCache.get(e);if(!p){const rows=sampleEdge(graph,e,'coarse');p=[rows[0],rows.at(-1)];endpointCache.set(e,p)}return p;
}
function planNode(graph,id,plans){
 if(plans.has(id))return plans.get(id);
 const node=graph.getNode(id);
 const arms=node.edgeIds.map(id=>{const e=graph.getEdge(id),rows=endpointTangents(graph,e),first=e.from===node.id,r=first?rows[0]:rows[1];return {edge:e,x:r.tx*(first?1:-1),y:r.ty*(first?1:-1),width:r.section?.width??e.profile.halfWidth}});
 let plan={node,arms,trim:0,patch:false};
 if(arms.length>1){
  if(arms.length===3&&arms.filter(a=>a.edge.profile.flare).length===2&&arms.some(a=>a.edge.profile.roadClass==='ramp')){
   plans.set(node.id,plan);return plan
  }
  const w=arms[0].width,uniform=arms.every(a=>Math.abs(a.width-w)<EPS);
  const smooth=uniform&&arms.length===2&&Math.abs(arms[0].x+arms[1].x)<EPS&&Math.abs(arms[0].y+arms[1].y)<EPS;
  if(!smooth){
   check(arms.every(a=>a.edge.kind!=='cubic'),'Cần đoạn thẳng ở miệng giao');
   if(uniform&&arms.every(a=>a.edge.kind==="line"&&(Math.abs(a.x)<EPS||Math.abs(a.y)<EPS))){
    check(new Set(arms.map(a=>Math.round(a.x)+':'+Math.round(a.y))).size===arms.length,'Duplicate junction approach');
    plan={node,arms,trim:w,patch:true};
   }else{
    for(const a of arms)a.angle=Math.atan2(a.y,a.x);
    arms.sort((a,b)=>a.angle-b.angle);
    const maxWidth=Math.max(...arms.map(a=>a.width));let trim=maxWidth;
    for(let i=0;i<arms.length;i++){
     const delta=arms[(i+1)%arms.length].angle-arms[i].angle+(i===arms.length-1?2*Math.PI:0);
     check(delta>.35,'Góc giao quá hẹp');
     trim=Math.max(trim,maxWidth/Math.tan(delta/2)+.015)
    }
    for(const a of arms)if(a.edge.kind==='arc'){
     const e=a.edge,first=e.from===id,rows=trimArc(graph,e,'fine',first?trim:0,first?0:trim);
     a.mouth=first?rows[0]:rows.at(-1);a.sign=first?1:-1
    }
    plan={node,arms,trim,patch:true,radial:true};
   }
  }
 }
 plans.set(node.id,plan);return plan;
}
function clipPolygon(poly,box,bounds){
 if(!box)return poly;
 const [x0,y0,x1,y1]=bounds;
 if(x0>=box[0]&&x1<=box[2]&&y0>=box[1]&&y1<=box[3])return poly;
 for(const [axis,value,sign] of [[0,box[0],1],[0,box[2],-1],[1,box[1],1],[1,box[3],-1]]){
  if(!poly.length)break;const next=[];let a=poly.at(-1),inside=(a[axis]-value)*sign>=0;
  for(const b of poly){const keep=(b[axis]-value)*sign>=0;if(inside!==keep){const t=(value-a[axis])/(b[axis]-a[axis]),q=[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];if(a.length===5){q.push(lerp(a[3],b[3],t),lerp(a[4],b[4],t))}
  q[axis]=value;next.push(q)}if(keep)next.push(b);a=b;inside=keep}
  poly=next;
 }
 return poly;
}
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
// Float32 keys, exact equality, open addressing. No coordinate quantization beyond GPU precision.
class Mesh{
 constructor(box=null,profile=null){
  this.box=box;this.profile=profile;this.vertices=[];this.indices=[];
  this.slots=new Uint32Array(128);this.bits=new Uint32Array(3);this.floats=new Float32Array(this.bits.buffer);
 }
 hash(x,y,z,material){
  this.floats[0]=x===0?0:x;this.floats[1]=y===0?0:y;this.floats[2]=z===0?0:z;
  let h=Math.imul(this.bits[0]^0x9e3779b9,0x85ebca6b)^Math.imul(this.bits[1],0xc2b2ae35)^Math.imul(this.bits[2]^material,0x27d4eb2d);
  h=Math.imul(h^(h>>>16),0x7feb352d);return (h^(h>>>15))>>>0;
 }
 grow(){
  const v=this.vertices,slots=new Uint32Array(this.slots.length*2),mask=slots.length-1;
  for(let j=0;j<v.length;j+=STRIDE){
   let k=this.hash(v[j],v[j+1],v[j+2],v[j+3])&mask;
   while(slots[k])k=(k+1)&mask;slots[k]=j/STRIDE+1;
  }
  this.slots=slots;
 }
 vertex(p,material){
  // Asphalt has 22 free fraction bits between material IDs 3 and 4.
  // Encode only after clipping, so adjacent chunks retain identical dash phase.
  if(material===3&&p.length===5){
   const station=Math.round(p[3]*8),lateral=Math.round(p[4]*96)+512;
   check(station>=0&&station<4096&&lateral>0&&lateral<1024,'Lane coordinate outside packet range');
   material=3+(station*1024+lateral)/4194304
  }
  // Auxiliary mouth coordinates, encoded after clipping. No extra draw or overlay.
  if(material===5&&p.length===5){
   const station=Math.round(p[3]*64),lateral=Math.round(p[4]*256)+512;
   check(station>=0&&station<1024&&lateral>0&&lateral<1024,'Mouth coordinate outside packet range');
   material=5+(station*1024+lateral)/1048576;
  }
  const x=Math.fround(p[0]),y=Math.fround(p[1]),z=Math.fround(p[2]),v=this.vertices;
  if((v.length/STRIDE+1)*2>this.slots.length)this.grow();
  const mask=this.slots.length-1;let k=this.hash(x,y,z,material)&mask;
  while(this.slots[k]){
   const i=this.slots[k]-1,j=i*STRIDE;
   if(v[j]===x&&v[j+1]===y&&v[j+2]===z&&v[j+3]===material)return i;
   k=(k+1)&mask;
  }
  const i=v.length/STRIDE;this.slots[k]=i+1;v.push(x,y,z,material);return i;
 }
 polygon(points,material,bounds){
  const f=this.profile;let t=f?performance.now():0;
  const p=clipPolygon(points,this.box,bounds);
  if(f){f.polygons++;f.clipMs+=performance.now()-t}
  if(p.length<3)return;
  let a=-1,prior=-1;
  for(let i=1;i+1<p.length;i++){
   t=f?performance.now():0;const area=material>=6&&material!==16?cross(...[p[0],p[i],p[i+1]].map(([x,y,z])=>[x-y,(x+y)*.5-z])):cross(p[0],p[i],p[i+1]);
   if(f)f.triangleMs+=performance.now()-t;
   if(Math.abs(area)<EPS){prior=-1;continue}
   t=f?performance.now():0;
   if(a<0)a=this.vertex(p[0],material);
   const b=prior<0?this.vertex(p[i],material):prior,c=this.vertex(p[i+1],material);prior=c;
   if(f)f.dedupMs+=performance.now()-t;
   t=f?performance.now():0;
   if(a!==b&&b!==c&&a!==c){if(area>0)this.indices.push(a,b,c);else this.indices.push(a,c,b)}
   if(f)f.triangleMs+=performance.now()-t;
  }
 }
 finish(){const t=this.profile?performance.now():0,vertices=new Float32Array(this.vertices),indices=vertices.length/STRIDE>65536?new Uint32Array(this.indices):new Uint16Array(this.indices);if(this.profile)this.profile.packMs+=performance.now()-t;return {vertices,indices,vertexCount:vertices.length/STRIDE,indexCount:indices.length}}
}
const offset=(r,w)=>[r.x-r.ty*w,r.y+r.tx*w,r.z];

// Use the same fine-LOD strip geometry as the renderer. Bounds are only a broad phase.
function polygonRecord(p){
 const xs=p.map(v=>v[0]),ys=p.map(v=>v[1]);
 return {p,x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)};
}
function roadSurface(graph,edge,includeJunctions){
 const rows=sampleEdge(graph,edge,'fine'),w=edge.profile.halfWidth,quads=[];
 for(let i=0;i+1<rows.length;i++){
  const a=rows[i],b=rows[i+1],wa=a.section?.width??w,wb=b.section?.width??w;
  const p=[offset(a,-wa),offset(b,-wb),offset(b,b.section?.inner?.width??wb),offset(a,a.section?.inner?.width??wa)];
  check(cross(p[0],p[1],p[2])>EPS&&cross(p[0],p[2],p[3])>EPS,'Folded ribbon; curvature too tight');
  quads.push(polygonRecord(p));
 }
 if(includeJunctions){
  const plans=new Map();
  for(const id of [edge.from,edge.to]){
   const plan=planNode(graph,id,plans),node=plan.node;
   if(plan.radial){for(const [poly] of junctionPolygons(plan))quads.push(polygonRecord(poly))}
   else if(plan.patch){const {x,y}=node,r=plan.trim;quads.push(polygonRecord([[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r]]))}
  }
 }
 return quads.sort((a,b)=>a.x0-b.x0);
}
function positiveOverlap(a,b){
 // Separating-axis test for the convex strip quads. Edge-only contact is not overlap.
 for(const p of [a,b])for(let i=0;i<p.length;i++){
  const q=p[(i+1)%p.length],dx=q[0]-p[i][0],dy=q[1]-p[i][1],len=Math.hypot(dx,dy);
  if(len<=EPS)continue;
  const x=-dy/len,y=dx/len,project=v=>v[0]*x+v[1]*y;
  const u=a.map(project),v=b.map(project);
  if(Math.min(Math.max(...u),Math.max(...v))-Math.max(Math.min(...u),Math.min(...v))<=EPS)return false;
 }
 return true;
}
export function findSurfaceConflict(graph,draftGraph,edge,allowed){
 const candidates=graph.getEdgesInBounds(edge.bounds).filter(e=>!allowed.has(e.id));
 if(!candidates.length)return null;
 const proposed=roadSurface(draftGraph,edge,false);
 for(const e of candidates){
  for(const [x,y,z] of e.profile.piers??[]){
   const r=.2;
   if(proposed.some(a=>a.p.some(p=>p[2]>=0&&p[2]<z-.1)&&positiveOverlap(a.p,[[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r]])))return e.id
  }
  const existing=roadSurface(graph,e,true);let first=0;
  for(const a of proposed){
   while(first<existing.length&&existing[first].x1<=a.x0+EPS)first++;
   for(let j=first;j<existing.length&&existing[j].x0<a.x1-EPS;j++){
    const b=existing[j];
    if(b.x1<=a.x0+EPS||b.y1<=a.y0+EPS||b.y0>=a.y1-EPS)continue;
    if(positiveOverlap(a.p,b.p)){
     const z=q=>q.p.map(p=>p[2]??0),x=z(a),y=z(b);
     if(Math.max(...x)+.9<=Math.min(...y)||Math.max(...y)+.9<=Math.min(...x))continue;
     return e.id
    }
   }
  }
 }
 return null;
}
function ribbon(rows,profile,ghost=false){
 const s=crossSection(profile),width=s.width,first=rows[0],last=rows.at(-1);
 // A cardinal two-way street has a world-phase yellow centre mark.
 const divided=profile.roadClass==='divided',ramp=profile.roadClass==='ramp';
 const lanePaint=divided||ghost&&!ramp&&(profile.laneCount??2)>1;
 let station=ghost?0:profile.station??0;

 const centre=!ghost&&profile.direction!=='oneway'&&(!profile.laneCount||profile.laneCount===2)&&rows.length===2&&(Math.abs(first.x-last.x)<EPS||Math.abs(first.y-last.y)<EPS);
 const offsets=ramp?[-width,-s.asphalt,-s.asphalt+.037,-s.asphalt+.051,-s.asphalt+.065,s.asphalt-.065,s.asphalt-.051,s.asphalt-.037,s.asphalt,width]:centre?[...s.bands.slice(0,5),-.012,.012,...s.bands.slice(5)]:s.bands;
 const mats=ramp?[0,3,4,3,3,3,4,3,0]:centre?[0,1,2,4,3,5,3,4,2,1,0]:materials,polys=[];
 const section=r=>{
  const band=r.section??s;
  const cuts=r.section?band.bands:offsets;
  return cuts.map(w=>{const p=offset(r,w);p[2]+=ramp?(Math.abs(w)>s.asphalt+EPS?SIDEWALK_RISE:0):sectionHeight(w,w>0&&band.inner?band.inner:band);return p})
 };
 let a=section(rows[0]);
 for(let i=1;i<rows.length;i++){
  const b=section(rows[i]);
  const nextStation=lanePaint?station+Math.hypot(rows[i].x-rows[i-1].x,rows[i].y-rows[i-1].y):0;
  for(let j=0;j<mats.length;j++){
   let p=[a[j],b[j],b[j+1],a[j+1]];
   check(cross(p[0],p[1],p[2])>EPS&&cross(p[0],p[2],p[3])>EPS,'Folded ribbon; curvature too tight');
   // Preview borders are cut from the existing outer band, never overlaid.
   if(ghost&&(j===0||j===mats.length-1)){
    const inward=(outer,inner)=>{
     const d=Math.hypot(inner[0]-outer[0],inner[1]-outer[1]);
     return outer.map((v,k)=>lerp(v,inner[k],Math.min(.035/Math.max(EPS,d),.7)));
    };
    if(j===0){
     const a0=inward(p[0],p[3]),b0=inward(p[1],p[2]);
     polys.push([[p[0],p[1],b0,a0],16]);p=[a0,b0,p[2],p[3]];
    }else{
     const a0=inward(p[3],p[0]),b0=inward(p[2],p[1]);
     polys.push([[a0,b0,p[2],p[3]],16]);p=[p[0],p[1],b0,a0];
    }
   }
   if(lanePaint&&mats[j]===3){
    // Separate the widened asphalt from the original running lanes. The two
    // polygons share a boundary and replace the previous single asphalt quad.
    if(profile.flare?.auxiliary){
     const r0=rows[i-1],r1=rows[i],a0=r0.section.asphalt-s.asphalt,a1=r1.section.asphalt-s.asphalt;
     if(Math.max(a0,a1)>EPS){
      const q0=offset(r0,-s.asphalt),q1=offset(r1,-s.asphalt);
      const uv=(v,r,l)=>[...v,Math.min(3,r.mouthDistance),s.width-l];
      polys.push([[uv(a[j],r0,r0.section.asphalt),uv(b[j],r1,r1.section.asphalt),uv(q1,r1,s.asphalt),uv(q0,r0,s.asphalt)],5]);
      p=[q0,q1,b[j+1],a[j+1]];
     }
    }
    for(const k of [0,1,2,3]){
     const end=k===1||k===2,r=rows[end?i:i-1],section=r.section??s;
     const pitch=profile.transition?lerp(.34,.585/2,(section.width-.65)/.35):2*s.asphalt/(profile.laneCount??2);
     const phase=ghost?Math.floor(station/480)*480:0;
     p[k]=[...p[k],(end?nextStation:station)-phase,(k<2&&profile.flare?.auxiliary?-s.asphalt:section.bands[k<2?4:5])/pitch]
    }
   }
   polys.push([p,mats[j]]);
  }
  a=b;station=nextStation;
 }
 if(profile.engineered&&profile.bridge&&!ghost){
  const sides=[-1,1],width=(r,k)=>k<0?-(r.section?.width??s.width):s.width;
  const point=(r,k,h)=>{const p=offset(r,width(r,k));p[2]=Math.max(.001,p[2]+h);return p};
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i];
   if(profile.roadClass==='divided'&&!profile.transition){
    polys.push([[point(a,1,.03),point(b,1,.03),offset(b,s.width+.15),offset(a,s.width+.15)],7])
   }
   for(const side of sides)polys.push([[point(a,side,SIDEWALK_RISE),point(b,side,SIDEWALK_RISE),point(b,side,-.19),point(a,side,-.19)],6])
  }
  const post=(x,y,z,w)=>{
   const ring=h=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+w*a,y+w*b,h]);
   const bottom=ring(.01),top=ring(z-.025);
   for(let i=0;i<4;i++){const j=(i+1)%4;polys.push([[bottom[i],bottom[j],top[j],top[i]],i%2?7:8])}
  };
  for(const [x,y,z] of profile.piers??[])post(x,y,z,profile.roadClass==='ramp'?.092:.18);
 }
 if(profile.tunnel&&!ghost){
  for(const [poly] of polys)for(const p of poly)if(p[2]<0)p[2]=Math.max(p[2],-1.4);
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i];
   if((a.z<-.46)!==(b.z<-.46)){
    const port=(w,z)=>{const p=offset(a,w);p[2]=z;return p};
    for(const side of [-1,1]){
     const w=side*width;
     polys.push([[port(w,.02),port(w,.5),port(w*.83,.5),port(w*.83,.02)],7])
    }
    polys.push([[port(-width,.42),port(width,.42),port(width,.55),port(-width,.55)],6])
   }
  }
 }
 return polys;
}
function trimArc(graph,e,lod,start,end){
 const a=graph.getNode(e.from),[x,y]=e.geometry.center,r=Math.hypot(a.x-x,a.y-y),length=r*Math.abs(e.geometry.sweep);
 check(length>start+end+.02,'Cung quá ngắn cho nút giao');
 const angle=Math.atan2(a.y-y,a.x-x),turn=Math.sign(e.geometry.sweep);
 const at=d=>({x:x+r*Math.cos(angle+turn*d/r),y:y+r*Math.sin(angle+turn*d/r),z:a.z});
 return sampleEdge({getNode:id=>at(id===e.from?start:length-end)},{...e,geometry:{center:[x,y],sweep:turn*(length-start-end)/r}},lod)
}
function trimRows(rows,start,end){
 if(!start&&!end)return rows;check(rows.length===2,'M1 trim only straight edges');
 const [a,b]=rows;check(Math.hypot(b.x-a.x,b.y-a.y)>start+end+EPS,'Edge too short for junction mouth');
 const slope=(b.z-a.z)/Math.hypot(b.x-a.x,b.y-a.y);
 return [{...a,x:a.x+a.tx*start,y:a.y+a.ty*start,z:a.z+slope*start},{...b,x:b.x-b.tx*end,y:b.y-b.ty*end,z:b.z-slope*end}];
}
// Disjoint quadrants with concentric curb ribbons, no overlay polygons.
// The boundaries on each approach match the same straight ribbon section.
export function junctionPolygons(plan){
 if(!plan.patch)return [];
 if(plan.radial)return radialJunction(plan);
 const {node,arms}=plan,s=crossSection(arms[0].edge.profile),w=s.width,bands=[0,s.asphalt,s.paint,s.gutter,s.curb],mats=[3,4,2,1];
 const polygons=[],steps=4,angles=Array.from({length:steps+1},(_,i)=>i*Math.PI/(2*steps));
 const side=(x,y)=>arms.some(a=>Math.abs(a.x-x)<EPS&&Math.abs(a.y-y)<EPS);
 const h=r=>sectionHeight(r,s);
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const armX=side(sx,0),armY=side(0,sy);
  const add=(points,mat)=>polygons.push([points.map(([x,y,z])=>[node.x+sx*x,node.y+sy*y,node.z+z]),mat]);
  const rect=(x0,y0,x1,y1,z00,z10,z11,z01,mat)=>add([[x0,y0,z00],[x1,y0,z10],[x1,y1,z11],[x0,y1,z01]],mat);
  if(armX&&armY){
   // A fillet centered inside the sidewalk, with shared bevel boundaries.
   const C=s.curb+Math.min(.10,(w-s.curb)*.5);
   const arc=b=>angles.map((t,i)=>i===0?[b,C,h(b)]:i===steps?[C,b,h(b)]:[C-(C-b)*Math.cos(t),C-(C-b)*Math.sin(t),h(b)]);
   const arcs=bands.slice(1).map(arc);
   add([[0,0,0],[C,0,0],...arcs[0].slice().reverse(),[0,C,0]],3);
   for(let j=1;j<arcs.length;j++)for(let i=0;i<steps;i++)add([arcs[j-1][i],arcs[j-1][i+1],arcs[j][i+1],arcs[j][i]],mats[j]);
   const top=h(s.curb);add([[C,C,top],...arcs.at(-1)],0);
   const borders=[...bands,C];
   for(let j=0;j+1<borders.length;j++){
    const a=borders[j],b=borders[j+1],za=h(a),zb=h(b),mat=j<4?mats[j]:0;
    rect(C,a,w,b,za,za,zb,zb,mat);
    rect(a,C,b,w,za,zb,zb,za,mat);
   }
   rect(C,C,w,w,top,top,top,top,0);
  }else if(armX||armY){
   const borders=[...bands,w];
   for(let j=0;j+1<borders.length;j++){
    const a=borders[j],b=borders[j+1],za=h(a),zb=h(b),mat=j<4?mats[j]:0;
    if(armX)rect(0,a,w,b,za,za,zb,zb,mat);
    else rect(a,0,b,w,za,zb,zb,za,mat);
   }
  }else{
   // Closed corner of an elbow: radial curb, then the outer square walk.
   const arc=b=>angles.map((t,i)=>i===0?[b,0,h(b)]:i===steps?[0,b,h(b)]:[b*Math.cos(t),b*Math.sin(t),h(b)]);
   const arcs=bands.slice(1).map(arc);
   add([[0,0,0],...arcs[0]],3);
   for(let j=1;j<arcs.length;j++)for(let i=0;i<steps;i++)add([arcs[j-1][i],arcs[j-1][i+1],arcs[j][i+1],arcs[j][i]],mats[j]);
   const outer=angles.map(t=>{const x=Math.cos(t),y=Math.sin(t),r=w/Math.max(x,y);return [r*x,r*y,h(s.curb)]});
   for(let i=0;i<steps;i++)add([arcs.at(-1)[i],outer[i],outer[i+1],arcs.at(-1)[i+1]],0);
  }
 }
 return polygons;
}
export function chunkBounds(key,size){const [x,y]=key.split(':').map(Number);return [x*size,y*size,(x+1)*size,(y+1)*size]}
export function allRoadChunks(graph){return graph.works?[...new Set([...graph.edgeChunkKeys(),...graph.works.bins.keys()])]:graph.edgeChunkKeys()}
// Immutable edge identity + endpoint trims determine ribbon geometry.
// Cache typed clipped fragments; raw polygon work is scoped to one rebuild.
const featurePackets=new WeakMap(),edgePackets=new WeakMap(),junctionPackets=new WeakMap(),graphCaches=new WeakMap();
const CACHE_BYTES=32*1024*1024,CACHE_ITEMS=40000;
function cacheFor(graph){let c=graphCaches.get(graph);if(!c){c={lru:new Map(),bytes:0};graphCaches.set(graph,c)}return c}
export function packetCacheStats(graph){const c=cacheFor(graph);return {bytes:c.bytes,entries:c.lru.size,budgetBytes:CACHE_BYTES,budgetEntries:CACHE_ITEMS}}
function touch(cache,p,group,key){
 const prior=cache.lru.get(p);
 if(prior){cache.lru.delete(p);cache.lru.set(p,prior);return}
 const bytes=p.vertices.byteLength+p.indices.byteLength;cache.lru.set(p,{group,key,bytes});cache.bytes+=bytes;
 while(cache.bytes>CACHE_BYTES||cache.lru.size>CACHE_ITEMS){
  const [first,r]=cache.lru.entries().next().value;cache.lru.delete(first);cache.bytes-=r.bytes;
  if(r.group.get(r.key)===first)r.group.delete(r.key);
 }
}
// Replace rebuild-local raw polygon lists with chunk bins, preserving insertion order.
// One bounds scan per polygon; no extra persistent cache or geometry approximation.
function binPolygons(polys,work,stats){
 const bins=new Map(),size=work.size;
 stats.rawPolygons+=polys.length;
 for(const record of polys){
  const [poly]=record;let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(const p of poly){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])}
  record[2]=[x0,y0,x1,y1];
  let lx=Math.floor(x0/size),ly=Math.floor(y0/size),hx=Math.floor(x1/size),hy=Math.floor(y1/size);
  if(x0<lx*size)lx--;if(y0<ly*size)ly--;
  if(x1>(hx+1)*size)hx++;if(y1>(hy+1)*size)hy++;
  for(let y=ly;y<=hy;y++)for(let x=lx;x<=hx;x++){
   if(x1<=x*size||x0>=(x+1)*size||y1<=y*size||y0>=(y+1)*size)continue;
   const key=x+':'+y;if(!work.keys.has(key))continue;
   let bin=bins.get(key);if(!bin)bins.set(key,bin=[]);bin.push(record);stats.polygonChunkRefs++;
  }
 }
 return bins;
}
function getPacket(group,key,box,profile,stats,work,cache,make){
 let p=group.get(key);
 if(p){stats.packetHits++;touch(cache,p,group,key);return p}
 if(!work.groups.has(group)){
  const t=profile?performance.now():0,polys=make();
  if(profile)profile.geometryMs+=performance.now()-t;
  const b=profile?performance.now():0;work.groups.set(group,binPolygons(polys,work,stats));
  if(profile)profile.binMs+=performance.now()-b;
 }
 const mesh=new Mesh(box,profile),bin=work.groups.get(group).get(key);
 if(bin){stats.clipPolygons+=bin.length;for(const [poly,mat,bounds] of bin)mesh.polygon(poly,mat,bounds)}
 p=mesh.finish();group.set(key,p);touch(cache,p,group,key);stats.packetMisses++;stats.packetBytesBuilt+=p.vertices.byteLength+p.indices.byteLength;return p;
}
function edgePacket(graph,edge,pa,pb,lod,key,box,profile,stats,work,cache){
 let entry=edgePackets.get(edge);
 if(!entry||entry.start!==pa.trim||entry.end!==pb.trim){
  entry={start:pa.trim,end:pb.trim,levels:new Map()};edgePackets.set(edge,entry);
 }
 const level=edge.kind==='line'?'line':lod;let group=entry.levels.get(level);
 if(!group){group=new Map();entry.levels.set(level,group)}
 return getPacket(group,key,box,profile,stats,work,cache,()=>ribbon(edge.kind==="arc"&&(pa.trim||pb.trim)?trimArc(graph,edge,lod,pa.trim,pb.trim):trimRows(sampleEdge(graph,edge,lod),pa.trim,pb.trim),edge.profile));
}
function junctionPacket(plan,key,box,profile,stats,work,cache){
 if(!plan.patch)return null;
 const refs=plan.arms.map(a=>a.edge),owner=refs[0];
 let nodes=junctionPackets.get(owner);if(!nodes){nodes=new Map();junctionPackets.set(owner,nodes)}
 let entry=nodes.get(plan.node.id);
 if(!entry||entry.refs.length!==refs.length||entry.refs.some((e,i)=>e!==refs[i])){
  entry={refs,chunks:new Map()};nodes.set(plan.node.id,entry);
 }
 return getPacket(entry.chunks,key,box,profile,stats,work,cache,()=>junctionPolygons(plan));
}
// Chunk output is now an immutable packet manifest, not a concatenated mesh.
export function buildChunks(graph,keys,profile=null,stats={},cacheOwner=graph){
 if(profile)Object.assign(profile,{polygons:0,clipMs:0,triangleMs:0,dedupMs:0,packMs:0,geometryMs:0,binMs:0});
 Object.assign(stats,{packetHits:0,packetMisses:0,packetBytesBuilt:0,packetVerticesAssembled:0,packetRefs:0,rawPolygons:0,polygonChunkRefs:0,clipPolygons:0});
 const plans=new Map(),work={groups:new Map(),keys:new Set(keys),size:graph.chunkSize},out=new Map(),cache=cacheFor(cacheOwner);
 for(const key of work.keys){
  const box=chunkBounds(key,graph.chunkSize),edges=graph.getEdgesInBounds(box),nodes=new Set(),levels={};
  for(const lod of LODS){
   const packets=new Map();let vertexCount=0,indexCount=0,bytes=0;
   const put=(id,p)=>{if(!p?.indexCount)return;packets.set(id,p);vertexCount+=p.vertexCount;indexCount+=p.indexCount;bytes+=p.vertices.byteLength+p.indices.byteLength;stats.packetRefs++};
   for(const f of cacheOwner.works?.bins.get(key)??[]){
    let group=featurePackets.get(f);
    if(!group)featurePackets.set(f,group=new Map());
    put('w:'+f.id,getPacket(group,key,box,profile,stats,work,cache,()=>worksGeometry(f)))
   }
   for(const edge of edges){
    const pa=planNode(graph,edge.from,plans),pb=planNode(graph,edge.to,plans);nodes.add(edge.from);nodes.add(edge.to);
    put('e:'+edge.id,edgePacket(graph,edge,pa,pb,lod,key,box,profile,stats,work,cache));
   }
   for(const id of nodes)put('n:'+id,junctionPacket(plans.get(id),key,box,profile,stats,work,cache));
   levels[lod]={packets,vertexCount,indexCount,bytes};
  }
  out.set(key,levels);
 }
 return out;
}
export function buildGhost(graph,edge){const mesh=new Mesh();for(const [poly,mat] of ribbon(sampleEdge(graph,edge,'fine'),edge.profile,true))mesh.polygon(poly,mat);return mesh.finish()}
export function meshTotals(chunks){
 const total={chunks:chunks.size,coarse:{vertices:0,indices:0,bytes:0,draws:0},fine:{vertices:0,indices:0,bytes:0,draws:0}};
 for(const levels of chunks.values())for(const lod of LODS){const m=levels[lod],t=total[lod];t.vertices+=m.vertexCount;t.indices+=m.indexCount;t.bytes+=m.bytes;t.draws+=Number(m.indexCount>0)}return total;
}

// One disjoint angular sector per approach and one per intervening curb.
function radialJunction({node,arms,trim}){
 const out=[],origin=[node.x,node.y,node.z];
 const mouth=(a,side)=>{
  const s=crossSection(a.edge.profile);
  return [s.asphalt,s.paint,s.gutter,s.curb,s.width].map(w=>a.mouth?offset({...a.mouth,z:node.z+sectionHeight(w,s)},a.sign*side*w):[
   node.x+trim*a.x-side*w*a.y,node.y+trim*a.y+side*w*a.x,node.z+sectionHeight(w,s)])
 };
 for(let i=0;i<arms.length;i++){
  const a=arms[i],b=arms[(i+1)%arms.length],left=mouth(a,1),right=mouth(b,-1);
  out.push([[origin,mouth(a,-1)[0],left[0]],3]);
  const angle=b.angle-a.angle+(i===arms.length-1?Math.PI*2:0);
  // Round the back of a bend with a fan. Every ring shares the same cuts.
  const cuts=angle<=Math.PI?1:Math.ceil((angle-Math.PI/1.5)/.24);
  let prev=left;
  for(let j=1;j<=cuts;j++){
   const t=j/cuts,theta=a.angle+Math.PI/3+t*(angle-2*Math.PI/3);
   const next=j===cuts?right:left.map(([x,y,z],k)=>{
    const radius=Math.hypot(x-node.x,y-node.y);
    return [node.x+radius*Math.cos(theta),node.y+radius*Math.sin(theta),z]
   });
   out.push([[origin,prev[0],next[0]],3]);
   for(let k=0;k<4;k++)out.push([[prev[k],prev[k+1],next[k+1],next[k]],[4,2,1,0][k]]);
   prev=next;
  }
 }
 return out
}

// Deck supports belong to the edge transaction. Keep the same anchors at both LODs.
export function locatePiers(graph,draft,e,allowed){
 const rows=sampleEdge(draft,e),out=[];
 let d=0;
 for(let i=1;i+1<rows.length;i++){
  const {x,y,z}=rows[i];
  d+=Math.hypot(x-rows[i-1].x,y-rows[i-1].y);
  if(d<3.2||z<.42)continue;
  const blocked=graph.getEdgesInBounds([x-.32,y-.32,x+.32,y+.32]).some(q=>{
   if(allowed.has(q.id)||q.profile.tunnel)return false;
   const line=sampleEdge(graph,q);
   return line.some((r,k)=>{
    if(!k||r.z>=z-.1)return false;
    const a=line[k-1],dx=r.x-a.x,dy=r.y-a.y,t=Math.min(1,Math.max(0,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));
    return Math.hypot(a.x+dx*t-x,a.y+dy*t-y)<q.profile.halfWidth+.3
   })
  });
  if(!blocked){out.push([x,y,z]);d=0}
 }
 return out
}
