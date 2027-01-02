import {lift,wet} from '../../v8-m31-test/lab/geography.js';
import {check} from '../../v8-m31-test/lab/graph.js';
const step=6,cols=16,rows=19,side=120;
// Same street centre lines for all loads. The first and last stubs clear the
// junction trims; only intermediate straight spans vary with the edge count.
export function* streets(graph,target,scenic=false){
 const spans=cols*(rows+1)+rows*(cols+1)-(scenic?rows:0),total=target-graph.edgeCount;
 let n=0;
 const corner=(x,y)=>'c'+x+':'+y;
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const x=1+i*step,y=1+j*step;
  const crossing=scenic&&x===43;
  graph.addNode({id:corner(i,j),x,y,z:crossing?lift(y):0});
  for(let axis=0;axis<2;axis++){
   if((axis&&crossing)||!(axis?j:i))continue;
   const count=Math.floor((n+1)*total/spans)-Math.floor(n*total/spans);
   const bridge=scenic&&!axis&&(x===43||x===49);
   let from=corner(i+axis-1,j-axis);
   for(let k=1;k<=count;k++){
    const d=count===1?0:k===count?0:.6+(step-1.2)*(count-1-k)/(count-2||1);
    const to=k===count?corner(i,j):'s'+n+':'+k;
    const u=x-(axis?0:d),v=y-(axis?d:0);
    const z=bridge?lift(y)*Math.max(0,Math.min(1,(u-37.65)/2.6,(48.35-u)/2.6)):0;
    if(k<count)graph.addNode({id:to,x:u,y:v,z});
    graph.addEdge({id:'r'+n+':'+k,from,to,kind:'line',profile:{halfWidth:.5,asphaltHalfWidth:.19,sidewalkWidth:.26,joinMargin:.25,bridge}});
    from=to;
   }
   n++;yield;
  }
 }
 check(graph.edgeCount===target,'City edge count');
}
export const streetTiles=(cols+1)*(1+rows*step)+(rows+1)*cols*(step-1);

export function cityLots(catalog,count,scenic=false){
 check([1000,3000,5000].includes(count)&&catalog.length<=count,'Unsupported city');
 const cells=new Uint16Array(side*side),lots=[],slots=[];
 for(let y=2;y<(scenic?120:115);y++)for(let x=2;x<(scenic?100:97);x++){
  const i=y*side+x;
  if(scenic&&wet(x,y,.7)){cells[i]=65535;continue}
  if(((x-1)%step||scenic&&x===43)&&(y-1)%step)slots.push(i);
 }
 let seed=463;
 function rand(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
 for(let i=slots.length-1;i>0;i--){const k=rand(i+1);[slots[i],slots[k]]=[slots[k],slots[i]]}
 const small=catalog.filter(m=>m.w*m.h===1&&['shop_lv1','house','tile_house','commercial','cafe','restaurant','bookstore'].includes(m.type));
 const medium=catalog.filter(m=>m.w*m.h===2&&['house','old_ktt','tile_house','shop_lv2','student_motel'].includes(m.type));
 const big=catalog.filter(m=>m.w*m.h===4&&['chung_cu','luxury_condo','house'].includes(m.type));
 const list=catalog.slice();
 while(list.length<count){
  const k=rand(100),pool=k<4?big:k<19?medium:small;
  list.push(pool[rand(pool.length)]);
 }
 // Large lots first. Each origin is a tile centre. Street centres are 1 mod 6.
 list.sort((a,b)=>b.w*b.h-a.w*a.h);
 const cursors=new Uint16Array(36);
 for(const m of list){
  const {w,h}=m,key=w*6+h;
  let found=false;
  outer:while(cursors[key]<slots.length){
   const at=slots[cursors[key]++],x=at%side,y=at/side|0;
   if(x+w>100||y+h>120||(x-1)%step+w>step||(y-1)%step+h>step)continue;
   if(x===43&&w!==1)continue;
   for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(cells[at+side*j+i])continue outer;
   lots.push({x,y,m});
   for(let j=0;j<h;j++)cells.fill(lots.length,at+side*j,at+side*j+w);
   found=true;break;
  }
  check(found,'City footprint capacity '+m.type);
 }
 // A lot depends on every lot directly behind its two rear edges. Traverse
 // once so a broad facade never draws through a neighbouring narrow house.
 const order=[],seen=new Uint8Array(lots.length+1);
 function visit(id){
  if(!id||id===65535||seen[id])return;
  seen[id]=1;
  const lot=lots[id-1],{x,y,m}=lot,at=y*side+x;
  for(let i=0;i<m.w;i++)visit(cells[at-side+i]);
  for(let i=0;i<m.h;i++)visit(cells[at+side*i-1]);
  order.push(lot);
 }
 // IDs in cells refer to insertion order.
 const ids=lots.map((_,i)=>i+1);
 const depth=({x,y,m})=>x+y+m.w+m.h-1; // front corner, in half-tile screen units
 ids.sort((a,b)=>depth(lots[a-1])-depth(lots[b-1])||lots[a-1].x-lots[b-1].x||a-b);
 for(const id of ids)visit(id);
 function occupied([a,b,c,d]){
  for(let y=Math.max(0,Math.floor(b+.5));y<=Math.min(119,Math.floor(d+.5));y++)
   for(let x=Math.max(0,Math.floor(a+.5));x<=Math.min(119,Math.floor(c+.5));x++)
    if(cells[y*side+x])return true;
  return false;
 }
 return {order,occupied,cells};
}
