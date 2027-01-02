// Canonical fixture first. The extra road-only test runs after its final frame
// in a disposable iframe, with pixel reads outside the measured calls.
function suite71(s){
 const i=s.indexOf('if(!d.deep70||'),j=s.indexOf('d.summary.core=stats22',i);
 if(i<0||j<i)throw Error('suite71 gate');
 s=s.slice(0,i)+`if(!d.deep71||d.deep71.variant!==d.stage||!d.deep60?.directTiles||d.deep60.draws||d.deep53.backPeak)d.assessment={status:'invalid',reason:'Sai cấu hình đường'};
 try{
  d.curve71=w.curveProbe71();
  const a=d.curve71;
  if(a.paths!==4||!a.changed||!a.stable||(d.stage==='V7.1'&&(!d.deep71.hits||!a.hits||!a.markHits||a.builds!==2)))throw Error('curve cache');
 }catch(e){d.assessment={status:'invalid',reason:'Kiểm tra đường cong: '+e.message}}
 `+s.slice(j);
 const a=s.indexOf('for(const d of results){const a=d.deep70;'),b=s.indexOf("document.querySelector('section b').textContent=",a);
 if(a<0||b<a)throw Error('suite71 panel');
 s=s.slice(0,a)+`for(const d of results)if(d.curve71){
  const p=document.createElement('p'),a=d.curve71;
  p.textContent=d.stage+' #'+d.iteration+' · 4 đường cong · CPU lần đầu '+a.firstMs.toFixed(1)+' ms · trung vị vẽ lại '+a.medianMs.toFixed(1)+' ms · đổi bán kính '+a.editMs.toFixed(1)+' ms';
  document.body.append(p)
 }
 `+s.slice(b);
 return s.replaceAll('V7.0','V7.1').replaceAll('V5.3 / V7.1','Direct / V7.1').replaceAll('V5.3 · V7.1','Direct · V7.1')
 .replace("v56:+(order[i]!=='V5.3')","v56:1").replaceAll("!=='V5.3'","!=='Direct'").replace('v70-r1','v71-r1').replace("version:'7.0'","version:'7.1'")
 .replace('d.visual.length!==2','d.visual.length!==5')
 .replace('hour:j?22:12','scene:j<2?"city":["curve-day","curve-night","curve-edit"][j-2],hour:j===1||j===3?22:12');
}
function curveProbe71(){
 const original=state.curveRoads,prior=state.timeOfDay,canvas=document.createElement('canvas');
 canvas.width=960;canvas.height=480;
 const g=canvas.getContext('2d'),center=gridToIso(55,29),hits=stats71.hits,builds=stats71.builds,marks=stats71.marks;
 function paint(night,save){
  const t=performance.now(),scope=diagScope212();
  g.resetTransform();g.fillStyle='#b6c895';g.fillRect(0,0,960,480);
  g.setTransform(.52,0,0,.52,480-center.x*.52,240-center.y*.52);
  diagPaint204(g,[...scope.cells.values()],diagCell204,night);
  const ms=performance.now()-t;
  if(save){
   const copy=document.createElement('canvas');copy.width=960;copy.height=480;
   copy.getContext('2d').drawImage(canvas,0,0);window.shots22.push(copy)
  }
  return ms
 }
 function hash(){
  const data=new Uint32Array(g.getImageData(0,0,960,480).data.buffer);
  let h=0;for(const v of data)h=Math.imul(h^v,16777619);return h
 }
 try{
  state.timeOfDay=12;
  state.curveRoads=curveNormalize215([37,47,57,67].map((x,i)=>({
   p0:[x,34],pi:[x+1,24],p2:[x+9,27],radius:3.5,roadType:i%2?'double':'road'
  })));
  const firstMs=paint(false,false),first=hash(),paths=townPaths().length;
  const times=[];for(let i=0;i<5;i++)times.push(paint(false,i===4));
  const stable=first===hash();
  state.timeOfDay=22;paint(true,true);state.timeOfDay=12;
  state.curveRoads=state.curveRoads.map((c,i)=>i===1?{...c,radius:5}:c);
  const editMs=paint(false,true);
  return {paths,markHits:stats71.marks-marks,firstMs,times,medianMs:[...times].sort((a,b)=>a-b)[2],stable,editMs,changed:first!==hash(),hits:stats71.hits-hits,builds:stats71.builds-builds}
 }finally{state.curveRoads=original;state.timeOfDay=prior;canvas.width=0}
}
function patch71(s,q){
 const p=q.searchParams;if(p.get('arm')!=='C')return s;
 const variant=p.get('variant57')||'Direct';
 if(!['Direct','V7.1'].includes(variant))throw Error('variant71');
 p.set('variant57','Direct');try{s=patch70(s,q)}finally{p.set('variant57',variant)}
 function sub(a,b){
  const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('V7.1 hook '+a.slice(0,70));
  s=s.slice(0,i)+b+s.slice(i+a.length)
 }
 sub("stage:'Direct'","stage:'"+variant+"'");
 sub('WebGL V7.0 · Direct · High','WebGL V7.1 · '+variant+' · High');
 sub('deep57:{"variant":"Direct","zoom":false,"fg":false},','deep57:'+JSON.stringify({variant,zoom:false,fg:false})+',deep71:{...stats71,curves:state.curveRoads.length,townPaths:townPaths().length},');
 sub('const geo21=new WeakMap();',`const stats71={variant:'${variant}',hits:0,builds:0,layerHits:0,signatures:0,marks:0};
 window.curveProbe71=${curveProbe71.toString()};
 const geo21=new WeakMap();`);
 if(variant==='Direct')return s;
 // One graph per live scope. The engine replaces scope on a grid, lane,
 // curve-array or traffic revision change. Pending edits always bypass it.
 sub('||state.movingFrom||townPaths().length)return build();','||state.movingFrom)return build();');
 const i=s.indexOf('    const nodes=nodes21('),j=s.indexOf('    const disk=w=>',i);
 if(i<0||j<i)throw Error('graph71');
 const fields='nodes,nodeMap,edgeKey,corePairs,pairHubs,groups,groupOf,internalApproach,tiny,innerSides,internalEdges,mark';
 s=s.slice(0,i)+`
    const cache71=live&&!state.pendingTile&&!state.pendingRoads?.length&&!state.movingFrom&&byKey.size<=5500;
    const key71=[trafficRoadRevision38,scope?.rev,MAP_SIZE,ISO_HW,ISO_HH,byKey.size,W.asphalt].join('|');
    let graph71=cache71&&geo21.get(scope)?.graph71;
    if(!graph71||graph71.key!==key71||graph71.curves!==curves){
     stats71.builds++;
     ${s.slice(i,j)}
     graph71={key:key71,curves,${fields}};
     if(cache71)geo21.get(scope).graph71=graph71
    }else stats71.hits++;
    const {${fields}}=graph71;
 `+s.slice(j);
 sub('const memo21=live&&!curves.length&&!state.pendingTile','const memo21=live&&!state.pendingTile');
 sub('const cached21=memo21?.shape===shape21','const cached21=memo21?.graph71===graph71&&memo21.shape===shape21');
 sub('let holes=[],oldAsphalt=null;','let holes=[],oldAsphalt=cached21?.oldAsphalt||null;\n    if(oldAsphalt)legacyAsphalt448={rev:trafficRoadRevision38,index:oldAsphalt};');
 sub('const curveSurface=curves.length?junctionIndex212():null;', 'const curveSurface=cached21?.curveSurface||(curves.length?junctionIndex212():null);');
 sub('memo21.layers={core,surfaces,holes,paths:layers21}', 'memo21.layers={core,surfaces,holes,paths:layers21,curveSurface,oldAsphalt}');
 sub('holes=cached21.holes;','stats71.layerHits++;holes=cached21.holes;');
 sub('const indices=curves.map(({g})=>curveIndex216(g,g.asphalt+.025));','const indices=graph71.indices??=curves.map(({g})=>curveIndex216(g,g.asphalt+.025));');
 // Keep the exact terminal target in the fragment key. A moved endpoint
 // must invalidate the joining polygon even if the arm directions match.
 sub('if(!road49Enabled||!live||curves.length||!memo21)', 'if(!road49Enabled||!live||!memo21)');
 sub('scope.surface===surfaces&&!curves.length&&!tyMode110&&ctx===roadYardCtx',
     'scope.surface===surfaces&&!tyMode110&&(ctx===roadYardCtx||curves.length&&ctx.canvas&&ctx.canvas.getContext("2d")===ctx)');
 sub('if(old){terrain46.marksHits++;replayMarks46', 'if(old){stats71.marks++;terrain46.marksHits++;replayMarks46');
 // Serialize the arm layout once per node, shared by the seven materials.
 const signature=s.match(/const signature=JSON.stringify\(\[W\[kind\],legacy\[kind\],terminal,inflate,(.*)\]\);/);
 if(!signature)throw Error('signature71');
 sub(signature[0],`if(node.sig71===undefined){node.sig71=JSON.stringify([node.curveJoin?.p,${signature[1]}]);stats71.signatures++}
       const signature=W[kind]+'|'+legacy[kind]+'|'+terminal+'|'+inflate+'|'+node.sig71;`);
 return s
}
