import {interchange} from './interchange.js';
import {Construction,line,solveThree,freeCurve,parallel} from './construction.js';
import {RoadGraph,check} from './graph.js';
import {allRoadChunks,buildChunks,sampleEdge} from './meshBuilder.js';
import {RoadGpuRenderer,worldAt} from './gpuRenderer.js';
import {loadAtlas} from './buildingLab.js';
import {loadLandscape} from './landscape.js';
const $=id=>document.getElementById(id),canvas=$('map'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true,stencil:true});
const say=s=>$('status').textContent=s,tool=()=>$('tool').value,preset=()=>$('preset').value;
let gpu,atlas,lots,graph,core,points=[],draft=null,loupe=true,drag=null,dirty=true,ratio=1;
const camera={x:109.5,y:66,scale:30},fingers=new Map();
function attempt(fn){try{return fn()}catch(e){say(e.message);dirty=true}}
function action(id,fn){$(id).onclick=()=>attempt(fn)}
function resize(){
 const zoom=camera.scale/ratio;
 ratio=devicePixelRatio;camera.scale=zoom*ratio;
 gpu.setResolution(Math.round(innerWidth*ratio),Math.round(innerHeight*ratio));dirty=true
}
function setup(g){
 gpu?.dispose();graph=g;
 gpu=new RoadGpuRenderer(canvas,g.chunkSize,1000,atlas,lots);resize();
 core=new Construction(g,gpu.buildings.occupied);
 gpu.apply(buildChunks(g,allRoadChunks(g)));gpu.initStreetLights(g);
 while(!gpu.streetLights.prepare(g,10)){}
 reset();say('Chọn công cụ · kéo để di chuyển')
}
function height(i){return 1.4*+$(i===0?'from':'to').value}
const world=([x,y],i=points.length)=>{const p=worldAt(camera,canvas.width,canvas.height,x*ratio,y*ratio+height(i)*camera.scale);return [p.x,p.y]};
const screen=([x,y],i)=>[innerWidth/2+(x-y-camera.x+camera.y)*camera.scale/ratio,innerHeight/2+(x+y-camera.x-camera.y-2*height(i))*camera.scale/ratio/2];
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
function nearest([x,y]){
 let best=1.5,id;
 for(const e of graph.getEdgesInBounds([x-1.5,y-1.5,x+1.5,y+1.5])){
  const rows=sampleEdge(graph,e);
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],dx=rows[i].x-a.x,dy=rows[i].y-a.y,t=Math.min(1,Math.max(0,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));
   const d=Math.hypot(a.x+t*dx-x,a.y+t*dy-y);
   if(d<best){best=d;id=e.id}
  }
 }
 check(id,'Chạm sát đường');return id
}
function reset(end=true){
 points=[];draft=null;gpu.setGhost(null);if(end)core.endChain();dirty=true;$('info').textContent=''
}
function needed(){return ({pan:0,parallel:1,erase:1,arc:3,free:4})[tool()]??2}
function preview(){
 draft=null;dirty=true;gpu.setGhost(null);
 const t=tool(),p=preset(),[a,b]=points;
 if(points.length!==needed())return say('Chạm điểm '+(points.length+1)+' / '+needed());
 if(['erase','reshape'].includes(t)){draft={edit:nearest(a),mid:b};return say('Xác nhận đoạn '+draft.edit)}
 let s;
 if(t==='arc')s=solveThree(...points);
 else if(t==='free')s=freeCurve(...points);
 else if(t==='parallel')s=parallel(graph,a,p);
 else if(t==='ring')s={kind:'ring',from:a,to:b};
 else{s=line(a,b);if(['split','merge','link'].includes(t))s.mode=t}
 const levels=[+$('from').value,+$('to').value];
 if(!s.mode&&t!=='ring')s.levels=levels;
 draft=core.draft(s,p,{chain:t==='pad',cross:t==='cross'});gpu.setGhost(draft.mesh);
 const r=s.geometry?.center;
 $('info').textContent=r?'R '+dist(r,s.from).toFixed(2):'L '+dist(s.from,s.to).toFixed(2);
 say('Kéo điểm để nắn · nhấn Xây để xác nhận')
}
function applyResult(r){gpu.apply(r.chunks,graph,r.dirty);dirty=true}
function build(){
 check(draft,'Chưa có đoạn hợp lệ');
 const d=draft;applyResult(d.edit?core.edit(d.edit,d.mid):core.commit(d));
 reset(!d.chain);if(d.chain){points=[core.tail.point];$('from').value=String(core.tail.level)};say('Đã cập nhật · '+graph.edgeCount+' đoạn')
}
function undo(){applyResult(core.undo());reset(false);if(tool()==='pad'&&core.tail)points=[core.tail.point];say('Đã hoàn tác')}
function tap(p){
 if(tool()==='pan')return;
 if(tool()==='pad'){reset();points=[world(p)];say('Chọn hướng');return}
 if(points.length===needed())reset();
 points.push(world(p));preview()
}
function zoom(f){camera.scale=Math.min(180*ratio,Math.max(2*ratio,camera.scale*f));dirty=true}
function bind(){
 for(const id of ['from','to']){
  const el=$(id);
  for(const n of [-1,0,1,2,3])el.add(new Option('T'+n,n));
  el.value='0';el.onchange=()=>attempt(()=>{if(points.length)preview()})
 }
 action('stack',()=>{reset();const joins=interchange(core,applyResult,camera.x,camera.y);say(joins.length+'/8 đầu nối khớp')});
 action('cut',()=>{gpu.cutaway=!gpu.cutaway;$('cut').textContent=gpu.cutaway?'Đóng hầm':'Mở hầm';dirty=true});
 action('apply',build);action('undo',undo);action('cancel',()=>{reset();say('Đã hủy')});
 action('plus',()=>zoom(1.3));action('minus',()=>zoom(1/1.3));
 action('home',()=>{camera.x=109.5;camera.y=66;camera.scale=30*ratio;dirty=true});
 action('night',()=>{gpu.night=1-gpu.night;dirty=true});
 action('magnify',()=>{loupe=!loupe;$('magnify').textContent=loupe?'Lúp ✓':'Lúp'});
 $('tool').onchange=()=>{reset();$('pad').hidden=tool()!=='pad';say(({pan:'Kéo hoặc chụm hai ngón',ring:'Chọn tâm, rồi chọn bán kính',reshape:'Chọn đường đơn, rồi điểm uốn',parallel:'Chạm phía muốn bám',link:'Chạm hai tuyến theo chiều xe',pad:'Chọn đầu tuyến'})[tool()]||'Chạm '+needed()+' điểm')};
 $('preset').onchange=()=>attempt(()=>{if(points.length)preview()});
 for(const b of document.querySelectorAll('[data-d]'))b.onclick=()=>attempt(()=>{
  check(points.length,'Chạm đầu tuyến');const len=+$('length').value;
  check(len>=.5&&len<=20,'L từ 0.5 đến 20');
  points[1]=b.dataset.d.split(',').map((v,i)=>points[0][i]+Number(v)*len);preview()
 });
 addEventListener('resize',resize);
 canvas.onwheel=e=>zoom(Math.exp(-e.deltaY*.001));
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  const p=[e.clientX,e.clientY];fingers.set(e.pointerId,p);
  const handle=points.findIndex(q=>dist(screen(q,points.indexOf(q)),p)<24);
  drag=fingers.size===1?{start:p,last:p,handle,moved:false}:null;dirty=true
 };
 canvas.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return;
  const p=[e.clientX,e.clientY],prev=fingers.get(e.pointerId);fingers.set(e.pointerId,p);dirty=true;
  if(fingers.size===2){const other=[...fingers.values()].find(q=>q!==p);zoom(dist(p,other)/Math.max(1,dist(prev,other)));return}
  if(!drag)return;
  drag.last=p;if(dist(drag.start,p)>4)drag.moved=true;
  if(drag.handle>=0){points[drag.handle]=world(p,drag.handle);attempt(preview)}
  else{const a=world(prev),b=world(p);camera.x+=a[0]-b[0];camera.y+=a[1]-b[1]}
 };
 canvas.onpointerup=canvas.onpointercancel=e=>{
  fingers.delete(e.pointerId);const d=drag;drag=null;dirty=true;
  if(d&&!d.moved&&d.handle<0&&e.type==='pointerup')attempt(()=>tap(d.last))
 }
}
function draw(){
 gpu.draw(camera);
 $('dots').replaceChildren(...points.map((p,i)=>{const el=document.createElement('i'),[x,y]=screen(p,i);el.style.left=x+'px';el.style.top=y+'px';el.textContent=i+1;return el}));
 const lens=$('lens');lens.style.display='none';
 if(loupe&&drag?.handle>=0&&drag.moved){
  const [x,y]=world(drag.last),size=Math.round(128*ratio),left=drag.last[0]>innerWidth/2?10:innerWidth-138;
  Object.assign(lens.style,{display:'block',left:left+'px',top:'60px',width:'128px',height:'128px'});
  const region=[Math.round(left*ratio),canvas.height-Math.round(60*ratio)-size,size,size];
  gl.enable(gl.SCISSOR_TEST);gl.scissor(...region);gl.viewport(...region);
  try{gpu.draw({x,y,scale:camera.scale*2.5*canvas.width/size})}finally{gl.disable(gl.SCISSOR_TEST);gl.viewport(0,0,canvas.width,canvas.height)}
 }
}
function tick(){if(dirty){dirty=false;attempt(draw)}requestAnimationFrame(tick)}
async function boot(){
 check(gl,'Cần WebGL2');atlas=await loadAtlas(gl,(i,n)=>say('Đang tải '+i+'/'+n));atlas.land=await loadLandscape(gl);
 lots=await atlas.land.populate(atlas.catalog,1000);
 setup(new RoadGraph());bind();tick()
}
boot().catch(e=>{say(e.message);console.error(e)});
