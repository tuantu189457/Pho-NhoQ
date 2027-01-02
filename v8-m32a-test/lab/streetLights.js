import {check} from '../../v8-m31-test/lab/graph.js';
import {sampleEdge} from '../../v8-m31-test/lab/meshBuilder.js';
export function chooseLamp(graph,cx,cy,rowsFor,occupied){
 const step=4,x0=cx*step,y0=cy*step,px=x0+2,py=y0+2;
 const edges=graph.getEdgesInBounds([x0-1.5,y0-1.5,x0+5.5,y0+5.5]).slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 let best=null;
 function closest(rows,x,y){
  let b=null;
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],c=rows[i],dx=c.x-a.x,dy=c.y-a.y,l=dx*dx+dy*dy;if(l<1e-10)continue;
   const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/l)),qx=a.x+t*dx,qy=a.y+t*dy,d2=(x-qx)**2+(y-qy)**2;
   if(!b||d2<b.d2)b={qx,qy,z:a.z+(c.z-a.z)*t,d2,tx:dx/Math.sqrt(l),ty:dy/Math.sqrt(l)};
  }return b;
 }
 for(const e of edges){
  if(e.profile.tunnel||e.profile.roadClass==='roundabout')continue;
  const q=closest(rowsFor(e),px,py);if(!q||q.d2>6.25||q.z<-.01)continue;
  const side=((px-q.qx)*(-q.ty)+(py-q.qy)*q.tx)>=0?1:-1;
  const ox=-q.ty*side,oy=q.tx*side,off=e.profile.halfWidth+.12;
  const x=q.qx+ox*off,y=q.qy+oy*off;
  if(x<x0||x>=x0+step||y<y0||y>=y0+step||occupied?.([x-.06,y-.06,x+.06,y+.06]))continue;
  if(graph.getNodesInBounds([x-.9,y-.9,x+.9,y+.9]).some(n=>n.edgeIds.length>2&&Math.abs(n.z-q.z)<.4&&Math.hypot(x-n.x,y-n.y)<.9))continue;
  let blocked=false;
  for(const other of edges){if(other.id===e.id)continue;const r=closest(rowsFor(other),x,y);if(r&&Math.abs(r.z-q.z)<.3&&r.d2<(other.profile.halfWidth+.055)**2){blocked=true;break}}
  if(blocked)continue;
  if(!best||q.d2<best.score)best={x,y,z:q.z,nx:-ox,ny:-oy,score:q.d2};
 }
 return best?[best.x,best.y,best.z,best.nx,best.ny,1]:[0,0,0,0,0,0];
}
export function cellsForChunks(keys,chunkSize,grid=30){
 const cells=new Set();
 for(const key of keys){const [x,y]=key.split(':').map(Number);if(!Number.isInteger(x)||!Number.isInteger(y))continue;
  const loX=Math.max(0,Math.floor((x*chunkSize-1.5)/4)),hiX=Math.min(grid-1,Math.floor(((x+1)*chunkSize+1.5)/4));
  const loY=Math.max(0,Math.floor((y*chunkSize-1.5)/4)),hiY=Math.min(grid-1,Math.floor(((y+1)*chunkSize+1.5)/4));
  for(let cy=loY;cy<=hiY;cy++)for(let cx=loX;cx<=hiX;cx++)cells.add(cy*grid+cx);
 }return [...cells].sort((a,b)=>a-b);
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
  this.gl=gl;this.stats=stats;this.occupied=occupied;this.data=new Float32Array(SLOTS*STRIDE);this.count=0;this.slots=SLOTS;this.cache=new WeakMap();this.next=0;this.ready=false;
  const p=this.program=gl.createProgram(),v=compile(gl,gl.VERTEX_SHADER,VS),f=compile(gl,gl.FRAGMENT_SHADER,FS);
  gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);check(gl.getProgramParameter(p,gl.LINK_STATUS),gl.getProgramInfoLog(p));
  this.u=Object.fromEntries(['camera','height','pass','night'].map(k=>[k,gl.getUniformLocation(p,k)]));
  this.vao=gl.createVertexArray();this.buffer=gl.createBuffer();gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
  for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,STRIDE*4,i*12);gl.vertexAttribDivisor(i,1);}
  gl.bindVertexArray(null);
 }
 prepare(graph,budget=5){
  if(this.ready)return true;const start=performance.now();
  do{this.setCell(this.next++,graph)}while(this.next<SLOTS&&performance.now()-start<budget);
  if(this.next<SLOTS)return false;
  const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,this.data,gl.DYNAMIC_DRAW);this.stats.lampUploadBytes+=this.data.byteLength;this.stats.lampUploadCalls++;this.ready=true;return true;
 }
 setCell(i,graph){
  const row=chooseLamp(graph,i%GRID,Math.floor(i/GRID),e=>{let r=this.cache.get(e);if(!r){r=sampleEdge(graph,e,'fine');this.cache.set(e,r)}return r},this.occupied),at=i*STRIDE;
  if(row.every((v,k)=>Math.fround(v)===this.data[at+k]))return false;
  this.count+=row[5]-this.data[at+5];this.data.set(row,at);return true;
 }
 refresh(keys,graph){
  const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);let start=-1,last=-1;
  const flush=()=>{if(start<0)return;const data=this.data.subarray(start*STRIDE,(last+1)*STRIDE);gl.bufferSubData(gl.ARRAY_BUFFER,start*STRIDE*4,data);this.stats.lampUploadBytes+=data.byteLength;this.stats.lampUploadCalls++;start=-1;};
  for(const i of cellsForChunks(keys,graph.chunkSize)){if(!this.setCell(i,graph))continue;this.stats.lampEdits++;if(start>=0&&i!==last+1)flush();if(start<0)start=i;last=i}flush();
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
