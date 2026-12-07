import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const exe=process.env.STARHERMIT || '/home/albert/sh/runtime/1.58.0/starhermit-1.58.0-linux-x86_64/starhermit';
const {files}=JSON.parse(readFileSync('starhermit-files.json','utf8'));
for(const [path,{sha256}] of Object.entries(files)){
 if(createHash('sha256').update(readFileSync(path)).digest('hex')!==sha256)throw new Error(`Repackage: ${path} changed`);
}
execFileSync(exe,['check','.','--quiet'],{stdio:'inherit',timeout:60000});
for(const [quality,script] of [['balanced','desktop'],['low','mobile'],['balanced','notebook'],['low','notebook-mobile'],['low','heater-phone'],['low','launch-tablet'],['low','progression'],['low','ecology'],['low','ecology-mobile'],['low','ecology-small'],['low','expansions'],['high','remaster'],['ultra','graphics']]){
 execFileSync(exe,['.','--render-check','--guest','--quality',quality,'--script',`tests/native/${script}.play`],{stdio:'inherit',timeout:900000}); // software rendering (llvmpipe) takes minutes per script
 console.log(`PASS ${quality}: ${script}`);
}
