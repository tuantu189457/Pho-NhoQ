
// Same frozen fixture as V5.0c. Index the full dependency halo, including
// empty buckets: adding a new road can invalidate an existing corner.
function reverse51(stats){
 let previous=new Map(),owners=new Map(),records=new Map(),size=0;
 function corners(index,centers,n,compute){
  if(n!==size){previous.clear();owners.clear();records.clear();size=n}
  const dirty=new Set(),next=new Map();
  function invalidate(k){for(const id of owners.get(k)||[])dirty.add(id)}
  for(const [k,list] of index){
   const old=previous.get(k);
   if(!old||old.length!==list.length||list.some((p,i)=>p!==old[i]))invalidate(k);
   next.set(k,list.slice())
  }
  for(const k of previous.keys())if(!next.has(k))invalidate(k);
  previous=next;
  const live=new Set(),seen=new Set(),out=[];
  for(const c of centers){
   const id=c.x+','+c.y;live.add(id);
   let rec=records.get(id);
   if(!rec){
    rec={keys:[]};records.set(id,rec);
    for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
     const x=Math.round(c.x)+dx,y=Math.round(c.y)+dy;
     if(x<0||x>=n||y<0||y>=n)continue;
     const k=y*n+x;rec.keys.push(k);
     if(!owners.has(k))owners.set(k,new Set());
     owners.get(k).add(id)
    }
   }
   if(!rec.rows||dirty.has(id)){rec.rows=compute(index,[c],true);stats.cornerBuilds++}
   else stats.cornerReuse++;
   for(const {sig,points} of rec.rows)if(!seen.has(sig)){
    seen.add(sig);out.push(points.map(p=>p.slice()))
   }
  }
  for(const [id,rec] of records)if(!live.has(id)){
   for(const k of rec.keys){const set=owners.get(k);set.delete(id);if(!set.size)owners.delete(k)}
   records.delete(id)
  }
  stats.buckets=owners.size;stats.invalidated+=dirty.size;
  return out
 }
 return {corners}
}
// Probe the actual lane sampler before the timed rows. Never touch the city.
function audit51(){
 const deck=(from,to,h=0,arc242)=>lanes237.islandDeck432({
  from,to,h0:h,h1:h,laneCount:2,oneWay:true,roadClass:'highway',arc242
 });
 const arc=deck([32,24],[24,32],1,{center:[24,24],turn:1,span:1});
 const over=deck([16,24],[36,24],2),under=deck([24,16],[24,36]);
 const cross=[...arc,...over,...under,...deck([18,18],[33,33]),...deck([32,24],[24,32])];
 const rect=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b],[l,t]];
 const ring=[rect(5,5,14,6),rect(5,6,6,15),rect(13,6,14,15),rect(6,14,13,15),
  rect(6,6,9,8),rect(9,9,10,10),rect(9,9,10,10)];
 const stats={localPaths:0,fullFallback:0,paths:0,kept:0,removedEdges:0,reused:0,checks:0,errors:0};
 const test=detect51(stats);
 const counts=[arc,[...over,...under],cross,ring,ring.slice(1)].map(paths=>
  test.run(islands432.detect,islands432,[paths,120]).map(f=>f.land.length));
 const pass=test.audit()&&arc.length>10&&over.length>10&&under.length>10&&counts[3].includes(2)&&!counts[4].length;
 return {pass,checks:stats.checks,curve:arc.length,overpass:over.length,junction:cross.length,rings:counts}
}
// Keep per-frame records, omit zero counters and round only measured times.
function export51(report){
 const data=structuredClone(report);
 for(const d of data.results)for(const r of d.rows||[]){
  for(const row of [...(r.detail48||[]),...(r.profile42||[]),...(r.slowest||[])]){
   for(const k of ['exclusive','inclusive','counts','phases','counters','stages']){
    const obj=row[k];if(!obj||Array.isArray(obj))continue;
    for(const key of Object.keys(obj)){
     if(obj[key]===0)delete obj[key];
     else if(typeof obj[key]==='number'&&k!=='counts'&&k!=='counters')obj[key]=+obj[key].toFixed(3)
    }
   }
  }
 }
 data.sparseFrameMetrics='Omitted zero counters and timings. Frame timings rounded to 0.001 ms.';
 return JSON.stringify(data)
}
// Each trim depends on exactly the core buckets it actually tested, up to
// and including its first obstruction. Reverse edges also cover empty cells.
function trims51(stats){
 const readers=new Map(),cache=new Map();
 let last=null;
 function drop(id){
  const rec=cache.get(id);if(!rec)return;
  for(const k of rec.keys){const r=readers.get(k);r.delete(id);if(!r.size)readers.delete(k)}
  cache.delete(id);stats.trimInvalid++
 }
 function begin(core){
  if(core===last)return;
  if(last)for(const [k,ids] of readers){
   const a=last.get(k),b=core.get(k);
   if(a!==b&&(!a||!b||a.length!==b.length||a.some((p,i)=>p!==b[i])))for(const id of ids)drop(id)
  }
  last=core;stats.trimBuckets=readers.size
 }
 function save(id,keys,value){
  if(cache.size>=24000)drop(cache.keys().next().value);
  cache.set(id,{keys,value});
  for(const k of keys){if(!readers.has(k))readers.set(k,new Set());readers.get(k).add(id)}
  stats.trimMiss++
 }
 return {begin,save,cache}
}
function patch51(s,q){
 const mode=q.searchParams.get('v51');
 if(!mode||mode==='base'||q.searchParams.get('arm')!=='C')return s;
 function sub(a,b){
  const i=s.indexOf(a);
  if(i<0||s.lastIndexOf(a)!==i)throw Error('V5.1 hook '+a.slice(0,75));
  s=s.slice(0,i)+b+s.slice(i+a.length)
 }
 const edit=mode!=='render',render=mode!=='edit';
 sub("stage:'V5.0c'","stage:'"+(edit?(render?'V5.1':'V5.1-E'):'V5.1-R')+"'");
 sub('const reg43=regional43();',[reverse51,reduce51,detect51,audit51,trims51].map(f=>f.toString()).join('\n')+`
 const stats51={edit:${edit},render:${render},trimHit:0,trimMiss:0,trimInvalid:0,trimBuckets:0,cornerBuilds:0,cornerReuse:0,invalidated:0,buckets:0,
  localPaths:0,fullFallback:0,paths:0,kept:0,reused:0,removedEdges:0,checks:0,errors:0,staticHits:0,batches:0,instances:0,chunkHits:0,viewHits:0,occupiedHits:0};
 const reg43=regional43(),groundPaths51=new WeakMap(),trim51=trims51(stats51),reverseIndex51=[reverse51(stats51),reverse51(stats51)],detector51=detect51(stats51);
 let list51=null;`);
 sub('driverSyncMs:null,deep49:', 'driverSyncMs:null,deep51:{...stats51},deep49:');
 if(edit){
  sub('let regionalAudit44;try{regionalAudit44=auditRegional44()}', 'let regionalAudit44;try{regionalAudit44=auditRegional44();stats51.geometry=audit51();regionalAudit44.pass&&=stats51.geometry.pass}');
  sub("memoJunction23('junctionCorners',(i,c)=>reg43.corners(i,c,MAP_SIZE,corner23),index,centers)","reverseIndex51.corners(index,centers,MAP_SIZE,corner23)");
  sub('junctionCornerFill215(outerIndex,cornerCenters)','junctionCornerFill215(outerIndex,cornerCenters,inflate)');
  sub('function hwOrig13_junctionCornerFill215(index,centers)','function hwOrig13_junctionCornerFill215(index,centers,inflate)');
  sub('reverseIndex51.corners(index,centers,MAP_SIZE,corner23)','reverseIndex51[+!!inflate].corners(index,centers,MAP_SIZE,corner23)');
  sub('const drawMarks46=()=>{',`const drawMarks46=()=>{
      const trace51=live&&!curves.length&&!!memo21;
      if(trace51)trim51.begin(core);
      let touched51=null;`);
  sub('const p=section(a,t,w);return junctionContains212(core,node.x+p[0],node.y+p[1]);',`const p=section(a,t,w),x=node.x+p[0],y=node.y+p[1];
        if(touched51)touched51.add(junctionKey212(Math.round(x),Math.round(y)));
        return junctionContains212(core,x,y);`);
  sub('const steps=steps21(limit);',`const id51=trace51?[MAP_SIZE,node.x,node.y,a.ux,a.uy,a.nx,a.ny,w,limit].join('/'):null;
        if(trace51){
         const old=trim51.cache.get(id51);
         if(old){stats51.trimHit++;values?.set(id,old.value);return old.value}
         touched51=new Set()
        }
        const steps=steps21(limit);`);
  sub('values?.set(id,result);return result;',`if(touched51){trim51.save(id51,touched51,result);touched51=null}
        values?.set(id,result);return result;`);
  // The silhouette and the raised sidewalk share XY but alternate Z.
  sub('let c=paths49.get(points);','const paths51=z===0?groundPaths51:paths49;let c=paths51.get(points);');
  sub('paths49.set(points,c);','paths51.set(points,c);');
  sub('islands49.run(fn,self,args)','detector51.run(fn,self,args)');
  sub('road49Stats.islandAudit=islands49.audit();','road49Stats.islandAudit=detector51.audit();');
 }
 if(!render)return s;
 // Retain only the occupied-cell prefix. Actors, signals and depth sorting
 // still run each frame; the exact viewport is part of the key.
 sub('if(decorRevision49!==decorKey49){roadDecorCache49.clear();decorRevision49=decorKey49;}',`
 if(decorRevision49!==decorKey49){roadDecorCache49.clear();decorRevision49=decorKey49;list51=null}
 const bounds51=[_vLeft,_vRight,_vTop,_vBot,state.cam.zoom,state.grid,themeId420,ISO_HW,ISO_HH];
 if(list51&&bounds51.every((v,i)=>v===list51.bounds[i])){
  for(const item of list51.items)drawList.push(item);
  stats51.staticHits++;count47('staticHits51')
 }else{`);
 sub('// V42: cached visual lamps;', 'list51={bounds:bounds51,items:drawList.slice()};}\n // V42: cached visual lamps;');
 sub('labFillRefresh18();v2.damage(batch49);','list51=null;labFillRefresh18();v2.damage(batch49);');
 // Under the benchmark fixture the occupied polygons change only with edits.
 sub('const occupied=[],rails=metro187().cells;',`const rails=metro187().cells;
 const keep51=cache.occ51?.rev===shadowCityRevision39&&cache.occ51.road===trafficRoadRevision38;
 const occupied=keep51?cache.occ51.value:[];
 if(keep51)stats51.occupiedHits++;else{`);
 sub('const previous46=cache.occupied46;',`cache.occ51={rev:shadowCityRevision39,road:trafficRoadRevision38,value:occupied};}
 const previous46=cache.occupied46;`);
 // Query world-space chunk membership once per immutable source and clip.
 sub('for(const c of chunks.query(source,...a)){',`let ref=e.parts51;
 if(ref&&ref.source===source&&ref.a.every((v,i)=>v===a[i]))stats51.chunkHits++;
 else e.parts51=ref={source,a,parts:chunks.query(source,...a)};
 for(const c of ref.parts){`);
 sub('e.mesh=split33?.mesh||null;', 'e.parts51=null;e.mesh=split33?.mesh||null;');
 sub('const tiles=new Map();','const tiles=new Map();let view51=null;');
 sub('const options=new Set();for(const e of tiles.values())',`const same51=view51&&view51.x===cam.x&&view51.y===cam.y&&view51.z===z&&view51.tail===tail&&view51.vw===vw&&view51.vh===vh&&view51.dpr===dpr;
 const options=new Set();if(!same51)for(const e of tiles.values())`);
 sub('const density=selectDensity44(stableDensity,','const density=same51?view51.density:selectDensity44(stableDensity,');
 sub('const want=[],missing=[];',`const want=same51?view51.want:[],missing=[];
 if(same51){stats51.viewHits++;for(const e of want){
  e.age=frame;
  if(fresh(e)){stats.tileHits=(stats.tileHits||0)+1;count47("tileHit48")}
  else{missing.push(e);count47("tileMiss48");count47(e.dirty?"tileDirty48":"tileStale48")}
 }}else{`);
 sub('e.age=frame;want.push(e);\n    }','e.age=frame;want.push(e);\n    }view51={x:cam.x,y:cam.y,z,tail,vw,vh,dpr,density,want};}');
 sub("groundKey='';tiles.clear();","groundKey='';tiles.clear();view51=null;");
 // Pack adjacent opaque sprites directly into the same instance stream.
 // Never reorder around vectors or bypass atlas allocation/revision checks.
 sub('},damage(changes){',`},batch51(run){
   if(!active||clipDepth>=0||main.globalCompositeOperation!=='source-over'||main.globalAlpha!==1)return false;
   const m=matrix();if(m.b||m.c||m.a<=0||m.d<=0||Math.abs(m.a-world.a)>=1e-6||Math.abs(m.d-world.d)>=1e-6)return false;
   const dx=(m.e-world.e)/world.a,dy=(m.f-world.f)/world.d;
   stats51.batches++;meters.enter('batch51');
   try{for(const r of run){
    const img=r.image,x=r.x+dx,y=r.y+dy,w=r.w,h=r.h;
    const l=m.a*r.x+m.e,t=m.d*r.y+m.f;
    if(l>=cv.width||t>=cv.height||l+m.a*w<=0||t+m.d*h<=0){stats.culled++;continue}
    if(pending)flush();
    const e=inner22_slot(img);
    seen47(e,x,y,w,h,true);put(x,y,w,h,e.x/K,e.y/K,img.width/K,img.height/K,e.p.i,1,1);stats51.instances++
   }}finally{meters.leave()}
   return true
  },damage(changes){`);
 sub('if(v2.active){for(const r of run57)blit21','if(v2.active){if(!v2.batch51(run57))for(const r of run57)blit21');
 s=s.replaceAll('if(run57.length>=6)flush57();','if(run57.length>=48)flush57();');
 return s
}
// Work on Clipper's integer lattice. Leave sampled ribbons (quads) to
// the original seam cleaner and never separate connected components.
function reduce51(roads,prev,stats,boxes=[]){
 if(roads.some(p=>p.length===4))return roads;
 const tracks=[new Map(),new Map()],rest=[],rects=[],next=new Map();
 let edges=0;
 for(const p of roads){
  edges+=p.length;
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity,key='';
  const pts=[];
  for(const [x,y] of p){
   const u=Math.round(x*10000),v=Math.round(y*10000);
   l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);b=Math.max(b,v);
   pts.push([u,v]);key+=u+','+v+';'
  }
  let box=prev.get(key);
  if(box)stats.reused++;
  else{
   // A simple rectangle must traverse its bounding perimeter exactly once.
   let perimeter=0,area=0,axis=true;
   for(let i=0;i<pts.length;i++){
    const [x,y]=pts[i],[u,v]=pts[(i+1)%pts.length];
    if(!(x===u&&(x===l||x===r)||y===v&&(y===t||y===b)))axis=false;
    perimeter+=Math.abs(u-x)+Math.abs(v-y);area+=x*v-u*y
   }
   box={l,t,r,b,rect:axis&&r>l&&b>t&&perimeter===2*(r-l+b-t)&&Math.abs(area)===2*(r-l)*(b-t)}
  }
  boxes.push(box);next.set(key,box);
  if(!box.rect){rest.push({p,l,t,r,b});continue}
  const h=r-l<b-t,k=h?t+','+b:l+','+r,m=tracks[+h];
  if(!m.has(k))m.set(k,[]);
  m.get(k).push(h?[l,r,t,b]:[t,b,l,r])
 }
 prev.clear();for(const [key,v] of next)prev.set(key,v);
 for(const [h,m] of tracks.entries())for(const items of m.values()){
  items.sort((a,b)=>a[0]-b[0]);
  let last;
  for(const a of items){
   if(last&&last[1]>=a[0])last[1]=Math.max(last[1],a[1]);
   else{last=a;rects.push({h,a})}
  }
 }
 const covers=new Map(),out=[];
 for(const {h,a:[u,v,c,d]} of rects){
  const [l,t,r,b]=h?[u,c,v,d]:[c,u,d,v];
  // Five entries avoid the legacy detector joining adjacent quads.
  out.push([[l,t],[r,t],[r,b],[l,b],[l,t]].map(([x,y])=>[x/10000,y/10000]));
  for(let y=Math.floor(t/40000);y<=Math.floor(b/40000);y++)
   for(let x=Math.floor(l/40000);x<=Math.floor(r/40000);x++){
    const k=x+65536*y;if(!covers.has(k))covers.set(k,[]);
    covers.get(k).push({l,t,r,b})
   }
 }
 for(const {p,l,t,r,b} of rest){
  const group=covers.get(Math.floor(l/40000)+65536*Math.floor(t/40000));
  if(!group?.some(a=>a.l<=l&&a.t<=t&&a.r>=r&&a.b>=b))out.push(p)
 }
 stats.paths+=roads.length;stats.kept+=out.length;
 stats.removedEdges+=edges-out.reduce((n,p)=>n+p.length,0);
 return out
}
function detect51(stats){
 const prev=new Map(),checks=[];
 return {
  run(fn,self,[roads,size]){
   const boxes=[],reduced=reduce51(roads,prev,stats,boxes);
   let out=fn.call(self,reduced,size);
   // A different first vertex can change the longest-edge tie break, lot
   // angles and eventual planting. Replay only the original boundary
   // neighbourhood; require oriented cyclic equality for every hole.
   if(reduced!==roads&&out.length){
    const equal=(a,b)=>a.length===b.length&&a.every((ring,i)=>{
     const q=b[i];if(q.length!==ring.length)return false;
     return q.some((p,j)=>p.X===ring[0].X&&p.Y===ring[0].Y&&ring.every((v,k)=>{
      const w=q[(j+k)%q.length];return v.X===w.X&&v.Y===w.Y
     }))
    });
    for(let i=0;i<out.length;i++){
     const [l,t,r,b]=out[i].box.map(n=>Math.round(n*10000));
     const local=roads.filter((p,k)=>{
      const a=boxes[k];return a.r>=l-5000&&a.l<=r+5000&&a.b>=t-5000&&a.t<=b+5000
     });
     stats.localPaths+=local.length;
     const face=fn.call(self,local,size).find(f=>equal(f.land,out[i].land));
     if(!face){stats.fullFallback++;out=fn.call(self,roads,size);break}
     out[i]=face
    }
   }
   if(checks.length<6)checks.push({fn,self,roads,size,value:JSON.stringify(out)});
   else stats.errors++;
   return out
  },
  audit(){
   for(const c of checks){
    stats.checks++;
    try{if(JSON.stringify(c.fn.call(c.self,c.roads,c.size))!==c.value)stats.errors++}
    catch{stats.errors++}
   }
   checks.length=0;return !stats.errors
  }
 }
}
function panel51(results){
 const section=document.createElement('section'),table=document.createElement('table');
 table.style.cssText='font:13px monospace;white-space:nowrap;text-align:right';
 const title=document.createElement('h3');title.textContent='V5.1 · Kiểm tra mục tiêu trên máy này';
 section.append(title,table);document.body.append(section);
 function row(values,limits=[]){
  const tr=table.insertRow();
  values.forEach((v,i)=>{
   const cell=tr.insertCell();cell.style.padding='6px';
   cell.textContent=Number.isFinite(v)?v.toFixed(2):v??'—';
   if(limits[i]&&Number.isFinite(v))cell.style.color=limits[i](v)?'#9ce5ce':'#ffc98a'
  })
 }
 row(['Bản','Pan >30','Zoom >30','Hot ≥60','CPU hot ms','Xóa <100 ms','Xây <100 ms','Kết quả']);
 for(const d of results){
  if(!d.rows?.length||!['pan','zoom','hot','demolish','build'].every(n=>d.rows.some(r=>r.name===n)))continue;
  const phase=name=>d.rows.find(r=>r.name===name),peak=name=>Math.max(...phase(name).cpuMs);
  row([d.stage,phase('pan').drawFps,phase('zoom').drawFps,phase('hot').drawFps,phase('hot').deep47?.cpuMean,
    peak('demolish'),peak('build'),d.assessment.status],[null,x=>x>30,x=>x>30,x=>x>=60,x=>x<16.67,x=>x<100,x=>x<100])
 }
 const p=document.createElement('p');p.textContent='Xóa và xây dùng CPU cao nhất trong pha. E bật tối ưu chỉnh sửa, R bật tối ưu hiển thị. Lượt invalid không dùng để kết luận.';section.append(p);
 for(const d of results){
  const a=d.deep51;if(!a)continue;
  const line=document.createElement('p');
  line.textContent=d.stage+' · '+[
   a.edit&&('Union '+a.paths+' → '+a.kept+' polygon, kiểm tra cục bộ '+a.localPaths+', sai '+a.errors+'/'+a.checks+', dùng lại '+a.trimHit+' kết quả cắt vạch'),
   a.render&&('Dùng lại '+a.viewHits+' khung địa hình, '+a.staticHits+' danh sách tĩnh, '+a.instances+' sprite trong '+a.batches+' lô')
  ].filter(Boolean).join(' · ');section.append(line)
 }
}
function suite51(base){
 let s=suite49(base);
 function swap(a,b){if(!s.includes(a))throw Error('suite51 '+a);s=s.split(a).join(b)}
 swap("['Canvas','V5.0c','V5.0c-R','V5.0b']:['Canvas','V5.0b','V5.0c-R','V5.0c']","['Canvas','V5.1','V5.1-R','V5.1-E','V5.0c']:['Canvas','V5.0c','V5.1-E','V5.1-R','V5.1']");
 swap("road49:order[i].startsWith('V5.0c')?'1':'0',island49:order[i]==='V5.0c'?'1':'0'","road49:1,island49:1,v51:({'V5.1':'both','V5.1-E':'edit','V5.1-R':'render'})[order[i]]||'base'");
 swap('road49:1,island49:1,gpu:',"road49:1,island49:1,v51:'both',gpu:");
 swap("order[i]==='V5.0c'","order[i]==='V5.1'");
 swap("order[i].startsWith('V5.0c')&&","i&&");
 swap("JSON.stringify({version:'5.0c',order", "("+export51.toString()+")({version:'5.0c',order");
 swap('show22(results.map(d=>({...d,arm:d.stage})));','show22(results.map(d=>({...d,arm:d.stage})));('+panel51.toString()+')(results);');
 swap('pho-webgl-v50c-road-island-ablation-v1-','pho-webgl-v51-ablation-v1-');
 swap("version:'5.0c',order","version:'5.1',order");
 swap('V5.0c-deep-suite.json','V5.1-deep-suite.json');
 swap('Canvas · V5.0b · V5.0c-R · V5.0c','Canvas · V5.0c · V5.1-E · V5.1-R · V5.1');
 swap('Preflight V5.0c','Preflight V5.1');
 swap('V5.0b ·','V5.1 ·');
 swap('V5.0c · Road / Island edit audit','V5.1 · E = chỉnh sửa · R = hiển thị');
 swap('!d.terrain46?.occupiedHits','!(d.terrain46?.occupiedHits||d.deep51?.occupiedHits)');
 swap('d.summary.core=stats22',`if(order[i].startsWith('V5.1')&&(!d.deep51||
  (d.deep51.edit&&(!d.deep51.checks||d.deep51.errors||!d.deep51.trimHit))||
  (d.deep51.render&&(!d.deep51.instances||!d.deep51.viewHits||!d.deep51.staticHits))))
   d.assessment={status:'invalid',reason:'Thiếu kiểm tra V5.1 hoặc sai hình học'};
  d.summary.core=stats22`);
 return s
}
