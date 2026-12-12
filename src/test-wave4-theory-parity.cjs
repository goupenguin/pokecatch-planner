const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const here=__dirname, base=path.join(here,'..','work-042-worker-isolated');
const data={};for(const n of ['species','ug','boss','xp','taste','evo','live'])data[n]=JSON.parse(fs.readFileSync(path.join(here,'data',n+'.json')));
const raw=JSON.parse(fs.readFileSync(path.join(here,'..','save','save-real.json')));
function load(dir){const c={console,Date:class extends Date{static now(){return 1000}}};c.self=c;vm.createContext(c);for(const f of ['core.js','calc.js','compute.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),c,{filename:dir+'/'+f});c.PCJ.setData(structuredClone(data));return c}
const before=load(base),after=load(here);const ids=Object.keys(data.species.sp).map(Number), save=after.PCP.slim(raw);
for(const bid of data.boss.bosses.slice(0,3)){const job={k:'theo',scope:'boss',bid:+bid,size:6,rule:{},ids};const a=before.PCJ.run(job,structuredClone(save),'w4-test'),b=after.PCJ.run(job,structuredClone(save),'w4-test');assert.strictEqual(JSON.stringify(b),JSON.stringify(a),'boss '+bid);console.log('boss '+bid+' identical: '+JSON.stringify({ids:b.ids,win:b.win,dealt:b.dealt}));}
