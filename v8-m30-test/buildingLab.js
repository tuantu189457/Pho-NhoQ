import {check} from './graph.js';
import {cityLots} from './city.js';

const STRIDE=16, budget=80*1024*1024;
export async function loadAtlas(gl,progress=()=>{}){
 const start=performance.now(),url=new URL('./atlas/',import.meta.url);
 async function get(name){
  const response=await fetch(new URL(name,url));
  check(response.ok,name+' HTTP '+response.status);return response;
 }
 const {size,layers,tile,pad,extrude,catalog}=await (await get('catalog.json')).json();
 const levels=3,pixels=size*size*layers,dayBytes=4*pixels,maskBytes=pixels;
 const bytes=(dayBytes+maskBytes)*(1+1/4+1/16);
 const maxSize=gl.getParameter(gl.MAX_TEXTURE_SIZE);
 check(bytes<=budget&&layers<=gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS)&&size<=maxSize&&size===2*tile,'Atlas vượt ngân sách GPU');
 const target=gl.TEXTURE_2D_ARRAY;
 function allocate(format){
  const t=gl.createTexture();gl.bindTexture(target,t);
  gl.texStorage3D(target,levels,format,size,size,layers);
  gl.texParameteri(target,gl.TEXTURE_MAX_LEVEL,levels-1);
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  return t;
 }
 const texture=allocate(gl.RGBA8),mask=allocate(gl.R8);
 const stats={bytes,budget,dayBytes,maskBytes,mipmapBytes:bytes-dayBytes-maskBytes,
  dayFormat:'RGBA8',maskFormat:'R8',maxSize,layers,size,levels,pad,extrude,
  uploadBytes:0,uploadCalls:0,models:catalog.length,types:new Set(catalog.map(m=>m.type)).size};
 let next=0,done=0;
 const total=layers*4;
 async function load(){
  while(next<total){
   const i=next++,x=i%2*tile,y=(i>>1)%2*tile,z=i>>2;
   const [r,m]=await Promise.all([get(i+'.webp'),get(i+'.mask')]);
   const stream=m.body.pipeThrough(new DecompressionStream('gzip'));
   const [bitmap,light]=await Promise.all([
    r.blob().then(blob=>createImageBitmap(blob,{premultiplyAlpha:'premultiply',colorSpaceConversion:'none'})),
    new Response(stream).arrayBuffer().then(b=>new Uint8Array(b))
   ]);
   try{
    check(bitmap.width===tile&&bitmap.height===tile&&light.length===tile*tile,'Atlas size');
    await new Promise(requestAnimationFrame);
    gl.bindTexture(target,texture);
    // ImageBitmap uses its creation flag. Match it explicitly for DOM uploads.
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texSubImage3D(target,0,x,y,z,tile,tile,1,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
    // Raw single-channel texSubImage3D requires the unpack flag to be off.
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.bindTexture(target,mask);
    gl.texSubImage3D(target,0,x,y,z,tile,tile,1,gl.RED,gl.UNSIGNED_BYTE,light);
    check(gl.getError()===gl.NO_ERROR,'Atlas upload '+i);
    stats.uploadBytes+=tile*tile*5;stats.uploadCalls+=2;progress(++done,total);
   }finally{bitmap.close()}
  }
 }
 try{
  await Promise.all([load(),load()]);
  for(const t of [texture,mask]){
   await new Promise(requestAnimationFrame);
   gl.bindTexture(target,t);gl.generateMipmap(target);
   check(gl.getError()===gl.NO_ERROR,'Atlas mipmaps');
  }
 }catch(e){gl.deleteTexture(texture);gl.deleteTexture(mask);throw e}
 stats.loadMs=performance.now()-start;
 return {texture,mask,size,catalog,stats};
}
const VS=`#version 300 es
precision highp float;
layout(location=0) in vec4 lot;
layout(location=1) in vec4 rect;
layout(location=2) in vec4 uv;
layout(location=3) in vec4 style;
uniform vec4 camera;
uniform float height;
uniform highp int pass;
out highp vec3 texel;
const vec2 quad[4]=vec2[4](vec2(0,0),vec2(1,0),vec2(0,1),vec2(1,1));
const vec2 hull[6]=vec2[6](vec2(0,0),vec2(0,0),vec2(1,0),vec2(1,1),vec2(1,1),vec2(0,1));
void main(){
 vec2 p=lot.xy-camera.xy;
 vec2 offset=vec2(0);
 texel=vec3(0);
 if(pass==2){
  vec2 q=quad[gl_VertexID];
  offset=rect.xy+q*rect.zw;
  texel=vec3(uv.xy+q*uv.zw,style.x);
 }else{
  float pad=style.z;
  p+=vec2(pad-.5)+hull[gl_VertexID]*(lot.zw-2.*pad);
  if(pass==0 && gl_VertexID>0 && gl_VertexID<4)p+=vec2(1.,-.24)*style.y;
 }
 vec2 iso=vec2(p.x-p.y,(p.x+p.y)*.5)+offset;
 gl_Position=vec4(iso*camera.z*vec2(2./camera.w,-2./height),pass==0?-.5:0.,1.);
 if(style.w==0. || (pass!=2 && style.y<=0.))gl_Position=vec4(2.,2.,0.,1.);
}`;
const FS=`#version 300 es
precision highp float;
uniform highp sampler2DArray atlas,lightMask;
uniform highp int pass;
uniform float night;
in highp vec3 texel;
out vec4 color;
void main(){
 if(pass!=2){
  float a=pass==0?.35*(1.-night):mix(.31,.19,night);
  color=vec4(vec3(.19,.22,.18)*a,a);
 }else{
  vec4 base=texture(atlas,texel,-.45);
  color=base;
  if(night>0.){
   float light=(texture(lightMask,texel,-.45).r-96./255.)/.7;
   vec3 tint=base.rgb*.57+base.a*vec3(7.,12.,25.)/255.;
   vec3 lit=tint+light*(light>0.?vec3(1.38,.97,.17):vec3(.96,1.07,.89));
   float lum=dot(lit,vec3(.31,.58,.11));
   // Dark glass is less saturated. Keep the yellow pane tint as lights peak.
   lit=mix(lit,lum*vec3(.93,.93,1.33),smoothstep(.10,.27,-light)*.75);
   lit=mix(lit,lum*vec3(1.135,1.01,.71),smoothstep(.12,.46,light)*.86);
   color.rgb=mix(base.rgb,clamp(lit,vec3(0.),vec3(base.a)),night);
  }
 }
}`;
export class BuildingLab{
 constructor(gl,count,stats,atlas,lots=cityLots(atlas.catalog,count)){
  this.gl=gl;this.stats=stats;this.atlas=atlas;this.count=count;this.full=count;
  this.occupied=lots.occupied;
  const program=this.program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
   check(gl.getShaderParameter(shader,gl.COMPILE_STATUS),gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);check(gl.getProgramParameter(program,gl.LINK_STATUS),gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.uniform1i(gl.getUniformLocation(program,'lightMask'),1);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,atlas.mask);gl.activeTexture(gl.TEXTURE0);
  this.u=Object.fromEntries(['camera','height','pass','night'].map(k=>[k,gl.getUniformLocation(program,k)]));
  const data=new Float32Array(count*STRIDE),size=atlas.size;
  let nearest=Infinity;
  const used=new Set();
  lots.order.forEach(({x,y,m},i)=>{
   const z=m.rise,reach=.88*(Math.min(64,z)+.78*Math.max(0,Math.min(220,z)-64))/34;
   const inset=m.type==='water_tower'?.29:m.type==='tile_house'?.13:m.type.startsWith('landmark_')?.15:.075;
   data.set([x,y,m.w,m.h,m.dx/34,m.dy/34,m.pw/34,m.ph/34,m.x/size,m.y/size,m.width/size,m.height/size,m.page,reach,inset,1],i*STRIDE);
   const d=(x-49)**2+(y-58)**2;
   if(d<nearest){nearest=d;this.target={x,y,index:i}}
   used.add(m);
  });
  this.memory={bufferBytes:data.byteLength,instanceBytes:STRIDE*4,modelsUsed:used.size,sharedReferences:count-used.size};
  this.buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  stats.buildingUploadBytes+=data.byteLength;stats.buildingUploadCalls++;
  // Depth-sorted runs share the same instance buffer. Bounds include roofs
  // and the furthest shadow endpoint; a moving camera only selects a span.
  this.runs=[];
  for(let first=0;first<count;first+=96){
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   for(let i=0;i<4;i++){
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,STRIDE*4,first*STRIDE*4+i*16);gl.vertexAttribDivisor(i,1);
   }
   let lo=Infinity,hi=-Infinity;
   const end=Math.min(count,first+96);
   for(let j=first;j<end;j++){
    const k=j*STRIDE,y=.5*(data[k]+data[k+1]);
    lo=Math.min(lo,y+Math.min(-.5,data[k+5]));
    hi=Math.max(hi,y+Math.max(data[k+5]+data[k+7],.5*(data[k+2]+data[k+3])+.38*data[k+13]));
   }
   this.runs.push({vao,lo,hi,first,end});
  }
  gl.bindVertexArray(null);
  this.flag=new Float32Array([1]);this.result={draws:3,instances:count,vertices:16*count};
 }
 edit(remove){
  check(this.flag[0]===Number(remove),'Invalid building edit');
  this.flag[0]=remove?0:1;this.count=this.full-Number(remove);
  const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
  gl.bufferSubData(gl.ARRAY_BUFFER,4*(this.target.index*STRIDE+15),this.flag);
  this.stats.buildingUploadCalls++;this.stats.buildingUploadBytes+=4;this.stats.buildingEdits++;
 }
 resident(){return {...this.memory,count:this.count,atlas:this.atlas.stats}}
 draw(camera,w,h,night=0,shadows=true){
  const {gl,u,result}=this;
  const mid=.5*(camera.x+camera.y),half=h/(2*camera.scale);
  let first=null,end=0;
  for(const r of this.runs){
   if(r.hi<mid-half||r.lo>mid+half)continue;
   if(!first)first=r;
   end=r.end;
  }
  const full=first?end-first.first:0;
  result.draws=full?(shadows?3:1):0;result.instances=full;result.vertices=full*(shadows?16:4);
  if(!full)return result;
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(this.program);gl.bindVertexArray(first.vao);gl.bindTexture(gl.TEXTURE_2D_ARRAY,this.atlas.texture);
  gl.uniform4f(u.camera,camera.x,camera.y,camera.scale,w);gl.uniform1f(u.height,h);gl.uniform1f(u.night,night);
  if(shadows){
   // Strict GREATER keeps each silhouette union at one opacity. Contact lies above cast.
   gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clearDepth(0);gl.clear(gl.DEPTH_BUFFER_BIT);gl.depthFunc(gl.GREATER);
   for(let pass=0;pass<2;pass++){gl.uniform1i(u.pass,pass);gl.drawArraysInstanced(gl.TRIANGLE_FAN,0,6,full)}
   gl.disable(gl.DEPTH_TEST);
  }
  gl.uniform1i(u.pass,2);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,full);
  gl.bindVertexArray(null);gl.disable(gl.BLEND);return this.result;
 }
 dispose(){const gl=this.gl;gl.deleteBuffer(this.buffer);for(const r of this.runs)gl.deleteVertexArray(r.vao);gl.deleteProgram(this.program)}
}
