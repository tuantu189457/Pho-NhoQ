// Set REFERENCE to the prefix used by bake.cjs and OUTPUT to a scratch directory.
const fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1824,height:680}});
  const url='http://localhost/';
  await page.route(url+'**',r=>r.request().url()===url?r.fulfill({contentType:'text/html',body:'<style>body{margin:0;background:#152521;font:600 20px system-ui;color:#fff}header{height:64px;display:flex;align-items:center}span{width:900px;padding-left:16px}img,canvas{margin-left:8px}</style><header><span></span><span></span></header><img><canvas width="900" height="600"></canvas>'}):r.fulfill({path:__dirname+new URL(r.request().url()).pathname}));
  await page.goto(url);
  const result=await page.evaluate(async()=>{
   const {BuildingLab,loadAtlas}=await import('./buildingLab.js');
   const gl=document.querySelector('canvas').getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
   const atlas=await loadAtlas(gl),k=34*1.225;
   const samples=[['house',23],['tile_house',3],['old_ktt',2],['shop_lv2',12],['landmark_bitexco',0],['luxury_condo',4],['park',1],['house',14]];
   const order=samples.map(([type,v],i)=>{
    const m=atlas.catalog.find(m=>m.type===type&&m.variant===v);
    const u=(112.5+i%4*225-450)/k,d=(215+Math.floor(i/4)*300-300)/k;
    return {m,x:d+u/2-(m.w-1)/2,y:d-u/2-(m.h-1)/2};
   });
   const lab=new BuildingLab(gl,order.length,{buildingUploadBytes:0,buildingUploadCalls:0},atlas,{order});
   // Match one real, partially covered texel against independent source
   // compositing. Reading from the array validates upload PMA as well as blend.
   const m=order[0].m;
   const bitmap=await createImageBitmap(await (await fetch('./atlas/'+(m.page*4+2*Math.floor(m.y/1024)+Math.floor(m.x/1024))+'.webp')).blob());
   const c=document.createElement('canvas');c.width=c.height=1024;
   const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0);bitmap.close();
   const raw=ctx.getImageData(m.x%1024,m.y%1024,m.width,m.height).data;
   let idx=0;
   while(idx<raw.length&&(raw[idx+3]<80||raw[idx+3]>175||raw[idx]<100))idx+=4;
   if(idx>=raw.length)throw Error('Missing translucent edge');
   const fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
   gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,atlas.texture,0,m.page);
   const edge=new Uint8Array(4);
   gl.readPixels(m.x+(idx/4)%m.width,m.y+Math.floor(idx/4/m.width),1,1,gl.RGBA,gl.UNSIGNED_BYTE,edge);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fbo);
   const expected=Array.from(raw.slice(idx,idx+3),x=>Math.round(x*raw[idx+3]/255));
   if(expected.some((x,j)=>Math.abs(x-edge[j])>1)||edge[3]!==raw[idx+3])throw Error('PMA upload');
   window.render=async (night,src)=>{
    const img=document.querySelector('img');img.src=src;await img.decode();
    const titles=document.querySelectorAll('span');
    titles[0].textContent='Phố Nhỏ   /   Canvas2D gốc     ·     '+(night?'Đêm':'Ngày')+'     ·     122,5%';
    titles[1].textContent='V8 M3.0   /   WebGL2     ·     '+(night?'Đêm':'Ngày')+'     ·     122,5%';
    if(night)gl.clearColor(52/255,62/255,81/255,1);else gl.clearColor(203/255,217/255,181/255,1);
    gl.clear(gl.COLOR_BUFFER_BIT);lab.draw({x:0,y:0,scale:k},900,600,night,false);
    if(gl.getError())throw Error('Comparison GL error');
    const c=document.createElement('canvas');c.width=900;c.height=600;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    const pixels=source=>{ctx.drawImage(source,0,0);return ctx.getImageData(0,0,900,600).data};
    const a=pixels(img),b=pixels(gl.canvas),bg=night?[52,62,81]:[203,217,181];
    let error=0,count=0;
    for(let i=0;i<a.length;i+=4){
     if(bg.every((v,j)=>a[i+j]===v&&b[i+j]===v))continue;
     for(let j=0;j<3;j++)error+=Math.abs(a[i+j]-b[i+j]);
     count++;
    }
    if(gl.getParameter(gl.BLEND_SRC_RGB)!==gl.ONE||gl.getParameter(gl.BLEND_DST_RGB)!==gl.ONE_MINUS_SRC_ALPHA)throw Error('PMA blend');
    const mae=error/count/3;
    if(!(mae<(night?9:4)))throw Error('Comparison '+mae);
    return {night,count,foregroundRGB_MAE:mae};
   };
   return {actual:[...edge],expected:[...expected,raw[idx+3]]};
  });
  console.log('ok PMA readback',result);
  for(let n=0;n<=1;n++){
   const src='data:image/png;base64,'+fs.readFileSync(process.env.REFERENCE+n+'.png','base64');
   console.log(await page.evaluate(([n,src])=>render(n,src),[n,src]));
   await page.screenshot({path:process.env.OUTPUT+'/M3.0-Canvas-WebGL-'+(n?'dem':'ngay')+'.png'});
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
