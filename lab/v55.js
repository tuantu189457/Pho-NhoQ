// Same fixture, sampling and counters on every arm. Reverse the second
// triplet to expose drift during a long run on mobile.
function suite55(s){
 const head=s.indexOf(' const order='),end=s.indexOf(' document.body.innerHTML',head);
 if(head<0||end<head)throw Error('V5.5 order');
 s=s.slice(0,head)+` const flags=['resident','painter','local','worker55'].map(k=>[k,q.get(k)==='0'?0:1]);
 const order=['V5.3','V5.4','V5.5','V5.5','V5.4','V5.3'],rest=15000;
 const id='pho-webgl-v55-r1-'+flags.map(f=>f[1]).join('');
 `+s.slice(end);
 return s.replaceAll('V5.3 / V5.4 ·','V5.3 / V5.4 / V5.5 ·')
 .replace('V5.3 · V5.4 · High','V5.3 · V5.4 · V5.5 · High')
 .replace('V5.4-deep-suite','V5.5-deep-suite').replace("version:'5.4',order","version:'5.5',flags,order")
 .replace('v54:1,gpu','v54:1,v55:1,...Object.fromEntries(flags),gpu')
 .replace("v54:order[i]==='V5.4'?'1':'0',gpu","v54:+(order[i]!=='V5.3'),v55:+(order[i]==='V5.5'),...Object.fromEntries(flags),gpu")
 .replace('Preflight V5.4','Preflight V5.5')
 .replace('d.elapsedMs=',"d.iteration=i<3?1:2;d.elapsedMs=")
 .replace('V5.3/V5.4 paired','V5.3')
 .replace("d.deep48?.tilePx!==256||d.deep48?.tileCapacity!==(order[i]==='V5.4'?96:112)","d.deep48?.tilePx!==(d.flags55?.resident?128:256)||d.deep48?.tileCapacity!==(d.flags55?.resident?384:order[i]==='V5.3'?112:96)")
 .replace("if(order[i]==='V5.4'){","if(order[i]!=='V5.3'){")
 .replace("if(order[i]==='V5.4'&&loss","if(order[i]!=='V5.3'&&loss")
 .replace('frame.remove();w=null;',`if(d.stage==='V5.5'){
   const baseline=results.filter(r=>r.stage==='V5.4').at(-1);
   if(baseline&&baseline.assessment.status==='valid'&&d.assessment.status==='valid'){
    d.v54Comparison=Object.fromEntries(['pan','zoom'].map(name=>{
     const row=d.rows.find(r=>r.name===name),ref=baseline.rows.find(r=>r.name===name);
     const saved=ref.io55.groundBytes?1-row.io55.groundBytes/ref.io55.groundBytes:null;
     return [name,{referenceRound:baseline.iteration,groundReduction:saved,meets90:saved===null?null:saved>=.9,fpsDelta:row.drawFps-ref.drawFps}]
    }))
   }
  }
  frame.remove();w=null;`)
 .replace('d.summary.core=stats22',`if(order[i]==='V5.5'&&(!d.flags55||d.deep54.workerErrors||(d.flags55.worker55&&!d.deep54.applied)||(d.flags55.resident&&!d.upload55.hits)))d.assessment={status:'invalid',reason:'Kiểm tra GPU / Worker'};
 if(d.rows.some(r=>r.io55.unassignedBytes!==0))d.assessment={status:'invalid',reason:'Sai tổng byte upload'};
 d.summary.core=stats22`)
 .replace("p.textContent=d.deep54?", "p.textContent=d.stage==='V5.5'?'V5.5 · '+d.upload55.hits+' hits / '+d.upload55.misses+' misses · pan / zoom '+d.rows.filter(r=>['pan','zoom'].includes(r.name)).map(r=>(r.io55.groundBytes/1048576).toFixed(2)).join(' / ')+' MiB':d.deep54?")
 .replaceAll('<100 ms','<50 ms').replaceAll('x=>x<100','x=>x<50')
 .replaceAll('[d.stage,','[d.stage+" #"+d.iteration,')
 .replace('arm:d.stage','arm:d.stage+" #"+d.iteration')
}
function patch55(s,q){
 const p=q.searchParams;
 if(p.get('arm')!=='C')return s;
 const enabled=p.get('v55')==='1',flags=Object.fromEntries(['resident','painter','local','worker55'].map(k=>[k,enabled&&p.get(k)!=='0']));
 function sub(a,b){
  const i=s.indexOf(a);
  if(i<0||i!==s.lastIndexOf(a))throw Error('V5.5 hook '+a.slice(0,70));
  s=s.slice(0,i)+b+s.slice(i+a.length)
 }
 function range(a,b,x){
  const i=s.indexOf(a),j=s.indexOf(b,i+1);
  if(i<0||j<0)throw Error('V5.5 range '+a);
  s=s.slice(0,i)+x+s.slice(j)
 }
 sub('const graph48Enabled=true,',`const flags55=${JSON.stringify(flags)};
 const upload55={hits:0,misses:0,evictions:0,reasons:{},layers:{},sources:{},spriteReuse:0,plans:0};
 function event55(k,n=1){const a=upload55.reasons;a[k]=(a[k]||0)+n}
 function bytes55(layer,w,h,count=1){
  const size=4*w*h,entry=upload55.layers[layer]??={bytes:0,calls:0,maxBytes:0};
  entry.bytes+=size;entry.calls+=count;entry.maxBytes=Math.max(entry.maxBytes,size/count);
  const key=layer+' '+(w/count)+'x'+h;upload55.sources[key]=(upload55.sources[key]||0)+count
 }
 const graph48Enabled=true,`);
 sub('stats.staticUploads++;stats.staticBytes','bytes55("sprites",w,h);stats.staticUploads++;stats.staticBytes');
 sub('stats.vectorUploads++;stats.vectorBytes','bytes55("vector",w,h);stats.vectorUploads++;stats.vectorBytes');
 sub('stats.groundUploads+=pack?1:size;',`bytes55(image===src.front?'groundPrefix':'groundSuffix',size*tilePx48,tilePx48,pack?1:size);
         stats.groundUploads+=pack?1:size;`);
 sub('stats.tileDrops=(stats.tileDrops||0)+1','upload55.evictions++;stats.tileDrops=(stats.tileDrops||0)+1');
 sub('if(missing.length){\n      const sources=',`upload55.hits+=want.length-missing.length;upload55.misses+=missing.length;
    for(const e of missing)event55(e.dirty?'edit':e.index==null?'newChunk':'animation');
    if(missing.length){
      const sources=`);
 sub('if(_ryNeedsBuild){\n      if(false&&auto22()',`if(_ryNeedsBuild){
      event55(roadYardDirty?'roadRevision':flip461?'lighting':yardWindowChanged528?'coverage':plan54?'pageReplace':'material');
      if(false&&auto22()`);
 if(p.get('v54')==='1'){
  sub('stats54.bytes+=bytes;',`bytes55(['groundPrefix','groundSuffix','grassFar','grassNear','paper'][unit-7],rect?rect[2]:img.width,rect?rect[3]:img.height);
  stats54.bytes+=bytes;`);
  if(!flags.resident){
   sub('stats54.reuse++;h.hits++','stats54.reuse++;upload55.hits++;h.hits++');
   sub('const old=[ctx,terrain53.detailZoom,cam.zoom];','upload55.misses++;const old=[ctx,terrain53.detailZoom,cam.zoom];')
  }
  sub('const scale=Math.ceil(base*4)/4;',`event55(!d?'pageCold':d.damage?'edit':d.lod!==lod?'lod':d.scale<base?'density':'pageEdge');
   const scale=Math.ceil(base*4)/4;`);
 }else s=s.replace('const flags55=', 'const plan54=null;const flags55=');
 sub("driverSyncMs:null,","driverSyncMs:null,flags55,upload55:structuredClone(upload55),");
 sub('function lab18New(name,t){lab18.row={','function lab18New(name,t){lab18.row={start55:structuredClone(upload55),');
 sub('lab18.rows.push({mode:q.mode',`lab18.rows.push({io55:delta55(q.start55,upload55),mode:q.mode`);
 sub('gpu2:{...v2.stats,errors:v2.stats.errors.slice()}', 'gpu2:{...v2.stats,meshUploaded55:v2.stats.native33.bufferUploadBytes,errors:v2.stats.errors.slice()}');
 sub('function lab18Snapshot(){',delta55.toString()+'\n function lab18Snapshot(){');
 sub('r.gl={drawCalls:dc',`const io=r.io55;
    io.measuredFrames=r.frames;
    io.cacheHitRate=io.hits+io.misses?io.hits/(io.hits+io.misses):null;
    io.textureUploadSubmitMs={ground:diff('groundUploadMs'),atlas:diff('atlasMs'),vector:diff('vectorUploadMs')};
    io.groundBytes=diff('groundBytes');io.uploadBytes=diff('uploadBytes');
    io.unassignedBytes=io.uploadBytes-Object.values(io.layers).reduce((a,v)=>a+v.bytes,0);
    io.instanceBytes=diff('bufferBytes');
    io.meshBytes=diff('meshUploaded55');
    io.groundBytesPerFrame=r.frames?io.groundBytes/r.frames:null;io.atlasEvictions=diff('evictions');
    const outside=r.profile42.map(f=>f.outsideCallbackMs).filter(Number.isFinite);
    io.outsideMs=outside.length?{samples:outside.length,mean:outside.reduce((a,b)=>a+b,0)/outside.length,p95:lab18P(outside,.95),p99:lab18P(outside,.99)}:null;
    r.gl={drawCalls:dc`);
 sub("lab18Phases.push(['toggle',1000],['demolish',500],['build',500],['hot',750]);",`lab18Phases.push(['toggle',1000],['demolish',500],['build',500],['hot',750]);
  const period55=lab18Phases.map(a=>Math.round(a[1]*.012));
  for(const a of lab18Phases)a[1]*=2;`);
 sub('cam=state.cam,u=r.renders/12;', 'cam=state.cam,u=(r.renders%period55[lab18.phase])/12;');
 if(!enabled)return s;
 sub("stage:'V5.4'","stage:'V5.5'");sub('WebGL V5.4 · High','WebGL V5.5 · High');
 if(!flags.worker55)sub('let thread=null,failed=false,epoch=0','let thread=null,failed=true,epoch=0');
 if(flags.painter){
  sub('function spriteDesc57(item,isNight,alerts){',sprite55.toString()+'\n const sprites55=new WeakMap();\n function spriteDesc57(item,isNight,alerts){');
  sub('r=spriteDesc57(item,windows462,_pendingAlerts);','r=sprite55(item,windows462,_pendingAlerts);');
  const key=s.match(/const planKey9=hwVectorOpt\?(.+):null;/);
  if(!key)throw Error('island plan key');
  sub(key[0],'const planKey9='+key[1]+';');
  sub('const plan9=hwVectorOpt&&cache.plan9','const plan9=cache.plan9');
  sub('if(hwVectorOpt)cache.plan9=', 'cache.plan9=');
 }
 if(!flags.local&&!flags.resident)sub('native33.invalidate();if(direct54)', 'for(const e of tiles.values())e.dirty=true;native33.invalidate();if(direct54)');
 if(!flags.resident)return s;
 return resident55(s)
}
function delta55(a,b){
 const out={};
 for(const k in b){
  if(typeof b[k]==='number'){out[k]=b[k]-a[k];continue}
  const group=out[k]={};
  for(const [name,n] of Object.entries(b[k])){
   const prev=a[k][name];
   if(typeof n==='number'){if(n!==prev)group[name]=n-(prev||0)}
   else if(n.calls!==prev?.calls)group[name]={calls:n.calls-(prev?.calls||0),bytes:n.bytes-(prev?.bytes||0)}
  }
 }
 return out
}
function sprite55(item,night,alerts){
 const c=item.cell;
 if(item.kind!=='tile'||!c||c.construction||c.rollingCut106||constructionFinishes.has(c)||hasUtilityMotion70(c)||c.type==='forest')return spriteDesc57(item,night,alerts);
 const old=sprites55.get(c)?.deref();
 if(old&&old.item===item&&old.night===night&&old.scale===SPRITE_SCALE&&old.rev===shadowCityRevision39&&old.road===trafficRoadRevision38&&old.image.width&&old.image.height&&old.theme===themeId420){
  collectAlert57(item,item.sz||getBuildingSize(c.type),alerts);upload55.spriteReuse++;return old
 }
 const r=spriteDesc57(item,night,alerts);
 if(r&&r.image&&typeof WeakRef==='function'){
  Object.assign(r,{night,scale:SPRITE_SCALE,rev:shadowCityRevision39,road:trafficRoadRevision38,theme:themeId420});
  sprites55.set(c,new WeakRef(r))
 }
 return r
}

// A fixed lattice in projected world units. Keep both lighting variants in
// one LRU; only visible slots are pinned. The original detailed pass is
// retained near borders, mountains, water and animated cloud shadows.
function resident55(s){
 function sub(a,b){const i=s.indexOf(a);if(i<0||s.lastIndexOf(a)!==i)throw Error('resident55 '+a.slice(0,72));s=s.slice(0,i)+b+s.slice(i+a.length)}
 function range(a,b,v){const i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<i)throw Error(a);s=s.slice(0,i)+v+s.slice(j)}
 sub('tilePx48=256','tilePx48=128');
 sub('if((!terrain53.capture||layer65.capturing)&&!terrain53.use){','if(!plan54&&(!terrain53.capture||layer65.capturing)&&!terrain53.use){');
 const materials=s.slice(s.indexOf('   if(!materials54){'),s.indexOf('   // Only update a subregion'));
 if(!materials.includes('send54(11'))throw Error('meadow source');
 range(' function drawWorld54(', '   function resident(...a)',`
 function materials55(){
 ${materials}
 }
 let mode55=null;
 `);
 // Compose the repeatable grass and paper under the transparent road prefix.
 sub('out vec2 coord;flat out vec4 limits;', 'out vec2 coord;out vec2 world55;flat out vec4 limits;');
 sub('vec2 pos=rect.xy+unit*rect.zw;', 'vec2 pos=rect.xy+unit*rect.zw;world55=pos/vec2(768.,512.);');
 sub('in vec2 coord;flat in vec4 limits;', 'in vec2 coord;in vec2 world55;uniform int mode55;flat in vec4 limits;');
 range('if(layer.x< -2.5){','      else if(layer.x<.5)',`if(layer.x<0.){
       if(mode55==3)c=texture(terrainOver,coord);
       else {
        c=layer.x< -1.5?vec4(0.):texture(terrain,coord);
        if(mode55>0){
         vec4 grass=mode55==2?texture(near54,world55):texture(far54,world55);
         vec4 paper=texture(paper54,world55*vec2(4.,512./192.));
         c+=(paper+grass*(1.-paper.a))*(1.-c.a);
        }
       }
      }
`);
 sub('spriteP33=p;g.useProgram(p);', "spriteP33=p;g.useProgram(p);mode55=g.getUniformLocation(p,'mode55');");
 sub('if(plan54){output={prefix:e.prefix,mesh:e.mesh,clip};stats.groundSplits++;return true}', '');
 sub('const structural461=!!plan54||roadSplit33.needs','const structural461=!!plan54&&(roadYardMeta.scale!==plan54.scale||plan54.localEdit)||roadSplit33.needs');
 range('    const tail=[night,z>.4','    const same51=view51',`    const bounds=[cam.x-vw/(2*z),cam.y-vh/(2*z),cam.x+vw/(2*z),cam.y+vh/(2*z)];
    const flat=lab18.auto&&state.colorMode&&!tyMode110&&!state.undergroundView&&!mountainMap379&&
     state.weather==='sunny'&&state.overlay==='none'&&state.tool==='select'&&!shore201.wet.size&&bounds[1]>(night?950:350)&&
     Math.max(-bounds[0],bounds[2])/ISO_HW+Math.max(Math.abs(bounds[1]/ISO_HH-119),Math.abs(bounds[3]/ISO_HH-119))<118;
    const stable=chooseDensity46(baseDensity,dpr,z,bounds);
    const target=Math.max(stable,Math.ceil((z<.58?.58:Math.max(1,z))*dpr*64)/64);
    const centered=[bounds[0],bounds[1]-(MAP_SIZE-1)*ISO_HH,bounds[2],bounds[3]-(MAP_SIZE-1)*ISO_HH];
    const density=tileRange48(centered,target,tilePx48).count<=tileCap48?target:stable;
    const tail=[night,flat,flat?hnLod430():[z>.4,z>=.58,z>.70,z>=.78],themeId420,shore201.revision,state.weather,density].join('/');
    if(flat){materials55();stats54.frames++}else stats54.tiled++;
`);
 range(' const options=new Set();if(!same51)', '    if(density>baseDensity)',` const fresh=e=>!!e&&!e.dirty&&(flat||!(e.py<350||shore201.wet.size||night)||Math.abs(t-e.t)<(z<=.60?.20:z<=.78?.125:.075));
`);
 sub('const animated=py<350||shore201.wet.size||night;', 'const animated=!flat&&(py<350||shore201.wet.size||night);');
 sub('    const want=same51?view51.want:[],missing=[];',`    const sameChunks=same51||!!view51&&view51.tail===tail&&view51.left===left&&view51.right===right&&view51.top===top&&view51.bottom===bottom;
    const want=sameChunks?view51.want:[],missing=[];`);
 sub('if(same51){stats51.viewHits++;for(const e of want){','if(sameChunks){stats51.viewHits++;for(const e of want){');
 sub('view51={x:cam.x,y:cam.y,z,tail,vw,vh,dpr,density,want}', 'view51={left,right,top,bottom,x:cam.x,y:cam.y,z,tail,vw,vh,dpr,density,want}');
 sub('const before=[vw,vh,cam.x,cam.y,z,ctx,terrain53.detailZoom],mark=mark56();',`const before=[vw,vh,cam.x,cam.y,z,ctx,terrain53.detailZoom],mark=mark56();
      if(flat){
       const scale=Math.ceil(density*4)/4,localEdit=flags55.local&&need.every(e=>e.dirty);
       const x0=Math.floor((a*side-2/density-16)/64)*64,y0=Math.floor((b*side-2/density-16)/64)*64;
       const x1=Math.ceil((a*side+(w-2)/density+16)/64)*64,y1=Math.ceil((b*side+(height-2)/density+16)/64)*64;
       const span=Math.min(2432,Math.floor(2432/scale)),reach=Math.min(1152,Math.floor(1152/scale));
       const central=!localEdit&&x0>=-span&&x1<=span&&y0>=2023-reach&&y1<=2023+reach;
       plan54=central?{x:-span,y:2023-reach,w:2*span,h:2*reach,scale,page:true,local:true}:
        {x:x0,y:y0,w:x1-x0,h:y1-y0,scale,page:true,local:true,localEdit};
       if(plan54.w*scale>5120||plan54.h*scale>5120)throw Error('V5.5 world bounds');
       h.g.resetTransform();h.g.clearRect(0,0,w,height);upload55.plans++;
      }`);
 sub('[vw,vh,cam.x,cam.y,cam.zoom,ctx,terrain53.detailZoom]=before;', 'plan54=null;[vw,vh,cam.x,cam.y,cam.zoom,ctx,terrain53.detailZoom]=before;');
 sub('e.parts51=null;e.mesh=src.split?.mesh||null;',`e.parts51=null;e.mesh=src.split?.mesh||null;
        // All 860 road cells lie in the central 48x48 diamond. Include a
        // 192-unit guard for junction decoration, strokes and filtering.
        const dx=Math.max(0,Math.abs(e.px+side/2)-side/2),dy=Math.max(0,Math.abs(e.py+side/2-2023)-side/2);
        e.empty55=flat&&!!e.mesh&&dx+2*dy>48*ISO_HW+192;`);
 sub('while(hi<list.length&&list[hi].v===e.v', 'while(hi<list.length&&list[hi].empty55===e.empty55&&list[hi].v===e.v');
 sub('g.activeTexture(g.TEXTURE7);send53(src.front,e.u,e.v,lo,hi);', 'if(!e.empty55){g.activeTexture(g.TEXTURE7);send53(src.front,e.u,e.v,lo,hi)}');
 sub('prefix52[j++]=-1;','prefix52[j++]=e.empty55?-2:-1;');
 sub('}else h.hits++;\n    const split52', '}else{h.hits++;stats54.reuse++}\n    const split52');
 sub('      ground52(want,side);',`      g.uniform1i(mode55,flat?(z>.70?2:1):0);
      ground52(want,side);`);
 range('      for(const e of want)if(e.mesh)put(', '    }\n   }\n   function begin(h',`      g.uniform1i(mode55,3);
      if(want.every(e=>e.mesh))ground52(want,side);
      else{for(const e of want)if(e.mesh)put(e.px,e.py,side,side,(e.u+2)/terrainW53,(e.v+2)/terrainH53,tileInner48/terrainW53,tileInner48/terrainH53,-2,1,1);submit()}
      g.uniform1i(mode55,0);
`);
 sub('const side=tileInner48/density,key=density', 'const origin55=(MAP_SIZE-1)*ISO_HH,side=tileInner48/density,key=density');
 sub('top=Math.floor(bounds[1]/side),bottom=Math.floor(bounds[3]/side)', 'top=Math.floor((bounds[1]-origin55)/side),bottom=Math.floor((bounds[3]-origin55)/side)');
 sub('px=x*side,py=y*side;', 'px=x*side,py=origin55+y*side;');
 sub('cam.y=b*side+(height/2-2)/density;', 'cam.y=origin55+b*side+(height/2-2)/density;');
 sub('Math.floor((b*side-2/density-16)/64)', 'Math.floor((origin55+b*side-2/density-16)/64)');
 sub('Math.ceil((b*side+(height-2)/density+16)/64)', 'Math.ceil((origin55+b*side+(height-2)/density+16)/64)');
 sub('       for(const e of missing){\n        if(e.index===undefined)',`       let victims55;
       for(const e of missing){
        if(e.index===undefined)`);
 range('          let old;\n          for(const v of tiles.values())','          if(!old)throw Error("tile pin invariant")',`          // Sort once per miss group. Keep pinned chunks and prioritize
          // recent urban coverage over distant margins of the empty map.
          if(!victims55)victims55=Array.from(tiles.values()).filter(v=>v.age!==frame)
            .sort((a,b)=>a.distance55-b.distance55||b.age-a.age);
          const old=victims55.pop();
`);
 sub('tiles.set(e.id,e)', 'e.distance55=Math.max(Math.abs(e.px+side/2),vw/vh*Math.abs(e.py+side/2-origin55));tiles.set(e.id,e)');
 sub('native33.draw(want,world,cv.width',`let batch55=want;
      if(!missing.length&&want.patch55)batch55=want.patch55;
      else{
       want.patch55=null;
       const m=want[0].mesh;
       if(m&&want.every(e=>e.mesh?.data===m.data&&e.mesh.col.every((v,i)=>v===m.col[i])&&e.clip[0]<=e.px+.001&&e.clip[1]<=e.py+.001&&e.clip[2]>=e.px+side-.001&&e.clip[3]>=e.py+side-.001)){
        const px=left*side,py=origin55+top*side,w=(right+1-left)*side,h=(bottom+1-top)*side;
        batch55=want.patch55=[{px,py,side:Math.max(w,h),mesh:m,clip:[px,py,px+w,py+h]}]
       }
      }
      native33.draw(batch55,world,cv.width`);
 // Index each theme/density by lattice coordinate. Dirty edits touch
 // only the intersecting keys, including offscreen day/night entries.
 sub('let mode55=null;', 'let mode55=null;const levels55=new Map();');
 sub('tiles.clear();view51=null;', 'tiles.clear();levels55.clear();view51=null;');
 sub('tiles.delete(old.id);e.index=old.index;', 'tiles.delete(old.id);if(!--old.level55.count)levels55.delete(old.level55.key);e.index=old.index;');
 sub('tiles.set(e.id,e)',`let level=levels55.get(key);
         if(!level)levels55.set(key,level={key,side,count:0});
         level.count++;e.level55=level;tiles.set(e.id,e)`);
 if(s.includes('if(direct54)direct54.damage=boxes;'))sub('if(direct54)direct54.damage=boxes;','');
 range('    let marked=0;for(const e of tiles.values())','native33.invalidate();',`    let marked=0;
    for(const {key,side} of levels55.values()){
     const origin=(MAP_SIZE-1)*ISO_HH;
     for(const [l,t,r,b] of boxes){
      for(let y=Math.floor((t-origin-3)/side);y<=Math.floor((b-origin+3)/side);y++)
       for(let x=Math.floor((l-3)/side);x<=Math.floor((r+3)/side);x++){
        const e=tiles.get(key+'/'+x+'/'+y);if(e&&!e.dirty){e.dirty=true;marked++}
       }
     }
    }
    if(!flags55.local)for(const e of tiles.values())e.dirty=true;
    `);
 return s
}
