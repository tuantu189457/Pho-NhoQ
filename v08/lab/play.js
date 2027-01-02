import {Works,tools} from '../../v07/lab/works.js';
import {Lots,encode,decode} from '../../v07/lab/town.js';
import {storeCity,download} from '../../v07/lab/storage.js';
import {streets} from '../../v07/lab/city.js';
import {collectDirty} from '../../v07/lab/dirty.js';
import {interchange} from '../../v07/lab/interchange.js';
import {Construction,line,solveThree,freeCurve,parallel} from '../../v07/lab/construction.js';
import {RoadGraph,check} from '../../v07/lab/graph.js';
import {allRoadChunks,buildChunks,sampleEdge} from '../../v07/lab/meshBuilder.js';
import {RoadGpuRenderer,worldAt} from '../../v07/lab/gpuRenderer.js';
import {loadAtlas} from '../../v07/lab/buildingLab.js';
import {loadLandscape} from '../../v07/lab/landscape.js';
const params=new URLSearchParams(location.search),testing=params.get('test')==='1';
const $=id=>document.getElementById(id),canvas=$('map'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true,stencil:true});
const say=s=>{ $('status').textContent=s; if(town&&graph)$('city-count').textContent=town.items.size+' CT · '+graph.edgeCount+' đường'; },tool=()=>$('tool').value,preset=()=>$('preset').value;
let gpu,atlas,lots,graph,core,points=[],draft=null,loupe=true,drag=null,dirty=true,ratio=1;
const camera={x:109.5,y:66,scale:30},fingers=new Map();
function attempt(fn){try{return fn()}catch(e){say(e.message);dirty=true}}
function action(id,fn){$(id).onclick=()=>attempt(fn)}
function resize(){
 const zoom=camera.scale/ratio;
 ratio=devicePixelRatio*Number($('quality').value);camera.scale=zoom*ratio;
 gpu.setResolution(Math.round(innerWidth*ratio),Math.round(innerHeight*ratio));dirty=true
}
let town,actions=[],timer,loading=false;
const lotTools=['place','area','front','bulldoze'];
const saveText=()=>encode(graph,town,camera,core.serial,{night:gpu.night,works:graph.works.json(),noir:gpu.noir===true,quality:$('quality').value,ratio});
function changed(){
 if(testing)return;
 clearTimeout(timer);
 timer=setTimeout(()=>storeCity('auto',saveText()).catch(()=>say('Chưa lưu được · hãy xuất JSON')),800)
}
function setup(g,chunks=null){
 g.works??=new Works();lots.editable=true;
 lots.occupied=box=>town.occupied(box)||g.works.blocked(box);
 actions=[];
 gpu?.dispose();graph=g;
 gpu=new RoadGpuRenderer(canvas,g.chunkSize,Math.max(1,town.items.size),atlas,lots);resize();
 core=new Construction(g,(box,p)=>town.occupied(box)||g.works.blocked(box,!p?.engineered));
 gpu.apply(chunks??buildChunks(g,allRoadChunks(g)),g);gpu.initStreetLights(g);
 while(!gpu.streetLights.prepare(g,10)){}
 reset();say('Chọn công cụ · kéo để di chuyển')
}
function height(i){
 const h0=+$('from').value,h1=+$('to').value;
 return 1.4*(h0+(h1-h0)*Math.min(1,i/Math.max(1,needed()-1)))
}
async function restore(raw){
 check(!loading,'Đang mở bản lưu');const state=decode(raw,atlas.catalog);
 loading=true;document.querySelector('main').inert=true;
 clearTimeout(timer);
 try{
  const order=[...state.lots.items.values()].sort((a,b)=>a.x+a.y-b.x-b.y);
  const next=await atlas.land.populate(atlas.catalog,order.length,{order,occupied:state.lots.occupied});
  lots=next;town=state.lots;town.seed(lots.order);
  $('quality').value=['1','.8','.6'].includes(state.extras.quality)?state.extras.quality:'1';
  Object.assign(camera,state.camera);
  camera.scale=camera.scale*ratio/(Number(state.extras.ratio)>0?Number(state.extras.ratio):1);
  setup(state.graph,state.chunks);
  core.serial=state.serial;gpu.night=state.extras.night===1?1:0;theme(state.extras.noir===true);
  dirty=true;say('Chọn công cụ · đã mở '+town.items.size+' công trình')
 }finally{loading=false;document.querySelector('main').inert=false}
}
function alterWorks(change){
 const keys=graph.works.apply(change),inverse={add:change.remove,remove:change.add};
 try{
  const dirty=collectDirty(graph,{bounds:[...change.add,...change.remove].map(f=>f.box)});
  applyResult({chunks:buildChunks(graph,keys),dirty})
 }catch(e){graph.works.apply(inverse);throw e}
 return {work:inverse}
}
function lotChange(plan){
 const keys=town.change(plan,(lot,on)=>gpu.buildings.writeLot(lot,on));
 gpu.buildings.refresh(keys,graph);dirty=true
}
function bindTown(){
 const names={house:'Nhà dân',tile_house:'Nhà mái ngói',old_ktt:'Tập thể',subway:'Ga metro',landmark_bitexco:'Bitexco',lm_sg_me_linh:'Tượng Cheems',townhouse:'Nhà phố',shop_lv1:'Cửa hàng',shop_lv2:'Cửa hàng lớn',chung_cu:'Chung cư',cafe:'Cà phê',park:'Công viên'};
 const options=atlas.catalog.map((m,i)=>new Option((names[m.type]??m.type.replaceAll('_',' '))+' · '+(m.variant+1)+' ('+m.w+'×'+m.h+')',i));
 options.sort((a,b)=>a.text.localeCompare(b.text,'vi'));$('model').replaceChildren(...options);
 $('model').value=atlas.catalog.findIndex(m=>m.type==='house'&&m.w*m.h===1);
 $('model').onchange=()=>reset();
 bindDrawer(atlas.catalog);
 const run=fn=>()=>Promise.resolve().then(fn).catch(e=>say(e.message));
 $('save').onclick=run(async()=>{await storeCity('manual',saveText());say('Đã lưu trên thiết bị')});
 $('load').onclick=run(async()=>{const raw=await storeCity('manual');check(raw,'Chưa có bản lưu tay');if(confirm('Mở bản lưu tay thay cho thành phố hiện tại?')){await restore(raw);changed()}});
 action('export',()=>download('Pho-Nho-V8-'+Date.now()+'.json',saveText()));
 action('import',()=>$('file').click());
 $('file').onchange=run(async()=>{const f=$('file').files[0];$('file').value='';if(!f)return;check(f.size<=32000000,'Tệp quá lớn');const text=await f.text();if(confirm('Nhập thành phố V8 thay cho thành phố hiện tại?')){await restore(text);changed()}})
 addEventListener('pagehide',()=>{if(timer&&!loading)storeCity('auto',saveText()).catch(()=>{})})
}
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
function needed(){return ({pan:0,signal:1,station:1,removeWork:1,place:1,bulldoze:1,parallel:1,erase:1,arc:3,free:4})[tool()]??2}
function preview(){
 draft=null;dirty=true;gpu.setGhost(null);
 const t=tool(),p=preset(),[a,b]=points;
 if(points.length!==needed())return say('Chạm điểm '+(points.length+1)+' / '+needed());
 if(tools.includes(t)){
  draft={work:graph.works.plan(t,points,graph,town)};say('Nhấn Xây để xác nhận');return
 }
 if(lotTools.includes(t)){
  const plan=town.plan(graph,t,points,+$('model').value,b=>graph.works.blocked(b));
  draft={plan};say((plan.add?'Xây ':'Xóa ')+plan.lots.length+' công trình · nhấn Xây');return
 }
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
 if(!draft&&points.length)preview();check(draft,'Chưa có đoạn hợp lệ');
 const d=draft;
 if(d.work){actions.push(alterWorks(d.work));changed();reset();say('Đã cập nhật hạ tầng');return}
 if(d.plan){lotChange(d.plan);actions.push(d.plan);changed();reset();say('Thành phố · '+town.items.size+' công trình');return}
 applyResult(d.edit?core.edit(d.edit,d.mid):core.commit(d));
 actions.push({roads:1});changed();reset(!d.chain);if(d.chain){points=[core.tail.point];$('from').value=String(core.tail.level)};say('Đã cập nhật · '+graph.edgeCount+' đoạn')
}
function undo(){
 const last=actions.at(-1);check(last,'Không có thao tác để lùi');
 if(last.work)alterWorks(last.work);
 else if(last.lots)lotChange({...last,add:!last.add});
 else for(let i=0;i<last.roads;i++)applyResult(core.undo());
 actions.pop();changed();reset(false);if(tool()==='pad'&&core.tail){points=[core.tail.point];$('from').value=String(core.tail.level)}say('Đã hoàn tác')}
function tap(p){
 if(tool()==='pan')return;
 if(tool()==='pad'){reset();points=[world(p)];say('Chọn hướng');return}
 if(points.length===needed())reset();
 points.push(world(p));preview()
}
function zoom(f){camera.scale=Math.min(180*ratio,Math.max(2*ratio,camera.scale*f));dirty=true}
function theme(noir){
 gpu.noir=atlas.land.noir=gpu.buildings.noir=noir;
 document.body.classList.toggle('noir',noir);
 $('noir').setAttribute('aria-pressed',String(noir));$('noir').title=noir?'Về Phố Nhỏ':'Phố Hắc Hoá';$('noir').setAttribute('aria-label',$('noir').title);dirty=true
}
function controls(){
 const t=tool(),group=lotTools.includes(t)?'place':['pond','fill'].includes(t)?'pond':tools.includes(t)?'rail':t==='pan'?'pan':'line';
 for(const b of document.querySelectorAll('[data-mode]'))b.classList.toggle('active',b.dataset.mode===group);
 const road=group==='line';
 $('bend').hidden=t!=='arc';
 $('apply').hidden=t==='pan';$('cancel').hidden=t==='pan';
 $('tool').title=$('tool').selectedOptions[0]?.text??'';
 $('preset').hidden=!road||['link','split','merge','ring','erase','reshape'].includes(t);
 $('grades').hidden=!road;
 $('apply').setAttribute('aria-label',['erase','removeWork','bulldoze'].includes(t)?'Xác nhận xóa':'Xác nhận xây');
 $('road-controls').hidden=!road;
 $('mode-name').textContent=$('tool').selectedOptions[0]?.text??'';
 $('mode-banner').hidden=t==='pan'||!$('build-drawer').hidden;
 $('strip-select').classList.toggle('active',t==='pan');
 if(!road){$('levels').hidden=true;$('from').value=$('to').value='0'}
}
function adjustCurve(delta){
 check(points.length===3,'Chọn ba điểm trước');
 const [a,b,c]=points,L=dist(a,c),h=L/2,mid=a.map((v,i)=>(v+c[i])/2);
 check(L>.1,'Hai đầu quá gần');
 const nx=(a[1]-c[1])/L,ny=(c[0]-a[0])/L;
 const side=Math.sign((b[0]-mid[0])*nx+(b[1]-mid[1])*ny)||1;
 const s=solveThree(a,b,c);
 if(delta===0){
  const d=2*((b[0]-mid[0])*nx+(b[1]-mid[1])*ny);
  points[1]=[b[0]-nx*d,b[1]-ny*d]
 }else{
  const r=Math.max(h,(s.kind==='arc'?dist(s.geometry.center,a):L)+delta);
  const sag=r+(Math.abs(s.geometry.sweep??0)>Math.PI?1:-1)*Math.sqrt(Math.max(0,r*r-h*h));
  points[1]=[mid[0]+side*nx*sag,mid[1]+side*ny*sag]
 }
 preview()
}

const groups=[
 ['road','Đường'],['res','Nhà ở'],['com','Thương mại'],['service','Dịch vụ'],['util','Hạ tầng'],['special','Cảnh quan'],['land','Đất'],['erase','Phá dỡ']
];
const commandGroups={road:['line','arc','free','pad','cross','ring','parallel','split','merge','link','reshape'],util:['rail','station','wire','signal'],land:['pond','fill'],erase:['erase','bulldoze','removeWork']};
function modelGroup(m){
 const t=m.type;
 if(m.planted||/^(park|fountain|plaza|playground|landmark_|lm_sg_|fb_|bm_|pb_|stadium)/.test(t))return 'special';
 if(/^(house|tile_house|old_ktt|townhouse|chung_cu|apartment|low_apt|res_tower|luxury_condo|villa|duplex|student_motel|bungalow|shack)$/.test(t))return 'res';
 if(/^(power_|water_|wind_|solar_|substation|factory|recycling|waste_|train_station|subway|bus_stop)/.test(t))return 'util';
 if(/^(fire_|police_|hospital|central_hospital|specialty_hospital|health_|school|secondary_school|primary_school|kindergarten|university)/.test(t))return 'service';
 return 'com'
}
function selectTool(t){$('tool').value=t;$('tool').onchange()}
function drawerVisibility(open){
 $('build-drawer').hidden=!open;$('strip-build').setAttribute('aria-expanded',String(open));$('strip-build').classList.toggle('active',open);
 $('mode-banner').hidden=open||tool()==='pan';
 $('strip-erase').classList.toggle('active',open&&activeCategory==='erase');
}
let activeCategory='road',lotMode='place',catalogUI=[],modelLabels=new Map();
function makeButton(label,fn,cls=''){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.className=cls;b.onclick=()=>attempt(fn);return b
}
function modelThumb(m){
 const thumb=document.createElement('span');thumb.className='thumb';thumb.setAttribute('aria-hidden','true');
 const W=68,H=42,s=Math.min(W/m.width,H/m.height),ox=(W-m.width*s)/2,oy=(H-m.height*s)/2;
 const tile=1024,base='../../v07/lab/';
 if(m.planted){
  const p=document.createElement('span');p.className='thumb-part';Object.assign(p.style,{left:ox+'px',top:oy+'px',width:m.width*s+'px',height:m.height*s+'px',backgroundImage:'url('+base+'land/trees.webp)',backgroundSize:tile*s+'px '+tile*s+'px',backgroundPosition:-m.x*s+'px '+(-m.y*s)+'px'});thumb.append(p);return thumb
 }
 for(let y=0;y<2;y++)for(let x=0;x<2;x++){
  const x0=Math.max(m.x,x*tile),y0=Math.max(m.y,y*tile),x1=Math.min(m.x+m.width,(x+1)*tile),y1=Math.min(m.y+m.height,(y+1)*tile);
  if(x1<=x0||y1<=y0)continue;
  const p=document.createElement('span');p.className='thumb-part';
  Object.assign(p.style,{left:ox+(x0-m.x)*s+'px',top:oy+(y0-m.y)*s+'px',width:(x1-x0)*s+'px',height:(y1-y0)*s+'px',backgroundImage:'url('+base+'atlas/'+(m.page*4+y*2+x)+'.webp)',backgroundSize:tile*s+'px '+tile*s+'px',backgroundPosition:-(x0-x*tile)*s+'px '+(-(y0-y*tile)*s)+'px'});
  thumb.append(p)
 }
 return thumb
}
function renderDrawer(category){
 activeCategory=category;
 $('strip-erase').classList.toggle('active',category==='erase');
 for(const b of $('categories').children){const on=b.dataset.category===category;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 const sub=$('subtools'),grid=$('drawer-grid');sub.replaceChildren();grid.replaceChildren();
 const models=catalogUI.map((m,i)=>({m,i})).filter(({m})=>modelGroup(m)===category);
 if(models.length){
  for(const [mode,label] of [['place','Xây đơn'],['area','Xây vùng'],['front','Dọc đường']]){
   const b=makeButton(label,()=>{lotMode=mode;renderDrawer(category)});b.classList.toggle('active',lotMode===mode);sub.append(b)
  }
 }
 sub.hidden=!models.length;
 for(const t of commandGroups[category]??[]){
  const b=makeButton([...$('tool').options].find(o=>o.value===t).text,()=>{selectTool(t);drawerVisibility(false)},'drawer-card tool-card');grid.append(b)
 }
 // All original atlas entries are selectable; the drawer does not mutate their definitions.
 for(const {m,i} of models){
  const option=modelLabels.get(i);
  const b=makeButton('',()=>{$('model').value=String(i);selectTool(lotMode);$('model').onchange();drawerVisibility(false)},'drawer-card');
  const label=document.createElement('span');label.textContent=option?.text??m.type;
  b.append(modelThumb(m),label);grid.append(b)
 }
}
function bindDrawer(catalog){
 catalogUI=catalog;modelLabels=new Map([...$('model').options].map(o=>[Number(o.value),o]));
 for(const [id,label] of groups){const b=makeButton(label,()=>renderDrawer(id));b.dataset.category=id;$('categories').append(b)}
 action('strip-build',()=>{const open=$('build-drawer').hidden;if(open){renderDrawer(activeCategory);$('settings').hidden=true;$('menu').setAttribute('aria-expanded','false');$('overlay-menu').hidden=true;$('strip-overlay').setAttribute('aria-expanded','false')}drawerVisibility(open)});
 action('strip-erase',()=>{renderDrawer('erase');drawerVisibility(true)});
 action('strip-select',()=>{drawerVisibility(false);selectTool('pan')});
 action('drawer-close',()=>drawerVisibility(false));
 action('drawer-reopen',()=>{renderDrawer(activeCategory);drawerVisibility(true)});
 action('settings-close',()=>{$('settings').hidden=true;$('menu').setAttribute('aria-expanded','false')});
 action('strip-overlay',()=>{const el=$('overlay-menu');el.hidden=!el.hidden;$('strip-overlay').setAttribute('aria-expanded',String(!el.hidden))});
 action('overlay-grid',()=>$('grid').click());
 action('overlay-loupe',()=>$('magnify').click());
 action('overlay-wide',()=>$('wide').click());
}

function bind(){
 action('smaller',()=>adjustCurve(-.15));action('larger',()=>adjustCurve(.15));action('flip',()=>adjustCurve(0));
 action('trees',()=>{$('model').value=atlas.catalog.findIndex(m=>m.planted);reset();say('Chọn loài cây rồi chạm đất')});
 action('grid',()=>{atlas.land.grid=!atlas.land.grid;$('grid').setAttribute('aria-pressed',String(atlas.land.grid));dirty=true});
 action('district',()=>$('center').click());
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{$('tool').value=b.dataset.mode;$('tool').onchange()};
 action('menu',()=>{
  $('settings').hidden=!$('settings').hidden;$('menu').setAttribute('aria-expanded',String(!$('settings').hidden));
  $('count').textContent=town.items.size+' công trình · '+graph.edgeCount+' cạnh · '+canvas.width+'×'+canvas.height
 });
 action('grades',()=>{$('levels').hidden=!$('levels').hidden});
 action('center',()=>{Object.assign(camera,{x:57,y:50,scale:22*ratio});$('settings').hidden=true;dirty=true});
 action('wide',()=>{Object.assign(camera,{x:60,y:60,scale:Math.min(canvas.width/245,canvas.height/125)});$('settings').hidden=true;dirty=true});
 action('noir',()=>{theme(!gpu.noir);changed()});
 $('quality').onchange=()=>{resize();changed()};
 controls();
 for(const id of ['from','to']){
  const el=$(id);
  for(const n of [-1,0,1,2,3])el.add(new Option('T'+n,n));
  el.value='0';el.onchange=()=>attempt(()=>{if(points.length)preview()})
 }
 action('stack',()=>{reset();const joins=interchange(core,applyResult,camera.x,camera.y);actions.push({roads:8});changed();say(joins.length+'/8 đầu nối khớp')});
 action('cut',()=>{gpu.cutaway=!gpu.cutaway;$('cut').textContent=gpu.cutaway?'Đóng hầm':'Mở hầm';dirty=true});
 action('apply',build);action('undo',undo);action('cancel',()=>{reset();selectTool('pan');say('Đã hủy')});
 action('plus',()=>zoom(1.3));action('minus',()=>zoom(1/1.3));
 action('home',()=>{camera.x=109.5;camera.y=66;camera.scale=30*ratio;dirty=true});
 action('night',()=>{gpu.night=1-gpu.night;changed();dirty=true});
 action('magnify',()=>{loupe=!loupe;$('magnify').textContent=loupe?'Lúp ✓':'Lúp'});
 $('tool').onchange=()=>{reset();controls();$('models').hidden=!['place','area','front'].includes(tool());if(lotTools.includes(tool())||tools.includes(tool()))$('from').value=$('to').value='0';$('pad').hidden=tool()!=='pad';say(({pan:'Kéo hoặc chụm hai ngón',ring:'Chọn tâm, rồi chọn bán kính',reshape:'Chọn đường đơn, rồi điểm uốn',parallel:'Chạm phía muốn bám',link:'Chạm hai tuyến theo chiều xe',pad:'Chọn đầu tuyến',station:'Chạm chân tuyến metro để đặt ga',pond:'Chọn hai góc hồ',fill:'Chọn hai góc vùng san lấp'})[tool()]||'Chạm '+needed()+' điểm')};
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
  const [x,y]=world(drag.last,drag.handle),size=Math.round(128*ratio),left=drag.last[0]>innerWidth/2?10:innerWidth-204;
  Object.assign(lens.style,{display:'block',left:left+'px',top:'60px',width:'128px',height:'128px'});
  const region=[Math.round(left*ratio),canvas.height-Math.round(60*ratio)-size,size,size];
  gl.enable(gl.SCISSOR_TEST);gl.scissor(...region);gl.viewport(Math.round(region[0]+(size-canvas.width)/2),Math.round(region[1]+(size-canvas.height)/2),canvas.width,canvas.height);
  const scale=camera.scale*2.5;
  try{const h=height(drag.handle);gpu.draw({x:x-h,y:y-h,scale})}finally{gl.disable(gl.SCISSOR_TEST);gl.viewport(0,0,canvas.width,canvas.height)}
 }
}
function tick(){if(dirty){dirty=false;attempt(draw)}requestAnimationFrame(tick)}
async function audit(){
 document.querySelector('main').inert=true;
 const result={version:'v0.8',errors:[],images:[],cases:[]};
 const capture=(name,x,y,scale)=>{
  gpu.draw({x,y,scale});check(!gl.getError(),'WebGL '+name);
  const image=canvas.toDataURL('image/jpeg',.74);
  check(image.length>1000,'Thiếu ảnh '+name);
  result.images.push({name,image})
 };
 try{
  say('Đang kiểm thử · nút giao hai tầng');
  gpu.setResolution(864,432);
  const count=graph.edgeCount;
  result.joins=interchange(core,applyResult,109.5,66);capture('stack',109.5,66,35);
  for(let i=0;i<8;i++)applyResult(core.undo());
  check(graph.edgeCount===count,'Hoàn tác nút giao');
  result.cases.push('stack');
  const m=atlas.catalog.findIndex(a=>a.type==='house'&&a.w*a.h===1);
  const plan=town.plan(graph,'area',[[105,68],[112,70]],m,b=>graph.works.blocked(b));
  lotChange(plan);
  for(const [kind,ps] of [['rail',[[103,64],[116,64]]],['station',[[109,64]]],['wire',[[104,66],[114,66]]],['pond',[[106,72],[111,74]]]]){
   alterWorks(graph.works.plan(kind,ps,graph,town));result.cases.push(kind)
  }
  capture('metro',109,67,33);
  const text=saveText(),loaded=decode(text,atlas.catalog);
  check(loaded.lots.items.size===town.items.size&&loaded.graph.works.items.size===4&&loaded.graph.edgeCount===count,'Đọc lại thành phố');
  result.cases.push('area','save');
  theme(true);capture('noir',55,49,27);result.cases.push('noir');
  theme(false);gpu.night=1;capture('night',55,49,27);result.cases.push('night');
  result.completed=true;
  sessionStorage.setItem('pn08-audit',JSON.stringify(result));
  gpu.dispose();location.replace('../../v07/lab/construction-lab.html?roads=1&editor=1'+(params.has('quick')?'&quick=1':''))
 }catch(e){
  result.errors.push(String(e));say(String(e));download('Pho-Nho-v0.8-error.json',JSON.stringify(result));console.error(e)
 }
}
async function boot(){
 check(gl,'Cần WebGL2');atlas=await loadAtlas(gl,(i,n)=>say('Đang tải '+i+'/'+n));atlas.land=await loadLandscape(gl);
 const original=atlas.catalog;
 atlas.catalog=[...original,...Object.values(atlas.land.trees).map(m=>({...m,w:1,h:1,planted:true,type:'Cây '+m.species}))];
 let raw;
 try{if(!testing)raw=await storeCity('auto')}catch(e){say(e.message)}
 if(raw)await restore(raw);
 else{
  lots=await atlas.land.populate(original,1000);town=new Lots(atlas.catalog);town.seed(lots.order);
  const g=new RoadGraph();for(const step of streets(g,872,true)){}
  setup(g)
 }
 if(testing){await audit();return}
 bind();bindTown();tick()
}
boot().catch(e=>{say(e.message);console.error(e)});
