function check(ok,message){if(!ok)throw Error(message)}

function clone(v){return JSON.parse(JSON.stringify(v))}

function freeze(v){if(v&&typeof v==="object"){Object.values(v).forEach(freeze);Object.freeze(v)}return v}

function validBox(b){check(Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[0]<=b[2]&&b[1]<=b[3],"Invalid bounds");return b}

function unionBox(a,b){return [Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]}

function intersects(a,b){return a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1]}

function chunkKeys(b,size){validBox(b);check(Number.isInteger(size)&&size>0,"Invalid chunk size");const keys=[];for(let y=Math.floor(b[1]/size);y<=Math.floor(b[3]/size);y++)for(let x=Math.floor(b[0]/size);x<=Math.floor(b[2]/size);x++)keys.push(`${x}:${y}`);return keys}

function point(p){return Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)}

function edgeBounds(e,a,b){
 const p=[a.x,a.y],q=[b.x,b.y],g=e.geometry||{},ps=[p,q];
 if(e.kind==="cubic"){check(g.controls?.length===2&&g.controls.every(point),"Invalid cubic");ps.push(...g.controls)}
 if(e.kind==="arc"){
  check(point(g.center)&&Number.isFinite(g.sweep)&&Math.abs(g.sweep)>1e-8&&Math.abs(g.sweep)<=2*Math.PI,"Invalid arc");
  const dx=p[0]-g.center[0],dy=p[1]-g.center[1],r=Math.hypot(dx,dy),c=Math.cos(g.sweep),s=Math.sin(g.sweep);
  check(r>0&&Math.hypot(g.center[0]+dx*c-dy*s-q[0],g.center[1]+dx*s+dy*c-q[1])<1e-6*Math.max(1,r),"Arc endpoint mismatch");
  const t0=Math.atan2(dy,dx),tau=2*Math.PI,mod=t=>(t%tau+tau)%tau;
  for(const t of [0,Math.PI/2,Math.PI,Math.PI*1.5])if((g.sweep>0?mod(t-t0):mod(t0-t))<=Math.abs(g.sweep)+1e-10)ps.push([g.center[0]+r*Math.cos(t),g.center[1]+r*Math.sin(t)]);
 }
 const w=e.profile.halfWidth+e.profile.joinMargin;
 return validBox([Math.min(...ps.map(p=>p[0]))-w,Math.min(...ps.map(p=>p[1]))-w,Math.max(...ps.map(p=>p[0]))+w,Math.max(...ps.map(p=>p[1]))+w]);
}

class RoadGraph{
 #nodes=new Map();#edges=new Map();#adj=new Map();#edgeChunks=new Map();#nodeChunks=new Map();#runs=new Map();
 constructor({chunkSize=8}={}){check(Number.isInteger(chunkSize)&&chunkSize>0,"Invalid chunk size");Object.defineProperty(this,"chunkSize",{value:chunkSize,enumerable:true})}
 edgeChunkKeys(){return [...this.#edgeChunks.keys()].sort()}
 get nodeCount(){return this.#nodes.size}get edgeCount(){return this.#edges.size}
 #index(map,key,id){let s=map.get(key);if(!s)map.set(key,s=new Set());s.add(id)}
 #unindex(map,key,id){const s=map.get(key);if(s){s.delete(id);if(!s.size)map.delete(key)}}
 addNode(input){check(input&&typeof input.id==="string"&&input.id.length&&Number.isFinite(input.x)&&Number.isFinite(input.y)&&Number.isFinite(input.z??0)&&!this.#nodes.has(input.id),"Invalid/duplicate node");const n=freeze({...clone(input),z:input.z??0,revision:0});this.#nodes.set(n.id,n);this.#adj.set(n.id,new Set());this.#index(this.#nodeChunks,chunkKeys([n.x,n.y,n.x,n.y],this.chunkSize)[0],n.id);return this.getNode(n.id)}
 getNode(id){const n=this.#nodes.get(id);return n?freeze({...n,edgeIds:[...this.#adj.get(id)]}):null}
 getEdge(id){return this.#edges.get(id)||null}
 #prepare(input,revision){check(input&&typeof input.id==="string"&&input.id.length&&["line","arc","cubic"].includes(input.kind),"Invalid edge");const a=this.#nodes.get(input.from),b=this.#nodes.get(input.to);check(a&&b&&a.id!==b.id,"Invalid endpoints");const profile={halfWidth:.5,joinMargin:.25,...clone(input.profile||{})};check(Number.isFinite(profile.halfWidth)&&profile.halfWidth>0&&Number.isFinite(profile.joinMargin)&&profile.joinMargin>=0,"Invalid profile");check(profile.runId==null||(typeof profile.runId==="string"&&["dualRoad","medianRail"].includes(profile.runKind)),"Invalid run");const e={...clone(input),profile,revision};e.bounds=edgeBounds(e,a,b);return freeze(e)}
 #attach(e){this.#edges.set(e.id,e);this.#adj.get(e.from).add(e.id);this.#adj.get(e.to).add(e.id);for(const c of chunkKeys(e.bounds,this.chunkSize))this.#index(this.#edgeChunks,c,e.id);if(e.profile.runId!=null)this.#index(this.#runs,e.profile.runId,e.id)}
 #detach(e){this.#edges.delete(e.id);this.#adj.get(e.from).delete(e.id);this.#adj.get(e.to).delete(e.id);for(const c of chunkKeys(e.bounds,this.chunkSize))this.#unindex(this.#edgeChunks,c,e.id);if(e.profile.runId!=null)this.#unindex(this.#runs,e.profile.runId,e.id)}
 addEdge(input){check(!this.#edges.has(input?.id),"Duplicate edge");const e=this.#prepare(input,0);this.#attach(e);return e}
 updateEdge(id,changes){const old=this.getEdge(id);check(old,"Unknown edge");const e=this.#prepare({...old,...changes,id,profile:{...old.profile,...changes.profile}},old.revision+1);this.#detach(old);this.#attach(e);return e}
 removeEdge(id){const e=this.getEdge(id);if(e)this.#detach(e);return e}
 removeNode(id){const n=this.getNode(id);if(!n)return null;for(const e of n.edgeIds)this.removeEdge(e);this.#nodes.delete(id);this.#adj.delete(id);this.#unindex(this.#nodeChunks,chunkKeys([n.x,n.y,n.x,n.y],this.chunkSize)[0],id);return n}
 getRunEdges(id){return [...(this.#runs.get(id)||[])].map(e=>this.getEdge(e))}
 getEdgesInBounds(b){const found=new Set();for(const c of chunkKeys(b,this.chunkSize))for(const id of this.#edgeChunks.get(c)||[])found.add(id);return [...found].map(id=>this.getEdge(id)).filter(e=>intersects(e.bounds,b))}
 getNodesInBounds(b){const found=new Set();for(const c of chunkKeys(b,this.chunkSize))for(const id of this.#nodeChunks.get(c)||[])found.add(id);return [...found].map(id=>this.getNode(id)).filter(n=>n.x>=b[0]&&n.x<=b[2]&&n.y>=b[1]&&n.y<=b[3])}
 snapshot(){return {schema:1,chunkSize:this.chunkSize,nodes:[...this.#nodes.values()].map(clone),edges:[...this.#edges.values()].map(clone)}}
 static fromSnapshot(s){check(s?.schema===1,"Unsupported schema");const g=new RoadGraph({chunkSize:s.chunkSize});for(const n of s.nodes){g.addNode(n);check(Number.isInteger(n.revision)&&n.revision>=0,"Invalid node revision");g.#nodes.set(n.id,freeze(clone(n)))}for(const e of s.edges){check(!g.#edges.has(e.id)&&Number.isInteger(e.revision)&&e.revision>=0,"Invalid edge revision");g.#attach(g.#prepare(e,e.revision))}return g}
}

export {RoadGraph,check,validBox,unionBox,intersects,chunkKeys};
