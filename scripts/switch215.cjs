const fs=require('fs'),js=fs.readFileSync('src/farm150.js','utf8');
const readTable=k=>JSON.parse(js.split('const '+k+'=')[1].split(';')[0]);
const maps=[...readTable('fixed'),...readTable('daily')];
const pool=[...new Set(readTable('trials163').map(r=>r[3]))];
const code=fs.readFileSync('src/benchmark-farm150.cjs','utf8').split("if(process.argv[2]==='test')")[0];
const replay=new Function('require',code+';return (sw,...args)=>{base.autoSwitch=sw;return run(...args)}')(require);
for(let [i,m] of maps.entries())if(i%8===+process.argv[2]){
 for(let id of pool)for(let sw of [false,true]){
 let r=replay(sw,m.ch,id,m.h,+process.argv[3],false,m.day||0,500);
 if(m.day!=null&&r.type!==m.type)throw Error(r.type+' '+m.type)
 console.log(JSON.stringify({...r,sw,map:m.map,old:m.id}));
 }
}
