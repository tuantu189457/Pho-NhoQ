import {validBox,unionBox,chunkKeys} from "./graph.js";

function collectDirty(graph,{edgeIds=[],nodeIds=[],bounds=[],buildings=[],queryFaces=null}={}){
 const edges=new Set(),nodes=new Set(),roadChunks=new Set(),shadowChunks=new Set(),packetChunks=new Set(),faceIds=new Set(),faceBounds=[],affectedBounds=[];
 const addChunks=(set,b)=>{for(const k of chunkKeys(b,graph.chunkSize))set.add(k)};
 const roadBox=b=>{validBox(b);affectedBounds.push(b.slice());faceBounds.push(b.slice());addChunks(roadChunks,b);addChunks(packetChunks,b)};
 for(const b of bounds){roadBox(b);for(const e of graph.getEdgesInBounds(b))edges.add(e.id);for(const n of graph.getNodesInBounds(b))nodes.add(n.id)}
 for(const id of edgeIds)if(graph.getEdge(id))edges.add(id);
 for(const id of nodeIds)if(graph.getNode(id))nodes.add(id);
 for(const id of edges){const e=graph.getEdge(id);nodes.add(e.from);nodes.add(e.to)}
 // Exactly one incident seam ring, plus explicit dual/median runs.
 for(const id of [...nodes])for(const e of graph.getNode(id).edgeIds)edges.add(e);
 const runIds=new Set();for(const id of edges){const e=graph.getEdge(id);if(e.profile.runId!=null)runIds.add(e.profile.runId)}
 for(const run of runIds)for(const e of graph.getRunEdges(run))edges.add(e.id);
 for(const id of edges){const e=graph.getEdge(id);nodes.add(e.from);nodes.add(e.to);roadBox(e.bounds)}
 for(const id of nodes){const n=graph.getNode(id);roadBox([n.x-.25,n.y-.25,n.x+.25,n.y+.25])}
 for(const building of buildings)for(const side of [building.before,building.after])if(side){
  const footprint=validBox(side.footprint),shadow=validBox(side.shadowBounds);
  addChunks(packetChunks,footprint);addChunks(shadowChunks,unionBox(footprint,shadow));faceBounds.push(footprint.slice());affectedBounds.push(footprint.slice(),shadow.slice());
 }
 if(queryFaces)for(const b of faceBounds)for(const id of queryFaces(b))faceIds.add(id);
 const sorted=s=>[...s].sort();
 return {edgeIds:sorted(edges),nodeIds:sorted(nodes),runIds:sorted(runIds),roadChunks:sorted(roadChunks),shadowChunks:sorted(shadowChunks),packetChunks:sorted(packetChunks),chunkIds:sorted(new Set([...roadChunks,...shadowChunks,...packetChunks])),faceIds:sorted(faceIds),faceResolution:queryFaces?"provided":"unresolved",bounds:affectedBounds};
}

function mergeDirty(a,b){const r={};for(const k of ["edgeIds","nodeIds","runIds","roadChunks","shadowChunks","packetChunks","chunkIds","faceIds"])r[k]=[...new Set([...a[k],...b[k]])].sort();r.bounds=[...a.bounds,...b.bounds];r.faceResolution=a.faceResolution==="provided"&&b.faceResolution==="provided"?"provided":"unresolved";return r}

function removeRoadSelection(graph,{edgeIds=[],nodeIds=[],bounds=[],queryFaces=null}={}){
 const deleteNodes=new Set(nodeIds.filter(id=>graph.getNode(id))),deleteEdges=new Set(edgeIds.filter(id=>graph.getEdge(id)));
 for(const b of bounds)for(const n of graph.getNodesInBounds(b))deleteNodes.add(n.id);
 for(const id of deleteNodes)for(const e of graph.getNode(id).edgeIds)deleteEdges.add(e);
 // Capture old coverage before the mutation. No second seam-ring expansion.
 const dirty=collectDirty(graph,{edgeIds:[...deleteEdges],nodeIds:[...deleteNodes],queryFaces});
 for(const id of deleteEdges)graph.removeEdge(id);for(const id of deleteNodes)graph.removeNode(id);
 return {...dirty,removedEdgeIds:[...deleteEdges].sort(),removedNodeIds:[...deleteNodes].sort()};
}

export {collectDirty,mergeDirty,removeRoadSelection};
