
function stats22(d){
  const times=d.rows.flatMap(r=>r.frameMs).sort((a,b)=>a-b);
  const pct=p=>times[Math.ceil(p*times.length)-1];
  const seconds=d.rows.reduce((n,r)=>n+r.seconds,0);
  return {fps:times.length/seconds,p95:pct(.95),p99:pct(.99),frames:times.length,
    road:d.rows.reduce((n,r)=>n+r.roadBakes,0),ground:d.rows.reduce((n,r)=>n+r.groundBakes,0)};
}
function match22(a,b){
  const config=d=>JSON.stringify([d.seed,d.scene,d.bridge,d.mapSize,d.fixture,d.camera,d.renderDpr,d.spriteScale,d.lockedQuality,
    d.device.viewport,d.stepsPerSecond,d.warmupMsPerRun,d.rows.map(r=>[r.name,r.planned])]);
  return a&&b&&config(a)===config(b);
}
function show22(results){
  const panel=document.createElement('section');
  panel.style.cssText='max-height:65vh;overflow:auto;padding:12px;font:14px/1.5 system-ui';
  panel.innerHTML='<b>Phố Nhỏ · A = Canvas V23.1 · B = WebGL V1 · C = WebGL V2.1 · High</b><table style="border-spacing:10px 3px;text-align:right"><thead><tr><th>Nhà</th><th>Bản</th><th>FPS</th><th>P95 ms</th><th>P99 ms</th><th>Dựng đường</th><th>Dựng nền</th><th>Lệnh GL</th><th>Fallback</th><th>Upload</th><th>GL MiB</th></tr></thead><tbody></tbody></table>';
  for(const d of results){
    const row=panel.querySelector('tbody').insertRow(),s=stats22(d);
    if(d.arm==='C')row.style.color='#a2edcf';if(d.assessment.status!=='valid'){row.style.color='#ff9b87';row.title=d.assessment.reason}
    for(const v of [d.fixture.buildingOrigins,d.arm,d.assessment.status==='valid'?s.fps.toFixed(2):'Không hợp lệ',s.p95.toFixed(1),s.p99.toFixed(1),s.road,s.ground,d.summary.glDrawCalls,d.summary.fallbacks,d.summary.textureUploads,(d.summary.estimatedGLBytes/1048576).toFixed(1)])row.insertCell().textContent=v;
  }
  document.body.append(panel);
}
function suite22(q){
  const jobs=[],results=[];
  for(const count of (q.get('all')==='1'?['0','100','300','600','934','full']:['934'])){
    for(const arm of (q.get('compare')==='0'?'C':q.get('reverse')==='1'?'CBA':'ABC'))jobs.push([count,arm]);
  }
  document.body.style.cssText='margin:0;background:#15232a;color:white;font:14px system-ui';
  document.body.innerHTML='<iframe title="Phố Nhỏ" style="border:0;width:100%;height:100%;position:fixed;inset:0"></iframe><div style="position:fixed;left:6px;bottom:6px;padding:8px;background:#15232af5;border-radius:8px"><span></span> <button disabled>Xuất JSON</button> <button>Dừng</button></div>';
  const frame=document.querySelector('iframe'),label=document.querySelector('span'),[save,stop]=document.querySelectorAll('button');
  save.onclick=()=>{
    const a=document.createElement('a');a.download='Pho-Nho-WebGL-V2.1-suite.json';
    a.href=URL.createObjectURL(new Blob([JSON.stringify(results,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  };
  let timer;
  function finish(msg){clearInterval(timer);frame.remove();label.textContent=msg;stop.disabled=true;window.results22=results}
  stop.onclick=()=>finish('Đã dừng · '+results.length+' lượt');
  function run(){
    if(!jobs.length){finish('Hoàn tất · '+results.length+' lượt · '+results.filter(r=>r.assessment.status==='valid').length+' hợp lệ');show22(results);return;}
    const [count,arm]=jobs.shift(),u=new URL('perf-lab-webgl-v2.html',location.href);
    u.search=new URLSearchParams({world:120,auto:1,houses:count,stress:count==='0'?0:count==='full'?'full':1,sample:+(q.get("sample")==="1"),arm,bridge:+(q.get('bridge')==='1'),quick:+(q.get('quick')==='1')});
    label.textContent=({A:'Canvas V23.1',B:'WebGL V1',C:'WebGL V2.1'})[arm]+' · '+(count==='full'?'Toàn bản đồ':count+' nhà')+' · Còn '+jobs.length;
    frame.src=u;
    timer=setInterval(()=>{
      const win=frame.contentWindow;
      if(win.location.href!==u.href)return;
      if(win.document.getElementById('status')?.textContent.startsWith('Không mở Perf Lab'))return finish('Mã nguồn đã đổi, dừng đo');
      if(!win.result){
        const detail=win.document.querySelector('aside strong')?.nextElementSibling?.innerText;
        if(detail)label.title=detail;
        return;
      }
      const d=structuredClone(win.result);d.suiteOrder=q.get('compare')==='0'?'C':q.get('reverse')==='1'?'CBA':'ABC';
      clearInterval(timer);results.push(d);save.disabled=false;
      if(d.reason!=='complete'||d.errors.length||d.rows.length!==5||d.rows.some(r=>r.frames!==r.planned||r.errors||Object.keys(r.quality).some(k=>k!=='0|high')))return finish('Lượt đo bị gián đoạn');
      if(results.length%3!==1&&q.get('compare')!=='0'&&!match22(results.at(-2),d))return finish('Dừng vì cấu hình A/B khác nhau');
      run();
    },500);
  }
  run();
}

function runtime21(){
  const samples21=new Map();function steps21(limit){if(samples21.has(limit))return samples21.get(limit);const a=[];for(let t=0;t<=limit+.001;t+=.02)a.push(t);if(samples21.size<48)samples21.set(limit,a);return a}
  const contours21=new WeakMap(),roofs21=new WeakMap();
  // Device-space convex hull of paths. Unknown primitives use worker scan.
  function track21(g,cell,key){
    if(!lab18.running||tyMode110||cell.pose||cell.structureOnly||!Object.hasOwn(lab203CullTop,cell.type))return;
    const cv=g.canvas,k=key+'|'+cv.width+'x'+cv.height;
    if(lab204.bounds.has(k))return;
    let m=g.getTransform(),l=Infinity,t=Infinity,r=-Infinity,b=-Infinity,pad=2,unsafe=false;
    const point=(x,y)=>{
      const u=x*m.a+y*m.c+m.e,v=x*m.b+y*m.d+m.f;
      l=Math.min(u,l);t=Math.min(t,v);r=Math.max(u,r);b=Math.max(v,b);
    };
    function rect(x,y,w,h){point(x,y);point(x+w,y+h);point(x+w,y);point(x,y+h)}
    function hook(names,fn,after=false){
      for(const n of names.split(' ')){
        const f=g[n];if(!f)continue;
        g[n]=function(...a){if(!after)fn(...a);const v=f.apply(g,a);if(after)fn();return v};
      }
    }
    hook('translate scale rotate transform setTransform restore resetTransform',()=>m=g.getTransform(),true);
    hook('moveTo lineTo',point);
    hook('rect roundRect fillRect strokeRect',rect);
    hook('quadraticCurveTo bezierCurveTo',(...a)=>{for(let i=0;i<a.length;i+=2)point(a[i],a[i+1])});
    hook('arc',(x,y,s)=>rect(x-s,y-s,2*s,2*s));
    hook('ellipse',(x,y,a,b)=>{const s=Math.max(a,b);rect(x-s,y-s,2*s,2*s)});
    hook('drawImage',(img,...a)=>a.length===2?rect(...a,img.width,img.height):rect(...a.slice(-4)));
    hook('fillText strokeText',(str,x,y,max)=>{
      if(max!==undefined||g.shadowBlur||g.shadowOffsetX||g.shadowOffsetY||g.filter!=='none'){unsafe=true;return}
      const a=g.measureText(str);
      rect(x-a.actualBoundingBoxLeft-2,y-a.actualBoundingBoxAscent-2,a.actualBoundingBoxLeft+a.actualBoundingBoxRight+4,a.actualBoundingBoxAscent+a.actualBoundingBoxDescent+4);
    });
    hook('arcTo putImageData reset',()=>unsafe=true);
    hook('fill stroke fillRect strokeRect drawImage',a=>{
      if(a instanceof Path2D){const pts=roofs21.get(a);if(pts){for(const [x,y] of pts)point(x,y)}else unsafe=true}
      if(g.filter!=='none'||g.shadowBlur||g.shadowOffsetX||g.shadowOffsetY)unsafe=true;
      const scale=Math.max(Math.abs(m.a)+Math.abs(m.c),Math.abs(m.b)+Math.abs(m.d));
      pad=Math.max(pad,2+scale*g.lineWidth*(g.lineJoin==='miter'?g.miterLimit/2:1));
    });
    contours21.set(cv,()=>{
      if(unsafe||!Number.isFinite(l+t+r+b+pad)){const k='skip_'+cell.type;perf21[k]=(perf21[k]||0)+1;return}
      if(lab204.bounds.size>=4096)lab204.bounds.delete(lab204.bounds.keys().next().value);
      lab204.bounds.set(k,[Math.max(0,Math.floor(l-pad)),Math.max(0,Math.floor(t-pad)),Math.min(cv.width,Math.ceil(r+pad)),Math.min(cv.height,Math.ceil(b+pad))]);perf21.contours++;
    });
  }
  const perf21={trimHits:0,paths:0,contours:0,workerMs:0,submitted:0,stale:0,failed:0,deferrals:0,geoHits:0,sortHits:0,groups:0,savedBlits:0,groupBytes:0,mixed:0,draws:0};
  const pool21={jobs:new Map(),pending:new Map(),id:0,disabled:false,cost:new Map(),worker:null};
  function scan21(){
    const surface=new OffscreenCanvas(1,1),g=surface.getContext('2d',{willReadFrequently:true});
    onmessage=({data:{id,img}})=>{
      const t=performance.now(),w=img.width,h=img.height;
      try{
        surface.width=w;surface.height=h;g.drawImage(img,0,0);
        const box=lab204AlphaBounds(g.getImageData(0,0,w,h).data,w,h);
        postMessage({id,box,ms:performance.now()-t});
      }catch{postMessage({id,error:true})}finally{img.close()}
    };
  }
  function disable21(){
    pool21.worker?.terminate();pool21.disabled=true;pool21.jobs.clear();pool21.pending.clear();perf21.failed++;
  }
  function trim21(key,sp,cell){
    const p=pool21,cv=sp.canvas;
    if(p.disabled||!lab18.running||lab18.mode!=='B'||tyMode110||cell.structureOnly||cell.pose||!Object.hasOwn(lab203CullTop,cell.type)||cv.width*cv.height>500000)return;
    const k=key+'|'+cv.width+'x'+cv.height;
    if(lab204.bounds.has(k))return;
    if(!p.worker){
      if(!window.Worker||!window.OffscreenCanvas||!window.createImageBitmap)return disable21();
      try{
        const url=URL.createObjectURL(new Blob([lab204AlphaBounds.toString(),'\n(',scan21.toString(),')()'],{type:'text/javascript'}));
        p.worker=new Worker(url);URL.revokeObjectURL(url);
        p.worker.onerror=disable21;
        p.worker.onmessage=({data:d})=>{
          const job=p.jobs.get(d.id);p.jobs.delete(d.id);
          if(d.error){disable21();return}
          perf21.workerMs+=d.ms;
          if(!job||buildingSpriteCache.get(job.key)!==job.sp){perf21.stale++;pump21();return}
          if(lab204.bounds.size>=4096)lab204.bounds.delete(lab204.bounds.keys().next().value);
          lab204.bounds.set(job.k,d.box);
          const s=job.sp,box=lab204Trim(s.canvas,s.w,s.h,s.ax,s.ay,job.key,job.cell);
          if(box.cv!==s.canvas){
            const next={...s,canvas:box.cv,w:box.w,h:box.h,ax:box.ax,ay:box.ay};
            buildingSpriteCache.set(job.key,next);
          }
          pump21();
        };
      }catch{return disable21()}
    }
    // Pending keys do not pin evicted canvases. Only four snapshots in flight.
    if(p.pending.size>=1024)p.pending.delete(p.pending.keys().next().value);
    p.pending.set(key,{cell,k});pump21();
  }
  function pump21(){
    const p=pool21;
    for(let i=0;i<12&&!p.disabled&&p.jobs.size<4&&p.pending.size;i++){
      const key=p.pending.keys().next().value,{cell,k}=p.pending.get(key);p.pending.delete(key);
      const sp=buildingSpriteCache.get(key);if(!sp)continue;
      const id=++p.id;p.jobs.set(id,{sp,key,k,cell});perf21.submitted++;
      try{createImageBitmap(sp.canvas).then(img=>{
        if(!p.jobs.has(id)){img.close();return}
        p.worker.postMessage({id,img},[img]);
      }).catch(disable21)}catch{disable21()}
    }
  }
  const geo21=new WeakMap();
  function nodes21(scope,build){
    if(!scope||state.pendingTile||state.pendingRoads?.length||state.movingFrom||townPaths().length)return build();
    const key=[trafficRoadRevision38,scope.rev,MAP_SIZE,ISO_HW,ISO_HH,scope.cells.size].join('|');
    let e=geo21.get(scope);
    if(!e||e.key!==key){e={key,nodes:build()};geo21.set(scope,e)}else perf21.geoHits++;
    // Paint mutates curveJoin and blockCap on each node.
    return e.nodes.map(n=>({...n}));
  }
  let order21=null;
  function sort21(list){
    const n=list.length;
    if(n<64||n>20000)return list.sort((a,b)=>a.sy-b.sy);
    const old=order21;
    if(old&&old.depth.length===n&&list.every((it,i)=>it.sy===old.depth[i])){
      for(let i=0;i<n;i++)old.temp[i]=list[old.idx[i]];
      for(let i=0;i<n;i++){list[i]=old.temp[i];old.temp[i]=null}
      perf21.sortHits++;return;
    }
    const depth=list.map(it=>it.sy),idx=Array.from({length:n},(_,i)=>i);
    idx.sort((a,b)=>depth[a]-depth[b]);
    order21={depth,idx,temp:new Array(n)};
    const copy=list.slice();for(let i=0;i<n;i++)list[i]=copy[idx[i]];
  }
  const spans21=new Map(),seen21=new Set();
  let baked21=0;
  function span21(run){
    if(run.length<2||cameraMoving48()||transition463())return false;
    const m=ctx.getTransform();if(m.b||m.c||m.a<=0||m.d<=0)return false;
    let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity,tree=false,house=false;
    for(const u of run){
      l=Math.min(l,u.x);t=Math.min(t,u.y);r=Math.max(r,u.x+u.w);b=Math.max(b,u.y+u.h);
      if(u.item.kind==='tile')house=true;else tree=true;
    }
    const x=Math.floor(l*m.a+m.e)-1,y=Math.floor(t*m.d+m.f)-1,w=Math.ceil(r*m.a+m.e)-x+1,h=Math.ceil(b*m.d+m.f)-y+1;
    if(w*h>130000||w>1200||h>1200)return false;
    const key=[m.a,m.d,m.e-x,m.f-y,ctx.imageSmoothingEnabled,ctx.imageSmoothingQuality,...run.flatMap(u=>[spriteId57(u.image),u.x,u.y,u.w,u.h])].join('|');
    let cv=spans21.get(key);
    if(!cv){
      if(baked21>=3)return false;
      if(!seen21.has(key)){if(seen21.size>=2048)seen21.clear();seen21.add(key);return false}
      cv=document.createElement('canvas');cv.width=w;cv.height=h;
      const g=cv.getContext('2d');if(!g)return false;
      g.setTransform(m.a,0,0,m.d,m.e-x,m.f-y);g.imageSmoothingEnabled=ctx.imageSmoothingEnabled;g.imageSmoothingQuality=ctx.imageSmoothingQuality;
      for(const u of run)g.drawImage(u.image,u.x,u.y,u.w,u.h);
      while(perf21.groupBytes+w*h*4>12*1048576||spans21.size>=512){
        const k=spans21.keys().next().value,v=spans21.get(k);
        perf21.groupBytes-=v.width*v.height*4;spans21.delete(k);v.width=0;
      }
      perf21.groupBytes+=w*h*4;spans21.set(key,cv);baked21++;
    }
    ctx.save();ctx.resetTransform();nativeImage52(cv,x,y);ctx.restore();
    perf21.groups++;if(tree&&house)perf21.mixed++;perf21.savedBlits+=run.length-1;return true;
  }
}

const alertIndex232=function(signals){
  const bins=new Map();
  for(const sig of signals){
    if(sig.kind!=='rc_prop'||!sig.signal||!Number.isFinite(sig.x))continue;
    const a=Math.floor((sig.x-19)/32),b=Math.floor((sig.x+19)/32);
    for(let k=a;k<=b;k++){let list=bins.get(k);if(!list){list=[];bins.set(k,list);}list.push(sig);}
  }
  return bins;
};
function gpuRuntime1(){
  // Hybrid renderer. Only consecutive source-over sprites use GL; all other
  // painters keep their original Canvas2D order. No readPixels in the game.
  const gpu1={status:'not-started',reason:'',renderer:'',atlasBytes:0,uploads:0,uploadMs:0,batches:0,sprites:0,staticSprites:0,shadowSprites:0,alertSprites:0,composites:0,submitMs:0,compositeMs:0,misses:0,fallbacks:0,full:0,contextLost:0,peakBatchMs:0};
  const gl1={g:null,cv:null,program:null,buffer:null,vao:null,pages:[],slots:new WeakMap(),verts:new Float32Array(2048*6*10),frame:-1,quota:0,count:0,dead:false};
  function glFail1(e){gl1.dead=true;gpu1.status='fallback';gpu1.reason=String(e?.message||e).slice(0,160);}
  function glEligible1(){return gpuEnabled1&&auto22()&&!gl1.dead&&ctx.canvas===canvas&&!state.pendingTile&&!state.pendingRoads?.length;}
  function glInit1(){
    if(gl1.dead)return false;
    if(gl1.g)return true;
    try{
      const cv=document.createElement('canvas');
      const g=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
      if(!g)throw Error('WebGL2 unavailable');
      gl1.cv=cv;gl1.g=g;
      cv.addEventListener('webglcontextlost',e=>{e.preventDefault();gpu1.contextLost++;glFail1('WebGL context lost');});
      const vs='#version 300 es\nprecision highp float;layout(location=0) in vec2 p;layout(location=1) in vec2 uv;layout(location=2) in vec4 box;layout(location=3) in vec2 layerAlpha;uniform vec2 size;out vec2 t;flat out vec4 lim;flat out int page;flat out float a;void main(){gl_Position=vec4(p.x*2.0/size.x-1.0,1.0-p.y*2.0/size.y,0,1);t=uv;lim=box;page=int(layerAlpha.x);a=layerAlpha.y;}';
      const fs='#version 300 es\nprecision highp float;in vec2 t;flat in vec4 lim;flat in int page;flat in float a;uniform sampler2D tex0;uniform sampler2D tex1;uniform sampler2D tex2;uniform sampler2D tex3;uniform sampler2D tex4;uniform sampler2D tex5;out vec4 color;void main(){vec2 q=clamp(t,lim.xy,lim.zw);vec4 c;if(page==0)c=texture(tex0,q);else if(page==1)c=texture(tex1,q);else if(page==2)c=texture(tex2,q);else if(page==3)c=texture(tex3,q);else if(page==4)c=texture(tex4,q);else c=texture(tex5,q);color=c*a;}';
      function compile(type,src){const sh=g.createShader(type);g.shaderSource(sh,src);g.compileShader(sh);if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh));return sh;}
      const p=g.createProgram(),v=compile(g.VERTEX_SHADER,vs),f=compile(g.FRAGMENT_SHADER,fs);g.attachShader(p,v);g.attachShader(p,f);g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));g.deleteShader(v);g.deleteShader(f);g.useProgram(p);
      gl1.program=p;gl1.size=g.getUniformLocation(p,'size');
      if(g.getParameter(g.MAX_TEXTURE_SIZE)<1024||g.getParameter(g.MAX_TEXTURE_IMAGE_UNITS)<6)throw Error('Insufficient WebGL texture limits');
      // Every sampler must be complete, even before atlas pages are admitted.
      gl1.blank=g.createTexture();g.bindTexture(g.TEXTURE_2D,gl1.blank);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
      for(let i=0;i<6;i++){g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,gl1.blank);g.uniform1i(g.getUniformLocation(p,'tex'+i),i);}
      gl1.vao=g.createVertexArray();g.bindVertexArray(gl1.vao);gl1.buffer=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,gl1.buffer);g.bufferData(g.ARRAY_BUFFER,gl1.verts.byteLength,g.DYNAMIC_DRAW);
      for(const [i,n,o] of [[0,2,0],[1,2,8],[2,4,16],[3,2,32]]){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,40,o);}
      g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);
      g.disable(g.DEPTH_TEST);g.disable(g.CULL_FACE);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.clearColor(0,0,0,0);
      const dbg=g.getExtension('WEBGL_debug_renderer_info');gpu1.renderer=String(dbg?g.getParameter(dbg.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER));gpu1.status='webgl2';
      return true;
    }catch(e){glFail1(e);return false;}
  }
  function glSlot1(image){
    const old=gl1.slots.get(image);if(old)return old;
    const w=image.width,h=image.height;
    if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>1022||h>1022||gl1.quota<=0)return null;
    const g=gl1.g,K=1024;let page=null,x=0,y=0;
    for(const p of gl1.pages){
      let xx=p.x,yy=p.y;if(xx+w+2>K){xx=0;yy+=p.row;}
      if(yy+h+2<=K){page=p;x=xx;y=yy;break;}
    }
    if(!page){
      if(gl1.pages.length>=6){gpu1.full++;return null;}
      const i=gl1.pages.length,tex=g.createTexture();g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,tex);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,K,K,0,g.RGBA,g.UNSIGNED_BYTE,null);
      page={i,tex,x:0,y:0,row:0};gl1.pages.push(page);gpu1.atlasBytes+=K*K*4;
    }
    const started=performance.now();gl1.quota--;
    g.activeTexture(g.TEXTURE0+page.i);g.bindTexture(g.TEXTURE_2D,page.tex);
    g.texSubImage2D(g.TEXTURE_2D,0,x+1,y+1,g.RGBA,g.UNSIGNED_BYTE,image);
    if(g.getError()!==g.NO_ERROR)throw Error('Atlas upload failed');
    if(y!==page.y){page.y=y;page.row=0;}page.x=x+w+2;page.row=Math.max(page.row,h+2);
    const e={page:page.i,x:x+1,y:y+1,w,h};gl1.slots.set(image,e);gpu1.uploads++;gpu1.uploadMs+=performance.now()-started;return e;
  }
  function glBatch1(run,kind){
    if(!glEligible1()||run.length<(kind==='static'?8:12)||run.length>2048)return false;
    if(gl1.frame!==pool21.frame){gl1.frame=pool21.frame;gl1.quota=lab18.row?4:16;gl1.count=0;}
    if(gl1.count>=(kind==='static'?8:12))return false;
    const m=ctx.getTransform(),W=ctx.canvas.width,H=ctx.canvas.height;
    if(!W||!H||m.b||m.c||m.a<=0||m.d<=0||ctx.globalCompositeOperation!=='source-over'||ctx.shadowBlur||ctx.shadowOffsetX||ctx.shadowOffsetY||(ctx.filter&&ctx.filter!=='none')||!ctx.imageSmoothingEnabled)return false;
    const start=performance.now();
    if(!glInit1())return false;
    const g=gl1.g,cv=gl1.cv,arr=gl1.verts;
    let n=0,l=W,t=H,r=0,b=0,missing=false;
    try{
      for(const u of run){
        const x=u.x*m.a+m.e,y=u.y*m.d+m.f,rr=x+u.w*m.a,bb=y+u.h*m.d,alpha=u.alpha??ctx.globalAlpha;
        if(![x,y,rr,bb,alpha].every(Number.isFinite)||rr<=x||bb<=y||alpha<0||alpha>1)return false;
        if(rr<=0||bb<=0||x>=W||y>=H||alpha===0)continue;
        const e=glSlot1(u.image);if(!e){missing=true;continue;}
        const a=e.x/1024,c=e.y/1024,d=(e.x+e.w)/1024,f=(e.y+e.h)/1024;
        const lo=a+.5/1024,top=c+.5/1024,hi=d-.5/1024,bot=f-.5/1024;
        function v(px,py,uu,vv){arr[n++]=px;arr[n++]=py;arr[n++]=uu;arr[n++]=vv;arr[n++]=lo;arr[n++]=top;arr[n++]=hi;arr[n++]=bot;arr[n++]=e.page;arr[n++]=alpha;}
        v(x,y,a,c);v(rr,y,d,c);v(x,bb,a,f);v(x,bb,a,f);v(rr,y,d,c);v(rr,bb,d,f);
        l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,rr);b=Math.max(b,bb);
      }
      if(missing){gpu1.misses++;gpu1.fallbacks++;return false;}
      if(!n)return true;
      if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
      if(g.isContextLost())throw Error('Context lost before draw');
      l=Math.max(0,Math.floor(l));t=Math.max(0,Math.floor(t));r=Math.min(W,Math.ceil(r));b=Math.min(H,Math.ceil(b));
      if(r<=l||b<=t)return true;
      g.viewport(0,0,W,H);g.enable(g.SCISSOR_TEST);g.scissor(l,H-b,r-l,b-t);g.clear(g.COLOR_BUFFER_BIT);
      g.useProgram(gl1.program);g.uniform2f(gl1.size,W,H);g.bindVertexArray(gl1.vao);g.bindBuffer(g.ARRAY_BUFFER,gl1.buffer);g.bufferSubData(g.ARRAY_BUFFER,0,arr,0,n);g.drawArrays(g.TRIANGLES,0,n/10);
      if(g.getError()!==g.NO_ERROR||g.isContextLost())throw Error('WebGL draw failed');
      const submit=performance.now();gpu1.submitMs+=submit-start;
      ctx.save();try{ctx.resetTransform();ctx.globalAlpha=1;ctx.drawImage(cv,l,t,r-l,b-t,l,t,r-l,b-t);}finally{ctx.restore();}
      const end=performance.now();gpu1.compositeMs+=end-submit;gpu1.peakBatchMs=Math.max(gpu1.peakBatchMs,end-start);
      gl1.count++;gpu1.batches++;gpu1.composites++;gpu1.sprites+=n/60;gpu1[kind+'Sprites']+=n/60;return true;
    }catch(e){glFail1(e);gpu1.fallbacks++;return false;}
  }
  function glFlush1(run,kind){
    if(!run.length)return;
    if(!glBatch1(run,kind)){const a=ctx.globalAlpha;try{for(const u of run){ctx.globalAlpha=u.alpha??a;ctx.drawImage(u.image,u.x,u.y,u.w,u.h);}}finally{ctx.globalAlpha=a;}}
    run.length=0;
  }
}
function patch22(source,pairs,q){
  const quick=q.searchParams.get('quick')==='1',base=false,base23=false,base232=false,glBase=q.searchParams.get('baseline')==='1';
  function swap(a,b){
    const i=source.indexOf(a);
    if(i<0||source.indexOf(a,i+a.length)>=0)throw Error('M532 đã thay đổi · '+a.slice(0,55));
    source=source.slice(0,i)+b+source.slice(i+a.length);
  }
  for(const [a,b] of pairs)swap(a,b);
  swap("lab18Order=['A','B','B','A']","lab18Order=['B']");
  swap("lab18.mode=auto?'A':mode","lab18.mode=auto?'B':mode");
  swap("lab18.report={version:'20.6'","window.result=lab18.report={version:'"+(base?'21':'22')+"',quick:"+quick+",camera:lab18.base?.cam");
  swap('rafP95:lab18P(q.raf,.95)','rafP99:lab18P(q.raf,.99),drawP99:lab18P(q.draw,.99),cpuP99:lab18P(q.cpu,.99),rafP95:lab18P(q.raf,.95)');
  swap("Cần đủ 4 lượt ABBA tự động.","Đã dừng hoặc hoàn thành một lượt. Xem JSON để so sánh.");
  swap("+'/4 · '","+'/1 · '");
  swap("AUTO A/B · KHÔNG XÂY","ĐO MAP HIỆN TẠI");
  swap("SPAM FULL MAP + A/B","ĐO FULL MAP");
  swap("A = gốc; B = cache nhà cắt viền + raster đường ô vuông + làm nóng sprite sáng/tối. Không lưu map.","Tự động đo 5 pha · Không ghi save.");
  if(quick){
    swap('ts-lab192FirstFrame<8500','ts-lab192FirstFrame<900');
    source=source.replaceAll('labFill18.done?8000:4000','labFill18.done?3500:1500');
    swap("[['idle',4000],['pan',12000],['zoom',6000],['day-night',4000],['recovery',5000]]","[['idle',1250],['pan',3000],['zoom',2000],['day-night',1250],['recovery',1250]]");
    swap('Math.min(.999,u/12)','Math.min(.999,u/3)');swap("state.timeOfDay=u<2?12:22","state.timeOfDay=u<.6?12:22");
  }
  swap("let gfxPreset = 'auto';","let gfxPreset = 'high';");
  swap("if (_savedGfx && GFX_PRESETS[_savedGfx]) gfxPreset = _savedGfx;","gfxPreset='high';renderScale64=1;fpsCap51=60;");
  swap('lab18.running=false;lab18Restore();','lab18.running=false;const camera21=lab18.base?.cam;lab18Restore();');
  swap('camera:lab18.base?.cam','camera:camera21,renderDpr:dpr,spriteScale:SPRITE_SCALE');
  // Full stress uses a synthetic empty grid. Lab already checks every land cell and footprint.
  if(q.searchParams.get('stress')==='full'&&q.searchParams.get('auto')==='1'&&q.searchParams.get('world')==='120'&&!q.searchParams.has('map')){
    swap('const chk=canPlaceFootprint(x,y,sz.w,sz.h,id,null,rot);if(!chk.ok)continue;', 'const chk=q.before.occupiedLandTiles===0?{ok:true}:canPlaceFootprint(x,y,sz.w,sz.h,id,null,rot);if(!chk.ok)continue;');
    swap('if(!labFillFree18(x,y)||lanes237.reserved(x,y)||diagReserve204(x,y)||curveReserve215(x,y)||!roadVacant218(x,y,\'road\'))continue;', 'if(!labFillFree18(x,y)||(q.before.occupiedLandTiles!==0&&(lanes237.reserved(x,y)||diagReserve204(x,y)||curveReserve215(x,y)||!roadVacant218(x,y,"road"))))continue;');
  }
  swap('rafP99:lab18P(q.raf,.99)',`frames:q.renders,frameP95:lab18P(q.intervals,.95),frameP99:lab18P(q.intervals,.99),framesOver50:q.intervals.filter(x=>x>50).length,rafP99:lab18P(q.raf,.99)`);
  swap('start:t,raf:[],draw:[],cpu:[]','start:t,intervals:[],raf:[],draw:[],cpu:[]');
  swap('const s=lab18Snapshot(),sec=', 'if(q.lastRender)q.intervals.push(t-q.lastRender);const s=lab18Snapshot(),sec=');
  swap('if(rendered){r.renders++;if(lab18.lastDraw','if(rendered){const mark=lab18.frameStart;if(r.lastRender)r.intervals.push(mark-r.lastRender);r.lastRender=mark;r.renders++;if(lab18.lastDraw');
  swap('let r=lab18.row,elapsed=t-lab18.started;', 'lab18.frameStart=t;let r=lab18.row,elapsed=t-lab18.started;');
  swap("lab18.report?lab18.report.assessment.reason:",`lab18.report?(
    (lab18.report.reason==='complete'&&!lab18.errors.length?'Đã đo xong':'Đo gián đoạn hoặc có lỗi')+
    ' · '+lab18.report.fixture.buildingOrigins+' nhà · '+lab18.report.lockedQuality+'\\n'+
    lab18.report.rows.map(r=>r.name+'  '+(r.frames/r.seconds).toFixed(2)+' FPS · P95 '+(r.frameP95??'—')+' ms').join('\\n')
  ):`);
  swap("button('Tay A · 30s',()=>lab18Start(false,'A')),button('Tay B · 30s',()=>lab18Start(false,'B'))","button('Đo thủ công · 30s',()=>lab18Start(false,'B'))");
  swap("drawFps:+(q.renders/sec).toFixed(1)","drawFps:+(q.renders/sec).toFixed(3)");
  
  source=source.replaceAll(/\bV20\.6\b/g,'V21').replaceAll('perf-lab-v20.6','perf-lab-v21');
  swap('forestMixedDepthSupported:false','forestMixedDepthSupported:true');
  swap('const lab203={hits:',runtime21.toString().split('{').slice(1).join('{').trim().slice(0,-1)+'\nconst lab203={hits:');
  const start=source.indexOf('else{const t=performance.now(),g=cv.getContext(\'2d\');box=lab204AlphaBounds('),end=source.indexOf('if(!box){lab204.trimSkips',start);
  if(start<0||end<0)throw Error('trim hook');
  swap(source.slice(start,end),'else return fallback;\n');
  swap('if(lab203Admit)cache138.set(_sKey, _sp);','if(lab203Admit){cache138.set(_sKey,_sp);if(trim204.cv===_oc)trim21(_sKey,_sp,cell)}');
  swap('return {junctionHigherDensityReuse:', 'return {...perf21,workerQueue:pool21.pending.size+pool21.jobs.size,junctionHigherDensityReuse:');
  swap('function loop(ts) {','function loop(ts) { pool21.frame=performance.now();pump21();');
  swap('function lab201Warm(t){','function lab201Warm(t){pool21.pending.clear();spans21.clear();seen21.clear();perf21.groupBytes=0;');
  swap('const nodes=[...byKey.values()].map(({x,y})=>{','const nodes=nodes21(live?scope:null,()=>[...byKey.values()].map(({x,y})=>{');
  swap('return {x,y,arms};\n    });\n    const nodeMap','return {x,y,arms};\n    }));\n    const nodeMap');
  swap('drawList.sort((a, b) => a.sy - b.sy);','sort21(drawList);');
  swap('const nativeImage52=ctx.drawImage.bind(ctx);','const blit21=ctx.drawImage.bind(ctx);function nativeImage52(...args){perf21.draws++;blit21(...args)}');
  swap('const run57=[];let group57=null;','baked21=0;const run57=[];let group57=null;');
  swap('drawSpan57(run57,!cameraMoving48()', "if(group57!=='static21'||!span21(run57))drawSpan57(run57,group57!=='static21'&&!cameraMoving48()");
  swap('const g=drawGroup57(item);if(group57', "const g=lab18.running&&lab18.mode==='B'&&!tyMode110&&(lab206Eligible(item)||item.kind==='curb_tree163'||item.kind==='sw_tree')?'static21':drawGroup57(item);if(group57");
  swap('if(groupEligible59){group57=g;', "if(groupEligible59||g==='static21'){group57=g;");
  swap('if(!tyMode110)lab203Bake(cell.type,lab203Cost);', 'if(!tyMode110){lab203Bake(cell.type,lab203Cost);pool21.cost.set(cell.type,Math.max(lab203Cost,.85*(pool21.cost.get(cell.type)||0)))}');
  swap('const budget=measured?1.5:3,max=measured?2:8;let n=0;',`
    const budget=Math.min(measured?1.5:5,(measured?16.67:33.33)-(start-pool21.frame)-2),max=measured?2:10;let n=0;
    if(buildingSpriteCache.bytes>lab203.limit*.92||pool21.pending.size>64){perf21.deferrals++;return}
  `);
  swap('n<max&&(n===0||performance.now()-start<budget)){',`n<max){
      const next=q.prewarmQueue[q.prewarmIndex],estimate=Math.max(.25,(pool21.cost.get(next.it.cell.type)??.8)*1.25);
      if(performance.now()-start+estimate>budget){perf21.deferrals++;break}`);
  swap('q.prewarmTarget=!isNight;q.prewarmQueue=all.flatMap(it=>[{it,night:q.prewarmTarget},{it,night:!q.prewarmTarget}]);',`q.prewarmTarget=!isNight;
      const near=all.filter(it=>!lab203Outside(it,l,t,r,b)),far=all.filter(it=>lab203Outside(it,l,t,r,b));
      q.prewarmQueue=[...near.map(it=>({it,night:!isNight})),...far.flatMap(it=>[{it,night:isNight},{it,night:!isNight}])];`);
  swap("const _raw128 = _oc.getContext('2d');","const _raw128 = _oc.getContext('2d');track21(_raw128,cell,_sKey);");
  swap("const trim204=lab204Trim","contours21.get(_oc)?.();contours21.delete(_oc);const trim204=lab204Trim");
  swap("if(forestReady20)continue;\n        flush57();",`if(forestReady20)continue;
        if(fast57&&!tyMode110&&lab18.running&&lab18.mode==='B'&&!state.pendingTile&&!state.pendingRoads?.length){
          if(group57!==null&&group57!=='static21')flush57();
          lab20DrawTree({drawImage(image,x,y,w,h){
            if(x+w<=left57||x>=right57||y+h<=top57||y>=bottom57)return;
            group57='static21';run57.push({item,image,x,y,w,h});if(run57.length>=6)flush57();
          }},item,close433);continue;
        }
        flush57();`);
  // Share the seven world-space paths and collision indices across raster tiers.
  swap('const core=junctionIndex212(),surfaces={outer:junctionIndex212(),gutter:junctionIndex212(),asphalt:junctionIndex212()};',`
    const memo21=live&&!curves.length&&!state.pendingTile&&!state.pendingRoads?.length&&!state.movingFrom&&nodes.length<=5500&&typeof Path2D==='function'?geo21.get(scope):null;
    const shape21=JSON.stringify([W,legacy,ROAD_Z,SIDEWALK_ELEV]);
    const cached21=memo21?.shape===shape21?memo21.layers:null;
    const layers21=memo21?[]:null;
    let pen21=ctx;
    const core=cached21?.core||junctionIndex212(),surfaces=cached21?.surfaces||{outer:junctionIndex212(),gutter:junctionIndex212(),asphalt:junctionIndex212()};`);
  swap('if(i)ctx.lineTo(v.x,v.y-z);else ctx.moveTo(v.x,v.y-z);}\n      ctx.closePath();','if(i)pen21.lineTo(v.x,v.y-z);else pen21.moveTo(v.x,v.y-z);}\n      pen21.closePath();');
  swap('const roundOuter=kind===\'outer\'&&cornerCenters.length>0;',`
      if(cached21){
        holes=cached21.holes;
        if(kind==='outer'&&record&&state.colorMode){const pat=hnPave430(ctx,night);if(pat)ctx.fillStyle=pat}
        ctx.fill(cached21.paths[layers21.length]);layers21.push(null);perf21.paths++;return;
      }
      if(memo21){pen21=new Path2D();layers21.push(pen21)}
      const roundOuter=kind==='outer'&&cornerCenters.length>0;`);
  swap('ctx.fill();\n    };\n    const color=state.colorMode,sw=', 'if(memo21)ctx.fill(pen21);else ctx.fill();pen21=ctx;\n    };\n    const color=state.colorMode,sw=');
  swap('scope.surface=surfaces;\n        scope.gridAsphalt221=oldAsphalt;',`if(memo21&&!cached21){memo21.shape=shape21;memo21.layers={core,surfaces,holes,paths:layers21}}
        scope.surface=surfaces;
        scope.gridAsphalt221=oldAsphalt;`);
  swap('const k=Math.min(2.1,h*.075),p=new Path2D();','const k=Math.min(2.1,h*.075),p=new Path2D();roofs21.set(p,pts);');
  swap('const tiers=[.25,.5,.75,1,1.5,2,2.5],prefix=', 'const tiers=[.25,.5,.75,.8,.875,1,1.5,2,2.5],prefix=');
  swap('if(w+6>3072||h+6>3072||(w+6)*(h+6)*4>hwRaster.limit/2)', 'if(w+6>4096||h+6>4096||(w+6)*(h+6)*4>hwRaster.limit/2)');
  swap('if(w<1||h<1||W>3072||H>3072||bytes>q.limit/2)', 'const edge21=key.startsWith("lab205J|")?4096:3072;if(w<1||h<1||W>edge21||H>edge21||bytes>q.limit/2)');
  swap('const start=performance.now();if(measured&&start-q.prewarmLast<32)return;',`
    if(!pool21.idle&&window.requestIdleCallback&&!pool21.scheduled){
      pool21.scheduled=true;
      requestIdleCallback(deadline=>{
        pool21.scheduled=false;
        if(!lab18.running||lab18.row||!q.prewarmQueue||deadline.timeRemaining()<1)return;
        pool21.idle=deadline;
        try{lab205Prewarm(null,isNight,l,t,r,b)}finally{pool21.idle=null}
      });
    }
    const start=performance.now();if(measured&&start-q.prewarmLast<32)return;`);
  swap('const budget=Math.min(measured?1.5:5,','const budget=pool21.idle?Math.min(6,pool21.idle.timeRemaining()-1):Math.min(measured?1.5:5,');
  // Use spare event-loop slices only during the timed warm-up. Never extend it.
  swap('q.prewarmTarget=!isNight;',`
      if(!measured){
        const rev=shadowCityRevision39,run=lab18.rows;
        const prepare=()=>{
          if(lab18.rows!==run||!lab18.running||lab18.row||!q.prewarmQueue||document.hidden||
            performance.now()+8>=lab18.warmUntil||rev!==shadowCityRevision39||
            q.prewarmIndex>=q.prewarmQueue.length||buildingSpriteCache.bytes>lab203.limit*.92)return;
          const until=performance.now()+6;
          pool21.idle={timeRemaining:()=>Math.max(0,until-performance.now())};
          try{lab205Prewarm(null,isNight,l,t,r,b)}finally{pool21.idle=null}
          setTimeout(prepare,4);
        };
        setTimeout(prepare,4);
      }
      q.prewarmTarget=!isNight;`);
  swap('if(performance.now()-start+estimate>budget){perf21.deferrals++;break}',`
      if(performance.now()-start+estimate>budget){
        perf21.deferrals++;
        if(!measured&&estimate>5&&pool21.idle){
          pool21.cost.set(next.it.cell.type,estimate*.64);
          q.prewarmIndex++;continue;
        }
        break;
      }`);
  // During fixture loading reserve a slice of the existing warm-up, never gameplay.
  swap('lab18.warmUntil=t+', 'pool21.prepareUntil=t+(labFill18.done?'+(quick?1300:3200)+':0);lab18.warmUntil=t+');
  swap('pool21.frame=performance.now();pump21();',`pool21.frame=performance.now();pump21();
    if(lab18.running&&lab18.auto&&!lab18.row&&labFill18.done&&!document.hidden&&performance.now()<pool21.prepareUntil){
      const c=state.cam,dx=vw/(2*c.zoom),dy=vh/(2*c.zoom);
      lab205Prewarm(null,state.timeOfDay>=19||state.timeOfDay<6,c.x-dx,c.y-dy,c.x+dx,c.y+dy);
      if(lab205.prewarmQueue&&lab205.prewarmIndex<lab205.prewarmQueue.length){
        diag148.pending=Math.max(0,diag148.pending-1);lastTs=ts;queueLoop148();return;
      }
    }`);
  swap('q.prewarmQueue=[...near.map(it=>({it,night:!isNight}))','q.prewarmQueue=[...near.flatMap(it=>[{it,night:isNight},{it,night:!isNight}])');
  // Test exactly the same samples, last to first. Arm identities are scoped to geometry.
  swap(`let last=-.035;
        for(let t=0;t<=limit+.001;t+=.02)if(!clearBand(node,a,t,w))last=t;
        return Math.max(0,last+.024);`,`
        const cache=cached21||memo21?.layers;
        const armCache=cache?(cache.trims??=new WeakMap()):null;
        const id=w+'|'+limit;
        let values=armCache?.get(a);
        if(values?.has(id)){perf21.trimHits++;return values.get(id)}
        if(armCache&&!values){values=new Map();armCache.set(a,values)}
        const steps=steps21(limit);
        let result=0;
        for(let i=steps.length-1;i>=0;i--)if(!clearBand(node,a,steps[i],w)){result=steps[i]+.024;break}
        values?.set(id,result);return result;`);
  
  // Both arms use the same camera samples. Advance only on rendered frames.
  swap('if(elapsed>=duration)', 'if(r.renders>=Math.round(duration*.06))');
  swap('cam=state.cam,u=elapsed/1000','cam=state.cam,u=r.renders/60');
  swap('frames:q.renders','planned:lab18.auto?Math.round(lab18Phases[lab18.phase][1]*.06):null,frames:q.renders');
  swap('seconds:+sec.toFixed(2)','seconds:+sec.toFixed(5)');
  swap("quick:"+quick+",camera:camera21","arm:'"+(base?'A':'B')+"',stepsPerSecond:60,quick:"+quick+",camera:camera21");
  const sample=q.searchParams.get('sample')==='1'&&quick;
  if(sample){
    swap('duration*.06','duration*.012');
    swap('lab18Phases[lab18.phase][1]*.06','lab18Phases[lab18.phase][1]*.012');
    swap('u=r.renders/60','u=r.renders/12');
    swap('stepsPerSecond:60','stepsPerSecond:12');
  }
  swap('STABLE RASTER',base?'A · V21':'B · V22');
  swap("q.mode+' · '+q.name", "(lab18.auto?q.renders+'/'+Math.round(lab18Phases[lab18.phase][1]*"+(sample?'.012':'.06')+"):'Tay')+' · '+q.name");
  swap("assessment:lab18Assess(reason)", "assessment:lab18.auto?{status:reason==='complete'&&lab18.rows.length===5&&lab18.rows.every(r=>r.frames===r.planned&&!r.errors&&Object.keys(r.quality).every(k=>k==='0|high'))&&!lab18.errors.length?'valid':'incomplete',reason:'So sánh cặp A/B cùng cấu hình'}:lab18Assess(reason)");
  swap('framesOver50:q.intervals', 'frameMs:q.intervals,framesOver50:q.intervals');
  swap('if(q.lastRender)q.intervals.push(t-q.lastRender);','if(q.lastRender)q.intervals.push(t-q.lastRender);if(q.intervals.length)q.intervals[0]+=q.first22-q.start;');
  swap('const mark=lab18.frameStart;if(r.lastRender)', 'const mark=lab18.frameStart;r.first22??=mark;if(r.lastRender)');
  if(base)return source;
  source=source.replaceAll(/\bV21\b/g,'V22').replaceAll('perf-lab-v21','perf-lab-v22');
  swap('const samples21=',`
  // Pages are aligned to 256 world units, with adjacent chunks painted together
  // so junctions, markings and their gutters have no internal clipping seams.
  const page22={roadBudgetMiB:72,hits:0,miss:0,peak:0,static:0,slices:0,sort:0};
  function auto22(){return labFill18.done&&lab18.running&&lab18.auto&&state.tool==='select'&&MAP_SIZE===120&&!tyMode110&&!state.undergroundView}
  function plan22(spec,l,t,r,b){
    if(!auto22())return spec;
    const s=Math.ceil(state.cam.zoom*dpr*4)/4;
    if(s>1.5||s<.25)return spec;
    const x=Math.round((l+r)/512)*256,y=Math.round((t+b)/512)*256;
    let w=2*Math.ceil((r-l+384)/512)*256,h=2*Math.ceil((b-t+384)/512)*256;
    const central=cozyLight(state.timeOfDay).night<=.18&&labFill18.region?.w!==120&&s<=1&&l>=-2560&&r<=2560&&t>=768&&b<=3328;
    const p=central?{x:-2560,y:768,w:5120,h:2560,scale:1}:
      {x:x-w/2,y:y-h/2,w,h,scale:s};
    if(p.w*p.scale>5120||p.h*p.scale>4096||p.w*p.h*p.scale**2>13*1048576)return spec;
    hwZoom.preview=false;
    return {...p,local:true,page:true};
  }
  function still22(y,hh,z){
    // No time-varying pixels here: clouds and birds north of y=340.
    return auto22()&&!shore201.wet.size&&y-hh/(2*z)>350&&cozyLight(state.timeOfDay).night<=.18;
  }
  const samples21=`);
  swap('const yardSpec528=hwRoadPick(', 'const original22=hwRoadPick(');
  swap('const yardWindowChanged528=',`const yardSpec528=plan22(original22,_vLeft,_vTop,_vRight,_vBot);
    const yardWindowChanged528=`);
  swap('const _ryCap45=gfxPreset', 'const _ryCap45=spec528.page?5120:gfxPreset');
  swap('if (_ryCW > 3072 || _ryCH > 3072)', 'if (_ryCW > _ryCap45 || _ryCH > _ryCap45)');
  swap('let hwRoadTrace=null;',`if(auto22()){
      if(_ryNeedsBuild)page22.miss++;else page22.hits++;
    }
    let hwRoadTrace=null;`);
  swap('roadYardDirty = false;roadBake53++;',`roadYardDirty = false;roadBake53++;
    page22.peak=Math.max(page22.peak,4*(_ryCW*_ryCH+(spare22?spare22.cv.width*spare22.cv.height:0)+(otherYard461?otherYard461.width*otherYard461.height:0)));`);
  swap('return {...perf21,workerQueue:', 'return {page22:{...page22,groundBytes:(layer65.cv?.width||0)*(layer65.cv?.height||0)*4,contextLost:!!(ctx.isContextLost?.()||layer65.g?.isContextLost?.()||roadYardCtx?.isContextLost?.()),terrainBytes:cache444.bytes,rasterBytes:hwRaster.bytes,prewarmTiles:hwZoom.prewarmTiles,peakSliceMs:hwZoom.peakSliceMs},...perf21,workerQueue:');
  swap('!tyMode110&&Math.abs(t-h.lastT)>=interval451','!tyMode110&&!still22(pan66.y,hh,z)&&Math.abs(t-h.lastT)>=interval451');
  swap('if(dirty){const now444=',`if(!dirty)page22.static++;
      if(dirty){const now444=`);
  swap('if(ratio<.65||ratio>1.45)','if(ratio<.65||ratio>(auto22()?1.000001:1.45))');
  swap('if(!moving)return false;\n    const key=syncRevision444();','if(!moving&&!still22(cam.y,hh,cam.zoom))return false;\n    const key=syncRevision444();');
  swap('if(now-q.lastNative>500)return false;', 'if(now-q.lastNative>500&&!still22(cam.y,hh,cam.zoom))return false;');
  // Skip span stringification and allocation for moving frames, preserve source order.
  swap("if(group57!=='static21'||!span21(run57))drawSpan57",`if(group57==='static21'&&cameraMoving48()){
      for(const r of run57){blit21(r.image,r.x,r.y,r.w,r.h);perf21.draws++;scene57.blits++}
    }else if(group57!=='static21'||!span21(run57))drawSpan57`);
  swap("const _topoKey49=_tiles.map(it=>`${it.x},${it.y},${it.sz?.w||1},${it.sz?.h||1}`).join(';');",`
        const last22=topologyCache49?.key;
        const same22=last22?.length===4*_n&&_tiles.every((v,i)=>last22[4*i]===v.x&&last22[4*i+1]===v.y&&last22[4*i+2]===(v.sz?.w||1)&&last22[4*i+3]===(v.sz?.h||1));
        const _topoKey49=same22?last22:new Float64Array(_n*4);
        if(same22)page22.sort++;
        else for(let i=0;i<_n;i++){const v=_tiles[i];_topoKey49[i*4]=v.x;_topoKey49[i*4+1]=v.y;_topoKey49[i*4+2]=v.sz?.w||1;_topoKey49[i*4+3]=v.sz?.h||1}
  `);
  swap("xx+':'+yy;let arr=_bands49", "xx*65536+yy;let arr=_bands49");
  swap("Math.floor(ex/4)+':'+Math.floor(ey/4)", "Math.floor(ex/4)*65536+Math.floor(ey/4)");
  // Keep a second page across LOD / night changes. The immutable fixture is
  // the only owner. Release immediately on a dirty world or when leaving auto.
  swap('function auto22()',`
  let spare22=null;
  function drop22(){if(spare22)spare22.cv.width=0;spare22=null}
  function take22(){
    const a=spare22;
    spare22=roadYardCanvas?{cv:roadYardCanvas,m:{...roadYardMeta}}:null;
    roadYardCanvas=a?.cv||null;
    roadYardCtx=roadYardCanvas?.getContext('2d')||null;
    if(a)Object.assign(roadYardMeta,a.m);
  }
  function auto22()`);
  swap('lab18.running=false;const camera21=', 'drop22();lab18.running=false;const camera21=');
  swap('const yardWindowChanged528=',`
    const alt22=spare22?.m;
    if(roadYardDirty||!auto22())drop22();
    else if(alt22&&alt22.isNight===yardNight461&&alt22.hnLod430===hnLod430()&&
      alt22.scale>=yardSpec528.scale&&_vLeft>=alt22.ox&&_vRight<=alt22.ox+alt22.w&&
      _vTop>=alt22.oy&&_vBot<=alt22.oy+alt22.h&&
      (roadYardMeta.isNight!==yardNight461||roadYardMeta.hnLod430!==hnLod430()||
       roadYardMeta.scale<yardSpec528.scale||_vLeft<roadYardMeta.ox||_vRight>roadYardMeta.ox+roadYardMeta.w||
       _vTop<roadYardMeta.oy||_vBot>roadYardMeta.oy+roadYardMeta.h)){
        take22();page22.restores=(page22.restores||0)+1;
    }
    const yardWindowChanged528=`);
  swap('if(structural461&&hwChunkReuse',`if(auto22()&&yardSpec528.page&&roadYardCanvas&&!roadYardDirty){
        const bytes=4*(roadYardCanvas.width*roadYardCanvas.height+Math.ceil(yardSpec528.w*yardSpec528.scale)*Math.ceil(yardSpec528.h*yardSpec528.scale));
        if(bytes<=page22.roadBudgetMiB*1048576){drop22();take22()}
        else drop22();
      }
      if(structural461&&hwChunkReuse`);
  swap('const stable=!structural461&&state.colorMode','const stable=!auto22()&&!structural461&&state.colorMode');

  // Fixed world anchors inside padded ground canvas. Preserve foreground camera
  // and use CSS translation only for the surplus margin as in the game.
  swap('try{vw=ww;vh=hh;dpr=groundDpr;ctx=h.g;',`
    const ox22=cam.x,oy22=cam.y;
    if(padded&&still22(cam.y,hh,z)&&z<=.9&&Math.abs(z-lab18.base.cam.zoom)>1e-6){
      // Only the offscreen ground projection changes. Keep all source detail
      // thresholds, render at or above the requested density, leave 3px bleed.
      const edge=z<=.4?.4:z<.58?Math.max(z,.579999):z<=.70?.70:z<.78?Math.max(z,.779999):.9;
      cam.zoom=Math.min(edge,z*ww/(baseW+6),z*hh/(baseH+6),z*1.095);
    }else if(padded&&still22(cam.y-64,hh,z)&&z<=.9&&Math.abs(cam.zoom-lab18.base.cam.zoom)<1e-6){
      cam.x=Math.round(cam.x/128)*128;cam.y=Math.round(cam.y/128)*128;
    }
    try{vw=ww;vh=hh;dpr=groundDpr;ctx=h.g;`);
  swap('finally{vw=baseW;vh=baseH;dpr=oldDpr;ctx=main;', 'finally{cam.x=ox22;cam.y=oy22;cam.zoom=z;vw=baseW;vh=baseH;dpr=oldDpr;ctx=main;');
  swap('terrain53.detailZoom=z;render(t);','terrain53.detailZoom=z;h.ax22=cam.x;h.ay22=cam.y;h.projection22=cam.zoom;render(t);');
  swap('pan66.panDraws++;pan66.x=cam.x;pan66.y=cam.y;', 'pan66.panDraws++;pan66.x=h.ax22;pan66.y=h.ay22;');
  swap('const key=syncRevision444(),cam=state.cam,bytes=', 'const key=syncRevision444(),cam={x:h.ax22,y:h.ay22,zoom:h.projection22},bytes=');
  swap("const id=tier444(cam.zoom)+'|'+key.slice", "const id=[tier444(cam.zoom),cam.x,cam.y].join(',')+'|'+key.slice");
  // Exact static pages may outlive a zoom gesture. Reject stale animated frames.
  swap('if(s.key!==key||now-s.time>6000||Math.abs(t-s.anim)>6)continue;', 'if(s.key!==key||(auto22()?!still22(s.y,s.cv.height/s.dpr,s.z)&&(now-s.time>500||Math.abs(t-s.anim)>.2):now-s.time>6000||Math.abs(t-s.anim)>6))continue;');
  swap("const depth=list.map(it=>it.sy),idx=Array.from({length:n},(_,i)=>i);", "if(auto22())return list.sort((a,b)=>a.sy-b.sy);const depth=list.map(it=>it.sy),idx=Array.from({length:n},(_,i)=>i);");
  swap('const s=[.125,.25,.5,.75,1,1.5,2,2.5]', 'const s=[.125,.25,.5,.75,1,1.25,1.5,2,2.5]');
  swap('const start=performance.now(),job=q.queue;', 'page22.slices++;const start=performance.now(),job=q.queue;');
  swap('while(job.jobs.length&&performance.now()-start<3)', 'while(job.jobs.length&&performance.now()-start<1.25)');
  swap('if(t<lab18.warmUntil){Object.assign',`if(t<lab18.warmUntil){
    if(auto22()&&islandCache432?.vegetation&&dpr<=1.55&&performance.now()+5<lab18.warmUntil)
      hwZoomPrewarm({x:-1024,y:1280,w:2048,h:1536,scale:1.25,local:true});
    Object.assign`);
  // Composite a sharper static backing store while its padded area still
  // covers the entire screen. Do not stretch a lower-resolution page.
  swap('const dirty=h.reused444||roadYardDirty||h.metro194',`
    const ratio22=z/h.z22;
    const cover22=padded&&h.shown&&!h.reused444&&!roadYardDirty&&h.key&&
      ratio22<=1&&ratio22>.8&&h.stamp22===stamp444()&&
      still22(pan66.y,hh,h.z22)&&h.ref===state.terrain&&h.grid===state.grid&&
      h.metro194===state.metro187&&h.topo194===cache187&&
      Math.abs(dx)+vw/2+2<ww*ratio22/2&&Math.abs(dy)+vh/2+2<hh*ratio22/2;
    if(cover22&&ratio22!==1)page22.scaled=(page22.scaled||0)+1;
    const dirty=!cover22&&(h.reused444||roadYardDirty||h.metro194`);
  swap('>=interval451)||!Number.isFinite(h.lastT);','>=interval451)||!Number.isFinite(h.lastT));');
  swap('h.key=layerKey65(padded);h.ref=', 'h.key=layerKey65(padded);h.stamp22=stamp444();h.z22=h.projection22;h.ref=');
  swap("if(cv.style.transform!==tr)cv.style.transform=tr;", "const scale22=h.reused444?1:z/(h.z22||z);const tr22=scale22!==1?tr+' scale('+scale22+')':tr;if(cv.style.transform!==tr22)cv.style.transform=tr22;");

  // Road atlas already includes the entire painter. Only the backing canvas
  // plus a filtering gutter needs coverage, not the foreground culling margin.
  const start22=source.indexOf('const yardSpec528=plan22('),end22=source.indexOf('const structural461=',start22);
  if(start22<0||end22<start22)throw Error('road coverage hook');
  const block22=source.slice(start22,end22);
  swap(block22,`const pad22=auto22()?1:0,L22=_vLeft+112*pad22,R22=_vRight-112*pad22,T22=_vTop+192*pad22,B22=_vBot-92*pad22;
  `+block22.replaceAll('_vLeft','L22').replaceAll('_vTop','T22').replaceAll('_vRight','R22').replaceAll('_vBot','B22'));
  // Preserve the camera-independent paths, composite large junctions once
  // into the same road page. Record these separately from raster hits.
  swap('if(gate===\'normal\'&&lab205Junction(g,cells,get,night,scope,key))return;',`
    if(gate==='normal'&&auto22()&&cells.length){
      const d=g.getTransform().a;
      const bounds=lab205JunctionBounds(cells,d,ISO_HW,ISO_HH,Math.max(Math.abs(ROAD_Z),Math.abs(SIDEWALK_ELEV)));
      if((bounds.w+6)*(bounds.h+6)*4>hwRaster.limit/2||bounds.w+6>4096||bounds.h+6>4096){
        page22.combined=(page22.combined||0)+1;
        return diagPaint204(g,cells,get,night);
      }
    }
    if(gate==='normal'&&lab205Junction(g,cells,get,night,scope,key))return;`);
  swap('const tiers=[.25,.5,.75,.8,.875,1,1.5,2,2.5]', 'const tiers=[.25,.5,.75,.8,.875,1,1.25,1.5,2,2.5]');


  // V23.1: exact V22 control, candidate changes only road-page memory and
  // synchronous bedding cache admissions. Do not mutate production/save.
  if(base23){
    swap("version:'22',arm:'B'", "version:'22',arm:'A'");
    return source;
  }
  swap("version:'22',arm:'B'", "version:'23.1',arm:'B'");
  source=source.replaceAll(/\bV22\b/g,'V23.1').replaceAll('perf-lab-v22','perf-lab-v23.1');
  swap('const page22={roadBudgetMiB:72,hits:0,miss:0,peak:0,static:0,slices:0,sort:0};',
    'const page22={roadBudgetMiB:64,hits:0,miss:0,peak:0,static:0,slices:0,sort:0};const perf231={pages:0,pageFallbacks:0,peakPlannedBytes:0,bedDirect:0,bedCached:0,bedDirectMs:0,bedPeakMs:0};');
  // Keep world alignment and native requested density. Replace 50 MiB
  // central page with local pages, each <= 28 MiB; two fit the 64 MiB cap.
  swap("const central=cozyLight(state.timeOfDay).night<=.18&&labFill18.region?.w!==120&&s<=1&&l>=-2560&&r<=2560&&t>=768&&b<=3328;", "const central=false;");
  swap('if(p.w*p.scale>5120||p.h*p.scale>4096||p.w*p.h*p.scale**2>13*1048576)return spec;', 
    'const bytes=4*Math.ceil(p.w*p.scale)*Math.ceil(p.h*p.scale);if(p.w*p.scale>4096||p.h*p.scale>4096||bytes>28*1048576){perf231.pageFallbacks++;return spec;}perf231.pages++;perf231.peakPlannedBytes=Math.max(perf231.peakPlannedBytes,bytes);');
  // During a measured road bake, use existing tiles, and use the original
  // clipped direct painter on cache misses rather than allocate/evict dozens
  // of GPU canvases in a single frame. Warm-up retains V22 raster admission.
  swap('const e=hwRasterGet(key,v,x,y,k,k,t=>natural433.bedding(t,sub));',
    'const live231=auto22()&&!!lab18.row;const had231=live231&&hwRaster.entries.has(key);const t231=live231?performance.now():0;const e=live231&&!had231?null:hwRasterGet(key,v,x,y,k,k,t=>natural433.bedding(t,sub));if(live231){if(e)perf231.bedCached++;else perf231.bedDirect++;}');
  swap('if(v.projection){hwZoomDirectBedding(g,v,x,y,k,sub);continue;}',
    'if(v.projection){hwZoomDirectBedding(g,v,x,y,k,sub);if(live231){const ms=performance.now()-t231;perf231.bedDirectMs+=ms;perf231.bedPeakMs=Math.max(perf231.bedPeakMs,ms);}continue;}');
  swap('return {page22:{...page22,', 'return {perf231:{...perf231},page22:{...page22,');


  // V23.2: V23.1 is the matched A control.
  if(base232){swap("version:'23.1',arm:'B'","version:'23.1',arm:'A'");return source;}
  swap("version:'23.1',arm:'B'","version:'23.2',arm:'B'");
  source=source.replaceAll(/\bV23\.1\b/g,'V23.2').replaceAll('perf-lab-v23.1','perf-lab-v23.2');
  swap('const central=false;', 'const central=cozyLight(state.timeOfDay).night<=.18&&labFill18.region?.w!==120&&s<=1&&l>=-2048&&r<=2048&&t>=768&&b<=3328;');
  swap('{x:-2560,y:768,w:5120,h:2560,scale:1}', '{x:-2048,y:768,w:4096,h:2560,scale:1}');
  swap('bytes>28*1048576','bytes>(central?40:28)*1048576');
  // Wide day page + local alternate; keep total retained page budget at 72 MiB.
  swap('roadBudgetMiB:64','roadBudgetMiB:72');
  swap('const perf231={pages:', 'const perf232={alertFrames:0,alerts:0,signalChecks:0,fullSignalChecks:0,spanKeys:0};const perf231={pages:');
  swap('return {perf231:{...perf231},', 'return {perf232:{...perf232},perf231:{...perf231},');
  swap('function collectAlert57(', 'const alertBins232='+alertIndex232.toString()+';\n  function collectAlert57(');
  swap('for (let ai = 0; ai < _pendingAlerts.length; ai++) {', 'const bins232=auto22()?alertBins232(_visibleSignalProps):null;if(bins232){perf232.alertFrames++;perf232.alerts+=_pendingAlerts.length;perf232.fullSignalChecks+=_pendingAlerts.length*_visibleSignalProps.length;}\n      for (let ai = 0; ai < _pendingAlerts.length; ai++) {');
  swap('for(let si=0;si<_visibleSignalProps.length;si++){\n          const sig=_visibleSignalProps[si];', 'const candidates232=bins232?(bins232.get(Math.floor(ax/32))||[]):_visibleSignalProps;\n        for(let si=0;si<candidates232.length;si++){\n          if(bins232)perf232.signalChecks++;const sig=candidates232[si];');
  // Same span identity and depth order, without temporary flatMap arrays.
  swap("const key=[m.a,m.d,m.e-x,m.f-y,ctx.imageSmoothingEnabled,ctx.imageSmoothingQuality,...run.flatMap(u=>[spriteId57(u.image),u.x,u.y,u.w,u.h])].join('|');",
    "let key=[m.a,m.d,m.e-x,m.f-y,ctx.imageSmoothingEnabled,ctx.imageSmoothingQuality].join('|');for(const u of run)key+='|'+spriteId57(u.image)+'|'+u.x+'|'+u.y+'|'+u.w+'|'+u.h;perf232.spanKeys++;");


  // Both arms use narrow V23.1 road pages and the same V23.2 alert index.
  swap('const central=cozyLight(state.timeOfDay).night<=.18&&labFill18.region?.w!==120&&s<=1&&l>=-2048&&r<=2048&&t>=768&&b<=3328;', 'const central=false;');
  swap('bytes>(central?40:28)*1048576','bytes>28*1048576');
  swap('roadBudgetMiB:72','roadBudgetMiB:64');
  swap("version:'23.2',arm:'B'", "version:'webgl-1',arm:'"+(glBase?'A':'B')+"',renderer:'"+(glBase?'canvas2d':'webgl2-hybrid')+"'");
  source=source.replaceAll(/\bV23\.2\b/g,'WebGL V1').replaceAll('perf-lab-v23.2','perf-lab-webgl-v1');
  swap('const perf232={alertFrames:', 'const gpuEnabled1='+(!glBase)+';\n'+gpuRuntime1.toString().slice(gpuRuntime1.toString().indexOf('{')+1,-1)+'\nconst perf232={alertFrames:');
  swap('return {perf232:{...perf232},', 'return {gpu1:{...gpu1},perf232:{...perf232},');
  if(glBase)return source;
  // Contiguous static sprites only; all vector barriers still flush immediately.
  const originalFlush1=source.slice(source.indexOf("if(group57==='static21'&&cameraMoving48()){"),source.indexOf(";add56(group57,p,k148/run57.length)"));
  if(!originalFlush1.startsWith("if(group57==='static21'"))throw Error('static flush hook');
  swap(originalFlush1, "if(group57==='static21'&&glEligible1()){if(!glBatch1(run57,'static')){for(let i=0;i<run57.length;i+=6){const part=run57.slice(i,i+6);if(cameraMoving48()){for(const r of part){blit21(r.image,r.x,r.y,r.w,r.h);perf21.draws++;scene57.blits++}}else if(!span21(part))drawSpan57(part,false);}}else{perf21.draws++;scene57.blits++;}}else "+originalFlush1);
  if(source.split('run57.length>=6').length!==3)throw Error('static run count');
  source=source.replaceAll('run57.length>=6',"run57.length>=(group57==='static21'&&glEligible1()?64:6)");
  // Contact shadows are already an independent ordered layer.
  swap('ctx.save();ctx.globalAlpha=treePlacementMode171()?.30:.86;', 'ctx.save();ctx.globalAlpha=treePlacementMode171()?.30:.86;const shadows1=glEligible1()?[]:null;');
  swap('ctx.drawImage(render._contactGlow,p.x-w/2,p.y-h/2,w,h);','if(shadows1)shadows1.push({image:render._contactGlow,x:p.x-w/2,y:p.y-h/2,w,h,alpha:ctx.globalAlpha});else ctx.drawImage(render._contactGlow,p.x-w/2,p.y-h/2,w,h);');
  swap("      ctx.restore();\n    }\n    add56('contact',contact148);","      if(shadows1)glFlush1(shadows1,'shadow');ctx.restore();\n    }\n    add56('contact',contact148);");
  // Alert alpha and original order retained; cut strokes are ordering barriers.
  swap('const bins232=auto22()?alertBins232(_visibleSignalProps):null;', 'const alerts1=glEligible1()?[]:null;const bins232=auto22()?alertBins232(_visibleSignalProps):null;');
  swap("const alert115=alertSprite47(al.icon);ctx.drawImage(tyMode110?tyTintSprite111(alert115,al.cut106?'red':'gray'):alert115,ax-6,by-6,12,12);","const alert115=alertSprite47(al.icon),img1=tyMode110?tyTintSprite111(alert115,al.cut106?'red':'gray'):alert115;if(alerts1&&!al.cut106)alerts1.push({image:img1,x:ax-6,y:by-6,w:12,h:12,alpha:blink});else{if(alerts1)glFlush1(alerts1,'alert');ctx.globalAlpha=blink;ctx.drawImage(img1,ax-6,by-6,12,12);}");
  swap("      ctx.restore();\n    }\n\n    add56('alerts',alert57);","      if(alerts1)glFlush1(alerts1,'alert');ctx.restore();\n    }\n\n    add56('alerts',alert57);");

  return source;
}

function summarizeV2(report){
  const direct=report.arm==='C',canvas=report.arm==='A';
  const key=direct?'gpu2':'gpu1';
  let calls=0,fallbacks=0,uploads=0,bytes=0;
  for(const r of report.rows){
    r.gpuMs=r.gpuMs.length?r.gpuMs.slice():"N/A";
    const a=r.begin[key],b=r.end[key];
    const diff=k=>b[k]-a[k];
    const dc=diff(direct?'drawCalls':'batches'),fb=diff('fallbacks'),up=diff('uploads');
    const estimate=direct?b.estimatedBytes:b.atlasBytes;
    r.gl={drawCalls:dc,fallbacks:fb,textureUploads:up,estimatedBytes:estimate,composites:diff('composites'),
      gpuSamples:Array.isArray(r.gpuMs)?r.gpuMs.length:0};
    calls+=dc;fallbacks+=fb;uploads+=up;bytes=Math.max(bytes,estimate);
  }
  report.summary={...stats22(report),glDrawCalls:calls,fallbacks,textureUploads:uploads,estimatedGLBytes:bytes,
    gpuTimer:report.rows.some(r=>r.gl.gpuSamples)?'EXT_disjoint_timer_query_webgl2':'N/A'};
  const end=report.rows.at(-1)?.end[key];
  if(report.runtimeErrors.length||(!canvas&&(!calls||end?.status==='fallback'||end?.contextLost))||
     (direct&&(fallbacks||calls<report.summary.frames||end?.errors.length))){
    report.assessment={status:'invalid',reason:report.runtimeErrors[0]||end?.errors?.[0]||end?.reason||'Thiếu khung WebGL hoặc có fallback'};
  }
}
// All figures are cumulative; phase deltas exclude warm-up.
function timerV2(g) {
  const ext=g.getExtension('EXT_disjoint_timer_query_webgl2'), pending=[];
  let active=false;
  return {
    start(){
      if(!ext||active||g.isContextLost())return;
      const disjoint=g.getParameter(ext.GPU_DISJOINT_EXT);
      while(pending.length&&(disjoint||g.getQueryParameter(pending[0].q,g.QUERY_RESULT_AVAILABLE))){
        const {q,row}=pending.shift();
        if(!disjoint&&row)row.times.push(g.getQueryParameter(q,g.QUERY_RESULT)/1e6);
        g.deleteQuery(q);
      }
      if(disjoint||pending.length>=8||!lab18.row)return;
      const q=g.createQuery();if(!q)return;
      g.beginQuery(ext.TIME_ELAPSED_EXT,q);active=true;
      pending.push({q,row:lab18.row});
    },
    end(){if(active){g.endQuery(ext.TIME_ELAPSED_EXT);active=false}}
  };
}
function directV2(){
  const main=ctx,cv=document.createElement('canvas'),K=2048,N=6,STRIDE=12;
  cv.id='world-v2';cv.style.cssText='position:absolute;pointer-events:none;display:none;z-index:1';
  canvas.before(cv);
  const stats={status:'waiting',drawCalls:0,instances:0,uploads:0,uploadBytes:0,staticUploads:0,spriteMisses:0,staticBytes:0,vectorBytes:0,groundBytes:0,groundUploadMs:0,atlasMs:0,vectorUploadMs:0,
    groundUploads:0,vectorUploads:0,bufferBytes:0,culled:0,evictions:0,fallbacks:0,
    composites:0,contextLost:0,restores:0,errors:[],estimatedBytes:0};
  const g=cv.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:true});
  let ready=false,active=false,failed=false,timer,atlas,ground,camLoc,sizeLoc,groundKey='',gw=0,gh=0;
  let slots,pages,frame=0,n=0,first,last,full=true,world,transform;
  const data=new Float32Array(STRIDE*32768);
  const surface=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')};
  const bands=[surface(512,256),surface(K,256),surface(K,512)],large=surface(1,1),ink=surface(K,K);
  const queued=[];
  function band(w,h){
    for(const ctx of bands)if(w<=ctx.canvas.width&&h<=ctx.canvas.height)return ctx;
    if(large.canvas.width<w)large.canvas.width=w;
    if(large.canvas.height<h)large.canvas.height=h;
    return large;
  }
  let ix,iy,line,used;
  function hide(){
    active=false;cv.style.display='none';canvas.style.visibility='';
    if(layer65.cv)layer65.cv.style.visibility='';
  }
  function fail(e){
    queued.length=0;hide();failed=true;stats.status='fallback';
    stats.errors.push(String(e?.message||e).slice(0,180));
  }
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();stats.contextLost++;ready=false;fail('context lost')});
  cv.addEventListener('webglcontextrestored',()=>{failed=false;ready=false;stats.restores++;stats.status='restoring';wake313()});
  function init(){
    if(!g)throw Error('WebGL2 unavailable');
    const p=g.createProgram();
    function shader(type,source){
      const s=g.createShader(type);g.shaderSource(s,source);g.compileShader(s);
      if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
      g.attachShader(p,s);g.deleteShader(s);
    }
    shader(g.VERTEX_SHADER,`#version 300 es
    precision highp float;
    layout(location=0) in vec4 rect;
    layout(location=1) in vec4 uv;
    layout(location=2) in vec4 info;
    uniform vec4 camera;
    uniform vec2 size;
    out vec2 coord;
    flat out vec2 layer;
    void main(){
      vec2 unit=vec2(gl_VertexID&1,gl_VertexID>>1);
      vec2 pos=rect.xy+unit*rect.zw;
      if(info.z>0.5)pos=pos*camera.xy+camera.zw;
      gl_Position=vec4(pos/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
      coord=uv.xy+unit*uv.zw;layer=info.xy;
    }`);
    shader(g.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    uniform highp sampler2D tex0,tex1,tex2,tex3,tex4,tex5,tex6;
    uniform highp sampler2D terrain;
    in vec2 coord;
    flat in vec2 layer;
    out vec4 color;
    void main(){
      vec4 c;
      if(layer.x<0.)c=texture(terrain,coord);
      else if(layer.x<.5)c=texture(tex0,coord);
      else if(layer.x<1.5)c=texture(tex1,coord);
      else if(layer.x<2.5)c=texture(tex2,coord);
      else if(layer.x<3.5)c=texture(tex3,coord);
      else if(layer.x<4.5)c=texture(tex4,coord);
      else if(layer.x<5.5)c=texture(tex5,coord);
      else c=texture(tex6,coord);
      color=c*layer.y;
    }`);
    g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
    g.useProgram(p);camLoc=g.getUniformLocation(p,'camera');sizeLoc=g.getUniformLocation(p,'size');
    g.uniform1i(g.getUniformLocation(p,'terrain'),7);
    g.bindVertexArray(g.createVertexArray());g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER,data.byteLength,g.DYNAMIC_DRAW);
    for(let i=0;i<3;i++){
      g.enableVertexAttribArray(i);g.vertexAttribPointer(i,4,g.FLOAT,false,STRIDE*4,i*16);g.vertexAttribDivisor(i,1);
    }
    function texture(unit,target){
      const t=g.createTexture();g.activeTexture(g.TEXTURE0+unit);g.bindTexture(target,t);
      for(const k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(target,k,g.LINEAR);
      for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(target,k,g.CLAMP_TO_EDGE);
      return t;
    }
    atlas=[];
    for(let i=0;i<=N;i++){
      atlas.push(texture(i,g.TEXTURE_2D));
      g.texStorage2D(g.TEXTURE_2D,1,g.RGBA8,K,K);
      g.uniform1i(g.getUniformLocation(p,'tex'+i),i);
    }
    ground=texture(7,g.TEXTURE_2D);groundKey='';gw=gh=0;
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    g.disable(g.DEPTH_TEST);g.depthMask(false);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
    if(g.getError()!==g.NO_ERROR)throw Error('atlas allocation failed');
    pages=Array.from({length:N},(_,i)=>({i,rev:0,age:-1,y:0,rows:[],entries:[]}));
    slots=new WeakMap();full=true;timer=timerV2(g);ready=true;stats.status='webgl2';
  }
  function room(w,h){
    let best,score=Infinity;
    for(const p of pages){
      for(const row of p.rows)if(row.x+w<=K&&row.h>=h&&row.h-h<score){
        best={p,row};score=row.h-h;
      }
    }
    if(best&&score<=16)return best;
    let p=pages.find(v=>v.y+h<=K);
    if(!p&&best)return best;
    if(!p){
      // Recycle cold rectangles first, including inside a partially live page.
      let victim=null,cost=Infinity;
      for(const page of pages)for(const entry of page.entries){
        if(entry.age===frame||entry.capW<w||entry.capH<h)continue;
        const loss=entry.capW*entry.capH-w*h+(entry.age===frame-1?K*K:0);
        if(loss<cost){victim=entry;cost=loss}
      }
      if(victim){
        victim.rev=-1;stats.evictions++;
        return {p:victim.p,reuse:victim};
      }
      p=pages.reduce((a,b)=>a.age<b.age?a:b);
      // Preserve paint order before overwriting a live slot.
      if(p.age===frame){submit();for(const page of pages)page.age=-1}
      p.entries.length=0;
      p.y=0;p.rows.length=0;p.rev++;stats.evictions++;
    }
    const row={x:0,y:p.y,h};p.rows.push(row);p.y+=h;return {p,row};
  }
  function slot(img){
    const w=img.width,h=img.height,W=w+4,H=h+4;
    const key=img===_shadowCanvas?rainShadowKey39:img===_contactCanvas415?contactKey461:'';
    let e=slots.get(img);
    if(e&&e.rev===e.p.rev&&e.w===w&&e.h===h){
      e.age=e.p.age=frame;if(e.key===key)return e;
    }else{
      if(W>K||H>K)throw Error('oversize sprite '+w+'×'+h);
      const {p,row,reuse}=room(W,H);p.age=frame;
      if(reuse){
        e={...reuse,w,h,age:frame,rev:p.rev};p.entries[e.index]=e;
      }else{
        e={p,x:row.x+2,y:row.y+2,w,h,rev:p.rev,capW:W,capH:H,index:p.entries.length,age:frame};
        p.entries.push(e);row.x+=W;
      }
      slots.set(img,e);
    }
    e.key=key;
    e.source=img;queued.push(e);stats.spriteMisses++;return e;
  }
  // Group only adjacent, newly assigned rectangles on one shelf. No
  // self-copy of a large canvas and no 3D upload from a DOM surface.
  function uploadSprites(){
    if(!queued.length)return;
    const start=performance.now();
    queued.sort((a,b)=>a.p.i-b.p.i||a.y-b.y||a.x-b.x);
    for(let i=0;i<queued.length;){
      const a=queued[i],left=a.x-2,top=a.y-2;
      let w=a.w+4,h=a.h+4,j=i+1;
      while(j<queued.length){
        const b=queued[j];
        if(b.p!==a.p||b.y!==a.y||b.x-2!==left+w)break;
        w+=b.w+4;h=Math.max(h,b.h+4);j++;
      }
      const pad=band(w,h);
      pad.imageSmoothingEnabled=false;pad.clearRect(0,0,w,h);
      for(;i<j;i++){
        const e=queued[i],img=e.source,x=e.x-left,W=e.w,H=e.h;
        pad.drawImage(img,x,2);
        pad.drawImage(img,0,0,W,1,x,0,W,2);
        pad.drawImage(img,0,H-1,W,1,x,H+2,W,2);
        for(let side=0;side<2;side++){
          const u=side?W-1:0,v=side?x+W:x-2;
          pad.drawImage(img,u,0,1,H,v,2,2,H);
          pad.drawImage(img,u,0,1,1,v,0,2,2);
          pad.drawImage(img,u,H-1,1,1,v,H+2,2,2);
        }
        e.source=null;
      }
      upload(pad.canvas,left,top,a.p.i,w,h);
      stats.staticUploads++;stats.staticBytes+=4*w*h;
    }
    queued.length=0;stats.atlasMs+=performance.now()-start;
  }
  function upload(src,x,y,z,w,h){
    g.activeTexture(g.TEXTURE0+z);
    g.texSubImage2D(g.TEXTURE_2D,0,x,y,w,h,g.RGBA,g.UNSIGNED_BYTE,src);
    stats.uploads++;stats.uploadBytes+=4*w*h;
  }
  function put(x,y,w,h,u,v,du,dv,page,a,local){
    if(n>=data.length)throw Error('instance capacity');
    const i=n;n+=STRIDE;
    if(data[i]===Math.fround(x)&&data[i+1]===Math.fround(y)&&data[i+2]===Math.fround(w)&&data[i+3]===Math.fround(h)&&
       data[i+4]===Math.fround(u)&&data[i+5]===Math.fround(v)&&data[i+6]===Math.fround(du)&&data[i+7]===Math.fround(dv)&&
       data[i+8]===page&&data[i+9]===Math.fround(a)&&data[i+10]===local)return;
    first=Math.min(i,first);last=n;
    data[i]=x;data[i+1]=y;data[i+2]=w;data[i+3]=h;data[i+4]=u;data[i+5]=v;
    data[i+6]=du;data[i+7]=dv;data[i+8]=page;data[i+9]=a;data[i+10]=local;
  }
  function begin(h,dx,dy,ww,hh,dirty){
    if(failed||!auto22())return;
    if(!ready)init();
    if(cv.width!==canvas.width||cv.height!==canvas.height){cv.width=canvas.width;cv.height=canvas.height}
    cv.style.left=canvas.offsetLeft+'px';cv.style.top=canvas.offsetTop+'px';
    cv.style.width=canvas.offsetWidth+'px';cv.style.height=canvas.offsetHeight+'px';
    const w=h.cv.width,b=h.cv.height;
    stats.estimatedBytes=K*K*4*(N+1)+data.byteLength+4*w*b+8*cv.width*cv.height;
    if(stats.estimatedBytes>144*1048576)throw Error('144 MiB budget');
    timer.start();g.clear(g.COLOR_BUFFER_BIT);frame++;n=last=ix=iy=line=used=0;first=data.length;
    
    if(dirty||gw!==w||gh!==b||!groundKey){
      const groundStart=performance.now();g.activeTexture(g.TEXTURE7);
      if(gw!==w||gh!==b){
        g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,h.cv);gw=w;gh=b;
      }else g.texSubImage2D(g.TEXTURE_2D,0,0,0,g.RGBA,g.UNSIGNED_BYTE,h.cv);
      stats.groundUploadMs+=performance.now()-groundStart;stats.groundBytes+=4*w*b;stats.groundUploads++;stats.uploads++;stats.uploadBytes+=4*w*b;groundKey=true;
      if(g.getError()!==g.NO_ERROR)throw Error('ground upload failed');
    }
    g.activeTexture(g.TEXTURE0);
    const sx=cv.width/vw,sy=cv.height/vh,z=state.cam.zoom*dpr;
    put(dx*sx,dy*sy,ww*sx,hh*sy,0,0,1,1,-1,1,0);
    world={a:z,d:z,e:dpr*vw/2-z*state.cam.x,f:dpr*vh/2-z*state.cam.y};
    active=true;transform=null;resetBounds();pending=false;clipDepth=-1;
  }
  // Vector painters retain native antialiasing. Pack their transparent dirty
  // rectangles in paint order, then upload one strip, never read back GL.
  let l,t,r,b,pending,clipDepth;
  function resetBounds(){l=t=Infinity;r=b=-Infinity}
  function matrix(){return transform||(transform=main.getTransform())}
  function point(x,y){
    const m=matrix(),X=m.a*x+m.c*y+m.e,Y=m.b*x+m.d*y+m.f;
    l=Math.min(l,X);r=Math.max(r,X);t=Math.min(t,Y);b=Math.max(b,Y);
  }
  function all(){l=t=0;r=cv.width;b=cv.height}
  const clear=main.clearRect.bind(main),native=main.drawImage.bind(main);
  function flush(){
    if(!pending)return;
    pending=false;
    const x=Math.max(0,Math.floor(l)-4),y=Math.max(0,Math.floor(t)-4);
    const w=Math.min(cv.width,Math.ceil(r)+4)-x,h=Math.min(cv.height,Math.ceil(b)+4)-y;
    resetBounds();if(w<=0||h<=0)return;
    if(ix+w+4>K){ix=0;iy+=line;line=0}
    if(w+4>K||h+4>K)throw Error('oversize vector');if(iy+h+4>K)submit();
    ink.clearRect(ix,iy,w+4,h+4);
    ink.drawImage(canvas,x,y,w,h,ix+2,iy+2,w,h);
    main.save();main.resetTransform();clear(x,y,w,h);main.restore();
    put(x,y,w,h,(ix+2)/K,(iy+2)/K,w/K,h/K,N,1,0);
    ix+=w+4;line=Math.max(line,h+4);used=Math.max(used,ix);
  }
  for(const name of ['setTransform','resetTransform','translate','rotate','scale','transform','restore','clip',
    'moveTo','lineTo','quadraticCurveTo','bezierCurveTo','rect','arc','ellipse','fill','stroke','strokeRect','fillRect','fillText','strokeText']){
    const original=main[name].bind(main);
    main[name]=function(...a){
      if(active){
        switch(name){
          case 'restore':if(canvasDepth46===clipDepth)clipDepth=-1;transform=null;break;
          case 'clip':if(clipDepth<0)clipDepth=canvasDepth46;break;
          case 'moveTo':case 'lineTo':case 'quadraticCurveTo':case 'bezierCurveTo':
            for(let i=0;i<a.length;i+=2)point(a[i],a[i+1]);break;
          case 'rect':case 'fillRect':case 'strokeRect':
            point(a[0],a[1]);point(a[0]+a[2],a[1]+a[3]);if(name!=='rect')pending=true;break;
          case 'arc':case 'ellipse':{
            const d=Math.max(a[2],name==='arc'?0:a[3]);
            point(a[0]-d,a[1]-d);point(a[0]+d,a[1]+d);break;
          }
          case 'stroke':case 'fill':case 'fillText':case 'strokeText':
            pending=true;if(a[0] instanceof Path2D||!Number.isFinite(l)||name.endsWith('Text'))all();break;
          default:transform=null;
        }
      }
      return original(...a);
    };
  }
  main.drawImage=function(img,x,y,w,h,X,Y,W,H){
    if(!active)return native(...arguments);
    const m=matrix(),sw=img.width,sh=img.height;
    let u=0,v=0,du=sw,dv=sh;
    if(arguments.length===9){u=x;v=y;du=w;dv=h;x=X;y=Y;w=W;h=H}
    if(arguments.length===3){w=sw;h=sh}
    if(clipDepth>=0||m.b||m.c||main.globalCompositeOperation!=='source-over'){
      if(m.b||m.c)all();else{point(x,y);point(x+w,y+h)}
      pending=true;return native(...arguments);
    }
    const left=m.a*x+m.e,top=m.d*y+m.f,width=m.a*w,height=m.d*h;
    if(left>=cv.width||top>=cv.height||left+width<=0||top+height<=0){stats.culled++;return}
    flush();
    const s=slot(img),local=Math.abs(m.a-world.a)<1e-6&&Math.abs(m.d-world.d)<1e-6;
    if(local){
      x+=(m.e-world.e)/world.a;y+=(m.f-world.f)/world.d;
    }else{x=left;y=top;w=width;h=height}
    put(x,y,w,h,(s.x+u)/K,(s.y+v)/K,du/K,dv/K,s.p.i,main.globalAlpha,+local);
  };
  function submit(){
    if(!n)return;
    uploadSprites();
    if(used){
      const started=performance.now(),h=iy+line;
      const small=band(used,h);
      small.clearRect(0,0,used,h);small.drawImage(ink.canvas,0,0,used,h,0,0,used,h);
      upload(small.canvas,0,0,N,used,h);stats.vectorUploads++;
      stats.vectorBytes+=4*used*h;stats.vectorUploadMs+=performance.now()-started;
    }
    g.viewport(0,0,cv.width,cv.height);
    g.uniform2f(sizeLoc,cv.width,cv.height);g.uniform4f(camLoc,world.a,world.d,world.e,world.f);
    if(full){first=0;last=n;full=false}
    if(last>first){g.bufferSubData(g.ARRAY_BUFFER,first*4,data,first,last-first);stats.bufferBytes+=4*(last-first)}
    g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,n/STRIDE);stats.drawCalls++;stats.instances+=n/STRIDE;
    if(frame<=2&&g.getError()!==g.NO_ERROR)throw Error('GL upload/draw failed');
    n=last=ix=iy=line=used=0;first=data.length;
  }
  function end(){
    flush();submit();
    active=false;cv.style.display='block';canvas.style.visibility='hidden';layer65.cv.style.visibility='hidden';
  }
  const planter=surface(40,24);planter.scale(4,4);planter.translate(5,3);
  return {stats,planter,grade(g){flush();ink.fillStyle=g.fillStyle;ink.fillRect(0,0,2,2);used=Math.max(used,2);line=Math.max(line,2);put(0,0,cv.width,cv.height,1/K,1/K,0,0,N,g.globalAlpha,0)},get active(){return active},
    draw(h,x,y,w,b,dirty,t){
      try{
        begin(h,x,y,w,b,dirty);
        if(active){render(t);end();return}
      }catch(e){fail(e)}
      finally{timer?.end()}
      hide();if(auto22())stats.fallbacks++;render(t);
    },invalidate(){transform=null;if(canvasDepth46<clipDepth)clipDepth=-1},hide};
}
function patchV2(raw,pairs,q){
  const arm=q.searchParams.get('arm')||'C',direct=arm==='C',hybrid=arm==='B';
  if(!['A','B','C'].includes(arm))throw Error('arm');
  const u=new URL(q);u.searchParams.set('baseline',+!hybrid);
  let s=patch22(raw,pairs,u);
  function sub(a,b){
    const i=s.indexOf(a);
    if(i<0||i!==s.lastIndexOf(a))throw Error('V2 hook '+a.slice(0,55));
    s=s.slice(0,i)+b+s.slice(i+a.length);
  }
  sub("title.textContent='PERF LAB WebGL V1 · CITY STRESS · B · WebGL V1'", "title.textContent='"+({A:'Canvas V23.1',B:'WebGL hybrid V1',C:'WebGL trực tiếp V2.1'})[arm]+" · High'");
  const fixture=q.searchParams.get('bridge')==='1';
  sub('const blit21=',timerV2.toString()+'\nlet timer1;\n'+(direct?directV2.toString()+'\nconst v2=directV2();\n':'')+'const blit21=');
  sub('lab18.row={mode:', 'lab18.row={times:[],mode:');
  sub('seconds:+sec.toFixed(5)',"gpuMs:q.times,cpuMs:q.cpu,seconds:+sec.toFixed(5)");
  sub("version:'webgl-1',arm:'"+(hybrid?'B':'A')+"'", "version:'webgl-2.1',seed:532,bridge:"+fixture+",arm:'"+arm+"'");
  sub('order:lab18.auto?lab18Order:null',"order:lab18.auto?['"+arm+"']:null");
  sub("renderer:'"+(hybrid?'webgl2-hybrid':'canvas2d')+"'","renderer:'"+(direct?'webgl2-direct':hybrid?'WebGL hybrid':'Canvas V23.1 + alerts V23.2')+"'");
  sub('const rawDt = Math.min(', 'const rawDt = lab18.running&&lab18.auto?(lab18.row?1/60:0):Math.min(');
  sub('const _shouldRender = sliderFrame311','const _shouldRender = (lab18.running&&lab18.auto)||sliderFrame311');
  sub('lab18.base=auto?', 'if(auto){animTime=0;state.timeOfDay=12;layer65.enabled=true;state.weather="sunny";}lab18.base=auto?');
  sub('syncEntities(simDt > 0 ? simDt : rawDt * 0.15);',`if(!lab18.running||!lab18.auto||lab18.row){
    if(lab18.running&&lab18.auto)window.labSeed(532+lab18.phase*100000+lab18.row.renders);
    syncEntities(simDt > 0 ? simDt : rawDt * 0.15);
  }`);
  sub('if(auto){animTime=0;',`if(auto){
    citizens=[];vehicles=[];window.labSeed(532);state.timeOfDay=12;state.weather='sunny';syncEntities(0);
    let hash=2166136261;
    for(let y=0;y<MAP_SIZE;y++)for(let x=0;x<MAP_SIZE;x++){
      const c=state.grid[y][x];if(!c?.type)continue;
      const token=[x,y,c.type,c.seed,c.variant,c.rot,c.color].join(',');
      for(let i=0;i<token.length;i++)hash=Math.imul(hash^token.charCodeAt(i),16777619);
    }
    lab18.scene={hash:hash>>>0,citizens:citizens.length,vehicles:vehicles.length,lanes:state.lanes237.length};
    animTime=0;`);
  sub('seed:532,bridge:', 'scene:lab18.scene,simulationStep:1/60,seed:532,bridge:');
  sub('q.phase=\'roads\';q.cursor=0;',`q.phase='roads';q.cursor=0;
    if(${fixture}){state.lanes237=lanes237.normalize([
      {from:[54,60],to:[66,60],h0:1,h1:1,roadClass:'highway',laneCount:2},
      {from:[60,54],to:[60,66],h0:2,h1:2,roadClass:'highway',laneCount:2}
    ]);lanes237.reset()}`);
  sub('lab18.report={version:', 'lab18.report={runtimeErrors:window.labErrors,version:');
  if(hybrid){
    sub('gl1.cv=cv;gl1.g=g;', 'gl1.cv=cv;gl1.g=g;timer1=timerV2(g);');
    sub('renderTerrain53(animTime);','timer1?.start();try{renderTerrain53(animTime);}finally{timer1?.end()}');
  }
  if(direct){
    sub('function unwind46(depth){while(canvasDepth46>depth){nativeRestore46();canvasDepth46--;}}','function unwind46(depth){while(canvasDepth46>depth){nativeRestore46();canvasDepth46--;}v2.invalidate()}');
    sub('return {gpu1:{...gpu1},','return {gpu2:{...v2.stats,errors:v2.stats.errors.slice()},');
    sub('terrain53.use=true;try{render(t);}',`terrain53.use=true;try{
      v2.draw(h,(padded?(pan66.x-cam.x)*z:0)+(baseW-ww*scale22)/2,
        (padded?(pan66.y-cam.y)*z:0)+(baseH-hh*scale22)/2,ww*scale22,hh*scale22,dirty,t);
    }`);
    sub('if(layer65.shown)hideLayer65();\n    return render(t);','v2.hide();if(auto22())v2.stats.fallbacks++;if(layer65.shown)hideLayer65();\n    return render(t);');
    sub("if(group57==='static21'&&cameraMoving48()){","if(v2.active){for(const r of run57)blit21(r.image,r.x,r.y,r.w,r.h)}else if(group57==='static21'&&cameraMoving48()){");
    sub('sceneBegin57(isNight);begin459(isNight);','sceneBegin57(isNight);begin459(isNight);if(v2.active)atlas459.active=false;');
    const i=s.indexOf("ctx.fillStyle='#a49a83';ctx.beginPath();",s.indexOf('function hnPaintTree430(')),j=s.indexOf('ctx.drawImage(img,-m.ax*k',i);
    if(i<0||j-i>400)throw Error('planter');
    const body=s.slice(i,j);
    sub(body,`if(v2.active){
      if(!v2.planter.done){const ctx=v2.planter;${body}v2.planter.done=true}
      ctx.drawImage(v2.planter.canvas,-5,-3,10,6);
    }else{${body}}`);
    sub('g.globalAlpha=alpha;g.fillStyle=paint;\n    g.fillRect(0,0,vw,vh);g.restore();\n  }\n', 'g.globalAlpha=alpha;g.fillStyle=paint;\n    if(g===ctx&&v2.active)v2.grade(g);else g.fillRect(0,0,vw,vh);g.restore();\n  }\n');
  }
  sub('window.result=lab18.report=', 'lab18.report=');
  // A slow first ground bake must not consume the entire GPU warmup.
  sub('function lab201Warm(t){','function lab201Warm(t){lab18.preFrames=0;lab18.warmStart=t;');
  sub('if(t<lab18.warmUntil){','if(t<lab18.warmUntil||lab18.preFrames<2){');
  sub('renderTerrain53(animTime);','renderTerrain53(animTime);if(lab18.running&&lab18.auto&&!lab18.row)lab18.preFrames++;');
  sub('lab18New(lab18Phases[0][0],t);','lab18.actualWarmMs=t-lab18.warmStart;lab18New(lab18Phases[0][0],t);');
  sub('warmupMsPerRun:labFill18.done?', 'actualWarmMs:lab18.actualWarmMs,warmFrames:lab18.preFrames,warmupMsPerRun:labFill18.done?');
  sub('lab18Assess(reason)};lab18UI(true);', 'lab18Assess(reason)};('+summarizeV2.toString()+')(lab18.report);window.result=lab18.report;lab18UI(true);');
  sub('function lab18Finish(reason){',stats22.toString()+'\nfunction lab18Finish(reason){');
  sub("lab18.report.reason==='complete'&&!lab18.errors.length?'Đã đo xong'", "lab18.report.assessment.status==='valid'?'Đã đo xong'");
  return s.replaceAll('WebGL V1','WebGL V2.1 · '+arm).replaceAll('perf-lab-webgl-v1','perf-lab-webgl-v2');
}
