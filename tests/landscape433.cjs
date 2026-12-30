// node tests/landscape433.cjs [optional road ribbon JSON files]
const assert=require('node:assert/strict');
global.window=global;
require('../js/landscape433.js');
require('../js/islands432.js');
const islands=createIslands432(require('../js/clipper.js'));
const {layout,clearance}=natural433;
const iso=(x,y)=>({x:(x-y)*34,y:(x+y)*17});
const size=32,home=[[14,14],[16.4,13.8],[16.7,16.4],[14,16]];
function check(roads){
  const faces=islands.detect(roads,size);
  const blocked=(x,y)=>x===8||y===22;
  const generate=()=>layout(size,roads,faces,[home],blocked,iso).plants;
  const plants=generate();
  assert.deepEqual(plants,generate());
  const types=new Set(plants.map(p=>p.species));
  assert.equal(types.size,7);
  assert.ok(plants.filter(p=>['red','gold'].includes(p.species)).length<plants.length*.2);
  for(const [i,p] of plants.entries()){
    const {gx:x,gy:y,radius:r}=p;
    assert.ok(Math.abs(x-8)>=.5+r&&Math.abs(y-22)>=.5+r);
    for(const ring of [...roads,home])assert.ok(clearance(x,y,ring)>r);
    for(const f of faces)assert.ok(clearance(x,y,f.land[0].map(q=>[q.X/1e4,q.Y/1e4]))>r);
    for(let j=0;j<i;j++){
      const q=plants[j];
      assert.ok(Math.hypot(x-q.gx,y-q.gy)>r+q.radius);
    }
  }
  console.log(roads.length,'road polygons,',plants.length,'plants checked');
}
check([]);
check([[[1,2],[2,1],[31,30],[30,31]]]);
for(const file of process.argv.slice(2))check(JSON.parse(require('fs').readFileSync(file)));
