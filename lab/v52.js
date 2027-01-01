// Static scene index. Each row remains in original grid order. Use the same
// front anchor as the painter, including curb offsets and multi-cell lots.
function world52(stats){
 let scene;
 function get(){
  const cells=occupiedCells56();
  if(scene?.cells===cells&&scene.hw===ISO_HW&&scene.hh===ISO_HH)return scene;
  const rows=new Map(),roads=[],yards=[],aprons=[];
  for(let y=0;y<MAP_SIZE;y++)for(let x=0;x<MAP_SIZE;x++){
   if(state.grid[y][x]&&isApronTile(x,y))aprons.push({x,y})
  }
  for(const pos of cells){
   const {x,y}=pos,c=state.grid[y][x],road=isRoadType(c.type);
   if(road)roads.push(pos);
   if(!road&&!c.partOf)yards.push(pos);
   const sz=road?{w:1,h:1}:c.w&&c.h?c:getBuildingSize(c.type);
   const shift=road?{dx:0,dy:0}:curbOffset227(c,x,y);
   const p=road?{x:(x-y)*ISO_HW,y:(x+y)*ISO_HH}:gridToIso(x+sz.w-1+shift.dx,y+sz.h-1+shift.dy);
   let row=rows.get(y);if(!row)rows.set(y,row=[]);
   row.push({pos,px:p.x,py:p.y})
  }
  const bands=[];
  for(const row of rows.values())for(let i=0;i<row.length;i+=8){
   const entries=row.slice(i,i+8);
   bands.push({entries,l:Math.min(...entries.map(a=>a.px)),r:Math.max(...entries.map(a=>a.px)),
    t:Math.min(...entries.map(a=>a.py)),b:Math.max(...entries.map(a=>a.py))})
  }
  stats.indices++;
  return scene={cells,roads,yards,aprons,bands,hw:ISO_HW,hh:ISO_HH,
   diagonal:roads.slice().sort((a,b)=>a.x+a.y-b.x-b.y||a.x-b.x)}
 }
 function visible(l,t,r,b){
  const out=[];
  for(const band of get().bands){
   if(band.r<l||band.l>r||band.b<t||band.t>b){stats.skipped+=band.entries.length;continue}
   for(const e of band.entries)if(e.px>=l&&e.px<=r&&e.py>=t&&e.py<=b)out.push(e.pos)
  }
  return out
 }
 return {get,visible}
}
// Reuse composite paths per material and spatial run. Polygon identities
// include the projection and Z. Never merge across a fill boundary.
function paths52(stats){
 const store=new Map(),owners=new Map();
 function invalidate(keys){
  for(const k of keys)for(const id of owners.get(k)||[]){
   const old=store.get(id);if(!old)continue;
   for(const dep of old.deps)owners.get(dep)?.delete(id);
   store.delete(id);stats.invalid++
  }
 }
 function append(dst,id,parts,deps){
  let rec=store.get(id);
  if(rec&&rec.parts.length===parts.length&&parts.every((p,i)=>p===rec.parts[i]))stats.pathHits++;
  else{
   if(rec)for(const k of rec.deps)owners.get(k)?.delete(id);
   const path=new Path2D();for(const p of parts)path.addPath(p);
   rec={path,parts,deps};store.set(id,rec);
   for(const k of deps){if(!owners.has(k))owners.set(k,new Set());owners.get(k).add(id)}
   stats.pathBuilds++
  }
  dst.addPath(rec.path)
 }
 return {append,invalidate}
}
function patch52(s,q){
 if(q.searchParams.get('v52')!=='1'||q.searchParams.get('arm')!=='C')return s;
 function sub(a,b){
  const i=s.indexOf(a);if(i<0||s.lastIndexOf(a)!==i)throw Error('V5.2 hook '+a.slice(0,64));
  s=s.slice(0,i)+b+s.slice(i+a.length)
 }
 function range(a,b,f){
  const i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<i)throw Error('V5.2 range '+a);
  const part=s.slice(i,j);sub(part,f(part))
 }
 sub("stage:'V5.1'","stage:'V5.2'");
 sub('let list51=null;',world52.toString()+'\n'+paths52.toString()+`
 const stats52={indices:0,skipped:0,pathHits:0,pathBuilds:0,invalid:0,contact:0,alertsCulled:0,
  terrainVboHits:0,terrainVboUploads:0,bedHits:0,uploadCallsSaved:0,worldHits:0,worldBytes:0};
 const worldIndex52=world52(stats52),roadPaths52=paths52(stats52),beds52=new WeakMap();
 let list51=null;`);
 sub('driverSyncMs:null,deep51:', 'driverSyncMs:null,deep52:{...stats52},deep51:');
 sub('list51=null;labFillRefresh18();','roadPaths52.invalidate(batch49.map(c=>c.y*MAP_SIZE+c.x));list51=null;labFillRefresh18();');
 sub('const poly=(node,points,z)=>{roadSplit33.poly(node,points,z);',`let run52=null;
 const poly=(node,points,z)=>{roadSplit33.poly(node,points,z);`);
 sub('pen21.addPath(c.path);return','if(run52)run52.parts.push(c.path);else pen21.addPath(c.path);return');
 sub('for(const node of nodes){\n       if(!road49Enabled',`const flush52=()=>{
       if(run52?.parts.length)roadPaths52.append(pen21,run52.id,run52.parts,run52.deps);
       run52=null
      };
      for(const node of nodes){
       if(!road49Enabled`);
 sub('for(const [p,isCore] of parts)draw(node,p,isCore)',`if(pen21 instanceof Path2D&&typeof pen21.addPath==='function'){
        const group52=[kind,z,inflate,node.y,Math.floor(node.x/16)].join('/');
        if(run52?.id!==group52){flush52();run52={id:group52,parts:[],deps:[]}}
        run52.deps.push(node.y*MAP_SIZE+node.x)
       }
       for(const [p,isCore] of parts)draw(node,p,isCore)`);
 sub('for(const pair of pairs.values()){\n       const isCore=', 'flush52();for(const pair of pairs.values()){\n       const isCore=');
 // Retain world-space road, crossing and lot lists independently of camera.
 range('const _drawRoadYardPass =','const _mvKey =',a=>a
  .replace(/for \(let sum = 0; sum <= \(MAP_SIZE - 1\) \* 2; sum\+\+\) \{\s*for \(let x = 0; x < MAP_SIZE; x\+\+\) \{\s*const y = sum - x;/,'{for(const {x,y} of worldIndex52.get().diagonal){')
  .replace('for(let yy=0;yy<MAP_SIZE;yy++)for(let xx=0;xx<MAP_SIZE;xx++){','for(const {x:xx,y:yy} of worldIndex52.get().roads){')
  .replace('for(const {x,y} of occupiedCells56()){','for(const {x,y} of worldIndex52.get().yards){')
  .replace(/for \(let y = 0; y < MAP_SIZE; y\+\+\) \{\s*for \(let x = 0; x < MAP_SIZE; x\+\+\) \{\s*if \(!isApronTile\(x, y\) \|\|/,'{for(const {x,y} of worldIndex52.get().aprons){if(')
  .replace(/for \(let y = 0; y < MAP_SIZE; y\+\+\) \{\s*for \(let x = 0; x < MAP_SIZE; x\+\+\) \{/,'{for(const {x,y} of worldIndex52.get().yards){'));
 range('const bounds51=[','// V42: cached visual lamps;',a=>a.replace('of occupiedCells56()', 'of worldIndex52.visible(_vLeft,_vTop,_vRight,_vBot)'));
 // The subset is immutable per layout and density. Skip huge signature
 // reconstruction and lookup on hits. Evicted canvases have width zero.
 sub('const x=i*k,y=j*k,key=hwBedKey(group,sub,v,id);',`const x=i*k,y=j*k,old52=beds52.get(sub);
      if(old52?.cv.width&&old52.density===v.s&&hwRaster.entries.get(old52.key)===old52){
       old52.lastUsed=performance.now();hwRaster.entries.delete(old52.key);hwRaster.entries.set(old52.key,old52);
       hwRaster.hits++;stats52.bedHits++;hwRasterBlit(g,v,old52);continue
      }
      const key=hwBedKey(group,sub,v,id);`);
 sub('if(e)hwRasterBlit(g,v,e);\n      else{hwRaster.fallbacks++;if(v.projection)', 'if(e){e.key=key;beds52.set(sub,e);hwRasterBlit(g,v,e)}\n      else{hwRaster.fallbacks++;if(v.projection)');
 // Exact early rejection, accounting for the maximum signal shift and bob.
 sub('const al = _pendingAlerts[ai];',`const al = _pendingAlerts[ai];
        if(v2.active&&!al.cut106&&(al.x+22<left57||al.x-22>right57||al.y+8<top57||al.y-8>bottom57)){
         stats52.alertsCulled++;continue
        }`);
 sub('let alertSlots44=new Map(),alertFrame44=-1;', 'let alertSlots44=new Map(),alertFrame44=-1,alertTransform52=null;');
 range('function alert44(img,x,y,a){','function submit(...a)',a=>a.replace('if(!active||clipDepth>=0||','const shared52=active&&clipDepth<0&&transform&&transform===alertTransform52;\n  if(!shared52&&(!active||clipDepth>=0||').replace("!=='none'))return false;","!=='none')))return false;").replace('const left=m.a*x','alertTransform52=m;const left=m.a*x'));
 // Feed repeated contact decals through a single atlas lookup per batch.
 sub('},batch51(run){',`},contacts52(img,rects){
   if(!active||clipDepth>=0||main.globalCompositeOperation!=='source-over')return false;
   const m=matrix();if(m.b||m.c||Math.abs(m.a-world.a)>=1e-6||Math.abs(m.d-world.d)>=1e-6)return false;
   if(!rects.length)return true;
   if(pending)flush();
   const e=slot(img),a=main.globalAlpha,dx=(m.e-world.e)/world.a,dy=(m.f-world.f)/world.d;
   for(let i=0;i<rects.length;i+=4){
    const x=rects[i]+dx,y=rects[i+1]+dy,w=rects[i+2],h=rects[i+3];
    if(x*world.a+world.e>=cv.width||y*world.d+world.f>=cv.height||(x+w)*world.a+world.e<=0||(y+h)*world.d+world.f<=0)continue;
    seen47(e,x,y,w,h,true);put(x,y,w,h,e.x/K,e.y/K,img.width/K,img.height/K,e.p.i,a,1);stats52.contact++
   }
   return true
  },batch51(run){`);
 sub('const contact148=mark56();','const contact148=mark56(),rects52=render.rects52??=[];rects52.length=0;');
 sub('ctx.drawImage(render._contactGlow,p.x-w/2,p.y-h/2,w,h);\n      }',`rects52.push(p.x-w/2,p.y-h/2,w,h);
      }
      if(!v2.contacts52(render._contactGlow,rects52))for(let i=0;i<rects52.length;i+=4)
       ctx.drawImage(render._contactGlow,rects52[i],rects52[i+1],rects52[i+2],rects52[i+3]);`);
 return gpu52(s)
}
function gpu52(s){
 function sub(a,b){
  const i=s.indexOf(a);if(i<0||s.lastIndexOf(a)!==i)throw Error('GPU52 '+a.slice(0,72));
  s=s.slice(0,i)+b+s.slice(i+a.length)
 }
 // Independent ground VBO. A prefix submission must not overwrite the
 // foreground instance mirror on every frame. Recreate after context loss.
 sub('const tiles=new Map();let view51=null;',`const tiles=new Map();let view51=null;
 const prefix52=new Float32Array(tileCap48*STRIDE);
 let vao52,buffer52,last52=null,strip52=null;
 const raster52=[];
 function clear52(){
  for(const e of raster52){e.front.width=0;e.back.width=0}
  raster52.length=0;stats52.worldBytes=0
 }
 function ground52(want,side){
  g.bindVertexArray(vao52);g.bindBuffer(g.ARRAY_BUFFER,buffer52);
  if(last52!==want){
   let j=0;
   for(const e of want){
    prefix52[j++]=e.px;prefix52[j++]=e.py;prefix52[j++]=side;prefix52[j++]=side;
    prefix52[j++]=(e.u+2)/2048;prefix52[j++]=(e.v+2)/3072;
    prefix52[j++]=tileInner48/2048;prefix52[j++]=tileInner48/3072;
    prefix52[j++]=-1;prefix52[j++]=1;prefix52[j++]=1;j++
   }
   g.bufferSubData(g.ARRAY_BUFFER,0,prefix52,0,j);stats.bufferBytes+=j*4;
   stats52.terrainVboUploads++;last52=want
  }else stats52.terrainVboHits++;
  g.viewport(0,0,cv.width,cv.height);
  g.uniform2f(sizeLoc,cv.width,cv.height);g.uniform4f(camLoc,world.a,world.d,world.e,world.f);
  g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,want.length);
  meters.counters.draws=(meters.counters.draws||0)+1;stats.drawCalls++;stats.instances+=want.length;
  g.bindVertexArray(spriteVAO33);g.bindBuffer(g.ARRAY_BUFFER,spriteBuffer33)
 }`);
 sub('spriteVAO33=g.createVertexArray();',`last52=null;clear52();
    vao52=g.createVertexArray();buffer52=g.createBuffer();g.bindVertexArray(vao52);g.bindBuffer(g.ARRAY_BUFFER,buffer52);
    g.bufferData(g.ARRAY_BUFFER,prefix52.byteLength,g.DYNAMIC_DRAW);
    for(let i=0;i<3;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,4,g.FLOAT,false,STRIDE*4,i*16);g.vertexAttribDivisor(i,1)}
    spriteVAO33=g.createVertexArray();`);
 sub('buffer:data.byteLength,terrain:', 'buffer:data.byteLength+prefix52.byteLength,terrain:');
 sub('for(const e of want)put(e.px,e.py,side,side,(e.u+2)/2048,(e.v+2)/3072,tileInner48/2048,tileInner48/3072,-1,1,1);\n    if(want.some(e=>e.mesh)){\n      submit();',`const split52=want.some(e=>e.mesh);
    if(!split52)for(const e of want)put(e.px,e.py,side,side,(e.u+2)/2048,(e.v+2)/3072,tileInner48/2048,tileInner48/3072,-1,1,1);
    if(split52){
      ground52(want,side);`);
 // Bounded backing store for static world rectangles. No GL readback.
 // Wet, night and northern animated chunks keep the original refresh policy.
 sub('},damage(changes){','},damage(changes){clear52();last52=null;');
 sub('count47("capturePixels48",w*height);',`const stable52=!night&&!shore201.wet.size&&b*side>350&&state.weather==='sunny';
      const old52=stable52&&raster52.find(e=>e.key===key&&a>=e.a&&b>=e.b&&
       (a-e.a)*tileInner48+w<=e.front.width&&(b-e.b)*tileInner48+height<=e.front.height);
      let split33=null,back52=h.cv;
      if(old52){split33=old52.split;back52=old52.back;stats52.worldHits+=missing.length;count47('worldHit52',missing.length)}
      else{
      count47("capturePixels48",w*height);`);
 sub('mark=mark56();let split33=null;', 'mark=mark56();');
 sub('const start=performance.now();g.activeTexture(g.TEXTURE7);',`const bytes52=w*height*8;
      if(stable52&&split33&&missing.length>=8&&bytes52<=24*1048576){
       while(stats52.worldBytes+bytes52>24*1048576){
        const e=raster52.shift();stats52.worldBytes-=e.bytes;e.front.width=0;e.back.width=0
       }
       const copy52=src=>{const c=document.createElement('canvas');c.width=w;c.height=height;
        c.getContext('2d').drawImage(src,0,0);return c};
       const front=copy52(split33.prefix),back=copy52(h.cv);
       raster52.push({key,a,b,front,back,split:{...split33,prefix:front},bytes:bytes52});stats52.worldBytes+=bytes52
      }}
      const start=performance.now();g.activeTexture(g.TEXTURE7);`);
 // Coalesce adjacent atlas destinations only. Source gutters overlap so
 // every tile copies its own two pixels on each side without resampling.
 const i=s.indexOf('        g.pixelStorei(g.UNPACK_SKIP_PIXELS,(e.x-a)*tileInner48)'),j=s.indexOf('      }finally{g.pixelStorei(g.UNPACK_SKIP_PIXELS,0)',i);
 if(i<0||j<i)throw Error('upload range');
 sub(s.slice(i,j),`        e.parts51=null;e.mesh=split33?.mesh||null;e.clip=split33?.clip||null;e.dirty=false;e.t=t
       }
       missing.sort((x,y)=>x.index-y.index);
       const srcX=e=>(e.x-(old52?old52.a:a))*tileInner48,srcY=e=>(e.y-(old52?old52.b:b))*tileInner48;
       function send52(src,u,v,lo,hi){
        const size=hi-lo,pack=size>=3;
        if(pack){
         if(!strip52){const c=document.createElement('canvas');c.width=2048;c.height=tilePx48;strip52=c.getContext('2d')}
         strip52.clearRect(0,0,size*tilePx48,tilePx48);
         for(let k=lo;k<hi;k++){
          const e=missing[k];
          strip52.drawImage(src,srcX(e),srcY(e),tilePx48,tilePx48,(k-lo)*tilePx48,0,tilePx48,tilePx48)
         }
         g.pixelStorei(g.UNPACK_SKIP_PIXELS,0);g.pixelStorei(g.UNPACK_SKIP_ROWS,0);
         g.texSubImage2D(g.TEXTURE_2D,0,u,v,size*tilePx48,tilePx48,g.RGBA,g.UNSIGNED_BYTE,strip52.canvas);
         stats52.uploadCallsSaved+=size-1
        }else for(let k=lo;k<hi;k++){
         const e=missing[k];g.pixelStorei(g.UNPACK_SKIP_PIXELS,srcX(e));g.pixelStorei(g.UNPACK_SKIP_ROWS,srcY(e));
         g.texSubImage2D(g.TEXTURE_2D,0,e.u,e.v,tilePx48,tilePx48,g.RGBA,g.UNSIGNED_BYTE,src)
        }
        stats.groundUploads+=pack?1:size;stats.uploads+=pack?1:size;
        stats.groundBytes+=size*tileBytes48;stats.uploadBytes+=size*tileBytes48
       }
       for(let lo=0;lo<missing.length;){
        const e=missing[lo];let hi=lo+1;
        while(hi<missing.length&&missing[hi].v===e.v&&missing[hi].index===e.index+hi-lo)hi++;
        g.activeTexture(g.TEXTURE7);send52(split33?split33.prefix:back52,e.u,e.v,lo,hi);
        if(split33){
         g.activeTexture(g.TEXTURE8);send52(back52,e.u,e.v,lo,hi);
         native33.stats.suffixUploads+=hi-lo>=3?1:hi-lo;native33.stats.suffixBytes+=(hi-lo)*tileBytes48
        }
        lo=hi
       }
`);
 return s
}
function suite52(base){
 let s=suite51(base);
 function swap(a,b){if(!s.includes(a))throw Error('suite52 '+a);s=s.split(a).join(b)}
 swap("['Canvas','V5.1','V5.1-R','V5.1-E','V5.0c']:['Canvas','V5.0c','V5.1-E','V5.1-R','V5.1']","['Canvas','V5.2','V5.1']:['Canvas','V5.1','V5.2']");
 swap('pho-webgl-v51-ablation-v1-', 'pho-webgl-v52-three-v1-');
 swap("v51:({'V5.1':'both','V5.1-E':'edit','V5.1-R':'render'})[order[i]]||'base'", "v51:'both',v52:order[i]==='V5.2'?'1':'0'");
 swap("island49:1,v51:'both',gpu:","island49:1,v51:'both',v52:1,gpu:");
 swap("order[i]==='V5.1'", "order[i]==='V5.2'");
 swap("order[i].startsWith('V5.1')","i");
 swap("version:'5.1',order","version:'5.2',order");
 swap('V5.1-deep-suite.json','V5.2-deep-suite.json');
 swap('Canvas · V5.0c · V5.1-E · V5.1-R · V5.1','Canvas · V5.1 · V5.2');
 swap('V5.1 · E = chỉnh sửa · R = hiển thị','V5.2 · Hình học đường và đảo');
 swap('E bật tối ưu chỉnh sửa, R bật tối ưu hiển thị.','Đối chiếu cùng cấu hình High.');
 swap('Preflight V5.1','Preflight V5.2');
 swap('V5.1 · Kiểm tra','V5.2 · Kiểm tra');
 swap('V5.1 · Báo cáo','V5.2 · Báo cáo');
 swap('V5.1 · Ablation: topology và độ hạt terrain','V5.2 · Địa hình và thứ tự vẽ');
 swap('d.summary.core=stats22',`if(order[i]==='V5.2'&&(!d.deep52?.terrainVboHits||!d.deep52.pathHits||!d.deep52.contact||d.runtimeErrors?.length))d.assessment={status:'invalid',reason:'V5.2 thiếu dữ liệu hoặc có lỗi'};
 d.summary.core=stats22`);
 return s
}
