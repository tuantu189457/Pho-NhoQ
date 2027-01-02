import {check} from './graph.js';
import {refreshPlants} from './landscape.js';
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
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_NEAREST);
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
flat out highp int glass;
const vec2 quad[4]=vec2[4](vec2(0,0),vec2(1,0),vec2(0,1),vec2(1,1));
const vec2 hull[6]=vec2[6](vec2(0,0),vec2(0,0),vec2(1,0),vec2(1,1),vec2(1,1),vec2(0,1));
void main(){
 bool tree=style.x<0.;glass=style.z<0.&&!tree?1:0;
 float z=tree?style.z:0.;
 vec2 p=lot.xy-camera.xy;
 vec2 offset=vec2(0);
 texel=vec3(0);
 if(pass==2){
  vec2 q=quad[gl_VertexID];
  offset=rect.xy+q*rect.zw;
  texel=vec3(uv.xy+q*uv.zw,style.x);
 }else if(tree){
  vec2 q=hull[gl_VertexID]*2.-1.;
  offset=style.x< -1.?style.y*vec2(q.x+4./19.,q.y*7./19.):q*style.y*vec2(1.,.46);
  texel=vec3(q,style.x);
 }else{
  float pad=abs(style.z);
  p+=vec2(pad-.5)+hull[gl_VertexID]*(lot.zw-2.*pad);
  if(pass==0 && gl_VertexID>0 && gl_VertexID<4)p+=vec2(1.,-.24)*style.y;
 }
 vec2 iso=vec2(p.x-p.y,(p.x+p.y)*.5-z)+offset;
 float depth=lot.x+lot.y+z+(tree?.2:lot.z+lot.w-1.);
 if(pass!=2)depth=p.x+p.y+camera.x+camera.y+z+.015;
 gl_Position=vec4(iso*camera.z*vec2(2./camera.w,-2./height),-depth/512.,1.);
 if((tree && pass==1) || style.w==0. || (pass!=2 && style.y<=0.))gl_Position=vec4(2.,2.,0.,1.);
}`;
const FS=`#version 300 es
precision highp float;
uniform highp sampler2DArray atlas,lightMask;
uniform sampler2D foliage;
uniform highp int pass;
uniform float night;
in highp vec3 texel;
flat in highp int glass;
uniform bool noir;
out vec4 color;
void main(){
 if(pass!=2 && texel.z<0.){
  // Original natural433.bedding gradient in screen space.
  float r=min(1.,length(texel.xy));
  vec4 c=r<.56?mix(vec4(51,63,30,.38),vec4(60,73,34,.20),r/.56)
               :mix(vec4(60,73,34,.20),vec4(66,77,39,0.),(r-.56)/.44);
  if(texel.z< -1.)c=vec4(65,80,40,.13*(1.-smoothstep(.92,1.,r)));
  color=vec4(c.rgb*(c.a/255.),c.a);
 }else if(pass!=2){
  float a=pass==0?.35*(1.-night):mix(.31,.19,night);
  color=vec4(vec3(.19,.22,.18)*a,a);
 }else if(texel.z<0.){
  vec4 c=texture(foliage,texel.xy,-.78);
  vec3 blue=c.a*vec3(23,36,62)/255.;
  // Backdrop is under nightGround454, interior trees above it.
  if(texel.z< -1.)c.rgb=mix(c.rgb,blue,.4*night);
  c.rgb=mix(c.rgb,blue,.13*night);
  color=vec4(mix(c.rgb,c.a*vec3(255,232,180)/255.,.018*(1.-night)),c.a);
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
 // A transparent fragment must not claim depth or mark the shadow union stencil.
 if(color.a<=1./255.)discard;
 if(noir){
  float y=dot(color.rgb,vec3(.3,.59,.11));
  float mask=glass==1&&pass==2?smoothstep(.014,.10,color.b-color.r):0.;
  color.rgb=mix(vec3(y*.91),vec3(.45+.48*y,.07,.11)*color.a,mask);
 }
}`;
function houseInstance(x,y,m,size){
   if(m.planted)return [x,y,.84,.84,m.dx/34,m.dy/34,m.width/68,m.height/68,m.x/1024,m.y/1024,m.width/1024,m.height/1024,-1,.85,0,1];
   const z=m.rise,reach=.88*(Math.min(64,z)+.78*Math.max(0,Math.min(220,z)-64))/34;
   const inset=m.type==='water_tower'?.29:m.type==='tile_house'?.13:m.type.startsWith('landmark_')?.15:.075;
   return [x,y,m.w,m.h,m.dx/34,m.dy/34,m.pw/34,m.ph/34,m.x/size,m.y/size,m.width/size,m.height/size,m.page,reach,/^(com3_|luxury_condo|skyscraper|office_tower|landmark_)/.test(m.type)?-inset:inset,1];
}
export class BuildingLab{
 constructor(gl,count,stats,atlas,lots=cityLots(atlas.catalog,count)){
  this.gl=gl;this.stats=stats;this.atlas=atlas;this.count=count;this.full=lots.order.length;this.index=lots.index;
  this.occupied=lots.occupied;
  const program=this.program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
   check(gl.getShaderParameter(shader,gl.COMPILE_STATUS),gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);check(gl.getProgramParameter(program,gl.LINK_STATUS),gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.uniform1i(gl.getUniformLocation(program,'lightMask'),1);
  gl.uniform1i(gl.getUniformLocation(program,'foliage'),2);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,atlas.mask);gl.activeTexture(gl.TEXTURE0);
  this.u=Object.fromEntries(['camera','height','pass','night','noir'].map(k=>[k,gl.getUniformLocation(program,k)]));
  const data=new Float32Array(this.full*STRIDE),size=atlas.size;
  let nearest=Infinity;
  const used=new Set();
  lots.order.forEach(({x,y,m,tree},i)=>{
   if(tree){
    const s=tree.s/34,r=(tree.outer?19:tree.species==='shrub'?21:29)/34;
    data.set([x,y,r*tree.s,r*tree.s,m.dx*s,m.dy*s,m.width*s/2,m.height*s/2,m.x/1024,m.y/1024,m.width/1024,m.height/1024,tree.outer?-2:-1,tree.s*r,tree.z||0,1],i*STRIDE);
    return;
   }
   data.set(houseInstance(x,y,m,size),i*STRIDE);
   const d=(x-49)**2+(y-58)**2;
   if(d<nearest){nearest=d;this.target={x,y,index:i}}
   used.add(m);
  });
  this.memory={bufferBytes:count*STRIDE*4,landscape:lots.landscape,instanceBytes:STRIDE*4,modelsUsed:used.size,sharedReferences:count-used.size};
  this.buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);if(lots.editable){
   this.free=[];this.capacity=this.full+14400;this.memory.bufferBytes=this.capacity*STRIDE*4;
   gl.bufferData(gl.ARRAY_BUFFER,this.memory.bufferBytes,gl.DYNAMIC_DRAW);
   gl.bufferSubData(gl.ARRAY_BUFFER,0,data)
  }else gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  stats.buildingUploadBytes+=count*STRIDE*4;stats.buildingUploadCalls++;
  // Depth-sorted runs share the same instance buffer. Bounds include roofs
  // and the furthest shadow endpoint; a moving camera only selects a span.
  this.runs=[];
  for(let first=0;first<this.full;first+=96){
   const vao=this.makeRun(first);
   let lo=Infinity,hi=-Infinity;
   const end=Math.min(this.full,first+96);
   for(let j=first;j<end;j++){
    const k=j*STRIDE,y=.5*(data[k]+data[k+1])-(data[k+12]<0?data[k+14]:0);
    lo=Math.min(lo,y+Math.min(-.5,data[k+5]));
    hi=Math.max(hi,y+Math.max(data[k+5]+data[k+7],.5*(data[k+2]+data[k+3])+.38*data[k+13]));
   }
   this.runs.push({vao,lo,hi,first,end});
  }
  gl.bindVertexArray(null);
  this.treeFlag=new Float32Array(1);this.flag=new Float32Array([1]);this.result={draws:3,instances:count,vertices:16*count};
 }
 makeRun(first){
  const gl=this.gl;
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   for(let i=0;i<4;i++){
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,STRIDE*4,first*STRIDE*4+i*16);gl.vertexAttribDivisor(i,1);
   }
  return vao
 }
 writeLot(lot,on){
  const gl=this.gl;
  gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
  if(on){
   const i=this.free.length?this.free.pop():this.full++;
   check(i<this.capacity,'Hết chỗ đặt nhà');
   const row=new Float32Array(houseInstance(lot.x,lot.y,lot.m,this.atlas.size));
   lot.i=i;
   let run=this.runs[Math.floor(i/96)];
   if(!run){
    run={first:i,end:i,lo:Infinity,hi:-Infinity,vao:this.makeRun(i)};
    this.runs.push(run);gl.bindVertexArray(null)
   }
   run.end=Math.max(run.end,i+1);
   const y=.5*(lot.x+lot.y);
   run.lo=Math.min(run.lo,y+Math.min(-.5,row[5]));
   run.hi=Math.max(run.hi,y+Math.max(row[5]+row[7],.5*(row[2]+row[3])+.38*row[13]));
   gl.bufferSubData(gl.ARRAY_BUFFER,i*STRIDE*4,row);
   this.stats.buildingUploadBytes+=row.byteLength;this.count++
  }else{
   this.free.push(lot.i);
   gl.bufferSubData(gl.ARRAY_BUFFER,(lot.i*STRIDE+15)*4,new Float32Array([0]));
   this.stats.buildingUploadBytes+=4;this.count--
  }
  this.stats.buildingUploadCalls++
 }
 refresh(keys,graph){
  if(!this.index)return;
  const {gl,stats}=this;
  gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
  refreshPlants(this.index,keys,graph,(i,on)=>{
   this.treeFlag[0]=Number(on);gl.bufferSubData(gl.ARRAY_BUFFER,4*(i*STRIDE+15),this.treeFlag);
   stats.treeEditBytes+=4;stats.treeEdits++;
  });
 }
 edit(remove){
  check(this.flag[0]===Number(remove),'Invalid building edit');
  this.flag[0]=remove?0:1;this.count+=remove?-1:1;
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
  gl.uniform4f(u.camera,camera.x,camera.y,camera.scale,w);gl.uniform1f(u.height,h);gl.uniform1f(u.night,night);gl.uniform1i(u.noir,this.noir?1:0);
  if(shadows){
   // Keep real terrain/bridge depth. One stencil bit per union prevents
   // repeated darkening without overwriting the underlying depth buffer.
   gl.enable(gl.STENCIL_TEST);gl.stencilMask(3);gl.clearStencil(0);gl.clear(gl.STENCIL_BUFFER_BIT);
   gl.depthMask(false);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);
   for(let pass=0;pass<2;pass++){
    const bit=1<<pass;
    gl.stencilMask(bit);gl.stencilFunc(gl.NOTEQUAL,bit,bit);
    gl.uniform1i(u.pass,pass);gl.drawArraysInstanced(gl.TRIANGLE_FAN,0,6,full);
   }
   gl.disable(gl.STENCIL_TEST);
  }
  gl.uniform1i(u.pass,2);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,full);
  gl.depthMask(true);gl.bindVertexArray(null);gl.disable(gl.BLEND);return this.result;
 }
 dispose(){const gl=this.gl;gl.deleteBuffer(this.buffer);for(const r of this.runs)gl.deleteVertexArray(r.vao);gl.deleteProgram(this.program)}
}
