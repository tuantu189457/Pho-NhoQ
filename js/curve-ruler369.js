/* v369 curve ruler: temporary world-space guides; no save or road mutations. */
window.createCurveRuler369=function(api){
  'use strict';
  const s={visible:false,mode:null,axisOrigin:null,circles:[],draft:null,selected:null,follow:true,z:0,R:3,cross:true,tangents:true,soft:false,rev:0};
  const u=Array.from({length:73},(_,i)=>[Math.cos(i*Math.PI/36),Math.sin(i*Math.PI/36)]);
  const samples=c=>u.map(([x,y])=>[c.cx+c.R*x,c.cy+c.R*y]);
  const mirror=(c,o)=>[[1,1],[-1,1],[1,-1],[-1,-1]].map(([a,b])=>({...c,cx:o.wx+a*(c.cx-o.wx),cy:o.wy+b*(c.cy-o.wy)}));
  let serial=0,cv,g,layer,panel,btn,key='',down=null;
  const dirty=()=>s.rev++,selected=()=>s.circles.find(c=>c.id===s.selected),current=()=>s.draft||selected();
  const tier=()=>s.follow?api.tier():s.z;
  const el=k=>panel.querySelector('[data-'+k+']');
  const gap=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
  function soft(p,h,world){
    if(!s.visible||!s.soft||s.mode||!p||api.hidden())return null;
    const out=[],o=s.axisOrigin;
    if(o&&Math.abs(o.z-h)<.04){const x=p[0]-o.wx,y=p[1]-o.wy,m=Math.round((x+y)/2),n=Math.round((x-y)/2);out.push([o.wx,o.wy],[o.wx+Math.round(x),o.wy],[o.wx,o.wy+Math.round(y)],[o.wx+m,o.wy+m],[o.wx+n,o.wy-n]);}
    for(const c of [...s.circles,...(s.draft?[s.draft]:[])]){
      if(Math.abs(c.z-h)>=.04)continue;
      const a=Math.atan2(p[1]-c.cy,p[0]-c.cx);out.push([c.cx,c.cy],[c.cx+c.R*Math.cos(a),c.cy+c.R*Math.sin(a)]);
      for(let i=0;i<8;i++){const v=u[i*9];out.push([c.cx+c.R*v[0],c.cy+c.R*v[1]]);}
    }
    const f=world?[world.x,world.y]:api.project(p,h);let best=null,limit=7;
    for(const q of out){const d=gap(api.project(q,h),f)*api.zoom();if(d<limit){limit=d;best=q;}}
    return best;
  }
  function softPoint(q,w){if(!q||q.s||q.edge354||q.head276||q.tangent)return q;const p=soft(q.p,q.h,w);return p?{...q,p}:q;}
  function refresh(){
    if(!panel)return;panel.hidden=!s.visible;cv.style.display=s.visible?'block':'none';layer.style.display=s.visible&&s.mode?'block':'none';
    btn.setAttribute('aria-pressed',String(s.visible));
    for(const b of panel.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String((b.dataset.mode==='off'?null:b.dataset.mode)===s.mode));
    const c=current();el('rlabel').textContent='R = '+(c?.R??s.R).toFixed(1)+' ô';el('radius').value=c?.R??s.R;
    el('level').value=s.z;el('level').disabled=s.follow;el('follow').checked=s.follow;el('cross').checked=c?.showCross??s.cross;el('tangents').checked=c?.showTangents??s.tangents;el('soft').checked=s.soft;
    el('pin').disabled=!s.draft||s.circles.length>=24;el('mirror').disabled=!c||!s.axisOrigin;
    const sel=el('select');sel.replaceChildren(new Option('Compa đang căn',''));for(const q of s.circles)sel.add(new Option('O'+q.id+' · R '+q.R.toFixed(1),q.id));sel.value=s.draft?'':String(s.selected??'');
    el('status').textContent=s.mode==='axis'?'Chạm đặt I':s.mode==='circle'?'Chạm đặt O':s.circles.length+' compa ghim';
  }
  function radius(v){s.R=Math.max(.1,Math.min(32,Math.round(Number(v)*10)/10||.1));if(!s.draft&&selected())s.draft={...selected(),id:0};if(s.draft)s.draft.R=s.R;el('rlabel').textContent='R = '+s.R.toFixed(1)+' ô';el('radius').value=s.R;el('pin').disabled=!s.draft||s.circles.length>=24;dirty();}
  function pin(){if(!s.draft||s.circles.length>=24)return;const c={...s.draft,id:++serial};s.circles.push(c);s.selected=c.id;s.draft=null;s.mode=null;refresh();dirty();}
  function four(){
    const c=current(),o=s.axisOrigin;if(!c||!o)return;
    const all=mirror(c,o),eq=(x,q)=>Math.abs(x.cx-q.cx)<1e-7&&Math.abs(x.cy-q.cy)<1e-7&&x.z===q.z&&x.R===q.R;
    const missing=all.filter((q,i)=>all.findIndex(x=>eq(x,q))===i&&!s.circles.some(x=>eq(x,q)));
    if(s.circles.length+missing.length>24)return;
    for(const q of missing)s.circles.push({...q,id:++serial});
    s.selected=s.circles.find(q=>eq(q,c))?.id??null;s.draft=null;s.mode=null;refresh();dirty();
  }
  function init(){
    if(btn)return;const host=document.getElementById('left-strip');if(!host)return;
    btn=document.createElement('button');btn.type='button';btn.className='strip-btn';btn.textContent='Thước cong';btn.style.cssText='font:700 9px/1.1 sans-serif;white-space:normal;pointer-events:auto;min-height:36px';host.append(btn);
    cv=document.createElement('canvas');cv.id='curve-ruler-overlay369';cv.setAttribute('aria-hidden','true');cv.style.cssText='display:none;position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:19';document.body.append(cv);g=cv.getContext('2d');
    layer=document.createElement('div');layer.style.cssText='display:none;position:fixed;inset:0;z-index:20;touch-action:none;cursor:crosshair';document.body.append(layer);
    panel=document.createElement('section');panel.id='curve-ruler-panel369';panel.hidden=true;panel.style.cssText='position:fixed;left:calc(48px + env(safe-area-inset-left,0px));top:calc(62px + env(safe-area-inset-top,0px));width:min(246px,calc(100vw - 56px));max-height:72dvh;overflow:auto;z-index:31;background:#203b42;color:#edfafa;border:1px solid #84b6b8;border-radius:9px;padding:7px;box-sizing:border-box;font:11px/1.4 system-ui,sans-serif;pointer-events:auto;touch-action:pan-y';
    panel.innerHTML='<style>#curve-ruler-panel369 button,#curve-ruler-panel369 input,#curve-ruler-panel369 select{pointer-events:auto;touch-action:manipulation}#curve-ruler-panel369 button{border:1px solid #658b90;border-radius:5px;padding:4px 6px;background:#36565d;color:#fff;font:inherit}#curve-ruler-panel369 button[aria-pressed=true]{background:#ffe49c;color:#17272c}#curve-ruler-panel369 button:disabled{opacity:.45}#curve-ruler-panel369 label{display:inline-flex;align-items:center;gap:3px}#curve-ruler-panel369 .rr{display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin-top:5px}</style><strong>Thước cong</strong> · <span data-status></span><div class="rr"><button data-mode="axis">Đặt tâm</button><button data-mode="circle">Đặt compa</button><button data-mode="off">Hiển thị</button></div><div class="rr"><span data-rlabel></span><input data-radius aria-label="Bán kính" type="range" min=".1" max="32" step=".1" style="width:130px"></div><div class="rr">'+[2,3,4,5,6,8].map(n=>'<button data-r="'+n+'">'+n+'</button>').join('')+'</div><div class="rr"><label><input data-follow type="checkbox">Theo tầng D-Pad</label><input data-level aria-label="Tầng" type="number" min="-1.5" max="6" step=".25" style="width:55px"></div><div class="rr"><label><input data-cross type="checkbox">Trục O</label><label><input data-tangents type="checkbox">Tiếp tuyến</label><label><input data-soft type="checkbox">Bám thước</label></div><div class="rr"><select data-select aria-label="Chọn compa" style="max-width:100%"></select></div><div class="rr"><button data-pin>Ghim</button><button data-mirror>Đối xứng 4 góc</button></div><div class="rr"><button data-clear>Xoá thước</button><button data-hide>Ẩn tạm</button></div>';
    document.body.append(panel);
    const toggle=()=>{s.visible=!s.visible;s.mode=null;down=null;refresh();dirty();};btn.onclick=toggle;el('hide').onclick=toggle;
    for(const b of panel.querySelectorAll('[data-mode]'))b.onclick=()=>{const m=b.dataset.mode==='off'?null:b.dataset.mode;s.mode=s.mode===m?null:m;down=null;refresh();dirty();};
    for(const b of panel.querySelectorAll('[data-r]'))b.onclick=()=>radius(b.dataset.r);
    el('radius').oninput=e=>radius(e.target.value);
    el('follow').onchange=e=>{s.follow=e.target.checked;refresh();dirty();};
    el('level').onchange=e=>{s.z=api.quant(Number(e.target.value)||0);if(s.draft)s.draft.z=s.z;refresh();dirty();};
    for(const [k,prop] of [['cross','showCross'],['tangents','showTangents']])el(k).onchange=e=>{s[k]=e.target.checked;const c=current();if(c)c[prop]=s[k];dirty();};
    el('soft').onchange=e=>{s.soft=e.target.checked;dirty();};
    el('select').onchange=e=>{s.selected=Number(e.target.value)||null;s.draft=null;refresh();dirty();};el('pin').onclick=pin;el('mirror').onclick=four;
    el('clear').onclick=()=>{s.axisOrigin=null;s.circles=[];s.draft=null;s.selected=null;s.mode=null;refresh();dirty();};
    layer.addEventListener('pointerdown',e=>{if(!s.mode||e.button!==0||down)return;down={id:e.pointerId,x:e.clientX,y:e.clientY};try{layer.setPointerCapture(e.pointerId);}catch(_){}});
    layer.addEventListener('pointercancel',()=>{down=null;});
    layer.addEventListener('pointerup',e=>{const d=down;down=null;if(!d||d.id!==e.pointerId||Math.hypot(e.clientX-d.x,e.clientY-d.y)>10||!s.mode)return;
      const z=tier(),p=api.place(e.clientX,e.clientY,z);
      if(s.mode==='axis')s.axisOrigin={wx:p[0],wy:p[1],z};else s.draft={id:0,cx:p[0],cy:p[1],z,R:s.R,showCross:s.cross,showTangents:s.tangents};
      s.mode=null;refresh();dirty();
    });
    refresh();
  }
  function draw(){
    init();if(!cv||!g||!s.visible)return;
    const hide=api.hidden(),show=hide?'none':'block';if(cv.style.display!==show)cv.style.display=show;if(panel.hidden!==!!hide)panel.hidden=!!hide;
    const ls=!hide&&s.mode?'block':'none';if(layer.style.display!==ls)layer.style.display=ls;if(hide)return;
    const frame=api.frame(),{cam,vw,vh,dpr,halfH,tip}=frame,z=tier();if(s.draft&&s.follow&&s.draft.z!==z){s.draft.z=z;dirty();}
    const k=[s.rev,cam.x,cam.y,cam.zoom,vw,vh,dpr,tip?.p?.[0],tip?.p?.[1],tip?.h].join(':');if(k===key)return;key=k;
    const scale=Math.min(2,Math.max(1,dpr)),w=Math.round(vw*scale),h=Math.round(vh*scale);
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}g.setTransform(scale,0,0,scale,0,0);g.clearRect(0,0,vw,vh);
    const rect=frame.rect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
    // Same worldToScreen projection with the rect cached once per overlay redraw.
    const screen=(p,z)=>{const q=api.project(p,z);return [cx+(q[0]-cam.x)*cam.zoom,cy+(q[1]-cam.y)*cam.zoom];};
    const line=(pts,col,dash=[],width=1)=>{g.strokeStyle=col;g.lineWidth=width;g.setLineDash(dash);g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke();};
    const label=(p,t,col)=>{g.font='600 11px system-ui';g.textBaseline='bottom';g.fillStyle='rgba(20,39,42,.8)';g.fillRect(p[0]+3,p[1]-14,g.measureText(t).width+5,15);g.fillStyle=col;g.fillText(t,p[0]+5,p[1]-1);};
    const dot=(p,col)=>{g.fillStyle=col;g.fillRect(p[0]-2,p[1]-2,4,4);};
    const axis=s.axisOrigin,axes=[[1,0],[0,1],[Math.SQRT1_2,Math.SQRT1_2],[Math.SQRT1_2,-Math.SQRT1_2]];
    if(axis){
      const o=[axis.wx,axis.wy],at=(v,n)=>screen([o[0]+v[0]*n,o[1]+v[1]*n],axis.z);
      const extent=Math.min(300,Math.max(16,Math.ceil(Math.hypot(vw,vh)/Math.max(1,cam.zoom*halfH))));
      for(const [i,v] of axes.entries()){
        const n=[-v[1],v[0]];line([at(v,-extent),at(v,extent)],'rgba(255,255,255,.65)',i>1?[5,5]:[]);
        if(i<2){const step=cam.zoom*halfH<12?2:1;g.beginPath();g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1;g.setLineDash([]);
          for(let j=-extent;j<=extent;j+=step){const a=at(v,j),b=screen([o[0]+v[0]*j+n[0]*.12,o[1]+v[1]*j+n[1]*.12],axis.z);g.moveTo(...a);g.lineTo(...b);}g.stroke();}
      }
      dot(screen(o,axis.z),'#fff');label(screen(o,axis.z),'I','#fff');
      if(tip&&Math.abs(tip.h-axis.z)<.1){let best=null;for(const v of axes){const dx=tip.p[0]-o[0],dy=tip.p[1]-o[1],d=dx*v[0]+dy*v[1],miss=Math.abs(dx*v[1]-dy*v[0]);if(!best||miss<best.miss)best={v,d,miss};}
        if(best&&best.miss<.6){const {v,d}=best,n=[-v[1],v[0]],p=[o[0]+v[0]*d,o[1]+v[1]*d];line([-1,1].map(k=>screen([p[0]+n[0]*k*1.5,p[1]+n[1]*k*1.5],axis.z)),'#8cf7aa',[4,3],1.5);label(screen(p,axis.z),'d = '+Math.abs(d).toFixed(2)+' ô','#8cf7aa');}}
    }
    for(const c of [...s.circles,...(s.draft?[s.draft]:[])]){
      const o=[c.cx,c.cy],p=screen(o,c.z),col=c.id===0||c.id===s.selected?'#ffe49c':'#91e4eb',poly=samples(c).map(q=>screen(q,c.z));
      if(poly.every(q=>q[0]<-50)||poly.every(q=>q[0]>vw+50)||poly.every(q=>q[1]<-50)||poly.every(q=>q[1]>vh+50))continue;
      line(poly,col,c.id===0?[5,3]:[],1.25);
      if(c.z>0){const a=screen(o,0);line([p,a],'rgba(255,255,255,.45)',[3,4]);dot(a,'rgba(255,255,255,.45)');}
      if(c.showCross)for(const v of axes.slice(0,2))line([-1,1].map(k=>screen([o[0]+k*c.R*v[0],o[1]+k*c.R*v[1]],c.z)),col,[3,5]);
      dot(p,col);label(p,'O'+(c.id||''),col);const edge=screen([c.cx+c.R,c.cy],c.z);line([p,edge],col);label([(p[0]+edge[0])/2,(p[1]+edge[1])/2],'R = '+c.R.toFixed(2)+' ô',col);
      for(let i=0;i<8;i++){const v=u[i*9],a=screen([c.cx+c.R*v[0],c.cy+c.R*v[1]],c.z),b=screen([c.cx+(c.R+.15)*v[0],c.cy+(c.R+.15)*v[1]],c.z);line([a,b],col);if(c.id===0||c.id===s.selected)label(b,i*45+'°',col);}
      if(c.showTangents)for(const v of [[1,0],[0,1]]){const sign=axis?(v[0]?Math.sign(axis.wx-c.cx)||1:Math.sign(axis.wy-c.cy)||1):1,n=[-v[1],v[0]],q=[c.cx+v[0]*sign*c.R,c.cy+v[1]*sign*c.R];line([-1,1].map(k=>screen([q[0]+n[0]*k*c.R*1.3,q[1]+n[1]*k*c.R*1.3],c.z)),col,[6,4]);label(screen(q,c.z),v[0]?'PC':'PT',col);}
    }
  }
  return {draw,soft,softPoint,mirror,samples,state:s};
};
