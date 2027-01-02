import {createCkeem} from './ckeem.js?v=08i';
import {mid,editableShape,rayGrade,endTangent,tierColor} from './roadControls.js?v=08e';
import {Works,tools} from '../../v07/lab/works.js';
import {Lots,encode,decode} from '../../v07/lab/town.js';
import {storeCity,storeCities,download} from '../../v07/lab/storage.js';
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
let gpu,atlas,lots,graph,core,points=[],draft=null,loupe=true,drag=null,dirty=true,ratio=1,inspected=null;
const camera={x:109.5,y:66,scale:30},fingers=new Map();
function attempt(fn){try{return fn()}catch(e){say(e.message);dirty=true}}
function action(id,fn){$(id).onclick=()=>attempt(fn)}
function resize(){
 const zoom=camera.scale/ratio;
 ratio=devicePixelRatio*Number($('quality').value);camera.scale=zoom*ratio;
 gpu.setResolution(Math.round(innerWidth*ratio),Math.round(innerHeight*ratio));dirty=true
}
let town,actions=[],timer,loading=false,lotPreview=null,lotMixed=true;
let aimHit=null,aimOn=true,rulerMode=1,activeEnd='to';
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
 actions=[];closeInspector();
 gpu?.dispose();graph=g;
 gpu=new RoadGpuRenderer(canvas,g.chunkSize,Math.max(1,town.items.size),atlas,lots);resize();
 core=new Construction(g,(box,p)=>town.occupied(box)||g.works.blocked(box,!p?.engineered));
 gpu.apply(chunks??buildChunks(g,allRoadChunks(g)),g);gpu.initStreetLights(g);
 while(!gpu.streetLights.prepare(g,10)){}
 reset();say('Chọn công cụ · kéo để di chuyển')
}
function height(i){
 const h0=+$('from').value,h1=+$('to').value;
 let t=tool()==='line'&&points.length<3?Math.min(1,i):Math.min(1,i/Math.max(1,needed()-1));
 if(tool()==='line'||tool()==='arc'||tool()==='free')t=t*t*(3-2*t);
 return 1.4*(h0+(h1-h0)*t)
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
let switchingMap=false;
async function switchMap(fresh){
 check(!loading&&!switchingMap,'Đang chuyển thành phố');
 switchingMap=true;
 const main=document.querySelector('main');main.inert=true;
 try{
  const previous=await storeCity('previous-map');
  if(!fresh)check(previous,'Chưa có map trước');
  const prompt=fresh
   ?'Tạo map mới 120×120, không có nhà và đường, giữ địa hình tự nhiên? Map hiện tại sẽ được lưu vào Map trước.'+(previous?' Bản Map trước cũ sẽ được thay thế; hãy xuất JSON nếu cần giữ cả hai.':'')+' Bản lưu tay không đổi.'
   :'Mở map trước? Map hiện tại và map trước sẽ đổi chỗ; bản lưu tay không đổi.';
  if(!confirm(prompt))return;
  const current=saveText();
  const raw=fresh?encode(new RoadGraph(),new Lots(atlas.catalog),{x:60,y:60,scale:Math.min(canvas.width/245,canvas.height/125)},0,{night:gpu.night,noir:gpu.noir===true,quality:$('quality').value,ratio,works:[]}):previous;
  clearTimeout(timer);timer=null;
  // Persist the current city before disposing its renderer. Commit both slots
  // atomically only after the replacement city is ready.
  await storeCity('auto',current);
  try{
   await restore(raw);main.inert=true;
   await storeCities({auto:saveText(),'previous-map':current});
  }catch(e){
   try{await restore(current)}catch{throw Error('Không khôi phục được trên màn hình · map cũ đã lưu, tải lại trang')}
   throw e
  }
  $('settings').hidden=true;$('menu').setAttribute('aria-expanded','false');
  selectTool('pan');drawerVisibility(false);syncMusic();
  say(fresh?'Đã tạo map mới · map trước đã lưu':'Đã mở map trước · hai map đã đổi chỗ');
 }finally{switchingMap=false;main.inert=false}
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
const retiredHouseTypes=new Set(['shack','bungalow']);
const buildableModel=m=>!!m&&!retiredHouseTypes.has(m.type);
function bindTown(){
 const names={house:'Nhà dân',tile_house:'Nhà mái ngói',old_ktt:'Tập thể',subway:'Ga metro',landmark_bitexco:'Bitexco',lm_sg_me_linh:'Tượng Cheems',townhouse:'Nhà phố',shop_lv1:'Cửa hàng',shop_lv2:'Cửa hàng lớn',chung_cu:'Chung cư',cafe:'Cà phê',park:'Công viên'};
 const options=atlas.catalog.flatMap((m,i)=>buildableModel(m)?[new Option((names[m.type]??m.type.replaceAll('_',' '))+' · '+(m.variant+1)+' ('+m.w+'×'+m.h+')',i)]:[]);
 options.sort((a,b)=>a.text.localeCompare(b.text,'vi'));$('model').replaceChildren(...options);
 $('model').value=atlas.catalog.findIndex(m=>m.type==='house'&&m.w*m.h===1);
 $('model').onchange=()=>{reset();updateModelControls()};
 bindDrawer(atlas.catalog);
 const run=fn=>()=>Promise.resolve().then(fn).catch(e=>say(e.message));
 $('save').onclick=run(async()=>{await storeCity('manual',saveText());say('Đã lưu trên thiết bị')});
 $('load').onclick=run(async()=>{const raw=await storeCity('manual');check(raw,'Chưa có bản lưu tay');if(confirm('Mở bản lưu tay thay cho thành phố hiện tại?')){await restore(raw);changed()}});
 $('new-map').onclick=run(()=>switchMap(true));$('previous-map').onclick=run(()=>switchMap(false));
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
 points=[];draft=null;lotPreview=null;aimHit=null;gpu.setGhost(null);if(end)core.endChain();dirty=true;$('info').textContent='';$('curve-info').textContent='';$('apply').disabled=lotTools.includes(tool());syncGradeUI()
}
function needed(){return ({pan:0,signal:1,station:1,removeWork:1,place:1,bulldoze:1,parallel:1,erase:1,line:3,arc:3,free:4})[tool()]??2}
function preview(){
 draft=null;lotPreview=null;dirty=true;aimHit=null;gpu.setGhost(null);syncGradeUI();
 const t=tool(),p=preset(),[a,b]=points;
 if(lotTools.includes(t)){
  $('apply').disabled=true;if(!points.length)return;
  lotPreview=town.plan(graph,t,points,+$('model').value,b=>graph.works.blocked(b),{preview:true,mixed:lotMixed&&t!=='place'});
  if(lotPreview.lots.length&&points.length===needed())draft={plan:lotPreview};
  $('apply').disabled=!draft;say(lotPreview.hint||((lotPreview.add?'Xây ':'Xóa ')+lotPreview.lots.length+' CT · '+lotPreview.bad.length+' chặn'+(draft?' · nhấn ✓':'')));return
 }
 $('apply').disabled=false;
 if(points.length!==needed())return say(t==='line'?'Chạm '+(points.length?'đầu cuối':'đầu đường')+' · kéo điểm giữa để uốn':'Chạm điểm '+(points.length+1)+' / '+needed());
 if(tools.includes(t)){
  draft={work:graph.works.plan(t,points,graph,town)};say('Nhấn ✓ để xác nhận');return
 }

 if(['erase','reshape'].includes(t)){draft={edit:nearest(a),mid:b};return say('Xác nhận đoạn '+draft.edit)}
 let s;
 if(t==='line'||t==='arc')s=editableShape(points);
 else if(t==='free')s=freeCurve(...points);
 else if(t==='parallel')s=parallel(graph,a,p);
 else if(t==='ring')s={kind:'ring',from:a,to:b};
 else{s=line(a,b);if(['split','merge','link'].includes(t))s.mode=t}
 const levels=[+$('from').value,+$('to').value];
 if(!s.mode&&t!=='ring')s.levels=levels;
 if(aimOn&&['line','arc','free','pad'].includes(t))aimHit=rayGrade(graph,s,sampleEdge);
 const r=s.geometry?.center,L=r?dist(r,s.from)*Math.abs(s.geometry.sweep):dist(s.from,s.to);
 if(t==='line'||t==='arc')$('mode-name').textContent=r?'Đường cong':'Đường thẳng';
 $('info').textContent='L '+L.toFixed(2);
 $('curve-info').textContent=(r?'R='+dist(r,s.from).toFixed(2)+' ô · '+(Math.abs(s.geometry.sweep)*180/Math.PI).toFixed(1)+'°':'R=∞ · Thẳng')+' · L='+L.toFixed(2)+' ô';
 syncGradeUI();
 draft=core.draft(s,p,{chain:t==='pad',cross:t==='cross'});gpu.setGhost(draft.mesh);
 say('Kéo điểm để nắn · nhấn ✓ để xác nhận')
}
function applyResult(r){gpu.apply(r.chunks,graph,r.dirty);dirty=true}
function build(){
 if(!draft&&points.length)preview();check(draft,'Chưa có đoạn hợp lệ');
 const d=draft;
 if(d.work){actions.push(alterWorks(d.work));changed();reset();say('Đã cập nhật hạ tầng');return}
 if(d.plan){const current=town.plan(graph,tool(),points,+$('model').value,b=>graph.works.blocked(b),{preview:true,mixed:lotMixed&&tool()!=='place'});check(current.lots.length===d.plan.lots.length&&current.lots.every((l,i)=>l.x===d.plan.lots[i].x&&l.y===d.plan.lots[i].y&&l.m===d.plan.lots[i].m),'Vị trí đã thay đổi · chọn lại');lotChange(d.plan);actions.push(d.plan);changed();reset();say('Thành phố · '+town.items.size+' công trình');return}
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
 if(document.body.classList.contains('city-view'))return;
 if(tool()==='pan'){inspectAt(world(p));return}
 if(tool()==='pad'){reset();points=[world(p)];say('Chọn hướng');return}
 if(points.length===needed())reset();
 if(tool()==='line'&&points.length===1){const end=world(p,2);points=[points[0],mid(points[0],end),end]}else points.push(world(p));preview()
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
 $('bend').hidden=!['line','arc'].includes(t);$('grade-tools').hidden=!['line','arc','free','pad'].includes(t);$('curve-info').hidden=!['line','arc','free','pad'].includes(t);$('mode-banner').classList.toggle('road-edit',road);
 $('apply').hidden=t==='pan';$('apply').disabled=lotTools.includes(t)&&!draft;$('cancel').hidden=t==='pan';
 $('tool').title=$('tool').selectedOptions[0]?.text??'';
 $('preset').hidden=!road||['link','split','merge','ring','erase','reshape'].includes(t);
 $('grades').hidden=!road;
 $('apply').setAttribute('aria-label',['erase','removeWork','bulldoze'].includes(t)?'Xác nhận xóa':'Xác nhận xây');
 $('road-controls').hidden=!road;
 $('mode-name').textContent=$('tool').selectedOptions[0]?.text??'';
 updateModelControls();
 $('mode-banner').hidden=t==='pan'||!$('build-drawer').hidden;
 $('strip-select').classList.toggle('active',t==='pan');
 if(!road){$('levels').hidden=true;$('from').value=$('to').value='0'}
}
function setLevel(id,n){
 n=Math.max(-1,Math.min(3,n));const el=$(id),value=String(n);
 if(![...el.options].some(o=>o.value===value))el.add(new Option('T'+n.toFixed(2),value));
 el.value=value
}
function syncGradeUI(){
 const a=+$('from').value||0,b=+$('to').value||0;
 $('grade-values').textContent='T'+a.toFixed(2)+' → T'+b.toFixed(2);
 $('grade-end').textContent=activeEnd==='from'?'Đầu':'Cuối';
 $('ruler-mode').textContent='Thước: '+['Tắt','Gọn','Đầy'][rulerMode];
 $('aim-toggle').setAttribute('aria-pressed',String(aimOn));
 $('aim-toggle').textContent='Bắn cao độ: '+(aimOn?'Bật':'Tắt');
 $('aim-apply').hidden=!aimHit;$('aim-apply').textContent=aimHit?'Ngắm T'+aimHit.level.toFixed(2):'';
 if(aimHit)$('aim-apply').style.color=tierColor(aimHit.level)
}
function adjustLevel(delta){
 check(!(tool()==='pad'&&activeEnd==='from'&&core.tail),'Đầu chuỗi đã khóa cao độ');
 setLevel(activeEnd,(+$(activeEnd).value||0)+delta);syncGradeUI();if(points.length)preview()
}
function clearGrade(){
 if(!(tool()==='pad'&&core.tail))setLevel('from',0);setLevel('to',0);syncGradeUI();if(points.length)preview()
}
function straighten(){
 check(points.length===3,'Chọn hai đầu trước');points[1]=mid(points[0],points[2]);preview()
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
const commandGroups={util:['rail','station','wire','signal'],land:['pond','fill'],erase:['erase','bulldoze','removeWork']};
function modelGroup(m){
 const t=m.type;
 if(m.planted||/^(park|fountain|plaza|playground|landmark_|lm_sg_|fb_|bm_|pb_|stadium)/.test(t))return 'special';
 if(/^(house|tile_house|old_ktt|townhouse|chung_cu|apartment|low_apt|res_tower|luxury_condo|villa|duplex|student_motel|bungalow|shack)$/.test(t))return 'res';
 if(/^(power_|water_|wind_|solar_|substation|factory|recycling|waste_|train_station|subway|bus_stop)/.test(t))return 'util';
 if(/^(fire_|police_|hospital|central_hospital|specialty_hospital|health_|school|secondary_school|primary_school|kindergarten|university)/.test(t))return 'service';
 return 'com'
}
function selectTool(t){closeInspector();$('tool').value=t;$('tool').onchange()}
function drawerVisibility(open){
 $('build-drawer').hidden=!open;$('strip-build').setAttribute('aria-expanded',String(open));$('strip-build').classList.toggle('active',open);
 $('mode-banner').hidden=open||tool()==='pan';
 $('strip-erase').classList.toggle('active',open&&activeCategory==='erase');
}
let activeCategory='road',lotMode='place',catalogUI=[],modelLabels=new Map(),roadFolder='basic';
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
function roadArt524(id){
    const ground='<path d="M4 34 35 16 76 34 45 52Z" fill="#aab98e" stroke="#899a76" stroke-width=".7"/>';
    const road=(w=10,fill='#777c78',mark='center')=>{
      const p=(x,y)=>[x,y].join(' ');
      const x=15,y=28,X=64,Y=49;
      const edge=(d)=>'M'+p(x+d,y-d*.55)+'L'+p(X+d,Y-d*.55);
      const poly=(d)=>'M'+p(x-d,y+d*.55)+'L'+p(x+d,y-d*.55)+'L'+p(X+d,Y-d*.55)+'L'+p(X-d,Y+d*.55)+'Z';
      return '<path d="'+poly(w+2)+'" fill="#dfd4bc"/><path d="'+poly(w)+'" fill="'+fill+'" stroke="#686a64" stroke-width=".55"/>'+
        (mark==='center'?'<path d="'+edge(0)+'" stroke="#f3d68b" stroke-width="1.1" stroke-dasharray="4 3"/><path d="'+edge(-w+1)+' '+edge(w-1)+'" stroke="#f3eee0" stroke-width=".65" fill="none"/>':
        mark==='dual'?'<path d="'+edge(0)+'" stroke="#b7bd91" stroke-width="3.6"/><path d="'+edge(-w/2)+' '+edge(w/2)+'" stroke="#f4eddb" stroke-width=".8" stroke-dasharray="4 3"/><path d="'+edge(-w+1)+' '+edge(w-1)+'" stroke="#f4eddb" stroke-width=".65"/>':
        mark==='joint'?'<path d="M29 35l12-7M46 42l12-7M58 47l12-7" stroke="#92938c" stroke-width=".8"/>':
        mark==='dirt'?'<path d="'+edge(-2)+' '+edge(2)+'" stroke="#b09168" stroke-width=".7" opacity=".8"/>':'');
    };
    let art='';
    switch(id){
      case 'dirt_road':art=road(6,'#c7a77e','dirt');break;
      case 'street_alley':art=road(4,'#858a85','none');break;
      case 'alley':art=road(5,'#bdbbb0','joint');break;
      case 'narrow_asphalt':art=road(6,'#777c78','center');break;
      case 'road':art=road(9);break;
      case 'grid':art=road(9)+'<path d="M6 39 34 23 73 40M20 46 48 30M34 51 62 35" fill="none" stroke="#e4e7d1" stroke-width=".7" opacity=".8"/>';break;
      case 'curve':art='<path d="M12 34 29 24Q40 18 51 25L68 34 56 42 44 35Q39 32 34 35L24 41Z" fill="#e0d5bf" stroke="#8b8c7c" stroke-width=".6"/><path d="M15 34 30 26Q40 20 50 27L64 34 56 39 45 32Q39 29 33 33L24 38Z" fill="#797d78"/><path d="M20 35 32 29Q40 24 48 30L60 36" stroke="#f3d68b" stroke-width="1" stroke-dasharray="3 2" fill="none"/>';break;
      case 'highway':art=road(13,'#707773','dual');break;
      case 'bridge':art='<path d="M25 36v-16l6 3v16zM53 49V33l6 3v16z" fill="#aba597" stroke="#88847b" stroke-width=".7"/><path d="M8 22 21 14 72 36 59 44 59 47 8 25Z" fill="#b5afa1" stroke="#817e75" stroke-width=".7"/><path d="M8 22 21 14 72 36 59 44Z" fill="#777d78" stroke="#e5dece" stroke-width="1.4"/><path d="M14 18 65 40" stroke="#f0d68d" stroke-width="1.2" stroke-dasharray="4 3"/>';break;
      case 'tunnel':art='<path d="M9 34 37 18 72 36 44 52Z" fill="#737b76"/><path d="M18 34V24Q20 13 29 11L53 24V40L44 46 44 30Q41 23 35 24L29 27V40Z" fill="#acb78f" stroke="#788b70" stroke-width=".8"/><path d="M18 34V24Q20 15 29 15L44 24V46L38 43V29Q29 18 24 27V38Z" fill="#c2b6a1" stroke="#8d8477" stroke-width=".8"/><path d="M24 38V27Q29 18 38 29V43Z" fill="#424843"/><path d="M42 39 64 46" stroke="#f0d58b" stroke-width="1" stroke-dasharray="4 3"/>';break;
      case 'metro_rail':case 'metro_station':art='<path d="M25 38V22l5 2v17zM56 50V34l5 2v17z" fill="#aaa89a" stroke="#84877f" stroke-width=".6"/><path d="M9 19 20 12 71 34 60 41 60 44 9 22Z" fill="#bab8ab" stroke="#898c83" stroke-width=".7"/><path d="M13 18 64 40M18 15 69 37" stroke="#596467" stroke-width="1.8"/><path d="M22 19l-6 4m15 0-6 4m15 0-6 4m15 0-6 4m15 0-6 4" stroke="#898479" stroke-width="1"/>'+(id==='metro_station'?'<path d="M23 16 35 9 63 21 51 28 51 39 23 27Z" fill="#c2c7b9" stroke="#7d8985" stroke-width=".8"/><path d="M23 16 35 9 63 21 51 28Z" fill="#8aa5a5" stroke="#6a8585"/><path d="M28 21 47 29" stroke="#d9eee8" stroke-width="3"/><path d="M51 28 63 21V32L51 39Z" fill="#9caea6" stroke="#778b84" stroke-width=".6"/>':'');break;
      case 'decor':art='<path d="M40 43V15q0-5 9-5" fill="none" stroke="#687975" stroke-width="2.5"/><path d="M47 10h10" stroke="#e7d79e" stroke-width="4" stroke-linecap="round"/><path d="M24 42V24" stroke="#8d7256" stroke-width="2.8"/><path d="M12 24q-2-8 7-10 2-9 11-5 10 1 10 10 7 8-2 13-13 5-25-2z" fill="#789568" stroke="#607e57" stroke-width=".7"/><path d="M16 21q3-8 12-7" stroke="#a8bd86" stroke-width="4" stroke-linecap="round" fill="none"/>';break;
      default:return '';
    }
    return '<svg class="road-art524" viewBox="0 0 80 56" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+ground+art+'</svg>';
  }

const roadFolders=[
 ['basic','Đường bộ','road'],['advanced','Cao tốc & đường cong','highway'],['bridge','Cầu & hầm','bridge'],['metro','Metro','metro_rail'],['decor','Trang trí','decor']
];
const roadCards={
 basic:[['line','Đường 2 chiều','road','2'],['line','Đường một chiều','narrow_asphalt','one'],['line','Hẻm','street_alley','alley'],['pad','D-Pad','grid'],['cross','Nút giao','grid'],['ring','Vòng xuyến','curve']],
 advanced:[['arc','Đường cong 3 điểm','curve'],['free','Bézier','curve'],['line','Cao tốc 2+2','highway','2+2'],['line','Cao tốc 4+4','highway','4+4'],['parallel','Bám mép','highway'],['split','Tách làn','highway'],['merge','Nhập làn','highway'],['link','Nối hai tuyến','curve'],['reshape','Nắn đoạn','curve']],
 bridge:[['line','Cầu vượt','bridge','2',1],['line','Đường hầm','tunnel','2',-1]],
 metro:[['rail','Ray metro','metro_rail'],['station','Ga metro','metro_station']],
 decor:[['signal','Đèn giao thông','decor']]
};
function renderRoadMenu(sub,grid){
 sub.hidden=false;
 for(const [id,label,art] of roadFolders){
  const b=makeButton('',()=>{roadFolder=id;renderDrawer('road')},'road-group');
  b.innerHTML=roadArt524(art)+'<span>'+label+'</span>';b.classList.toggle('active',id===roadFolder);b.setAttribute('aria-pressed',String(id===roadFolder));sub.append(b)
 }
 for(const [t,label,art,p,level] of roadCards[roadFolder]){
  const b=makeButton('',()=>{selectTool(t);if(p)$('preset').value=p;$('from').value=$('to').value=String(level??0);$('levels').hidden=level===undefined;drawerVisibility(false)},'drawer-card tool-card');
  b.innerHTML=roadArt524(art)+'<span>'+label+'</span>';grid.append(b)
 }
}
function renderDrawer(category){
 activeCategory=category;
 $('strip-erase').classList.toggle('active',category==='erase');
 for(const b of $('categories').children){const on=b.dataset.category===category;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 const sub=$('subtools'),grid=$('drawer-grid');sub.replaceChildren();grid.replaceChildren();
 if(category==='road'){renderRoadMenu(sub,grid);return}
 const models=catalogUI.map((m,i)=>({m,i})).filter(({m})=>buildableModel(m)&&modelGroup(m)===category);
 if(models.length){
  for(const [mode,label] of [['place','Xây đơn'],['area','Xây vùng'],['front','Dọc đường']]){
   const b=makeButton(label,()=>{lotMode=mode;renderDrawer(category)});b.classList.toggle('active',lotMode===mode);sub.append(b)
  }
 }
 sub.hidden=!models.length;
 for(const t of commandGroups[category]??[]){
  const b=makeButton([...$('tool').options].find(o=>o.value===t).text,()=>{selectTool(t);drawerVisibility(false)},'drawer-card tool-card');grid.append(b)
 }
 // Retired houses stay in the atlas for stable save indices, but cannot be built from the drawer.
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


const uiPrefs={fps:false,cap:60,sfx:true,bgm:30};
try{const p=JSON.parse(localStorage.getItem('pn08-ui')||'{}');uiPrefs.fps=p.fps===true;uiPrefs.cap=[30,45,60].includes(p.cap)?p.cap:60;uiPrefs.sfx=p.sfx!==false;uiPrefs.bgm=Number.isFinite(p.bgm)?Math.max(0,Math.min(100,p.bgm)):30}catch{}
function persistPrefs(){try{localStorage.setItem('pn08-ui',JSON.stringify(uiPrefs))}catch{}}
let ckeem=null;
let music=null,audioContext=null,nextRender=0,measureStart=0,renderCount=0;
function syncMusic(){
 if(!music){music=new Audio();music.loop=true;music.preload='none'}
 const src=new URL(gpu?.noir?'../../concrete_blackout.mp3':'../../twilight_architecture.mp3',location.href).href;
 if(music.src!==src)music.src=src;
 music.volume=uiPrefs.bgm/100;
 if(uiPrefs.bgm===0)music.pause();else if(document.visibilityState!=='hidden')music.play().catch(()=>{})
}
function sound(kind){
 if(!uiPrefs.sfx)return;
 try{
  audioContext??=new (window.AudioContext||window.webkitAudioContext)();
  if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
  const t=audioContext.currentTime,o=audioContext.createOscillator(),g=audioContext.createGain();
  o.type='sine';o.frequency.setValueAtTime(kind==='erase'?190:220,t);
  o.frequency.exponentialRampToValueAtTime(kind==='erase'?74:445,t+.036);
  o.frequency.exponentialRampToValueAtTime(kind==='erase'?70:255,t+.105);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.10,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.115);
  o.connect(g).connect(audioContext.destination);o.start(t);o.stop(t+.125)
 }catch{}
}
function setCityView(on){
 if(on){closeInspector();drawerVisibility(false);selectTool('pan');$('settings').hidden=true;$('menu').setAttribute('aria-expanded','false');$('overlay-menu').hidden=true}
 document.body.classList.toggle('city-view',on);$('city-view-exit').hidden=!on;dirty=true
}
function updateSettings(){
 $('fps-toggle').textContent=uiPrefs.fps?'BẬT':'TẮT';$('fps-toggle').setAttribute('aria-pressed',String(uiPrefs.fps));$('fps-badge').hidden=!uiPrefs.fps;
 $('fps-cap').textContent=uiPrefs.cap+' FPS';$('sfx').textContent=uiPrefs.sfx?'BẬT':'TẮT';$('sfx').setAttribute('aria-pressed',String(uiPrefs.sfx));
 $('bgm').value=String(uiPrefs.bgm);$('bgm-value').textContent=uiPrefs.bgm+'%';
}
function bindSettings(){
 updateSettings();
 ckeem=createCkeem({context:()=>audioContext??=new (window.AudioContext||window.webkitAudioContext)(),sfx:()=>uiPrefs.sfx});
 action('ckeem-help',()=>{$('settings').hidden=true;$('menu').setAttribute('aria-expanded','false');ckeem.open(!!gpu.noir,true)});
 action('city-view',()=>setCityView(true));action('city-view-exit',()=>setCityView(false));
 action('display-open',()=>{const p=$('display-settings');p.hidden=!p.hidden;$('display-open').setAttribute('aria-expanded',String(!p.hidden))});
 action('settings-grid',()=>$('grid').click());action('settings-night',()=>$('night').click());
 $('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else{check(document.documentElement.requestFullscreen,'Trình duyệt không hỗ trợ');await document.documentElement.requestFullscreen()}}catch(e){say(e.message||'Không thể mở toàn màn hình')}};
 document.addEventListener('fullscreenchange',()=>$('fullscreen').textContent=document.fullscreenElement?'Thoát':'Mở');
 action('fps-toggle',()=>{uiPrefs.fps=!uiPrefs.fps;measureStart=performance.now();renderCount=0;updateSettings();persistPrefs()});
 action('fps-cap',()=>{uiPrefs.cap=({30:45,45:60,60:30})[uiPrefs.cap];nextRender=performance.now();updateSettings();persistPrefs()});
 action('sfx',()=>{uiPrefs.sfx=!uiPrefs.sfx;updateSettings();persistPrefs();sound('place')});
 $('bgm').oninput=()=>{uiPrefs.bgm=+$('bgm').value;updateSettings();persistPrefs();syncMusic()};
 document.addEventListener('pointerdown',syncMusic,{once:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)music?.pause();else if(music)syncMusic()});
 action('shuffle-model',()=>changeModel(false));action('rotate-model',()=>changeModel(true));
 action('insp-close',closeInspector);
 action('insp-demolish',()=>{
  const item=inspected;check(item,'Chưa chọn đối tượng');
  if(item.lot){selectTool('bulldoze');points=[[item.lot.x,item.lot.y]];preview()}
  else{selectTool('erase');points=[item.point];draft={edit:item.edge.id};dirty=true;say('Nhấn ✓ để xác nhận xóa đoạn')}
 });
}
function modelAlternatives(rotate){
 const m=atlas?.catalog[+$('model').value];if(!buildableModel(m)||m.planted)return [];
 return atlas.catalog.map((q,i)=>({q,i})).filter(({q,i})=>i!==+$('model').value&&buildableModel(q)&&q.type===m.type&&(rotate?q.variant===m.variant&&q.rot!==m.rot&&q.w===m.h&&q.h===m.w:q.w===m.w&&q.h===m.h&&q.rot===m.rot)).map(({i})=>i)
}
function updateModelControls(){
 const show=['place','area','front'].includes(tool())&&!!atlas;
 $('lot-mode').hidden=!show;$('lot-mode').textContent=({place:'Đơn',area:'Vùng',front:'Dọc đường'})[tool()]+' ›';$('lot-mix').hidden=!show||tool()==='place';$('lot-mix').textContent=lotMixed?'Trộn':'1 mẫu';
 for(const [id,rotate] of [['shuffle-model',false],['rotate-model',true]]){
  const b=$(id);b.hidden=!show;b.disabled=!show||!modelAlternatives(rotate).length;
  if(rotate)b.title=b.disabled?'Atlas chưa có góc xoay đúng mẫu':'Xoay công trình'
 }
 if(show){const m=atlas.catalog[+$('model').value];if(m)$('mode-name').textContent=($('tool').selectedOptions[0]?.text??'')+' · '+(modelLabels.get(+$('model').value)?.text??m.type)}
}
function changeModel(rotate){
 const list=modelAlternatives(rotate);check(list.length,'Chưa có mẫu tương ứng trong atlas');
 $('model').value=String(rotate?list[0]:list[Math.floor(Math.random()*list.length)]);
 updateModelControls();
 if(points.length)preview();else dirty=true
}
function closeInspector(){inspected=null;$('inspector').hidden=true;dirty=true}
function inspectAt(p){
 closeInspector();
 const [x,y]=p.map(Math.round),lot=x>=0&&x<120&&y>=0&&y<120?town.grid.get(x+120*y):null;
 if(lot){
  const i=atlas.catalog.indexOf(lot.m);inspected={lot};
  $('insp-title').textContent=modelLabels.get(i)?.text??lot.m.type;
  $('insp-model').replaceChildren(modelThumb(lot.m));
  $('insp-detail').textContent='Kích thước: '+lot.m.w+' × '+lot.m.h+' ô\nVị trí: '+lot.x+', '+lot.y;
 }else{
  let edge;try{edge=graph.getEdge(nearest(p))}catch{return}
  if(!edge)return;inspected={edge,point:p};
  $('insp-title').textContent='Đoạn đường';$('insp-model').replaceChildren();
  const a=graph.getNode(edge.from),b=graph.getNode(edge.to);
  $('insp-detail').textContent='Số làn: '+(edge.profile.laneCount??'—')+'\nCao độ: T'+(a.z/1.4).toFixed(1)+' → T'+(b.z/1.4).toFixed(1);
 }
 $('inspector').hidden=false;dirty=true
}
function drawLotOutline(){
 const path=$('lot-outline'),bad=$('lot-blocked'),route=$('lot-route'),list=lotPreview?.lots??(inspected?.lot?[inspected.lot]:[]);
 const d=items=>items.map(({x,y,m})=>[[x-.5,y-.5],[x+m.w-.5,y-.5],[x+m.w-.5,y+m.h-.5],[x-.5,y+m.h-.5]].map((p,i)=>(i?'L':'M')+screen(p,0).join(' ')).join(' ')+'Z').join(' ');
 path.setAttribute('d',d(list));bad.setAttribute('d',d(lotPreview?.bad??[]));route.setAttribute('d',(lotPreview?.route??[]).map((q,i)=>(i?'L':'M')+screen([q.x,q.y],0).join(' ')).join(' '));
 path.classList.toggle('remove',!!lotPreview&&!lotPreview.add);path.classList.toggle('inspect',!!inspected?.lot&&!lotPreview)
}

function bind(){
 action('lot-mode',()=>{lotMode=({place:'area',area:'front',front:'place'})[tool()];selectTool(lotMode)});
 action('lot-mix',()=>{lotMixed=!lotMixed;updateModelControls();if(points.length)preview()});
 action('grade-end',()=>{activeEnd=activeEnd==='from'?'to':'from';syncGradeUI()});
 action('grade-up',()=>adjustLevel(.25));action('grade-down',()=>adjustLevel(-.25));action('grade-clear',clearGrade);
 action('ruler-mode',()=>{rulerMode=(rulerMode+1)%3;syncGradeUI();dirty=true});
 action('aim-toggle',()=>{aimOn=!aimOn;aimHit=null;syncGradeUI();if(points.length)preview()});
 action('aim-apply',()=>{check(aimHit,'Chưa ngắm được tuyến');setLevel('to',aimHit.level);syncGradeUI();preview()});
 action('straighten',straighten);action('reverse-points',()=>{check(points.length===3,'Chọn hai đầu trước');const a=+$('from').value,b=+$('to').value;points.reverse();setLevel('from',b);setLevel('to',a);preview()});
 action('smaller',()=>adjustCurve(-.15));action('larger',()=>adjustCurve(.15));action('flip',()=>adjustCurve(0));
 action('grid',()=>{atlas.land.grid=!atlas.land.grid;$('grid').setAttribute('aria-pressed',String(atlas.land.grid));dirty=true});
 action('district',()=>$('center').click());
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{$('tool').value=b.dataset.mode;$('tool').onchange()};
 action('menu',()=>{
  $('settings').hidden=!$('settings').hidden;$('menu').setAttribute('aria-expanded',String(!$('settings').hidden));if(!$('settings').hidden){closeInspector();drawerVisibility(false);$('overlay-menu').hidden=true;updateSettings()}
  $('count').textContent=town.items.size+' công trình · '+graph.edgeCount+' cạnh · '+canvas.width+'×'+canvas.height
 });
 action('grades',()=>{$('levels').hidden=!$('levels').hidden});
 action('center',()=>{Object.assign(camera,{x:57,y:50,scale:22*ratio});$('settings').hidden=true;dirty=true});
 action('wide',()=>{Object.assign(camera,{x:60,y:60,scale:Math.min(canvas.width/245,canvas.height/125)});$('settings').hidden=true;dirty=true});
 action('noir',()=>{theme(!gpu.noir);changed();if(music)syncMusic();if(gpu.noir)ckeem?.open(true)});
 $('quality').onchange=()=>{resize();changed()};
 controls();
 for(const id of ['from','to']){
  const el=$(id);
  for(let n=-1;n<=3;n+=.25)el.add(new Option('T'+n.toFixed(2),n));
  el.value='0';el.onchange=()=>attempt(()=>{syncGradeUI();if(points.length)preview()})
 }
 action('cut',()=>{gpu.cutaway=!gpu.cutaway;$('cut').textContent=gpu.cutaway?'Đóng hầm':'Mở hầm';dirty=true});
 action('apply',()=>{const erase=['erase','removeWork','bulldoze'].includes(tool());build();sound(erase?'erase':'place')});action('undo',undo);action('cancel',()=>{reset();selectTool('pan');say('Đã hủy')});
 action('plus',()=>zoom(1.3));action('minus',()=>zoom(1/1.3));
 action('home',()=>{camera.x=109.5;camera.y=66;camera.scale=30*ratio;dirty=true});
 action('night',()=>{gpu.night=1-gpu.night;changed();dirty=true});
 action('magnify',()=>{loupe=!loupe;$('magnify').textContent=loupe?'Lúp ✓':'Lúp'});
 $('tool').onchange=()=>{reset();controls();$('models').hidden=!['place','area','front'].includes(tool());if(lotTools.includes(tool())||tools.includes(tool()))$('from').value=$('to').value='0';$('pad').hidden=tool()!=='pad';say(({pan:'Kéo hoặc chụm hai ngón',ring:'Chọn tâm, rồi chọn bán kính',reshape:'Chọn đường đơn, rồi điểm uốn',parallel:'Chạm phía muốn bám',link:'Chạm hai tuyến theo chiều xe',pad:'Chọn đầu tuyến',place:'Chạm hoặc kéo ô công trình',area:'Kéo từ A đến B để xây vùng',front:'Kéo dọc bên đường muốn xây',station:'Chạm chân tuyến metro để đặt ga',pond:'Chọn hai góc hồ',fill:'Chọn hai góc vùng san lấp'})[tool()]||'Chạm '+needed()+' điểm')};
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
  let handle=-1,best=24;points.forEach((q,i)=>{const d=dist(screen(q,i),p);if(d<best){best=d;handle=i}});
  if(fingers.size===1&&lotTools.includes(tool())){
   const q=world(p,0),batch=['area','front'].includes(tool());drag={start:p,last:p,handle:-1,moved:false,lot:true,old:points.map(p=>p.slice()),anchor:q,batch,lastTile:q.map(Math.round).join(':')};
   points=batch?[q,q]:[q];attempt(preview);dirty=true;return
  }
  if(fingers.size===2&&drag?.lot){points=drag.old;attempt(preview)}
  drag=fingers.size===1?{start:p,last:p,handle,moved:false}:null;dirty=true
 };
 canvas.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return;
  const p=[e.clientX,e.clientY],prev=fingers.get(e.pointerId);fingers.set(e.pointerId,p);dirty=true;
  if(fingers.size===2){const other=[...fingers.values()].find(q=>q!==p);zoom(dist(p,other)/Math.max(1,dist(prev,other)));return}
  if(!drag)return;
  drag.last=p;if(dist(drag.start,p)>4)drag.moved=true;
  if(drag.lot){const q=world(p,0),tile=q.map(Math.round).join(':');if(tile!==drag.lastTile){drag.lastTile=tile;points=drag.batch?[drag.anchor,q]:[q];attempt(preview)}return}
  if(drag.handle>=0){points[drag.handle]=world(p,drag.handle);attempt(preview)}
  else{const a=world(prev),b=world(p);camera.x+=a[0]-b[0];camera.y+=a[1]-b[1]}
 };
 canvas.onpointerup=canvas.onpointercancel=e=>{
  fingers.delete(e.pointerId);const d=drag;drag=null;dirty=true;
  if(d?.lot){if(e.type==='pointercancel'){points=d.old;attempt(preview)}else{const q=world([e.clientX,e.clientY],0);points=d.batch?[d.anchor,q]:[q];attempt(preview)}return}
  if(d&&!d.moved&&d.handle<0&&e.type==='pointerup')attempt(()=>tap(d.last))
 }
}
function drawGradeGuide(){
 const svg=$('grade-guide'),last=points.length-1;
 if(last<0||!['line','arc','free','pad'].includes(tool())){svg.replaceChildren();return}
 const p=points[last],tip=screen(p,last),z=height(last),base=[tip[0],tip[1]+z*camera.scale/ratio],ns='http://www.w3.org/2000/svg',parts=[];
 function add(tag,attrs,txt){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(txt)el.textContent=txt;parts.push(el)}
 const line=(a,b,color,dash='')=>add('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:color,'stroke-width':1.6,'stroke-dasharray':dash});
 if(rulerMode){
  const a=[tip[0]+18,tip[1]],b=[base[0]+18,base[1]],color=tierColor(z/1.4);
  line(tip,a,color);line(base,b,color);line(a,b,color);line([a[0]-4,a[1]],[a[0]+4,a[1]],color);
  add('rect',{x:a[0]+6,y:a[1]-12,width:58,height:21,rx:4,fill:'#20343c'});
  add('text',{x:a[0]+12,y:a[1]+2,fill:color,'font-size':12,'font-weight':700},'T'+(z/1.4).toFixed(2));
  if(rulerMode===2)for(let t=Math.ceil(Math.min(0,z/1.4)*4)/4;t<Math.max(0,z/1.4);t+=.25){const y=b[1]-t*1.4*camera.scale/ratio;line([b[0]-4,y],[b[0]+4,y],color)}
 }
 if(aimOn&&aimHit){
  const [x,y]=aimHit.point,hit=[innerWidth/2+(x-y-camera.x+camera.y)*camera.scale/ratio,innerHeight/2+(x+y-camera.x-camera.y-2*aimHit.level*1.4)*camera.scale/ratio/2],color=tierColor(aimHit.level);
  line(tip,hit,color,'6 4');add('circle',{cx:hit[0],cy:hit[1],r:5,fill:color,stroke:'#20343c','stroke-width':1.5})
 }
 svg.replaceChildren(...parts)
}
function draw(){
 gpu.draw(camera);drawLotOutline();
 $('dots').replaceChildren(...(lotTools.includes(tool())?[]:points).map((p,i)=>{const el=document.createElement('i'),[x,y]=screen(p,i);el.style.left=x+'px';el.style.top=y+'px';el.className=points.length===3&&i===1?'mid-handle':'end-handle';el.textContent=points.length===3?'':i+1;return el}));
 drawGradeGuide();
 const lens=$('lens');lens.style.display='none';
 if(loupe&&!lotTools.includes(tool())&&drag?.handle>=0&&drag.moved){
  const [x,y]=world(drag.last,drag.handle),size=Math.round(128*ratio),left=drag.last[0]>innerWidth/2?10:innerWidth-204;
  Object.assign(lens.style,{display:'block',left:left+'px',top:'60px',width:'128px',height:'128px'});
  const region=[Math.round(left*ratio),canvas.height-Math.round(60*ratio)-size,size,size];
  gl.enable(gl.SCISSOR_TEST);gl.scissor(...region);gl.viewport(Math.round(region[0]+(size-canvas.width)/2),Math.round(region[1]+(size-canvas.height)/2),canvas.width,canvas.height);
  const scale=camera.scale*2.5;
  try{const h=height(drag.handle);gpu.draw({x:x-h,y:y-h,scale})}finally{gl.disable(gl.SCISSOR_TEST);gl.viewport(0,0,canvas.width,canvas.height)}
 }
}
function tick(now=performance.now()){
 if(dirty&&now+.5>=nextRender){const step=1000/uiPrefs.cap;nextRender=now-nextRender>step?now+step:nextRender+step;dirty=false;attempt(()=>{draw();renderCount++})}
 if(uiPrefs.fps&&now-measureStart>=1000){$('fps-badge').textContent='Render FPS '+Math.round(renderCount*1000/(now-measureStart));measureStart=now;renderCount=0}
 requestAnimationFrame(tick)
}
async function audit(){
 document.querySelector('main').inert=true;
 const result={version:'v0.8I',errors:[],images:[],cases:[]};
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
// Real V8 loading milestones. No timer-based fake progress or legacy boot code.
let bootProgress=0;
function showBoot(value,message){
 bootProgress=Math.max(bootProgress,Math.min(100,value));
 const bar=$('pho-splash-bar');bar.style.width=bootProgress+'%';bar.setAttribute('aria-valuenow',String(Math.round(bootProgress)));
 $('pho-splash-status').textContent=message+' · '+Math.round(bootProgress)+'%';
}
async function bootPaint(){await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))}
function finishBoot(){
 showBoot(100,'Đang gọi dân về phố…');
 document.body.classList.remove('boot-loading');document.querySelector('main').inert=false;
 const splash=$('pho-splash');
 splash.classList.add('is-hiding');setTimeout(()=>{splash.hidden=true;if(!testing)ckeem?.open(!!gpu.noir)},620);
}
function failBoot(e){
 $('pho-splash-status').textContent='Không tải được thành phố · '+(e?.message??String(e));
 $('pho-splash-retry').hidden=false;document.querySelector('main').inert=true;
 say(e?.message??String(e));console.error(e)
}
async function boot(){
 showBoot(3,'Đang tải mã game…');check(gl,'Cần WebGL2');await bootPaint();
 atlas=await loadAtlas(gl,(i,n)=>showBoot(5+60*i/Math.max(1,n),'Đang dựng Bitexco… '+i+'/'+n));
 showBoot(67,'Đang tải địa hình…');await bootPaint();atlas.land=await loadLandscape(gl);
 showBoot(82,'Đang đọc thành phố…');await bootPaint();
 const original=atlas.catalog;
 atlas.catalog=[...original,...Object.values(atlas.land.trees).map(m=>({...m,w:1,h:1,planted:true,type:'Cây '+m.species}))];
 let raw;
 try{if(!testing)raw=await storeCity('auto')}catch(e){say(e.message)}
 showBoot(88,raw?'Đang mở thành phố đã lưu…':'Đang trải nhựa đường…');await bootPaint();
 if(raw)await restore(raw);
 else{
  lots=await atlas.land.populate(original,1000);town=new Lots(atlas.catalog);town.seed(lots.order);
  const g=new RoadGraph();for(const step of streets(g,872,true)){}
  setup(g)
 }
 showBoot(96,'Đang kéo dây điện…');await bootPaint();
 if(testing){finishBoot();await audit();return}
 bind();bindTown();bindSettings();draw();dirty=true;measureStart=performance.now();tick();finishBoot()
}
boot().catch(failBoot);
