const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const here=__dirname,root=path.dirname(here),data=Object.fromEntries(['species','ug','boss','xp','taste','evo','live'].map(n=>[n,JSON.parse(fs.readFileSync(path.join(here,'data',n+'.json')))]));
const raw=JSON.parse(fs.readFileSync(path.join(root,'save','save-real.json')));
function context(){const c={console,atob};c.self=c;vm.createContext(c);for(const f of ['core.js','calc.js','compute.js'])vm.runInContext(fs.readFileSync(path.join(here,f),'utf8'),c,{filename:f});c.PCJ.setData(structuredClone(data));return c}
function workerSnap(s){return {mons:s.mons.map(m=>({u:m.u,i:m.i,l:m.l,r:m.r,s:!!m.s,c:m.c,o:m.o,x:m.x||0,taste:m.taste||null,fav:m.fav?1:0,w:m.w||'box'})),dexShiny:s.dexShiny||[],dexCaught:s.dexCaught||[],elite:s.elite||null,under:s.under,team:s.team,buddy:s.buddy,mega:s.mega}}
const page=context(),worker=context(),s=page.PCP.slim(raw),ws=workerSnap(s),sh=page.PCC.shinyCtx(s),wsh=worker.PCC.shinyCtx(ws);
assert.strictEqual(JSON.stringify(sh.reg),JSON.stringify(wsh.reg),'worker preserves all shiny bonus context');
let ug=0,boss=0;
for(const b of page.PCC.ugBiomes()){const pool=page.PCC.ugPool(b,s.mons,sh,3);if(pool.length<3)continue;const ids=pool.map(m=>m.u),job={k:'cur',theme:b,uids:ids};const expected=page.PCC.ugDepth(b,pool,sh)||0;const actual=worker.PCJ.run(job,ws,'wave7');assert.strictEqual(actual.d,expected,b);ug++}
for(const bid of [144,145,146,150,151,243]){const ids=s.eventTeams['zone:'+bid];if(!ids||!ids.length)continue;const team=ids.map(u=>s.mons.find(m=>String(m.u)===String(u)&&(!m.w||m.w==='box'))).filter(Boolean);if(team.length!==ids.length)continue;page.PCC.setTiers(s);const expected=page.PCC.bossWin(bid,team,sh,400);const actual=worker.PCJ.run({k:'bossCur',bid,uids:ids},ws,'wave7');assert.strictEqual(JSON.stringify(actual),JSON.stringify(expected),'boss '+bid);boss++}
assert(ug>0&&boss>0);console.log(JSON.stringify({ugComparisons:ug,bossComparisons:boss,shinyRegionContext:'identical',fixture:'real save; current teams selected offline'}));
