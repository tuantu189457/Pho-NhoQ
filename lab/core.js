
function geometry23(){
 const bounds=new WeakMap();
 function contains(index,x,y){
  const xx=Math.round(x),yy=Math.round(y);
  if(!index||!isInBounds(xx,yy))return false;
  const polys=index.get(junctionKey212(xx,yy));
  if(!polys)return false;
  for(const p of polys){
   let b=bounds.get(p);
   if(!b){
    let l=Infinity,t=Infinity,r=-Infinity,d=-Infinity;
    for(const a of p){l=Math.min(l,a[0]);r=Math.max(r,a[0]);t=Math.min(t,a[1]);d=Math.max(d,a[1])}
    b=[l,t,r,d];bounds.set(p,b)
   }
   if(x<b[0]-1e-9||x>b[2]+1e-9||y<b[1]||y>b[3])continue;
   let inside=false;
   for(let i=0,j=p.length-1;i<p.length;j=i++){
    const a=p[i],b=p[j];
    if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside
   }
   if(inside)return true
  }return false
 }
 return contains
}
function holes23(index,centers){
 const R=24,N=MAP_SIZE*R,tiles=new Set(),result=[];
 if(N*N>16777216)return originalHoles23(index,centers);
 for(const c of centers)for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
  const x=Math.round(c.x)+dx,y=Math.round(c.y)+dy;
  if(isInBounds(x,y))tiles.add(junctionKey212(x,y))
 }
 if(!tiles.size)return result;
 const flags=new Uint8Array(N*N),queue=new Int32Array(tiles.size*R*R),contains=geometry23();
 for(const k of tiles){
  const x=k%MAP_SIZE,y=Math.floor(k/MAP_SIZE);
  for(let j=0;j<R;j++)for(let i=0;i<R;i++){
   const u=x*R+i,v=y*R+j;
   flags[v*N+u]=contains(index,(u+.5)/R-.5,(v+.5)/R-.5)?1:2
  }
 }
 // Preserve original tile/sample insertion order and BFS neighbor order.
 for(const tile of tiles){
  const tx=tile%MAP_SIZE,ty=Math.floor(tile/MAP_SIZE);
  for(let j=0;j<R;j++)for(let i=0;i<R;i++){
   const start=(ty*R+j)*N+tx*R+i;if(flags[start]!==2)continue;
   let tail=1;queue[0]=start;flags[start]=3;
   let exterior=false,minX=N,minY=N,maxX=0,maxY=0;
   for(let head=0;head<tail;head++){
    const k=queue[head],x=k%N,y=Math.floor(k/N);
    minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     if(!dx&&!dy)continue;
     const u=x+dx,v=y+dy;
     if(u<0||v<0||u>=N||v>=N){exterior=true;continue}
     const id=v*N+u,f=flags[id];
     if(f===0){exterior=true;continue}
     if(f===2){flags[id]=3;queue[tail++]=id}
    }
   }
   const width=(maxX-minX+1)/R,height=(maxY-minY+1)/R;
   if(exterior||Math.min(width,height)>=1.2*.64||Math.max(width,height)>1.12)continue;
   const rows=new Map();
   for(let n=0;n<tail;n++){const k=queue[n],y=Math.floor(k/N),x=k%N;if(!rows.has(y))rows.set(y,[]);rows.get(y).push(x)}
   const rects=[],pad=.055;
   for(const [y,xx] of rows){
    xx.sort((a,b)=>a-b);let a=xx[0],b=a;
    const emit=()=>{const x0=a/R-.5-pad,x1=(b+1)/R-.5+pad,y0=y/R-.5-pad,y1=(y+1)/R-.5+pad;rects.push([[x0,y0],[x1,y0],[x1,y1],[x0,y1]])};
    for(let k=1;k<xx.length;k++){if(xx[k]===b+1)b=xx[k];else{emit();a=b=xx[k]}}emit()
   }
   result.push({rects,x0:minX/R-.5,y0:minY/R-.5,x1:(maxX+1)/R-.5,y1:(maxY+1)/R-.5})
  }
 }return result
}
function memoGeometry23(){
 const maps=new Map();
 return function(kind,fn,index,centers){
  const polys=[],ids=new Map(),buckets=[];
  for(const [k,list] of index){
   const row=[];for(const p of list){let id=ids.get(p);if(id===undefined){id=polys.length;ids.set(p,id);polys.push(p)}row.push(id)}
   buckets.push([k,row])
  }
  const key=JSON.stringify([MAP_SIZE,centers.map(c=>[c.x,c.y]),polys,buckets]);
  let cache=maps.get(kind);if(!cache){cache=new Map();maps.set(kind,cache)}
  const old=cache.get(key);
  if(old!==undefined){
   cache.delete(key);cache.set(key,old);
   meters.counters[kind+'Hits']=(meters.counters[kind+'Hits']||0)+1;
   return JSON.parse(old)
  }
  meters.counters[kind+'Misses']=(meters.counters[kind+'Misses']||0)+1;
  const r=fn(index,centers);
  if(key.length<=1500000){const v=JSON.stringify(r);if(v.length<=1000000){if(cache.size>=2)cache.delete(cache.keys().next().value);cache.set(key,v)}}
  return r
 }
}
function upgradeA2(s,q){
 if(q.searchParams.get('arm')!=='C'||q.searchParams.get('candidate')!=='1')return s;
 function sub(a,b){const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('A2 hook '+a.slice(0,75));s=s.slice(0,i)+b+s.slice(i+a.length)}
 // Reuse A1's measured island memo, instrumentation and footprint damage logic only.
 // All atlas code is original P4.
 sub("version:'webgl-2.2',stage:'P4'","version:'webgl-2.3',stage:'V2.3-A2'");
 sub('function junctionHoles214(index,centers){',`${geometry23.toString()}
 ${holes23.toString()}
 ${memoGeometry23.toString()}
 const memoJunction23=memoGeometry23();
 function junctionHoles214(index,centers){meters.enter('junctionHoles');try{return memoJunction23('junctionHoles',holes23,index,centers)}finally{meters.leave()}}
 function originalHoles23(index,centers){`);
 sub('function hwOrig13_junctionCornerFill215(index,centers){',`function hwOrig13_junctionCornerFill215(index,centers){meters.enter('junctionCorners');try{return memoJunction23('junctionCorners',corner23,index,centers)}finally{meters.leave()}}
 function corner23(index,centers){`);
 sub('const inside=p=>junctionContains212(index,p[0],p[1]);','const contains=geometry23(),inside=p=>contains(index,p[0],p[1]);');
 sub('edges.push({a,b,l,r:[v[0]/l,v[1]/l]});',`edges.push({a,b,l,r:[v[0]/l,v[1]/l],minX:Math.min(a[0],b[0])-.131,maxX:Math.max(a[0],b[0])+.131,minY:Math.min(a[1],b[1])-.131,maxY:Math.max(a[1],b[1])+.131});`);
 sub('for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){\n        const a=edges[i],b=edges[j],det=cross(a.r,b.r);',`const nearby=edges.filter(e=>e.minX<=center.x+1.341&&e.maxX>=center.x-1.341&&e.minY<=center.y+1.341&&e.maxY>=center.y-1.341);
      for(let i=0;i<nearby.length;i++)for(let j=i+1;j<nearby.length;j++){
        const a=nearby[i],b=nearby[j];
        if(a.minX>b.maxX||a.maxX<b.minX||a.minY>b.maxY||a.maxY<b.minY)continue;
        const det=cross(a.r,b.r);`);
 return s
}
function upgrade23(s,q){
 if(q.searchParams.get('arm')!=='C'||q.searchParams.get('candidate')!=='1')return s;
 function sub(a,b){const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('V2.3 hook: '+a.slice(0,75));s=s.slice(0,i)+b+s.slice(i+a.length)}
 function range(a,b,v){const i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<i)throw Error('V2.3 range: '+a);sub(s.slice(i,j),v)}
 // Exact input memo, bounded and independent of day/night. Store a deep copy.
 sub('function hwMeasureCall(name,fn,self,args){return fn.apply(self,args);}',`const islandMemo23=new Map();
 function hwMeasureCall(name,fn,self,args){
  if(name!=='islands.detect')return fn.apply(self,args);
  meters.enter('islandDetect');
  try{
   const key=JSON.stringify(args);
   if(key.length>1000000)return fn.apply(self,args);
   const old=islandMemo23.get(key);
   if(old!==undefined){
    islandMemo23.delete(key);islandMemo23.set(key,old);
    meters.counters.islandMemoHits=(meters.counters.islandMemoHits||0)+1;
    return JSON.parse(old)
   }
   meters.counters.islandMemoMisses=(meters.counters.islandMemoMisses||0)+1;
   const result=fn.apply(self,args),value=JSON.stringify(result);
   if(value.length<=1000000){if(islandMemo23.size>=2)islandMemo23.delete(islandMemo23.keys().next().value);islandMemo23.set(key,value)}
   return result
  }finally{meters.leave()}
 }`);
 sub('function diagPaint204(ctx,cells,get=diagCell204,night=false){',`function diagPaint204(...args){meters.enter('junctionGeometry');try{return inner23_diagPaint204(...args)}finally{meters.leave()}}
 function inner23_diagPaint204(ctx,cells,get=diagCell204,night=false){`);
 sub('function paintIslands432(g,night){',`function paintIslands432(...args){meters.enter('islandPaint');try{return inner23_paintIslands432(...args)}finally{meters.leave()}}
 function inner23_paintIslands432(g,night){`);
 // Include all projected footprint corners, not only the origin.
 sub('for(const e of tiles.values())for(const {x,y} of changes){\n     const p=gridToIso(x,y);\n     if(p.x>=e.px-256&&p.x<=e.px+e.side+256&&p.y>=e.py-256&&p.y<=e.py+e.side+256){e.dirty=true;break}\n    }',`const boxes=changes.map(({x,y,w=1,h=1})=>{
     const a=gridToIso(x,y),b=gridToIso(x+w-1,y),c=gridToIso(x,y+h-1),d=gridToIso(x+w-1,y+h-1);
     return [Math.min(a.x,b.x,c.x,d.x)-256,Math.min(a.y,b.y,c.y,d.y)-256,Math.max(a.x,b.x,c.x,d.x)+256,Math.max(a.y,b.y,c.y,d.y)+256]
    });
    let marked=0;for(const e of tiles.values())if(boxes.some(b=>b[0]<=e.px+e.side&&b[2]>=e.px&&b[1]<=e.py+e.side&&b[3]>=e.py)){
     if(!e.dirty)marked++;e.dirty=true
    }
    stats.editDirtyTiles=(stats.editDirtyTiles||0)+marked;`);
 return s
}


function meshHelpers31(){
 function color(s){
  if(typeof s!=='string')return null;
  const hex=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if(hex){let v=hex[1];if(v.length===3)v=v.split('').map(x=>x+x).join('');return [parseInt(v.slice(0,2),16)/255,parseInt(v.slice(2,4),16)/255,parseInt(v.slice(4,6),16)/255,1]}
  const rgb=/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*(1(?:\.0+)?))?\s*\)$/i.exec(s);
  return rgb?[Math.min(255,+rgb[1])/255,Math.min(255,+rgb[2])/255,Math.min(255,+rgb[3])/255,1]:null
 }
 function convex(input){
  if(input.length<3||input.length>48)return null;
  const p=[];for(const a of input){if(!Number.isFinite(a[0])||!Number.isFinite(a[1]))return null;const b=p.at(-1);if(!b||a[0]!==b[0]||a[1]!==b[1])p.push(a)}
  if(p.length>2&&p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1])p.pop();
  if(p.length<3)return null;
  let area=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];area+=a[0]*b[1]-a[1]*b[0]}
  if(Math.abs(area)<1e-7)return null;
  const sign=Math.sign(area);
  // Every point must lie on the same side of every boundary edge.
  // Reject self-intersecting, concave, or numerically ambiguous paths.
  for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];for(const c of p){
   const v=((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*sign;
   if(v< -1e-7)return null
  }}
  return p
 }
 return {color,convex}
}

function tessellate34(input){
 const fail=reason=>({ok:false,reason});
 if(input.length<3)return {ok:true,kind:'degenerate',data:[],area:0};
 if(input.length>256)return fail('vertex-limit');
 if(input.some(p=>!Number.isFinite(p[0])||!Number.isFinite(p[1])))return fail('non-finite');
 const ox=input[0][0],oy=input[0][1],p=[];
 const near=(a,b)=>Math.abs(a[0]-b[0])<=1e-9&&Math.abs(a[1]-b[1])<=1e-9;
 for(const a of input){const b=[a[0]-ox,a[1]-oy];if(!p.length||!near(p[p.length-1],b))p.push(b)}
 if(p.length>1&&near(p[0],p[p.length-1]))p.pop();
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const eps=1e-9;
 let changed=true;
 while(changed&&p.length>=3){changed=false;for(let i=0;i<p.length;i++){const a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length];
  if(Math.abs(cross(a,b,c))<=eps&&(b[0]-a[0])*(b[0]-c[0])+(b[1]-a[1])*(b[1]-c[1])<=eps){p.splice(i,1);changed=true;break}
 }}
 if(p.length<3||p.every(a=>Math.abs(cross(p[0],p[1],a))<=eps))return {ok:true,kind:'degenerate',data:[],area:0};
 let signed=0;for(let i=0;i<p.length;i++)signed+=p[i][0]*p[(i+1)%p.length][1]-p[i][1]*p[(i+1)%p.length][0];
 if(signed<0)p.reverse();const area=Math.abs(signed)/2;
 const local=[];
 function emit(a,b,c){const d=cross(a,b,c);if(Math.abs(d)<=eps)return;if(d<0)[b,c]=[c,b];local.push(...a,...b,...c)}
 // Ear clipping handles ordinary concave road polygons; a winding sweep below
 // handles touching/overlapping edges when it can prove the same positive area.
 let convex=true;
 for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];for(const c of p)if(cross(a,b,c)<-eps){convex=false;break}if(!convex)break}
 let kind='convex';
 if(convex&&area>eps){for(let i=1;i<p.length-1;i++)emit(p[0],p[i],p[i+1])}
 else{
  kind='concave';const ids=p.map((_,i)=>i);
  while(ids.length>3){
   let found=false;
   for(let k=0;k<ids.length;k++){
    const ia=ids[(k+ids.length-1)%ids.length],ib=ids[k],ic=ids[(k+1)%ids.length],a=p[ia],b=p[ib],c=p[ic];
    if(cross(a,b,c)<=eps)continue;
    if(ids.some(i=>i!==ia&&i!==ib&&i!==ic&&cross(a,b,p[i])>=-eps&&cross(b,c,p[i])>=-eps&&cross(c,a,p[i])>=-eps))continue;
    emit(a,b,c);ids.splice(k,1);found=true;break
   }
   if(!found)break
  }
  if(ids.length===3)emit(...ids.map(i=>p[i]));
  else local.length=0;
 }
 const sumArea=d=>{let a=0;for(let i=0;i<d.length;i+=6)a+=Math.abs((d[i+2]-d[i])*(d[i+5]-d[i+1])-(d[i+3]-d[i+1])*(d[i+4]-d[i]))/2;return a};
 const tol=Math.max(1e-6,area*1e-7);
 // Check intersections even if ear clipping happens to match the area.
 const edges=p.map((a,i)=>({a,b:p[(i+1)%p.length]})),ys=p.map(a=>a[1]);let crossing=false;
 for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){
  const {a,b}=edges[i],{a:c,b:d}=edges[j],rx=b[0]-a[0],ry=b[1]-a[1],sx=d[0]-c[0],sy=d[1]-c[1],den=rx*sy-ry*sx;
  if(Math.abs(den)<=eps)continue;
  const dx=c[0]-a[0],dy=c[1]-a[1],t=(dx*sy-dy*sx)/den,u=(dx*ry-dy*rx)/den;
  if(t>eps&&t<1-eps&&u>eps&&u<1-eps){ys.push(a[1]+t*ry);crossing=true}
 }
 if(crossing||!local.length||Math.abs(sumArea(local)-area)>tol){
  kind='winding';local.length=0;ys.sort((a,b)=>a-b);const unique=ys.filter((y,i)=>!i||y-ys[i-1]>eps);
  const xAt=(e,y)=>e.a[0]+(y-e.a[1])*(e.b[0]-e.a[0])/(e.b[1]-e.a[1]);
  for(let i=0;i<unique.length-1;i++){
   const lo=unique[i],hi=unique[i+1],mid=(lo+hi)/2;if(hi-lo<=eps)continue;
   const hits=edges.filter(e=>mid>Math.min(e.a[1],e.b[1])&&mid<Math.max(e.a[1],e.b[1])).map(e=>({e,x:xAt(e,mid),w:e.b[1]>e.a[1]?-1:1})).sort((a,b)=>a.x-b.x);
   let w=0;
   for(let k=0;k<hits.length-1;k++){w+=hits[k].w;if(hits[k+1].x-hits[k].x<=eps)continue;if(w<0||w>1)return fail('mixed-winding');if(!w)continue;
    const a=[xAt(hits[k].e,lo),lo],b=[xAt(hits[k+1].e,lo),lo],c=[xAt(hits[k+1].e,hi),hi],d=[xAt(hits[k].e,hi),hi];emit(a,b,c);emit(a,c,d)
   }
  }
 }
 if(!local.length||Math.abs(sumArea(local)-area)>tol)return fail('area-mismatch');
 const data=local.map((x,i)=>Math.fround(x+(i%2?oy:ox)));
 const packedArea=sumArea(data),floatTol=Math.max(.002,area*.001);
 if(Math.abs(packedArea-area)>floatTol)return fail('float32-area');
 return {ok:true,kind,data,area,packedArea}
}
function splitRoad33(){
 const helper=meshHelpers31(),yards=new WeakMap(),attempted=new WeakSet(),paths=new WeakMap();
 const stats={splits:0,groundSplits:0,geometryBuilds:0,geometryReuses:0,cpuCopyBytes:0,copyMs:0,rejected:{},errors:[],tessellation:{convex:0,concave:0,winding:0,degenerate:0,area:0,packedArea:0,failures:[]}};
 let capture=null,job=null,groundPrefix=null,output=null;
 function preview(c){const dst=document.createElement('canvas'),scale=Math.min(1,720/c.width);dst.width=Math.max(1,Math.round(c.width*scale));dst.height=Math.max(1,Math.round(c.height*scale));dst.getContext('2d').drawImage(c,0,0,dst.width,dst.height);return dst.toDataURL('image/png')}
 function debugLayers(src,mesh,clip){
  if(lab18.row||!location.search.includes('probe=1')||window.layers35)return;
  const overlay=document.createElement('canvas');overlay.width=src.width;overlay.height=src.height;
  // The actual suffix is captured after all terrain drawing, not at the cut.
  window.layers35={prefix:preview(groundPrefix),suffix:null,mesh:null,final:null,clip,alpha:capture?.getContextAttributes?.().alpha??null};
 }
 function suffixPreview(c){if(window.layers35&&!window.layers35.suffix)window.layers35.suffix=preview(c)}
 function debugPreview(c,key){if(window.layers35&&!window.layers35[key])window.layers35[key]=preview(c)}
 function reject(k){stats.rejected[k]=(stats.rejected[k]||0)+1;return false}
 function copy(src,dst){
  const t=performance.now();dst??=document.createElement('canvas');
  if(dst.width!==src.width)dst.width=src.width;if(dst.height!==src.height)dst.height=src.height;
  const g=dst.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='copy';g.drawImage(src,0,0);g.globalCompositeOperation='source-over';
  stats.cpuCopyBytes+=src.width*src.height*4;stats.copyMs+=performance.now()-t;return dst
 }
 function clear(g){g.save();try{g.resetTransform();g.clearRect(0,0,g.canvas.width,g.canvas.height)}finally{g.restore()}}
 function target(g){return !!capture&&g===roadYardCtx&&!tyMode110&&!state.undergroundView&&state.tool==='select'}
 function resetYard(cv){const prev=yards.get(cv);if(prev)prev.prefix.width=0;yards.delete(cv);if(capture)attempted.add(cv);else attempted.delete(cv)}
 function start(g,kind,record,paint){
  job=null;if(!target(g)||kind!=='asphalt'||!record)return;
  const col=helper.color(paint);if(!col){reject('color');return}
  job={g,verts:[],bad:false}
 }
 function poly(n,p,z){
  if(!job||job.bad)return;
  const points=p.map(a=>{const v=gridToIso(n.x+a[0],n.y+a[1]);return [v.x,v.y-z]}),q=tessellate34(points);
  const s=stats.tessellation,reason=!q.ok?q.reason:job.verts.length+q.data.length>1000000?'buffer-limit':null;
  if(reason){job.bad=true;reject('polygon:'+reason);if(s.failures.length<8)s.failures.push({reason,node:[n.x,n.y],points:points.slice(0,256)});return}
  s[q.kind]++;s.area+=q.area;s.packedArea+=q.packedArea||0;
  for(const x of q.data)job.verts.push(x)
 }
 function cut(g,mesh,paint){
  const col=helper.color(paint);
  if(!target(g)||!mesh||!col||g.globalAlpha!==1||g.globalCompositeOperation!=='source-over'||g.shadowBlur||g.shadowOffsetX||g.shadowOffsetY||(g.filter&&g.filter!=='none'))return false;
  const m=g.getTransform();if(m.b||m.c||m.a<=0||m.d<=0)return reject('transform');
  if(g.canvas.width*g.canvas.height>13*1048576)return reject('yard-budget');
  let prefix;
  try{prefix=copy(g.canvas,null)}catch(e){if(stats.errors.length<8)stats.errors.push(String(e));return false}
  clear(g);yards.set(g.canvas,{prefix,mesh:{data:mesh.data,col}});stats.splits++;return true
 }
 function finish(g,path,paint){
  const j=job;job=null;if(!j)return false;
  const mesh=!j.bad&&j.verts.length?{data:new Float32Array(j.verts)}:null;
  if(path&&typeof path==='object')paths.set(path,mesh);
  if(!mesh)return reject('geometry');stats.geometryBuilds++;return cut(g,mesh,paint)
 }
 function replay(g,path,kind,record,paint){
  if(!target(g)||kind!=='asphalt'||!record)return false;
  if(!paths.has(path))return reject('path-not-captured');
  const mesh=paths.get(path);if(!mesh)return reject('cached-unsupported');
  stats.geometryReuses++;return cut(g,mesh,paint)
 }
 function blit(g,src,args,clip){
  const e=yards.get(src);if(!e||capture!==g)return false;
  if(g.getContextAttributes&&g.getContextAttributes().alpha===false)throw Error('A3 requires transparent terrain suffix');
  if(output)throw Error('multiple split road passes');
  g.drawImage(e.prefix,...args);groundPrefix=copy(g.canvas,groundPrefix);clear(g);
  g.drawImage(src,...args);output={prefix:groundPrefix,mesh:e.mesh,clip};stats.groundSplits++;debugLayers(src,e.mesh,clip);return true
 }
 return {stats,target,resetYard,start,poly,finish,replay,blit,
  begin(g){capture=g;output=null;job=null},end(){if(output&&capture)suffixPreview(capture.canvas);capture=null;job=null;return output},debugPreview,
  active(){return !!capture},needs(cv){return !!cv&&(capture?!attempted.has(cv):yards.has(cv))},
  canReuse(layer){return !layer||layer.paths.some(p=>paths.has(p))}
 }
}
function pixelClip33(a,b,world,width,height){
 const x0=Math.max(0,Math.ceil(Math.max(a[0],b[0])*world.a+world.e-.5)),x1=Math.min(width,Math.ceil(Math.min(a[2],b[2])*world.a+world.e-.5));
 const y0=Math.max(0,Math.ceil(Math.max(a[1],b[1])*world.d+world.f-.5)),y1=Math.min(height,Math.ceil(Math.min(a[3],b[3])*world.d+world.f-.5));
 return x1>x0&&y1>y0?[x0,height-y1,x1-x0,y1-y0]:null
}
function chunkMesh35(){
 const step=256,indices=new WeakMap(),stats={indices:0,queries:0,hits:0,sourceTriangles:0,selectedTriangles:0,cacheEvictions:0,empty:0};
 function index(data){
  let r=indices.get(data);if(r)return r;
  const boxes=new Float32Array(data.length/6*4),bins=new Map(),memo=new Map();
  for(let i=0,k=0;i<data.length;i+=6,k+=4){
   const l=Math.min(data[i],data[i+2],data[i+4]),t=Math.min(data[i+1],data[i+3],data[i+5]),r=Math.max(data[i],data[i+2],data[i+4]),b=Math.max(data[i+1],data[i+3],data[i+5]);
   boxes.set([l,t,r,b],k);
   for(let y=Math.floor(t/step);y<=Math.floor(b/step);y++)for(let x=Math.floor(l/step);x<=Math.floor(r/step);x++){
    const key=x+','+y;let list=bins.get(key);if(!list)bins.set(key,list=[]);list.push(i/6)
   }
  }
  r={boxes,bins,memo,mark:new Uint32Array(data.length/6),epoch:0};indices.set(data,r);stats.indices++;return r
 }
 function query(data,l,t,r,b){
  const idx=index(data),key=[l,t,r,b].join('/');
  const old=idx.memo.get(key);if(old){stats.hits++;idx.memo.delete(key);idx.memo.set(key,old);return old}
  stats.queries++;stats.sourceTriangles+=data.length/6;
  const ids=[],epoch=++idx.epoch;
  for(let y=Math.floor(t/step);y<=Math.floor(b/step);y++)for(let x=Math.floor(l/step);x<=Math.floor(r/step);x++){
   for(const i of idx.bins.get(x+','+y)||[]){
    if(idx.mark[i]===epoch)continue;idx.mark[i]=epoch;
    const k=i*4;if(idx.boxes[k]>r||idx.boxes[k+2]<l||idx.boxes[k+1]>b||idx.boxes[k+3]<t)continue;ids.push(i)
   }
  }
  ids.sort((a,b)=>a-b);const out=new Float32Array(ids.length*6);
  for(let j=0;j<ids.length;j++)out.set(data.subarray(ids[j]*6,ids[j]*6+6),j*6);
  stats.selectedTriangles+=ids.length;if(!ids.length)stats.empty++;
  if(idx.memo.size>=96){idx.memo.delete(idx.memo.keys().next().value);stats.cacheEvictions++}
  idx.memo.set(key,out);return out
 }
 return {query,stats}
}
function nativeRoadGL33(g){
 const stats={draws:0,triangles:0,measuredDraws:0,measuredTriangles:0,measuredFrames:0,bufferUploads:0,bufferUploadBytes:0,bufferHits:0,bufferBytes:0,bufferEvictions:0,suffixUploads:0,suffixBytes:0,frames:0,gpuToCanvas:0};
 const chunks=chunkMesh35();stats.chunk35=chunks.stats;stats.sourceTrianglesSubmitted=0;stats.measuredSourceTriangles=0;stats.emptyTiles=0;let p,vao,cam,size,paint,cache=new Map(),lastFrame=-1,lastMeasured=-1;
 function reset(){p=null;vao=null;cache=new Map();stats.bufferBytes=0}
 function init(){
  const shader=(type,source)=>{const s=g.createShader(type);g.shaderSource(s,source);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));return s};
  const vs=shader(g.VERTEX_SHADER,`#version 300 es
  layout(location=0) in vec2 pos;uniform vec4 camera;uniform vec2 size;
  void main(){gl_Position=vec4((pos*camera.xy+camera.zw)/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`);
  const fs=shader(g.FRAGMENT_SHADER,`#version 300 es
  precision mediump float;uniform vec4 paint;out vec4 color;void main(){color=paint;}`);
  p=g.createProgram();g.attachShader(p,vs);g.attachShader(p,fs);g.linkProgram(p);g.deleteShader(vs);g.deleteShader(fs);
  if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
  vao=g.createVertexArray();cam=g.getUniformLocation(p,'camera');size=g.getUniformLocation(p,'size');paint=g.getUniformLocation(p,'paint')
 }
 function draw(tiles,world,width,height,frame,measured,restore){
  if(!tiles.some(e=>e.mesh))return;
  meters.enter('nativeRoadDraw33');
  try{
   if(!p)init();g.useProgram(p);g.bindVertexArray(vao);g.uniform4f(cam,world.a,world.d,world.e,world.f);g.uniform2f(size,width,height);g.enable(g.SCISSOR_TEST);
   for(const e of tiles){
    if(!e.mesh)continue;const clip=pixelClip33([e.px,e.py,e.px+e.side,e.py+e.side],e.clip,world,width,height);if(!clip)continue;
    const source=e.mesh.data;
    // Only triangles with an AABB intersecting this tile are submitted. The scissor
    // remains the exact pixel ownership boundary. Do not omit the raster suffix.
    const d=chunks.query(source,e.px,e.py,e.px+e.side,e.py+e.side);
    stats.sourceTrianglesSubmitted+=source.length/6;if(measured)stats.measuredSourceTriangles+=source.length/6;
    if(!d.length){stats.emptyTiles++;continue}
    let b=cache.get(d);
    if(b){stats.bufferHits++;cache.delete(d);cache.set(d,b)}
    else{
     while(cache.size&&stats.bufferBytes+d.byteLength>4*1048576){const old=cache.keys().next().value;g.deleteBuffer(cache.get(old));cache.delete(old);stats.bufferBytes-=old.byteLength;stats.bufferEvictions++}
     b=g.createBuffer();if(!b)throw Error('mesh VBO allocation');g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,d,g.STATIC_DRAW);cache.set(d,b);stats.bufferBytes+=d.byteLength;stats.bufferUploads++;stats.bufferUploadBytes+=d.byteLength
    }
    g.bindBuffer(g.ARRAY_BUFFER,b);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,8,0);
    g.scissor(...clip);g.uniform4f(paint,...e.mesh.col);g.drawArrays(g.TRIANGLES,0,d.length/2);
    if(!stats.draws&&g.getError()!==g.NO_ERROR)throw Error('direct mesh draw failed');
    stats.draws++;stats.triangles+=d.length/6;if(lastFrame!==frame){lastFrame=frame;stats.frames++}
    if(measured){stats.measuredDraws++;stats.measuredTriangles+=d.length/6;if(lastMeasured!==frame){lastMeasured=frame;stats.measuredFrames++}}
   }
  }finally{g.disable(g.SCISSOR_TEST);restore();meters.leave()}
 }
 return {stats,reset,draw}
}
function patch33(s,q){
 if(q.searchParams.get('arm')!=='C'||q.searchParams.get('native')!=='1')return s;
 function sub(a,b){const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('V3.2 hook '+a.slice(0,95));s=s.slice(0,i)+b+s.slice(i+a.length)}
 sub("stage:'V2.3-A2'","stage:'V3.2-A3'");
 sub('driverSyncMs:null,edits:editLog22','driverSyncMs:null,preflight34:window.nativePreflight34,nativeRoad33:{...v2.stats.native33,split:{...roadSplit33.stats}},edits:editLog22');
 sub('function inner23_diagPaint204(ctx,cells,get=diagCell204,night=false){',`${meshHelpers31.toString()}\n${tessellate34.toString()}\n${splitRoad33.toString()}\n${pixelClip33.toString()}\n${chunkMesh35.toString()}\n${nativeRoadGL33.toString()}\nconst roadSplit33=splitRoad33();\nfunction inner23_diagPaint204(ctx,cells,get=diagCell204,night=false){`);
 sub('function hwPaintJunction(g,cells,get,night){','function hwPaintJunction(g,cells,get,night){if(roadSplit33.target(g))return diagPaint204(g,cells,get,night);');
 sub('const cached21=memo21?.shape===shape21?memo21.layers:null;','const cached21=memo21?.shape===shape21&&(!roadSplit33.target(ctx)||roadSplit33.canReuse(memo21.layers))?memo21.layers:null;');
 sub('const poly=(node,points,z)=>{','const poly=(node,points,z)=>{roadSplit33.poly(node,points,z);');
 sub('ctx.fill(cached21.paths[layers21.length]);layers21.push(null);perf21.paths++;return;',`const path33=cached21.paths[layers21.length];if(!roadSplit33.replay(ctx,path33,kind,record,col))ctx.fill(path33);layers21.push(null);perf21.paths++;return;`);
 sub('if(memo21){pen21=new Path2D();layers21.push(pen21)}','roadSplit33.start(ctx,kind,record,col);if(memo21){pen21=new Path2D();layers21.push(pen21)}');
 sub('if(memo21)ctx.fill(pen21);else ctx.fill();pen21=ctx;',`if(!roadSplit33.finish(ctx,memo21?pen21:null,col)){if(memo21)ctx.fill(pen21);else ctx.fill()}pen21=ctx;`);
 sub("h.g=cv.getContext('2d',{alpha:false});","h.g=cv.getContext('2d',{alpha:true});");
 sub('const structural461=roadYardDirty||','const structural461=roadSplit33.needs(roadYardCanvas)||roadYardDirty||');
 sub('if(auto22()&&yardSpec528.page&&roadYardCanvas&&!roadYardDirty){','if(false&&auto22()&&yardSpec528.page&&roadYardCanvas&&!roadYardDirty){');
 sub('if(structural461&&hwChunkReuse(', 'if(false&&structural461&&hwChunkReuse(');
 sub('const stable=!auto22()&&!structural461&&state.colorMode', 'const stable=false&&!auto22()&&!structural461&&state.colorMode');
 sub('const stripJob7=hwStripCandidate(spec528,_ryCW,_ryCH,yardNight461,_mvKey,flip461);','const stripJob7=null;');
 sub('roadYardCtx.clearRect(0, 0, _ryCW, _ryCH);','roadSplit33.resetYard(roadYardCanvas);roadYardCtx.clearRect(0, 0, _ryCW, _ryCH);');
 sub('ctx.drawImage(roadYardCanvas, _sx, _sy, _sw, _sh, _dx0, _dy0, _dw, _dh);',`if(!roadSplit33.blit(ctx,roadYardCanvas,[_sx,_sy,_sw,_sh,_dx0,_dy0,_dw,_dh],[_dx0,_dy0,_dx1,_dy1]))ctx.drawImage(roadYardCanvas,_sx,_sy,_sw,_sh,_dx0,_dy0,_dw,_dh);`);
 const i=s.indexOf('function directV2(){'),j=s.indexOf('const v2=directV2();',i);let gl=s.slice(i,j);
 function rep(a,b){const k=gl.indexOf(a);if(k<0||k!==gl.lastIndexOf(a))throw Error('GL33 '+a.slice(0,90));gl=gl.slice(0,k)+b+gl.slice(k+a.length)}
 rep("let ready=false,active=false,failed=false,timer,atlas,ground,","const native33=nativeRoadGL33(g);stats.native33=native33.stats;let spriteP33,spriteVAO33,spriteBuffer33;\n let ready=false,active=false,failed=false,timer,atlas,ground,");
 rep('uniform highp sampler2D terrain;','uniform highp sampler2D terrain,terrainOver;');
 rep('if(layer.x<0.)c=texture(terrain,coord);','if(layer.x< -1.5)c=texture(terrainOver,coord);else if(layer.x<0.)c=texture(terrain,coord);');
 rep('g.useProgram(p);camLoc=','spriteP33=p;g.useProgram(p);camLoc=');
 rep("g.uniform1i(g.getUniformLocation(p,'terrain'),7);","g.uniform1i(g.getUniformLocation(p,'terrain'),7);g.uniform1i(g.getUniformLocation(p,'terrainOver'),8);");
 rep('g.bindVertexArray(g.createVertexArray());g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());','spriteVAO33=g.createVertexArray();spriteBuffer33=g.createBuffer();g.bindVertexArray(spriteVAO33);g.bindBuffer(g.ARRAY_BUFFER,spriteBuffer33);');
 rep('g.texStorage2D(g.TEXTURE_2D,1,g.RGBA8,3072,3072);','g.texStorage2D(g.TEXTURE_2D,1,g.RGBA8,2048,3072);texture(8,g.TEXTURE_2D);g.texStorage2D(g.TEXTURE_2D,1,g.RGBA8,2048,3072);native33.reset();');
 rep('terrain:3072*3072*4,','terrain:2048*3072*4*2,meshVBOBudget:4*1048576,');
 rep(">36)throw Error('tile capacity')",">24)throw Error('paired tile capacity')");
 rep('if(tiles.size<36)e.index=tiles.size;','if(tiles.size<24)e.index=tiles.size;');
 rep('e.u=(e.index%6)*512;e.v=Math.floor(e.index/6)*512;','e.u=(e.index%4)*512;e.v=Math.floor(e.index/4)*512;');
 rep('const before=[vw,vh,cam.x,cam.y,z,ctx,terrain53.detailZoom],mark=mark56();','const before=[vw,vh,cam.x,cam.y,z,ctx,terrain53.detailZoom],mark=mark56();let split33=null;');
 rep("render(t);h.draws++;if(roadYardFailed)throw Error('road raster');","roadSplit33.begin(h.g);try{render(t);h.draws++;if(roadYardFailed)throw Error('road raster')}finally{split33=roadSplit33.end()}");
 rep('g.texSubImage2D(g.TEXTURE_2D,0,e.u,e.v,512,512,g.RGBA,g.UNSIGNED_BYTE,h.cv);',`g.activeTexture(g.TEXTURE7);g.texSubImage2D(g.TEXTURE_2D,0,e.u,e.v,512,512,g.RGBA,g.UNSIGNED_BYTE,split33?split33.prefix:h.cv);
        e.mesh=split33?.mesh||null;e.clip=split33?.clip||null;
        if(split33){g.activeTexture(g.TEXTURE8);g.texSubImage2D(g.TEXTURE_2D,0,e.u,e.v,512,512,g.RGBA,g.UNSIGNED_BYTE,h.cv);
          native33.stats.suffixUploads++;native33.stats.suffixBytes+=1048576;stats.groundBytes+=1048576;stats.groundUploads++;stats.uploads++;stats.uploadBytes+=1048576}`);
 rep('for(const e of want)put(e.px,e.py,side,side,(e.u+2)/3072,(e.v+2)/3072,508/3072,508/3072,-1,1,1);',`for(const e of want)put(e.px,e.py,side,side,(e.u+2)/2048,(e.v+2)/3072,508/2048,508/3072,-1,1,1);
    if(want.some(e=>e.mesh)){
      submit();
      native33.draw(want,world,cv.width,cv.height,frame,!!lab18.row,()=>{g.useProgram(spriteP33);g.bindVertexArray(spriteVAO33);g.bindBuffer(g.ARRAY_BUFFER,spriteBuffer33)});\n      if(!lab18.row&&location.search.includes('probe=1'))roadSplit33.debugPreview(cv,'mesh');
      for(const e of want)if(e.mesh)put(e.px,e.py,side,side,(e.u+2)/2048,(e.v+2)/3072,508/2048,508/3072,-2,1,1);
    }`);
 rep("active=false;cv.style.display='block';","if(!lab18.row&&location.search.includes('probe=1'))roadSplit33.debugPreview(cv,'final');active=false;cv.style.display='block';");
 rep('resident(h,dirty);\n    g.activeTexture(g.TEXTURE0);\n    world={a:z,d:z,e:dpr*vw/2-z*state.cam.x,f:dpr*vh/2-z*state.cam.y};','world={a:z,d:z,e:dpr*vw/2-z*state.cam.x,f:dpr*vh/2-z*state.cam.y};\n    resident(h,dirty);\n    g.activeTexture(g.TEXTURE0);');
 rep('stats.editDirtyTiles=(stats.editDirtyTiles||0)+marked;','for(const e of tiles.values())e.dirty=true;stats.editDirtyTiles=(stats.editDirtyTiles||0)+marked;');
 s=s.slice(0,i)+gl+s.slice(j);
 sub("lab18.actualWarmMs=t-lab18.warmStart;lab18New(lab18Phases[0][0],t);","lab18.actualWarmMs=t-lab18.warmStart;\n    const ns34=v2.stats.native33,fixture34=labFillStats18(),valid34=ns34.draws>0&&ns34.triangles>0&&ns34.frames>0&&!v2.stats.errors.length&&!roadSplit33.stats.errors.length&&fixture34.buildingOrigins===934&&fixture34.roadTiles===860&&lab18.scene?.hash===1014722573;\n    window.nativePreflight34={status:valid34?'pass':'fail',fixture:fixture34,scene:lab18.scene,native:{...ns34},split:JSON.parse(JSON.stringify(roadSplit33.stats)),glErrors:v2.stats.errors.slice(),runtimeErrors:window.labErrors.slice(),warmFrames:lab18.preFrames,warmMs:lab18.actualWarmMs,layers35:window.layers35||null};\n    if(!valid34||location.search.includes('probe=1')){lab18.running=false;return}\n    lab18New(lab18Phases[0][0],t);");
 sub('frameMs:q.intervals,slowest:',`frameMs:q.intervals,cpuBreakdown33:(()=>{const out={};for(const f of q.detail||[])for(const [k,v] of Object.entries(f.exclusive)){const a=out[k]??={sum:0,max:0,count:0};a.sum+=v;a.max=Math.max(a.max,v);a.count++}return out})(),slowest:`);
 return s
}
function suite33(src){
 const edits=[
 ["['Canvas','P0','P1','P2','P3','P4']","q.get('reverse')==='1'?['Canvas','V3.2-A3','V2.3-A2']:['Canvas','V2.3-A2','V3.2-A3']"],
 ["const id='pho-webgl-22-3e8b-v1';","const id='pho-webgl-32-a3-v1-'+(q.get('reverse')==='1'?'r':'f');"],
 ["stage:Math.max(0,i-1)","stage:4,candidate:i?'1':'0',native:order[i]==='V3.2-A3'?'1':'0'"],
 ["Pho-Nho-WebGL-V2.2-suite.json","Pho-Nho-WebGL-V3.2-A3-suite.json"],
 ["version:'2.2',order","version:'3.2-A3',order"],["'/6 · '","'/3 · '"],["'/6 lượt hợp lệ","'/3 lượt hợp lệ"],
 ["Canvas và WebGL 2.2","Canvas, A2 và V3.2-A3 direct asphalt"],
 ["d.summary.core=stats22",`if(order[i]==='V3.2-A3'&&(!d.nativeRoad33?.measuredFrames||!d.nativeRoad33?.measuredTriangles||d.nativeRoad33.split.errors.length))d.assessment={status:'invalid',reason:'Thiếu mesh trực tiếp trong pha đo hoặc lỗi split'};
  d.summary.core=stats22`],
 ["i===5","order[i]==='V3.2-A3'"],
 ["if(i&&d.visual.length!==2)","if(order[i]==='V3.2-A3'&&d.visual.some(v=>v.meanAbsoluteRGB>2||v.fractionOver32>.02))d.assessment={status:'invalid',reason:'Sai hình ảnh vượt ngưỡng V3.2'};\n  if(i&&d.visual.length!==2)"]
 ];for(const [a,b] of edits){if(!src.includes(a))throw Error('suite33 '+a);src=src.split(a).join(b)}
 for(const [a,b] of [["let results=[],reference=[],cancel=false,db,frame,storage=true;","let results=[],reference=[],cancel=false,db,frame,storage=true,preflight34=null;"],["thermalSensor:null,results})","thermalSensor:null,preflight34,results})"],["results=prior.results;reference=prior.reference","results=prior.results;reference=prior.reference;preflight34=prior.preflight34||null"],["for(let i=results.length;i<order.length;i++){","if(!results.length){\n  progress('Preflight · 934 nhà · kiểm tra mesh GPU');\n  const u=new URL(location.href);u.search=new URLSearchParams({world:120,auto:1,houses:934,stress:1,quick:1,sample:1,arm:'C',stage:4,candidate:1,native:1,probe:1});\n  frame=document.createElement('iframe');frame.title='Preflight V3.2-A3';frame.src=u;document.body.prepend(frame);\n  const started=Date.now();let status;\n  while(!cancel){await sleep(450);if(cancel)return;const w=frame.contentWindow;\n   if(w.nativePreflight34){preflight34=structuredClone(w.nativePreflight34);break}\n   status=w.document.getElementById('status')?.textContent;\n   if(status?.startsWith('Không mở')||Date.now()-started>180000){preflight34={status:'fail',reason:status?.startsWith('Không mở')?status:'preflight timeout'};break}\n  }\n  frame.remove();frame=null;\n  if(cancel)return;\n  if(preflight34?.status!=='pass')return finish('Preflight TRƯỢT · Xuất JSON lỗi, không chạy benchmark');\n  progress('Preflight đạt · chuẩn bị đối chứng');\n  for(let j=rest/1000;j>0;j--){if(cancel)return;progress('Preflight đạt · nghỉ '+j+' s');await sleep(1000)}\n }\n for(let i=results.length;i<order.length;i++){"],["if(w.result)break;","if(w.nativePreflight34?.status==='fail'){preflight34=structuredClone(w.nativePreflight34);return finish('Preflight lượt thật TRƯỢT · Xuất JSON lỗi')}\n   if(w.result)break;"],["await write({results,reference})","await write({results,reference,preflight34})"]]){if(!src.includes(a))throw Error('preflight hook '+a);src=src.replace(a,b)}return src
}
function patch36(s,q){
 if(q.searchParams.get('arm')!=='C'||q.searchParams.get('vector')!=='1')return s;
 function sub(a,b){const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('A1 vector hook '+a.slice(0,100));s=s.slice(0,i)+b+s.slice(i+a.length)}
 sub("stage:'V3.2-A3'","stage:'V3.3-A1'");
 sub('driverSyncMs:null,preflight34:','driverSyncMs:null,vector36:{...v2.stats.vector36},preflight34:');
 sub('valid34=ns34.draws>0','valid34=v2.stats.vector36.rects>0&&ns34.draws>0');
 sub('native:{...ns34},split:','native:{...ns34},vector36:{...v2.stats.vector36},split:');
 const i=s.indexOf('function directV2(){'),j=s.indexOf('const v2=directV2();',i);let gl=s.slice(i,j);
 function rep(a,b){const k=gl.indexOf(a);if(k<0||k!==gl.lastIndexOf(a))throw Error('GL36 '+a.slice(0,100));gl=gl.slice(0,k)+b+gl.slice(k+a.length)}
 rep('const native33=nativeRoadGL33(g);','const vector36=stats.vector36={rects:0,pixels:0,bytes:0,measuredRects:0,measuredBytes:0,gradeUploads:0,cpuSubmitMs:0,canvasToAtlasCopies:0};\n const native33=nativeRoadGL33(g);');
 rep('limits=vec4(uv.xy+vec2(.5/2048.),uv.xy+uv.zw-vec2(.5/2048.));','vec2 halfTex=min(uv.zw*.5,vec2(.5/2048.));limits=vec4(uv.xy+halfTex,uv.xy+uv.zw-halfTex);');
 rep('else c=texture(tex6,coord);','else c=texture(tex6,atUV);');
 rep('ink.clearRect(ix,iy,w+4,h+4);\n    ink.drawImage(canvas,x,y,w,h,ix+2,iy+2,w,h);',`uploadVector36(canvas,x,y,w,h,ix+2,iy+2,false);`);
 rep('function inner22_flush(){',`function uploadVector36(src,x,y,w,h,dx,dy,grade){
    const start=performance.now();meters.enter('vectorDirectUpload36');
    try{
     g.activeTexture(g.TEXTURE0+N);
     g.pixelStorei(g.UNPACK_SKIP_PIXELS,x);g.pixelStorei(g.UNPACK_SKIP_ROWS,y);
     try{g.texSubImage2D(g.TEXTURE_2D,0,dx,dy,w,h,g.RGBA,g.UNSIGNED_BYTE,src)}
     finally{g.pixelStorei(g.UNPACK_SKIP_PIXELS,0);g.pixelStorei(g.UNPACK_SKIP_ROWS,0)}
     if(frame<=2&&g.getError()!==g.NO_ERROR)throw Error('direct cropped vector upload failed');
     const bytes=w*h*4;
     stats.uploads++;stats.uploadBytes+=bytes;stats.vectorUploads++;stats.vectorBytes+=bytes;stats.vectorUploadMs+=performance.now()-start;
     meters.counters.textureBytes=(meters.counters.textureBytes||0)+bytes;
     vector36.rects++;vector36.pixels+=w*h;vector36.bytes+=bytes;if(grade)vector36.gradeUploads++;
     if(lab18.row){vector36.measuredRects++;vector36.measuredBytes+=bytes}
    }finally{vector36.cpuSubmitMs+=performance.now()-start;meters.leave()}
  }
  function inner22_flush(){`);
 rep('if(used){\n      const started=performance.now(),h=iy+line;\n      upload(ink.canvas,0,0,N,used,h);stats.vectorUploads++;\n      stats.vectorBytes+=4*used*h;stats.vectorUploadMs+=performance.now()-started;\n    }','// Vector rectangles have already been uploaded directly in painter order.');
 rep('grade(g){flush();ink.fillStyle=g.fillStyle;ink.fillRect(0,0,2,2);used=Math.max(used,2);line=Math.max(line,2);put(0,0,cv.width,cv.height,1/K,1/K,0,0,N,g.globalAlpha,0)}',`grade(g){
    flush();if(ix+6>K){ix=0;iy+=line;line=0}if(iy+6>K)submit();
    ink.clearRect(0,0,2,2);ink.fillStyle=g.fillStyle;ink.fillRect(0,0,2,2);
    uploadVector36(ink.canvas,0,0,2,2,ix+2,iy+2,true);
    put(0,0,cv.width,cv.height,(ix+3)/K,(iy+3)/K,0,0,N,g.globalAlpha,0);
    ix+=6;line=Math.max(line,6);used=Math.max(used,ix)
   }`);
 s=s.slice(0,i)+gl+s.slice(j);return s
}
function suite36(src){
 let s=suite33(src);
 const edits=[
 ["q.get('reverse')==='1'?['Canvas','V3.2-A3','V2.3-A2']:['Canvas','V2.3-A2','V3.2-A3']","q.get('reverse')==='1'?['Canvas','V3.3-A1','V3.2-A3']:['Canvas','V3.2-A3','V3.3-A1']"],
 ["pho-webgl-32-a3-v1-","pho-webgl-33-a1-v1-"],
 ["native:order[i]==='V3.2-A3'?'1':'0'","native:i?'1':'0',vector:order[i]==='V3.3-A1'?'1':'0'"],
 ["Pho-Nho-WebGL-V3.2-A3-suite.json","Pho-Nho-WebGL-V3.3-A1-suite.json"],
 ["version:'3.2-A3',order","version:'3.3-A1',order"],
 ["Canvas, A2 và V3.2-A3 direct asphalt","Canvas, V3.2-A3 và V3.3-A1 direct vector"],
 ["native:1,probe:1","native:1,vector:1,probe:1"],
 ["Preflight V3.2-A3","Preflight V3.3-A1"],
 ["order[i]==='V3.2-A3'&&(!d.nativeRoad33","i&&(!d.nativeRoad33"],
 ["order[i]==='V3.2-A3'&&d.visual.some","i&&d.visual.some"],
 ["d.summary.core=stats22","if(order[i]==='V3.3-A1'&&!d.vector36?.measuredRects)d.assessment={status:'invalid',reason:'Không có vector upload trực tiếp trong pha đo'};\n  d.summary.core=stats22"],
 ["order[i]==='V3.2-A3'","order[i]==='V3.3-A1'"]
 ];
 for(const [a,b] of edits){if(!s.includes(a))throw Error('suite36 '+a);s=s.split(a).join(b)}
 return s
}
function packRoad37(roads){
 let n=0;for(const r of roads)n+=r.length;
 if(n>1000000)return null;
 const xy=new Float64Array(n*2),offsets=new Uint32Array(roads.length+1);
 let k=0;for(let i=0;i<roads.length;i++){offsets[i]=k/2;for(const p of roads[i]){if(!Number.isFinite(p[0])||!Number.isFinite(p[1]))return null;xy[k++]=p[0];xy[k++]=p[1]}}offsets[roads.length]=k/2;
 return {xy,offsets}
}
function unpackRoad37(xy,offsets){
 const roads=[];for(let i=0;i<offsets.length-1;i++){const r=[];for(let k=offsets[i];k<offsets[i+1];k++)r.push([xy[k*2],xy[k*2+1]]);roads.push(r)}return roads
}
function islandWorkerBody37(){
 self.onmessage=e=>{
  const {id,size,xy,offsets}=e.data;
  try{
   const start=performance.now(),roads=unpackRoad37(xy,offsets);
   const result=self.createIslands432(self.ClipperLib,null,null,null).detect(roads,size);
   self.postMessage({id,result,workerMs:performance.now()-start})
  }catch(err){self.postMessage({id,error:String(err)})}
 }
}
function islandWorker37(){
 const stats={submitted:0,completed:0,applied:0,measuredSubmitted:0,measuredApplied:0,hits:0,transferBytes:0,packMs:0,workerMs:0,roundTripMs:0,maxRoundTripMs:0,heldFrames:0,heldCpuMs:0,measuredHeldFrames:0,measuredHeldCpuMs:0,verified:false,verificationMs:0,errors:[],jobs:[],syncFallbacks:0};
 const cache=new Map();let worker=null,job=null,id=0,disabled=false,skipped=false;
 function wake(){markRoadYardDirty();layer65.key='';wake313()}
 function fail(err){
  if(stats.errors.length<8)stats.errors.push(String(err));disabled=true;
  if(job){clearTimeout(job.timeout);job=null}
  if(worker){worker.terminate();worker=null}
  wake()
 }
 function init(){
  const source='importScripts('+JSON.stringify(new URL('js/clipper.js',location.href).href)+');self.window=self;importScripts('+JSON.stringify(new URL('js/islands448.js?v=448',location.href).href)+');\n'+unpackRoad37.toString()+'\n('+islandWorkerBody37.toString()+')();';
  const url=URL.createObjectURL(new Blob([source],{type:'application/javascript'}));
  try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
  worker.onerror=e=>fail(e.message||'worker error');
  worker.onmessage=e=>{
   const r=e.data,j=job;if(!j||j.id!==r.id)return;
   clearTimeout(j.timeout);
   if(r.error){fail(r.error);return}
   try{
    if(!Array.isArray(r.result))throw Error('invalid island result');
    // First real scene is checked against the original CPU implementation, outside timed rows.
    if(!stats.verified&&!j.measured){
     const t=performance.now(),ref=islands432.detect(j.roads,j.size);
     stats.verificationMs+=performance.now()-t;
     if(JSON.stringify(ref)!==JSON.stringify(r.result))throw Error('worker island parity mismatch');
     stats.verified=true
    }
    const elapsed=performance.now()-j.start;
    stats.completed++;stats.workerMs+=r.workerMs;stats.roundTripMs+=elapsed;stats.maxRoundTripMs=Math.max(stats.maxRoundTripMs,elapsed);
    if(cache.size>=3)cache.delete(cache.keys().next().value);
    cache.set(j.key,{result:r.result,measured:j.measured,applied:false});
    stats.jobs.push({id:j.id,phase:j.phase,workerMs:r.workerMs,roundTripMs:elapsed,faces:r.result.length,transferBytes:j.bytes});
    job=null;wake()
   }catch(err){fail(err)}
  }
 }
 function get(roads,size){
  if(disabled||!roadSplit33.active()||!lab18.running){if(disabled)stats.syncFallbacks++;return hwMeasureCall('islands.detect',islands432.detect,islands432,[roads,size])}
  const t=performance.now(),key=JSON.stringify([roads,size]),old=cache.get(key);
  if(old){stats.hits++;if(!old.applied){old.applied=true;stats.applied++;if(lab18.row)stats.measuredApplied++}return structuredClone(old.result)}
  if(job)return null;
  try{
   if(key.length>1000000){stats.syncFallbacks++;return hwMeasureCall('islands.detect',islands432.detect,islands432,[roads,size])}
   const data=packRoad37(roads);if(!data){stats.syncFallbacks++;return hwMeasureCall('islands.detect',islands432.detect,islands432,[roads,size])}
   if(!worker)init();
   const bytes=data.xy.byteLength+data.offsets.byteLength,measured=!!lab18.row;
   job={id:++id,key,size,roads:measured?null:roads,measured,phase:lab18.row?.name||'warmup',start:performance.now(),bytes,timeout:setTimeout(()=>fail('island worker timeout'),8000)};
   worker.postMessage({id:job.id,size,...data},[data.xy.buffer,data.offsets.buffer]);
   stats.submitted++;if(measured)stats.measuredSubmitted++;stats.transferBytes+=bytes;stats.packMs+=performance.now()-t;
   return null
  }catch(err){fail(err);stats.syncFallbacks++;return hwMeasureCall('islands.detect',islands432.detect,islands432,[roads,size])}
 }
 return {stats,get,get pending(){return !!job},get held(){return skipped},hold(){skipped=true;stats.heldFrames++;if(lab18.row)stats.measuredHeldFrames++},consume(cpu){const b=skipped;skipped=false;if(b){stats.heldCpuMs+=cpu;if(lab18.row)stats.measuredHeldCpuMs+=cpu}return b}}
}
function patch37(s,q){
 if(q.searchParams.get('arm')!=='C'||q.searchParams.get('worker')!=='1')return s;
 function sub(a,b){const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('worker37 hook '+a.slice(0,110));s=s.slice(0,i)+b+s.slice(i+a.length)}
 sub("stage:'V3.3-A1'","stage:'V3.3-A2'");
 sub('const islandMemo23=new Map();',`${packRoad37.toString()}\n${unpackRoad37.toString()}\n${islandWorkerBody37.toString()}\n${islandWorker37.toString()}\nconst island37=islandWorker37();\nconst islandMemo23=new Map();`);
 sub("const faces=roads.length?hwMeasureCall('islands.detect',islands432.detect,islands432,[roads,MAP_SIZE]):[];",`const faces=roads.length?island37.get(roads,MAP_SIZE):[];
      if(faces===null)return; // No partial island cache or pruning. The frame is withheld before GL upload.`);
 sub('driverSyncMs:null,vector36:','driverSyncMs:null,islandWorker37:{...island37.stats},vector36:');
 sub('valid34=v2.stats.vector36.rects>0','valid34=island37.stats.verified&&island37.stats.applied>0&&!island37.stats.errors.length&&v2.stats.vector36.rects>0');
 sub('native:{...ns34},vector36:','native:{...ns34},islandWorker37:{...island37.stats},vector36:');
 sub('function lab201Warm(t){lab18.preFrames=0;','function lab201Warm(t){islandCache432.scope=null;lab18.preFrames=0;');
 sub("if(t<lab18.warmUntil||lab18.preFrames<2){","if(t<lab18.warmUntil||lab18.preFrames<2||island37.pending||(island37.stats.applied===0&&!island37.stats.errors.length&&t-lab18.warmStart<30000)){if(!island37.pending&&!island37.stats.applied&&!island37.stats.errors.length)islandCache432.scope=null;");
 sub("if(auto22()&&islandCache432?.vegetation&&dpr<=1.55","if(island37.stats.applied&&auto22()&&islandCache432?.vegetation&&dpr<=1.55");
 sub("if(lab18.running&&lab18.auto&&!lab18.row)lab18.preFrames++;","if(lab18.running&&lab18.auto&&!lab18.row&&!island37.held)lab18.preFrames++;");
 sub("if(!r.renders&&['demolish','build'].includes(r.name))edit22(r.name==='demolish');","if(!r.renders&&!r.edit37&&['demolish','build'].includes(r.name)){r.edit37=true;edit22(r.name==='demolish')}");
 sub('function lab18End(ts,rendered,cpu){if(!lab18.running||!lab18.row)return;const r=lab18.row;r.cpu.push(cpu);meters.end(r,cpu);',`function lab18End(ts,rendered,cpu){
    const held=island37.consume(cpu);
    if(!lab18.running||!lab18.row)return;const r=lab18.row;
    if(held){meters.end(r,cpu);const d=r.detail?.pop();(r.held37??=[]).push({cpuMs:cpu,exclusive:d?.exclusive||{}});profile56.active=false;profile56.cur=null;lab18UI(false);return}
    r.cpu.push(cpu);meters.end(r,cpu);`);
 sub('frameMs:q.intervals,cpuBreakdown33:','frameMs:q.intervals,held37:q.held37||[],cpuBreakdown33:');
 const i=s.indexOf('function directV2(){'),j=s.indexOf('const v2=directV2();',i);let gl=s.slice(i,j);
 function rep(a,b){const k=gl.indexOf(a);if(k<0||k!==gl.lastIndexOf(a))throw Error('GL37 '+a.slice(0,100));gl=gl.slice(0,k)+b+gl.slice(k+a.length)}
 rep("premultipliedAlpha:true});","premultipliedAlpha:true,preserveDrawingBuffer:true});");
 rep('const start=performance.now();g.activeTexture(g.TEXTURE7);','if(island37.pending){roadYardDirty=true;return false} // do not upload a partial layer\n      const start=performance.now();g.activeTexture(g.TEXTURE7);');
 rep('for(const e of want)put(e.px,e.py,side,side,','g.clear(g.COLOR_BUFFER_BIT);\n    for(const e of want)put(e.px,e.py,side,side,');
 rep("roadSplit33.debugPreview(cv,'mesh');\n      for(const e of want)if(e.mesh)put(e.px,e.py,side,side,(e.u+2)/2048,(e.v+2)/3072,508/2048,508/3072,-2,1,1);\n    }\n   }","roadSplit33.debugPreview(cv,'mesh');\n      for(const e of want)if(e.mesh)put(e.px,e.py,side,side,(e.u+2)/2048,(e.v+2)/3072,508/2048,508/3072,-2,1,1);\n    }\n    return true;\n   }");
 rep('timer.start();g.clear(g.COLOR_BUFFER_BIT);frame++;','timer.start();frame++;');
 rep('resident(h,dirty);\n    g.activeTexture(g.TEXTURE0);','if(resident(h,dirty)===false)return false;\n    g.activeTexture(g.TEXTURE0);');
 rep('begin(h,x,y,w,b,dirty);\n        if(active){render(t);end();return}',`if(island37.pending){island37.hold();return}
        if(begin(h,x,y,w,b,dirty)===false){island37.hold();return}
        if(active){render(t);end();return}`);
 s=s.slice(0,i)+gl+s.slice(j);return s
}
function suite37(src){
 let s=suite36(src);
 const edits=[
 ["q.get('reverse')==='1'?['Canvas','V3.3-A1','V3.2-A3']:['Canvas','V3.2-A3','V3.3-A1']","q.get('reverse')==='1'?['Canvas','V3.3-A2','V3.3-A1']:['Canvas','V3.3-A1','V3.3-A2']"],
 ["pho-webgl-33-a1-v1-","pho-webgl-33-a2-island-v1-"],
 ["vector:order[i]==='V3.3-A1'?'1':'0'","vector:i?'1':'0',worker:order[i]==='V3.3-A2'?'1':'0'"],
 ["Pho-Nho-WebGL-V3.3-A1-suite.json","Pho-Nho-WebGL-V3.3-A2-suite.json"],
 ["version:'3.3-A1',order","version:'3.3-A2',order"],
 ["Canvas, V3.2-A3 và V3.3-A1 direct vector","Canvas, V3.3-A1 và V3.3-A2 island worker"],
 ["native:1,vector:1,probe:1","native:1,vector:1,worker:1,probe:1"],
 ["Preflight V3.3-A1","Preflight V3.3-A2"],
 ["if(order[i]==='V3.3-A1'&&!d.vector36","if(i&&!d.vector36"],
 ["d.summary.core=stats22","if(order[i]==='V3.3-A2'&&(!d.islandWorker37?.verified||!d.islandWorker37?.measuredSubmitted||!d.islandWorker37?.measuredApplied||d.islandWorker37.errors.length))d.assessment={status:'invalid',reason:'Worker chưa xử lý đảo trong pha đo hoặc lỗi'};\n  d.summary.core=stats22"],
 ["if(order[i]==='V3.3-A1'){","if(order[i]==='V3.3-A2'){"],
 ["if(order[i]==='V3.3-A1'&&loss","if(order[i]==='V3.3-A2'&&loss"]
 ];
 for(const [a,b] of edits){if(!s.includes(a))throw Error('suite37 '+a);s=s.split(a).join(b)}return s
}
function patch38(s,q){
 if(q.searchParams.get('arm')!=='C'||q.searchParams.get('worker')!=='1')return s;
 function sub(a,b){const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('A2.1 hook '+a.slice(0,110));s=s.slice(0,i)+b+s.slice(i+a.length)}
 sub("stage:'V3.3-A2'","stage:'V3.3-A2.1'");
 sub('const cache=new Map();let worker=null,job=null,id=0,disabled=false,skipped=false;',`const cache=new Map();let worker=null,job=null,id=0,disabled=false,skipped=false;
 const audit=[],fix=stats.fix38={waitingCallbacks:0,logicalRetries:0,measuredSteps:0,resumeYard:0,discardYard:0,suspendedYard:0,editedParity:0,editedFaces:0,verificationMs:0,errors:[]};
 let retry=null,retained=null;
 function sameKey(a,b){return !!a&&!!b&&a.length===b.length&&a.every((x,i)=>x===b[i])}
 function resumeYard(key){const yes=sameKey(retained,key);if(yes)fix.resumeYard++;else if(retained)fix.discardYard++;retained=null;return yes}
 function keepYard(key){if(key){retained=key;fix.suspendedYard++}}
 function verifyEdits(){
  for(const a of audit){const t=performance.now(),expected=islands432.detect(a.roads,a.size);fix.verificationMs+=performance.now()-t;
   if(JSON.stringify(expected)!==JSON.stringify(a.result)){fix.errors.push('edited parity mismatch: '+a.phase);continue}
   fix.editedParity++;fix.editedFaces+=expected.length
  }audit.length=0
 }`);
 sub('if(cache.size>=3)cache.delete(cache.keys().next().value);',`if(j.measured&&audit.length<4)audit.push({roads:j.roads,size:j.size,result:r.result,phase:j.phase});
    if(cache.size>=3)cache.delete(cache.keys().next().value);`);
 sub('roads:measured?null:roads,measured,phase:','roads,measured,phase:');
 sub('return {stats,get,get pending(){return !!job},get held(){return skipped},hold(){skipped=true;stats.heldFrames++;if(lab18.row)stats.measuredHeldFrames++},consume(cpu){',`return {stats,get,verifyEdits,resumeYard,keepYard,get pending(){return !!job},get held(){return skipped},
  get retry(){return retry!==null},
  skipWait(){fix.waitingCallbacks++;stats.heldFrames++;if(lab18.row)stats.measuredHeldFrames++},
  step(){if(lab18.running&&lab18.auto&&lab18.row)fix.measuredSteps++},
  resumeClock(){if(!retry)return false;state.timeOfDay=retry.hour;retry=null;fix.logicalRetries++;return true},
  hold(){skipped=true;if(lab18.running&&lab18.auto&&lab18.row&&retry===null)retry={hour:state.timeOfDay};stats.heldFrames++;if(lab18.row)stats.measuredHeldFrames++},consume(cpu){`);
 sub('function loop(ts) { pool21.frame=performance.now();pump21();',`function loop(ts) {
   if(lab18.running&&lab18.auto&&island37.pending&&!document.hidden){
     island37.skipWait();diag148.pending=Math.max(0,diag148.pending-1);lastTs=ts;queueLoop148();return;
   }
   pool21.frame=performance.now();pump21();`);
 sub('if(auto22()&&!lab18.row&&lab18.preFrames>=1&&!document.hidden&&','if(!island37.retry&&auto22()&&!lab18.row&&lab18.preFrames>=1&&!document.hidden&&');
 sub('const rawDt = lab18.running&&lab18.auto?(lab18.row?1/60:0):Math.min(CONFIG.render.maxDt, (ts - lastTs) / 1000);',`const retry38=island37.resumeClock();
    const rawDt = retry38?0:lab18.running&&lab18.auto?(lab18.row?1/60:0):Math.min(CONFIG.render.maxDt, (ts - lastTs) / 1000);`);
 sub('lastTs = ts;\n    animTime += rawDt;','lastTs = ts;\n    if(!retry38){island37.step();animTime += rawDt;');
 sub("      queueAutosave56();\n    }\n\n    // Update clock readout gently","      queueAutosave56();\n    }}\n\n    // Update clock readout gently");
 sub('const _drawRoadYardPass = (targetCtx, visFn, strip7=null) => {','let roadResume38=false,roadKey38=null;\n    const _drawRoadYardPass = (targetCtx, visFn, strip7=null) => {');
 sub('const near7=strip7?.near||visFn;let part7=mark56();\n      beginMarkings39();','const near7=strip7?.near||visFn;let part7=mark56(),j8;\n      if(!roadResume38){beginMarkings39();');
 sub("let j8=mark56();hwPaintJunction(targetCtx,[...diagScope212().cells.values()],diagCell204,yardNight461);add56('diagPaint8',j8);j8=mark56();","j8=mark56();hwPaintJunction(targetCtx,[...diagScope212().cells.values()],diagCell204,yardNight461);add56('diagPaint8',j8);}\n      j8=mark56();");
 sub("paintIslands432(targetCtx,yardNight461);add56('islands8',j8);j8=mark56();","paintIslands432(targetCtx,yardNight461);add56('islands8',j8);\n      if(island37.pending){island37.keepYard(roadKey38);return}\n      j8=mark56();");
 sub('roadYardCtx.setTransform(1, 0, 0, 1, 0, 0);\n        roadSplit33.resetYard(roadYardCanvas);roadYardCtx.clearRect(0, 0, _ryCW, _ryCH);',`roadKey38=roadSplit33.active()&&lab18.running&&lab18.auto&&!tyMode110?[roadYardCanvas,roadYardCtx,_ryCW,_ryCH,_ryScale,_ryOx,_ryOy,diagScope212(),state.grid,state.lanes237,state.curveRoads,trafficRoadRevision38,shadowCityRevision39,themeId420,gfxPreset,!!state.colorMode,yardNight461,hnLod430(),curbHatchLOD(),state.tool,state.undergroundView,_mvKey]:null;
        roadResume38=island37.resumeYard(roadKey38);
        if(!roadResume38){
          roadYardCtx.setTransform(1, 0, 0, 1, 0, 0);
          roadSplit33.resetYard(roadYardCanvas);roadYardCtx.clearRect(0, 0, _ryCW, _ryCH);
        }`);
 sub('if(island37.pending){roadYardDirty=true;return false} // do not upload a partial layer','if(island37.pending){roadYardDirty=true;if(!lab18.row)window.layers35=null;return false} // do not upload a partial layer');
 sub('lab18.i===lab18Order.length){\n   // Regression captures','lab18.i===lab18Order.length){\n   island37.verifyEdits();\n   // Regression captures');
 return s
}
function suite38(src){
 let s=suite37(src);
 const edits=[
 ["V3.3-A2","V3.3-A2.1"],
 ["3.3-A2-suite.json","3.3-A2.1-suite.json"],
 ["version:'3.3-A2',order","version:'3.3-A2.1',order"],
 ["pho-webgl-33-a2-island-v1-","pho-webgl-33-a21-island-v1-"],
 ["||d.islandWorker37.errors.length))","||d.islandWorker37.errors.length||!d.islandWorker37.fix38?.editedParity||d.islandWorker37.fix38.errors.length||d.islandWorker37.fix38.measuredSteps!==d.rows.reduce((n,r)=>n+r.frames,0)))"]
 ];
 // File name has already been renamed by the first substitution.
 for(const [a,b] of edits){if(!s.includes(a)){if(a==="3.3-A2-suite.json")continue;throw Error('suite38 '+a)}s=s.split(a).join(b)}
 return s
}
function meshJob39(){
 const stats={submitted:0,completed:0,applied:0,measuredSubmitted:0,measuredCompleted:0,measuredApplied:0,bytesIn:0,bytesOut:0,packMs:0,workerMs:0,roundTripMs:0,stale:0,fallbacks:0,rasterCold:0,errors:[],jobs:[],auditPass:0,auditMs:0};
 let w=null,serial=0,notify=null,disabled=false;const jobs=new Map(),audits=[];
 function fail(e){if(stats.errors.length<8)stats.errors.push(String(e));disabled=true;if(w)w.terminate();w=null;for(const j of jobs.values()){clearTimeout(j.timeout);j.done(null)}jobs.clear()}
 function init(){
  const src=tessellate34.toString()+'\n'+unpackRoad37.toString()+`\nself.onmessage=e=>{const {id,xy,offsets}=e.data;try{const t=performance.now(),rings=unpackRoad37(xy,offsets),verts=[],counts={convex:0,concave:0,winding:0,degenerate:0,area:0,packedArea:0,failures:[]};for(const p of rings){const q=tessellate34(p);if(!q.ok)throw Error(q.reason);if(verts.length+q.data.length>1000000)throw Error('buffer-limit');counts[q.kind]++;counts.area+=q.area;counts.packedArea+=q.packedArea||0;for(const x of q.data)verts.push(x)}const data=new Float32Array(verts);self.postMessage({id,data,counts,ms:performance.now()-t},[data.buffer])}catch(err){self.postMessage({id,error:String(err)})}};`;
  const url=URL.createObjectURL(new Blob([src],{type:'application/javascript'}));try{w=new Worker(url)}finally{URL.revokeObjectURL(url)}
  w.onerror=e=>fail(e.message||'mesh worker error');
  w.onmessage=e=>{
   const r=e.data,j=jobs.get(r.id);if(!j)return;jobs.delete(r.id);clearTimeout(j.timeout);
   if(r.error||!(r.data instanceof Float32Array)||!r.data.length||r.data.length%6){stats.fallbacks++;stats.errors.push(r.error||'invalid mesh');j.done(null);return}
   const elapsed=performance.now()-j.t;stats.completed++;if(j.measured)stats.measuredCompleted++;stats.bytesOut+=r.data.byteLength;stats.workerMs+=r.ms;stats.roundTripMs+=elapsed;
   stats.jobs.push({phase:j.phase,polygons:j.rings.length,triangles:r.data.length/6,workerMs:r.ms,roundTripMs:elapsed});
   if(audits.length<3)audits.push({rings:j.rings,data:r.data});
   j.done({data:r.data,worker39:true,measured:j.measured,counted:false});
   if(diagScope212()===j.scope){notify=j.scope;wake313()}else stats.stale++;
  }
 }
 function enqueue(rings,done){
  if(disabled||jobs.size>=2)return false;
  const t=performance.now(),packed=packRoad37(rings);if(!packed)return false;
  try{if(!w)init();const id=++serial,measured=!!lab18.row,bytes=packed.xy.byteLength+packed.offsets.byteLength;
   const job={scope:diagScope212(),rings,done,t:performance.now(),measured,phase:lab18.row?.name||'warmup',timeout:setTimeout(()=>fail('mesh worker timeout'),8000)};
   jobs.set(id,job);w.postMessage({id,...packed},[packed.xy.buffer,packed.offsets.buffer]);stats.submitted++;if(measured)stats.measuredSubmitted++;stats.bytesIn+=bytes;stats.packMs+=performance.now()-t;return true
  }catch(e){fail(e);return false}
 }
 function apply(mesh){if(mesh?.worker39&&!mesh.counted){mesh.counted=true;stats.applied++;if(lab18.row)stats.measuredApplied++}}
 function refresh(){if(!notify||island37.pending||island37.retry)return;if(notify===diagScope212()){markRoadYardDirty();v2.meshReady39();wake313()}else stats.stale++;notify=null}
 function verify(){for(const j of audits){const t=performance.now(),v=[];let valid=true;for(const p of j.rings){const r=tessellate34(p);if(!r.ok){valid=false;break}for(const x of r.data)v.push(x)}if(valid&&v.length===j.data.length&&v.every((x,i)=>x===j.data[i]))stats.auditPass++;else stats.errors.push('mesh parity mismatch');stats.auditMs+=performance.now()-t}audits.length=0}
 return {stats,enqueue,apply,refresh,verify,get pending(){return jobs.size>0}}
}
function patch39(s,q){
 if(q.searchParams.get('arm')!=='C'||q.searchParams.get('meshworker')!=='1')return s;
 function sub(a,b){const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('A2.2 hook '+a.slice(0,105));s=s.slice(0,i)+b+s.slice(i+a.length)}
 sub("stage:'V3.3-A2.1'","stage:'V3.3-A2.2'");
 sub('const roadSplit33=splitRoad33();',`${meshJob39.toString()}\nconst mesh39=meshJob39();\nconst roadSplit33=splitRoad33();`);
 sub('job={g,verts:[],bad:false}','job={g,verts:[],bad:false,rings:lab18.running&&lab18.auto&&!!lab18.row?[]:null}');
 sub('const points=p.map(a=>{const v=gridToIso(n.x+a[0],n.y+a[1]);return [v.x,v.y-z]}),q=tessellate34(points);',`const points=p.map(a=>{const v=gridToIso(n.x+a[0],n.y+a[1]);return [v.x,v.y-z]});
  if(job.rings){job.rings.push(points);return}
  meters.enter('meshTessellate39');let q;try{q=tessellate34(points)}finally{meters.leave()}`);
 sub('const mesh=!j.bad&&j.verts.length?{data:new Float32Array(j.verts)}:null;',`if(j.rings&&path&&typeof path==='object'){
   paths.set(path,null);
   if(mesh39.enqueue(j.rings,mesh=>paths.set(path,mesh))){mesh39.stats.rasterCold++;return false}
   mesh39.stats.fallbacks++;
   for(const p of j.rings){const q=tessellate34(p);if(!q.ok||j.verts.length+q.data.length>1000000){j.bad=true;break}for(const x of q.data)j.verts.push(x)}
  }else if(j.rings){for(const p of j.rings){const q=tessellate34(p);if(!q.ok||j.verts.length+q.data.length>1000000){j.bad=true;break}for(const x of q.data)j.verts.push(x)}}
  const mesh=!j.bad&&j.verts.length?{data:new Float32Array(j.verts)}:null;`);
 sub('stats.geometryReuses++;return cut(g,mesh,paint)','stats.geometryReuses++;const ok=cut(g,mesh,paint);if(ok)mesh39.apply(mesh);return ok');
 sub('if(!paths.has(path))return reject(\\\'path-not-captured\\\');'.replaceAll("\\'","'"),"if(!paths.has(path))return reject('path-not-captured');");
 sub('const mesh=paths.get(path);if(!mesh)return reject(\\\'cached-unsupported\\\');'.replaceAll("\\'","'"),"const mesh=paths.get(path);if(!mesh)return false;");
 sub('pool21.frame=performance.now();pump21();','mesh39.refresh();pool21.frame=performance.now();pump21();');
 sub('island37.verifyEdits();','island37.verifyEdits();mesh39.verify();');
 sub('driverSyncMs:null,islandWorker37:','driverSyncMs:null,meshWorker39:{...mesh39.stats},islandWorker37:');
 sub('native:{...ns34},islandWorker37:','native:{...ns34},meshWorker39:{...mesh39.stats},islandWorker37:');
 // Profile seven layer builds and the expensive post-layer marking/furniture passes separately.
 sub("const layer=(kind,col,z,terminal,inflate=0,record=false)=>{","const layer=(kind,col,z,terminal,inflate=0,record=false)=>{meters.enter('junctionLayer39:'+kind+(record?':record':':base'));try{");
 sub("if(!roadSplit33.finish(ctx,memo21?pen21:null,col)){if(memo21)ctx.fill(pen21);else ctx.fill()}pen21=ctx;","if(!roadSplit33.finish(ctx,memo21?pen21:null,col)){if(memo21)ctx.fill(pen21);else ctx.fill()}pen21=ctx;}finally{meters.leave()}");
 // Expose safe refresh of cached terrain; use existing native/raster painter, no partial tiles.
 const i=s.indexOf('function directV2(){'),j=s.indexOf('const v2=directV2();',i);let gl=s.slice(i,j);
 const anchor='},damage(changes){';
 if(!gl.includes(anchor))throw Error('mesh refresh anchor');
 gl=gl.replace(anchor,'},meshReady39(){for(const e of tiles.values())e.dirty=true},damage(changes){');
 s=s.slice(0,i)+gl+s.slice(j);return s
}
function suite39(src){
 let s=suite38(src);
 const edits=[
 ["q.get('reverse')==='1'?['Canvas','V3.3-A2.1','V3.3-A1']:['Canvas','V3.3-A1','V3.3-A2.1']","q.get('reverse')==='1'?['Canvas','V3.3-A2.2','V3.3-A2.1']:['Canvas','V3.3-A2.1','V3.3-A2.2']"],
 ["pho-webgl-33-a21-island-v1-","pho-webgl-33-a22-mesh-v1-"],
 ["worker:order[i]==='V3.3-A2.1'?'1':'0'","worker:i?'1':'0',meshworker:order[i]==='V3.3-A2.2'?'1':'0'"],
 ["native:1,vector:1,worker:1,probe:1","native:1,vector:1,worker:1,meshworker:1,probe:1"],
 ["if(order[i]==='V3.3-A2.1'&&(!d.islandWorker37","if(i&&(!d.islandWorker37"],
 ["d.summary.core=stats22","if(order[i]==='V3.3-A2.2'&&(!d.meshWorker39?.measuredSubmitted||!d.meshWorker39?.measuredCompleted||!d.meshWorker39?.measuredApplied||!d.meshWorker39.auditPass||d.meshWorker39.errors.length))d.assessment={status:'invalid',reason:'Mesh Worker chưa chạy đủ hoặc sai hình học'};\n  d.summary.core=stats22"],
 ["V3.3-A2.1-suite.json","V3.3-A2.2-suite.json"],
 ["version:'3.3-A2.1',order","version:'3.3-A2.2',order"],
 ["Preflight V3.3-A2.1","Preflight V3.3-A2.2"],
 ["Canvas, V3.3-A1 và V3.3-A2.1 island worker","Canvas, V3.3-A2.1 và V3.3-A2.2 mesh worker"]
 ];
 for(const [a,b] of edits){if(!s.includes(a))throw Error('suite39 '+a);s=s.split(a).join(b)}return s
}
function splitGroup40(mesh,counts){
 if(!mesh||!Array.isArray(counts)||counts.length!==4||counts.some(n=>!Number.isInteger(n)||n<=0)||!(mesh.ringEnds instanceof Uint32Array)||!(mesh.data instanceof Float32Array)||counts.reduce((a,b)=>a+b,0)!==mesh.ringEnds.length)return null;
 let prev=0;for(const end of mesh.ringEnds){if(end<prev||end%6||end>mesh.data.length)return null;prev=end}if(prev!==mesh.data.length)return null;
 const parts=[];let ring=0,start=0;
 for(const n of counts){ring+=n;const end=mesh.ringEnds[ring-1];if(end<=start)return null;parts.push({data:mesh.data.subarray(start,end),group:mesh});start=end}
 return parts
}
function patch40(s,q){
 if(q.searchParams.get('arm')!=='C'||q.searchParams.get('multi')!=='1')return s;
 function sub(a,b){const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('A2.3 hook '+a.slice(0,120));s=s.slice(0,i)+b+s.slice(i+a.length)}
 function range(a,b,x){const i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<i)throw Error('A2.3 range '+a);sub(s.slice(i,j),x)}
 sub("stage:'V3.3-A2.2'","stage:'V3.3-A2.3'");
 sub('function splitRoad33(){',splitGroup40.toString()+'\nfunction splitRoad33(){');
 sub('let capture=null,job=null,groundPrefix=null,output=null;',`let capture=null,job=null,groundPrefix=null,output=null,group40=null;
 const names40=['curb','gutter','asphalt-outline','asphalt'];
 const multi40=stats.multi40={queued:0,ready:0,failed:0,rasterPasses:0,nativePasses:0,measuredNativePasses:0,polygonCounts:[0,0,0,0],reusedPolygons:0};
 function slot40(kind,record){return kind==='curb'?0:kind==='gutter'?1:kind==='asphalt'?(record?3:2):-1}`);
 range(' function start(g,kind,record,paint){',' function blit(g,src,args,clip){',` function plan(g,cached,memo,paints){
  group40=null;job=null;
  if(!target(g)||!memo)return;
  const colors=paints.map(helper.color);if(colors.some(c=>!c))return;
  if(!cached){group40={g,capture:true,entries:[]};return}
  const parts=cached.paths.slice(3,7).map(p=>paths.get(p));
  if(parts.length!==4||parts.some(p=>!p||!p.data?.length)){multi40.rasterPasses++;return}
  // Do not split unless every material is ready and all blend/transform guards pass.
  if(g.globalAlpha!==1||g.globalCompositeOperation!=='source-over'||g.shadowBlur||g.shadowOffsetX||g.shadowOffsetY||(g.filter&&g.filter!=='none'))return;
  const m=g.getTransform();if(m.b||m.c||m.a<=0||m.d<=0)return;
  if(g.canvas.width*g.canvas.height>13*1048576)return;
  let prefix;try{prefix=copy(g.canvas,null)}catch(e){stats.errors.push(String(e));return}
  const layers=parts.map((p,i)=>({data:p.data,col:colors[i],material:names40[i]}));
  clear(g);yards.set(g.canvas,{prefix,mesh:{layers}});group40={g,active:true};
  stats.splits++;stats.geometryReuses+=4;multi40.nativePasses++;if(lab18.row)multi40.measuredNativePasses++;
  mesh39.apply(parts[0].group)
 }
 function start(g,kind,record,paint){
  job=null;const slot=slot40(kind,record);
  if(slot<0||!group40?.capture||group40.g!==g)return;
  job={g,slot,rings:[]}
 }
 function poly(n,p,z){
  if(!job)return;
  const points=p.map(a=>{const v=gridToIso(n.x+a[0],n.y+a[1]);return [v.x,v.y-z]});
  job.rings.push(points)
 }
 function finish(g,path,paint){
  const j=job;job=null;if(!j)return false;
  if(!path||!group40?.capture||group40.g!==g)return false;
  paths.set(path,null);group40.entries[j.slot]={path,rings:j.rings};
  if(j.slot!==3)return false;
  const entries=group40.entries;
  if(entries.length!==4||entries.some(e=>!e||!e.rings.length))return false;
  const counts=entries.map(e=>e.rings.length),rings=entries.flatMap(e=>e.rings);
  counts.forEach((n,i)=>multi40.polygonCounts[i]+=n);
  const done=mesh=>{
   const parts=splitGroup40(mesh,counts);
   if(!parts){multi40.failed++;return}
   entries.forEach((e,i)=>paths.set(e.path,parts[i]));multi40.ready++;stats.geometryBuilds+=4;multi40.reusedPolygons+=mesh.reused||0;
  };
  if(mesh39.enqueue(rings,done)){multi40.queued++;mesh39.stats.rasterCold++;multi40.rasterPasses++}
  else{multi40.failed++;mesh39.stats.fallbacks++}
  // Cold path stays the complete original raster, never a partially split yard.
  return false
 }
 function replay(g,path,kind,record,paint){return slot40(kind,record)>=0&&group40?.active===true&&group40.g===g}
`);
 sub('return {stats,target,resetYard,start,poly,finish,replay,blit,','return {stats,target,resetYard,plan,start,poly,finish,replay,blit,');
 sub('begin(g){capture=g;output=null;job=null},','begin(g){capture=g;output=null;job=null;group40=null},');
 sub("layer('curb',color?CONFIG.map.curbStoneLight:'#c7c5bd',SIDEWALK_ELEV,capCurb);",`const asphaltColor=tyMode110?noirRoadFill116('road'):(color?asphalt184(night):'#e0e0d8');
      roadSplit33.plan(ctx,cached21,memo21,[color?CONFIG.map.curbStoneLight:'#c7c5bd',color?CONFIG.map.curbGutterColor:'#b8b5ae',tyMode110?'#3a414b':color?'#686b70':'#9b9991',asphaltColor]);
      layer('curb',color?CONFIG.map.curbStoneLight:'#c7c5bd',SIDEWALK_ELEV,capCurb);`);
 sub("const asphaltColor=tyMode110?noirRoadFill116('road'):(color?asphalt184(night):'#e0e0d8');\n      layer('asphalt',","layer('asphalt',");
 // Batched worker returns exact per-ring boundaries and reuses only byte-identical input polygons.
 sub("rings=unpackRoad37(xy,offsets),verts=[],counts=", "rings=unpackRoad37(xy,offsets),verts=[],ends=new Uint32Array(rings.length),memo=new Map();let reused=0,ri=0;const counts=");
 sub("for(const p of rings){const q=tessellate34(p);if(!q.ok)throw Error(q.reason);if(verts.length+q.data.length>1000000)throw Error('buffer-limit');", "for(const p of rings){const key=JSON.stringify(p);let q=memo.get(key);if(q)reused++;else{q=tessellate34(p);memo.set(key,q)}if(!q.ok)throw Error(q.reason);if(verts.length+q.data.length>1500000)throw Error('buffer-limit');");
 sub("for(const x of q.data)verts.push(x)}const data=new Float32Array(verts);self.postMessage({id,data,counts,ms:performance.now()-t},[data.buffer])","for(const x of q.data)verts.push(x);ends[ri++]=verts.length}const data=new Float32Array(verts);self.postMessage({id,data,ringEnds:ends,reused,counts,ms:performance.now()-t},[data.buffer,ends.buffer])");
 sub("r.data.length%6){stats.fallbacks++","r.data.length%6||!(r.ringEnds instanceof Uint32Array)||r.ringEnds.length!==j.rings.length){stats.fallbacks++");
 sub("stats.bytesOut+=r.data.byteLength;","stats.bytesOut+=r.data.byteLength+r.ringEnds.byteLength;");
 sub("triangles:r.data.length/6,workerMs:r.ms","triangles:r.data.length/6,reused:r.reused,workerMs:r.ms");
 sub("audits.push({rings:j.rings,data:r.data})","audits.push({rings:j.rings,data:r.data,ringEnds:r.ringEnds})");
 sub("j.done({data:r.data,worker39:true,measured:j.measured,counted:false});","j.done({data:r.data,ringEnds:r.ringEnds,reused:r.reused,worker39:true,measured:j.measured,counted:false});");
 sub("for(const p of j.rings){const r=tessellate34(p);if(!r.ok){valid=false;break}for(const x of r.data)v.push(x)}","for(let i=0;i<j.rings.length;i++){const r=tessellate34(j.rings[i]);if(!r.ok){valid=false;break}for(const x of r.data)v.push(x);if(v.length!==j.ringEnds[i]){valid=false;break}}");
 // Four material passes, still one prefix/suffix texture pair. Same tile scissor.
 sub("const source=e.mesh.data;","for(const material of e.mesh.layers){const source=material.data;");
 sub("g.uniform4f(paint,...e.mesh.col);","g.uniform4f(paint,...material.col);");
 sub("const chunks=chunkMesh35();stats.chunk35=chunks.stats;","const chunks=chunkMesh35();stats.chunk35=chunks.stats;stats.material40={};stats.measuredMaterial40={};");
 sub("stats.draws++;stats.triangles+=d.length/6;","stats.draws++;stats.triangles+=d.length/6;stats.material40[material.material]=(stats.material40[material.material]||0)+d.length/6;if(measured)stats.measuredMaterial40[material.material]=(stats.measuredMaterial40[material.material]||0)+d.length/6;");
 sub("if(measured){stats.measuredDraws++;stats.measuredTriangles+=d.length/6;if(lastMeasured!==frame){lastMeasured=frame;stats.measuredFrames++}}\n   }","if(measured){stats.measuredDraws++;stats.measuredTriangles+=d.length/6;if(lastMeasured!==frame){lastMeasured=frame;stats.measuredFrames++}}\n   }}");
 // Preflight must see all four materials on the actual map, not just worker output.
 sub("if(t<lab18.warmUntil||lab18.preFrames<2||island37.pending||","if(t<lab18.warmUntil||lab18.preFrames<2||island37.pending||((mesh39.pending||Object.keys(v2.stats.native33.material40).length<4)&&t-lab18.warmStart<30000)||");
 sub("valid34=island37.stats.verified","valid34=Object.keys(ns34.material40).length===4&&roadSplit33.stats.multi40.ready>0&&!mesh39.stats.errors.length&&island37.stats.verified");
 return s
}
function suite40(src){
 let s=suite39(src);
 const edits=[
 ["q.get('reverse')==='1'?['Canvas','V3.3-A2.2','V3.3-A2.1']:['Canvas','V3.3-A2.1','V3.3-A2.2']","q.get('reverse')==='1'?['Canvas','V3.3-A2.3','V3.3-A2.2']:['Canvas','V3.3-A2.2','V3.3-A2.3']"],
 ["pho-webgl-33-a22-mesh-v1-","pho-webgl-33-a23-material-v1-"],
 ["meshworker:order[i]==='V3.3-A2.2'?'1':'0'","meshworker:i?'1':'0',multi:order[i]==='V3.3-A2.3'?'1':'0'"],
 ["native:1,vector:1,worker:1,meshworker:1,probe:1","native:1,vector:1,worker:1,meshworker:1,multi:1,probe:1"],
 ["if(order[i]==='V3.3-A2.2'&&(!d.meshWorker39","if(i&&(!d.meshWorker39"],
 ["d.summary.core=stats22","if(order[i]==='V3.3-A2.3'&&(Object.keys(d.nativeRoad33?.measuredMaterial40||{}).length!==4||!d.nativeRoad33.split.multi40?.measuredNativePasses||d.nativeRoad33.split.multi40.failed))d.assessment={status:'invalid',reason:'Thiếu một trong bốn lớp GPU hoặc lỗi batch'};\n  d.summary.core=stats22"],
 ["V3.3-A2.2-suite.json","V3.3-A2.3-suite.json"],
 ["version:'3.3-A2.2',order","version:'3.3-A2.3',order"],
 ["Preflight V3.3-A2.2","Preflight V3.3-A2.3"],
 ["Canvas, V3.3-A2.1 và V3.3-A2.2 mesh worker","Canvas, V3.3-A2.2 và V3.3-A2.3 four materials"],
 ["if(order[i]==='V3.3-A2.1'){","if(order[i]==='V3.3-A2.3'){"]
 ];
 for(const [a,b] of edits){if(!s.includes(a))throw Error('suite40 '+a);s=s.split(a).join(b)}
 s=s.replaceAll("order[i]==='V3.3-A2.1'&&loss","order[i]==='V3.3-A2.3'&&loss");
 return s
}
function patch41(s,q){
 if(q.searchParams.get('arm')!=='C'||q.searchParams.get('multi')!=='1'||q.searchParams.get('fix41')!=='1')return s;
 function sub(a,b){const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('A2.3.1 hook '+a.slice(0,100));s=s.slice(0,i)+b+s.slice(i+a.length)}
 sub("stage:'V3.3-A2.3'","stage:'V3.3-A2.3.1'");
 sub('get retry(){return retry!==null},','get retry(){return retry!==null},get retainedYard(){return retained!==null},');
 sub('let w=null,serial=0,notify=null,disabled=false;const jobs=new Map(),audits=[];','let w=null,serial=0,notify=null,disabled=false;const jobs=new Map(),audits=[];\n const fix=stats.fix41={deferredResume:0,refreshes:0,forcedRetries:0};let promoted=null,attempts=0;');
 sub("function refresh(){if(!notify||island37.pending||island37.retry)return;if(notify===diagScope212()){markRoadYardDirty();v2.meshReady39();wake313()}else stats.stale++;notify=null}",`function refresh(){
  if(island37.pending||island37.retry||island37.retainedYard){if(notify)fix.deferredResume++;return}
  const scope=diagScope212();
  if(notify){if(notify===scope){promoted=scope;attempts=0;fix.refreshes++;markRoadYardDirty();layer65.key='';v2.meshReady39();wake313()}else stats.stale++;notify=null;return}
  // A completed batch must survive any other dirty flag consumer. Bounded retries,
  // no continuous full-map invalidation and no promotion for obsolete topology.
  if(promoted===scope&&roadSplit33.hasReady41(scope)&&!roadSplit33.hasApplied41(scope)&&attempts<3){
    attempts++;fix.forcedRetries++;markRoadYardDirty();layer65.key='';v2.meshReady39();wake313()
  }
 }`);
 sub("const names40=['curb','gutter','asphalt-outline','asphalt'];","const names40=['curb','gutter','asphalt-outline','asphalt'];\n const ready41=new WeakSet(),applied41=new WeakSet();");
 sub('reusedPolygons:0};','reusedPolygons:0,plan41:{calls:0,notTarget:0,noMemo:0,cold:0,missing:0,paint:0,blend:0,transform:0,budget:0}};');
 sub('if(!target(g)||!memo)return;\n  const colors=paints.map(helper.color);if(colors.some(c=>!c))return;\n  if(!cached){group40={g,capture:true,entries:[]};return}','multi40.plan41.calls++;\n  if(!target(g)){multi40.plan41.notTarget++;return}if(!memo){multi40.plan41.noMemo++;return}\n  const colors=paints.map(helper.color);if(colors.some(c=>!c)){multi40.plan41.paint++;return}\n  if(!cached){multi40.plan41.cold++;group40={g,capture:true,entries:[],scope:diagScope212()};return}');
 sub('parts.some(p=>!p||!p.data?.length)){multi40.rasterPasses++;return}','parts.some(p=>!p||!p.data?.length)){multi40.plan41.missing++;multi40.rasterPasses++;return}');
 sub("if(g.globalAlpha!==1||g.globalCompositeOperation!=='source-over'||g.shadowBlur||g.shadowOffsetX||g.shadowOffsetY||(g.filter&&g.filter!=='none'))return;\n  const m=g.getTransform();if(m.b||m.c||m.a<=0||m.d<=0)return;\n  if(g.canvas.width*g.canvas.height>13*1048576)return;","if(g.globalAlpha!==1||g.globalCompositeOperation!=='source-over'||g.shadowBlur||g.shadowOffsetX||g.shadowOffsetY||(g.filter&&g.filter!=='none')){multi40.plan41.blend++;return}\n  const m=g.getTransform();if(m.b||m.c||m.a<=0||m.d<=0){multi40.plan41.transform++;return}\n  if(g.canvas.width*g.canvas.height>13*1048576){multi40.plan41.budget++;return}");
 sub('mesh39.apply(parts[0].group)','applied41.add(diagScope212());mesh39.apply(parts[0].group)');
 sub('const entries=group40.entries;','const entries=group40.entries,scope41=group40.scope;');
 sub('entries.forEach((e,i)=>paths.set(e.path,parts[i]));multi40.ready++;','entries.forEach((e,i)=>paths.set(e.path,parts[i]));ready41.add(scope41);applied41.delete(scope41);multi40.ready++;');
 sub('return {stats,target,resetYard,plan,start,poly,finish,replay,blit,','return {stats,target,resetYard,plan,start,poly,finish,replay,blit,hasReady41:s=>ready41.has(s),hasApplied41:s=>applied41.has(s),');
 // If the retained yard was built with raster, finish it before a promotion. Force the next
 // warm frame to render, rather than going into sprite-only preparation.
 sub('if(!island37.retry&&auto22()&&!lab18.row&&lab18.preFrames>=1&&!document.hidden&&','if(!island37.retry&&!roadSplit33.hasReady41(diagScope212())&&auto22()&&!lab18.row&&lab18.preFrames>=1&&!document.hidden&&');
 return s
}
function suite41(src){
 let s=suite40(src);
 // Preserve A2.2 as control, change only the new candidate name and selector.
 s=s.replaceAll("V3.3-A2.3","V3.3-A2.3.1").replaceAll("version:'3.3-A2.3',order","version:'3.3-A2.3.1',order").replaceAll("pho-webgl-33-a23-material-v1-","pho-webgl-33-a231-material-v1-");
 const a="multi:order[i]==='V3.3-A2.3.1'?'1':'0'";
 if(!s.includes(a))throw Error('suite41 selector');
 s=s.replace(a,a+",fix41:order[i]==='V3.3-A2.3.1'?'1':'0'").replace("multi:1,probe:1","multi:1,fix41:1,probe:1");
 return s
}
function chunkWorld42(){
 const side=1024,indices=new WeakMap(),stats={side,builds:0,chunks:0,sourceTriangles:0,storedTriangles:0,queries:0,peakVisibleBytes:0,visibleOverBudget:0};
 function build(data){
  let map=indices.get(data);if(map)return map;
  map=new Map();for(let i=0;i<data.length;i+=6){
   const l=Math.min(data[i],data[i+2],data[i+4]),r=Math.max(data[i],data[i+2],data[i+4]),t=Math.min(data[i+1],data[i+3],data[i+5]),b=Math.max(data[i+1],data[i+3],data[i+5]);
   for(let y=Math.floor(t/side);y<=Math.floor(b/side);y++)for(let x=Math.floor(l/side);x<=Math.floor(r/side);x++){
    const key=x+','+y;let c=map.get(key);if(!c){c={key,box:[x*side,y*side,(x+1)*side,(y+1)*side],verts:[]};map.set(key,c)}
    for(let k=0;k<6;k++)c.verts.push(data[i+k])
   }
  }
  for(const c of map.values()){c.data=new Float32Array(c.verts);delete c.verts;stats.storedTriangles+=c.data.length/6}
  stats.builds++;stats.sourceTriangles+=data.length/6;stats.chunks+=map.size;indices.set(data,map);return map
 }
 function query(data,l,t,r,b){const map=build(data),out=[];stats.queries++;for(let y=Math.floor(t/side);y<=Math.floor(b/side);y++)for(let x=Math.floor(l/side);x<=Math.floor(r/side);x++){const c=map.get(x+','+y);if(c)out.push(c)}return out}
 return {query,stats}
}
function profileLoop42(){
 let active=null,lastEnd=null,serial=0;
 function begin(){const now=performance.now();active={start:now,at:now,between:lastEnd===null?null:Math.max(0,now-lastEnd),phases:{},row:null,phase:'entry',serial:++serial,counters:null};}
 function mark(name){if(!active)return;const now=performance.now();const p=active.phase;active.phases[p]=(active.phases[p]||0)+now-active.at;active.at=now;active.phase=name}
 function snapshot(){const n=v2.stats.native33,c=n?.chunk42;return {meshBuilds:roadSplit33.stats.geometryBuilds,chunkBuilds:c?.builds||0,vboUploads:n?.bufferUploads||0,vboEvictions:n?.bufferEvictions||0,groundUploads:v2.stats.groundUploads||0,textureBytes:v2.stats.uploadBytes||0}}
 function attach(row){if(active&&row){active.row=row;active.counters=snapshot();mark('postTick')}}
 function end(){if(!active)return;mark('end');const a=active;active=null;const now=a.at;lastEnd=now;if(!a.row)return;const c=snapshot(),delta={};for(const k in c)delta[k]=c[k]-a.counters[k];
  const total=now-a.start,covered=Object.values(a.phases).reduce((x,y)=>x+y,0);(a.row.profile42??=[]).push({serial:a.serial,callbackMs:total,outsideCallbackMs:a.between,phases:a.phases,residualMs:total-covered,counters:delta})
 }
 return {begin,mark,attach,end}
}
function patch42(s,q){
 if(q.searchParams.get('arm')!=='C')return s;
 const candidate=q.searchParams.get('world42')==='1';
 function sub(a,b){const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('V4 hook '+a.slice(0,120));s=s.slice(0,i)+b+s.slice(i+a.length)}
 // Both WebGL arms get the identical callback profiler and extended warmup.
 sub('const meters=(function probe22(){',profileLoop42.toString()+'\nconst prof42=profileLoop42();\nconst meters=(function probe22(){');
 const loopStart=s.indexOf('function loop(ts) {'),loopEnd=s.indexOf('// --- [HẾT 7. GAME LOOP]',loopStart);if(loopStart<0||loopEnd<0)throw Error('loop');
 let loop=s.slice(loopStart,loopEnd);
 function lr(a,b){const i=loop.indexOf(a);if(i<0||i!==loop.lastIndexOf(a))throw Error('loop42 '+a);loop=loop.slice(0,i)+b+loop.slice(i+a.length)}
 lr('function loop(ts) {','function loop(ts){prof42.begin();try{return loopBody42(ts)}finally{prof42.end()}}\n  function loopBody42(ts) {');
 lr('lab192Auto(ts);','prof42.mark("autoAndCamera");lab192Auto(ts);');
 lr('diagStart148(ts);const cpu56=','prof42.mark("tickAndMaintenance");diagStart148(ts);prof42.attach(lab18.running?lab18.row:null);prof42.mark("simulation");const cpu56=');
 lr('const ui149=mark56();','prof42.mark("uiAndAutosave");const ui149=mark56();');
 lr('const sliderFrame311=lanes237.serviceSlider311();','prof42.mark("renderDecision");const sliderFrame311=lanes237.serviceSlider311();');
 lr('const _start45=performance.now(),r56=mark56();renderTerrain53(animTime);','prof42.mark("render");const _start45=performance.now(),r56=mark56();renderTerrain53(animTime);prof42.mark("afterRender");');
 lr('lanes237.paintLens367();','prof42.mark("lens");lanes237.paintLens367();prof42.mark("reportAndSchedule");');
 lr('performance.now()<lab18.warmStart+12000&&v2.prepare()','performance.now()<lab18.warmStart+30000&&v2.prepare()');
 s=s.slice(0,loopStart)+loop+s.slice(loopEnd);
 sub('frameMs:q.intervals,', 'frameMs:q.intervals,profile42:q.profile42||[],');
 sub('const ns34=v2.stats.native33,fixture34=labFillStats18(),valid34=', 'const ns34=v2.stats.native33,fixture34=labFillStats18(),warm42=v2.stats.nightPreparation,valid34=!!warm42&&warm42.cursor===warm42.total&&');
 // Wait for actual prewarm completion instead of just two warm frames.
 const tickStart=s.indexOf('function lab18Tick(ts)'),tickEnd=s.indexOf('function lab18End(',tickStart);
 let tick=s.slice(tickStart,tickEnd);
 const needle='if(t<lab18.warmUntil||lab18.preFrames<2';
 if(!tick.includes(needle))throw Error('warm gate');
 tick=tick.replace(needle,needle+'||((!v2.stats.nightPreparation||v2.stats.nightPreparation.cursor<v2.stats.nightPreparation.total)&&t-lab18.warmStart<30000)');
 tick=tick.replace('warmFrames:lab18.preFrames,','warmPreparation42:v2.stats.nightPreparation||null,warmFrames:lab18.preFrames,');
 s=s.slice(0,tickStart)+tick+s.slice(tickEnd);
 if(!candidate)return s;
 sub("stage:'V3.3-A1'","stage:'V4.0'");
 sub('function nativeRoadGL33(g){',chunkWorld42.toString()+'\nfunction nativeRoadGL33(g){');
 sub('const chunks=chunkMesh35();stats.chunk35=chunks.stats;', 'const chunks=chunkWorld42();stats.chunk42=chunks.stats;const budget42=12*1048576;');
 const start=s.indexOf('   for(const e of tiles){',s.indexOf('function nativeRoadGL33(g){')),end=s.indexOf('\n  }finally{g.disable(g.SCISSOR_TEST)',start);
 if(start<0||end<0)throw Error('draw body');
 const newDraw=`   const jobs=[],pinned=new Set();
   meters.enter('chunkLookup42');
   try{for(const e of tiles){
    if(!e.mesh)continue;const a=[Math.max(e.px,e.clip[0]),Math.max(e.py,e.clip[1]),Math.min(e.px+e.side,e.clip[2]),Math.min(e.py+e.side,e.clip[3])];if(a[2]<=a[0]||a[3]<=a[1])continue;
    const source=e.mesh.data;stats.sourceTrianglesSubmitted+=source.length/6;if(measured)stats.measuredSourceTriangles+=source.length/6;
    for(const c of chunks.query(source,...a)){
     const clip=pixelClip33(a,c.box,world,width,height);if(!clip)continue;
     jobs.push({d:c.data,clip,col:e.mesh.col});pinned.add(c.data)
    }
   }}finally{meters.leave()}
   let visibleBytes=0;for(const d of pinned)visibleBytes+=d.byteLength;
   chunks.stats.peakVisibleBytes=Math.max(chunks.stats.peakVisibleBytes,visibleBytes);
   if(visibleBytes>budget42){chunks.stats.visibleOverBudget++;throw Error('V4 visible chunk VBO budget')}
   // Pin the entire visible working set. Evict only non-visible buffers and only on a real miss.
   for(const {d,clip,col} of jobs){
    let b=cache.get(d);
    if(b){stats.bufferHits++;cache.delete(d);cache.set(d,b)}
    else{
     meters.enter('chunkVBO42');try{
     if(stats.bufferBytes+d.byteLength>budget42){
      const target=Math.max(visibleBytes,budget42*.75);
      for(const [old,buf] of cache){
       if(stats.bufferBytes+d.byteLength<=target)break;
       if(pinned.has(old))continue;g.deleteBuffer(buf);cache.delete(old);stats.bufferBytes-=old.byteLength;stats.bufferEvictions++
      }
     }
     if(stats.bufferBytes+d.byteLength>budget42)throw Error('V4 cache pin invariant');
     b=g.createBuffer();if(!b)throw Error('mesh VBO allocation');g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,d,g.STATIC_DRAW);cache.set(d,b);stats.bufferBytes+=d.byteLength;stats.bufferUploads++;stats.bufferUploadBytes+=d.byteLength;
     }finally{meters.leave()}
    }
    g.bindBuffer(g.ARRAY_BUFFER,b);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,8,0);
    g.scissor(...clip);g.uniform4f(paint,...col);g.drawArrays(g.TRIANGLES,0,d.length/2);
    if(!stats.draws&&g.getError()!==g.NO_ERROR)throw Error('direct mesh draw failed');
    stats.draws++;stats.triangles+=d.length/6;if(lastFrame!==frame){lastFrame=frame;stats.frames++}
    if(measured){stats.measuredDraws++;stats.measuredTriangles+=d.length/6;if(lastMeasured!==frame){lastMeasured=frame;stats.measuredFrames++}}
   }`;
 s=s.slice(0,start)+newDraw+s.slice(end);
 sub('meshVBOBudget:4*1048576','meshVBOBudget:12*1048576');
 sub("if(stats.estimatedBytes>184*1048576)throw Error('184 MiB budget');","if(stats.estimatedBytes>192*1048576)throw Error('192 MiB budget');");
 // Break down the renderer itself with existing exclusive meter nesting.
 sub('function render(animTime) {','function render(animTime){meters.enter(terrain53.capture?"terrainRender42":"foregroundRender42");try{return renderBody42(animTime)}finally{meters.leave()}}\n  function renderBody42(animTime) {');
 sub('const layer=(kind,col,z,terminal,inflate=0,record=false)=>{','const layer=(kind,col,z,terminal,inflate=0,record=false)=>{meters.enter("junctionLayer42:"+kind+(record?":record":":base"));try{');
 sub("if(!roadSplit33.finish(ctx,memo21?pen21:null,col)){if(memo21)ctx.fill(pen21);else ctx.fill()}pen21=ctx;","if(!roadSplit33.finish(ctx,memo21?pen21:null,col)){if(memo21)ctx.fill(pen21);else ctx.fill()}pen21=ctx;}finally{meters.leave()}");
 return s
}
function suite42(src){
 let s=suite39(src);
 const changes=[
 ["q.get('reverse')==='1'?['Canvas','V3.3-A2.2','V3.3-A2.1']:['Canvas','V3.3-A2.1','V3.3-A2.2']","q.get('reverse')==='1'?['Canvas','V4.0','V3.3-A2.2']:['Canvas','V3.3-A2.2','V4.0']"],
 ["pho-webgl-33-a22-mesh-v1-","pho-webgl-v40-worldchunks-v1-"],
 ["worker:i?'1':'0',meshworker:order[i]==='V3.3-A2.2'?'1':'0'","worker:order[i]==='V3.3-A2.2'?'1':'0',meshworker:order[i]==='V3.3-A2.2'?'1':'0',world42:order[i]==='V4.0'?'1':'0'"],
 ["native:1,vector:1,worker:1,meshworker:1,probe:1","native:1,vector:1,worker:0,meshworker:0,world42:1,probe:1"],
 ["if(i&&(!d.islandWorker37","if(order[i]==='V3.3-A2.2'&&(!d.islandWorker37"],
 ["V3.3-A2.2-suite.json","V4.0-suite.json"],
 ["version:'3.3-A2.2',order","version:'4.0',order"],
 ["Preflight V3.3-A2.2","Preflight V4.0"],
 ["Canvas, V3.3-A2.1 và V3.3-A2.2 mesh worker","Canvas, V3.3-A2.2 và V4.0 world chunks"],
 ["if(order[i]==='V3.3-A2.1'){","if(order[i]==='V4.0'){"],
 ["if(order[i]==='V3.3-A2.1'&&loss","if(order[i]==='V4.0'&&loss"],
 ["d.summary.core=stats22","if(i&&(!d.preflight34?.warmPreparation42||d.preflight34.warmPreparation42.cursor!==d.preflight34.warmPreparation42.total||d.rows.some(r=>!r.profile42?.length)))d.assessment={status:'invalid',reason:'Warmup/profiler chưa đủ'};\n  if(order[i]==='V4.0'&&(!d.nativeRoad33.chunk42?.builds||d.nativeRoad33.chunk42.visibleOverBudget))d.assessment={status:'invalid',reason:'Chunk VBO chưa hoạt động hoặc vượt ngân sách'};\n  d.summary.core=stats22"]
 ];
 for(const [a,b] of changes){if(!s.includes(a))throw Error('suite42 '+a);s=s.split(a).join(b)}return s
}
function regional43(){
 const stats={sampleHits:0,sampleMisses:0,cornerHits:0,cornerMisses:0,evictions:0,bytes:0},cache=new Map(),limit=16*1048576;
 function get(key,kind,fn){
  const old=cache.get(key);if(old){stats[kind+'Hits']++;cache.delete(key);cache.set(key,old);return old.value}
  stats[kind+'Misses']++;const value=fn(),bytes=key.length*2+(value instanceof Uint8Array?value.byteLength:JSON.stringify(value).length*2)+96;
  if(bytes<=limit){while(cache.size&&stats.bytes+bytes>limit){const k=cache.keys().next().value;stats.bytes-=cache.get(k).bytes;cache.delete(k);stats.evictions++}cache.set(key,{value,bytes});stats.bytes+=bytes}
  return value
 }
 function samples(index,k,size,R,contains){
  const key=JSON.stringify(['sample',size,R,k,index.get(k)||[]]);
  return get(key,'sample',()=>{const a=new Uint8Array(R*R),x=k%size,y=Math.floor(k/size);
   for(let j=0;j<R;j++)for(let i=0;i<R;i++)a[j*R+i]=contains(index,(x*R+i+.5)/R-.5,(y*R+j+.5)/R-.5)?1:2;return a})
 }
 function corners(index,centers,size,compute){
  const seen=new Set(),out=[];
  for(const c of centers){
   const ids=new Map(),polys=[],buckets=[];
   // Candidate rays originate within 1.34 cells and sample <= .52+.016
   // farther. Three-cell halo covers every rounded lookup and the +/-2 edge search.
   for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
    const x=Math.round(c.x)+dx,y=Math.round(c.y)+dy;if(x<0||y<0||x>=size||y>=size)continue;
    const k=y*size+x,list=index.get(k);if(!list?.length)continue;
    const row=[];for(const p of list){let id=ids.get(p);if(id===undefined){id=polys.length;ids.set(p,id);polys.push(p)}row.push(id)}buckets.push([k,row])
   }
   const key=JSON.stringify(['corner',size,c.x,c.y,polys,buckets]);
   const records=get(key,'corner',()=>compute(index,[c],true));
   for(const {sig,points} of records){if(seen.has(sig))continue;seen.add(sig);out.push(points.map(p=>p.slice()))}
  }
  return out
 }
 return {stats,samples,corners}
}
function chunkWorld43(){
 const side=512,indices=new WeakMap(),history=new Map(),stats={side,builds:0,chunks:0,sourceTriangles:0,storedTriangles:0,queries:0,peakVisibleBytes:0,visibleOverBudget:0,unchangedChunks:0,changedChunks:0,removedChunks:0,historyBytes:0,mergedJobs:0};
 function build(data){
  let map=indices.get(data);if(map)return map;
  map=new Map();for(let i=0;i<data.length;i+=6){
   const l=Math.min(data[i],data[i+2],data[i+4]),r=Math.max(data[i],data[i+2],data[i+4]),t=Math.min(data[i+1],data[i+3],data[i+5]),b=Math.max(data[i+1],data[i+3],data[i+5]);
   for(let y=Math.floor(t/side);y<=Math.floor(b/side);y++)for(let x=Math.floor(l/side);x<=Math.floor(r/side);x++){
    const key=x+','+y;let c=map.get(key);if(!c){c={key,box:[x*side,y*side,(x+1)*side,(y+1)*side],verts:[]};map.set(key,c)}
    for(let k=0;k<6;k++)c.verts.push(data[i+k])
   }
  }
  let bytes=0;
  for(const c of map.values()){
   const next=new Float32Array(c.verts),old=history.get(c.key);delete c.verts;
   const match=old?.find(a=>a.length===next.length&&a.every((v,i)=>Object.is(v,next[i])));
   c.data=match||next;stats[match?'unchangedChunks':'changedChunks']++;stats.storedTriangles+=c.data.length/6;
   const list=[c.data,...(old||[]).filter(a=>a!==c.data)].slice(0,2);
   history.set(c.key,list);bytes+=list.reduce((n,a)=>n+a.byteLength,0)
  }
  for(const k of history.keys())if(!map.has(k)){history.delete(k);stats.removedChunks++}
  if(bytes>8*1048576){for(const c of map.values())history.set(c.key,[c.data]);bytes=[...map.values()].reduce((n,c)=>n+c.data.byteLength,0);if(bytes>8*1048576){history.clear();bytes=0}}
  stats.historyBytes=bytes;stats.builds++;stats.sourceTriangles+=data.length/6;stats.chunks+=map.size;indices.set(data,map);return map
 }
 function query(data,l,t,r,b){const map=build(data),out=[];stats.queries++;for(let y=Math.floor(t/side);y<=Math.floor(b/side);y++)for(let x=Math.floor(l/side);x<=Math.floor(r/side);x++){const c=map.get(x+','+y);if(c)out.push(c)}return out}
 function merge(jobs){
  const groups=new Map();
  for(const j of jobs){let colors=groups.get(j.d);if(!colors)groups.set(j.d,colors=new Map());const key=j.col.join(',');let a=colors.get(key);if(!a)colors.set(key,a=[]);a.push(j)}
  const out=[];
  for(const colors of groups.values())for(const a of colors.values()){
   // Merge only rectangles whose union is a rectangle, never cross a gap.
   let changed=true;while(changed){changed=false;outer:for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){
    const p=a[i].clip,q=a[j].clip;let box=null;
    if(p[1]===q[1]&&p[3]===q[3]&&(p[0]+p[2]===q[0]||q[0]+q[2]===p[0]))box=[Math.min(p[0],q[0]),p[1],p[2]+q[2],p[3]];
    else if(p[0]===q[0]&&p[2]===q[2]&&(p[1]+p[3]===q[1]||q[1]+q[3]===p[1]))box=[p[0],Math.min(p[1],q[1]),p[2],p[3]+q[3]];
    if(box){a[i]={...a[i],clip:box};a.splice(j,1);stats.mergedJobs++;changed=true;break outer}
   }}out.push(...a)
  }
  return out
 }
 return {query,merge,stats}
}
function patch43(s,q){
 if(q.searchParams.get('arm')!=='C'||q.searchParams.get('local43')!=='1')return s;
 function sub(a,b){const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('V4.1 hook '+a.slice(0,110));s=s.slice(0,i)+b+s.slice(i+a.length)}
 sub("stage:'V4.0'","stage:'V4.1'");
 sub('const chunks=chunkWorld42();stats.chunk42=chunks.stats;', 'const chunks=chunkWorld43();stats.chunk42=chunks.stats;');
 sub('function nativeRoadGL33(g){',chunkWorld43.toString()+'\nfunction nativeRoadGL33(g){');
 sub('for(const {d,clip,col} of jobs){','for(const {d,clip,col} of chunks.merge(jobs)){');
 // Incremental subproblems: exact bucket signatures, not approximate radius invalidation.
 sub('function holes23(index,centers){',regional43.toString()+'\nconst reg43=regional43();\nfunction holes23(index,centers){');
 sub(`for(const k of tiles){
  const x=k%MAP_SIZE,y=Math.floor(k/MAP_SIZE);
  for(let j=0;j<R;j++)for(let i=0;i<R;i++){
   const u=x*R+i,v=y*R+j;
   flags[v*N+u]=contains(index,(u+.5)/R-.5,(v+.5)/R-.5)?1:2
  }
 }`,`for(const k of tiles){
  const x=k%MAP_SIZE,y=Math.floor(k/MAP_SIZE),mask=reg43.samples(index,k,MAP_SIZE,R,contains);
  for(let j=0;j<R;j++)flags.set(mask.subarray(j*R,(j+1)*R),(y*R+j)*N+x*R)
 }`);
 sub("memoJunction23('junctionCorners',corner23,index,centers)","memoJunction23('junctionCorners',(i,c)=>reg43.corners(i,c,MAP_SIZE,corner23),index,centers)");
 const start=s.indexOf('function corner23(index,centers){'),end=s.indexOf('// Hanoi sidewalk V430:',start);if(start<0||end<0)throw Error('corner43');
 let corner=s.slice(start,end);
 corner=corner.replace('function corner23(index,centers){','function corner23(index,centers,withSig=false){').replace('result.push(points);seen.add(sig);break;','result.push(withSig?{sig,points}:points);seen.add(sig);break;');
 if(!corner.includes('withSig?{sig,points}'))throw Error('corner output');
 s=s.slice(0,start)+corner+s.slice(end);
 sub('driverSyncMs:null,vector36:', 'driverSyncMs:null,regional43:{...reg43.stats},vector36:');
 // Exclusive foreground phase accounting with guaranteed balance even on capture/early exit.
 const a=s.indexOf('function renderBody42(animTime) {'),b=s.indexOf('\n  let lastTs = performance.now();',a);
 if(a<0||b<0)throw Error('foreground43');
 let body=s.slice(a,b);
 function rs(a,b){const i=body.indexOf(a);if(i<0||i!==body.lastIndexOf(a))throw Error('foreground43 '+a);body=body.slice(0,i)+b+body.slice(i+a.length)}
 rs('function renderBody42(animTime) {','function renderBody42(animTime) {let fg43=false;const phase43=n=>{if(fg43)meters.leave();meters.enter(n);fg43=true};try{');
 rs('const shadow56=mark56();','phase43("fgQueue43");const shadow56=mark56();');
 rs("add56('queue',queue56);const sort56=mark56();","add56('queue',queue56);phase43('fgSort43');const sort56=mark56();");
 rs("sortUtilityDepth41(drawList);add56('sort',sort56);const draw56=mark56();","sortUtilityDepth41(drawList);add56('sort',sort56);phase43('fgSetup43');const draw56=mark56();");
 rs("add56('setup149',setup149);","add56('setup149',setup149);phase43('fgPainter43');");
 rs("ctx.restore();add56('draw',draw56);const alert57=mark56();","ctx.restore();add56('draw',draw56);phase43('fgAlerts43');const alert57=mark56();");
 rs("add56('alerts',alert57);const overlay57=mark56();","add56('alerts',alert57);phase43('fgOverlay43');const overlay57=mark56();");
 rs("add56('overlay',overlay57);const env57=mark56();","add56('overlay',overlay57);phase43('fgEnvironment43');const env57=mark56();");
 rs("add56('env',env57);\n  }","add56('env',env57);\n  }finally{if(fg43)meters.leave()}}\n");
 s=s.slice(0,a)+body+s.slice(b);
 // Keep full-map topology and full raster invalidation as conservative fallback.
 return s
}
function suite43(src){
 let s=suite42(src);
 const changes=[
 ["q.get('reverse')==='1'?['Canvas','V4.0','V3.3-A2.2']:['Canvas','V3.3-A2.2','V4.0']","q.get('reverse')==='1'?['Canvas','V4.1','V4.0']:['Canvas','V4.0','V4.1']"],
 ["pho-webgl-v40-worldchunks-v1-","pho-webgl-v41-regional-v1-"],
 ["worker:order[i]==='V3.3-A2.2'?'1':'0',meshworker:order[i]==='V3.3-A2.2'?'1':'0',world42:order[i]==='V4.0'?'1':'0'","worker:'0',meshworker:'0',world42:i?'1':'0',local43:order[i]==='V4.1'?'1':'0'"],
 ["worker:0,meshworker:0,world42:1,probe:1","worker:0,meshworker:0,world42:1,local43:1,probe:1"],
 ["V4.0-suite.json","V4.1-suite.json"],
 ["version:'4.0',order","version:'4.1',order"],
 ["Preflight V4.0","Preflight V4.1"],
 ["Canvas, V3.3-A2.2 và V4.0 world chunks","Canvas, V4.0 và V4.1 regional chunks"],
 ["if(order[i]==='V4.0'){","if(order[i]==='V4.1'){"],
 ["if(order[i]==='V4.0'&&loss","if(order[i]==='V4.1'&&loss"],
 ["if(order[i]==='V4.0'&&(!d.nativeRoad33.chunk42","if(i&&(!d.nativeRoad33.chunk42"],
 ["d.summary.core=stats22","if(order[i]==='V4.1'&&!d.regional43)d.assessment={status:'invalid',reason:'Thiếu số liệu cache vùng'};\n  d.summary.core=stats22"]
 ];
 for(const [a,b] of changes){if(!s.includes(a))throw Error('suite43 '+a);s=s.split(a).join(b)}return s
}
function selectDensity44(base,candidates,bounds,lookup,fresh){
 let best=base,bestMiss=Infinity;
 for(const d of [base,...candidates.filter(x=>x>base)].sort((a,b)=>a-b)){
  const side=508/d,l=Math.floor(bounds[0]/side),t=Math.floor(bounds[1]/side),r=Math.floor(bounds[2]/side),b=Math.floor(bounds[3]/side);
  if((r-l+1)*(b-t+1)>24)continue;
  let miss=0;for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)if(!fresh(lookup(d,x,y)))miss++;
  if(miss<bestMiss){best=d;bestMiss=miss}
 }
 return best
}
function auditRegional44(){
 const reg=regional43(),contains=geometry23();let checks=0,cornerChecks=0,cornerPolygons=0;
 for(const edit of [false,true,false]){
  const index=junctionIndex212(),centers=[];
  for(const [x,y] of [[5,5],[6,5],[12,12],[13,12],[18,18]]){
   centers.push({x,y});junctionInsert212(index,[[x-.45,y-.16],[x+.65,y-.16],[x+.65,y+.16],[x-.45,y+.16]]);
   if(!edit||x!==6)junctionInsert212(index,[[x-.16,y-.65],[x+.16,y-.65],[x+.16,y+.65],[x-.16,y+.65]])
  }
  for(const k of index.keys()){
   const x=k%MAP_SIZE,y=Math.floor(k/MAP_SIZE),R=24,a=reg.samples(index,k,MAP_SIZE,R,contains);
   for(let j=0;j<R;j++)for(let i=0;i<R;i++){
    if(a[j*R+i]!== (contains(index,(x*R+i+.5)/R-.5,(y*R+j+.5)/R-.5)?1:2))throw Error('regional sample mismatch');checks++
   }
  }
  const a=corner23(index,centers),b=reg.corners(index,centers,MAP_SIZE,corner23);
  if(JSON.stringify(a)!==JSON.stringify(b))throw Error('regional corners mismatch');cornerChecks++;cornerPolygons+=a.length
 }
 return {pass:!!(reg.stats.sampleHits&&reg.stats.cornerHits&&cornerPolygons),checks,cornerChecks,cornerPolygons,stats:reg.stats}
}
function patch44(s,q){
 if(q.searchParams.get('arm')!=='C'||q.searchParams.get('fg44')!=='1')return s;
 function sub(a,b){const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('V4.2 hook '+a.slice(0,100));s=s.slice(0,i)+b+s.slice(i+a.length)}
 sub("stage:'V4.1'","stage:'V4.2'");
 sub('const reg43=regional43();','const reg43=regional43();\nconst fg44={alertDirect:0,alertFallback:0,alertSlotHits:0,alertCulled:0,alertRecordHits:0,alertRecordMisses:0,groundHigherReuse:0,geometryCalls:0,corePairsMax:0,cornerCentersMax:0,geometryQueries:0,geometryRejects:0};\n'+auditRegional44.toString());
 sub('const corePairs=[...pairs.values()].filter(p=>diagPairCore211(p.h,p.f,p.k));','const corePairs=[...pairs.values()].filter(p=>diagPairCore211(p.h,p.f,p.k));fg44.geometryCalls++;fg44.corePairsMax=Math.max(fg44.corePairsMax,corePairs.length);');
 sub('const cornerCenters=nodes.filter(n=>groupOf.has(key(n.x,n.y))||pairHubs.has(key(n.x,n.y)));','const cornerCenters=nodes.filter(n=>groupOf.has(key(n.x,n.y))||pairHubs.has(key(n.x,n.y)));fg44.cornerCentersMax=Math.max(fg44.cornerCentersMax,cornerCenters.length);');
 sub(`const minX=Math.max(0,Math.floor(Math.min(...points.map(p=>p[0]))+.5)),maxX=Math.min(MAP_SIZE-1,Math.floor(Math.max(...points.map(p=>p[0]))+.5));
    const minY=Math.max(0,Math.floor(Math.min(...points.map(p=>p[1]))+.5)),maxY=Math.min(MAP_SIZE-1,Math.floor(Math.max(...points.map(p=>p[1]))+.5));`,`let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
    for(const p of points){l=Math.min(l,p[0]);r=Math.max(r,p[0]);t=Math.min(t,p[1]);b=Math.max(b,p[1])}
    const minX=Math.max(0,Math.floor(l+.5)),maxX=Math.min(MAP_SIZE-1,Math.floor(r+.5)),minY=Math.max(0,Math.floor(t+.5)),maxY=Math.min(MAP_SIZE-1,Math.floor(b+.5));`);
 sub("function diagPaint204(...args){meters.enter('junctionGeometry');try{return inner23_diagPaint204(...args)}finally{meters.leave()}}",`let queryBounds44=null;
 function diagPaint204(...args){meters.enter('junctionGeometry');const old=queryBounds44;queryBounds44=new WeakMap();try{return inner23_diagPaint204(...args)}finally{queryBounds44=old;meters.leave()}}`);
 sub('for(const p of index.get(junctionKey212(Math.round(x),Math.round(y)))||[]){\n      let inside=false;',`for(const p of index.get(junctionKey212(Math.round(x),Math.round(y)))||[]){
      if(queryBounds44){fg44.geometryQueries++;let b=queryBounds44.get(p);if(!b){let l=Infinity,t=Infinity,r=-Infinity,d=-Infinity;for(const a of p){l=Math.min(l,a[0]);r=Math.max(r,a[0]);t=Math.min(t,a[1]);d=Math.max(d,a[1])}b=[l,t,r,d];queryBounds44.set(p,b)}
       if(x<b[0]-1e-9||x>b[2]+1e-9||y<b[1]||y>b[3]){fg44.geometryRejects++;continue}
      }
      let inside=false;`);
 sub('function collectAlert57(item,sz,_pendingAlerts){','const alertRecords44=new WeakMap();\nfunction collectAlert57(item,sz,_pendingAlerts){');
 sub(`const _mIso = gridToIso(item.x + (sz.w - 1) / 2, item.y + (sz.h - 1) / 2);
            const _sd = ((item.x * 73856093) ^ (item.y * 19349663)) >>> 0;
            _pendingAlerts.push({ x: _mIso.x, y: _mIso.y - 42, sd: _sd, icon: item.cell.rollingCut106 ? '⚡' : _missRd ? 'R' : (_missPwr ? '⚡' : '💧'), cut106:!!item.cell.rollingCut106 });`,`const icon=item.cell.rollingCut106?'⚡':_missRd?'R':_missPwr?'⚡':'💧',cut106=!!item.cell.rollingCut106;
            let rec=alertRecords44.get(item.cell);
            if(!rec||rec.tx!==item.x||rec.ty!==item.y||rec.w!==sz.w||rec.h!==sz.h||rec.hw!==ISO_HW||rec.hh!==ISO_HH||rec.icon!==icon||rec.cut106!==cut106){
             const p=gridToIso(item.x+(sz.w-1)/2,item.y+(sz.h-1)/2);
             rec={tx:item.x,ty:item.y,w:sz.w,h:sz.h,hw:ISO_HW,hh:ISO_HH,x:p.x,y:p.y-42,sd:((item.x*73856093)^(item.y*19349663))>>>0,icon,cut106};alertRecords44.set(item.cell,rec);fg44.alertRecordMisses++
            }else fg44.alertRecordHits++;
            _pendingAlerts.push(rec);`);
 sub('function submit(...a){meters.enter("submit");',`let alertSlots44=new Map(),alertFrame44=-1;
 function alert44(img,x,y,a){
  if(!active||clipDepth>=0||main.globalCompositeOperation!=='source-over'||main.shadowBlur||main.shadowOffsetX||main.shadowOffsetY||(main.filter&&main.filter!=='none'))return false;
  const m=matrix();if(m.b||m.c||m.a<=0||m.d<=0)return false;
  const left=m.a*x+m.e,top=m.d*y+m.f,w=m.a*12,h=m.d*12;
  if(left>=cv.width||top>=cv.height||left+w<=0||top+h<=0){fg44.alertCulled++;return true}
  if(pending)flush();
  if(alertFrame44!==frame){alertSlots44.clear();alertFrame44=frame}
  let e=alertSlots44.get(img);
  if(!e||e.rev!==e.p.rev||e.p.entries[e.index]!==e){e=slot(img);alertSlots44.set(img,e)}
  else{e.age=e.p.age=frame;fg44.alertSlotHits++}
  const local=Math.abs(m.a-world.a)<1e-6&&Math.abs(m.d-world.d)<1e-6;
  put(local?x+(m.e-world.e)/world.a:left,local?y+(m.f-world.f)/world.d:top,local?12:w,local?12:h,e.x/K,e.y/K,img.width/K,img.height/K,e.p.i,a,+local);
  fg44.alertDirect++;return true
 }
 function submit(...a){meters.enter("submit");`);
 sub('prepare(){\n    if(!ready||failed||!lab205.prewarmQueue)','alert44,prepare(){\n    if(!ready||failed||!lab205.prewarmQueue)');
 sub(`ctx.globalAlpha = blink;
        const alert115=alertSprite47(al.icon);ctx.drawImage(tyMode110?tyTintSprite111(alert115,al.cut106?'red':'gray'):alert115,ax-6,by-6,12,12);`,`const alert115=alertSprite47(al.icon);
        if(!tyMode110&&!al.cut106&&v2.alert44(alert115,ax-6,by-6,blink))continue;
        fg44.alertFallback++;ctx.globalAlpha=blink;
        ctx.drawImage(tyMode110?tyTintSprite111(alert115,al.cut106?'red':'gray'):alert115,ax-6,by-6,12,12);`);
 sub('const tiles=new Map();','const tiles=new Map();\n'+selectDensity44.toString());
 const a=s.indexOf('    const density=Math.ceil(zoom*dpr*64)/64,side=508/density;',s.indexOf('function inner22_resident(')),b=s.indexOf('    const want=[],missing=[];',a);
 if(a<0||b<0)throw Error('density region');
 s=s.slice(0,a)+`    const baseDensity=Math.ceil(zoom*dpr*64)/64,night=cozyLight(state.timeOfDay).night>.18;
    const tail=[night,z>.4,z>=.58,z>.70,z>=.78,themeId420,shore201.revision,state.weather].join('/');
    const options=new Set();for(const e of tiles.values()){const j=e.id.indexOf('/');if(e.id.slice(j+1,e.id.lastIndexOf('/',e.id.lastIndexOf('/')-1))===tail)options.add(Number(e.id.slice(0,j)))}
    const bounds=[cam.x-vw/(2*z),cam.y-vh/(2*z),cam.x+vw/(2*z),cam.y+vh/(2*z)];
    const fresh=e=>!!e&&!e.dirty&&(!(e.py<350||shore201.wet.size||night)||Math.abs(t-e.t)<(z<=.60?.20:z<=.78?.125:.075));
    const density=selectDensity44(baseDensity,[...options],bounds,(d,x,y)=>tiles.get(d+'/'+tail+'/'+x+'/'+y),fresh);
    if(density>baseDensity)fg44.groundHigherReuse++;
    const side=508/density,key=density+'/'+tail;
    const left=Math.floor(bounds[0]/side),right=Math.floor(bounds[2]/side),top=Math.floor(bounds[1]/side),bottom=Math.floor(bounds[3]/side);
`+s.slice(b);
 sub('lab18.actualWarmMs=t-lab18.warmStart;\n    const ns34=',`lab18.actualWarmMs=t-lab18.warmStart;
    let regionalAudit44;try{regionalAudit44=auditRegional44()}catch(e){regionalAudit44={pass:false,error:String(e)}}
    const ns34=`);
 sub('valid34=!!warm42&&','valid34=regionalAudit44.pass&&!!warm42&&');
 sub('warmPreparation42:v2.stats.nightPreparation||null,','regionalAudit44,warmPreparation42:v2.stats.nightPreparation||null,');
 sub('driverSyncMs:null,regional43:', 'driverSyncMs:null,fg44:{...fg44},regional43:');
 return s
}
function suite44(src){
 let s=suite43(src);
 const changes=[
 ["q.get('reverse')==='1'?['Canvas','V4.1','V4.0']:['Canvas','V4.0','V4.1']","q.get('reverse')==='1'?['Canvas','V4.2','V4.1']:['Canvas','V4.1','V4.2']"],
 ["pho-webgl-v41-regional-v1-","pho-webgl-v42-foreground-v1-"],
 ["local43:order[i]==='V4.1'?'1':'0'","local43:i?'1':'0',fg44:order[i]==='V4.2'?'1':'0'"],
 ["world42:1,local43:1,probe:1","world42:1,local43:1,fg44:1,probe:1"],
 ["V4.1-suite.json","V4.2-suite.json"],["version:'4.1',order","version:'4.2',order"],["Preflight V4.1","Preflight V4.2"],
 ["Canvas, V4.0 và V4.1 regional chunks","Canvas, V4.1 và V4.2 foreground"],
 ["if(order[i]==='V4.1'){","if(order[i]==='V4.2'){"],["if(order[i]==='V4.1'&&loss","if(order[i]==='V4.2'&&loss"],
 ["d.summary.core=stats22","if(order[i]==='V4.2'&&(!d.preflight34?.regionalAudit44?.pass||!d.fg44?.alertDirect))d.assessment={status:'invalid',reason:'Thiếu kiểm tra vùng hoặc batch cảnh báo chưa hoạt động'};\n  d.summary.core=stats22"]
 ];
 for(const [a,b] of changes){if(!s.includes(a))throw Error('suite44 '+a);s=s.split(a).join(b)}return s
}
function markRecorder46(Path){
 const ops=[];let path=null,verbs=0;
 const proxy={
  beginPath(){path=new Path()},
  moveTo(...a){path.moveTo(...a);verbs++},
  lineTo(...a){path.lineTo(...a);verbs++},
  closePath(){path.closePath();verbs++},
  stroke(){if(!path)throw Error('missing stroke path');ops.push([0,path])},
  fill(){if(!path)throw Error('missing fill path');ops.push([1,path])}
 };
 for(const name of ['strokeStyle','fillStyle','lineWidth','lineCap','lineJoin'])Object.defineProperty(proxy,name,{set(value){ops.push([2,name,value])}});
 return {proxy,ops,get verbs(){return verbs}}
}
function replayMarks46(ctx,ops){for(const [kind,a,b] of ops){if(kind===0)ctx.stroke(a);else if(kind===1)ctx.fill(a);else ctx[a]=b}}
function chooseDensity46(base,dpr,zoom,bounds){
 if(zoom<.78)return base;
 const target=Math.ceil((Math.ceil(zoom*4-1e-9)/4)*dpr*64)/64;
 if(target<=base||target>base*1.20)return base;
 const side=508/target,count=(Math.floor(bounds[2]/side)-Math.floor(bounds[0]/side)+1)*(Math.floor(bounds[3]/side)-Math.floor(bounds[1]/side)+1);
 return count<=24?target:base
}
function patch46(s,q){
 if(q.searchParams.get('arm')!=='C'||q.searchParams.get('terrain46')!=='1')return s;
 function sub(a,b){const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('V4.4 hook '+a.slice(0,100));s=s.slice(0,i)+b+s.slice(i+a.length)}
 sub("stage:'V4.2'","stage:'V4.4'");
 sub('const fg44={alertDirect:',[markRecorder46,replayMarks46,chooseDensity46].map(f=>f.toString()).join('\n')+'\nconst terrain46={marksHits:0,marksBuilds:0,marksVerbs:0,marksFallback:0,lotStable:0,densityPromoted:0,occupiedHits:0,occupiedMisses:0,occupiedListHits:0};\nconst markCache46=new WeakMap(),occupied46=new WeakMap();\nconst fg44={alertDirect:');
 const start=s.indexOf('      // PASS 3: trim all markings against the same core geometry.',s.indexOf('function inner23_diagPaint204('));
 const end=s.indexOf('    }finally{ctx.restore();}\n  }\n  function diagPreview204(',start);
 if(start<0||end<0)throw Error('markings range');
 const original=s.slice(start,end);
 s=s.slice(0,start)+`      const drawMarks46=()=>{
${original}
      };
      const canMarks46=live&&memo21&&scope.props214&&scope.surface===surfaces&&!curves.length&&!tyMode110&&ctx===roadYardCtx&&typeof Path2D==='function';
      if(!canMarks46){terrain46.marksFallback++;drawMarks46()}
      else{
       const mk=JSON.stringify([shape21,ISO_HW,ISO_HH,TILE_SIZE,themeId420,Number(night),Number(color),roadPaint,roadCenterPaint,themePaint420('rail',roadPaint),themePaint420('yellow',night?'#C4AA6C':roadCenterPaint),asphaltColor,dashColor366(),dualLaneSection38(),BOULEVARD.fallbackCenterColor,BOULEVARD.fallbackCenterWidth]);
       let entry=markCache46.get(scope);
       if(!entry||entry.surfaces!==surfaces){entry={surfaces,styles:new Map()};markCache46.set(scope,entry)}
       const old=entry.styles.get(mk);
       if(old){terrain46.marksHits++;replayMarks46(ctx,old)}
       else{
        const actual=ctx,actualPen=pen21,rec=markRecorder46(Path2D);
        let ok=false;
        try{ctx=rec.proxy;pen21=rec.proxy;drawMarks46();ok=true}
        catch(e){terrain46.marksFallback++}
        finally{ctx=actual;pen21=actualPen}
        if(ok){
         replayMarks46(ctx,rec.ops);terrain46.marksBuilds++;terrain46.marksVerbs+=rec.verbs;
         if(rec.verbs<=150000){if(entry.styles.size>=4)entry.styles.delete(entry.styles.keys().next().value);entry.styles.set(mk,rec.ops)}
        }else drawMarks46()
       }
      }
`+s.slice(end);
 sub('const rawV=hwRasterView(g),v=rawV&&hwZoomProjection(rawV);',`const stable46=(lab18.mode==='B'&&(tag==='ground'||tag==='garden')&&!state.movingFrom&&!state.undergroundView&&!tyMode110&&!triDebug)?lab19BeddingView(g):null;
    if(stable46)terrain46.lotStable++;
    const rawV=hwRasterView(g),v=stable46||(rawV&&hwZoomProjection(rawV));`);
 sub(`const r=c.pose?buildingPlan(x,y,w,h,{...c.pose,...shift},c.rot||0,c.type).ring:plotBox(x-.5+shift.dx,y-.5+shift.dy,x+w-.5+shift.dx,y+h-.5+shift.dy);
      occupied.push(r);`,`let r;
      if(c.pose){r=buildingPlan(x,y,w,h,{...c.pose,...shift},c.rot||0,c.type).ring;terrain46.occupiedMisses++}
      else{
       const old=occupied46.get(c);
       if(old&&old.x===x&&old.y===y&&old.w===w&&old.h===h&&old.dx===shift.dx&&old.dy===shift.dy){r=old.r;terrain46.occupiedHits++}
       else{r=plotBox(x-.5+shift.dx,y-.5+shift.dy,x+w-.5+shift.dx,y+h-.5+shift.dy);occupied46.set(c,{x,y,w,h,dx:shift.dx,dy:shift.dy,r});terrain46.occupiedMisses++}
      }
      occupied.push(r);`);
 sub('if(state.colorMode&&!tyMode110){\n      const key=JSON.stringify([occupied,shadowCityRevision39]);',`const previous46=cache.occupied46;
    let occupiedJSON46;
    if(previous46&&previous46.rings.length===occupied.length&&occupied.every((r,i)=>r===previous46.rings[i])){occupiedJSON46=previous46.json;terrain46.occupiedListHits++}
    else{occupiedJSON46=JSON.stringify(occupied);cache.occupied46={rings:occupied,json:occupiedJSON46}}
    if(state.colorMode&&!tyMode110){
      const key='['+occupiedJSON46+','+JSON.stringify(shadowCityRevision39)+']';`);
 sub('const planKey9=hwVectorOpt?JSON.stringify([occupied,mode448,choices448,shadowCityRevision39,MAP_SIZE]):null;',`const planKey9=hwVectorOpt?'['+occupiedJSON46+','+JSON.stringify([mode448,choices448,shadowCityRevision39,MAP_SIZE]).slice(1):null;`);
 sub('key:JSON.stringify([occupied,mode448,choices448,shadowCityRevision39,MAP_SIZE]),terrain:state.terrain','key:"["+occupiedJSON46+","+JSON.stringify([mode448,choices448,shadowCityRevision39,MAP_SIZE]).slice(1),terrain:state.terrain');
 sub("const density=selectDensity44(baseDensity,[...options],bounds,(d,x,y)=>tiles.get(d+'/'+tail+'/'+x+'/'+y),fresh);",`const stableDensity=chooseDensity46(baseDensity,dpr,z,bounds);
    if(stableDensity>baseDensity)terrain46.densityPromoted++;
    const density=selectDensity44(stableDensity,[...options],bounds,(d,x,y)=>tiles.get(d+'/'+tail+'/'+x+'/'+y),fresh);`);
 sub('driverSyncMs:null,fg44:', 'driverSyncMs:null,terrain46:{...terrain46},fg44:');
 return s
}
function suite46(src){
 let s=suite44(src);
 const changes=[
 ["q.get('reverse')==='1'?['Canvas','V4.2','V4.1']:['Canvas','V4.1','V4.2']","q.get('reverse')==='1'?['Canvas','V4.4','V4.2']:['Canvas','V4.2','V4.4']"],
 ["pho-webgl-v42-foreground-v1-","pho-webgl-v44-markings-terrain-v1-"],
 ["fg44:order[i]==='V4.2'?'1':'0'","fg44:i?'1':'0',terrain46:order[i]==='V4.4'?'1':'0'"],
 ["world42:1,local43:1,fg44:1,probe:1","world42:1,local43:1,fg44:1,terrain46:1,probe:1"],
 ["V4.2-suite.json","V4.4-suite.json"],["version:'4.2',order","version:'4.4',order"],["Preflight V4.2","Preflight V4.4"],
 ["Canvas, V4.1 và V4.2 foreground","Canvas, V4.2 và V4.4 terrain"],
 ["if(order[i]==='V4.2'){","if(order[i]==='V4.4'){"],["if(order[i]==='V4.2'&&loss","if(order[i]==='V4.4'&&loss"],
 ["if(order[i]==='V4.2'&&(!d.preflight34?.regionalAudit44","if(i&&(!d.preflight34?.regionalAudit44"],
 ["d.summary.core=stats22","if(order[i]==='V4.4'&&(!d.terrain46?.marksHits||!d.terrain46?.marksBuilds||!d.terrain46?.occupiedHits))d.assessment={status:'invalid',reason:'Cache vạch đường hoặc footprint chưa hoạt động'};\n  d.summary.core=stats22"]
 ];
 for(const [a,b] of changes){if(!s.includes(a))throw Error('suite46 '+a);s=s.split(a).join(b)}return s
}
function atlasPlan47(pages,w,h,K,frame,protectedEntry){
 const small=w<=132&&h<=132;
 const ordered=pages.slice().sort((a,b)=>Number((a.i===0)!==small)-Number((b.i===0)!==small)||a.i-b.i);
 const prefer=p=>Number((p.i===0)!==small);
 let best=null,score=Infinity;
 for(const p of ordered)for(const row of p.rows)if(row.x+w<=K&&row.h>=h){
  const cost=(row.h-h)+prefer(p)*32;
  if(cost<score){best={p,row};score=cost}
 }
 if(best&&score<=32)return best;
 const p=ordered.find(p=>p.y+h<=K);
 if(p)return {p,newRow:true};
 if(best)return best;
 let victim=null;
 for(const page of ordered)for(const e of page.entries){
  if(e.rev!==page.rev||e.age===frame||protectedEntry(e)||e.capW<w||e.capH<h)continue;
  const cost=e.capW*e.capH-w*h+prefer(page)*K*K+(e.age===frame-1?K*K:0);
  if(!victim||cost<score){victim=e;score=cost}
 }
 if(victim)return {p:victim.p,reuse:victim};
 // Only if a fitting cold rectangle does not exist: select the page
 // with the least visible working set. Never overwrite queued draws.
 let chosen=null;score=Infinity;
 for(const page of ordered){
  let cost=prefer(page)*K*K*.04;
  for(const e of page.entries)if(e.rev===page.rev)cost+=e.capW*e.capH*(protectedEntry(e)||e.age===frame?32:e.age===frame-1?4:1);
  if(cost<score){chosen=page;score=cost}
 }
 return {p:chosen,reset:true}
}
function deepRows47(q){
 const sum={},count={},max={};let total=0,untracked=0;
 for(const f of q.detail||[]){
  total+=f.cpuMs||0;untracked+=f.untrackedMs||0;
  for(const [k,v] of Object.entries(f.counts||{}))if(k.startsWith('d47_')&&Number.isFinite(v))sum[k.slice(4)]=(sum[k.slice(4)]||0)+v;
  for(const [k,v] of Object.entries(f.exclusive||{}))if(Number.isFinite(v)){count[k]=(count[k]||0)+v;max[k]=Math.max(max[k]||0,v)}
 }
 const n=q.detail?.length||1;
 return {frames:q.detail?.length||0,cpuMean:total/n,untrackedMean:untracked/n,counters:sum,meanMs:Object.fromEntries(Object.entries(count).map(([k,v])=>[k,v/n])),maxMs:max}
}
function dashboard47(results){
 const wrap=document.createElement('section');wrap.style.cssText='padding:12px;max-width:100%;overflow:auto;color:inherit';
 const title=document.createElement('h3');title.textContent='V5.0a · Báo cáo chuyên sâu theo từng pha';wrap.append(title);
 const p=document.createElement('p');p.textContent='ms/frame là CPU exclusive; GPU query không hỗ trợ hoặc thiếu kết quả ghi N/A. Cột số lượng là tổng trong pha. Pin break = áp lực atlas buộc thay trang dù còn sprite được bảo vệ.';wrap.append(p);
 const table=document.createElement('table');table.style.cssText='border-collapse:collapse;font:12px monospace;white-space:nowrap';
 const headers=['Bản','Pha','FPS','P95 ms','CPU TB','Ngoài callback TB','Chưa phân loại','GPU TB','GPU mẫu','Topo ms','Footprint ms','Tiles TB','Cặp topo','Cặp footprint','Topo hit','Atlas hit','Atlas miss','Evict ô','Reset trang','Mất slot','Pin phá','Upload sprite MiB','Nền MiB','Vector MiB'];
 function tr(values,head){const row=document.createElement('tr');for(const val of values){const cell=document.createElement(head?'th':'td');cell.style.cssText='padding:6px 8px;border:1px solid #8885;text-align:right';cell.textContent=val;row.append(cell)}table.append(row)}
 const f=v=>Number.isFinite(v)?v.toFixed(2):'—',mib=(a,b,k)=>Number.isFinite(b?.[k]-a?.[k])?f((b[k]-a[k])/1048576):'—';
 tr(headers,true);
 for(const d of results)for(const r of d.rows||[]){
  const a=r.begin?.gpu2,b=r.end?.gpu2,x=r.deep47,c=x?.counters||{},m=x?.meanMs||{},gpu=Array.isArray(r.gpuMs)?r.gpuMs.filter(Number.isFinite):[],outer=(r.profile42||[]).map(v=>v.outsideCallbackMs).filter(Number.isFinite);
  tr([d.stage,r.name,f(r.drawFps),f(r.frameP95),f(x?.cpuMean),f(outer.length?outer.reduce((a,b)=>a+b,0)/outer.length:NaN),f(x?.untrackedMean),gpu.length?f(gpu.reduce((a,b)=>a+b,0)/gpu.length):'N/A',gpu.length,f(m.topology47),f(m.footprint47),f(c.tiles/(x?.frames||1)),c.topoPairs??'—',c.footPairs??'—',c.topoHit??0,c.atlasHit??'—',c.atlasMiss??'—',c.rectEvict??0,c.pageReset??0,c.lostSlots??0,c.pinBreak??0,mib(a,b,'staticBytes'),mib(a,b,'groundBytes'),mib(a,b,'vectorBytes')])
 }
 wrap.append(table);document.body.append(wrap)
}
function patch47(s,q){
 if(q.searchParams.get('arm')!=='C'||q.searchParams.get('diag47')!=='1')return s;
 const candidate=q.searchParams.get('atlas47')==='1',png=q.searchParams.get('png')==='1';
 function sub(a,b){const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('V5.0a hook '+a.slice(0,100));s=s.slice(0,i)+b+s.slice(i+a.length)}
 if(candidate)sub("stage:'V4.4'","stage:'V5.0a'");
 sub('const terrain46={marksHits:',[atlasPlan47,deepRows47].map(f=>f.toString()).join('\n')+`\nconst atlas47Enabled=${candidate},gpu47Enabled=${q.searchParams.get('gpu')!=='0'};\nconst deep47={gpuSupported:null,gpuStarted:0,gpuCompleted:0,gpuDisjoint:0,gpuBacklog:0,gpuPending:0,gpuErrors:0};\nfunction count47(k,n=1){const key='d47_'+k;meters.counters[key]=(meters.counters[key]||0)+n}\nconst terrain46={marksHits:`);
 // Identical instrumentation in baseline and candidate.
 sub('const _n = _tIdx.length;', 'const _n = _tIdx.length;count47("tiles",_n);count47("drawList",drawList.length);');
 sub('        if(topologyCache49?.key===_topoKey49){','        if(topologyCache49?.key===_topoKey49){count47("topoHit");');
 sub('        const _adj = Array.from({ length: _n }, () => []);','        count47("topoMiss");let pairs47=0,nearCount47=0,edges47=0;\n        const _adj = Array.from({ length: _n }, () => []);');
 sub('          for (const j of near449) {','          nearCount47+=near449.length;\n          for (const j of near449) {');
 sub('            const bw = b.sz?.w || 1, bh = b.sz?.h || 1;', '            pairs47++;const bw = b.sz?.w || 1, bh = b.sz?.h || 1;');
 sub('if (aBehindB && !bBehindA) { _adj[i].push(j); _indeg[j]++; }','if (aBehindB && !bBehindA) { edges47++;_adj[i].push(j); _indeg[j]++; }');
 sub('else if (bBehindA && !aBehindB) { _adj[j].push(i); _indeg[i]++; }','else if (bBehindA && !aBehindB) { edges47++;_adj[j].push(i); _indeg[i]++; }');
 sub('        const _q = [];','        count47("topoPairs",pairs47);count47("topoCandidates",nearCount47);count47("topoEdges",edges47);\n        const _q = [];');
 sub('    // Topological footprint sort for building tiles','    meters.enter("topology47");try{\n    // Topological footprint sort for building tiles');
 sub('    // Exact footprint Z-order pass for citizens & vehicles','    }finally{meters.leave()}\n    meters.enter("footprint47");try{\n    // Exact footprint Z-order pass for citizens & vehicles');
 sub('        const _moves = [];','        let footPairs47=0,footTests47=0,actors47=0;\n        const _moves = [];');
 sub('          const ex = it.gx, ey = it.gy;', '          actors47++;const ex = it.gx, ey = it.gy;');
 sub('          for (let j = 0; j < _near49.length; j++) {','          footPairs47+=_near49.length;\n          for (let j = 0; j < _near49.length; j++) {');
 sub('            const xOverlap = (ex >= b.x0 - 0.08', '            footTests47++;const xOverlap = (ex >= b.x0 - 0.08');
 sub('        if (_moves.length > 0) {','        count47("footPairs",footPairs47);count47("footTests",footTests47);count47("actors",actors47);count47("footMoves",_moves.length);\n        if (_moves.length > 0) {');
 sub("    sortUtilityDepth41(drawList);add56('sort',sort56);","    }finally{meters.leave()}\n    sortUtilityDepth41(drawList);add56('sort',sort56);");
 // Record projected bounding box of texture use, protect last visible working
 // set before first allocation; includes conservative protection of screen-space sprites.
 sub('function inner22_room(w,h){',`function visible47(e){
  if(e.drawFrame47===frame)return true;
  if(e.drawFrame47!==frame-1||!e.box47||!world)return false;
  const b=e.box47;if(e.screen47)return true;
  return b[0]*world.a+world.e<cv.width&&b[2]*world.a+world.e>0&&b[1]*world.d+world.f<cv.height&&b[3]*world.d+world.f>0
 }
 function seen47(e,x,y,w,h,local){
  if(e.drawFrame47!==frame){e.drawFrame47=frame;e.box47=[x,y,x+w,y+h];e.screen47=!local}
  else if(e.screen47||!local)e.screen47=true;
  else{const b=e.box47;b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x+w);b[3]=Math.max(b[3],y+h)}
 }
 function resetPage47(p){
  let pins=0,slotsLost=0;
  for(const e of p.entries)if(e.rev===p.rev){slotsLost++;if(visible47(e))pins++}
  count47("pageReset");count47("lostSlots",slotsLost);count47("pinBreak",pins);
 }
 function inner22_room(w,h){
    if(atlas47Enabled){
      const a=atlasPlan47(pages,w,h,K,frame,visible47),p=a.p;
      if(a.reuse){a.reuse.rev=-1;stats.evictions++;count47("rectEvict");return {p,reuse:a.reuse}}
      if(a.reset){
       // Flush any pending texture copies AND draw calls before recycling.
       if(n)submit();else uploadSprites();
       resetPage47(p);p.entries.length=0;p.rows.length=0;p.y=0;p.rev++;stats.evictions++;
      }
      if(a.row)return {p,row:a.row};
      const row={x:0,y:p.y,h};p.rows.push(row);p.y+=h;return {p,row}
    }`);
 sub('victim.rev=-1;stats.evictions++;','victim.rev=-1;stats.evictions++;count47("rectEvict");');
 sub('      p.entries.length=0;\n      p.y=0;', '      resetPage47(p);p.entries.length=0;\n      p.y=0;');
 sub('e.age=e.p.age=frame;if(e.key===key)return e;', 'e.age=e.p.age=frame;if(e.key===key){count47("atlasHit");return e}count47("mutableMiss");');
 sub('      if(W>K||H>K)throw Error', '      count47(e?"staleMiss":"newMiss");if(W>K||H>K)throw Error');
 sub('e={...reuse,w,h,age:frame,rev:p.rev};','e={...reuse,w,h,age:frame,rev:p.rev,drawFrame47:-1,box47:null,screen47:false};');
 sub('e.source=img;queued.push(e);stats.spriteMisses++;return e;','e.source=img;queued.push(e);stats.spriteMisses++;count47("atlasMiss");count47(W<=132&&H<=132?"smallMiss":"largeMiss");return e;');
 sub('    put(x,y,w,h,(s.x+u)/K,','    seen47(s,x,y,w,h,local);put(x,y,w,h,(s.x+u)/K,');
 sub('  fg44.alertDirect++;return true','  seen47(e,local?x+(m.e-world.e)/world.a:left,local?y+(m.f-world.f)/world.d:top,local?12:w,local?12:h,local);\n  fg44.alertDirect++;return true');
 // Existing timer never closed. Poll asynchronously without forced sync.
 const a=s.indexOf('function timerV2(g) {'),b=s.indexOf('\nlet timer1;',a);
 if(a<0||b<0)throw Error('timer range');
 s=s.slice(0,a)+`function timerV2(g){
  const ext=gpu47Enabled?g.getExtension('EXT_disjoint_timer_query_webgl2'):null,pending=[];let active=false;
  deep47.gpuSupported=!!ext;
  function poll(){
   if(!ext||g.isContextLost())return;
   const disjoint=g.getParameter(ext.GPU_DISJOINT_EXT);
   if(disjoint)deep47.gpuDisjoint++;
   while(pending.length&&(disjoint||g.getQueryParameter(pending[0].q,g.QUERY_RESULT_AVAILABLE))){
    const {q,row,index}=pending.shift();
    if(!disjoint){const ms=g.getQueryParameter(q,g.QUERY_RESULT)/1e6;if(Number.isFinite(ms)){row.times.push(ms);row.gpuByFrame[index]=ms;deep47.gpuCompleted++}}
    g.deleteQuery(q)
   }
   deep47.gpuPending=pending.length;
  }
  return {start(){
   if(!ext||active||g.isContextLost())return;
   try{poll();if(!lab18.row||g.getParameter(ext.GPU_DISJOINT_EXT))return;if(pending.length>=8){deep47.gpuBacklog++;return}
    const q=g.createQuery();if(!q)return;g.beginQuery(ext.TIME_ELAPSED_EXT,q);active=true;pending.push({q,row:lab18.row,index:lab18.row.renders});deep47.gpuStarted++;deep47.gpuPending=pending.length;
   }catch(e){deep47.gpuErrors++}
  },end(){if(active){try{g.endQuery(ext.TIME_ELAPSED_EXT)}catch(e){deep47.gpuErrors++}finally{active=false}}},poll(){try{poll()}catch(e){deep47.gpuErrors++}}}
 }
`+s.slice(b);
 sub("    flush();submit();\n    if(!lab18.row&&location.search.includes('probe=1'))","    try{flush();submit()}finally{timer.end()}\n    if(!lab18.row&&location.search.includes('probe=1'))");
 sub('queued.length=0;hide();failed=true;','timer?.end();queued.length=0;hide();failed=true;');
 sub('return {stats,planter,alert44,prepare(){','return {stats,planter,alert44,poll47(){timer?.poll()},prepare(){');
 sub('if(!lab18.running)return;lab18Close(performance.now());drop22();','if(!lab18.running)return;v2.poll47();lab18Close(performance.now());drop22();');
 sub('profile42:q.profile42||[],cpuBreakdown33:', 'profile42:q.profile42||[],deep47:deepRows47(q),cpuBreakdown33:');
 sub('driverSyncMs:null,terrain46:', 'driverSyncMs:null,deep47:{...deep47},terrain46:');
 if(!png)sub("if(lab18.row||!location.search.includes('probe=1')||window.layers35)return;","if(true)return;");
 return s
}
function suite47(src){
 let s=suite46(src);
 const changes=[
 ["q.get('reverse')==='1'?['Canvas','V4.4','V4.2']:['Canvas','V4.2','V4.4']","q.get('reverse')==='1'?['Canvas','V5.0a','V4.4']:['Canvas','V4.4','V5.0a']"],
 ["pho-webgl-v44-markings-terrain-v1-","pho-webgl-v50a-deep-atlas-v1-"],
 ["terrain46:order[i]==='V4.4'?'1':'0'","terrain46:i?'1':'0',diag47:i?'1':'0',atlas47:order[i]==='V5.0a'?'1':'0',gpu:q.get('gpu')==='0'?'0':'1'"],
 ["terrain46:1,probe:1","terrain46:1,diag47:1,atlas47:1,gpu:q.get('gpu')==='0'?'0':'1',png:q.get('png')==='1'?'1':'0',probe:1"],
 ["V4.4-suite.json","V5.0a-deep-suite.json"],["version:'4.4',order","version:'5.0a',order"],["Preflight V4.4","Preflight V5.0a"],
 ["Canvas, V4.2 và V4.4 terrain","Canvas, V4.4 và V5.0a · chuyên sâu"],
 ["if(order[i]==='V4.4'){","if(order[i]==='V5.0a'){"],["if(order[i]==='V4.4'&&loss","if(order[i]==='V5.0a'&&loss"],
 ["if(order[i]==='V4.4'&&(!d.terrain46","if(i&&(!d.terrain46"],
 ["d.summary.core=stats22","if(i&&(!d.deep47||d.rows.some(r=>!r.deep47?.frames)))d.assessment={status:'invalid',reason:'Thiếu profiler chuyên sâu'};\n  d.summary.core=stats22"],
 ["document.querySelector('section b').textContent=","("+dashboard47.toString()+")(results);\n  document.querySelector('section b').textContent="]
 ];
 for(const [a,b] of changes){if(!s.includes(a))throw Error('suite47 '+a);s=s.split(a).join(b)}return s
}
function relation48(a,b){
 if(Math.abs(a.x-b.x)>4||Math.abs(a.y-b.y)>4)return 0;
 const xo=a.x<b.x+b.w&&b.x<a.x+a.w,yo=a.y<b.y+b.h&&b.y<a.y+a.h;
 const ab=(a.x+a.w<=b.x&&yo)||(a.y+a.h<=b.y&&xo)||(a.x+a.w<=b.x&&a.y+a.h<=b.y);
 const ba=(b.x+b.w<=a.x&&yo)||(b.y+b.h<=a.y&&xo)||(b.x+b.w<=a.x&&b.y+b.h<=a.y);
 return ab&&!ba?1:ba&&!ab?-1:0
}
function graphCache48(maxNodes=4096,maxEdges=262144){
 const nodes=new Map(),bins=new Map(),stats={solves:0,newNodes:0,reusedNodes:0,pairTests:0,edgesBuilt:0,visibleEdges:0,cycles:0,fallbacks:0,resets:0,nodes:0,edges:0};
 let epoch=0,blocked=false,edges=0;
 const active=[],adj=[],deg=new Int32Array(maxNodes),queue=[],order=[];
 const key=(x,y,w,h)=>x+','+y+','+w+','+h,binKey=(x,y)=>x+','+y;
 function reset(){nodes.clear();bins.clear();edges=0;blocked=false;stats.resets++;stats.nodes=stats.edges=0}
 function fail(){stats.fallbacks++;return null}
 function solve(tiles){
  const n=tiles.length;if(blocked||n>maxNodes)return fail();
  active.length=n;epoch++;let created=0,reused=0,pairs=0,built=0,live=0;
  for(let i=0;i<n;i++){
   const t=tiles[i],x=t.x,y=t.y,w=t.sz?.w||1,h=t.sz?.h||1;
   if(![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return fail();
   const k=key(x,y,w,h);let a=nodes.get(k);
   if(a){if(a.epoch===epoch)return fail();reused++}
   else{
    if(nodes.size>=maxNodes){blocked=true;return fail()}
    a={x,y,w,h,incoming:[],epoch:0,index:-1};created++;
    const bx=Math.floor(x/4),by=Math.floor(y/4);
    for(let yy=by-1;yy<=by+1;yy++)for(let xx=bx-1;xx<=bx+1;xx++){
     const arr=bins.get(binKey(xx,yy));if(!arr)continue;
     for(const b of arr){
      if(Math.abs(x-b.x)>4||Math.abs(y-b.y)>4)continue;
      pairs++;const r=relation48(a,b);
      if(r){if(edges>=maxEdges){blocked=true;return fail()}if(r>0)b.incoming.push(a);else a.incoming.push(b);edges++;built++}
     }
    }
    const bk=binKey(bx,by);let arr=bins.get(bk);if(!arr)bins.set(bk,arr=[]);arr.push(a);nodes.set(k,a)
   }
   a.epoch=epoch;a.index=i;active[i]=a
  }
  for(let i=0;i<n;i++){(adj[i]??=[]).length=0;deg[i]=0}
  // Iterate target indices in ascending order. The old nested pair loop
  // appends each source's outgoing edges in exactly this same order.
  for(let i=0;i<n;i++)for(const src of active[i].incoming)if(src.epoch===epoch){
   adj[src.index].push(i);deg[i]++;live++
  }
  queue.length=order.length=0;for(let i=0;i<n;i++)if(!deg[i])queue.push(i);
  for(let head=0;head<queue.length;head++){
   const u=queue[head];order.push(u);
   for(const j of adj[u])if(--deg[j]===0)queue.push(j)
  }
  stats.solves++;stats.newNodes+=created;stats.reusedNodes+=reused;stats.pairTests+=pairs;stats.edgesBuilt+=built;stats.visibleEdges+=live;stats.nodes=nodes.size;stats.edges=edges;
  if(order.length!==n)stats.cycles++;
  return {order:order.slice(),created,reused,pairs,built,live}
 }
 return {solve,reset,stats}
}
function referenceOrder48(tiles){
 const n=tiles.length,adj=Array.from({length:n},()=>[]),indeg=new Int32Array(n);
 const a=tiles.map(t=>({x:t.x,y:t.y,w:t.sz?.w||1,h:t.sz?.h||1}));
 // Independent reproduction of legacy directed-edge predicates.
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
  const p=a[i],q=a[j];
  if(Math.abs(p.x-q.x)>4||Math.abs(p.y-q.y)>4)continue;
  const xo=p.x<q.x+q.w&&q.x<p.x+p.w,yo=p.y<q.y+q.h&&q.y<p.y+p.h;
  const ab=(p.x+p.w<=q.x&&yo)||(p.y+p.h<=q.y&&xo)||(p.x+p.w<=q.x&&p.y+p.h<=q.y);
  const ba=(q.x+q.w<=p.x&&yo)||(q.y+q.h<=p.y&&xo)||(q.x+q.w<=p.x&&q.y+q.h<=p.y);
  if(ab&&!ba){adj[i].push(j);indeg[j]++}else if(ba&&!ab){adj[j].push(i);indeg[i]++}
 }
 const q=[],out=[];for(let i=0;i<n;i++)if(!indeg[i])q.push(i);
 for(let h=0;h<q.length;h++){const u=q[h];out.push(u);for(const j of adj[u])if(--indeg[j]===0)q.push(j)}
 return out
}
function tileRange48(bounds,density,px){
 const side=(px-4)/density;
 const l=Math.floor(bounds[0]/side),r=Math.floor(bounds[2]/side),t=Math.floor(bounds[1]/side),b=Math.floor(bounds[3]/side);
 return {side,l,r,t,b,count:(r-l+1)*(b-t+1),bytes:(r-l+1)*(b-t+1)*px*px*8}
}
function dashboard48(results){
 const wrap=document.createElement('section');wrap.style.cssText='padding:12px;overflow:auto;max-width:100%';
 const title=document.createElement('h3');title.textContent='V5.0b · Ablation: topology và độ hạt terrain';wrap.append(title);
 const p=document.createElement('p');p.textContent='T = chỉ cache đồ thị. B = T + tile 256px. Mọi lượt dùng atlas V4.4, cùng profiler, cùng chất lượng. Số cặp mới khác số cạnh đang dùng. Capture thừa = diện tích raster bounding box so với số tile thật sự upload.';wrap.append(p);
 const table=document.createElement('table');table.style.cssText='border-collapse:collapse;font:12px monospace;white-space:nowrap';
 const f=v=>Number.isFinite(v)?v.toFixed(2):'—';
 function row(vals,head=false){const tr=document.createElement('tr');for(const v of vals){const c=document.createElement(head?'th':'td');c.style.cssText='padding:6px 8px;border:1px solid #8885;text-align:right';c.textContent=v;tr.append(c)}table.append(tr)}
 row(['Bản','Pha','FPS','Topo ms','Footprint ms','Cặp mới','Node mới','Node dùng lại','Cạnh hiện','Tile px','Tile hit','Tile miss','Tile cũ','Tile dirty','Tile evict','Capture MPix','Capture thừa %','Nền MiB','Draw GL','CPU P95'],true);
 for(const d of results)for(const r of d.rows||[]){
  const x=r.deep47,c=x?.counters||{},m=x?.meanMs||{},a=r.begin?.gpu2,b=r.end?.gpu2;
  row([d.stage,r.name,f(r.drawFps),f(m.topology47),f(m.footprint47),c.graphPairs??c.topoPairs??'—',c.graphNew??'—',c.graphReuse??'—',c.graphVisibleEdges??c.topoEdges??'—',d.deep48?.tilePx??'—',c.tileHit48??'—',c.tileMiss48??'—',c.tileStale48??'—',c.tileDirty48??'—',c.tileEvict48??'—',f(c.capturePixels48/1e6),f(c.capturePixels48?100*(1-(c.uploadPixels48||0)/c.capturePixels48):NaN),f((b?.groundBytes-a?.groundBytes)/1048576),r.gl?.drawCalls??'—',f(r.cpuP95)])
 }
 wrap.append(table);document.body.append(wrap)
}
function patch48(s,q){
 if(q.searchParams.get('arm')!=='C'||q.searchParams.get('diag47')!=='1')return s;
 const graph=q.searchParams.get('graph48')==='1',small=q.searchParams.get('tile48')==='1';
 const stage=graph?(small?'V5.0b':'V5.0b-T'):'V4.4';
 function sub(a,b){const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('V5.0b hook '+a.slice(0,120));s=s.slice(0,i)+b+s.slice(i+a.length)}
 sub("stage:'V4.4'","stage:'"+stage+"'");
 sub('const atlas47Enabled=false,gpu47Enabled=',[relation48,graphCache48,referenceOrder48,tileRange48].map(f=>f.toString()).join('\n')+`\nconst graph48Enabled=${graph},tilePx48=${small?256:512},tileInner48=tilePx48-4,tileCols48=2048/tilePx48,tileCap48=tileCols48*(3072/tilePx48),tileBytes48=tilePx48*tilePx48*4;\nconst topology48=graphCache48(),audit48={checked:0,pass:true,items:0,mismatch:null};let graphGrid48=null;\nconst atlas47Enabled=false,gpu47Enabled=`);
 // Add graph path only on exact previous-order cache miss. Same Kahn output,
 // including cycle behavior; unsupported geometry uses unchanged legacy path.
 const first='        count47("topoMiss");let pairs47=0,nearCount47=0,edges47=0;';
 sub(first,`        count47("topoMiss");let solved48=null;
        if(graph48Enabled){
         if(graphGrid48!==state.grid){topology48.reset();graphGrid48=state.grid}
         meters.enter('graphSolve48');try{solved48=topology48.solve(_tiles)}finally{meters.leave()}
         if(solved48){
          count47("graphNew",solved48.created);count47("graphReuse",solved48.reused);count47("graphPairs",solved48.pairs);count47("graphBuiltEdges",solved48.built);count47("graphVisibleEdges",solved48.live);count47("graphSolves");
          if(!lab18.row&&labFill18.done&&_n>=64&&audit48.checked<1){
           const expected48=referenceOrder48(_tiles),actual48=solved48.order;
           audit48.checked++;audit48.items+=_n;
           if(expected48.length!==actual48.length||expected48.some((v,i)=>v!==actual48[i])){audit48.pass=false;audit48.mismatch={expected:expected48.length,actual:actual48.length};solved48=null}
          }
         }else count47("graphFallback");
        }
        if(solved48){
         const _ordered=solved48.order;
         if(_ordered.length===_n){topologyCache49={key:_topoKey49,order:_ordered};for(let k=0;k<_n;k++)drawList[_tIdx[k]]=_tiles[_ordered[k]]}
        }else{
        let pairs47=0,nearCount47=0,edges47=0;`);
 sub('          for (let k = 0; k < _n; k++) drawList[_tIdx[k]] = _tiles[_ordered[k]];\n        }\n        }\n      }\n    }\n\n    }finally{meters.leave()}','          for (let k = 0; k < _n; k++) drawList[_tIdx[k]] = _tiles[_ordered[k]];\n        }\n        }\n        }\n      }\n    }\n\n    }finally{meters.leave()}');
 // Texture dimensions unchanged; only slot granularity changes.
 sub('const side=508/target,count=(Math.floor(bounds[2]/side)-Math.floor(bounds[0]/side)+1)*(Math.floor(bounds[3]/side)-Math.floor(bounds[1]/side)+1);\n return count<=24?target:base','const count=tileRange48(bounds,target,tilePx48).count;\n return count<=tileCap48?target:base');
 sub('const side=508/d,l=Math.floor(bounds[0]/side),t=Math.floor(bounds[1]/side),r=Math.floor(bounds[2]/side),b=Math.floor(bounds[3]/side);\n  if((r-l+1)*(b-t+1)>24)continue;','const {side,l,t,r,b,count}=tileRange48(bounds,d,tilePx48);\n  if(count>tileCap48)continue;');
 const start=s.indexOf('function inner22_resident(h,t){'),end=s.indexOf('\n   function begin(h,dx,dy,ww,hh,dirty){',start);
 if(start<0||end<0)throw Error('resident range');
 let r=s.slice(start,end);
 const changes=[
 ['const side=508/density,key=density+\'/\'+tail;','const side=tileInner48/density,key=density+\'/\'+tail;'],
 ['if((right-left+1)*(bottom-top+1)>24)','if((right-left+1)*(bottom-top+1)>tileCap48)'],
 ['if(!e)e={id,x,y,px,py,side};','count47("tileMiss48");if(e?.dirty)count47("tileDirty48");else if(e)count47("tileStale48");else count47("tileNew48");\n        if(!e)e={id,x,y,px,py,side};'],
 ['}else stats.tileHits=(stats.tileHits||0)+1;','}else{stats.tileHits=(stats.tileHits||0)+1;count47("tileHit48")}'],
 ['*508+4','*tileInner48+4'],
 ['if(h.cv.width!==w)','count47("capturePixels48",w*height);count47("uploadPixels48",missing.length*tilePx48*tilePx48);count47("terrainCaptures48");\n      if(h.cv.width!==w)'],
 ['if(tiles.size<24)','if(tiles.size<tileCap48)'],
 ['tiles.delete(old.id);','if(!old)throw Error("tile pin invariant");count47("tileEvict48");tiles.delete(old.id);'],
 ['(e.index%4)*512','(e.index%tileCols48)*tilePx48'],
 ['Math.floor(e.index/4)*512','Math.floor(e.index/tileCols48)*tilePx48'],
 ['(e.x-a)*508','(e.x-a)*tileInner48'],['(e.y-b)*508','(e.y-b)*tileInner48'],
 ['e.u,e.v,512,512','e.u,e.v,tilePx48,tilePx48'],
 ['1048576','tileBytes48'],
 ['508/2048','tileInner48/2048'],['508/3072','tileInner48/3072']
 ];
 for(const [a,b] of changes){if(!r.includes(a))throw Error('terrain48 '+a);r=r.split(a).join(b)}
 s=s.slice(0,start)+r+s.slice(end);
 sub('valid34=regionalAudit44.pass&&!!warm42&&','valid34=(!graph48Enabled||(audit48.checked>0&&audit48.pass))&&regionalAudit44.pass&&!!warm42&&');
 sub("regionalAudit44,warmPreparation42:v2.stats.nightPreparation||null","regionalAudit44,graphAudit48:{...audit48},tilePx48,tileCap48,warmPreparation42:v2.stats.nightPreparation||null");
 sub('driverSyncMs:null,deep47:', 'driverSyncMs:null,deep48:{graphEnabled:graph48Enabled,graph:{...topology48.stats},audit:{...audit48},tilePx:tilePx48,tileCapacity:tileCap48,tileBudgetBytes:2048*3072*8},deep47:');
 // Keep every measured frame, without screenshots or duplicate snapshots.
 sub('deep47:deepRows47(q),cpuBreakdown33:',`deep47:deepRows47(q),detail48:(q.detail||[]).map(f=>({index:f.index,camera:f.camera,cpuMs:f.cpuMs,untrackedMs:f.untrackedMs,exclusive:f.exclusive,counts:f.counts})),cpuBreakdown33:`);
 return s
}
function suite48(src){
 let s=suite47(src);
 const changes=[
 ["q.get('reverse')==='1'?['Canvas','V5.0a','V4.4']:['Canvas','V4.4','V5.0a']","q.get('reverse')==='1'?['Canvas','V5.0b','V5.0b-T','V4.4']:['Canvas','V4.4','V5.0b-T','V5.0b']"],
 ["pho-webgl-v50a-deep-atlas-v1-","pho-webgl-v50b-graph-tile-ablation-v1-"],
 ["atlas47:order[i]==='V5.0a'?'1':'0'","atlas47:'0',graph48:order[i].startsWith('V5.0b')?'1':'0',tile48:order[i]==='V5.0b'?'1':'0'"],
 ["atlas47:1,gpu:","atlas47:0,graph48:1,tile48:1,gpu:"],
 ["V5.0a-deep-suite.json","V5.0b-deep-suite.json"],["version:'5.0a',order","version:'5.0b',order"],["Preflight V5.0a","Preflight V5.0b"],
 ["V5.0a · Báo cáo chuyên sâu","V5.0b · Báo cáo chuyên sâu"],
 ["Canvas, V4.4 và V5.0a · chuyên sâu","Canvas · V4.4 · V5.0b-T · V5.0b"],
 ["if(order[i]==='V5.0a'){","if(order[i]==='V5.0b'){"],["if(order[i]==='V5.0a'&&loss","if(order[i]==='V5.0b'&&loss"],
 ["(i+1)+'/3 · '","(i+1)+'/'+order.length+' · '"],["+'/3 lượt hợp lệ","+'/'+order.length+' lượt hợp lệ"],
 ["d.summary.core=stats22","if(i&&(!d.deep48||d.rows.some(r=>!r.detail48?.length)))d.assessment={status:'invalid',reason:'Thiếu telemetry V5.0b'};\n  if(order[i].startsWith('V5.0b')&&(!d.deep48?.audit?.pass||!d.deep48?.audit?.checked||!d.deep48?.graph?.solves))d.assessment={status:'invalid',reason:'Graph parity hoặc cache chưa hoạt động'};\n  if(order[i]==='V5.0b'&&(d.deep48?.tilePx!==256||d.deep48?.tileCapacity!==96))d.assessment={status:'invalid',reason:'Tile config mismatch'};\n  d.summary.core=stats22"],
 ["document.querySelector('section b').textContent=","("+dashboard48.toString()+")(results);\n  document.querySelector('section b').textContent="]
 ];
 for(const [a,b] of changes){if(!s.includes(a))throw Error('suite48 '+a);s=s.split(a).join(b)}return s
}
function roadFragments49(limit=14000,maxVertices=750000){
 const entries=new Map(),stats={hit:0,miss:0,changed:0,evicted:0,vertices:0,peakVertices:0,entries:0};
 function get(id,sig,build){
  const old=entries.get(id);
  if(old&&old.sig===sig){stats.hit++;entries.delete(id);entries.set(id,old);return old.parts}
  stats.miss++;if(old){stats.changed++;stats.vertices-=old.vertices;entries.delete(id)}
  const parts=build(),vertices=parts.reduce((n,p)=>n+p[0].length,0);
  if(vertices<=maxVertices){
   while(entries.size&&(entries.size>=limit||stats.vertices+vertices>maxVertices)){
    const k=entries.keys().next().value;stats.vertices-=entries.get(k).vertices;entries.delete(k);stats.evicted++
   }
   entries.set(id,{sig,parts,vertices});stats.vertices+=vertices;stats.peakVertices=Math.max(stats.peakVertices,stats.vertices)
  }
  stats.entries=entries.size;return parts
 }
 return {get,stats}
}
function ringBuckets49(points,size){
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
 for(const p of points){l=Math.min(l,p[0]);r=Math.max(r,p[0]);t=Math.min(t,p[1]);b=Math.max(b,p[1])}
 const out=[];
 for(let y=Math.max(0,Math.floor(t+.5));y<=Math.min(size-1,Math.floor(b+.5));y++)for(let x=Math.max(0,Math.floor(l+.5));x<=Math.min(size-1,Math.floor(r+.5));x++)out.push([x,y]);
 return out
}
function components49(roads){
 // Conservative rounded AABBs: include touching quads (including seam
 // stitching), then merge overlapping component boxes to retain nested holes.
 const n=roads.length,parents=Int32Array.from({length:n},(_,i)=>i),boxes=[],bins=new Map();
 const find=i=>{while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i]}return i};
 const join=(a,b)=>{a=find(a);b=find(b);if(a!==b)parents[b]=a};
 const overlap=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
 const union=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])];
 if(n>30000)return null;
 for(let i=0;i<n;i++){
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
  for(const p of roads[i]){if(!Number.isFinite(p[0])||!Number.isFinite(p[1]))return null;const x=Math.round(p[0]*10000),y=Math.round(p[1]*10000);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  if(l===Infinity)return null;
  const a=[l-2,t-2,r+2,b+2];boxes.push(a);
  const x0=Math.floor(a[0]/40000),x1=Math.floor(a[2]/40000),y0=Math.floor(a[1]/40000),y1=Math.floor(a[3]/40000);
  if((x1-x0+1)*(y1-y0+1)>4096)return null;
  const seen=new Set();
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const k=x+','+y;let list=bins.get(k);if(!list)bins.set(k,list=[]);
   for(const j of list)if(!seen.has(j)){seen.add(j);if(overlap(a,boxes[j]))join(i,j)}
   list.push(i)
  }
 }
 let groups=new Map();
 for(let i=0;i<n;i++){const k=find(i);let g=groups.get(k);if(!g)groups.set(k,g={ids:[],box:boxes[i]});g.ids.push(i);g.box=union(g.box,boxes[i])}
 const out=[...groups.values()];
 if(out.length>1024)return null;
 let changed=true;
 while(changed){changed=false;outer:for(let i=0;i<out.length;i++)for(let j=i+1;j<out.length;j++)if(overlap(out[i].box,out[j].box)){
  out[i].box=union(out[i].box,out[j].box);out[i].ids.push(...out[j].ids);out.splice(j,1);changed=true;break outer
 }}
 return out.map(g=>g.ids.sort((a,b)=>a-b)).sort((a,b)=>a[0]-b[0])
}
function islandComponents49(){
 const cache=new Map(),stats={calls:0,groups:0,largest:0,hit:0,miss:0,polysReused:0,polysComputed:0,fullFallback:0,bytes:0,peakBytes:0,evictions:0,audits:0,auditFailures:0};
 const maxBytes=8*1048576,checks=[];let pendingBytes=0;
 function run(fn,self,args){
  const [roads,size]=args;stats.calls++;
  const groups=components49(roads);
  if(!groups||groups.length<=1){stats.fullFallback++;stats.largest=Math.max(stats.largest,roads.length);return fn.apply(self,args)}
  stats.groups+=groups.length;let out=[],changed=false;
  // Preserve original polygon order within every component.
  for(const ids of groups){
   stats.largest=Math.max(stats.largest,ids.length);
   const part=ids.map(i=>roads[i]),key=JSON.stringify([part,size]);let old=cache.get(key);
   if(old){cache.delete(key);cache.set(key,old);stats.hit++;stats.polysReused+=ids.length;out.push(...JSON.parse(old.value));continue}
   stats.miss++;stats.polysComputed+=ids.length;changed=true;
   const result=fn.call(self,part,size),value=JSON.stringify(result),bytes=2*(key.length+value.length);
   if(bytes<=maxBytes){while(cache.size&&stats.bytes+bytes>maxBytes){const k=cache.keys().next().value;stats.bytes-=cache.get(k).bytes;cache.delete(k);stats.evictions++}cache.set(key,{value,bytes});stats.bytes+=bytes;stats.peakBytes=Math.max(stats.peakBytes,stats.bytes)}
   out.push(...result)
  }
  // Strict global ordered parity. For multiple visible faces, their relative
  // order may depend on Clipper traversal; use the original instead.
  if(out.length>1){stats.fullFallback++;return fn.apply(self,args)}
  // Audit distinct component inputs outside timed frames before exporting.
  const serialized=JSON.stringify([roads,size]),actual=JSON.stringify(out);
  if(changed&&!checks.some(c=>c.key===serialized)){
   const bytes=2*(serialized.length+actual.length);
   if(checks.length>=6||pendingBytes+bytes>8*1048576){stats.fullFallback++;return fn.apply(self,args)}
   checks.push({fn,self,key:serialized,actual});pendingBytes+=bytes
  }
  return out
 }
 function audit(){
  for(const c of checks){stats.audits++;try{if(JSON.stringify(c.fn.apply(c.self,JSON.parse(c.key)))!==c.actual)stats.auditFailures++}catch{stats.auditFailures++}}
  checks.length=0;pendingBytes=0;return stats.auditFailures===0
 }
 return {run,audit,stats}
}
function dashboard49(results){
 const panel=document.createElement('section');panel.style.cssText='padding:12px;overflow:auto';
 const h=document.createElement('h3');h.textContent='V5.0c · Road / Island edit audit';panel.append(h);
 const table=document.createElement('table');table.style.cssText='border-collapse:collapse;white-space:nowrap;font:12px monospace';
 function row(values){const tr=table.insertRow();for(const val of values){const td=tr.insertCell();td.style.cssText='padding:6px;border:1px solid #8885';td.textContent=val}}
 row(['Bản','Pha','CPU TB','CPU max','Đường 7 lớp ms','Island detect ms','Tess hit','Tess miss','Path hit','Path miss','Ring hit','Bucket hit','Island group hit','Island fallback','Batches']);
 const f=v=>Number.isFinite(v)?v.toFixed(2):'—';
 for(const d of results)for(const r of d.rows||[]){const x=r.deep47,m=x?.meanMs||{},c=x?.counters||{};row([d.stage,r.name,f(x?.cpuMean),f(Math.max(...r.cpuMs)),f(Object.entries(m).filter(([k])=>k.startsWith('junctionLayer42:')).reduce((n,[,v])=>n+v,0)),f(m.islandDetect||0),c.triHit49??0,c.triMiss49??0,c.pathHit49??0,c.pathMiss49??0,c.ringHit49??0,c.bucketHit49??0,d.deep49?.islands?.hit??0,d.deep49?.islands?.fullFallback??0,d.deep49?.road?.batches??0])}
 panel.append(table);document.body.append(panel)
}
function patch49(s,q){
 if(q.searchParams.get('arm')!=='C'||q.searchParams.get('tile48')!=='1')return s;
 const road=q.searchParams.get('road49')==='1',island=q.searchParams.get('island49')==='1',stage=road?(island?'V5.0c':'V5.0c-R'):'V5.0b';
 function sub(a,b){const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('V5.0c hook '+a.slice(0,100));s=s.slice(0,i)+b+s.slice(i+a.length)}
 sub("stage:'V5.0b'","stage:'"+stage+"'");
 sub('const graph48Enabled=true,tilePx48=256,',[roadFragments49,ringBuckets49,components49,islandComponents49].map(f=>f.toString()).join('\n')+`\nconst road49Enabled=${road},island49Enabled=${island},fragments49=roadFragments49(),islands49=islandComponents49();\nconst absolute49=new WeakMap(),paths49=new WeakMap(),buckets49=new WeakMap(),triangles49=new WeakMap();\nconst road49Stats={pathHits:0,pathMisses:0,ringHits:0,ringMisses:0,bucketHits:0,bucketMisses:0,triHits:0,triMisses:0,batches:0,editCells:0,editRoads:0,fragmentAudit:0,fragmentErrors:0,islandAudit:true};\nconst graph48Enabled=true,tilePx48=256,`);
 // Keep exact whole input memo; only replace the expensive cache-miss detector.
 sub('const result=fn.apply(self,args),value=JSON.stringify(result);','const result=island49Enabled?islands49.run(fn,self,args):fn.apply(self,args),value=JSON.stringify(result);');
 // Absolute ring and spatial bucket membership are immutable for cached fragments.
 sub('function junctionInsert212(index,points){\n    let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;',`function junctionInsert212(index,points){
    if(road49Enabled){
     let memo=buckets49.get(points);
     if(!memo||memo.size!==MAP_SIZE){memo={size:MAP_SIZE,keys:ringBuckets49(points,MAP_SIZE).map(([x,y])=>junctionKey212(x,y))};buckets49.set(points,memo);road49Stats.bucketMisses++;count47("bucketMiss49")}
     else{road49Stats.bucketHits++;count47("bucketHit49")}
     for(const k of memo.keys){let list=index.get(k);if(!list)index.set(k,list=[]);list.push(points)}
     return
    }
    let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;`);
 sub('const absolute=(node,points)=>points.map(p=>[node.x+p[0],node.y+p[1]]);',`const absolute=(node,points)=>{
      if(!road49Enabled)return points.map(p=>[node.x+p[0],node.y+p[1]]);
      const old=absolute49.get(points);
      if(old&&old.x===node.x&&old.y===node.y){road49Stats.ringHits++;count47("ringHit49");return old.ring}
      const ring=points.map(p=>[node.x+p[0],node.y+p[1]]);absolute49.set(points,{x:node.x,y:node.y,ring});road49Stats.ringMisses++;count47("ringMiss49");return ring
    };`);
 sub('const poly=(node,points,z)=>{roadSplit33.poly(node,points,z);',`const poly=(node,points,z)=>{roadSplit33.poly(node,points,z);
      if(road49Enabled&&pen21 instanceof Path2D&&typeof pen21.addPath==='function'&&points.length>=3){
       let c=paths49.get(points);
       if(!c||c.x!==node.x||c.y!==node.y||c.z!==z||c.hw!==ISO_HW||c.hh!==ISO_HH){
        const path=new Path2D();let area=0;for(let i=0;i<points.length;i++){const p=points[i],q=points[(i+1)%points.length];area+=p[0]*q[1]-p[1]*q[0]}
        const ordered=area<0?points.slice().reverse():points;
        for(let i=0;i<ordered.length;i++){const p=ordered[i],v=gridToIso(node.x+p[0],node.y+p[1]);if(i)path.lineTo(v.x,v.y-z);else path.moveTo(v.x,v.y-z)}path.closePath();
        c={x:node.x,y:node.y,z,hw:ISO_HW,hh:ISO_HH,path};paths49.set(points,c);road49Stats.pathMisses++;count47("pathMiss49")
       }else{road49Stats.pathHits++;count47("pathHit49")}
       pen21.addPath(c.path);return
      }`);
 // Cache tessellation of immutable local polygons, including exact projection.
 sub('const points=p.map(a=>{const v=gridToIso(n.x+a[0],n.y+a[1]);return [v.x,v.y-z]}),q=tessellate34(points);',`let memo=road49Enabled?triangles49.get(p):null,points,q;
  if(memo&&memo.x===n.x&&memo.y===n.y&&memo.z===z&&memo.hw===ISO_HW&&memo.hh===ISO_HH){({points,q}=memo);road49Stats.triHits++;count47("triHit49")}
  else{points=p.map(a=>{const v=gridToIso(n.x+a[0],n.y+a[1]);return [v.x,v.y-z]});q=tessellate34(points);if(road49Enabled){triangles49.set(p,{x:n.x,y:n.y,z,hw:ISO_HW,hh:ISO_HH,points,q});road49Stats.triMisses++;count47("triMiss49")}}`);
 // Dependency signature derives from *resolved* cap and internal approaches;
 // no fixed-radius assumption for hub groups. Curves stay on original path.
 const a=s.indexOf('      for(const node of nodes){\n        const arms=node.arms;',s.indexOf('const layer=(kind,col,z,terminal,inflate=0,record=false)=>'));
 const b=s.indexOf('      for(const pair of pairs.values())draw(pair,pairPoly',a);
 if(a<0||b<0)throw Error('node fragment range');
 const body=s.slice(a,b),inner=body.slice(body.indexOf('        const arms=node.arms;'),body.lastIndexOf('      }'));
 s=s.slice(0,a)+`      const emitNode49=(node,draw)=>{
${inner}
      };
      for(const node of nodes){
       if(!road49Enabled||!live||curves.length||!memo21){emitNode49(node,draw);continue}
       const pk=pairCells.has(key(node.x,node.y)),group=groupOf.has(key(node.x,node.y));
       const signature=JSON.stringify([W[kind],legacy[kind],terminal,inflate,pk,group,node.blockCap,node.arms.map(a=>[a.dx,a.dy,a.n,a.ux,a.uy,a.nx,a.ny,a.external,group&&internalApproach(node,a)])]);
       const id=[node.x,node.y,kind,inflate].join('/');
       const build=()=>{const out=[];emitNode49(node,(n,p,core=false)=>out.push([p,core]));return out};
       const parts=fragments49.get(id,signature,build);
       // One exact runtime fragment audit per material on a real cache hit.
       if(!lab18.row&&road49Stats.fragmentAudit<7&&fragments49.stats.hit>0){
        road49Stats.fragmentAudit++;if(JSON.stringify(parts)!==JSON.stringify(build()))road49Stats.fragmentErrors++
       }
       for(const [p,isCore] of parts)draw(node,p,isCore)
      }
`+s.slice(b);
 // Retain pair polygons with exact adjacency and widths too.
 sub("for(const pair of pairs.values())draw(pair,pairPoly(pair,kind,inflate),diagPairCore211(pair.h,pair.f,pair.k));",`for(const pair of pairs.values()){
       const isCore=diagPairCore211(pair.h,pair.f,pair.k);
       if(!road49Enabled||!memo21){draw(pair,pairPoly(pair,kind,inflate),isCore);continue}
       const id=['pair',pair.x,pair.y,pair.h,pair.f,pair.k,kind,inflate].join('/'),sig=JSON.stringify([W[kind],legacy[kind],pair.before,pair.after,pairs.has(pair.h+':'+pair.f+':'+(pair.k-1)),pairs.has(pair.h+':'+pair.f+':'+(pair.k+1)),isCore]);
       const p=fragments49.get(id,sig,()=>[[pairPoly(pair,kind,inflate),isCore]]);
       draw(pair,p[0][0],p[0][1])
      }`);
 // Existing edit22 already commits a batch once. Instrument and deduplicate damage
 // list without narrowing the original conservative terrain invalidation.
 sub('labFillRefresh18();v2.damage(changes22);',`const batch49=[...new Map(changes22.map(c=>[c.y*MAP_SIZE+c.x,c])).values()];
  road49Stats.batches++;road49Stats.editCells+=batch49.length;road49Stats.editRoads+=batch49.filter(c=>isRoadType(c.c.type)).length;
  count47("editBatches49");count47("editCells49",batch49.length);
  labFillRefresh18();v2.damage(batch49);`);
 sub('v2.poll47();lab18Close(performance.now());drop22();','v2.poll47();lab18Close(performance.now());road49Stats.islandAudit=islands49.audit();drop22();');
 sub('driverSyncMs:null,deep48:', 'driverSyncMs:null,deep49:{roadEnabled:road49Enabled,islandEnabled:island49Enabled,road:{...road49Stats},fragments:{...fragments49.stats},islands:{...islands49.stats}},deep48:');
 return s
}
function suite49(src){
 let s=suite48(src);
 const changes=[
 ["q.get('reverse')==='1'?['Canvas','V5.0b','V5.0b-T','V4.4']:['Canvas','V4.4','V5.0b-T','V5.0b']","q.get('reverse')==='1'?['Canvas','V5.0c','V5.0c-R','V5.0b']:['Canvas','V5.0b','V5.0c-R','V5.0c']"],
 ["pho-webgl-v50b-graph-tile-ablation-v1-","pho-webgl-v50c-road-island-ablation-v1-"],
 ["graph48:order[i].startsWith('V5.0b')?'1':'0',tile48:order[i]==='V5.0b'?'1':'0'","graph48:i?'1':'0',tile48:i?'1':'0',road49:order[i].startsWith('V5.0c')?'1':'0',island49:order[i]==='V5.0c'?'1':'0'"],
 ["graph48:1,tile48:1,gpu:","graph48:1,tile48:1,road49:1,island49:1,gpu:"],
 ["V5.0b-deep-suite.json","V5.0c-deep-suite.json"],["version:'5.0b',order","version:'5.0c',order"],["Preflight V5.0b","Preflight V5.0c"],
 ["Canvas · V4.4 · V5.0b-T · V5.0b","Canvas · V5.0b · V5.0c-R · V5.0c"],
 ["if(order[i]==='V5.0b'){","if(order[i]==='V5.0c'){"],["if(order[i]==='V5.0b'&&loss","if(order[i]==='V5.0c'&&loss"],
 ["if(order[i].startsWith('V5.0b')&&","if(i&&"],["if(order[i]==='V5.0b'&&(d.deep48","if(i&&(d.deep48"],
 ["d.summary.core=stats22","if(i&&(!d.deep49||d.deep49.road.batches!==2))d.assessment={status:'invalid',reason:'Thiếu batch edit telemetry'};\n  if(order[i].startsWith('V5.0c')&&(!d.deep49?.fragments?.hit||!d.deep49?.road?.triHits||d.deep49.road.fragmentErrors||!d.deep49.road.islandAudit))d.assessment={status:'invalid',reason:'Road cache hoặc island parity không đạt'};\n  d.summary.core=stats22"],
 ["document.querySelector('section b').textContent=","("+dashboard49.toString()+")(results);\n  document.querySelector('section b').textContent="]
 ];
 for(const [a,b] of changes){if(!s.includes(a))throw Error('suite49 '+a);s=s.split(a).join(b)}return s
}
