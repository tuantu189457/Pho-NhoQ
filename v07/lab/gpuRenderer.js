import {check} from './graph.js';
import {BuildingLab} from './buildingLab.js';
import {StreetLights} from './streetLights.js';
import {STRIDE,LODS,chunkBounds} from './meshBuilder.js';
const VS=`#version 300 es
layout(location=0) in vec4 aVertex;
uniform mat4 uMVP;
uniform bool uGhost;
uniform float uNight;
uniform bool uNoir;
uniform bool uCut;
out highp float level;
out mediump vec4 vColor;
out mediump vec3 vPaint;
out highp float vStation;
flat out highp int vCentre;
const vec3 colors[16]=vec3[16](vec3(198.,191.,181.)/255.,vec3(184.,178.,166.)/255.,vec3(145.,143.,139.)/255.,vec3(75.,81.,91.)/255.,vec3(237.,233.,223.)/255.,vec3(75.,81.,91.)/255.,vec3(.46,.45,.44),vec3(.63,.60,.55),vec3(.53,.53,.49),vec3(.59,.82,.8),vec3(.44,.71,.76),vec3(.67,.75,.46),vec3(.96,.8,.47),vec3(.31,.51,.54),vec3(.96,.26,.19),vec3(.29,.8,.46));
void main(){level=aVertex.z;
 vec3 pos=aVertex.xyz;
 if(level<0.)pos.z=uCut?.1:.012;
 gl_Position=uMVP*vec4(pos,1.);gl_Position.z=-(aVertex.x+aVertex.y+pos.z+.01)/512.;vec3 tint=mix(vec3(1.),vec3(.46,.53,.68),uNight);int material=int(aVertex.w);vec3 road=colors[clamp(material,0,15)]*tint;vColor=material==16?vec4(.93,.33,.39,1.):vec4(road,uGhost?.97:1.);vCentre=material==5?1:0;vStation=(aVertex.x+aVertex.y)*2.5;vPaint=vec3(223.,191.,95.)/255.*tint;
 if(uNoir){
  float l=dot(vColor.rgb,vec3(.3,.59,.11));
  vColor.rgb=material==16?vec3(.91,.12,.21):vec3(l);
  vPaint=vec3(.8,.12,.17);
 }
 if(aVertex.w>3.&&aVertex.w<4.){
  highp int uv=int((aVertex.w-3.)*4194304.);
  vStation=float(uv>>10)*.25;
  vPaint=vec3(float((uv&1023)-512)/96.,tint.r,tint.b);
  vCentre=2;
 }else if(aVertex.w>5.&&aVertex.w<6.){
  highp int uv=int((aVertex.w-5.)*1048576.);
  vStation=float(uv>>10)/64.;
  vPaint=vec3(float((uv&1023)-512)/256.,tint.r,tint.b);
  vCentre=3;
 }
}`;
const FS=`#version 300 es
precision mediump float;
in highp float level;
uniform bool uCut;
uniform bool uGhost;
in mediump vec4 vColor;
in mediump vec3 vPaint;
in highp float vStation;
flat in highp int vCentre;
out vec4 color;
void main(){if(level<-.46&&!uCut&&!uGhost)discard;
 color=vColor;if(level<-.01)color.rgb*=uCut?vec3(.55,.94,1.):vec3(.44);if(vCentre==1){float aa=clamp(fwidth(vStation),.002,.20),d=abs(fract(vStation)-.5);float paint=1.-smoothstep(.27-aa,.27+aa,d);color.rgb=mix(vColor.rgb,vPaint,paint);}
 else if(vCentre==2){
  float across=abs(fract(vPaint.x+.5)-.5),along=abs(fract(vStation)-.5);
  float aa=clamp(fwidth(vPaint.x)*.5,.008,.45),fa=clamp(fwidth(vStation)*.5,.005,.24);
  float mark=(1.-smoothstep(.035-aa,.035+aa,across))*(1.-smoothstep(.27-fa,.27+fa,along));
  color.rgb=mix(vColor.rgb,vec3(.93,.91,.86)*vec3(vPaint.y,(vPaint.y+vPaint.z)*.5,vPaint.z),mark*min(1.,.055/aa));
 }else if(vCentre==3){
  // Narrow painted V at the mouth, shrinking into the auxiliary lane.
  float x=abs(vPaint.x),w=.075*max(0.,1.-vStation/.95);
  float aa=clamp(fwidth(vPaint.x)*.5,.002,.05);
  float inside=1.-smoothstep(w-aa,w+aa,x);
  float edge=1.-smoothstep(.008,.008+aa,abs(x-w));
  float phase=abs(fract((vStation+x*.9)*7.)-.5);
  float hatch=1.-smoothstep(.12,.12+clamp(fwidth(phase),.01,.24),phase);
  float mark=max(edge,hatch)*inside*min(1.,w/.018)*step(vStation,.95);
  color.rgb=mix(vColor.rgb,vec3(.93,.91,.86)*vec3(vPaint.y,(vPaint.y+vPaint.z)*.5,vPaint.z),mark);
 }
}`;
function shader(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);check(gl.getShaderParameter(s,gl.COMPILE_STATUS),gl.getShaderInfoLog(s));return s}
function program(gl){const p=gl.createProgram(),v=shader(gl,gl.VERTEX_SHADER,VS),f=shader(gl,gl.FRAGMENT_SHADER,FS);gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);check(gl.getProgramParameter(p,gl.LINK_STATUS),gl.getProgramInfoLog(p));gl.deleteShader(v);gl.deleteShader(f);return p}
export function cameraMVP(camera,w,h,out=new Float32Array(16)){const {x,y,scale:s}=camera;out[0]=2*s/w;out[1]=out[5]=-s/h;out[4]=-out[0];out[9]=2*s/h;out[12]=-2*s*(x-y)/w;out[13]=s*(x+y)/h;out[15]=1;return out}
export function worldAt(camera,w,h,px,py){const u=(px-w/2)/camera.scale,v=2*(py-h/2)/camera.scale;return {x:camera.x+(u+v)/2,y:camera.y+(v-u)/2}}
const ghostVertexBytes=64*1024,ghostIndexBytes=24*1024;
const RETIRE_MS=1500, RETIRE_BYTES=512*1024;
// One physical slot per LOD; shared chunks draw only the coarse slot.
const activeSlot=(c,lod)=>c.mode==='empty'?null:lod==='fine'&&c.mode==='split'?c.fine:c.coarse;
const capacity=(n,unit)=>Math.max(unit,Math.ceil((n+Math.max(unit,Math.ceil(n*.12)))/unit)*unit);
function take(a,n){for(let i=0;i<a.free.length;i++){const r=a.free[i];if(r.n>=n){const at=r.at;r.at+=n;r.n-=n;if(!r.n)a.free.splice(i,1);return at}}if(a.end+n>a.cap)return -1;const at=a.end;a.end+=n;return at}
function release(a,at,n){if(!n)return;a.free.push({at,n});a.free.sort((x,y)=>x.at-y.at);let k=0;for(const r of a.free){const p=a.free[k-1];if(p&&p.at+p.n===r.at)p.n+=r.n;else a.free[k++]=r}a.free.length=k;while(k&&a.free[k-1].at+a.free[k-1].n===a.end){a.end=a.free[--k].at;a.free.pop()}}
function axis(cap){return {cap,end:0,free:[]}}
function indexData(p,at,Type){const v=new Type(p.indexCount);for(let i=0;i<v.length;i++)v[i]=p.indices[i]+at;return v}
export class ChunkArena{
 constructor(){this.slots=new Map();this.v=axis(0);this.i=axis(0);this.Type=Uint16Array}
 repack(level){
  this.v=axis(capacity(level.vertexCount,64));this.i=axis(capacity(level.indexCount,96));this.Type=this.v.cap>65536?Uint32Array:Uint16Array;
  this.slots=new Map();const vertices=new Float32Array(this.v.cap*STRIDE),indices=new this.Type(this.i.cap);
  for(const [id,p] of level.packets){const v=take(this.v,p.vertexCount),i=take(this.i,p.indexCount);check(v>=0&&i>=0,'Arena capacity');vertices.set(p.vertices,v*STRIDE);for(let j=0;j<p.indexCount;j++)indices[i+j]=p.indices[j]+v;this.slots.set(id,{p,v,i})}
  return {full:true,vertices,indices,removed:[],added:[]}
 }
 update(level){
  if(!this.v.cap)return this.repack(level);
  const removed=[],added=[];
  for(const [id,s] of this.slots)if(level.packets.get(id)!==s.p){removed.push(s);release(this.v,s.v,s.p.vertexCount);release(this.i,s.i,s.p.indexCount);this.slots.delete(id)}
  for(const [id,p] of level.packets)if(!this.slots.has(id)){
   const v=take(this.v,p.vertexCount),i=take(this.i,p.indexCount);
   if(v<0||i<0)return this.repack(level);
   const s={p,v,i};this.slots.set(id,s);added.push(s);
  }
  // Compact only when holes dominate the draw or the retained allocation is excessive.
  if(this.i.end>level.indexCount*1.5||this.v.cap>Math.max(2048,level.vertexCount*4)||this.i.cap>Math.max(4096,level.indexCount*4))return this.repack(level);
  return {full:false,removed,added}
 }
}
// Straight-only chunks have identical packet identities across LODs.
// Share the actual VAO/VBO/IBO; split only when different geometry appears.
export function samePackets(a,b){
 if(a.packets.size!==b.packets.size)return false;
 for(const [id,p] of a.packets)if(b.packets.get(id)!==p)return false;
 return true;
}
export class RoadGpuRenderer{
 constructor(canvas,chunkSize=8,buildingCount=0,atlas=null,lots=undefined){
  this.last={};this.matrix=new Float32Array(16);this.night=0;this.canvas=canvas;this.chunkSize=chunkSize;this.gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true,stencil:true,preserveDrawingBuffer:false});check(this.gl,'WebGL2 unavailable');
  const gl=this.gl;this.program=program(gl);this.sun=gl.getUniformLocation(this.program,'uNight');this.noirUniform=gl.getUniformLocation(this.program,"uNoir");this.cut=gl.getUniformLocation(this.program,'uCut');this.mvp=gl.getUniformLocation(this.program,'uMVP');this.ghostUniform=gl.getUniformLocation(this.program,'uGhost');
  this.chunks=new Map();this.arenaLife={reservedBytes:0,retainedBytes:0,peakReservedBytes:0,peakRetainedBytes:0,retireBudgetBytes:RETIRE_BYTES,retireMs:RETIRE_MS};this.stats={staticUploadBytes:0,staticUploadCalls:0,staticPartialCalls:0,staticFullCalls:0,staticSkippedBuffers:0,arenaRepacks:0,arenaRetired:0,arenaReused:0,arenaReleased:0,arenaPacketsWritten:0,arenaPacketsRemoved:0,arenaAllocatedBytes:0,ghostUploadBytes:0,ghostUploadCalls:0,ghostReservedBytes:ghostVertexBytes+ghostIndexBytes,roadTextureUploadBytes:0,roadCanvasResizes:0,yardPrefixCopies:0,framebufferResizes:0,frames:0,buildingUploadBytes:0,buildingUploadCalls:0,buildingEdits:0,treeEdits:0,treeEditBytes:0,lampUploadBytes:0,lampUploadCalls:0,lampEdits:0,lampCellsChecked:0,lampCellsSolved:0,lampRefreshMs:0,lampDeltaEdges:0,lampDeltaNodes:0};
  this.streetLights=null;this.showStreetLights=true;
  this.ghost=this.allocate();this.ghost.vBytes=ghostVertexBytes;this.ghost.iBytes=ghostIndexBytes;gl.bindVertexArray(this.ghost.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.ghost.vbo);gl.bufferData(gl.ARRAY_BUFFER,ghostVertexBytes,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.ghost.ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ghostIndexBytes,gl.DYNAMIC_DRAW);gl.bindVertexArray(null);
  this.land=lots?atlas.land:null;
  if(buildingCount){check(gl.getContextAttributes()?.stencil&&gl.getContextAttributes()?.depth,'Depth buffer unavailable; reload to change building mode');this.buildings=new BuildingLab(gl,buildingCount,this.stats,atlas,lots)}else this.buildings=null;
  this.lost=false;this.onLost=e=>{e.preventDefault();this.lost=true};canvas.addEventListener('webglcontextlost',this.onLost);
 }
 allocate(){const gl=this.gl,vao=gl.createVertexArray(),vbo=gl.createBuffer(),ibo=gl.createBuffer();check(vao&&vbo&&ibo,'Allocation failed');gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,STRIDE*4,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);return {vao,vbo,ibo,count:0,vertices:0,bytes:0}}
 destroy(m){if(!m)return;const gl=this.gl;gl.deleteVertexArray(m.vao);gl.deleteBuffer(m.vbo);gl.deleteBuffer(m.ibo)}
 upload(level,prior){
  const gl=this.gl,s=this.stats;check(level.indexCount>0,'Empty arena upload');
  const m=prior||this.allocate();if(!m.arena)m.arena=new ChunkArena();
  const a=m.arena,update=a.update(level);gl.bindVertexArray(m.vao);
  const full=(target,b,data)=>{gl.bindBuffer(target,b);gl.bufferData(target,data,gl.DYNAMIC_DRAW);s.staticFullCalls++;s.staticUploadCalls++;s.staticUploadBytes+=data.byteLength;s.arenaAllocatedBytes+=data.byteLength};
  const sub=(target,b,offset,data)=>{gl.bindBuffer(target,b);gl.bufferSubData(target,offset,data);s.staticPartialCalls++;s.staticUploadCalls++;s.staticUploadBytes+=data.byteLength};
  if(update.full){full(gl.ARRAY_BUFFER,m.vbo,update.vertices);full(gl.ELEMENT_ARRAY_BUFFER,m.ibo,update.indices);s.arenaRepacks++;s.arenaPacketsWritten+=a.slots.size}
  else{
   // Zero deleted index intervals before writing any reused slots. Trailing holes are harmless.
   for(const q of update.removed){sub(gl.ELEMENT_ARRAY_BUFFER,m.ibo,q.i*a.Type.BYTES_PER_ELEMENT,new a.Type(q.p.indexCount));s.arenaPacketsRemoved++}
   for(const q of update.added){sub(gl.ARRAY_BUFFER,m.vbo,q.v*STRIDE*4,q.p.vertices);sub(gl.ELEMENT_ARRAY_BUFFER,m.ibo,q.i*a.Type.BYTES_PER_ELEMENT,indexData(q.p,q.v,a.Type));s.arenaPacketsWritten++}
   if(!update.removed.length&&!update.added.length)s.staticSkippedBuffers+=2;
  }
  m.count=a.i.end;m.liveIndices=level.indexCount;m.vertices=level.vertexCount;m.bytes=level.bytes;m.reservedBytes=a.v.cap*STRIDE*4+a.i.cap*a.Type.BYTES_PER_ELEMENT;m.type=a.Type===Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;gl.bindVertexArray(null);return m;
 }
 // Bounded retirement belongs to the existing chunk slots; no separate pool.
 releaseSlot(c,key){
  const m=c[key];if(!m)return;
  const life=this.arenaLife;life.reservedBytes-=m.reservedBytes;
  if(m.retireAt!=null){life.retainedBytes-=m.reservedBytes;this.stats.arenaReleased++}
  this.destroy(m);c[key]=null;
 }
 expire(c,now){
  for(const key of LODS){const m=c[key];if(m?.retireAt!=null&&now>=m.retireAt)this.releaseSlot(c,key)}
 }
 setSlot(c,key,level,now){
  const life=this.arenaLife,prior=c[key];
  if(!level?.indexCount){
   if(prior&&prior.retireAt==null){
    if(life.retainedBytes+prior.reservedBytes>RETIRE_BYTES){this.releaseSlot(c,key);return}
    prior.retireAt=now+RETIRE_MS;life.retainedBytes+=prior.reservedBytes;
    life.peakRetainedBytes=Math.max(life.peakRetainedBytes,life.retainedBytes);this.stats.arenaRetired++;
   }return;
  }
  if(prior?.retireAt!=null){life.retainedBytes-=prior.reservedBytes;prior.retireAt=null;this.stats.arenaReused++}
  const previous=prior?.reservedBytes||0,m=this.upload(level,prior);c[key]=m;
  life.reservedBytes+=m.reservedBytes-previous;life.peakReservedBytes=Math.max(life.peakReservedBytes,life.reservedBytes);
 }
 initStreetLights(graph){check(!this.streetLights,'Street lights already initialized');this.streetLights=new StreetLights(this.gl,this.stats,graph,this.buildings?.occupied)}
 apply(chunks,graph=null,dirty=null){
  if(graph&&this.streetLights)check(dirty&&Array.isArray(dirty.edgeIds)&&Array.isArray(dirty.nodeIds),'Street lights require road mutation descriptor');
  if(graph)this.buildings?.refresh(chunks.keys(),graph);
  check(!this.lost,'Context lost');
  const now=performance.now();
  for(const [key,levels] of chunks){
   const chunk=this.chunks.get(key)||{bounds:chunkBounds(key,this.chunkSize),coarse:null,fine:null,mode:'empty'};
   this.expire(chunk,now);
   const shared=samePackets(levels.coarse,levels.fine);
   chunk.mode=!levels.coarse.indexCount&&!levels.fine.indexCount?'empty':shared?'shared':'split';
   this.setSlot(chunk,'coarse',levels.coarse,now);
   this.setSlot(chunk,'fine',shared?null:levels.fine,now);
   if(chunk.coarse||chunk.fine)this.chunks.set(key,chunk);else this.chunks.delete(key);
  }
  if(graph&&this.streetLights)this.streetLights.refresh(dirty,graph);
 }
 setGhost(mesh){const gl=this.gl,m=this.ghost;if(!mesh){m.count=0;return}check(mesh.vertices.byteLength<=8*1024*1024&&mesh.indices.byteLength<=8*1024*1024,'Ghost capacity exceeded');gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.vbo);if(mesh.vertices.byteLength>m.vBytes){m.vBytes=2**Math.ceil(Math.log2(mesh.vertices.byteLength));gl.bufferData(gl.ARRAY_BUFFER,m.vBytes,gl.DYNAMIC_DRAW)}gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh.vertices);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ibo);if(mesh.indices.byteLength>m.iBytes){m.iBytes=2**Math.ceil(Math.log2(mesh.indices.byteLength));gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.iBytes,gl.DYNAMIC_DRAW)}gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,mesh.indices);this.stats.ghostReservedBytes=m.vBytes+m.iBytes;gl.bindVertexArray(null);m.count=mesh.indexCount;m.vertices=mesh.vertexCount;m.type=mesh.indices instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT;this.stats.ghostUploadCalls+=2;this.stats.ghostUploadBytes+=mesh.vertices.byteLength+mesh.indices.byteLength}
 setResolution(w,h){check(Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0,'Invalid framebuffer');if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;this.stats.framebufferResizes++}this.gl.viewport(0,0,w,h)}
 resident(){
  const out={chunks:0,sharedChunks:0,uniqueReservedBytes:0,uniqueLiveBytes:0,retainedReservedBytes:0,peakReservedBytes:this.arenaLife.peakReservedBytes,peakRetainedBytes:this.arenaLife.peakRetainedBytes,retireBudgetBytes:RETIRE_BYTES,retireMs:RETIRE_MS,coarse:{vertices:0,indices:0,bytes:0,reservedBytes:0,submittedIndices:0,draws:0},fine:{vertices:0,indices:0,bytes:0,reservedBytes:0,submittedIndices:0,draws:0}};
  for(const c of this.chunks.values()){
   if(c.mode!=='empty')out.chunks++;if(c.mode==='shared')out.sharedChunks++;
   for(const m of [c.coarse,c.fine])if(m){out.uniqueReservedBytes+=m.reservedBytes;if(m.retireAt!=null)out.retainedReservedBytes+=m.reservedBytes;else out.uniqueLiveBytes+=m.bytes}
   for(const lod of LODS){const m=activeSlot(c,lod);if(!m||m.retireAt!=null)continue;const t=out[lod];t.vertices+=m.vertices;t.indices+=m.liveIndices;t.bytes+=m.bytes;t.reservedBytes+=m.reservedBytes;t.submittedIndices+=m.count;t.draws++}
  }
  check(out.uniqueReservedBytes===this.arenaLife.reservedBytes&&out.retainedReservedBytes===this.arenaLife.retainedBytes,'Arena byte accounting');return out;
 }
 draw(camera){
  check(!this.lost,'Context lost');const gl=this.gl,w=this.canvas.width,h=this.canvas.height,t=performance.now();
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);const n=this.night;gl.clearColor(.795-.59*n,.85-.606*n,.71-.392*n,1);gl.clear(gl.COLOR_BUFFER_BIT);
  cameraMVP(camera,w,h,this.matrix);
  const terrain=this.land?.draw(camera,w,h,this.matrix,n);
  gl.useProgram(this.program);gl.uniformMatrix4fv(this.mvp,false,this.matrix);gl.uniform1f(this.sun,n);gl.uniform1i(this.ghostUniform,0);gl.uniform1i(this.cut,this.cutaway?1:0);gl.uniform1i(this.noirUniform,this.noir?1:0);
  const u=camera.x-camera.y,v=camera.x+camera.y,halfW=w/(2*camera.scale)+this.chunkSize,halfH=h/camera.scale+this.chunkSize+2;
  // Logical zoom: 10 pixels/tile at the frozen 1435px reference width.
  const lod=camera.scale*1435/w>=10?'fine':'coarse';let draws=0,vertices=0,indices=0;
  for(const [key,levels] of this.chunks){if(this.arenaLife.retainedBytes)this.expire(levels,t);if(!levels.coarse&&!levels.fine){this.chunks.delete(key);continue}const b=levels.bounds;if(Math.abs(b[0]-b[1]-u)>halfW||Math.abs(b[0]+b[3]-v)>halfH)continue;const m=activeSlot(levels,lod);if(!m||m.retireAt!=null)continue;gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.count,m.type,0);draws++;vertices+=m.vertices;indices+=m.count}
  const roadDraws=draws,lamps=this.showStreetLights?this.streetLights:null;
  let lampDraws=lamps?lamps.draw(camera,w,h,n,0):0,lampVertices=lampDraws*6*(lamps?.slots||0);
  const building=this.buildings?this.buildings.draw(camera,w,h,n):{draws:0,instances:0,vertices:0};draws+=building.draws;vertices+=building.vertices;
  if(lamps){const pole=lamps.draw(camera,w,h,n,1),halo=lamps.draw(camera,w,h,n,2);lampDraws+=pole+halo;lampVertices+=(24*pole+6*halo)*lamps.slots;}
  draws+=lampDraws;vertices+=lampVertices;
  gl.disable(gl.DEPTH_TEST);
  if(terrain){draws+=terrain.draws;vertices+=terrain.vertices}
  if(this.ghost.count){gl.useProgram(this.program);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1i(this.ghostUniform,1);gl.bindVertexArray(this.ghost.vao);gl.drawElements(gl.TRIANGLES,this.ghost.count,this.ghost.type,0);gl.disable(gl.BLEND);draws++;vertices+=this.ghost.vertices;indices+=this.ghost.count}
  gl.bindVertexArray(null);this.stats.frames++;const result=this.last;
  result.terrainDraws=terrain?.draws||0;result.lod=lod;result.draws=draws;result.vertices=vertices;result.indices=indices;result.roadDraws=roadDraws;
  result.buildingDraws=building.draws;result.buildingInstances=building.instances;result.buildingVertices=building.vertices;result.lampDraws=lampDraws;result.lampInstances=lamps?.count||0;
  result.cpuSubmitMs=performance.now()-t;return result;
 }
 dispose(){this.streetLights?.dispose();this.buildings?.dispose();for(const levels of this.chunks.values())for(const key of LODS)this.releaseSlot(levels,key);for(const key of this.chunks.keys())this.chunks.delete(key);this.destroy(this.ghost);this.gl.deleteProgram(this.program);this.canvas.removeEventListener('webglcontextlost',this.onLost)}
}
