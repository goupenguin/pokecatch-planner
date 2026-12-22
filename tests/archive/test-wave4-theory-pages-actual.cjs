const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const here=__dirname, base=path.join(here,'..','baseline-2.0.26');
const data={};for(const n of ['bloc','moves','farm','story','wild','rewards','species','ug','boss','xp','taste','evo','live','guides','dex','mega'])data[n]=JSON.parse(fs.readFileSync(path.join(here,'data',n+'.json')));
const raw=JSON.parse(fs.readFileSync(path.join(here,'..','save','save-real.json')));
function load(dir){const c={console,Date:class extends Date{static now(){return 1000}}};c.self=c;vm.createContext(c);
 // Resolve hot intrinsics once per sandbox, using each realm's own bindings.
 vm.runInContext('const {Math,Number,Array,Object,Map,Set,JSON,String,Uint8Array,Int32Array,Float64Array}=globalThis;',c);
 for(const f of ['core.js','calc.js','compute.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),c,{filename:dir+'/'+f});c.PCJ.setData(structuredClone(data));return c}
const before=load(base),after=load(here);const app=fs.readFileSync(path.join(here,'app.js'),'utf8');const code=app.slice(app.indexOf('const FOSSIL_IDS='),app.indexOf('function whereShort'));
const ids=vm.runInNewContext(`const D=data; function bestWild(id){const lc=(D.dex.loc&&D.dex.loc[id])||[];if(!lc.length)return null;return lc.slice().sort((a,b)=>b[1]-a[1])[0]} const ROAM={243:1,244:1,245:1,380:1,381:1,641:1,642:1}; ${code};theoIds()`,{data});
const save=after.PCP.slim(raw);
const jobs=after.PCJ.bossJobs(data.guides);let count=0;
for(const j of shard210(jobs)){const job={k:'theo',scope:'boss',bid:j.bid,size:j.size,rule:j.rule,elite:j.elite||0,ids};const a=before.PCJ.run(job,structuredClone(save),'w4-test'),b=after.PCJ.run(job,structuredClone(save),'w4-test');assert.strictEqual(JSON.stringify(b),JSON.stringify(a),'boss '+j.bid+' elite '+j.elite);count++;}
console.log('Theoretical boss page jobs identical: '+count+'; actual obtainable IDs: '+ids.length);

function shard210(rows){
 const n=Number(process.argv[3]||1),index=Number(process.argv[2]||0);
 assert(Number.isInteger(n)&&n>=1&&Number.isInteger(index)&&index>=0&&index<n);
 const subset=rows.filter((_,i)=>i%n===index);
 assert(subset.length);console.log('coverage',index,n,subset.length,rows.length);
 return subset;
}
