import {check} from '../../v8-m31-test/lab/graph.js';
import {sampleEdge,crossSection,sidewalkOffset,SIDEWALK_RISE} from '../../v8-m32f-test/lab/meshBuilder.js';
export function cellCoverage(bounds,margin){
 const out=[],loX=Math.max(0,Math.ceil((bounds[0]-4-margin)/4-1e-9)),hiX=Math.min(29,Math.floor((bounds[2]+margin)/4+1e-9)),loY=Math.max(0,Math.ceil((bounds[1]-4-margin)/4-1e-9)),hiY=Math.min(29,Math.floor((bounds[3]+margin)/4+1e-9));
 for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++)if(bounds[0]<=x*4+4+margin&&bounds[2]>=x*4-margin&&bounds[1]<=y*4+4+margin&&bounds[3]>=y*4-margin)out.push(y*30+x);
 return out;
}
export class LampIndex{
 constructor(){this.edges=new Map();this.junctions=new Map();this.cells=Array.from({length:900},()=>({edges:new Map(),junctions:new Map()}));this.row=0}
 update(kind,id,value,dirty){
  const map=this[kind],prev=map.get(id);
  if(kind==='junctions'&&prev&&value&&prev.value.x===value.x&&prev.value.y===value.y&&prev.value.z===value.z)return;
  if(prev?.value===value||(!prev&&!value))return;
  if(prev){for(const i of prev.cells){this.cells[i][kind].delete(id);dirty?.add(i)}map.delete(id)}
  if(value){const b=kind==='edges'?value.bounds:[value.x,value.y,value.x,value.y],cells=cellCoverage(b,kind==='edges'?1.5:.9);map.set(id,{value,cells});for(const i of cells){this.cells[i][kind].set(id,value);dirty?.add(i)}}
 }
 indexRow(graph){
  const y=4*this.row++;
  for(const e of graph.getEdgesInBounds([-1.5,y-1.5,121.5,y+5.5]))if(!this.edges.has(e.id))this.update('edges',e.id,e);
  for(const n of graph.getNodesInBounds([-.9,y-.9,120.9,y+4.9]))if(n.edgeIds.length>2&&!this.junctions.has(n.id))this.update('junctions',n.id,n);
  return this.row===30;
 }
 refresh(graph,change){
  const dirty=new Set();
  for(const id of change.edgeIds)this.update('edges',id,graph.getEdge(id),dirty);
  for(const id of change.nodeIds){const n=graph.getNode(id);this.update('junctions',id,n&&n.edgeIds.length>2?n:null,dirty)}
  return [...dirty].sort((a,b)=>a-b);
 }
 inputs(i){
  const c=this.cells[i],sort=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
  return {edges:[...c.edges.values()].sort(sort),junctions:[...c.junctions.values()].sort(sort)};
 }
}
function closest(rows,x,y){
 let best=null;
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i],dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;if(l<1e-10)continue;
  const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/l)),qx=a.x+t*dx,qy=a.y+t*dy,d2=(x-qx)**2+(y-qy)**2;
  if(!best||d2<best.d2){const len=Math.sqrt(l);best={qx,qy,z:a.z+(b.z-a.z)*t,d2,tx:dx/len,ty:dy/len}}
 }return best;
}
export function chooseLamp(inputs,cx,cy,rowsFor,occupied){
 const x0=cx*4,y0=cy*4,px=x0+2,py=y0+2,candidates=[],{edges,junctions}=inputs;
 const samples=edges.map(e=>rowsFor(e));
 for(let i=0;i<edges.length;i++){
  const e=edges[i];if(e.profile.tunnel||e.profile.roadClass==='roundabout')continue;
  const q=closest(samples[i],px,py);if(!q||q.d2>6.25||q.z<-.01)continue;
  const side=((px-q.qx)*(-q.ty)+(py-q.qy)*q.tx)>=0?1:-1,ox=-q.ty*side,oy=q.tx*side,off=sidewalkOffset(e.profile);
  const x=q.qx+ox*off,y=q.qy+oy*off;
  if(x<x0||x>=x0+4||y<y0||y>=y0+4)continue;
  candidates.push({i,x,y,z:q.z,nx:-ox,ny:-oy,score:q.d2});
 }
 // Stable tie break: same lexicographic edge order as RC1. Stop at the first valid candidate.
 candidates.sort((a,b)=>a.score-b.score||a.i-b.i);
 for(const q of candidates){
  const {x,y,z}=q;
  if(occupied?.([x-.06,y-.06,x+.06,y+.06]))continue;
  if(junctions.some(n=>Math.abs(n.z-z)<.4&&Math.hypot(x-n.x,y-n.y)<.9))continue;
  let blocked=false;
  for(let i=0;i<edges.length;i++){
   if(i===q.i||edges[i].id===edges[q.i].id)continue;
   // Only the carriageway, gutter and curb are obstacles; the flat walk is a valid support.
   // A 0.02-world-unit pole clearance also fits the narrow synthetic sidewalk.
   const e=edges[i],r=crossSection(e.profile).curb+.02,b=e.bounds;
   if(b&&(x<b[0]-.02||y<b[1]-.02||x>b[2]+.02||y>b[3]+.02))continue;
   const other=closest(samples[i],x,y);if(other&&Math.abs(other.z-z)<.3&&other.d2<r*r){blocked=true;break}
  }
  if(!blocked)return [x,y,z+SIDEWALK_RISE,q.nx,q.ny,1];
 }
 return [0,0,0,0,0,0];
}
const GRID=30,STRIDE=6,SLOTS=GRID*GRID;
const VS=`#version 300 es
precision highp float;
layout(location=0) in vec3 base;
layout(location=1) in vec3 facing;
uniform vec4 camera;
uniform float height;
uniform highp int pass;
out highp vec2 local;
flat out highp int part;
const vec2 corners[6]=vec2[6](vec2(0,0),vec2(1,0),vec2(0,1),vec2(0,1),vec2(1,0),vec2(1,1));
vec2 iso(vec2 p){return vec2(p.x-p.y,(p.x+p.y)*.5);}
void main(){
 vec2 q=corners[gl_VertexID%6],dir=iso(facing.xy),p=iso(base.xy-camera.xy)-vec2(0.,base.z);
 part=gl_VertexID/6;local=q*2.-1.;
 float depth=base.x+base.y+base.z+.025;
 if(pass==0){
  p+=dir*.245+local*vec2(.84,.42);depth+=dot(facing.xy,vec2(.245))+(local.y*.84);
 }else if(pass==2){
  p+=dir*.245+vec2(0.,-.56)+local*.24;
 }else{
  vec2 a,b;float w;
  if(part==0){a=vec2(0.,0.);b=vec2(0.,-.52);w=.023;}
  else if(part==1){a=vec2(0.,-.50);b=dir*.085+vec2(0.,-.562);w=.018;}
  else if(part==2){a=dir*.085+vec2(0.,-.562);b=dir*.245+vec2(0.,-.58);w=.016;}
  else{a=dir*.205+vec2(0.,-.58);b=dir*.295+vec2(0.,-.58);w=.035;}
  vec2 d=b-a,n=normalize(vec2(-d.y,d.x));p+=mix(a,b,q.x)+n*((q.y-.5)*w);
 }
 gl_Position=vec4(p*camera.z*vec2(2./camera.w,-2./height),-depth/512.,1.);
 if(facing.z<.5)gl_Position=vec4(2.,2.,0.,1.);
}`;
const FS=`#version 300 es
precision mediump float;
uniform highp int pass;
uniform highp float night;
in highp vec2 local;
flat in highp int part;
out vec4 color;
void main(){
 if(pass==1){vec3 c=part==3?vec3(.64,.71,.73):vec3(.43,.49,.50);
  c=mix(c,c*vec3(.48,.55,.68),night);
  if(part==3&&local.y>.15)c=mix(c,vec3(1.,.89,.53),night);
  color=vec4(c,1.);return;}
 float r=length(local);if(r>=1.)discard;
 float a=(1.-smoothstep(0.,1.,r))*night*(pass==0?.27:.55);
 color=vec4(vec3(1.,.80,.40)*a,a);
}`;
function compile(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);check(gl.getShaderParameter(s,gl.COMPILE_STATUS),gl.getShaderInfoLog(s));return s}
export class StreetLights{
 constructor(gl,stats,graph,occupied){
  this.gl=gl;this.stats=stats;this.occupied=occupied;this.data=new Float32Array(SLOTS*STRIDE);this.count=0;this.slots=SLOTS;this.cache=new WeakMap();this.index=new LampIndex();this.next=0;this.ready=false;
  const p=this.program=gl.createProgram(),v=compile(gl,gl.VERTEX_SHADER,VS),f=compile(gl,gl.FRAGMENT_SHADER,FS);
  gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);check(gl.getProgramParameter(p,gl.LINK_STATUS),gl.getProgramInfoLog(p));
  this.u=Object.fromEntries(['camera','height','pass','night'].map(k=>[k,gl.getUniformLocation(p,k)]));
  this.vao=gl.createVertexArray();this.buffer=gl.createBuffer();gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
  for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,STRIDE*4,i*12);gl.vertexAttribDivisor(i,1);}
  gl.bindVertexArray(null);
 }
 prepare(graph,budget=5){
  if(this.ready)return true;const start=performance.now();
  while(this.index.row<GRID){this.index.indexRow(graph);if(performance.now()-start>=budget)return false;}
  do{this.setCell(this.next++,graph)}while(this.next<SLOTS&&performance.now()-start<budget);
  if(this.next<SLOTS)return false;
  const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,this.data,gl.DYNAMIC_DRAW);this.stats.lampUploadBytes+=this.data.byteLength;this.stats.lampUploadCalls++;this.ready=true;return true;
 }
 setCell(i,graph){
  const cx=i%GRID,cy=Math.floor(i/GRID);this.stats.lampCellsSolved++;
  const row=chooseLamp(this.index.inputs(i),cx,cy,e=>{let r=this.cache.get(e);if(!r){r=sampleEdge(graph,e,'fine');this.cache.set(e,r)}return r},this.occupied),at=i*STRIDE;
  if(row.every((v,k)=>Math.fround(v)===this.data[at+k]))return false;
  this.count+=row[5]-this.data[at+5];this.data.set(row,at);return true;
 }
 refresh(change,graph){
  const t=performance.now(),gl=this.gl;let start=-1,last=-1;
  const flush=()=>{if(start<0)return;const data=this.data.subarray(start*STRIDE,(last+1)*STRIDE);gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,start*STRIDE*4,data);this.stats.lampUploadBytes+=data.byteLength;this.stats.lampUploadCalls++;start=-1;};
  const cells=this.index.refresh(graph,change);this.stats.lampDeltaEdges+=change.edgeIds.length;this.stats.lampDeltaNodes+=change.nodeIds.length;this.stats.lampCellsChecked+=cells.length;
  for(const i of cells){if(!this.setCell(i,graph))continue;this.stats.lampEdits++;if(start>=0&&i!==last+1)flush();if(start<0)start=i;last=i}flush();this.stats.lampRefreshMs+=performance.now()-t;
 }
 draw(camera,w,h,night,pass){
  if(!this.ready||!this.count||(pass!==1&&night<=.005))return 0;
  const gl=this.gl,u=this.u;gl.useProgram(this.program);gl.bindVertexArray(this.vao);
  gl.uniform4f(u.camera,camera.x,camera.y,camera.scale,w);gl.uniform1f(u.height,h);gl.uniform1f(u.night,night);gl.uniform1i(u.pass,pass);
  if(pass!==1){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);}
  gl.drawArraysInstanced(gl.TRIANGLES,0,pass===1?24:6,SLOTS);
  if(pass!==1){gl.depthMask(true);gl.disable(gl.BLEND);}gl.bindVertexArray(null);return 1;
 }
 resident(){return {count:this.count,slots:SLOTS,bufferBytes:this.data.byteLength}}
 dispose(){const gl=this.gl;gl.deleteBuffer(this.buffer);gl.deleteVertexArray(this.vao);gl.deleteProgram(this.program)}
}
