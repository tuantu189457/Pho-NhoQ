import {river,lakes,lift,smooth,rnd,wet,peaks,ridge,scenicHeight,edge} from './geography.js';

// Spatial buckets own static geometry. Pack them in diagonal order for single
// contiguous draw ranges. 3 floats for xyz, four normalized bytes for colour.
function batch(){
 const cells=new Map();
 function tri(a,b,c,col){
  const key=Math.floor(a[0]/8)+':'+Math.floor(a[1]/8);
  let chunk=cells.get(key);
  if(!chunk)cells.set(key,chunk={data:[],min:Infinity,max:-Infinity});
  for(const p of [a,b,c]){
   const y=(p[0]+p[1])*.5-p[2];
   chunk.min=Math.min(y,chunk.min);chunk.max=Math.max(y,chunk.max);
   chunk.data.push(...p,...col);
  }
 }
 function finish(){
  const list=[...cells.values()].sort((a,b)=>a.min-b.min);
  const n=list.reduce((s,c)=>s+c.data.length/7,0);
  const v=new Float32Array(n*4),colors=new Uint8ClampedArray(v.buffer),chunks=[];
  let k=0;
  for(const {data,min,max} of list){
   const first=k;
   for(let j=0;j<data.length;j+=7){
    v[4*k]=data[j];v[4*k+1]=data[j+1];v[4*k+2]=data[j+2];
    for(let i=0;i<4;i++)colors[16*k+12+i]=data[j+3+i];
    k++;
   }
   chunks.push({first,end:k,min,max});
  }
  return {v,chunks};
 }
 return {tri,finish};
}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function landMeshes(){
 const height=scenicHeight(),hills=batch(),water=batch(),bridge=batch(),plants=[];
 // Original buildScenicValley455 outer faces and drawRelief466 stone/snow grading.
 function face(a,b,c,light,inside,r){
  const h=(a[2]+b[2]+c[2])/3;
  if(h<.025)return;
  const z=(inside?12:13)/34;
  const P=[a[0],a[1],a[2]*z],Q=[b[0],b[1],b[2]*z],R=[c[0],c[1],c[2]*z];
  let rgb;
  if(inside){
   const stone=clamp((h-4)/6,0,1),snow=clamp((h-10.6+r)/2.6,0,1),l=clamp(light*8+r*7,-39,33);
   rgb=[152+4*stone+78*snow+l,174-21*stone+82*snow+l,100+60*stone+72*snow+l,255];
  }else{
   const high=smooth(h/13),stone=smooth((h-10)/10)*.52,l=clamp(light*13,-20,22);
   rgb=[153-21*high+28*stone+l,174-24*high+7*stone+l,108+5*high+32*stone+l*.65,255*smooth(h/.8)];
  }
  hills.tri(P,Q,R,rgb);
  if(inside&&h>4){
   const S=P.map((v,i)=>.54*v+.46*Q[i]),T=Q.map((v,i)=>.23*v+.77*R[i]);
   for(const p of [S,T])p[2]+=.001;
   hills.tri(S,Q,T,light>0?[255,242,203,56]:[53,72,93,54]);
  }
 }
 function grid(lo,hi,top,bot,d,inside){
  const at=(x,y)=>[x,y,inside?ridge(x,y,peaks):height(x,y)];
  for(let x=lo;x<hi;x+=d)for(let y=top;y<bot;y+=d){
   const A=at(x,y),B=at(x+d,y),C=at(x+d,y+d),D=at(x,y+d);
   const a=A[2],b=B[2],c=C[2],e=D[2],r=rnd(x,y);
   face(A,B,C,inside?2*b-a-c:(b-a)*.65-(c-b)*.32,inside,r);
   face(A,C,D,inside?a+c-2*e:(c-e)*.65-(e-a)*.32,inside,r);
  }
 }
 grid(-56,176,-56,176,2,false);grid(107,119,29,42,.5,true);
 const spacing=1.65;
 for(let y=-56;y<176;y+=spacing)for(let x=-56;x<176;x+=spacing){
  const i=Math.round(x/spacing),j=Math.round(y/spacing);
  const X=x+(rnd(i,j)-.5)*spacing,Y=y+(rnd(j,i+67)-.5)*spacing;
  if(edge(X,Y)<.45||Math.abs(X-river(Y))<3.3)continue;
  const h=height(X,Y),sy=(X+Y)*17-h*13;
  if(Math.abs(X-Y)*34>5050||sy< -970||sy>5090)continue;
  const forest=.48+.25*Math.sin(X*.32+Math.sin(Y*.27)*1.6)+.2*Math.cos(Y*.39-X*.15)+.12*Math.sin((X+Y)*.72);
  if(rnd(i+211,j)>clamp(forest*.78+(h>1.5?.18:0)-(h>13?.24:0),.09,.87))continue;
  const t=rnd(i+31,j+97),species=h>5?(t<.78?'pine':t<.92?'oak':'birch'):t<.20?'shrub':t<.25?'gold':t<.28?'red':t<.57?'oak':t<.75?'birch':t<.85?'aspen':'pine';
  const s=(species==='shrub'?.34:.56)+rnd(i+99,j+23)*(species==='shrub'?.30:.44);
  plants.push({gx:X,gy:Y,s,species,variant:Math.floor(rnd(i+87,j+17)*4),z:h*13/34,outer:true});
 }
 for(let i=0;i<185;i++){
  const x=108+11*rnd(i,897),y=29+12*rnd(i,849),h=ridge(x,y,peaks);
  if(h>.38&&h<7.8)plants.push({gx:x,gy:y,s:.18+rnd(i,8)*.16,species:'pine',variant:i%4,z:h*12/34});
 }
 // Nested bank strips, with the seven actual paintRiver448 colours.
 const bands=[-1.10,-1.07,-1,-.96,-.915,-.84,-.76,.76,.84,.915,.96,1,1.07,1.10];
 const palette=[[169,164,134,255],[216,198,160,255],[213,194,155,255],[198,198,165,255],[171,199,188,255],[131,174,180,255],[132,179,184,255]];
 const quad=(set,a,b,c,d,col)=>{set.tri(a,b,c,col);set.tri(a,c,d,col)};
 const ripple=(x,y)=>quad(water,[x,y,.002],[x+.09,y+.045,.002],[x+.09,y+.06,.002],[x,y+.015,.002],[235,246,236,71]);
 for(let j=-448;j<1408;j++){
  const y=j/8,v=y+.125;
  const row=t=>{const k=Math.hypot(1,.528*Math.cos(t*.24)-.121*Math.sin(t*.11));return bands.map(u=>[river(t)+Math.sign(u)*(1+(Math.abs(u)-1)*k),t,0])};
  const a=row(y),b=row(v);
  for(let i=0;i<13;i++)quad(water,a[i],a[i+1],b[i+1],b[i],palette[Math.min(i,12-i)]);
  if(j%5===0&&rnd(j,3)>.45)ripple(river(y)+(rnd(j,8)-.5)*1.2,y);
 }
 for(const [x,y,w,h] of lakes){
  const at=(j,u)=>{
   const a=Math.PI*j/64,v=1+.028*Math.sin(a*3)+.035*Math.cos(a*5);
   return [x+(w*v+u-1)*Math.cos(a),y+(h*v+u-1)*Math.sin(a),0];
  };
  for(let j=0;j<128;j++){
   for(let i=7;i<13;i++)quad(water,at(j,bands[i]),at(j+1,bands[i]),at(j+1,bands[i+1]),at(j,bands[i+1]),palette[12-i]);
   water.tri([x,y,0],at(j,.76),at(j+1,.76),palette[6]);
   if(j%5===0)ripple(x+(rnd(j,43)-.5)*w,y+(rnd(j,18)-.5)*h);
  }
 }
 for(let y=1;y<=115;y+=6){
  const h=lift(y);
  for(const x of [40.25,43,45.75]){
   quad(bridge,[x-.09,y+.22,0],[x+.09,y+.22,0],[x+.09,y+.22,h],[x-.09,y+.22,h],[154,145,129,255]);
   quad(bridge,[x+.09,y+.22,0],[x+.09,y-.22,0],[x+.09,y-.22,h],[x+.09,y+.22,h],[120,118,107,255]);
  }
  quad(bridge,[40.25,y+.4,h],[45.75,y+.4,h],[45.75,y+.4,h-.12],[40.25,y+.4,h-.12],[137,127,118,255]);
 }
 return {mountains:hills.finish(),water:water.finish(),bridges:bridge.finish(),plants};
}

export function vegetation(cells,layout){
 const roads=[],rect=(x,y,a,b)=>roads.push([[x,y],[a,y],[a,b],[x,b]]);
 for(let x=1;x<=97;x+=6)if(x!==43)rect(x-.4,.6,x+.4,115.4);
 for(let y=1;y<=115;y+=6)rect(.6,y-.4,97.4,y+.4);
 const blocked=(x,y)=>x<0||x>=120||y<0||y>=120||!!cells[y*120+x]||wet(x,y,.48)||ridge(x,y,peaks)>0||
  (Math.abs(Math.hypot(x-105,y-35)-3)<1.4)||(x>=102&&y>=101);
 return layout(120,roads,[],[],blocked,(x,y)=>({x:(x-y)*34,y:(x+y)*17})).plants;
}
