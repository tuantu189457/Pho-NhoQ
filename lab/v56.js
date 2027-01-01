// Paired recovery run. Both arms use the P1 renderer and V55 measurement hooks only.
function suite56(s){
 return s.replace("['resident','painter','local','worker55']","['local56','worker56','backless56']")
 .replace("['V5.3','V5.4','V5.5','V5.5','V5.4','V5.3']","['V5.3','V5.6','V5.6','V5.3']")
 .replace('v55-r1','v56-r1').replace('i<3?1:2','i<2?1:2')
 .replace('v54:1,v55:1','v54:0,v55:0,v56:1')
 .replace("v54:+(order[i]!=='V5.3'),v55:+(order[i]==='V5.5')","v54:0,v55:0,v56:+(order[i]==='V5.6')")
 .replace(/if\(order\[i\]==='V5\.4'.*$/gm,'')
 .replace(/if\(d.deep48\?\.tilePx.*?\)d.assessment/,"if(d.deep48?.tilePx!==256||d.deep48?.tileCapacity!==112)d.assessment")
 .replace(/if\(order\[i\]==='V5\.5'.*?\)d.assessment/,"if(order[i]==='V5.6'&&(!d.deep56||d.deep56.workerErrors||(d.deep56.worker56&&!d.deep56.applied)||(d.deep56.backless56&&d.deep53.backBytes)||!d.upload55.hits))d.assessment")
 .replaceAll('V5.3 / V5.4 /','V5.3 /').replace('V5.3 · V5.4 ·','V5.3 ·')
 .replace("version:'5.5'","version:'5.6'").replaceAll('V5.5','V5.6')
 .replace("r.stage==='V5.4'","r.stage==='V5.3'").replace('v54Comparison','v53Comparison')
}
function patch56(s,q){
 const p=q.searchParams;
 if(p.get('arm')!=='C')return s;
 const enabled=p.get('v56')==='1';
 const flags=Object.fromEntries(['local56','worker56','backless56'].map(k=>[k,enabled&&p.get(k)!=='0']));
 function sub(a,b){
  if(!s.includes(a)||s.indexOf(a)!==s.lastIndexOf(a))throw Error('V5.6 hook '+a);
  s=s.replace(a,()=>b)
 }
 function range(a,b,value){
  const i=s.indexOf(a),j=s.indexOf(b,i+1);
  if(i<0||j<0)throw Error('V5.6 range '+a);
  s=s.slice(0,i)+value+s.slice(j)
 }
 sub('const flags55=',`const stats54={...${JSON.stringify(flags)},submitted:0,applied:0,stale:0,workerErrors:0,islands:[]};
 let sample56=null;
 const flags55=`);
 sub('driverSyncMs:null,','driverSyncMs:null,deep56:structuredClone(stats54),');
 // Record CPU wall time only. Avoid GPU readback or synchronous fences.
 sub('function inner23_paintIslands432(g,night){',`function inner23_paintIslands432(g,night){
  const t=performance.now(),m=g.getTransform(),r=hwRaster;
  const a=sample56={phase:lab18.row?.name||'warm',night,w:g.canvas.width,h:g.canvas.height,scale:m.a,bedding:0,ground:0,garden:0};
  const before=[r.hits,r.misses,r.evictions,r.fallbacks,r.buildMs,r.blitMs];
  try{return paint56(g,night)}finally{
   sample56=null;a.ms=performance.now()-t;
   ['hits','misses','evictions','fallbacks','buildMs','blitMs'].forEach((k,i)=>a[k]=r[k]-before[i]);
   a.otherMs=a.ms-a.bedding-a.ground-a.garden;
   if(stats54.islands.length<512)stats54.islands.push(a)
  }
 }
 function paint56(g,night){`);
 sub('function hwIslandDraw(g,obj,tag,night,fn){',`function hwIslandDraw(g,obj,tag,night,fn){
  const a=sample56,t=performance.now();
  try{return draw56(g,obj,tag,night,fn)}finally{if(a)a[tag]+=performance.now()-t}
 }
 function draw56(g,obj,tag,night,fn){`);
 if(!enabled)return s;
 sub("stage:'V5.3'","stage:'V5.6'");
 sub('WebGL V5.3-P1 · High','WebGL V5.6 · High');
 if(flags.backless56){
  range('function tileStore53(', 'function select53(', '');
  sub('const back53=tileStore53(stats53);','');
  sub('back53.clear();','');
  range('    const static53=', '    if(density>baseDensity)',`    const density=same51?view51.density:select53(stableDensity,[...options],bounds,tileCap48,tilePx48,(d,x,y)=>tiles.get(d+'/'+tail+'/'+x+'/'+y),fresh,()=>false);
`);
  range('       const src=static53','      count47("uploadPixels48"',`       need.push(e)
      }
`);
  range('      if(captured){\n       const ids=need.filter','    }else h.hits++;','');
 }
 // damage() already flags overlapping tiles at every cached density.
 sub('for(const e of tiles.values())e.dirty=true;stats.editDirtyTiles',
  (flags.local56?'':'for(const e of tiles.values())e.dirty=true;')+
  (flags.worker56?'native33.invalidate();':'')+'stats.editDirtyTiles');
 return flags.worker56?worker54(s):s
}
