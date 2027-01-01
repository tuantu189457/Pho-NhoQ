// Run from repository root. Assemble the same in-memory game as the browser.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=path=>fs.readFileSync(path,'utf8');
const source=read('perf-lab-webgl-v2.html').split('<script>')[1].split('(async()=>{const status')[0];
const pairs=JSON.parse(read('perf-lab-v18.html').match(/const pairs=(.*);\r?\n/)[1]);
const runtime=read('index.html');
const build=vm.runInNewContext(source+'\n'+read('lab22.js')+'\n(raw,pairs,url)=>upgrade22(patchV2(raw,pairs,url),url)',{URL,URLSearchParams,location:{href:'http://localhost/'}});
for(let i=-1;i<=4;i++){
 const arm=i<0?'A':'C',stage=i<0?'Canvas':'P'+i;
 const url=new URL('http://localhost/?auto=1&world=120&stress=1&houses=934&quick=1&sample=1&arm='+arm+'&stage='+Math.max(i,0));
 const out=build(runtime,pairs,url);
 let count=0;
 for(const m of out.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)){
  if(m[1].trim()){new vm.Script(m[1]);count++}
 }
 assert(count>0);
 assert(out.includes("stage:'"+stage+"'"));
 assert.equal(out.includes('function inner22_resident(h,t)'),i>=2);
 assert.equal(out.includes('const sortPool='),i>=3);
 assert.equal(out.includes('v2.prepare()'),i===4);
 assert(out.includes('edit22(r.name'));
 console.log(stage,'OK',count,'inline scripts');
}
