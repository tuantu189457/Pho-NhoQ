// Natural Landscape. Cosmetic world-space layer, independent of simulation and saves.
window.natural433=(()=>{
  const tau=Math.PI*2,cos=Math.cos,sin=Math.sin,abs=Math.abs;
  function random(seed){
    let n=seed>>>0;
    return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
  }
  function surface(w,h){
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    return cv.getContext('2d');
  }
  function polygon(g,pts,color){
    g.beginPath();g.moveTo(...pts[0]);
    for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);
    g.closePath();g.fillStyle=color;g.fill();
  }
  function fleck(g,x,y,w,h,col){
    polygon(g,[[x-w,y+h*.5],[x-.2*w,y-h],[x+w,y-h*.35],[x+.3*w,y+h]],col);
  }
  // Periodic value noise. Each octave wraps in both axes without texture seams.
  function field(r,n){
    const grid=Float32Array.from({length:n*n},()=>r()-.5);
    const smooth=t=>t*t*(3-2*t);
    return (x,y)=>{
      x*=n;y*=n;
      const i=x|0,j=y|0,u=smooth(x-i),v=smooth(y-j),a=j*n,b=(j+1)%n*n,k=(i+1)%n;
      return (grid[a+i]*(1-u)+grid[a+k]*u)*(1-v)+(grid[b+i]*(1-u)+grid[b+k]*u)*v;
    };
  }
  const grass=[],patterns=new WeakMap();
  function meadow(near){
    const r=random(8317),oct=[5,11,23,53].map(n=>field(r,n));
    const W=384,H=256,base=surface(W,H),pixels=base.createImageData(W,H);
    for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++){
      const u=x/W,v=y/H,a=oct[0](u,v),b=oct[1](u,v),c=oct[2](u,v);
      const straw=Math.max(0,b-a*.6-.16),f=28*a+16*b+12*c+9*oct[3](u,v)+6*(r()-.5);
      pixels.data[i++]=153+f+straw*39;pixels.data[i++]=174+f+straw*8;
      pixels.data[i++]=108+f*.72-straw*12;pixels.data[i++]=255;
    }
    base.putImageData(pixels,0,0);
    const scale=near?2:1,g=surface(768*scale,512*scale);
    g.scale(scale,scale);g.drawImage(base.canvas,0,0,768,512);
    if(!near)return g.canvas;
    const tufts=[];
    for(let i=0;i<32;i++){
      const t=surface(36,24);t.scale(2,2);t.translate(9,10);
      const count=3+i%5,lean=r()*2-1,dry=i%7===0;
      for(let j=0;j<count;j++){
        const x=(r()-.5)*5,dx=x*.85+lean+r()-.5,h=1.3+r()*4;
        polygon(t,[[x-.48,0],[x+dx*.27,-h*.57],[x+dx,-h],[x+.4,0]],
          dry?['#b69356','#e1c677'][j%2]:['#708951','#829857','#c2ce84','#d2d890'][j%4]);
      }
      tufts.push(t.canvas);
    }
    for(let i=0;i<2800;i++){
      const x=r()*768,y=r()*512,d=oct[1](x/768,y/512)+.65*oct[2](x/768,y/512);
      if(d<r()*.75-.41)continue;
      const n=1+(r()*4|0),flowers=r()<.072,col=['#fff8dc','#f9d681','#e1c5eb'][i%3];
      for(let j=0;j<n;j++){
        const X=x+r()*18-9,Y=y+r()*9-4.5,s=.46+r()*.62;
        g.globalAlpha=.52+r()*.35;
        g.drawImage(tufts[r()*32|0],X-9*s,Y-10*s,18*s,12*s);
        if(flowers){g.globalAlpha=.94;fleck(g,X,Y-3,1.25,.9,col);fleck(g,X+.34,Y-3.1,.46,.4,'#e4ac58');}
      }
    }
    return g.canvas;
  }
  function grassFill(g,near){
    const i=+near;
    let pair=patterns.get(g);
    if(!pair){pair=[];patterns.set(g,pair);}
    if(!pair[i]){
      pair[i]=g.createPattern(grass[i]??=meadow(near),'repeat');
      if(near)pair[i].setTransform(new DOMMatrix().scale(.5));
    }
    return pair[i];
  }
  // Shadow, interior, middle light, sunlit tips. Green species dominate.
  const tones={
    red:['#74493d','#965140','#B86B51','#d88954','#ebb16b'],
    gold:['#786236','#ad8842','#D9B45F','#edc974','#f2da94'],
    oak:['#405736','#586f40','#708951','#91A66D','#bbc979'],
    birch:['#586c39','#748d43','#99ae58','#b6c76b','#d8dc89'],
    aspen:['#536739','#6b864b','#8aa554','#A8BA7D','#d1d77c'],
    pine:['#344e3e','#425f48','#557a55','#73965e','#9ab274'],
    shrub:['#52663b','#708951','#8ea251','#b5bd62','#d9c66b']
  };
  const spriteCache=new Map();
  function sprite(kind,variant,near){
    const key=kind+variant+Number(near);
    if(spriteCache.has(key))return spriteCache.get(key);
    const shrub=kind==='shrub',pine=kind==='pine',pale=kind==='birch'||kind==='aspen';
    const seed=variant*173+kind.charCodeAt(0)*499+913;
    const r=random(seed),leaf=random(seed+53),pal=tones[kind];
    const scale=near?2:.5,g=surface(112*scale,120*scale);
    g.scale(scale,scale);g.translate(56,111);g.lineJoin='round';
    const bark=pale?'#e5dfc8':'#8C7963',shade=pale?'#888678':'#604f40';
    function branch(x,y,X,Y,a,b){
      const length=Math.hypot(X-x,Y-y)||1,dx=(y-Y)/length,dy=(X-x)/length;
      const at=(u,v,w)=>[u+dx*w,v+dy*w];
      polygon(g,[at(x,y,-a),at(X,Y,-b),at(X,Y,b),at(x,y,a)],shade);
      polygon(g,[at(x,y,-a*.85),at(X,Y,-b*.85),at(X,Y,b*.22),at(x,y,a*.26)],bark);
      if(pale&&a>1&&near)for(let j=1;j<4;j++){
        const t=j/4;fleck(g,x+t*(X-x)+.4,y+t*(Y-y),a*.55,.47,'#676151');
      }
    }
    // Jagged overlapping leaf masses, with most highlights on the upper left.
    function crown(x,y,rx,ry,light){
      function patch(u,v,w,h,col,n){
        const p=[];
        for(let i=0;i<n;i++){
          const a=tau*i/n,s=.72+leaf()*.46;
          p.push([u+cos(a)*w*s,v+sin(a)*h*s]);
        }
        polygon(g,p,col);
      }
      patch(x,y,rx,ry,pal[light?1:0],near?15:8);
      if(!near){patch(x-rx*.12,y-ry*.22,rx*.9,ry*.74,pal[light?3:2],8);return;}
      for(let i=0;i<8;i++){
        const a=i*tau/8,dx=cos(a),dy=sin(a);
        patch(x+rx*dx*.6,y+ry*dy*.56,rx*(.39+leaf()*.34),ry*(.43+leaf()*.32),
          pal[Math.max(0,Math.min(3,(light?2:1)+Math.round(-dy-.6*dx+leaf()*.6)))],10);
      }
      patch(x-rx*.15,y-ry*.18,rx*.66,ry*.68,pal[light?3:2],11);
      for(let i=0;i<45;i++){
        const a=tau*leaf(),s=Math.sqrt(leaf())*1.14,u=cos(a)*s,v=sin(a)*s;
        const j=Math.min(4,Math.max(0,Math.round((light?2.4:1.6)-v-u*.6+leaf()*2-1)));
        const col=shrub&&leaf()<.071?'#CB8B50':kind==='gold'&&leaf()<.095?'#adba66':pal[j];
        fleck(g,x+rx*u,y+ry*v,.6+leaf()*1.45,.45+leaf()*1.15,col);
      }
    }
    const bend=(r()-.5)*(pale?6:11),trunk=t=>bend*t+sin(t*6)* (pine?1:pale?1.6:3.8);
    if(shrub){
      for(let i=0;i<8;i++)crown((r()-.5)*36,-6-r()*10,7+r()*7,5+r()*4,i>3);
    }else{
      const thick=pale?1.9:pine?2.7:3.8,H=pine?96:pale?87:75;
      for(let i=0;i<9;i++){
        const t=i/9,u=(i+1)/9;
        branch(trunk(t),-t*H,trunk(u),-u*H,thick*(1-t)+.2,thick*(1-u)+.2);
      }
      if(pine){
        for(let j=0;j<9;j++){
          const t=.23+j*.085,y=-H*t;
          for(const side of [-1,1]){
            const len=(1-t)*side*(23+r()*14),base=trunk(t),sag=r()*6;
            branch(base,y,base+len,y+sag,1.2,.25);
            for(let k=1;k<=5;k++){
              const u=k/5,x=base+len*u,Y=y+sag*u-4*r();
              branch(x,Y+3,x+side*3,Y-4,.8,.1);
              crown(x,Y,4+(1-u)*4,3+r()*3,k>3||side<0&&k>1);
            }
          }
        }
        crown(bend,-94,4,8,true);
      }else{
        const spread=kind==='oak'?31:kind==='aspen'?9:pale?15:24,clusters=[];
        for(let j=0;j<12;j++){
          const t=.24+j*.047+(r()-.5)*.084,side=j%2?1:-1,x=trunk(t),y=-t*H;
          const dx=side*spread*(.56+r()*.49)*(1-Math.max(0,t-.52)),dy=-(13+r()*14);
          const m=x+dx*(.29+r()*.38),v=y+dy*(.22+r()*.5);
          branch(x,y,m,v,thick*(1-t)*.78,.94);
          branch(m,v,x+dx,y+dy,1,.24);
          branch(m,v,m+dx*.14,v+dy*.65,.77,.2);
          if(!pale&&j%3===0)clusters.push([m+dx*.3,v-5,9,7,false]);
          clusters.push([x+dx,y+dy,(pale?6:10)+r()*(pale?4:7),pale?10+r()*6:8+r()*6,j%4!==1]);
          if(j%3===1)clusters.push([m+dx*.14,v+dy*.65,7,7,false]);
        }
        if(!pale){
          clusters.push([bend-6,-H*.62,12,10,false],[bend+8,-H*.79,14,12,true]);
        }
        clusters.push([bend,-H-3,pale?8:15,12,true]);
        for(const c of clusters)crown(...c);
      }
    }
    spriteCache.set(key,g.canvas);return g.canvas;
  }
  // Intersect a conservative circular root envelope with every local polygon.
  function clearance(x,y,ring){
    let d=Infinity,inRing=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [a,b]=ring[j],[u,v]=ring[i],dx=u-a,dy=v-b;
      if((b>y)!==(v>y)&&x<a+dx*(y-b)/dy)inRing=!inRing;
      const t=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
      d=Math.min(d,(x-a-t*dx)**2+(y-b-t*dy)**2);
    }
    return inRing?0:Math.sqrt(d);
  }
  function layout(size,roads,faces,occupied,blocked,iso){
    const buckets=new Map(),plants=[],litter=[],nearby=new Map();
    function add(ring,street,margin){
      const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]);
      const x0=Math.floor(Math.min(...xs)-margin),x1=Math.floor(Math.max(...xs)+margin);
      const y0=Math.floor(Math.min(...ys)-margin),y1=Math.floor(Math.max(...ys)+margin);
      const obstacle={ring,street};
      for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++){
        const k=j*256+i;
        if(!buckets.has(k))buckets.set(k,[]);
        buckets.get(k).push(obstacle);
      }
    }
    for(const r of roads)add(r,true,1.35);
    for(const r of occupied)add(r,false,.85);
    for(const f of faces)add(f.land[0].map(p=>[p.X/10000,p.Y/10000]),false,.35);
    for(let i=0;i<size*size*2;i++){
      const r=random(Math.imul(i+341,0x9e3779b1)),x=r()*(size-1),y=r()*(size-1);
      const ix=Math.floor(x),iy=Math.floor(y),key=iy*256+ix;
      let road=Infinity,other=Infinity;
      for(const ob of buckets.get(key)||[]){
        const d=clearance(x,y,ob.ring);
        if(ob.street)road=Math.min(road,d);else other=Math.min(other,d);
        if(Math.min(road,other)<.105)break;
      }
      if(road<.105||other<.24)continue;
      const tx=Math.round(x),ty=Math.round(y);
      if(blocked(tx,ty))continue;
      const p=iso(x,y);
      if(road<.36&&r()<.55)litter.push({...p,seed:i});
      if(road<.22)continue;
      const lush=.5+.24*sin(x*1.42+sin(y*.85)*1.8)+.2*cos(y*1.63+x*.67)+.11*sin(y*.81-x*2.5);
      if(r()>Math.max(.032,lush*lush*.49)+(road<1.3?.16:0))continue;
      const bush=road<.56||other<.49||r()<.31,small=road<1.02||other<.78;
      const t=r(),species=bush?'shrub':t<.065?'red':t<.15?'gold':t<.45?'oak':t<.63?'birch':t<.79?'aspen':'pine';
      let s=bush?.36+r()*.34:small?.38+r()*.20:.55+r()*.46;
      // The crown projects toward lower map coordinates. Lower trees only
      // where their silhouettes would obscure the next road or facade.
      if(!bush){
        for(let step=.38;step<s*2.75;step+=.34){
          const X=x-step,Y=y-step;
          if((buckets.get(Math.floor(Y)*256+Math.floor(X))||[]).some(o=>clearance(X,Y,o.ring)<.14)){
            s=Math.max(.32,step*.39);break;
          }
        }
      }
      const radius=bush?.16:.27;
      if(road<radius+.05||other<radius+.08)continue;
      let ok=true;
      for(let a=-1;a<=1&&ok;a++)for(let b=-1;b<=1&&ok;b++){
        if(abs(tx+a-x)<.5+radius&&abs(ty+b-y)<.5+radius&&blocked(tx+a,ty+b))ok=false;
        for(const q of nearby.get(key+b*256+a)||[])
          if((q.gx-x)**2+(q.gy-y)**2<(radius+q.radius+.11)**2){ok=false;break;}
      }
      if(!ok)continue;
      const plant={kind:'natural433',species,variant:i%4,s,radius,gx:x,gy:y,x:p.x,y:p.y,sy:p.y,seed:i};
      plants.push(plant);
      if(!nearby.has(key))nearby.set(key,[]);
      nearby.get(key).push(plant);
    }
    return {plants,litter};
  }
  function bedding(g,group){
    g.save();
    for(const list of [group.plants,group.litter])for(const p of list){
      const r=random(p.seed*761),s=p.s||.24;
      if(p.s){
        const w=(p.species==='shrub'?21:29)*s;
        g.save();g.translate(p.x,p.y);g.scale(1,.46);
        const grad=g.createRadialGradient(0,0,0,0,0,w);
        grad.addColorStop(0,'rgba(51,63,30,.38)');grad.addColorStop(.56,'rgba(60,73,34,.20)');grad.addColorStop(1,'rgba(66,77,39,0)');
        g.fillStyle=grad;g.fillRect(-w,-w,w*2,w*2);g.restore();
      }
      for(let j=0;j<9;j++){
        const a=r()*tau,d=r()*s*18;
        fleck(g,p.x+d*cos(a),p.y+d*sin(a)*.48,1.4,.74,['#b39952','#d4b65f','#869151','#b47b49'][j%4]);
      }
    }
    g.restore();
  }
  function garden(g,lot,iso){
    if(!lot.green.length)return;
    g.save();g.beginPath();
    for(const ring of lot.green){
      ring.forEach(({X,Y},i)=>{const q=iso(X/10000,Y/10000);if(i)g.lineTo(q.x,q.y);else g.moveTo(q.x,q.y);});
      g.closePath();
    }
    g.clip('evenodd');g.globalAlpha=.65;g.fillStyle=grassFill(g,true);g.fill('evenodd');g.restore();
  }
  function draw(g,p,near){
    const s=p.s;
    g.drawImage(sprite(p.species,p.variant,near),p.x-56*s,p.y-111*s,112*s,120*s);
  }
  return {layout,bedding,grassFill,draw,garden,clearance};
})();
