// Run from repository root after build-game --check. Fresh, isolated browser profile.
const fs=require('node:fs'), {chromium}=require('playwright');
async function bake(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try {
 const page=await browser.newPage();
 const url='http://localhost/index.html?world=120',html=fs.readFileSync('index.html','utf8');
 await page.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html',body:html}):r.abort());
 await page.route('http://localhost/js/*',r=>r.fulfill({path:new URL(r.request().url()).pathname.slice(1)}));
 const c=await page.context().newCDPSession(page);
 await c.send('Debugger.enable');
 const lineNumber=html.slice(0,html.indexOf('// Ckeem mayor selection')).split('\n').length;
 await c.send('Debugger.setBreakpointByUrl',{url,lineNumber});
 c.once("Debugger.paused",async ({callFrames})=>{
  const r=await c.send('Debugger.evaluateOnCallFrame',{callFrameId:callFrames[0].callFrameId,expression:'window.original=('+original.toString()+')()'});
  if(r.exceptionDetails) console.error(r.exceptionDetails);
  await c.send('Debugger.resume');
 });
 page.on('pageerror',console.error);
 await page.goto(url);
 const catalog=await page.evaluate(()=>original.list);
 const images=[];
 if(process.env.REFERENCE){
  for(const night of [false,true]){
   const data=await page.evaluate(night=>original.reference(night),night);
   fs.writeFileSync(process.env.REFERENCE+Number(night)+".png",Buffer.from(data.split(",")[1],"base64"));
  }
 }
 if(process.env.REFERENCE_ONLY)return;
 for(const cell of catalog){
  const {img,mask,...meta}=await page.evaluate(cell=>original.render(cell),cell);
  if(!img)throw Error('Empty: '+cell.type);
  images.push({...meta,...cell,pixels:Buffer.from(img,'base64'),light:Buffer.from(mask,'base64')});
 }
 console.log(images.length,images.reduce((a,m)=>a+m.width*m.height,0),Math.max(...images.map(m=>m.height)));
 await pack(images);
 }finally{await browser.close()}
}
function original(){
 state.colorMode=true;SPRITE_SCALE=1.5;
 const list=[];
 for(const [type,b] of Object.entries(BUILDINGS)){
  if(type==='forest'||b.cat==='roads'&&!['bus_stop','subway','train_station'].includes(type))continue;
  const count=type==='house'?HOUSE_VARIANT_COUNT:type==='tile_house'?15:
   ['shop_lv1','shop_lv2'].includes(type)?20:['luxury_condo','primary_school'].includes(type)?10:
   type===NOIR_BANK144.id||utility69(type)||SPORTS_TYPES.has(type)||['park','kindergarten','secondary_school','recycling','waste_center'].includes(type)||/^(fire_|police_|health_|hospital|specialty_|central_)/.test(type)?5:
   MULTI_VARIANT_BUILDINGS.has(type)?3:1;
  for(let variant=type===NOIR_BANK144.id?-1:0;variant<count;variant++){
   const rot=Math.max(variant%2,0);
   list.push({type,variant,rot,color:Math.max(0,variant%3),seed:(variant*5+9)%8,...getBuildingFootprint(type,variant,rot)});
  }
 }
 function render(cell){
  const sp=getOrCreateBuildingSprite(12,12,cell,cell,false),{width:W,height:H}=sp.canvas;
  const a=sp.canvas.getContext('2d').getImageData(0,0,W,H).data;
  let x=W,y=H,r=0,b=0;
  for(let i=0;i<W*H;i++)if(a[4*i+3]){
   const u=i%W,v=i/W|0;
   x=Math.min(u,x);y=Math.min(v,y);r=Math.max(u+1,r);b=Math.max(v+1,b);
  }
  if(!r)return {};
  const width=r-x,height=b-y,sx=sp.w/W,sy=sp.h/H;
  // The original night rendering is a transient reference only. Reduce to
  // one scalar per pixel here; no second colour sprite enters the packer.
  const ref=getOrCreateBuildingSprite(12,12,cell,cell,true);
  if(ref.canvas.width!==W||ref.canvas.height!==H||ref.ax!==sp.ax||ref.ay!==sp.ay)throw Error(cell.type+' anchor');
  const lit=ref.canvas.getContext('2d').getImageData(x,y,width,height).data;
  const rgba=sp.canvas.getContext('2d').getImageData(x,y,width,height).data;
  const light=new Uint8Array(width*height);
  for(let i=0;i<light.length;i++){
   const k=i*4,alpha=rgba[k+3]/255;
   const lum=p=>.31*p[k]+.58*p[k+1]+.11*p[k+2];
   // Legacy walls with identical day/night paint are materials, never lamps.
   const unchanged=Math.abs(lit[k]-rgba[k])+Math.abs(lit[k+1]-rgba[k+1])+Math.abs(lit[k+2]-rgba[k+2])<=3;
   const delta=unchanged?0:lum(lit)-(.57*lum(rgba)+12);
   // 96 is neutral. Positive residual is window light, negative is occlusion.
   light[i]=Math.round(96+Math.max(-96,Math.min(159,delta*.7))*alpha);
  }
  function encode(bytes){
   let out='';
   for(let k=0;k<bytes.length;k+=8192)out+=String.fromCharCode(...bytes.subarray(k,k+8192));
   return btoa(out);
  }
  return {rise:buildingHeight68(cell,12,12),img:encode(rgba),mask:encode(light),width,height,dx:x*sx-sp.ax,dy:y*sy-sp.ay-SIDEWALK_ELEV,pw:width*sx,ph:height*sy,raw:W*H};
 }
 function reference(night){
  const canvas=document.createElement('canvas');canvas.width=900;canvas.height=600;
  const c=canvas.getContext('2d');
  c.fillStyle=night?'#343e51':'#cbd9b5';c.fillRect(0,0,900,600);
  const samples=[['house',23],['tile_house',3],['old_ktt',2],['shop_lv2',12],['landmark_bitexco',0],['luxury_condo',4],['park',1],['house',14]];
  samples.forEach(([type,v],i)=>{
   const cell=list.find(m=>m.type===type&&m.variant===v);
   const sp=getOrCreateBuildingSprite(12,12,cell,cell,night);
   const k=1.225;
   c.drawImage(sp.canvas,112.5+i%4*225-k*(sp.ax+(cell.w-cell.h)*17),215+Math.floor(i/4)*300-k*(sp.ay+SIDEWALK_ELEV+(cell.w+cell.h-2)*8.5),sp.w*k,sp.h*k);
  });
  return canvas.toDataURL();
 }
 return {list,render,reference}
}
async function pack(images){
 const sharp=require('sharp'),dir=__dirname+'/atlas',zlib=require('node:zlib');
 const {size,pad,extrude,packRects,blit}=require('./atlasPack.cjs');
 const pages=packRects(images),catalog=[],tile=1024;
 if(pages.length>3)throw Error('Exceeded atlas limit');
 fs.mkdirSync(dir,{recursive:true});
 for(const [i,p] of pages.entries()){
  const color=Buffer.alloc(size*size*4),mask=Buffer.alloc(size*size,96);
  for(const {pixels,light,...m} of p.items){
   blit(color,pixels,size,m,4);blit(mask,light,size,m,1);catalog.push(m);
  }
  // Split network payloads and GPU transfers into 1024² quadrants.
  for(let j=0;j<4;j++){
   const left=j%2*tile,top=(j>>1)*tile,id=i*4+j;
   await sharp(color,{raw:{width:size,height:size,channels:4}}).extract({left,top,width:tile,height:tile})
    .webp({lossless:true,effort:2}).toFile(dir+'/'+id+'.webp');
   const data=Buffer.alloc(tile*tile);
   for(let y=0;y<tile;y++)mask.copy(data,y*tile,(top+y)*size+left,(top+y)*size+left+tile);
   fs.writeFileSync(dir+'/'+id+'.mask',zlib.gzipSync(data));
  }
 }
 fs.writeFileSync(dir+'/catalog.json',JSON.stringify({size,layers:pages.length,tile,pad,extrude,catalog}));
}
bake().catch(e=>{console.error(e);process.exitCode=1});
