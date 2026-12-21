const fs=require('node:fs'),assert=require('node:assert/strict');
const D={species:require('./data/species.json'),ugUlt:require('./data/ug-ult.json')},PCP_NAMES={biome:{}},BIOME={},esc=String,nm=i=>D.species.sp[i].n;
function load(dir){
 const src=fs.readFileSync(dir+'/app.js','utf8');
 let SNAP;
 return eval(src.slice(src.indexOf('const ugPoolMemo='),src.indexOf('function goalsCard()'))+';s=>{SNAP=s;return ugList301()}');
}
const f=[load(process.argv[2]),load('chrome')];
const snaps=Array.from({length:220},(_,k)=>({mons:Array.from({length:721},(_,i)=>({i:i+1,s:(k+i)%2===0}))}));
for(const run of f)for(let j=0;j<10;j++)run(snaps[j]);
for(const repeat of [1,20]){
 const results=[[],[]];
 for(let i=10;i<210;i+=10)for(const j of i%20?[1,0]:[0,1]){
 const a=snaps.slice(i,i+10).map(x=>({...x}));
 const start=process.cpuUsage();
 for(const s of a)for(let r=0;r<repeat;r++)f[j](s);
 const t=process.cpuUsage(start);results[j].push(t.user+t.system);
 for(const s of a)assert.equal(f[0](s).match(/\d+\/30/)[0],f[1](s).match(/\d+\/30/)[0]);
 }
 console.log('collapsed summary CPU us, 10 saves x',repeat,results.map(r=>r.sort((a,b)=>a-b)[10]));
}
