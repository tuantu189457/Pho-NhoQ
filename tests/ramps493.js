const road=(from,to,laneCount=2,h0=1,h1=h0)=>({from,to,laneCount,h0,h1,roadClass:'highway',oneWay:true,axis244:true,float355:true});
function run(list){
  state.lanes237=normalize(JSON.parse(JSON.stringify(list)));
  const n=network(),cars=[];extend(cars);
  const joins=n.junctionClusters364.flatMap(c=>c.members.flatMap(v=>v.throats493||[]));
  const canvas=document.createElement('canvas');canvas.width=900;canvas.height=550;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#acc69f';ctx.fillRect(0,0,900,550);
  const [x,y]=project([20,20],list[0].h1);ctx.translate(450,275);ctx.scale(1.2,1.2);ctx.translate(-x,-y);
  Object.assign(state.cam,{x,y,zoom:3});
  paint(ctx,false,null);paint(ctx,false,null,[]);
  check(n.view277.lanes.length>0,'empty view');
  check(ctx.getImageData(450,275,1,1).data[0]!==172,'unpainted mouth');
  return {n,cars,joins};
}
const a=[12,20],b=[20,20],c=[28,20];
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
let total=0;
function verify(list,expected=1){
  const {n,cars,joins}=run(list);
  check(n.list.length===list.length,'save normalization');
  check(joins.length===expected,'throat count '+joins.length+' expected '+expected);
  check(n===network(),'network cache');
  for(const t of joins){
    const {arm,main,back,side}=t;
    const edge=(a,k)=>section(a.l,a.q,k*width(a.l.s)/2);
    check(dist(edge(arm,-side),edge(main,side))<1e-5,'internal seam');
    check(dist(edge(arm,side),edge(back,side))<1e-5,'outer seam');
    check(Math.abs(arm.q.h-main.q.h)<1e-7,'height');
    const tangent=(a,k)=>{
      const q=a.l.pts[a.end?a.l.pts.length-2:1];
      const v=delta(edge(a,k),section(a.l,q,k*width(a.l.s)/2));
      return unit(v).map(x=>a.end?-x:x);
    };
    check(dot(tangent(arm,side),tangent(back,side))>.995,'outer tangent');
    check(arm.l.rails366[-side].every(run=>run.every(q=>q!==arm.q)),'inner rail');
    check(main.l.rails366[side].every(run=>run.every(q=>q!==main.q)),'through rail');
    check(arm.l.gores365?.[0][0].gap<1e-6,'gore tip');
    check(arm.l.gores365[0].at(-1).gap>.04,'gore width');
    check(arm.l.gores365?.length,'missing gore');
    const link=(a,b)=>cars.some(x=>x.deck259===a.l&&x.links.some(y=>y.lane.deck259===b.l));
    check(arm.end?link(arm,back):link(back,arm),'missing branch link');
    check(arm.end?link(main,back):link(back,main),'missing through link');
    for(const l of arm.l.route365.parts){
      for(const q of l.pts)if(q.face493){
        check(q.face493.flat().every(Number.isFinite)&&Number.isFinite(q.h),'nonfinite');
        check(dot(delta(...q.face493),normal(q.dir))>0,'fold');
      }
    }
  }
  total++;return {n,cars,joins};
}
for(const lanes of [1,2,4])for(const side of [-1,1])for(const incoming of [false,true])for(const h of [0,1,2]){
  const tip=[20+(incoming?-7:7),20+side*4];
  try{verify([road(a,b,lanes,h),road(b,c,lanes,h),incoming?road(tip,b,1,h):road(b,tip,1,h)]);}
  catch(e){throw Error([lanes,side,incoming,h,e.message].join(' '))}
}
for(const lanes of [2,4]){
  const trunk=[road(a,b,lanes),road(b,c,lanes)];
  verify([...trunk,...trunk.map(pairMate370),road(b,[26,24],1)]);
}
verify([road(a,b,2,.5,1),road(b,c,2,1,1.5),road(b,[27,23],1,1,2)]);
verify([road(a,b),road(b,[23,20]),road([23,20],c),road(b,[26,23],1),road([23,20],[28,17],1)],2);
const arc={...road(b,[24,24]),arc242:{center:[20,24],turn:1}};
verify([road(a,b),arc,road(b,[27,17],1)]);
verify([road(a,b),road(b,c),{...arc,laneCount:1}]);
verify([road(a,b),road(b,c),road(b,[20.3,20.15],1),road([20.3,20.15],[27,23.5],1)]);
const cross=verify([road(a,b),road(b,c),road([20,15],[20,25],1,2)],0);
check(cross.cars.every(x=>x.s.h0===1||!x.links.length),'crossing linked');
verify([road(a,b),road(b,c),road(b,[27,24],1)]);
state.cam.zoom=3;
const trunk=road([14,20],[26,20]);
state.lanes237=[trunk];edgeEnabled354=false;auto353=true;pairMode370=0;laneCount=1;
const station={s:trunk,p:b,h:1,t:.5,tangent:[1,0]};
const tip={p:[14,17],h:1};
for(const incoming of [false,true]){
  pen=incoming?tip:station;
  Object.assign(activeDraft,{three:true,p2:incoming?station:{p:[26,23],h:1},p1:null,straight:true,height:1});
  buildTap355();tapUI355();
  const g=activeDraft.shape;
  check(g?.preview493?.paths.length,'tap preview '+incoming);
  const old=g.preview493;tapUI355();check(g.preview493===old,'cached preview');
  const plan=mergeParts344([trunk],{end:activeDraft.p2,lane:{source:trunk},cuts:[{p:b,h:1,exact287:true,receiver352:trunk}]},{},[g.stroke]);
  check(plan,'tap plan '+incoming);
  verify(plan.list);
  state.lanes237=[trunk];
}
pen=tip;
const stub=road(tip.p,b,1);
const hit=autoReceiver491(stub);
check(hit,'dpad auto hit');
const ghost={stroke:stub,trim:hit,feedback:{}};
const candidate=getMergeCandidate342(ghost);
check(candidate?.plan,'dpad candidate '+candidate?.error);
refreshTrim314(ghost);
check(canAuto353(ghost),'dpad confirm');
auto353=false;check(!canAuto353(ghost),"off with pending proposal");auto353=true;
preview493(ghost);check(ghost.preview493?.paths.length,'dpad preview');
verify(candidate.plan.list);
state.lanes237=[trunk];
check(!autoReceiver491({...stub,h1:2}),'height guard');
auto353=false;
check(!autoReceiver491(stub)&&!canAuto353(ghost),'switch off');
check(!freeEnd493(road(tip.p,trunk.to,1)),'existing node guard');
const free=road(tip.p,b,1);delete free.axis244;
check(freeEnd493(free)&&free.noAuto493,'free end guard');
const disconnected=verify([trunk,free],0);
check(disconnected.cars.every(l=>!l.links.length),'off after load');
verify([road(a,b),road(b,c),road(b,[27,24],1)]);
for(const gap of [1.5,2.2,4]){
  const next=[20+gap,20];
  verify([road(a,b),road(b,next),road(next,c),road(b,[25,25],1),road(next,[29,23],1)],2);
}
verify([road(a,b),road(b,c),road(b,[27,24],1),road(b,[27,16],1)],2);
verify([road(a,b),road(b,c),road([13,24],b,1),road(b,[27,16],1)],2);
verify([road(a,b,4),road(b,c,4),road(b,[27,23],2)]);
verify([road(a,b),road(b,c),road(b,[27,24],1)]);
// Exercise the actual confirmation, serialization and reload functions.
state.money=1e6;
state.lanes237=[trunk];auto353=true;pen=station;state.tool='lane237';
Object.assign(activeDraft,{three:true,p2:{p:[26,23],h:1},p1:null,straight:true,height:1});
buildTap355();tapUI355();endTap355();
check(state.lanes237.length===3,'tap commit');
saveGame();state.lanes237=[];
check(loadGame()&&state.lanes237.length===3,'save/load');
verify(state.lanes237);
state.lanes237=[trunk];pen=tip;auto353=true;state.tool='lane237';
const dpad={stroke:stub,trim:autoReceiver491(stub),feedback:{}};
getMergeCandidate342(dpad);refreshTrim314(dpad);check(canAuto353(dpad),'pad plan');
executeTrim314(dpad.merge342);
check(state.lanes237.length>=3,'pad commit');
saveGame();state.lanes237=[];check(loadGame(),'pad reload');
verify(state.lanes237);
check(network().junctionClusters364[0].members[0].throats493[0].side===-1,'D-pad negative side');
for(const side of [-1,1]){
  state.lanes237=[trunk];pen={p:[14,20+side*3],h:1};auto353=true;
  const s=road(pen.p,b,1),g={stroke:s,trim:autoReceiver491(s),feedback:{}};
  const result=getMergeCandidate342(g);
  check(result?.plan?.candidate.edgeTo283.side===side,'saved approach side');
  const {n,joins}=verify(result.plan.list);
  check(joins[0].side===side,'derived approach side');
  for(const l of n.lanes)for(const pier of l.pillars||[]){
    check(l.pts.some(q=>dist(q.center493||q.p,pier.p)<.14),'floating pier');
  }
}
return total;
