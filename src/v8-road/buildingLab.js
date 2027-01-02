import {check} from './graph.js';
const STRIDE=8, SIZE=8, COLS=64, ROWS=80, SPACING=1.35;
export function buildingFixture(count){
 check([0,1000,3000,5000].includes(count),'Unsupported building count');
 const chunks=new Map();
 for(let k=0;k<count;k++){
  // Deterministic permutation across a separate district, no overlap with road lab.
  const n=(k*73)% (COLS*ROWS),x=122+(n%COLS)*SPACING,y=5+Math.floor(n/COLS)*SPACING;
  const hash=(Math.imul(n+1,2654435761)>>>0),style=hash%5,variant=(hash>>>8)%4;
  const width=.72+(hash%4)*.07,depth=.78+((hash>>>4)%4)*.07,height=.65+variant*.47+(style===4?1.2:0),rise=style===4?0:.19+((hash>>>12)%3)*.10;
  const key=Math.floor(x/SIZE)+':'+Math.floor(y/SIZE);
  let a=chunks.get(key);if(!a){a=[];chunks.set(key,a)}a.push(x,y,width,depth,height,rise,style,variant);
 }
 return new Map([...chunks].map(([k,a])=>[k,new Float32Array(a)]));
}
export function buildingGeometry(){
 const out=[],v=(x,y,z,r=0)=>[x,y,z,r],tri=(a,b,c,f)=>{for(const p of [a,b,c])out.push(...p,f)},quad=(a,b,c,d,f)=>{tri(a,b,c,f);tri(a,c,d,f)};
 const a=v(-.5,-.5,0),b=v(.5,-.5,0),c=v(.5,.5,0),d=v(-.5,.5,0),A=v(-.5,-.5,1),B=v(.5,-.5,1),C=v(.5,.5,1),D=v(-.5,.5,1),E=v(0,-.5,1,1),F=v(0,.5,1,1);
 quad(a,b,B,A,0);quad(b,c,C,B,1);quad(c,d,D,C,2);quad(d,a,A,D,3);
 tri(A,B,E,0);tri(D,F,C,2);quad(A,E,F,D,4);quad(E,B,C,F,5);
 return new Float32Array(out);
}
const VS=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec4 aVertex;
layout(location=1) in float aFace;
layout(location=2) in vec4 aLot;
layout(location=3) in vec4 aStyle;
uniform vec4 uCamera;
uniform float uHeight;
out mediump vec3 vLocal;
flat out int vFace;
flat out int vStyle;
flat out int vFloors;
void main(){
 float x=aLot.x+aVertex.x*aLot.z,y=aLot.y+aVertex.y*aLot.w,z=aVertex.z*aStyle.x+aVertex.w*aStyle.y;
 float dx=x-uCamera.x,dy=y-uCamera.y,s=uCamera.z;
 gl_Position=vec4(2.0*s*(dx-dy)/uCamera.w, s*(-dx-dy+2.0*z)/uHeight, -(x+y+z)/512.0,1.0);
 vLocal=vec3(aVertex.xy,aVertex.z);vFace=int(aFace);vStyle=int(aStyle.z);vFloors=int(aStyle.w)+1;
}`;
const FS=`#version 300 es
precision mediump float;
precision highp int;
in mediump vec3 vLocal;
flat in int vFace;
flat in int vStyle;
flat in int vFloors;
out vec4 color;
const vec3 walls[5]=vec3[5](vec3(.92,.82,.65),vec3(.90,.91,.85),vec3(.83,.73,.61),vec3(.76,.84,.80),vec3(.76,.83,.87));
const vec3 roofs[5]=vec3[5](vec3(.60,.26,.20),vec3(.46,.47,.45),vec3(.68,.39,.28),vec3(.35,.48,.43),vec3(.55,.58,.59));
void main(){
 bool roof=vFace>=4;vec3 col=roof?roofs[vStyle]:walls[vStyle];
 float shade=(vFace==1||vFace==5)?.78:(vFace==2?.88:1.0);
 if(!roof){
  float u=(vFace==0||vFace==2)?vLocal.x:vLocal.y;
  vec2 cell=fract(vec2((u+.5)*2.0,vLocal.z*float(vFloors)));
  if(cell.x>.23&&cell.x<.76&&cell.y>.27&&cell.y<.70)col=vec3(.26,.37,.40);
 }
 color=vec4(col*shade,1.0);
}`;
function compile(gl,type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);check(gl.getShaderParameter(s,gl.COMPILE_STATUS),gl.getShaderInfoLog(s));return s}
export class BuildingLab{
 constructor(gl,count,stats){
  this.gl=gl;this.stats=stats;this.chunks=new Map();this.count=count;this.target=null;
  const geo=buildingGeometry();this.vertexCount=geo.length/5;this.geometryBytes=geo.byteLength;
  const p=gl.createProgram(),v=compile(gl,gl.VERTEX_SHADER,VS),f=compile(gl,gl.FRAGMENT_SHADER,FS);gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);check(gl.getProgramParameter(p,gl.LINK_STATUS),gl.getProgramInfoLog(p));gl.deleteShader(v);gl.deleteShader(f);
  this.program=p;this.cam=gl.getUniformLocation(p,'uCamera');this.height=gl.getUniformLocation(p,'uHeight');this.base=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.base);gl.bufferData(gl.ARRAY_BUFFER,geo,gl.STATIC_DRAW);stats.buildingUploadBytes+=geo.byteLength;stats.buildingUploadCalls++;
  for(const [key,data] of buildingFixture(count)){
   const vao=gl.createVertexArray(),buffer=gl.createBuffer();gl.bindVertexArray(vao);
   gl.bindBuffer(gl.ARRAY_BUFFER,this.base);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,20,16);
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);stats.buildingUploadBytes+=data.byteLength;stats.buildingUploadCalls++;
   for(let i=2;i<=3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,STRIDE*4,(i-2)*16);gl.vertexAttribDivisor(i,1)}
   const [x,y]=key.split(':').map(Number),n=data.length/STRIDE,rec={vao,buffer,data,n,full:n,x:x*SIZE,y:y*SIZE};
   this.chunks.set(key,rec);
   const at=(n-1)*STRIDE,dist=Math.hypot(data[at]-124,data[at+1]-48);
   if(!this.target||dist<this.target.dist)this.target={rec,dist,x:data[at],y:data[at+1]};
  }
  gl.bindVertexArray(null);
 }
 edit(remove){
  const r=this.target?.rec;if(!r)return;
  if(remove){check(r.n===r.full,'Building already removed');r.n--;this.count--}
  else{check(r.n===r.full-1,'Building not removed');const a=r.data.subarray(r.n*STRIDE,(r.n+1)*STRIDE);this.gl.bindBuffer(this.gl.ARRAY_BUFFER,r.buffer);this.gl.bufferSubData(this.gl.ARRAY_BUFFER,r.n*STRIDE*4,a);this.stats.buildingUploadBytes+=a.byteLength;this.stats.buildingUploadCalls++;r.n++;this.count++}
  this.stats.buildingEdits++;
 }
 resident(){let bytes=this.geometryBytes;for(const r of this.chunks.values())bytes+=r.data.byteLength;return {count:this.count,chunks:this.chunks.size,bufferBytes:bytes,geometryVertices:this.vertexCount,instanceBytes:STRIDE*4}}
 draw(camera,w,h){
  const gl=this.gl,s=camera.scale,range=w/(4*s)+h/(2*s)+6;let draws=0,instances=0;
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.depthFunc(gl.LEQUAL);gl.useProgram(this.program);gl.uniform4f(this.cam,camera.x,camera.y,s,w);gl.uniform1f(this.height,h);
  for(const r of this.chunks.values()){
   if(!r.n||r.x+SIZE<camera.x-range||r.x>camera.x+range||r.y+SIZE<camera.y-range||r.y>camera.y+range)continue;
   gl.bindVertexArray(r.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,this.vertexCount,r.n);draws++;instances+=r.n;
  }
  gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);return {draws,instances,vertices:instances*this.vertexCount};
 }
 dispose(){const gl=this.gl;for(const r of this.chunks.values()){gl.deleteVertexArray(r.vao);gl.deleteBuffer(r.buffer)}gl.deleteBuffer(this.base);gl.deleteProgram(this.program);this.chunks.clear()}
}
