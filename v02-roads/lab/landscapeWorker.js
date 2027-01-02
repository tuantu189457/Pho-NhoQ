import {landMeshes,vegetation} from './landscapeMesh.js';
// The original pure layout function shares a namespace with Canvas methods.
// Only layout executes here. No DOM or bitmap is created by this worker.
globalThis.window=globalThis;
await import('../../js/landscape433.js');
const terrain=landMeshes();
self.postMessage({terrain},[terrain.mountains.v.buffer,terrain.water.v.buffer,terrain.bridges.v.buffer]);
self.onmessage=({data})=>self.postMessage({plants:vegetation(data,natural433.layout)});
