// Run offline. The public High material and each tree are sampled once.
const fs=require('node:fs'),sharp=require('sharp'),{chromium}=require('playwright');
const {packRects,blit}=require('./atlasPack.cjs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  const p=await b.newPage();
  await p.addScriptTag({path:__dirname+'/../../js/landscape433.js'});
  const out=__dirname+'/land';fs.mkdirSync(out,{recursive:true});
  const {meadow,plants}=await p.evaluate(()=>{
   const cv=document.createElement('canvas');cv.width=1536;cv.height=1024;
   const g=cv.getContext('2d');g.scale(2,2);g.fillStyle=natural433.grassFill(g,true);g.fillRect(0,0,768,512);
   const meadow=cv.toDataURL(),plants=[];
   for(const species of ['oak','pine','aspen','birch','red','gold','shrub'])for(let variant=0;variant<4;variant++){
    cv.width=224;cv.height=240;g.scale(2,2);
    natural433.draw(g,{species,variant,s:1,x:56,y:111},true);
    const a=g.getImageData(0,0,224,240).data;
    let x=224,y=240,r=0,d=0;
    for(let i=0;i<a.length;i+=4)if(a[i+3]){
     const u=i/4%224,v=Math.floor(i/896);
     x=Math.min(x,u);y=Math.min(y,v);r=Math.max(r,u+1);d=Math.max(d,v+1);
    }
    plants.push({species,variant,width:r-x,height:d-y,dx:(x-112)/2,dy:(y-222)/2,png:cv.toDataURL()});
   }
   return {meadow,plants};
  });
  const decode=x=>Buffer.from(x.split(',')[1],'base64');
  const sheet=packRects(plants,1024);
  if(sheet.length!==1)throw Error('tree sheet overflow');
  const dst=Buffer.alloc(1024*1024*4),trees={};
  for(const {png,...m} of sheet[0].items){
   const src=await sharp(decode(png)).extract({left:m.dx*2+112,top:m.dy*2+222,width:m.width,height:m.height}).raw().toBuffer();
   blit(dst,src,1024,m,4);trees[m.species+m.variant]=m;
  }
  await sharp(dst,{raw:{width:1024,height:1024,channels:4}}).webp({lossless:true}).toFile(out+'/trees.webp');
  const grass=sharp(decode(meadow)).removeAlpha();
  for(let i=0;i<3;i++)await grass.clone().extract({left:i*512,top:0,width:512,height:1024}).webp({lossless:true}).toFile(out+'/grass'+i+'.webp');
  fs.writeFileSync(out+'/trees.json',JSON.stringify(trees));
  console.log('High meadow 1536×1024, trees',plants.length);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
