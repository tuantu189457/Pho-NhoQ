// Offline parity fixture. The two renderers share camera and placement only.
// Canvas invokes production drawing functions from the source fragments.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const slice=(name,start,end)=>{
 const text=fs.readFileSync(path.join(__dirname,'..',name+'.js.part'),'utf8');
 const i=text.indexOf('function '+start+'('),j=text.indexOf('function '+end+'(',i);
 if(i<0||j<i)throw Error('Original function moved: '+start);
 return text.slice(i,j);
};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1624,height:506}});
  const base='http://localhost/src/v8-road/check.html';
  await page.route('http://localhost/**',r=>r.request().url()===base?r.fulfill({contentType:'text/html',body:
   '<style>body{margin:8px;background:#162922;color:#f2eddb;font:600 19px system-ui}header,main{display:flex;gap:8px}span{width:800px;line-height:58px;text-indent:14px}</style><header><span></span><span></span></header><main><canvas width="800" height="430"></canvas><canvas width="800" height="430"></canvas></main><script src="../../js/landscape433.js"></script>'}):r.fulfill({path:path.join(__dirname,'../..',new URL(r.request().url()).pathname)}));
  await page.goto(base);
  const grade=fs.readFileSync(__dirname+'/../traffic/02-vehicle-art.js.part','utf8');
  const i=grade.indexOf('function grade463(');
  if(i===-1)throw Error('grade463 missing');
  await page.addScriptTag({content:[
   'const MAP_SIZE=120,vw=800,vh=430,dpr=1,tyMode110=false,state={colorMode:true},warmSun424=()=>true,THEMES={warm_sun:{sunlightAlpha:.018,sunlight:"#FFE8B4"}},themePaint420=()=>"#84B3B8";',
   slice('core/05-drawing-audio-weather','hash','jit'),
   slice('map/02-grid-river','paintRiver448','updateWater201'),
   slice('art/10-street-props','nightGround454','shopPools454'),
   grade.slice(i,grade.indexOf('\n  }',i)+4)
  ].join('\n')});
  await page.evaluate(async()=>{
   const {loadLandscape,sceneOrder}=await import('./landscape.js');
   const {BuildingLab,loadAtlas}=await import('./buildingLab.js');
   const {cameraMVP}=await import('./gpuRenderer.js');
   const {river}=await import('./geography.js');
   const [left,right]=document.querySelectorAll('canvas'),w=left.width,h=left.height;
   const g=left.getContext('2d',{willReadFrequently:true}),gl=right.getContext('webgl2',{alpha:false,antialias:false,stencil:true,preserveDrawingBuffer:true});
   const atlas=await loadAtlas(gl),land=await loadLandscape(gl);
   const trees=await (await fetch('./land/trees.json')).json();
   const s=41.65,x=river(52),y=52,camera={x,y,scale:s},tx=w/2-(x-y)*s,ty=h/2-(x+y)*s*.5;
   const plants=[];
   for(const [j,species] of ['pine','oak','gold','shrub','red','birch','aspen'].entries()){
    for(const sign of [-1,1]){
     const gy=48.2+j*1.43,gx=river(gy)+sign*(2.1+.45*(j%2));
     plants.push({gx,gy,x:(gx-gy)*34,y:(gx+gy)*17,s:.66+(j%3)*.14,seed:17*j+sign,species,variant:(j+sign+4)%4});
    }
   }
   plants.sort((a,b)=>a.y-b.y);
   const scene=sceneOrder({order:[]},plants,[],trees);
   const lab=new BuildingLab(gl,0,{buildingUploadBytes:0,buildingUploadCalls:0},atlas,scene);
   const cv=document.createElement('canvas');cv.width=w;cv.height=h;
   const water=cv.getContext('2d'),set=water.setTransform.bind(water);
   // Project the source water cache directly into the small comparison viewport.
   water.setTransform=(a,...args)=>a===1?set(a,...args):set(s,s*.5,-s,s*.5,tx,ty);
   // Same projected pixel, different world depths. Measure how many pixels
   // of a known crown remain visible inside a patch on each surface.
   window.depthProbe=async()=>{
    const {RoadGraph}=await import('./graph.js');
    const {RoadGpuRenderer}=await import('./gpuRenderer.js');
    const {buildChunks,allRoadChunks}=await import('./meshBuilder.js');
    const patch=()=>{
     const bytes=new Uint8Array(16*10*4);
     gl.readPixels(w/2-8,h/2-5,16,10,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
     return bytes;
    };
    function coverage(x,y,z,offset){
     const g=new RoadGraph(),cam={x,y,scale:42};
     if(z!==null){
      for(const d of [-4,4])g.addNode({id:String(d),x:x+z+d,y:y+z,z});
      g.addEdge({id:'cross',from:'-4',to:'4',kind:'line',profile:{bridge:true,halfWidth:.6}});
     }
     const gpu=new RoadGpuRenderer(right,8,0,{land},{});
     gpu.apply(buildChunks(g,allRoadChunks(g)));gpu.draw(cam);
     const before=patch();
     const tree={species:'oak',variant:0,gx:x+offset,gy:y+offset,s:offset/1.48};
     const sprite=new BuildingLab(gl,0,gpu.stats,atlas,sceneOrder({order:[]},[tree],[],trees));
     gl.enable(gl.DEPTH_TEST);gl.depthMask(false);sprite.draw(cam,w,h,0,false);
     const after=patch();
     gl.disable(gl.DEPTH_TEST);gl.depthMask(true);sprite.dispose();gpu.dispose();
     let changed=0;
     for(let j=0;j<after.length;j+=4)if(Math.abs(before[j]-after[j])+Math.abs(before[j+1]-after[j+1])>4)changed++;
     return changed;
    }
    const counts={atGrade:coverage(24,12,0,.82),behindDeck:coverage(24,12,.96,.82),
     inFront:coverage(24,12,.96,1.63),behindPeak:coverage(112,33,null,.82)};
    if(gl.getError()||counts.atGrade<60||counts.behindDeck!==0||counts.inFront<60||counts.behindPeak!==0)throw Error(JSON.stringify(counts));
    return counts;
   };
   window.render=n=>{
    const light={night:n,day:1-n},titles=document.querySelectorAll('span');
    for(let k=0;k<2;k++)titles[k].textContent=(k?'WebGL2  /  M3.1 RC1':'Canvas2D  /  Phố Nhỏ')+'     ·     '+(n?'Đêm':'Ngày')+'     ·     122,5%';
    g.save();g.setTransform(s/34,0,0,s/34,tx,ty);
    g.fillStyle=natural433.grassFill(g,true);g.fillRect(-5000,-5000,10000,10000);g.restore();
    paintRiver448(water,{canvas:cv},4084,21,true,{center:river,slope:t=>.528*Math.cos(.24*t)-.121*Math.sin(.11*t)});
    if(n){water.save();water.globalCompositeOperation='source-atop';water.fillStyle='rgba(37,62,77,.42)';water.fillRect(0,0,w,h);water.restore()}
    g.drawImage(cv,0,0);
    g.save();g.setTransform(s/34,0,0,s/34,tx,ty);
    natural433.bedding(g,{plants,litter:[]});nightGround454(g,light);
    for(const p of plants)natural433.draw(g,p,true);
    g.restore();grade463(g,light);
    gl.disable(gl.DEPTH_TEST);
    land.draw(camera,w,h,cameraMVP(camera,w,h),n,false);
    lab.draw(camera,w,h,n);
    const a=g.getImageData(0,0,w,h).data,b=new Uint8Array(a.length);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b);
    if(gl.getError())throw Error('GL error');
    let diff=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let c=0;c<3;c++)diff+=Math.abs(a[(y*w+x)*4+c]-b[((h-1-y)*w+x)*4+c]);
    return diff/(w*h*3);
   };
  });
  for(let n=0;n<2;n++){
   const mae=await page.evaluate(n=>render(n),n);
   console.log('night',n,'RGB MAE',mae);
   await page.screenshot({path:process.env.OUTPUT+'/M3.1-doi-chieu-'+(n?'dem':'ngay')+'.png'});
   if(!(mae<5))throw Error('Landscape parity');
  }
  console.log('Oak coverage / 160 pixels',await page.evaluate(()=>depthProbe()));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
