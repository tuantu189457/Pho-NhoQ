// Lab only. Keep V2.1 as the common fixture, clock, painters and save guard.
function probe22(){
 const now=()=>performance.now(), stack=[], counters=Object.create(null);
 let row;
 function enter(name){if(!row)return;stack.push({name,start:now(),child:0})}
 function leave(){
   if(!row)return;
   const x=stack.pop(),ms=now()-x.start;
   if(stack.length)stack.at(-1).child+=ms;
   row.exclusive[x.name]=(row.exclusive[x.name]||0)+ms-x.child;
   row.inclusive[x.name]=(row.inclusive[x.name]||0)+ms;
 }
 return {enter,leave,counters,
 start(){row={exclusive:{},inclusive:{},start:now(),counts:{...counters},signals:perf232.signalChecks,baseline:perf232.fullSignalChecks}},
 end(r,cpu){
  if(!row)return;
  row.cpuMs=cpu;row.index=r.renders;row.camera=[state.cam.x,state.cam.y,state.cam.zoom,state.timeOfDay];
  row.untrackedMs=now()-row.start-Object.values(row.exclusive).reduce((a,b)=>a+b,0);
  row.stages={...profile56.cur};row.signals=perf232.signalChecks-row.signals;row.baseline=perf232.fullSignalChecks-row.baseline;
  for(const k in counters)row.counts[k]=counters[k]-(row.counts[k]||0);
  delete row.start;(r.detail??=[]).push(row);row=null;
 }}
}
function upgrade22(s,q){
 const direct=q.searchParams.get('arm')==='C',level=direct?Number(q.searchParams.get('stage')||0):-1;
 if(!Number.isInteger(level)||level>4||level< -1)throw Error('stage');
 function sub(a,b){
  const i=s.indexOf(a);
  if(i<0||i!==s.lastIndexOf(a))throw Error('V2.2 hook '+a.slice(0,55));
  s=s.slice(0,i)+b+s.slice(i+a.length)
 }
 function range(a,b,v){const i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<i)throw Error(a);sub(s.slice(i,j),v)}
 function wrap(fn,label){
  const name='function '+fn+'(';
  const i=s.indexOf(name,label==='allocateGL'?s.indexOf('function directV2('):0);if(i<0)throw Error(name);s=s.slice(0,i)+'function '+fn+'(...a){meters.enter("'+label+'");try{return inner22_'+fn+'(...a)}finally{meters.leave()}}function inner22_'+fn+'('+s.slice(i+name.length)
 }
 sub('const perf232=', 'const meters=('+probe22.toString()+')();const perf232=');
 sub("version:'webgl-2.1'", "version:'webgl-2.2',stage:'"+(direct?'P'+level:'Canvas')+"',parent:'3e8b04f',driverSyncMs:null");
 sub("reason:'So sánh cặp A/B cùng cấu hình'", "reason:'Đánh giá từng lượt độc lập'");
 sub('profile56.active=true;profile56.cur={veh149','meters.start();profile56.active=true;profile56.cur={veh149');
 sub('r.cpu.push(cpu);','r.cpu.push(cpu);meters.end(r,cpu);');
 sub('frameMs:q.intervals,',`frameMs:q.intervals,slowest:(q.detail||[]).map((x,i)=>({...x,frameMs:q.intervals[i]})).sort((a,b)=>b.frameMs-a.frameMs).slice(0,3),`);
 for(const [f,k] of Object.entries({lab204Trim:'trim',trim21:'queueTrim',getOrCreateBuildingSprite:'spriteLookupAndRaster',sort21:'sort',syncEntities:'simulation',lab193Plants:'plants',lab205Prewarm:'prewarm',lab205Junction:'junction'}))wrap(f,k)
 sub('const lab203Cost=performance.now()-bakeStart58;', 'const lab203Cost=performance.now()-bakeStart58;meters.counters.rasterIncludingTrimMs=(meters.counters.rasterIncludingTrimMs||0)+lab203Cost;');
 if(direct){
 for(const [f,k] of Object.entries({slot:'slot',room:'atlasPlacement',uploadSprites:'pack',upload:'textureUpload',submit:'submit',flush:'vectorCopy',init:'allocateGL'}))wrap(f,k)
 sub('let victim=null,cost=Infinity;', 'meters.enter("eviction");try{let victim=null,cost=Infinity;');
 sub('p.y=0;p.rows.length=0;p.rev++;stats.evictions++;','p.y=0;p.rows.length=0;p.rev++;stats.evictions++;}finally{meters.leave()}');
 sub('const groundStart=performance.now();','meters.enter("groundUpload");const groundStart=performance.now();');
 sub('stats.groundUploadMs+=','meters.leave();stats.groundUploadMs+=');
 sub('if(last>first){g.bufferSubData','if(last>first){meters.enter("bufferUpload");g.bufferSubData');
 sub('stats.bufferBytes+=4*(last-first)','meters.leave();stats.bufferBytes+=4*(last-first)');
 sub('stats.estimatedBytes=K*K*4*(N+1)+data.byteLength+4*w*b+8*cv.width*cv.height;',`stats.storage={atlas:K*K*4*(N+1),buffer:data.byteLength,terrain:4*w*b,swapEstimate:8*cv.width*cv.height};
 stats.estimatedBytes=Object.values(stats.storage).reduce((a,b)=>a+b);`);
 sub('stats.drawCalls++;stats.instances+=','meters.counters.draws=(meters.counters.draws||0)+1;stats.drawCalls++;stats.instances+=');
 sub('stats.uploads++;stats.uploadBytes+=4*w*h;\n  }','meters.counters.textureBytes=(meters.counters.textureBytes||0)+4*w*h;stats.uploads++;stats.uploadBytes+=4*w*h;\n  }');
 }
 // STAGES
 if(level>=1){
  // Always service one outstanding job. A stale EWMA must not block the queue.
  range('if(!pool21.idle&&window.requestIdleCallback&&!pool21.scheduled)', 'while(q.prewarmIndex<q.prewarmQueue.length',`
    const start=performance.now(),budget=measured?2:5,max=measured?5:12;let n=0;
    if(buildingSpriteCache.bytes>lab203.limit*.96){perf21.deferrals++;return}
    `);
  range('if(performance.now()-start+estimate>budget)', 'const job=q.prewarmQueue',`
   if(n&&performance.now()-start+Math.min(.5,estimate)>budget)break;
   `);
  sub('if(!measured){\n        const rev=shadowCityRevision39','if(false){\n        const rev=shadowCityRevision39');
  sub('getOrCreateBuildingSprite(it.x,it.y,it.cell,it.sz,job.night,false,false);q.prewarmBakes++;','const warmed=getOrCreateBuildingSprite(it.x,it.y,it.cell,it.sz,job.night,false,false);if(warmed&&job.night)v2.prime(warmed.canvas);q.prewarmBakes++;');
  sub('return {stats,planter,grade',`return {stats,planter,prime(img){
   if(!ready||failed||slots.has(img)||!pages.some(p=>p.y+img.height+4<=K))return;
   slot(img);stats.primed=(stats.primed||0)+1;
  },grade`);
  sub('if(!n)return;\n    uploadSprites();','if(!n)return;\n    uploadSprites();');
  sub('if(!Number.isFinite(e.density)||!Number.isFinite(e.lastUsed)',"if(k.startsWith('lab205J|')||!Number.isFinite(e.density)||!Number.isFinite(e.lastUsed)");
  // Clamp samples to the sprite edge in the shader. One copy per sprite instead of nine.
  sub('out vec2 coord;\n    flat out vec2 layer;',`out vec2 coord;flat out vec4 limits;
    flat out vec2 layer;`);
  sub('coord=uv.xy+unit*uv.zw;layer=info.xy;',`coord=uv.xy+unit*uv.zw;layer=info.xy;
    limits=vec4(uv.xy+vec2(.5/2048.),uv.xy+uv.zw-vec2(.5/2048.));`);
  sub('in vec2 coord;\n    flat in vec2 layer;', 'in vec2 coord;flat in vec4 limits;\n    flat in vec2 layer;');
  sub('vec4 c;\n      if(layer.x<0.)', 'vec4 c;vec2 atUV=clamp(coord,limits.xy,limits.zw);\n      if(layer.x<0.)');
  for(let i=0;i<6;i++)sub('texture(tex'+i+',coord)','texture(tex'+i+',atUV)');
  range('pad.drawImage(img,0,0,W,1,x,0,W,2);','e.source=null;', '');
 }
 if(level>=2){
  sub("ground=texture(7,g.TEXTURE_2D);groundKey='';",`ground=texture(7,g.TEXTURE_2D);groundKey='';tiles.clear();
    g.texStorage2D(g.TEXTURE_2D,1,g.RGBA8,3072,3072);`);
  sub('terrain:4*w*b','terrain:3072*3072*4');
  sub('144*1048576','184*1048576');
  range('if(dirty||gw!==w||gh!==b||!groundKey)', 'world={a:z,d:z,e:dpr',`
    const z=state.cam.zoom*dpr;
    resident(h,dirty);
    g.activeTexture(g.TEXTURE0);
    `);
  sub('function begin(h,dx,dy,ww,hh,dirty){',`
   const tiles=new Map();
   function resident(h,t){
    const cam=state.cam,z=cam.zoom,zoom=z<=.4?.4:z<.58?.579999:z<=.70?.70:z<.78?.779999:Math.ceil(z*8)/8;
    const density=Math.ceil(zoom*dpr*64)/64,side=508/density;
    const left=Math.floor((cam.x-vw/(2*z))/side),right=Math.floor((cam.x+vw/(2*z))/side),
          top=Math.floor((cam.y-vh/(2*z))/side),bottom=Math.floor((cam.y+vh/(2*z))/side);
    const night=cozyLight(state.timeOfDay).night>.18;
    const key=[density,night,z>.4,z>=.58,z>.70,z>=.78,themeId420,shore201.revision,state.weather].join('/');
    const want=[],missing=[];
    if((right-left+1)*(bottom-top+1)>36)throw Error('tile capacity');
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
      const id=key+'/'+x+'/'+y,px=x*side,py=y*side;
      let e=tiles.get(id);
      const animated=py<350||shore201.wet.size||night;
      if(!e||e.dirty||(animated&&Math.abs(t-e.t)>=(z<=.60?.20:z<=.78?.125:.075))){
        if(!e)e={id,x,y,px,py,side};
        missing.push(e)
      }else stats.tileHits=(stats.tileHits||0)+1;
      e.age=frame;want.push(e);
    }
    if(missing.length){
      const a=Math.min(...missing.map(e=>e.x)),b=Math.min(...missing.map(e=>e.y));
      const w=(1+Math.max(...missing.map(e=>e.x))-a)*508+4,
            height=(1+Math.max(...missing.map(e=>e.y))-b)*508+4;
      if(h.cv.width!==w)h.cv.width=w;if(h.cv.height!==height)h.cv.height=height;
      const before=[vw,vh,cam.x,cam.y,z,ctx,terrain53.detailZoom],mark=mark56();
      try{
       vw=w/dpr;vh=height/dpr;cam.x=a*side+(w/2-2)/density;cam.y=b*side+(height/2-2)/density;
       cam.zoom=density/dpr;ctx=h.g;terrain53.use=false;terrain53.detailZoom=z;terrain53.capture=h.capturing=true;
       render(t);h.draws++;if(roadYardFailed)throw Error('road raster');
      }finally{
       [vw,vh,cam.x,cam.y,cam.zoom,ctx,terrain53.detailZoom]=before;
       terrain53.use=true;terrain53.capture=h.capturing=false;add56('layerBake149',mark);
      }
      const start=performance.now();g.activeTexture(g.TEXTURE7);
      try{
       for(const e of missing){
        if(e.index===undefined){
         if(tiles.size<36)e.index=tiles.size;
         else{
          let old;
          for(const v of tiles.values())if(v.age!==frame&&(!old||v.age<old.age))old=v;
          tiles.delete(old.id);e.index=old.index;stats.tileDrops=(stats.tileDrops||0)+1
         }
         e.u=(e.index%6)*512;e.v=Math.floor(e.index/6)*512;tiles.set(e.id,e)
        }
        g.pixelStorei(g.UNPACK_SKIP_PIXELS,(e.x-a)*508);g.pixelStorei(g.UNPACK_SKIP_ROWS,(e.y-b)*508);
        g.texSubImage2D(g.TEXTURE_2D,0,e.u,e.v,512,512,g.RGBA,g.UNSIGNED_BYTE,h.cv);
        e.dirty=false;e.t=t;stats.groundBytes+=1048576;stats.groundUploads++;stats.uploads++;stats.uploadBytes+=1048576;
       }
      }finally{g.pixelStorei(g.UNPACK_SKIP_PIXELS,0);g.pixelStorei(g.UNPACK_SKIP_ROWS,0)}
      stats.groundUploadMs+=performance.now()-start;
    }else h.hits++;
    for(const e of want)put(e.px,e.py,side,side,(e.u+2)/3072,(e.v+2)/3072,508/3072,508/3072,-1,1,1);
   }
   function begin(h,dx,dy,ww,hh,dirty){`);
  sub('return {stats,planter,prime',`return {stats,planter,damage(changes){
    for(const e of tiles.values())for(const {x,y} of changes){
     const p=gridToIso(x,y);
     if(p.x>=e.px-256&&p.x<=e.px+e.side+256&&p.y>=e.py-256&&p.y<=e.py+e.side+256){e.dirty=true;break}
    }
  },prime`);
  sub('const baseW=vw,baseH=vh,cam=state.cam,z=cam.zoom;',`if(auto22()){
   terrain53.use=true;
   try{v2.draw(h,0,0,vw,vh,t,t)}finally{terrain53.use=false}
   return true;
  }
  const baseW=vw,baseH=vh,cam=state.cam,z=cam.zoom;`);
  sub('const e=live231&&!had231?null:', 'const e=');
  wrap('resident','terrain');
 }
 if(level>=3){
  // Preserve first-hit order inside each 2D bucket.
  sub('const a=Math.floor((sig.x-19)/32),b=Math.floor((sig.x+19)/32);',`
   const a=Math.floor((sig.x-19)/32),b=Math.floor((sig.x+19)/32);
   for(let row=Math.floor((sig.y-39)/32);row<=Math.floor((sig.y+1)/32);row++)`);
  sub('let list=bins.get(k);if(!list){list=[];bins.set(k,list);}',`const id=k*65536+row;let list=bins.get(id);if(!list){list=[];bins.set(id,list);}`);
  sub('bins232.get(Math.floor(ax/32))','bins232.get(Math.floor(ax/32)*65536+Math.floor(by/32))');
  sub('let streetCount=citizens.filter(c=>c._street453).length;', 'let streetCount=0;for(const c of citizens)if(c._street453)streetCount++;');
  sub('const _tIdx = [];','const _tIdx=sortPool.indices;_tIdx.length=0;');
  sub('const _tiles = _tIdx.map(idx => drawList[idx]);','const _tiles=sortPool.items;_tiles.length=_n;for(let i=0;i<_n;i++)_tiles[i]=drawList[_tIdx[i]];');
  sub('const perf232=', 'const sortPool={indices:[],items:[],near:[]};const perf232=');
  sub('near449=[];', 'near449=sortPool.near;near449.length=0;');
  sub('const ids=[];for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const a=q.buckets',`if(q.window&&q.window[0]===x0&&q.window[1]===x1&&q.window[2]===y0&&q.window[3]===y1){
   lab193Stats.candidates+=q.output.length;lab193Stats.ms+=performance.now()-started;return q.output;
  }
  const ids=q.ids??=[];ids.length=0;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const a=q.buckets`);
  sub('result=ids.map(i=>plants[i]);','result=ids.map(i=>plants[i]);q.window=[x0,x1,y0,y1];q.output=result;');
  sub('const data=new Float32Array(STRIDE*32768);','const data=new Float32Array(STRIDE*32768),dirtyBlocks=new Uint8Array(1024);');
  sub('first=Math.min(i,first);last=n;', 'dirtyBlocks[Math.floor(i/384)]=1;first=Math.min(i,first);last=n;');
  range('if(full){first=0;last=n;full=false}', 'g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,n/STRIDE)',`
   if(full){first=0;last=n;full=false;dirtyBlocks.fill(1,0,Math.ceil(n/384))}
   if(last>first){
    meters.enter('bufferUpload');
    for(let i=Math.floor(first/384);i*384<last;){
     if(!dirtyBlocks[i]){i++;continue}
     const lo=Math.max(first,i*384);
     do{dirtyBlocks[i++]=0}while(dirtyBlocks[i]);
     const size=Math.min(last,i*384)-lo;
     g.bufferSubData(g.ARRAY_BUFFER,lo*4,data,lo,size);stats.bufferBytes+=size*4;
    }
    meters.leave();
   }
   `);
  // Transparent vector strips can contain animated content even at constant camera.
  // Avoid the extra scratch copy. Keep each strip in its original paint position.
  range('const small=band(used,h);','stats.vectorUploads++;','upload(ink.canvas,0,0,N,used,h);');
 }
 return s
}
function run22(){}
