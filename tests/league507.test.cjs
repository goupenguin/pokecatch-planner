'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const old=process.argv.includes('--old'),real=process.argv.includes('--real');
const read=name=>old?execFileSync('git',['show','0b14667:chrome/'+name],{encoding:'utf8',maxBuffer:10000000}):fs.readFileSync('chrome/'+name,'utf8');
global.self=global;require('../chrome/core.js');
const data=Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves','ug','rewards','story'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
const gyms=data.story.chapters.filter(c=>c.league&&c.reg==='kanto').flatMap(c=>c.gyms);
let probe=true,check=new Map(),full=new Map();
global.league507=(units,n)=>{
 const sig=JSON.stringify(units.map(u=>u.u));
 const g=units.filter(u=>String(u.u).startsWith('guest'));
 assert(g.length<=1);assert.equal(units.length,6);
 if(n===1000)full.set(sig,(full.get(sig)||0)+1);
 if(n===64&&g.length)check.set(g[0].u,(check.get(g[0].u)||0)+1);
 if(!probe)return null;
 const win=g[0]?.u==='guest-late'?.95:g.length?.3:.4;
 return {win,hpMargin:0,turns:2,n};
};
const marker='const z=storyWinUnits(units,r.enemies,n,-1,r.cache,r.opt)';
const src=read('calc.js');assert(src.includes(marker));
vm.runInThisContext(src.replace(marker,'const z=globalThis.league507(units,n)||storyWinUnits(units,r.enemies,n,-1,r.cache,r.opt)'),{filename:'calc.js'});
require('../chrome/compute.js');PCJ.setData(data);
const ids=Object.keys(data.bloc.sp).map(Number).filter(i=>i<700&&i>15&&data.species.sp[i]&&!PCC.isLegend(i)&&!PCC.isMegaForm(i));
const mon=(i,j)=>({u:'home'+j,i,l:100,r:5,s:0,w:'box'});
const own=ids.slice(0,220).map(mon),guest=(i,u,l=78)=>({...mon(i),u,l,r:1,s:1,borrowed:true,w:undefined});
const offers=ids.slice(10,120).map((i,j)=>guest(i,'guest'+j));
offers.push(guest(offers[0].i,'guest-late',1),guest(offers[0].i,'guest-copy'));
const saved=[offers[3].u,...own.slice(0,5).map(m=>m.u)];
const s={mons:own,seed:{id:507,since:1},team:[],eventTeams:{'league:kanto':saved},bossNight:true,autoSwitch:true,story:{unlocked:100},dexShiny:[],dexCaught:[]};
const snap=JSON.stringify([s,offers]);
function go(s,all){check.clear();full.clear();const t0=performance.now();const r=PCC.league89(s,gyms,2,'kanto',all);
 const elapsed=performance.now()-t0;
 console.log(JSON.stringify({old,elapsed:Math.round(elapsed),checked:r.checked,screened:check.size,full:full.size,maxFullRows:Math.max(...full.values()),win:r.win,prev:r.prev,team:r.team}));
 return r;
}
if(real)probe=false;
const r=go(s,offers);
if(!old){
 assert.equal(check.size,111);assert.equal(check.has('guest-late'),true);
 assert.equal(full.get(JSON.stringify(saved)),gyms.length);assert.equal(Math.max(...full.values()),gyms.length);
 if(!real){assert(r.team.includes('guest-late'));assert.equal(r.win,gyms.reduce(x=>x*.95,1));}
 assert(JSON.stringify([s,offers])===snap);
 const short={...s,mons:own.slice(0,5),eventTeams:{}};
 const t=go(short,[guest(own[0].i,'guest-conflict'),guest(9,'guest-late')]);assert(t.team.includes('guest-late'));assert(!check.has('guest-conflict'));
 const illegal={...s,eventTeams:{'league:kanto':['guest0','guest1',...saved.slice(2)]}};
 if(!real)assert.equal(go(illegal,offers.slice(0,3)).prev,null);
}
