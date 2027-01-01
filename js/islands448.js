// Coordinates in tiles. Only the clipping boundary uses fixed point integers.
window.createIslands432 = function(C, iso, treeSprite, metrics) {
  'use strict';
  const S=10000, {Clipper:K, ClipType:T, PolyType:P, PolyFillType:F}=C;
  const point=([x,y])=>({X:Math.round(x*S),Y:Math.round(y*S)});
  const path=r=>r.map(point), world=r=>r.map(p=>[p.X/S,p.Y/S]);
  const area=r=>K.Area(r)/(S*S), positive=r=>area(r)>0?r:r.slice().reverse();
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  function clip(subject,other,type=T.ctDifference,tree=false){
    const k=new K(), result=tree?new C.PolyTree():[];
    // Keep shared ribbon edges together, including point contacts.
    k.AddPaths(subject,P.ptSubject,true);
    k.AddPaths(other,P.ptClip,true);
    k.Execute(type,result,F.pftNonZero,F.pftNonZero);
    return result;
  }
  function offset(paths,d){
    if(!paths.length)return [];
    const o=new C.ClipperOffset(2,80), out=[];
    o.AddPaths(paths,C.JoinType.jtMiter,C.EndType.etClosedPolygon);
    o.Execute(out,d*S);
    return out;
  }
  function detectRaw(roads,size){
    // Consecutive sampled quads share a complete cross section. Remove
    // these internal seams before union, retaining both sides of every bend.
    const input=[];
    const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
    for(let i=0;i<roads.length;i++){
      const r=roads[i];
      if(r.length!==4){input.push(positive(path(r)));continue;}
      const left=[r[0],r[1]],right=[r[3],r[2]];
      while(roads[i+1]?.length===4&&same(left.at(-1),roads[i+1][0])&&same(right.at(-1),roads[i+1][3])){
        const next=roads[++i];left.push(next[1]);right.push(next[2]);
      }
      input.push(positive(K.CleanPolygon(path(left.concat(right.reverse())),1.5)));
    }
    const tree=clip(input,[],T.ctUnion,true),out=[];
    for(let n=tree.GetFirst();n;n=n.GetNext()){
      if(!n.IsHole())continue;
      const ring=positive(n.Contour()), a=area(ring);
      if(a<.035)continue;
      const poly=world(ring), xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);
      const box=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
      if(box[0]<-.5||box[1]<-.5||box[2]>size-.5||box[3]>size-.5)continue;
      // Keep ordinary rectangular city blocks for manual zoning.
      const edges=poly.map((p,i)=>{
        const q=poly[(i+1)%poly.length];
        return {len:dist(p,q),angle:Math.atan2(q[1]-p[1],q[0]-p[0])};
      }).sort((a,b)=>b.len-a.len);
      const angle=edges[0].angle,c=Math.cos(angle),s=Math.sin(angle);
      const span=v=>Math.max(...v)-Math.min(...v);
      const w=span(poly.map(([x,y])=>x*c+y*s)), h=span(poly.map(([x,y])=>y*c-x*s));
      if(a/(w*h)>.965&&Math.min(w,h)>.8)continue;
      const land=[ring,...n.Childs().map(t=>positive(t.Contour()).slice().reverse())];
      out.push({land,box,angle,area:a,seed:(Math.imul(Math.round(box[0]*S),73856093)^Math.round(box[1]*S))>>>0});
    }
    return out;
  }

  // Production-only V5.1 grid-union fast path. Perf Lab keeps its frozen
  // baseline detector; never change persisted island geometry or fill keys.
  const useGridFast=/(?:\/index\.html|\/)$/.test(window.location?.pathname||'') &&
    !/(?:^|[?&])islandFast=0(?:&|$)/.test(window.location?.search||'');
  const detectMemo=new Map();
  const detectPerf={hits:0,misses:0,gridFast:0,fallbacks:0,input:0,compact:0};
  function rectBoundsGrid(r){
    let l=Infinity,t=Infinity,b=-Infinity,d=-Infinity;
    for(const p of r){if(!Number.isSafeInteger(p.X)||!Number.isSafeInteger(p.Y))return null;l=Math.min(l,p.X);t=Math.min(t,p.Y);b=Math.max(b,p.X);d=Math.max(d,p.Y)}
    if(b<=l||d<=t)return null;
    let perimeter=0,sum=0;
    for(let i=0;i<r.length;i++){
      const a=r[i],c=r[(i+1)%r.length];
      if(!(a.X===c.X&&(a.X===l||a.X===b)||a.Y===c.Y&&(a.Y===t||a.Y===d)))return null;
      perimeter+=Math.abs(a.X-c.X)+Math.abs(a.Y-c.Y);
      sum+=(a.X-l)*(c.Y-t)-(c.X-l)*(a.Y-t);
    }
    if(perimeter!==2*(b-l+d-t)||Math.abs(sum)!==2*(b-l)*(d-t))return null;
    return [l,t,b,d];
  }
  function convexGrid(r){
    // Every edge supports the convex hull, so a star/self-crossing path
    // cannot be discarded as an interior polygon.
    if(r.length>64||r.length<3)return false;
    let sign=0;
    for(let i=0;i<r.length;i++){
      const a=r[i],b=r[(i+1)%r.length],dx=b.X-a.X,dy=b.Y-a.Y;
      if(!dx&&!dy)continue;
      for(const p of r){
        const k=dx*(p.Y-a.Y)-dy*(p.X-a.X);
        if(k){const s=Math.sign(k);if(sign&&s!==sign)return false;sign=s}
      }
    }
    return !!sign&&K.Area(r)!==0;
  }
  function compactGrid(roads,size){
    if(roads.length<128||roads.length>30000||roads.some(r=>r.length===4))return null;
    // Limit integer products to the exact range of JS numbers.
    if(!Number.isFinite(size)||size>2048||size<=0)return null;
    const rects=[],rest=[];
    for(const raw of roads){
      if(!Array.isArray(raw)||raw.length<3||raw.length>256||raw.some(p=>!Array.isArray(p)||!Number.isFinite(p[0])||!Number.isFinite(p[1])||Math.abs(p[0])>2048||Math.abs(p[1])>2048))return null;
      const r=path(raw),box=rectBoundsGrid(r);
      if(box)rects.push(box);
      else{
        if(!convexGrid(r))return null;
        let l=Infinity,t=Infinity,b=-Infinity,d=-Infinity;
        for(const p of r){l=Math.min(l,p.X);t=Math.min(t,p.Y);b=Math.max(b,p.X);d=Math.max(d,p.Y)}
        rest.push([l,t,b,d]);
      }
    }
    if(rects.length<32)return null;
    function merge(a,vertical){
      const runs=new Map(),out=[];
      for(const [l,t,r,b] of a){
        const [u,v,c,d]=vertical?[t,b,l,r]:[l,r,t,b],key=c+','+d;
        let row=runs.get(key);if(!row)runs.set(key,row=[]);row.push([u,v,c,d]);
      }
      for(const row of runs.values()){
        row.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
        let last=null;
        const put=()=>{if(last){const [u,v,c,d]=last;out.push(vertical?[c,u,d,v]:[u,c,v,d])}};
        for(const r of row){if(last&&r[0]<=last[1])last[1]=Math.max(last[1],r[1]);else{put();last=r}}
        put();
      }
      return out;
    }
    const merged=merge(merge(rects,false),true);
    if(merged.length>=roads.length*.75||merged.length>2048)return null;
    // Only discard a convex polygon if its complete bounding box lies
    // inside one merged rectangle. Otherwise preserve the original union.
    for(const [l,t,r,b] of rest){
      if(!merged.some(a=>a[0]<=l&&a[1]<=t&&a[2]>=r&&a[3]>=b))return null;
    }
    return merged.map(([l,t,r,b])=>[{X:l,Y:t},{X:r,Y:t},{X:r,Y:b},{X:l,Y:b}]);
  }
  function emptyGridFast(roads,size){
    const input=compactGrid(roads,size);
    if(!input)return false;
    detectPerf.input+=roads.length;detectPerf.compact+=input.length;
    const tree=clip(input,[],T.ctUnion,true);
    // Only return an empty result when every hole is provably an ordinary
    // axis-aligned rectangular block (or a tiny ignored rectangle). For
    // any actual island use the original detector, retaining exact ring
    // order, angle, seed, nested holes, and save identity.
    for(let n=tree.GetFirst();n;n=n.GetNext()){
      if(!n.IsHole())continue;
      const b=rectBoundsGrid(n.Contour());
      if(!b)return false;
      const w=(b[2]-b[0])/S,h=(b[3]-b[1])/S;
      if(!(w*h<.035||Math.min(w,h)>.8))return false;
    }
    detectPerf.gridFast++;return true;
  }
  function detect(roads,size){
    if(!useGridFast)return detectRaw(roads,size);
    // Exact input memo (ordered coordinates and map size), independent
    // of camera and day/night. Deep-copy every hit; never share faces
    // with mutable game state. Bound memory and avoid nonfinite aliases.
    let key=null;
    if(roads.length<=30000&&Number.isFinite(size)&&roads.every(r=>Array.isArray(r)&&r.every(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])))){
      const k=JSON.stringify([size,roads]);if(k.length<=1000000)key=k;
    }
    if(key!==null&&detectMemo.has(key)){
      const value=detectMemo.get(key);detectMemo.delete(key);detectMemo.set(key,value);detectPerf.hits++;return JSON.parse(value);
    }
    detectPerf.misses++;
    let out;
    // Do not risk a crash or malformed geometry from a fast-path failure.
    try{if(emptyGridFast(roads,size))out=[]}catch(_){}
    if(out===undefined){detectPerf.fallbacks++;out=detectRaw(roads,size)}
    if(key!==null){const v=JSON.stringify(out);if(v.length<=1000000){while(detectMemo.size>=2)detectMemo.delete(detectMemo.keys().next().value);detectMemo.set(key,v)}}
    return out;
  }

  function candidates(paths,box){
    const [l,t,r,b]=box,step=Math.max(.15,Math.sqrt((r-l)*(b-t)/2200)), pts=[];
    const edges=paths.flatMap(r=>world(r).map(([x,y],i,p)=>{
      const [u,v]=p[(i+1)%p.length],dx=u-x,dy=v-y;
      return {x,y,dx,dy,len:dx*dx+dy*dy||1};
    }));
    for(let y=t+step/2;y<b;y+=step)for(let x=l+step/2;x<r;x+=step){
      const q=point([x,y]);
      let inside=false;
      for(const r of paths)if(K.PointInPolygon(q,r)===1)inside=!inside;
      if(!inside)continue;
      let min=Infinity,angle=0;
      for(const e of edges){
        const u=x-e.x,v=y-e.y,k=Math.max(0,Math.min(1,(u*e.dx+v*e.dy)/e.len));
        const d=(u-k*e.dx)**2+(v-k*e.dy)**2;
        if(d<min){min=d;angle=Math.atan2(e.dy,e.dx);}
      }
      pts.push({p:[x,y],d:Math.sqrt(min),angle});
    }
    return pts.sort((a,b)=>b.d-a.d);
  }
  function plan(face,blocked=[],style='vn',fixed=null){
    const {land,box,seed,angle}=face, items=[];
    const base=clip(land,offset(blocked.map(r=>positive(path(r))),.085));
    const inner=offset(base,-.105);
    let free=inner, count=0;
    const available=inner.reduce((a,r)=>a+area(r),0);
    function place(q,type,w,h,a,gap){
      const c=Math.cos(a),s=Math.sin(a),[x,y]=q.p;
      const local=(u,v)=>[x+u*c-v*s,y+u*s+v*c];
      const u=w/2,v=h/2;
      let corners=[[-u,-v],[u,-v],[u,v],[-u,v]];
      if(type==='tube')corners=[[-u,-v],[u,-v],[u,v*.38],[u*.43,v],[-u,v]];
      if(type==='prow')corners=[[-u,-v],[u*.35,-v*.68],[u,-v*.21],[u,v*.21],[u*.35,v*.68],[-u,v]];
      const ring=corners.map(p=>local(...p)), footprint=path(ring);
      // A full Boolean difference catches crossing edges and enclosed holes.
      for(const v of footprint){
        let inside=false;
        for(const r of free)if(K.PointInPolygon(v,r)===1)inside=!inside;
        if(!inside)return false;
      }
      if(clip([footprint],free).length)return false;
      free=clip(free,offset([footprint],gap));
      items.push({type,ring,p:q.p,seed:(seed+items.length*17)>>>0,local,w,h});
      return true;
    }
    function buildings(small){
      const budget=small?Math.min(4,Math.ceil(available/9)):Math.min(20,Math.floor(available/3.2));
      let left=budget,tries=0;
      for(const q of candidates(free,box)){
        if(!left||tries>140||q.d<(small?.23:.4))break;
        if(items.some(it=>dist(it.p,q.p)<(small?.7:1.03)))continue;
        const type=small?((seed+count)%2?'coffee':'kiosk'):['tube','tile','shop','prow'][(seed+count)%4];
        const [w,h]=small?(type==='coffee'?[.78,.6]:[.58,.46]):type==='prow'?[1.38,.91]:type==='tube'?[.87,1.32]:[1.13,.94];
        for(const a of [angle,q.angle,q.angle+Math.PI/2]){
          tries++;
          if(place(q,type,w,h,a,.14)){left--;count++;break;}
        }
      }
    }
    // V448: only a deliberate fill can create buildings; retained layouts never refill gaps.
    if(Array.isArray(fixed)){
      for(const it of fixed){
        if(!['tube','tile','shop','prow','coffee','kiosk'].includes(it.type))continue;
        if(!Array.isArray(it.p)||!it.p.every(Number.isFinite)||![it.w,it.h,it.a,it.seed].every(Number.isFinite))continue;
        if(place({p:it.p},it.type,it.w,it.h,it.a,.14))items[items.length-1].seed=it.seed;
      }
    }else if(style==='vn'&&available>=2.35)buildings(false);
    const residual=free;
    if(!Array.isArray(fixed)&&style==='vn'&&available>1.28)buildings(true);
    const yard=free;
    // Maximal clearance first. Reserve gaps between crowns and pedestrian seats.
    let trees=0,seats=0,beds=0;
    const pts=candidates(free,box);
    for(const q of pts){
      if(q.d<.10||items.length>46)break;
      if(items.some(i=>dist(i.p,q.p)<(i.type==='tree'?.78:.54)))continue;
      if(q.d>.205&&trees<Math.ceil(available/2.8)&&place(q,'tree',available<1?.36:.52,available<1?.36:.52,angle,.075)){trees++;continue;}
      if(style!=='green'&&q.d>.16&&seats<Math.ceil(available/7)&&place(q,'bench',.43,.19,q.angle,.055)){seats++;continue;}
      if(beds<Math.ceil(available/2.2)&&place(q,'flowers',.25,.16,q.angle,.04))beds++;
    }
    return {base,inner,residual,yard,free,items,box,green:inner.length?offset(yard,style==='plaza'?-.23:available<1?-.025:-.06):offset(base,-.035)};
  }
  function ground(g,lot,night,debug){
    const {base,inner,green,box,items}=lot;
    function paint(paths,color,line){
      g.beginPath();
      for(const r of paths){
        world(r).forEach((p,i)=>{const v=iso(...p);i?g.lineTo(v.x,v.y):g.moveTo(v.x,v.y);});g.closePath();
      }
      g.fillStyle=color;g.fill('evenodd');
      if(line){g.strokeStyle=line;g.lineWidth=.65;g.stroke();}
    }
    g.save();g.lineJoin='round';
    paint(base,night?'#817f77':'#e4dac7','#ad9d87');
    g.save();g.clip('evenodd');
    const [l,t,r,b]=box;
    g.beginPath();
    function segment(x,y,u,v){const a=iso(x,y),d=iso(u,v);g.moveTo(a.x,a.y);g.lineTo(d.x,d.y);}
    for(let j=0;t+j*.22<b;j++){
      const y=t+j*.22;segment(l,y,r,y);
      for(let x=l+(j%2)*.22;x<r;x+=.44)segment(x,y,x,y+.22);
    }
    g.strokeStyle='rgba(114,88,64,.25)';g.lineWidth=.43;g.stroke();g.restore();
    paint(green,night?'#6c805a':'#abc67c','#918e67');
    for(const it of items){
      const p=iso(...it.p);
      g.save();g.translate(p.x,p.y);g.fillStyle='rgba(71,58,44,.2)';
      g.beginPath();g.ellipse(0,0,it.w*23,it.h*12,0,0,Math.PI*2);g.fill();g.restore();
    }
    if(debug){paint(inner,'#39bdb522','#139eab');paint(items.map(it=>path(it.ring)),'#f7cc3733','#cf500e');}
    g.restore();
  }
  function sprite(it,night){
    if(it.cached?.night===night)return it.cached;
    const {type,p,seed,w,h,ring,local}=it,center=iso(...p);
    const canvas=document.createElement('canvas'),scale=2;
    const large=w>.54,X=large?62:26,Y=large?110:56;
    canvas.width=X*2*scale;canvas.height=(Y+32)*scale;
    const g=canvas.getContext('2d');g.scale(scale,scale);g.translate(X,Y);
    g.lineJoin='round';g.lineCap='round';g.strokeStyle='#63574b';g.lineWidth=.75;
    const project=([x,y],z=0)=>{const q=iso(x,y);return [q.x-center.x,q.y-center.y-z];};
    // V447: grade opaque material colors at sprite bake; leave emissive panes alone.
    const buildingNight=night&&['tube','tile','shop','prow','coffee','kiosk'].includes(type);
    const nightColors=new Map();
    function material447(col){
      if(!buildingNight||typeof col!=='string'||!/^#[0-9a-f]{6}$/i.test(col)||col.toLowerCase()==='#ffe5a2')return col;
      if(nightColors.has(col))return nightColors.get(col);
      const rgb=[1,3,5].map(i=>parseInt(col.slice(i,i+2),16));
      const k=.66,base=[4,7,14];
      const out='#'+rgb.map((v,i)=>Math.min(255,Math.round(v*k+base[i])).toString(16).padStart(2,'0')).join('');
      nightColors.set(col,out);return out;
    }
    function poly(points,color,line=true){
      g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();
      g.fillStyle=material447(color);g.fill();if(line)g.stroke();
    }
    function oval(x,y,r,col){g.beginPath();g.ellipse(x,y,r,r*.72,0,0,Math.PI*2);g.fillStyle=material447(col);g.fill();}
    function wall(a,b,z,H,col,l=0,r=1){
      const at=(t,k)=>project([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])],k);
      poly([at(l,z),at(r,z),at(r,H),at(l,H)],col);
    }
    function block(r,z,H,col,shade,roof){
      r.forEach((a,i)=>{const b=r[(i+1)%r.length];if(project(a)[0]>project(b)[0])wall(a,b,z,H,b[0]<a[0]?col:shade);});
      poly(r.map(a=>project(a,H)),roof);
    }
    if(type==='tree'){
      const id=[5,1,0][seed%3],m=metrics(id),k=Math.min(43/m.h,w*43/m.w);
      g.drawImage(treeSprite(id),-m.ax*k,-m.ay*k,m.sw*k,m.sh*k);
    }else if(type==='bench'){
      for(const u of [-.15,.15]){const [x,y]=project(local(u,0));g.fillStyle='#888377';g.fillRect(x-1,y-4,2.5,5);}
      block(ring,3,4.5,'#b6aea2','#99948d','#e3dbce');
      const a=project(ring[0])[1]+project(ring[1])[1]<0?0:2;
      wall(ring[a],ring[a+1],4.5,8,'#c9c4b8');
    }else if(type==='flowers'){
      block(ring,0,2,'#bd8d76','#af7764','#799557');
      for(let j=-2;j<=2;j++){const [x,y]=project(local(j*.046,0),3);oval(x,y,1.8,'#688b4c');oval(x,y-1,1.15,seed%2?'#ffce60':'#e98d88');}
    }else{
      const shop=['coffee','kiosk','shop'].includes(type), tile=type==='tile';
      const floors=tile||w<.8?1:type==='tube'?3:2,H=floors*17;
      const [light,dark]=[['#f2dfb8','#ccad85'],['#f7eddb','#d2c5ae'],['#eeb398','#c88f79'],['#afcfc2','#84aa9e'],['#f5d488','#c59d69']][seed%5];
      // Match regular residential sprites: use the same material grade as V447 regular building sprites; windows remain emissive.
      const glass=night?'#FFE5A2':'#709397';
      // Recess the shopfront. The striped canopy reaches the parcel
      // boundary while its posts and the wall remain inside.
      const facade=shop?ring.map(([x,y])=>[p[0]+(x-p[0])*.87,p[1]+(y-p[1])*.87]):ring;
      block(facade,0,H,light,dark,tile?'#bb6048':'#e9dbc2');
      facade.forEach((a,i)=>{
        const b=facade[(i+1)%facade.length],width=project(a)[0]-project(b)[0];
        if(width<6)return;
        const cols=Math.max(1,Math.round(width/14));
        for(let f=0;f<floors;f++){
          const z=f*17;
          if(!f&&shop){
            wall(a,b,1,12,glass,.08,.92);
            wall(a,b,1,11,'#574e46',.4,.45);
            const A=ring[i],B=ring[(i+1)%ring.length];
            const mix=(u,v,t,z)=>project([u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t],z);
            for(let j=0;j<6;j++){
              const col=j%2?'#fff1cf':type==='coffee'?'#688d78':'#c46149',l=j/6,r=(j+1)/6;
              poly([mix(a,b,l,14),mix(a,b,r,14),mix(A,B,r,11),mix(A,B,l,11)],col);
              wall(A,B,9.8,11,col,l,r);
            }
            if(width>19){
              g.save();const [x,y]=project(a,14.2),[u,v]=project(b,14.2);
              g.transform(1,(v-y)/(u-x),0,1,u,v);
              g.font='bold 3px sans-serif';g.textAlign='center';g.fillStyle='#493e37';
              g.fillText(type==='coffee'?'CÀ PHÊ':type==='shop'?'TẠP HÓA':'BÁNH MÌ',width/2,0,width*.85);g.restore();
            }
          }else for(let j=0;j<cols;j++){
            const l=(j+.2)/cols,r=(j+.8)/cols,door=!f&&!j;
            wall(a,b,z+(door?0:5),z+12,door?'#986952':glass,l,r);
            if(door&&night)wall(a,b,z+8,z+11,glass,l+(r-l)*.18,r-(r-l)*.18);
            if(!door){
              wall(a,b,z+4,z+5,'#f6e8cb',l-.06,r+.06);
              wall(a,b,z+5,z+12,'#d8c5a3',(l+r)/2-.012,(l+r)/2+.012);
              if(f===1&&j===0){
                wall(a,b,z+3,z+5,'#b97456',l,r);
                for(let k=1;k<=4;k++){
                  const t=l+(r-l)*k/5,[x,y]=project([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])],z+5.8);
                  oval(x,y,1.1,k===3?'#e39586':'#7f995a');
                }
              }
            }
          }
        }
      });
      if(tile){
        const a=project(local(-w/2,0),H+8),b=project(local(w/2,0),H+8);
        for(const s of [-1,1])poly([project(local(s*w/2,-h/2),H),project(local(s*w/2,0),H+8),project(local(s*w/2,h/2),H)],light);
        const sides=[-1,1].sort((u,v)=>project(local(0,u))[1]-project(local(0,v))[1]);
        for(const s of sides){
          const e=h*s/2;
          poly([a,b,project(local(w/2,e),H),project(local(-w/2,e),H)],s>0?'#de815d':'#ba604c');
          g.lineWidth=.45;g.strokeStyle=material447('#9d5440');
          for(let i=1;i<12;i++){const x=w*(i/12-.5);g.beginPath();g.moveTo(...project(local(x,0),H+8));g.lineTo(...project(local(x,e),H));g.stroke();}
        }
      }else{
        const roof=ring.map(([x,y])=>[p[0]+(x-p[0])*.83,p[1]+(y-p[1])*.83]);
        poly(roof.map(v=>project(v,H)),shop?'#b5c9bc':'#d1bfa7');
        if(floors>1){oval(0,-H-2,4,'#798e91');oval(0,-H-5,4,'#bacbce');}
      }
    }
    // Furniture retains its previous night treatment; buildings are graded per material, never with a blanket sprite overlay.
    if(night&&(type==='bench'||type==='flowers')){g.globalCompositeOperation='source-atop';g.fillStyle='rgba(41,43,69,.28)';g.fillRect(-X,-Y,X*2,Y+32);g.globalCompositeOperation='source-over';}
    return it.cached={night,image:canvas,x:center.x-X,y:center.y-Y,w:X*2,h:Y+32};
  }
  return {detect,plan,ground,sprite,detectPerf};
};

// The badge reflects the optimized asset that actually executed. Keep lab
// labels and the source-split engine untouched.
(function showIslandPerfBuild(){
  if(!/(?:\/index\.html|\/)$/.test(window.location?.pathname||''))return;
  const disabled=/(?:^|[?&])islandFast=0(?:&|$)/.test(window.location?.search||'');
  const show=()=>{
    const badge=document.getElementById('build-version307');
    if(!badge||badge.textContent.startsWith('LAB'))return;
    const tag=disabled?'PERF1 OFF':'PERF1';
    if(!badge.textContent.includes(' · PERF1'))badge.textContent+=' · '+tag;
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',show,{once:true});
  else show();
})();
