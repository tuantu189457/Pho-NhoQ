// Same Direct control and camera path, including both passes of the curve audit.
function suite72(s){
 return s.replaceAll('V7.1','V7.2').replace('v71-r1','v72-r1').replace("version:'7.1'","version:'7.2'")
 .replace('!d.deep71.hits||!a.hits','!d.deep72?.gridCalls||!d.upload55.placementHits72||!d.upload55.alignedFrames72||!a.hits')
 .replace('d.summary.core=stats22',`if(d.stage==='V7.2'&&!d.deep71.townPaths&&d.deep71.builds)d.assessment={status:'invalid',reason:'Sai nhánh hình học'};
 d.summary.core=stats22`)
}
function patch72(s,q){
 const p=q.searchParams;if(p.get('arm')!=='C')return s;
 const variant=p.get('variant57')||'Direct';
 if(variant==='Direct')return patch71(s,q);
 if(variant!=='V7.2')throw Error('variant72');
 // Preserve the unmodified Direct junction painter for the grid.
 const start='function inner23_diagPaint204(ctx,cells,get=diagCell204,night=false){';
 const i=s.indexOf(start),j=s.indexOf('  function diagPreview204(',i);
 if(i<0||j<i)throw Error('V7.2 grid painter');
 const direct=s.slice(i,j).replace('inner23_diagPaint204','gridPainter72');
 p.set('variant57','V7.1');try{s=patch71(s,q)}finally{p.set('variant57',variant)}
 function sub(a,b){
  const k=s.indexOf(a);if(k<0||k!==s.lastIndexOf(a))throw Error('V7.2 hook '+a.slice(0,72));
  s=s.slice(0,k)+b+s.slice(k+a.length)
 }
 s=s.replaceAll('V7.1','V7.2');
 sub('deep71:{...stats71,','deep72:{...stats72},deep71:{...stats71,');
 sub('const stats71={variant:', 'const stats72={gridCalls:0,curveCalls:0,prefetch:0,baked:0,prefetchMs:0,peakSlice:0,slowStop:false};const stats71={variant:');
 sub(start,direct+start+`
    if(get!==diagCell204||!townPaths().length){
     stats72.gridCalls++;return gridPainter72(ctx,cells,get,night)
    }
    stats72.curveCalls++;`);
 sub('const upload55={','const upload55={alignedFrames72:0,placementHits72:0,joined72:0,');
 // Shift the fixed lattice in whole texels. Keep the default pan tier as-is.
 // At other tiers, fit odd/even numbers of tiles around the map midpoint.
 // No camera coordinates in the lattice or the tile ID.
 sub('const tail=[night,z>.4,z>=.58,z>.70,z>=.78,themeId420,shore201.revision,state.weather].join(\'/\');',`
    const align72=(z<=.4||z>=.58)&&z<=1&&!mountainMap379&&!shore201.wet.size;
    const ref72=z<=.4?.30:z<=.70?.58:z<.78?.70:.78;
    const tail=[night,z>.4,z>=.58,z>.70,z>=.78,themeId420,shore201.revision,state.weather,
     align72?vw+'x'+vh:'base'].join('/');
    const origin72=d=>{
     if(!align72)return [0,0];
     const step=tileInner48/d;
     return [-(Math.ceil(vw/(ref72*step))%2)*step/2,
      Math.round((MAP_SIZE-1)*ISO_HH*d)/d-(Math.ceil(vh/(ref72*step))%2)*step/2]
    };`);
 sub('const side=(px-4)/d,l=Math.floor(bounds[0]/side),r=Math.floor(bounds[2]/side),t=Math.floor(bounds[1]/side),b=Math.floor(bounds[3]/side);',
 `const [ox,oy]=origin(d),side=(px-4)/d,l=Math.floor((bounds[0]-ox)/side),r=Math.floor((bounds[2]-ox)/side),t=Math.floor((bounds[1]-oy)/side),b=Math.floor((bounds[3]-oy)/side);`);
 sub('function select53(base,candidates,bounds,cap,px,lookup,fresh,back){','function select53(base,candidates,bounds,cap,px,lookup,fresh,back,origin){');
 sub("static53(d,y)&&back53.peek(d+'/'+tail+'/'+x+'/'+y));","static53(d,y)&&back53.peek(d+'/'+tail+'/'+x+'/'+y),origin72);");
 sub('const left=Math.floor(bounds[0]/side),right=Math.floor(bounds[2]/side),top=Math.floor(bounds[1]/side),bottom=Math.floor(bounds[3]/side);',`
    const [ox72,oy72]=origin72(density);
    const left=Math.floor((bounds[0]-ox72)/side),right=Math.floor((bounds[2]-ox72)/side),top=Math.floor((bounds[1]-oy72)/side),bottom=Math.floor((bounds[3]-oy72)/side);
    if(align72)upload55.alignedFrames72++;`);
 sub('px=x*side,py=y*side;', 'px=ox72+x*side,py=oy72+y*side;');
 sub('cam.x=a*side+(w/2-2)/density;cam.y=b*side+(height/2-2)/density;', 'cam.x=ox72+a*side+(w/2-2)/density;cam.y=oy72+b*side+(height/2-2)/density;');
 // Only use idle callbacks while near-night jobs are still pending.
 // The queue never blocks progression to the measured rows. Drop the
 // remainder after a slow bake instead of repeatedly overrunning frames.
 sub('let cursor=0,nearJobs;', `let cursor=0,nearJobs,outer72,at72=0,idle72=false;
   function fill72(deadline){
    idle72=false;
    if(!auto22()||lab18.row||cursor>=nearJobs.length||document.hidden||
       buildingSpriteCache.bytes>=lab203.limit*.82||deadline.timeRemaining()<8)return;
    const c=lab18.base.cam,dx=vw/(2*c.zoom),dy=vh/(2*c.zoom);
     const t72=performance.now();
     outer72??=lab205.prewarmQueue.filter(({night,it})=>!night&&lab203Outside(it,c.x-dx,c.y-dy,c.x+dx,c.y+dy));
     for(let n=0;n<2&&at72<outer72.length&&deadline.timeRemaining()>6&&performance.now()-t72<4;n++){
      const {it}=outer72[at72++];
      if(state.grid[it.y]?.[it.x]!==it.cell)continue;
      const memo=spriteKeys57.get(it.cell),before=lab203.bakes;
      try{
       getOrCreateBuildingSprite(it.x,it.y,it.cell,it.sz,false,false,false);
       stats72.prefetch++;stats72.baked+=lab203.bakes-before
      }finally{if(memo)spriteKeys57.set(it.cell,memo);else spriteKeys57.delete(it.cell)}
     }
     const took=performance.now()-t72;
     stats72.prefetchMs+=took;stats72.peakSlice=Math.max(stats72.peakSlice,took)
     if(took>8)stats72.slowStop=true
   }`);
 sub('stats.nightPreparation={cursor,total:nearJobs.length,',`
    if(!idle72&&!stats72.slowStop&&cursor<nearJobs.length&&(!outer72||at72<outer72.length)&&
       typeof requestIdleCallback==='function'){
     idle72=true;requestIdleCallback(fill72)
    }
    stats.nightPreparation={cursor,total:nearJobs.length,`);
 // Touch existing keys without recomputing byte accounting on an unchanged value.
 sub('class Lab203SpriteMap extends Map{',`class Lab203SpriteMap extends Map{
    touch72(k,v){super.delete(k);super.set(k,v)}`);
 sub('cache138.delete(m57.key);cache138.set(m57.key,hit);','if(cache138===buildingSpriteCache)cache138.touch72(m57.key,hit);else{cache138.delete(m57.key);cache138.set(m57.key,hit)}');
 // Cache coordinates per live cell without retaining any extra sprite canvases.
 // The original sprite lookup still validates every material and light change.
 sub('function spriteDesc57(item,isNight,alerts){',`const placement72=new WeakMap(),ids72=new WeakMap();
  let next72=0;
  function surface72(surface){
   if(!surface)return 0;
   let id=ids72.get(surface);if(!id)ids72.set(surface,id=++next72);return id
  }
  function spriteDesc57(item,isNight,alerts){`);
 sub('const p=curbIso227(item.x,item.y,cell);image=noirBuildingImage129(sp,cell);',`
      if(!tyMode110&&!cell.pose&&sp.canvas.width&&sp.canvas.height&&sp.w>0&&sp.h>0){
       const prior=placement72.get(cell);
       if(prior&&prior.tx===item.x&&prior.ty===item.y&&prior.rev===trafficRoadRevision38&&
          prior.surfaceId===surface72(junctionScope212?.surface)&&prior.dx===cell.curbDX227&&prior.dy===cell.curbDY227&&
          prior.vx===cell.visualOffsetX&&prior.vy===cell.visualOffsetY&&prior.hw===ISO_HW&&prior.hh===ISO_HH&&
          prior.ax===sp.ax&&prior.ay===sp.ay&&prior.elev===SIDEWALK_ELEV){
        upload55.placementHits72++;collectAlert57(item,sz,alerts);
        return {image:sp.canvas,x:prior.x,y:prior.y,w:sp.w,h:sp.h,item}
       }
       const pos=curbIso227(item.x,item.y,cell);
       x=pos.x-sp.ax;y=pos.y-sp.ay-SIDEWALK_ELEV;
       if(Number.isFinite(x)&&Number.isFinite(y)){
        placement72.set(cell,{x,y,tx:item.x,ty:item.y,rev:trafficRoadRevision38,surfaceId:surface72(junctionScope212?.surface),
         dx:cell.curbDX227,dy:cell.curbDY227,vx:cell.visualOffsetX,vy:cell.visualOffsetY,hw:ISO_HW,hh:ISO_HH,ax:sp.ax,ay:sp.ay,elev:SIDEWALK_ELEV});
        collectAlert57(item,sz,alerts);return {image:sp.canvas,x,y,w:sp.w,h:sp.h,item}
       }
      }
      const p=curbIso227(item.x,item.y,cell);image=noirBuildingImage129(sp,cell);`);
 // WebGL uses per-instance atlas coordinates. Adjacent sprite groups can
 // share one submission in original depth order. Vector items still flush.
 sub('const flush57=()=>{','const join72=fast57&&v2.active&&lab18.running&&lab18.mode==="B";\n    const flush57=()=>{');
 sub("if(group57!==null&&group57!=='static21')flush57();","if(!join72&&group57!==null&&group57!=='static21')flush57();");
 sub('if(group57!==null&&group57!==g)flush57();const prep57=', 'if(group57!==null&&group57!==g){if(join72)upload55.joined72++;else flush57()}const prep57=');
 sub("if(groupEligible59||g==='static21'){group57=g;", "if(join72||groupEligible59||g==='static21'){group57=g;");
 return s
}
