import {line} from './construction.js';
import {check} from './graph.js';
import {sampleEdge} from './meshBuilder.js';
export function interchange(core,apply,x=109,y=66){
 const initial=core.history.length,g=core.graph,joins=[];
 const put=(shape,p,chain=false)=>apply(core.commit(core.draft(shape,p,{chain})));
 try{
  for(const h of [0,1]){
   core.endChain();
   const pos=t=>h?[x,y+t]:[x+t,y];
   for(const [a,b] of [[-9,0],[0,9]])put({...line(pos(a),pos(b)),levels:[h,h]},'2+2',true)
  }
  core.endChain();
  for(let i=0;i<4;i++){
   const turn=([a,b])=>{for(let j=0;j<i;j++)[a,b]=[-b,a];return [x+a,y+b]};
   put({...line(turn([-5.8,-.8]),turn([-.8,-5.8])),mode:'link'},'2');
   const edge=g.getEdge(core.history.at(-1).edges.at(-1)),rows=sampleEdge(g,edge);
   for(const [k,r] of [[0,rows[0]],[1,rows.at(-1)]]){
    const n=g.getNode(k?edge.to:edge.from),main=n.edgeIds.map(id=>g.getEdge(id)).find(e=>e.profile.flare?.auxiliary);
    const t=sampleEdge(g,main).at(k?0:-1);
    const gap=Math.abs(Math.hypot(r.x-t.x,r.y-t.y)+edge.profile.halfWidth-t.section.width);
    const angle=Math.abs(Math.atan2(r.tx*t.ty-r.ty*t.tx,r.tx*t.tx+r.ty*t.ty));
    check(gap<1e-5&&angle<1e-6&&r.z===t.z,'Sai khớp đầu nối');
    joins.push({gap,angle,z:r.z})
   }
  }
  return joins
 }catch(e){while(core.history.length>initial)apply(core.undo());throw e}
}
