// Both passes share the two terrain textures. No CPU tile backing in V5.4.
function suite54(s){
 return s.replaceAll('V5.3','V5.4').replaceAll('V5.2','V5.3')
 .replaceAll("textContent='V5.3 · ","textContent='V5.3 / V5.4 · ")
 .replace('v53-two-p1','v54-two-r1').replace("version:'5.3'","version:'5.4'")
 .replace('v53:1,gpu','v53:1,v54:1,gpu').replace('v53:order','v53:1,v54:order')
 .replace('?112:96','?96:112')
 .replace("if(order[i]==='V5.4'&&(!d.deep53","if(order[i]==='V5.4'&&(!d.deep54?.frames||!d.deep54.reuse||d.deep53.backBytes||d.deep54.workerErrors))d.assessment={status:'invalid',reason:'Native world pass'};\n if(order[i]==='V5.3'&&(!d.deep53")
 .replace("p.textContent='V5.4: '+a.backHits","p.textContent=d.deep54?'V5.4 · '+d.deep54.frames+' native · '+d.deep54.reuse+' reused · '+d.deep54.tiled+' tiled':'V5.3: '+a.backHits")
}
function patch54(s,q){
 if(q.searchParams.get('arm')!=='C')return s;
 const direct=q.searchParams.get('v54')==='1';
 s=s.replace('WebGL V2.2 · P4 · High',direct?'WebGL V5.4 · High':'WebGL V5.3-P1 · High');
 if(!direct)return s;
 function sub(a,b){
  const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('V5.4 hook '+a.slice(0,72));
  s=s.slice(0,i)+b+s.slice(i+a.length)
 }
 function range(a,b,value){
  const i=s.indexOf(a),j=s.indexOf(b,i+1);
  if(i<0||j<0)throw Error('V5.4 range '+a);
  s=s.slice(0,i)+value+s.slice(j)
 }
 sub("stage:'V5.3'","stage:'V5.4'");
 sub('deep53:{...stats53}', 'deep54:{...stats54},deep53:{...stats53}');
 sub('terrainW53=2048,terrainH53=3584','terrainW53=3072,terrainH53=2048');
 s=s.replaceAll('(e.u+2)/2048','(e.u+2)/terrainW53').replaceAll('tileInner48/2048','tileInner48/terrainW53');
 sub('c.width=2048;c.height=tilePx48','c.width=terrainW53;c.height=tilePx48');
 range('function tileStore53(', 'function select53(', '');
 sub('const back53=tileStore53(stats53);',`const stats54={frames:0,reuse:0,tiled:0,uploads:0,bytes:0,materials:0,fastSlots:0,submitted:0,applied:0,stale:0,workerErrors:0,partial:0};
 let plan54=null;`);
 sub('back53.clear();','');
 range('    const static53=', '    if(density>baseDensity)',`    const density=same51?view51.density:select53(stableDensity,[...options],bounds,tileCap48,tilePx48,(d,x,y)=>tiles.get(d+'/'+tail+'/'+x+'/'+y),fresh,()=>false);
`);
 range('       const src=static53','      count47("uploadPixels48"',`       need.push(e);stats53.backMisses++;count47("backMiss53")
      }
`);
 range('      if(captured){\n       const ids=need.filter','    }else h.hits++;','');
 sub('for(const e of tiles.values())e.dirty=true;stats.editDirtyTiles','native33.invalidate();if(direct54)direct54.damage=boxes;stats.editDirtyTiles');
 sub("if(output)throw Error('multiple split road passes');",`if(output)throw Error('multiple split road passes');
  if(plan54){output={prefix:e.prefix,mesh:e.mesh,clip};stats.groundSplits++;return true}`);
 sub('    // v106: Single drawImage call for 3-layer', '    if(!plan54){\n    // v106: Single drawImage call for 3-layer');
 sub('    // Stagger ground materials','    }\n    // Stagger ground materials');
 sub('const yardSpec528=plan22(', 'const yardSpec528=plan54||plan22(');
 sub('const structural461=roadSplit33.needs','const structural461=!!plan54||roadSplit33.needs');
 sub('uniform highp sampler2D terrain,terrainOver;', 'uniform highp sampler2D terrain,terrainOver,far54,near54,paper54;');
 sub('if(layer.x< -1.5)c=',`if(layer.x< -2.5){
       vec4 grass=layer.x< -3.5?texture(near54,coord):texture(far54,coord);
       vec4 paper=texture(paper54,coord*vec2(4.,512./192.));
       c=paper+grass*(1.-paper.a);
      }else if(layer.x< -1.5)c=`);
 sub('last52=null;clear52();',`last52=null;clear52();direct54=null;materials54=false;
    for(const [i,name] of ['far54','near54','paper54'].entries()){
     texture(9+i,g.TEXTURE_2D);g.uniform1i(g.getUniformLocation(p,name),9+i);
     for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.REPEAT)
    }`);
 sub('terrain:terrainW53*terrainH53*8,meshVBOBudget','terrain:terrainW53*terrainH53*8+4*(768*512*5+192*192),meshVBOBudget');
 sub('   function resident(...a)',worldPass54.toString().split('// BEGIN')[1].split('// END')[0]+'\n   function resident(...a)');
 sub('    const same51=view51',`    if(!night&&drawWorld54(h,t,z,baseDensity))return;
    direct54=null;stats54.tiled++;
    const same51=view51`);
 sub('const e=inner22_slot(img);\n    seen47',`let e=slots.get(img);
    if(e&&e.rev===e.p.rev&&e.w===img.width&&e.h===img.height&&e.key===''){
     e.age=e.p.age=frame;stats54.fastSlots++;count47('atlasHit')
    }else e=inner22_slot(img);
    seen47`);
 sub('if(hwRoadOpt){hwMemoryMaintain(performance.now());hwSliceService();}',`if(hwRoadOpt){
  if(hwMemoryOpt&&performance.now()-hwMemTrim.last>=500)hwMemoryMaintain(performance.now());
  if(hwSliceOpt)hwSliceService();
 }`);
 return worker54(s)
}
function worldPass54(){
 // BEGIN
 let direct54=null,materials54=false;
 function send54(unit,img,rect){
  g.activeTexture(g.TEXTURE0+unit);
  if(rect){
   const [x,y,w,h]=rect;
   g.pixelStorei(g.UNPACK_SKIP_PIXELS,x);g.pixelStorei(g.UNPACK_SKIP_ROWS,y);
   try{g.texSubImage2D(g.TEXTURE_2D,0,x,y,w,h,g.RGBA,g.UNSIGNED_BYTE,img);stats54.partial++}
   finally{g.pixelStorei(g.UNPACK_SKIP_PIXELS,0);g.pixelStorei(g.UNPACK_SKIP_ROWS,0)}
  }else if(unit>=9)g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img);
  else g.texSubImage2D(g.TEXTURE_2D,0,0,0,g.RGBA,g.UNSIGNED_BYTE,img);
  const bytes=rect?rect[2]*rect[3]*4:img.width*img.height*4;
  stats54.bytes+=bytes;stats54.uploads++;stats.groundBytes+=bytes;stats.uploadBytes+=bytes;
  stats.groundUploads++;stats.uploads++
 }
 function drawWorld54(h,t,z,base){
  const cam=state.cam,l=cam.x-vw/(2*z),r=cam.x+vw/(2*z),top=cam.y-vh/(2*z),b=cam.y+vh/(2*z);
  // Keep the reference pass for animated water, foothills, borders and overlays.
  if(!lab18.auto||!state.colorMode||tyMode110||state.undergroundView||mountainMap379||
     state.weather!=='sunny'||state.overlay!=='none'||state.tool!=='select'||shore201.wet.size||top<=350||
     Math.max(-l,r)/ISO_HW+Math.max(Math.abs(top/ISO_HH-119),Math.abs(b/ISO_HH-119))>=118)return false;
  const lod=hnLod430(),near=z>.70;
  let d=direct54;
  if(!d||d.damage||d.lod!==lod||d.theme!==themeId420||
     d.scale<base||l<d.x+3||r>d.x+d.w-3||top<d.y+3||b>d.y+d.h-3){
   const scale=Math.ceil(base*4)/4;
   const w=Math.min(Math.floor(terrainW53/scale),Math.ceil((r-l+1344)/128)*128);
   const height=Math.min(Math.floor(terrainH53/scale),Math.ceil((b-top+768)/128)*128);
   if(w<r-l+12||height<b-top+12)return false;
   const x=Math.floor(cam.x-w/2),y=Math.floor(cam.y-height/2);
   const old=[ctx,terrain53.detailZoom,cam.zoom];
   let split;
   plan54={x,y,w,h:height,scale,local:true,page:true};
   try{
    ctx=h.g;cam.zoom=scale/dpr;terrain53.detailZoom=z;terrain53.use=false;terrain53.capture=h.capturing=true;
    roadSplit33.begin(ctx);try{render(t);h.draws++}finally{split=roadSplit33.end()}
   }finally{
    plan54=null;[ctx,terrain53.detailZoom,cam.zoom]=old;
    terrain53.use=true;terrain53.capture=h.capturing=false
   }
   if(!split||roadYardFailed)return false;
   const start=performance.now();
   tiles.clear();view51=null;last52=null;
   if(!materials54){
    for(let i=0;i<2;i++){
     const m=surface(768*(i+1),512*(i+1));
     m.scale(i+1,i+1);m.fillStyle=natural433.grassFill(m,!!i);m.fillRect(0,0,768,512);
     send54(9+i,m.canvas);m.canvas.width=0
    }
    send54(11,paperCanvas);materials54=true;stats54.materials++
   }
   // Only update a subregion if texels still have identical world coordinates.
   let rect=null;
   if(d?.damage?.length&&d.x===x&&d.y===y&&d.w===w&&d.h===height&&d.scale===scale&&d.lod===lod&&d.theme===themeId420){
    const boxes=d.damage;
    const u0=Math.max(0,Math.floor((Math.min(...boxes.map(a=>a[0]))-x)*scale));
    const v0=Math.max(0,Math.floor((Math.min(...boxes.map(a=>a[1]))-y)*scale));
    const u1=Math.min(roadYardCanvas.width,Math.ceil((Math.max(...boxes.map(a=>a[2]))-x)*scale));
    const v1=Math.min(roadYardCanvas.height,Math.ceil((Math.max(...boxes.map(a=>a[3]))-y)*scale));
    if(u1>u0&&v1>v0)rect=[u0,v0,u1-u0,v1-v0]
   }
   send54(7,split.prefix,rect);send54(8,roadYardCanvas,rect);
   native33.stats.suffixUploads++;native33.stats.suffixBytes+=4*(rect?rect[2]*rect[3]:roadYardCanvas.width*roadYardCanvas.height);
   stats.groundUploadMs+=performance.now()-start;
   d=direct54={x,y,w,h:height,scale,lod,theme:themeId420,
    mesh:split.mesh,px:x,py:y,side:Math.max(w,height),clip:[x,y,x+w,y+height]};
  }else{
   if(d.cx===cam.x&&d.cy===cam.y&&d.z===z)stats51.viewHits++;
   stats54.reuse++;h.hits++
  }
  d.cx=cam.x;d.cy=cam.y;d.z=z;stats54.frames++;
  const {x,y,w,h:height,scale}=d,u=w*scale/terrainW53,v=height*scale/terrainH53;
  g.bindVertexArray(vao52);g.bindBuffer(g.ARRAY_BUFFER,buffer52);
  if(last52!==d||d.near!==near){
   prefix52.set([x,y,w,height,x/768,y/512,w/768,height/512,near?-4:-3,1,1,0,
                 x,y,w,height,0,0,u,v,-1,1,1,0]);
   g.bufferSubData(g.ARRAY_BUFFER,0,prefix52,0,24);stats.bufferBytes+=96;
   stats52.terrainVboUploads++;last52=d;d.near=near
  }else stats52.terrainVboHits++;
  g.viewport(0,0,cv.width,cv.height);g.uniform2f(sizeLoc,cv.width,cv.height);
  g.uniform4f(camLoc,world.a,world.d,world.e,world.f);
  g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,2);
  meters.counters.draws=(meters.counters.draws||0)+1;stats.drawCalls++;stats.instances+=2;
  native33.draw([d],world,cv.width,cv.height,frame,!!lab18.row,()=>{
   g.useProgram(spriteP33);g.bindVertexArray(spriteVAO33);g.bindBuffer(g.ARRAY_BUFFER,spriteBuffer33)
  });
  put(x,y,w,height,0,0,u,v,-2,1,1);
  return true
 }
 // END
}
// Use the exact unsplit VBO until the worker returns all spatial bins
// for the same edit revision. Never detach the live mesh.
function worker54(s){
 const a=s.indexOf('function chunkWorld43()'),b=s.indexOf('function nativeRoadGL33(',a);
 const body=s.slice(a,b),i=body.indexOf('  map=new Map();'),j=body.indexOf('  let bytes=0;',i);
 if(a<0||b<0||i<0||j<0)throw Error('V5.4 chunk worker hook');
 const bin='function bin54(data,side){let map;'+body.slice(i,j)+
  'for(const c of map.values()){c.data=new Float32Array(c.verts);delete c.verts}return map}';
 const worker=bin+`
 onmessage=({data:{data,id,side}})=>{
  const map=bin54(data,side);
  postMessage({id,map},Array.from(map.values(),c=>c.data.buffer))
 }`;
 const code=body.slice(0,body.indexOf(' function build(data)'))+bin+`
 let thread=null,failed=false,epoch=0,serial=0;
 const jobs=new Map(),waiting=new WeakSet();
 function invalidate(){epoch++;for(const job of jobs.values())waiting.delete(job.source);jobs.clear()}
 function stop(){thread?.terminate();thread=null;failed=true;invalidate();stats54.workerErrors++}
 function request(source){
  if(waiting.has(source))return;
  if(!thread){
   const url=URL.createObjectURL(new Blob([${JSON.stringify(worker)}],{type:'text/javascript'}));
   try{thread=new Worker(url)}finally{URL.revokeObjectURL(url)}
   thread.onerror=stop;
   thread.onmessage=({data:{id,map}})=>{
    const job=jobs.get(id);
    if(!job||job.epoch!==epoch){stats54.stale++;return}
    jobs.delete(id);waiting.delete(job.source);
    install(job.source,map);stats54.applied++
   }
  }
  const data=source.slice(),id=++serial;
  jobs.set(id,{epoch,source});waiting.add(source);
  thread.postMessage({data,id,side},[data.buffer]);stats54.submitted++
 }
 function build(data){
  const old=indices.get(data);if(old)return old;
  if(!failed)try{request(data);return null}catch(e){stop()}
  return install(data,bin54(data,side))
 }
 function install(data,map){
 `+body.slice(j).replace('new Float32Array(c.verts)','c.data')
 .replace('out=[];stats.queries++;','out=[];stats.queries++;if(!map)return [{box:[l,t,r,b],data,temporary:true}];')
 .replace('return {query,merge,stats}', 'return {query,merge,stats,invalidate}');
 return (s.slice(0,a)+code+s.slice(b))
 .replace('if(ref&&ref.source===source','if(ref&&!ref.parts[0]?.temporary&&ref.source===source')
 .replace('function reset(){p=null;vao=null;', 'function reset(){chunks.invalidate();p=null;vao=null;')
 .replace('return {stats,reset,draw}', 'return {stats,reset,draw,invalidate:chunks.invalidate}')
}
