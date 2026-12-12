const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const here=__dirname, base=path.join(here,'..','work-042-worker-isolated');
const data={};for(const n of ['species','ug','boss','xp','taste','evo','live','guides','dex','mega'])data[n]=JSON.parse(fs.readFileSync(path.join(here,'data',n+'.json')));
const raw=JSON.parse(fs.readFileSync(path.join(here,'..','save','save-real.json')));
function load(dir){const c={console,Date:class extends Date{static now(){return 1000}}};c.self=c;vm.createContext(c);for(const f of ['core.js','calc.js','compute.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),c,{filename:dir+'/'+f});c.PCJ.setData(structuredClone(data));return c}
const before=load(base),after=load(here);const app=fs.readFileSync(path.join(here,'app.js'),'utf8');const code=app.slice(app.indexOf('const FOSSIL_IDS='),app.indexOf('function whereShort'));
const ids=vm.runInNewContext(`const D=data; function bestWild(id){const lc=(D.dex.loc&&D.dex.loc[id])||[];if(!lc.length)return null;return lc.slice().sort((a,b)=>b[1]-a[1])[0]} const ROAM={243:1,244:1,245:1,380:1,381:1,641:1,642:1}; ${code};theoIds()`,{data});
const save=after.PCP.slim(raw);
const jobs=after.PCJ.bossJobs(data.guides);let count=0;
for(const j of jobs){const job={k:'theo',scope:'boss',bid:j.bid,size:j.size,rule:j.rule,elite:j.elite||0,ids};const a=before.PCJ.run(job,structuredClone(save),'w4-test'),b=after.PCJ.run(job,structuredClone(save),'w4-test');assert.strictEqual(JSON.stringify(b),JSON.stringify(a),'boss '+j.bid+' elite '+j.elite);count++;}
console.log('Theoretical boss page jobs identical: '+count+'; actual obtainable IDs: '+ids.length);
