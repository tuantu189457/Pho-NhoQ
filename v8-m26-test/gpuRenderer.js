import {check} from './graph.js';
import {STRIDE,LODS,chunkBounds} from './meshBuilder.js';
const VS=`#version 300 es
layout(location=0) in vec4 aVertex;
uniform mat4 uMVP;
uniform bool uGhost;
out mediump vec4 vColor;
const vec3 colors[4]=vec3[4](vec3(.76,.71,.62),vec3(.58,.55,.49),vec3(.42,.43,.42),vec3(.27,.30,.32));
void main(){gl_Position=uMVP*vec4(aVertex.xyz,1.);vColor=uGhost?vec4(.15,.72,.91,.67):vec4(colors[int(aVertex.w)],1.);}`;
const FS=`#version 300 es
precision mediump float;
in mediump vec4 vColor;
out vec4 color;
void main(){color=vColor;}`;
function shader(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);check(gl.getShaderParameter(s,gl.COMPILE_STATUS),gl.getShaderInfoLog(s));return s}
function program(gl){const p=gl.createProgram(),v=shader(gl,gl.VERTEX_SHADER,VS),f=shader(gl,gl.FRAGMENT_SHADER,FS);gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);check(gl.getProgramParameter(p,gl.LINK_STATUS),gl.getProgramInfoLog(p));gl.deleteShader(v);gl.deleteShader(f);return p}
export function cameraMVP(camera,w,h){const {x,y,scale:s}=camera;return new Float32Array([2*s/w,-s/h,0,0,-2*s/w,-s/h,0,0,0,2*s/h,0,0,-2*s*(x-y)/w,s*(x+y)/h,0,1])}
export function worldAt(camera,w,h,px,py){const u=(px-w/2)/camera.scale,v=2*(py-h/2)/camera.scale;return {x:camera.x+(u+v)/2,y:camera.y+(v-u)/2}}
const ghostVertexBytes=64*1024,ghostIndexBytes=24*1024;
export class RoadGpuRenderer{
 constructor(canvas,chunkSize=8){
  this.canvas=canvas;this.chunkSize=chunkSize;this.gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:false});check(this.gl,'WebGL2 unavailable');
  const gl=this.gl;this.program=program(gl);this.mvp=gl.getUniformLocation(this.program,'uMVP');this.ghostUniform=gl.getUniformLocation(this.program,'uGhost');
  this.chunks=new Map();this.stats={staticUploadBytes:0,staticUploadCalls:0,staticPartialCalls:0,staticFullCalls:0,staticSkippedBuffers:0,ghostUploadBytes:0,ghostUploadCalls:0,ghostReservedBytes:ghostVertexBytes+ghostIndexBytes,roadTextureUploadBytes:0,roadCanvasResizes:0,yardPrefixCopies:0,framebufferResizes:0,frames:0};
  this.ghost=this.allocate();gl.bindVertexArray(this.ghost.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.ghost.vbo);gl.bufferData(gl.ARRAY_BUFFER,ghostVertexBytes,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.ghost.ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ghostIndexBytes,gl.DYNAMIC_DRAW);gl.bindVertexArray(null);
  this.lost=false;this.onLost=e=>{e.preventDefault();this.lost=true};canvas.addEventListener('webglcontextlost',this.onLost);
 }
 allocate(){const gl=this.gl,vao=gl.createVertexArray(),vbo=gl.createBuffer(),ibo=gl.createBuffer();check(vao&&vbo&&ibo,'Allocation failed');gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,STRIDE*4,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);return {vao,vbo,ibo,count:0,vertices:0,bytes:0}}
 destroy(m){if(!m)return;const gl=this.gl;gl.deleteVertexArray(m.vao);gl.deleteBuffer(m.vbo);gl.deleteBuffer(m.ibo)}
 writeBuffer(target,buffer,data,previous){
  const gl=this.gl,s=this.stats;gl.bindBuffer(target,buffer);
  if(previous&&previous.constructor===data.constructor&&previous.length===data.length){
   let first=0,last=data.length-1;while(first<data.length&&data[first]===previous[first])first++;
   if(first===data.length){s.staticSkippedBuffers++;return}
   while(last>first&&data[last]===previous[last])last--;
   const sub=data.subarray(first,last+1);gl.bufferSubData(target,first*data.BYTES_PER_ELEMENT,sub);s.staticPartialCalls++;s.staticUploadCalls++;s.staticUploadBytes+=sub.byteLength;return;
  }
  gl.bufferData(target,data,gl.STATIC_DRAW);s.staticFullCalls++;s.staticUploadCalls++;s.staticUploadBytes+=data.byteLength;
 }
 upload(mesh,prior){
  const gl=this.gl;if(!mesh.indexCount){this.destroy(prior);return null}const m=prior||this.allocate();gl.bindVertexArray(m.vao);
  this.writeBuffer(gl.ARRAY_BUFFER,m.vbo,mesh.vertices,m.vertexData);this.writeBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ibo,mesh.indices,m.indexData);
  m.vertexData=mesh.vertices;m.indexData=mesh.indices;
  m.count=mesh.indexCount;m.vertices=mesh.vertexCount;m.bytes=mesh.vertices.byteLength+mesh.indices.byteLength;m.type=mesh.indices instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;gl.bindVertexArray(null);return m;
 }
 apply(chunks){check(!this.lost,'Context lost');for(const [key,levels] of chunks){const old=this.chunks.get(key)||{},next={};for(const lod of LODS)next[lod]=this.upload(levels[lod],old[lod]);if(next.coarse||next.fine)this.chunks.set(key,next);else this.chunks.delete(key)}}
 setGhost(mesh){const gl=this.gl,m=this.ghost;if(!mesh){m.count=0;return}check(mesh.vertices.byteLength<=ghostVertexBytes&&mesh.indices.byteLength<=ghostIndexBytes,'Ghost capacity exceeded');gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.vbo);gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh.vertices);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ibo);gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,mesh.indices);gl.bindVertexArray(null);m.count=mesh.indexCount;m.vertices=mesh.vertexCount;m.type=mesh.indices instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;this.stats.ghostUploadCalls+=2;this.stats.ghostUploadBytes+=mesh.vertices.byteLength+mesh.indices.byteLength}
 setResolution(w,h){check(Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0,'Invalid framebuffer');if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;this.stats.framebufferResizes++}this.gl.viewport(0,0,w,h)}
 resident(){const out={chunks:this.chunks.size,coarse:{vertices:0,indices:0,bytes:0,draws:0},fine:{vertices:0,indices:0,bytes:0,draws:0}};for(const levels of this.chunks.values())for(const lod of LODS){const m=levels[lod];if(m){const t=out[lod];t.vertices+=m.vertices;t.indices+=m.count;t.bytes+=m.bytes;t.draws++}}return out}
 draw(camera){
  check(!this.lost,'Context lost');const gl=this.gl,w=this.canvas.width,h=this.canvas.height,t=performance.now();
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.clearColor(.70,.78,.65,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(this.program);gl.uniformMatrix4fv(this.mvp,false,cameraMVP(camera,w,h));gl.uniform1i(this.ghostUniform,0);
  const lod=camera.scale>=10?'fine':'coarse',range=w/(4*camera.scale)+h/(2*camera.scale);let draws=0,vertices=0,indices=0;
  for(const [key,levels] of this.chunks){const b=chunkBounds(key,this.chunkSize);if(b[2]<camera.x-range||b[0]>camera.x+range||b[3]<camera.y-range||b[1]>camera.y+range)continue;const m=levels[lod];if(!m)continue;gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.count,m.type,0);draws++;vertices+=m.vertices;indices+=m.count}
  if(this.ghost.count){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1i(this.ghostUniform,1);gl.bindVertexArray(this.ghost.vao);gl.drawElements(gl.TRIANGLES,this.ghost.count,this.ghost.type,0);gl.disable(gl.BLEND);draws++;vertices+=this.ghost.vertices;indices+=this.ghost.count}
  gl.bindVertexArray(null);this.stats.frames++;return this.last={lod,draws,vertices,indices,cpuSubmitMs:performance.now()-t};
 }
 dispose(){for(const levels of this.chunks.values())for(const lod of LODS)this.destroy(levels[lod]);for(const key of this.chunks.keys())this.chunks.delete(key);this.destroy(this.ghost);this.gl.deleteProgram(this.program);this.canvas.removeEventListener('webglcontextlost',this.onLost)}
}
