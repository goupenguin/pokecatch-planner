const assert=require('assert'),fs=require('fs'),path=require('path');global.self=global;
require('./core.js');require('./calc.js');require('./cf.js');
const read=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'data',n+'.json'),'utf8'));
const D=Object.fromEntries(['bloc','moves','farm','story','wild','rewards','species','ug','boss','xp','taste','evo','live','bloc','moves'].map(n=>[n,read(n)]));
PCC.setData(D);PCF.set(D.bloc,D.moves,D.species,D.evo);
const snap=PCP.slim(JSON.parse(fs.readFileSync(path.join(__dirname,'../save/save-real.json'),'utf8'))),sh=PCC.shinyCtx(snap),bonus=m=>sh.bonus(m)||0;
const box=snap.mons.filter(m=>(!m.w||m.w==='box')&&D.bloc.sp[m.i]&&D.moves.learn[m.i]);
let team=[];for(const m of box)if(team.length<6&&PCF.legal([...team,m]))team.push(m);assert.equal(team.length,6);
for(const type of PCF.TYPES){const r=PCF.evalTeam(team,type,bonus,{days:['2026-12-10'],cap:120});assert(Number.isFinite(r.avg)&&r.avg>=0);}
const m=team[0],foe=PCF.foes('2026-12-10',85,'grass',721)[0];const low=PCF._duel({...m,l:30,r:0},bonus,foe,85),high=PCF._duel({...m,l:100,r:5},bonus,foe,85);assert.notDeepStrictEqual(low,high,'改变能力后不能沿用旧对战缓存');
console.log('真实存档糖果工厂：18 属性模拟均可运行；升阶和等级变化会刷新对战缓存');
