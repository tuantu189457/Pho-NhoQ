// Factorial comparison on the same P1 renderer. Only the regional damage
// hook is enabled in every candidate. No worker or backing-store changes.
function suite57(s){
 const start=s.indexOf(' const flags='),end=s.indexOf(' document.body.innerHTML');
 if(start<0||end<start)throw Error('V5.7 suite');
 s=s.slice(0,start)+` const flags=[['local56',1],['worker56',0],['backless56',0]];
 const variants=['V5.3','Local','Zoom','FG','V5.7'];
 const order=variants.concat([...variants].reverse()),rest=15000;
 const id='pho-webgl-v57-r1';
 `+s.slice(end);
 return s.replace('v56:1,...','v56:1,variant57:"V5.7",...')
 .replace("v56:+(order[i]==='V5.6'),","v56:+(order[i]!=='V5.3'),variant57:order[i],")
 .replace("i<2?1:2","i<variants.length?1:2")
 .replace("order[i]==='V5.6'&&","order[i]!=='V5.3'&&")
 .replaceAll("d.stage==='V5.6'","d.stage!=='V5.3'")
 .replace("?'V5.5 · '+d.upload55","?d.stage+' · '+d.upload55")
 .replace("?'V5.6 · '+d.upload55","?d.stage+' · '+d.upload55")
 .replaceAll('V5.6','V5.7').replace("version:'5.6'","version:'5.7'")
 .replace("d.summary.core=stats22",`if(!d.deep57||d.deep57.variant!==order[i]||(d.deep57.fg&&!d.upload55.spriteReuse))d.assessment={status:'invalid',reason:'Sai cấu hình V5.7 hoặc thiếu lượt dùng lại sprite'};
 d.summary.core=stats22`)
 .replace("const baseline=results.filter(r=>r.stage==='V5.3').at(-1);","const baseline=results.find(r=>r.stage==='V5.3');")
 .replace("const id='pho-webgl-v57-r1';","const id='pho-webgl-v57-r1-'+(q.get('gpu')||'auto');")
}
function patch57(s,q){
 const p=q.searchParams;
 if(p.get('arm')!=='C')return s;
 const variant=p.get('variant57')||'V5.3';
 const zoom=variant==='Zoom'||variant==='V5.7',fg=variant==='FG'||variant==='V5.7';
 function sub(a,b){
  if(!s.includes(a)||s.indexOf(a)!==s.lastIndexOf(a))throw Error('V5.7 hook '+a);
  s=s.replace(a,()=>b)
 }
 if(!['V5.3','Local','Zoom','FG','V5.7'].includes(variant))throw Error('variant57');
 sub('driverSyncMs:null,','driverSyncMs:null,deep57:'+JSON.stringify({variant,zoom,fg})+',');
 sub('const upload55={hits:0','const upload55={higherFrames57:0,slotHits57:0,hits:0');
 if(variant==='V5.3')return s;
 sub("stage:'V5.6'","stage:'"+variant+"'");
 sub('WebGL V5.6 · High','WebGL V5.7 · '+variant+' · High');
 if(zoom){
  // The 0.58 threshold only affects riverbank decorations. Keep mountain,
  // meadow, curb and lighting transitions distinct. Never sample below base.
  sub('const tail=[night,z>.4,z>=.58,z>.70',`const flat57=!mountainMap379&&!shore201.banks.size&&!shore201.wet.size;
    const tail=[night,z>.4,!flat57&&z>=.58,z>.70`);
  sub('if(density>baseDensity)fg44.groundHigherReuse++;',
      'if(density>baseDensity){upload55.higherFrames57++;fg44.groundHigherReuse++}');
 }
 if(fg){
  // Keep descriptor ownership tied to both the live sprite and its memo.
  // Do not pin evicted canvases or reuse a transitional night fallback.
  sub('function spriteDesc57(item,isNight,alerts){',`const placed57=new WeakMap();
  function spriteDesc57(item,isNight,alerts){`);
  sub('const p=curbIso227(item.x,item.y,cell);image=noirBuildingImage129(sp,cell);',`
      const memo=spriteKeys57.get(cell);
      if(!tyMode110&&memo&&memo.night===isNight&&!cell.pose&&buildingSpriteCache.get(memo.key)===sp){
       let map=placed57.get(sp);
       if(!map)placed57.set(sp,map=new WeakMap());
       let r=map.get(memo);
       if(r&&r.item===item&&r.image===sp.canvas&&r.image.width&&r.image.height){
        collectAlert57(item,sz,alerts);upload55.spriteReuse++;return r
       }
       const pos=curbIso227(item.x,item.y,cell);
       if(sp.canvas.width&&sp.canvas.height&&sp.w>0&&sp.h>0&&Number.isFinite(pos.x-sp.ax)&&Number.isFinite(pos.y-sp.ay)){
        r={image:sp.canvas,x:pos.x-sp.ax,y:pos.y-sp.ay-SIDEWALK_ELEV,w:sp.w,h:sp.h,item};
        map.set(memo,r);collectAlert57(item,sz,alerts);return r
       }
      }
      const p=curbIso227(item.x,item.y,cell);image=noirBuildingImage129(sp,cell);`);
  sub('const e=inner22_slot(img);\n    seen47',`let e=slots.get(img);
    if(e&&img!==_shadowCanvas&&img!==_contactCanvas415&&e.rev===e.p.rev&&e.w===img.width&&e.h===img.height&&e.key===''){
     e.age=e.p.age=frame;upload55.slotHits57++;count47('atlasHit')
    }else e=inner22_slot(img);
    seen47`);
 }
 return s
}
