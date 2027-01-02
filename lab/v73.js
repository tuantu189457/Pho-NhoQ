// V7.3 is confined to the benchmark iframe. Generate the very same near
// artwork once, with the original seeds, resolution and painter.
function plantWorker73(){
 self.window=self;
 self.document={createElement:()=>new OffscreenCanvas(1,1)};
}
function bake73(){
 const start=performance.now();
 let bitmap;
 natural433.grassFill({createPattern(c){bitmap=c.transferToImageBitmap();return {setTransform(){}}}},true);
 postMessage({bitmap,ms:performance.now()-start},[bitmap])
}
function prepare73(source,install){
 const info=window.plants73={status:'fallback',used:0,bytes:0,treeCalls:0,grassCalls:0};
 if(!window.Worker||!window.OffscreenCanvas)return;
 let worker,url,timeout;
 function stop(status){
  info.status=status;
  clearTimeout(timeout);worker?.terminate();if(url)URL.revokeObjectURL(url);url=null
 }
 try{
  url=URL.createObjectURL(new Blob([source],{type:'application/javascript'}));
  worker=new Worker(url);
  info.status='pending';
  worker.onerror=e=>{info.error=e.message;e.preventDefault();stop('worker error')};
  worker.onmessageerror=()=>stop('message error');
  timeout=setTimeout(()=>stop('timeout'),15000);
  window.addEventListener('pagehide',()=>{if(info.status==='pending')stop('cancelled')},{once:true});
  worker.onmessage=({data:{bitmap,ms}})=>{
   if(info.status!=='pending'||bitmap.width!==1536||bitmap.height!==1024||!install(bitmap)){
    bitmap.close();return stop('discarded')
   }
   info.used++;info.bytes=bitmap.width*bitmap.height*4;
   info.workerMs=ms;stop('ready')
  }
 }catch{stop('unsupported')}
}
async function landscape73(raw){
 const tag='<script src="js/landscape433.js?v=433"></script>';
 if(!raw.includes(tag))return raw;
 try{
  const res=await fetch('js/landscape433.js?v=433');if(!res.ok)return raw;
  const source=await res.text(),anchor='const grass=[],patterns=new WeakMap();';
  if(!source.includes(anchor)||/<\/script/i.test(source))return raw;
  const body='('+plantWorker73+')();\n'+source+'\n('+bake73+')();';
  const code=source
   .replace('const i=+near;', 'if(near)window.plants73.grassCalls++;const i=+near;')
   .replace('const key=kind+variant+Number(near);','if(near)window.plants73.treeCalls++;const key=kind+variant+Number(near);')
   .replace(anchor,()=>anchor+`
    (${prepare73})(${JSON.stringify(body)},b=>{
     if(grass[1])return false;
     grass[1]=b;
     return true
    });`);
  return raw.replace(tag,()=>'<script>'+code+'</script>')
 }catch{return raw}
}
function suite73(s){
 return s.replaceAll('V7.2','V7.3').replace("version:'7.2'","version:'7.3'").replace('v72-r1','v73-r1')
 .replace('const flags=[',`const flags=[...['plants73','fg73','pack73','trace73'].map(k=>[k,+(q.get(k)!=='0')]),`)
 .replace("+(q.get('gpu')", "+flags.map(x=>x[1]).join('')+'-'+(q.get('gpu')")
 .replace('const d=structuredClone(w.result);',`const d=structuredClone(w.result);
 for(const r of d.rows){
  const a=r.profile42||[];
  for(let k=0;k<a.length;k++){
   const f=a[k],next=a[k+1];
   f.afterCallbackMs73=next?.serial===f.serial+1?next.outsideCallbackMs:null;
   f.zoom73=r.detail48?.[k]?.camera?.[2]??null
  }
 }
 `)
}
// Both arms get the same non-blocking probes. A signaled fence only
// describes completion by the poll. Neither probe reports GPU duration.
function patch73(s,q){
 const p=q.searchParams;if(p.get('arm')!=='C')return s;
 const variant=p.get('variant57')||'Direct',test=variant==='V7.3';
 if(test)p.set('variant57','V7.2');
 try{s=patch72(s,q)}finally{p.set('variant57',variant)}
 function sub(a,b){
  const i=s.indexOf(a);
  if(i<0||i!==s.lastIndexOf(a))throw Error('V7.3 hook '+a.slice(0,75));
  s=s.slice(0,i)+b+s.slice(i+a.length)
 }
 sub('const stats71={variant:', 'const stats73={plants:window.plants73||null,fences:[],skipped:0};const stats71={variant:');
 sub('deep71:{...stats71,','deep73:structuredClone(stats73),deep71:{...stats71,');
 if(p.get('trace73')!=='0'){
  sub('let active=null,lastEnd=null,serial=0;',`
 let active=null,lastEnd=null,serial=0;
 const task73=new MessageChannel(),waiting73=new Map();
 task73.port1.onmessage=({data})=>{
  const q=waiting73.get(data);if(!q)return;
  q.record.taskDelayMs73=performance.now()-q.at;waiting73.delete(data)
 };`);
  sub('residualMs:total-covered,counters:delta})',`residualMs:total-covered,counters:delta});
  if(waiting73.size<8){
   waiting73.set(a.serial,{record:a.row.profile42.at(-1),at:now});
   task73.port2.postMessage(a.serial)
  }`);
  sub("cv.addEventListener('webglcontextlost',e=>{e.preventDefault();stats.contextLost++;",`
  let bytes73=0;
  const pending73=[];
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();stats.contextLost++;
   for(const q of pending73)q.record.status='lost';pending73.length=0;`);
  sub('timer.start();g.clear(g.COLOR_BUFFER_BIT);frame++;',`
    for(let i=pending73.length-1;i>=0;i--){
     const {sync,record}=pending73[i];
     const reply=g.clientWaitSync(sync,0,0);
     record.polls++;
     if(reply===g.TIMEOUT_EXPIRED)continue;
     record.status=reply===g.WAIT_FAILED?'failed':'signaled';
     g.deleteSync(sync);pending73.splice(i,1)
    }
    bytes73=stats.uploadBytes;
    timer.start();g.clear(g.COLOR_BUFFER_BIT);frame++;`);
  sub('try{flush();submit()}finally{timer.end()}',`try{flush();submit()}finally{timer.end()}
    if(lab18.row&&stats.uploadBytes-bytes73>=1048576){
     const sync=pending73.length<4&&g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);
     if(sync){
      const record={phase:lab18.row.name,index:lab18.row.renders,bytes:stats.uploadBytes-bytes73,zoom:state.cam.zoom,polls:0,status:'pending'};
      pending73.push({sync,record});stats73.fences.push(record)
     }else stats73.skipped++
    }`)
 }
 if(!test)return s;
 s=s.replaceAll('V7.2','V7.3');
 sub('const upload55={','const upload55={fgHits73:0,cullHits73:0,treeHits73:0,packedPairs73:0,');
 if(p.get('pack73')!=='0'){
  // Reuse the existing strip for adjacent pairs as well. Preserve both
  // gutters, never bridge holes, and keep eviction order and bytes intact.
  sub('const size=hi-lo,pack=size>=3;', 'const size=hi-lo,pack=size>=2;if(size===2)upload55.packedPairs73++;');
  sub('suffixUploads+=hi-lo>=3?1:hi-lo;', 'suffixUploads+=hi-lo>=2?1:hi-lo;')
 }
 if(p.get('fg73')!=='0'){
  sub('e.drawFrame47=frame;e.box47=[x,y,x+w,y+h];',`e.drawFrame47=frame;
   const b=e.box47??=[0,0,0,0];b[0]=x;b[1]=y;b[2]=x+w;b[3]=y+h;`);
  sub('function lab203Outside(item,l,t,r,b){',`
  const bounds73=new WeakMap(),trees73=new WeakMap();
  function lab203Outside(item,l,t,r,b){`);
  sub('const d=Math.max(sz.w,sz.h),half=Math.round(74+',`
    const memo=bounds73.get(c);
    if(memo&&memo.tx===item.x&&memo.ty===item.y&&memo.type===c.type&&memo.rot===c.rot&&
       memo.w===sz.w&&memo.h===sz.h&&memo.hw===ISO_HW&&memo.hh===ISO_HH&&memo.elev===SIDEWALK_ELEV&&
       memo.rev===trafficRoadRevision38&&memo.surface===surface72(junctionScope212?.surface)&&
       memo.snap===c.curbSnap233&&memo.dx===c.curbDX227&&memo.dy===c.curbDY227&&
       memo.vx===c.visualOffsetX&&memo.vy===c.visualOffsetY){
      upload55.cullHits73++;
      return memo.r<=l||memo.l>=r||memo.b<=t||memo.t>=b
    }
    const d=Math.max(sz.w,sz.h),half=Math.round(74+`);
  sub('// Conservative union of static fast and fallback placements; preserve all alerts.',`
    if(!curbCompact232(c.type)||c.curbSnap233===1)bounds73.set(c,{
     tx:item.x,ty:item.y,type:c.type,rot:c.rot,w:sz.w,h:sz.h,hw:ISO_HW,hh:ISO_HH,elev:SIDEWALK_ELEV,
     rev:trafficRoadRevision38,surface:surface72(junctionScope212?.surface),snap:c.curbSnap233,
     dx:c.curbDX227,dy:c.curbDY227,vx:c.visualOffsetX,vy:c.visualOffsetY,
     r:p.x+half+2,l:p.x-half-2,b:p.y+bot+2,t:p.y-top-Math.abs(SIDEWALK_ELEV)-2
    });`);
  sub('lab20DrawTree({drawImage(image,x,y,w,h){',`
          const a73=trees73.get(item);
          if(a73&&a73.near===close433&&a73.species===item.species&&a73.variant===item.variant&&
             a73.tx===item.x&&a73.ty===item.y&&a73.scale===item.s){
           upload55.treeHits73++;lab20.treeCalls++;
           if(a73.x+a73.w<=left57||a73.x>=right57||a73.y+a73.h<=top57||a73.y>=bottom57)continue;
           group57='static21';run57.push(a73);if(run57.length>=48)flush57();continue
          }
          lab20DrawTree({drawImage(image,x,y,w,h){
            trees73.set(item,{item,image,x,y,w,h,tx:item.x,ty:item.y,scale:item.s,near:close433,species:item.species,variant:item.variant});`);
  sub('function collectAlert57(item,sz,_pendingAlerts){',`function collectAlert57(item,sz,_pendingAlerts){
        if(item.cell.roadOk!==false&&item.cell.powerOk!==false&&item.cell.waterOk!==false)return;`);
  // Use the original renderer predicates verbatim. Keep the sprite LRU
  // authoritative, including day/night, animation, edits and eviction.
  const material=s.match(/if\((m57&&m57\.angle===cell\.pose[^\n]+?)\)\{/);
  const placed=s.match(/if\((prior&&prior\.tx===item\.x&&prior\.ty===item\.y&&prior\.rev===trafficRoadRevision38[^{}]+?)\)\{/);
  if(!material||!placed)throw Error('V7.3 building guards');
  sub('function spriteDesc57(item,isNight,alerts){',`
  function resident73(item,isNight){
   const cell=item.cell,sz=item.sz,tx=item.x,ty=item.y,motion70=false;
   if(!sz||cell.pose||cell.construction||cell.rollingCut106||cell.structureOnly||
      !Object.hasOwn(lab203CullTop,cell.type)||cache192.has(cell.type)||constructionFinishes.has(cell))return null;
   const m57=spriteKeys57.get(cell);
   if(!(${material[1]}))return null;
   const prior=placement72.get(cell),sp=buildingSpriteCache.get(m57.key);
   if(!sp?.canvas?.width||!sp.canvas.height||!(sp.w>0&&sp.h>0)||!(${placed[1]}))return null;
   lab203.hits++;buildingSpriteCache.touch72(m57.key,sp);
   upload55.placementHits72++;upload55.fgHits73++;
   return {item,image:sp.canvas,x:prior.x,y:prior.y,w:sp.w,h:sp.h}
  }
  function spriteDesc57(item,isNight,alerts){`);
  sub("const g=lab18.running&&lab18.mode==='B'&&!tyMode110&&(lab206Eligible(item)||item.kind==='curb_tree163'||item.kind==='sw_tree')?'static21':drawGroup57(item);",`
        const prep57=mark56();
        const quick73=join72&&!tyMode110&&item.kind==='tile'?resident73(item,windows462):null;
        const g=quick73||lab18.running&&lab18.mode==='B'&&!tyMode110&&(lab206Eligible(item)||item.kind==='curb_tree163'||item.kind==='sw_tree')?'static21':drawGroup57(item);`);
  sub('else flush57()}const prep57=mark56();','else flush57()}');
  sub('let r=null;try{r=spriteDesc57(item,windows462,_pendingAlerts);}',`
        let r=quick73;try{
         if(r)collectAlert57(item,item.sz,_pendingAlerts);
         else r=spriteDesc57(item,windows462,_pendingAlerts);
        }`);

 }
 return s
}
