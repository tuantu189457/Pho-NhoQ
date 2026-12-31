const ok=(value,message)=>{if(!value)throw Error(label+' / '+message)};
const same=(a,b)=>Math.abs(a-b)<1e-5;
const road=(from,to,h0,h1=h0)=>({from,to,h0,h1,roadClass:'highway',laneCount:2,oneWay:true,float355:true,axis244:true});
const world=q=>{const [x,y]=project(q.p,q.h);return {x,y}};
const A=activeDraft;
let label='',total=0;
function setup(three,auto,h,list){
  clearHandles355();state.tool='lane237';state.money=1e6;state.lanes237=list;
  stack=[];pen={p:[13,17],h};pendingSlope='flat';laneCount=1;auto353=auto;
  edgeEnabled354=streetMode411=false;pairMode370=0;draft353=true;
  cleanGhost348=ghostMemo305=null;
  Object.assign(A,{three,height:h,p1:{p:[16,18],h},p2:{p:[19,19],h},straight:true});
  buildTap355();
}
function expect(q,stage){
  const g=A.shape;
  ok(same(A.height,q.h)&&same(A.p2.h,q.h),stage+' draft height '+A.height+' != '+q.h);
  ok(g&&same(g.stroke.h1,q.h)&&same(g.end.h,q.h)&&same(g.rows.at(-1).h,q.h),stage+' preview height');
  ok(dist(g.stroke.to,q.p)<1e-4&&dist(g.end.p,q.p)<1e-4,stage+' coords '+JSON.stringify(g.end.p));
  ok(same(g.rows[0].h,pen.h)&&same(g.rows[g.rows.length>>1].h,(pen.h+q.h)/2),stage+' grade');
}
function drag(q,stage){
  const d=A.drag={index:2,zoom:2,moved:true,h:A.p2.h,freeH479:A.p2.freeH479??A.p2.h};
  dragPoint367(d,world(q));expect(q,stage+' move');
  d.final=true;dragPoint367(d,world(q));A.drag=null;expect(q,stage+' release');
}
function done(q,auto){
  const before=state.lanes237;
  if(A.three)tapAction355('done');else finish353();
  ok(state.lanes237!==before,'Xong rejected');
  const s=state.lanes237.at(-1);
  ok(same(s.h1,q.h)&&dist(s.to,q.p)<1e-4,'saved position');
  const net=network(),lane=net.lanes.find(l=>l.source===s);
  ok(lane&&same(lane.pts.at(-1).h,q.h),'network height');
  ok((lane.b.ins.length+lane.b.outs.length>1)===auto,'connectivity');
  const cars=[];extend(cars);
  const track=cars.findLast(l=>l.deck259===lane);
  ok(track&&same(track.sample(1).h,q.h),'vehicle height '+JSON.stringify([track?.sample(1).h,q.h,lane.pts.at(-1).h,lane.travel493?.sample(1).h,cars.filter(l=>l.deck259===lane).length]));
  saveGame();ok(loadGame(),'load');
  const saved=state.lanes237.at(-1),loaded=network().lanes.find(l=>l.source===saved);
  ok(same(saved.h1,q.h)&&same(loaded.pts.at(-1).h,q.h),'reloaded height');
  ok((loaded.b.ins.length+loaded.b.outs.length>1)===auto,'reloaded connectivity');
  total++;
}
for(const three of [true,false])for(const auto of [false,true]){
  for(const [h,h0,h1] of [[0,1,1],[0,3,3],[2,0,0],[0,.5,2.5],[2,1,1]]){
    label=JSON.stringify({three,auto,h,h0,h1});
    const r=road([14,20],[26,20],h0,h1),q=sourcePoint247(r,.55);
    setup(three,auto,h,[r]);
    drag(q,'first');drag({p:[18,15],h},'restore');drag(q,'second');
    done(q,auto);
  }
  label='curve '+three+' '+auto;
  const r={...road([18,20],[22,24],1,2),arc242:{center:[18,24],turn:1}},q=sourcePoint247(r,.35);
  setup(three,auto,0,[r]);A.straight=false;
  drag(q,'curve');done(q,auto);
}
for(const three of [false,true])for(const auto of [false,true]){
  label='stack '+three+' '+auto;
  const bridge=road([14,20],[26,20],3),q=sourcePoint247(bridge,.5);
  const under=ground355(world(q),1).p;
  const low=road(add(under,[1,0],-5),add(under,[1,0],5),1);
  setup(three,auto,0,[low,bridge]);
  drag(q,'upper');
  const d={};
  for(const dx of [0,.08,-.08,.05]){
    const w=world(q);w.x+=dx;
    ok(deckHeight479(d,w)?.s===bridge,'unstable target');
  }
  hud.querySelector('[data-auto353]').click();expect(q,'toggle');
  ok(!!A.p2.s===!auto,'merge switch');done(q,!auto);
  label='crossing '+three+' '+auto;
  const middle=road([16,13],[16,23],3);
  const r=road([14,20],[26,20],1),end=sourcePoint247(r,.5);
  setup(three,auto,0,[middle,r]);
  if(three){moveTap355(2,world(end));expect(end,'tap');}else drag(end,'pad');
  done(end,auto);ok(state.lanes237.filter(s=>s.h0===3&&s.h1===3).length===1,'middle split');
  label='terminal '+three+' '+auto;
  const terminal=road([20,20],[26,20],2);
  setup(three,auto,0,[terminal]);
  const start=sourcePoint247(terminal,0);
  drag(start,'terminal');done(start,auto);
}
for(const auto of [false,true])for(const [h,z] of [[0,1],[0,3],[2,0]]){
  label='pad key '+auto+' '+h+' '+z;
  const r=road([15,17.5],[25,22.5],z);
  setup(false,auto,h,[r]);clearHandles355();pen={p:[13,20],h,tangent:[1,0]};
  axisFlip316=1;setLength309(7);const key=[1,3,5,7].find(i=>step(i)[0]===1);
  place(key);
  const q=sourcePoint247(r,.5);
  ok(cleanGhost348?.heightEnd494&&same(cleanGhost348.stroke.h1,z),'key preview');
  ok(A.p2&&same(A.p2.h,z)&&same(A.height,z),'key draft');
  done(q,auto);
}
return total;
