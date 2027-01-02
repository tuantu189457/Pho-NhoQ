import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
for(const name of ['tests','construction-tests','transaction-tests','locality-tests','arena-lifetime-tests','sidewalk-tests','streetLights-tests','city-tests','landscape-tests','roads-tests','editor-tests']){
 execFileSync(process.execPath,[fileURLToPath(new URL(name+'.js',import.meta.url))],{stdio:'inherit'});
 console.log('PASS',name)
}
