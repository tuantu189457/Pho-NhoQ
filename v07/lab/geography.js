// riverPlan448 and the High scenic backdrop, in world tiles.
export const river=y=>41.75+2.2*Math.sin(.24*y)+1.1*Math.cos(.11*y);
export const lakes=[[52,58,2.32,2.15],[28,22,2.1,2.25],[76,88,2.35,2.25],[113,98,4.8,2.6]];
export const rnd=(i,j=0)=>{const z=Math.sin(i*127.1+j*311.7+455.23)*43758.5453;return z-Math.floor(z)};
export function wet(x,y,pad=0){
 if(Math.abs(x-river(y))<1.15+1.2*pad)return true;
 for(const [a,b,w,h] of lakes)if(((x-a)/(w+pad))**2+((y-b)/(h+pad))**2<1)return true;
 return false;
}
export const edge=(x,y)=>Math.max(-.5-x,x-119.5,-.5-y,y-119.5,0);
export function smooth(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
export const peaks=[[113,34,4,4,9],[115,36,4,4,13],[112,38,4,3,6]];
export function ridge(x,y,hills){
 let h=0;
 for(const p of hills){
  const u=(x-p[0])/p[2],v=(y-p[1])/p[3],z=u*u+v*v;
  if(z<1)h=Math.max(h,p[4]*(1-z)*(1-z));
 }
 return h;
}
export function scenicHeight(){
 const hills=[];
 for(let side=0;side<4;side++)for(let i=0;i<17;i++){
  const k=side*100+i,t=(i-.5)*8,d=8+rnd(k,2)*9;
  const x=side===0?-.5-d:side===2?119.5+d:t,y=side===1?-.5-d:side===3?119.5+d:t;
  hills.push([x,y,6+rnd(k,3)*9,7+rnd(k,4)*10,(side<2?5.5:2.7)+rnd(k,5)*(side<2?9:4)]);
  if(side<2)hills.push([x-(side===0?10:0),y-(side===1?10:0),11+rnd(k,6)*8,10+rnd(k,7)*9,10+rnd(k,8)*11]);
 }
 return (x,y)=>{
  const d=edge(x,y);if(d<.25)return 0;
  return ridge(x,y,hills)*smooth((d-.25)/5)*smooth((Math.abs(x-river(y))-2.4)/5)*(.94+.06*Math.sin(x*.7+y*.51));
 };
}
export const lift=y=>.48+.24*((y-1)/6%3);
export function dryBounds([a,b,c,d]){
 for(let y=b;y<=d+.25;y+=.25){
  const v=Math.min(y,d),u=river(v);
  if(c>u-1.25&&a<u+1.25)return false;
  for(const [x,h,w,r] of lakes)if(((Math.max(a,Math.min(c,x))-x)/w)**2+((v-h)/r)**2<=1)return false;
  for(const [x,h,w,r] of peaks)if(((Math.max(a,Math.min(c,x))-x)/w)**2+((v-h)/r)**2<=1)return false;
 }
 return true;
}
