import {check,chunkKeys} from './graph.js';
import {cityLots} from './city.js';
import {dryBounds} from './geography.js';
import {sampleEdge} from './meshBuilder.js';

const VS=`#version 300 es
layout(location=0) in vec3 pos;
layout(location=1) in vec4 col;
uniform mat4 mvp;
uniform bool ground;
uniform vec4 view;
out vec4 tint;
out vec2 world;
void main(){
 if(ground){
  vec2 q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(q,0.,1.);
  world=(view.xy+q*view.zw)*vec2(34./768.,34./512.);
 }else{
  gl_Position=mvp*vec4(pos,1.);
  gl_Position.z=-(pos.x+pos.y+pos.z)/512.;
  world=vec2(0);
 }
 tint=col;
}`;
const FS=`#version 300 es
precision highp float;
uniform bool ground;
uniform sampler2D grass;
uniform float night;
uniform bool water;
uniform bool noir;
uniform bool grid;
in vec4 tint;
in vec2 world;
out vec4 color;
void main(){
 vec4 c=ground?texture(grass,world,-.78):tint;
 // updateWater201, nightGround454, then clear-weather grade463.
 vec3 blue=vec3(23,36,62)/255.;
 if(water)c.rgb=mix(c.rgb,vec3(37,62,77)/255.,.42*night);
 c.rgb=mix(c.rgb,blue,.4*night);
 c.rgb=mix(c.rgb,blue,.13*night);
 if(ground&&grid){
  vec2 axes=world*vec2(768./34.,512./34.);
  vec2 tile=vec2(axes.y+axes.x*.5,axes.y-axes.x*.5);
  vec2 d=abs(fract(tile)-.5)/max(fwidth(tile),vec2(.0001));
  c.rgb=mix(c.rgb,vec3(.97,.98,.86),.55*(1.-smoothstep(.25,1.1,min(d.x,d.y))));
 }
 if(noir)c.rgb=vec3(dot(c.rgb,vec3(.3,.59,.11))*.73);
 color=vec4(mix(c.rgb,vec3(255,232,180)/255.,.018*(1.-night)),c.a);
}`;
function uploadMesh(gl,{v,chunks}){
 const vao=gl.createVertexArray(),buffer=gl.createBuffer();
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);
 gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0);gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,16,12);
 gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.bindVertexArray(null);
 return {vao,buffer,chunks,bytes:v.byteLength};
}
function request(worker,message){
 return new Promise((resolve,reject)=>{
  worker.onerror=e=>reject(Error(e.message||'Landscape worker failed'));
  worker.onmessage=e=>resolve(e.data);
  if(message)worker.postMessage(message);
 });
}
export async function loadLandscape(gl){
 const t=performance.now(),worker=new Worker(new URL('./landscapeWorker.js',import.meta.url),{type:'module'});
 const result=request(worker),url=new URL('land/',import.meta.url);
 const get=async name=>{const r=await fetch(new URL(name,url));check(r.ok,'Missing '+name);return r};
 const trees=await (await get('trees.json')).json();
 const max=gl.getParameter(gl.MAX_TEXTURE_SIZE);
 check(max>=1536,'Landscape texture size');
 const stats={uploadBytes:0,uploadCalls:0,grassBytes:0,treeBytes:0,terrainBytes:0,budget:16*1048576};
 const textures=[];
 for(const tree of [false,true]){
  const tex=gl.createTexture(),target=gl.TEXTURE_2D,levels=tree?3:5,w=tree?1024:1536;
  textures.push(tex);gl.bindTexture(target,tex);
  gl.texStorage2D(target,levels,tree?gl.RGBA8:gl.RGB8,w,1024);
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,tree?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR_MIPMAP_NEAREST);
  gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(target,gl.TEXTURE_MAX_LEVEL,levels-1);
  for(let l=0;l<levels;l++)stats[tree?'treeBytes':'grassBytes']+=(w>>l)*(1024>>l)*(tree?4:3);
  for(let i=0;i<(tree?1:3);i++){
   const r=await get(tree?'trees.webp':'grass'+i+'.webp');
   const bmp=await createImageBitmap(await r.blob(),{premultiplyAlpha:'premultiply',colorSpaceConversion:'none'});
   await new Promise(requestAnimationFrame);
   try{
    check(bmp.width===(tree?1024:512)&&bmp.height===1024,'Landscape dimensions');
    gl.texSubImage2D(target,0,i*512,0,tree?gl.RGBA:gl.RGB,gl.UNSIGNED_BYTE,bmp);
    stats.uploadCalls++;stats.uploadBytes+=bmp.width*bmp.height*(tree?4:3);
   }finally{bmp.close()}
  }
  gl.generateMipmap(target);check(gl.getError()===gl.NO_ERROR,'Landscape texture upload');
 }
 const {terrain}=await result;
 const meshes=[];
 for(const k of ['mountains','water','bridges']){
  const part=uploadMesh(gl,terrain[k]);meshes.push(part);
  stats[k+'Bytes']=part.bytes;stats[k+'Chunks']=part.chunks.length;stats.terrainBytes+=part.bytes;
 }
 stats.textureBytes=stats.grassBytes+stats.treeBytes;
 stats.gpuBytes=stats.textureBytes+stats.terrainBytes;
 check(stats.gpuBytes<=stats.budget,'Landscape budget exceeded');
 const program=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){
  const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
  check(gl.getShaderParameter(sh,gl.COMPILE_STATUS),gl.getShaderInfoLog(sh));
  gl.attachShader(program,sh);gl.deleteShader(sh);
 }
 gl.linkProgram(program);check(gl.getProgramParameter(program,gl.LINK_STATUS),gl.getProgramInfoLog(program));
 const u=Object.fromEntries(['view','night','ground','mvp','grass','water','noir','grid'].map(k=>[k,gl.getUniformLocation(program,k)]));
 gl.useProgram(program);gl.uniform1i(u.grass,3);
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,textures[0]);
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,textures[1]);gl.activeTexture(gl.TEXTURE0);
 const frame={draws:0,vertices:0};
 stats.loadMs=performance.now()-t;
 return {stats,trees,treeTexture:textures[1],
  async populate(catalog,count,custom=null){
   if(custom){
    const cells=new Uint16Array(14400);
    for(const {x,y,m} of custom.order)for(let i=0;i<m.h;i++)cells.fill(1,(y+i)*120+x,(y+i)*120+x+m.w);
    const {plants}=await request(worker,cells);
    return sceneOrder(custom,plants,terrain.plants,trees)
   }
   const lots=cityLots(catalog,count,true);
   const {plants}=await request(worker,lots.cells);
   return sceneOrder(lots,plants,terrain.plants,trees);
  },
  draw(camera,w,h,mvp,night,withBridges=true){
   gl.useProgram(program);gl.uniform1f(u.night,night);gl.uniform1i(u.noir,this.noir?1:0);gl.uniform1i(u.grid,this.grid&&camera.scale>=8?1:0);
   gl.uniformMatrix4fv(u.mvp,false,mvp);
   const s=camera.scale,mid=(camera.x+camera.y)*.5,half=h/(2*s);
   gl.uniform4f(u.view,camera.x-camera.y,mid,w/(2*s),-half);
   gl.uniform1i(u.ground,1);gl.uniform1i(u.water,0);gl.bindVertexArray(null);
   gl.depthMask(true);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);
   gl.drawArrays(gl.TRIANGLES,0,3);
   gl.uniform1i(u.ground,0);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
   frame.draws=1;frame.vertices=3;
   for(const mesh of meshes){
    if(mesh===meshes[2]&&!withBridges)break;
    let start=-1,end=0;
    for(const c of mesh.chunks){
     if(c.min>mid+half)break;
     if(c.max<mid-half)continue;
     if(start<0)start=c.first;
     end=c.end;
    }
    if(start<0)continue;
    gl.uniform1i(u.water,Number(mesh===meshes[1]));
    gl.bindVertexArray(mesh.vao);gl.drawArrays(gl.TRIANGLES,start,end-start);
    frame.draws++;frame.vertices+=end-start;
   }
   gl.disable(gl.BLEND);
   return frame;
  }};
}

export function sceneOrder(lots,plants,outside,trees){
 // Merge the sorted roots with the established multi-tile painter order.
 const order=[],index=new Map(),canopy=[...outside,...plants].sort((a,b)=>a.gx+a.gy-b.gx-b.gy||a.gx-b.gx);
 let i=0;
 function append(p){
  const m=trees[p.species+p.variant],x=p.gx,y=p.gy;
  if(!p.outer){
   const r=p.radius||.15,root={x,y,i:order.length,visible:true,r};
   for(const key of chunkKeys([x-r,y-r,x+r,y+r],8)){
    if(!index.has(key))index.set(key,[]);
    index.get(key).push(root);
   }
  }
  order.push({x,y,m,tree:p});
 }
 for(const lot of lots.order){
  const depth=lot.x+lot.y+(lot.m.w+lot.m.h-2)*.5;
  while(i<canopy.length&&canopy[i].gx+canopy[i].gy<depth)append(canopy[i++]);
  order.push(lot);
 }
 while(i<canopy.length)append(canopy[i++]);
 return {order,index,occupied:box=>lots.occupied(box)||!dryBounds(box),
  landscape:{interior:plants.length,outer:outside.length,chunks:index.size,treeInstanceBytes:canopy.length*64}};
}

// Re-evaluate only plants in dirty road chunks, using the same fine strips
// as the road mesh. Undo can restore roots hidden by the previous transaction.
export function refreshPlants(index,keys,graph,update,occupied=null){
 const samples=new Map();
 for(const key of keys){
  const roots=index.get(key);if(!roots)continue;
  for(const p of roots){
   const {x,y,r}=p;
   let visible=!occupied?.([x-r,y-r,x+r,y+r]);
   test:for(const e of graph.getEdgesInBounds([x-r,y-r,x+r,y+r])){
    if(!e.id.startsWith('build:'))continue;
    if(!samples.has(e))samples.set(e,sampleEdge(graph,e,'fine'));
    const path=samples.get(e);
    for(let i=1;i<path.length;i++){
     const a=path[i-1],b=path[i],u=b.x-a.x,v=b.y-a.y;
     const t=Math.max(0,Math.min(1,((x-a.x)*u+(y-a.y)*v)/(u*u+v*v)));
     if((x-a.x-u*t)**2+(y-a.y-v*t)**2<(r+e.profile.halfWidth)**2){visible=false;break test}
    }
   }
   if(visible!==p.visible){update(p.i,visible);p.visible=visible}
  }
 }
}
