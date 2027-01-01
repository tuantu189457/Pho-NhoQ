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
 return s
}
function run22(){}
