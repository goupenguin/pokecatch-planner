'use strict';
// Offline synthetic replay. A shard emits JSON lines to stdout. No imported
// account, network input or downloaded build can be selected by the CLI.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const shard=Number(process.argv[2]),count=Number(process.argv[3]);
assert(Number.isInteger(shard)&&shard>=0&&Number.isInteger(count)&&count>shard&&count<=56);
for(const [file,hash] of Object.entries({
 'giant':'e528524575b63f62018a4136cfb6b53623a5b95810fde5dc1a7a4de55a93b4ed',
 'giant-worker':'ec3df2fbbbd51cb8d319b3201a9264c6e301ccc3d0d1c3724bef3648804aa7a0',
 'giant-engine':'85ed3242c2154c54fe0331d91b8829c905257379ae64460c026aafc9aa8a939f'
}))assert.equal(crypto.createHash('sha256').update(fs.readFileSync('chrome/'+file+'.js')).digest('hex'),hash);
const js=fs.readFileSync('src/farm150.js','utf8');
const read=k=>JSON.parse(js.split('const '+k+'=')[1].split(';')[0]);
const maps=[...read('fixed'),...read('daily')],ids=[...new Set(read('trials163').map(x=>x[3]))];
assert.equal(maps.length,56);assert.equal(ids.length,13);
const prefix=fs.readFileSync('src/benchmark-farm150.cjs','utf8').split("if(process.argv[2]==='test')")[0];
const run=new Function('require',prefix+';return (sw,...args)=>{base.autoSwitch=sw===1;return run(...args,sw===2)}')(require);
const modes=process.argv[4]==='all'?[0,1,2]:[2];
for(let i=shard;i<maps.length;i+=count){
 const m=maps[i];
 for(const id of ids)for(const sw of modes){
   const r=run(sw,m.ch,id,m.h,32,false,m.day||0,500);
   if(m.day!=null)assert.equal(r.type,m.type);
   console.log(JSON.stringify({i,sw,...r}));
 }
}
