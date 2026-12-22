// Offline only. Rebuild with node src/build-skills98.cjs after combat data changes.
const fs=require('fs'),assert=require('node:assert/strict');
global.self=global;
require('./core');require('./calc');require('./compute');
const data=Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves'].map(n=>[n,require('./data/'+n+'.json')]));
PCC.validateCombat(data);PCJ.setData(data);PCC.setTiers(null);
const engine=fs.readFileSync(__dirname+'/calc.js','utf8');
const statuses=JSON.parse(engine.match(/const ENG_SM=(.*?);/)[1]),keys=JSON.parse(engine.match(/const ENG_SZ=(.*?);/)[1]);
const labels=['鬼火','剧毒','催眠粉','蘑菇孢子','催眠术','唱歌','恶魔之吻','麻痹粉','电磁波','大蛇瞪眼','毒粉','毒瓦斯','奇异之光','超音波','天使之吻'];
const dict=data.moves.mv.map(m=>[m[0],m[6]]).concat(keys.map((k,i)=>[k[0],labels[i]]));
const bosses=PCJ.MEGA_RAID_IDS,rows={};
let fights=0,adjusted=0;
const sh={bonus:()=>.14};
for(const bid of bosses)assert(PCC.setBattleMode(bid,5,true));
for(const [id,sp] of Object.entries(data.species.sp)){
 const sm=statuses[id]||[],moves=data.moves.learn[id].slice(),opts=[];
 for(let j=0;j<sm.length;j+=2){
   const ix=sm[j+1]+data.moves.mv.length;
   moves.push(sm[j],ix);if(!opts.includes(ix))opts.push(ix);
 }
 const m={i:+id,u:'1',r:5,s:true,l:100};
 const score=(off,n,seed)=>{
   const team=[{...m,b:off.map(ix=>dict[ix][0])}];
   let sum=0;
   for(const bid of bosses){
     const res=PCC.bossWin(bid,team,sh,n,{trialSeed:seed+bid});
     assert(res.trial?.n===n&&Number.isFinite(res.dealt),id+' vs '+bid);
     sum+=res.dealt;fights+=n;
   }
   return sum/bosses.length;
 };
 let best=[],base=score([],96,101),high=base;
 for(let mask=1;mask<2**opts.length;mask++){
   const off=opts.filter((_,j)=>mask&(1<<j)),v=score(off,96,101);
   if(v>high){best=off;high=v}
 }
 if(best.length){
   for(const seed of [12051,90231]){
     if(score(best,384,seed)<=score([],384,seed)*1.02){best=[];break}
   }
 }
 if(best.length)adjusted++;
 rows[id]=[sp.n,moves,best];
 if(+id===71)console.log('大食花',best.map(ix=>dict[ix]));
}
const file=__dirname+'/core.js',core=fs.readFileSync(file,'utf8').split('// Generated skills98')[0].trimEnd();
fs.writeFileSync(file,core+'\n// Generated skills98\n;globalThis.PCP.skills98='+JSON.stringify({enabled:require('./skills99.json').enabled,dict,rows})+';\n');
console.log({count:Object.keys(rows).length,adjusted,fights});
