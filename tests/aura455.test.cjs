'use strict';
// node --test tests/aura455.test.cjs   (synthetic teams, no game startup)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = name => fs.readFileSync(require.resolve('../' + name), 'utf8');
const fixture = ['dist/official453/game440.js','dist/official/game453.js'].find(fs.existsSync);
const game = fixture && read(fixture);
const data = Object.fromEntries(['species','boss','xp','taste','evo','live','bloc','moves']
  .map(k => [k, require('../chrome/data/' + k + '.json')]));
const bid = 25;
const mon = (i,r=0,s=0,l=100) => ({i,u:String(i),r,s,l,w:'box'});
const team = (r,s=0,l=100) => [mon(9,r,s,l),mon(6),mon(3,5),mon(65,4),mon(130,3),mon(149,2)];

// Run only the official rank and raid-aura expressions. Both NPC and friend
// copies enter W().allies, even when their combat stats retain high ranks.
const formula = game?.match(/function Fa\(l,b=t\.LEGEND_ZONE\.AURA.*?const va=\(\)=>Fa\(a\.Raids\.team\(\).*?t\.RAID\.AURA\|\|0\);/)[0];
const rank = game?.match(/Ct=(g=>Math\.min\(t\.UNDERGROUND\.RANK_MAX,.*?\)),ls=/)[1];
test('optional native raid settings and four ally slots',{skip:!game},()=>{
  assert.match(game,/WEATHER_BOOST:1\.2,AURA:1,BOSS:\{HP:3\.3/);
  assert.match(game,/RANK_MAX:5,RANK_STAT:1\.15/);
  assert.ok(game.includes('raid:!0,boss:!0,hpPower:b.hpPower*nt'));
  assert.ok(game.includes('power:b.power,reward:b.reward'));
  assert.ok(game.includes('!ja(Lt)&&n.getMon(Lt);return!!Fa&&!(n.isLegend(Fa.id)&&rt++)'));
  assert.ok(game.includes('!a.FriendLend.lock(Lt)}).slice(0,r.LENT)'));
  assert.ok(game.includes('MINE:2,ALLIES:2,LENT:4'));
  assert.ok(game.includes('let va=r.LENT-Fa.reduce((Mt,xe)=>Mt+xe.mons.length,0);for(const Mt of ua(ea))'));
});
function official(ms) {
  if(!game)return (4+ms.slice(0,2).reduce((sum,m)=>sum+(m.s?1:Math.max(1,m.l/100*1.15**m.r)),0))/6;
  const t = {MAX_LEVEL:100,UNDERGROUND:{RANK_MAX:5,RANK_STAT:1.15},RAID:{AURA:1}};
  const n = {getMon:k=>({level:ms[k].l,rank:ms[k].r,shiny:ms[k].s})};
  const a = {Raids:{team:()=>ms.map((_,i)=>i),allyMon:k=>k>=2}};
  return vm.runInNewContext('n.rankOf='+rank+';'+formula+'va()', {t,n,a});
}

function engine() {
  const ctx = vm.createContext({units:[],configs:[]});
  ctx.self=ctx; vm.runInContext(read('chrome/core.js'),ctx);
  // Observe the actual call path without replacing any scoring or cache logic.
  vm.runInContext(read('chrome/calc.js')
    .replace('function engUnitOf(m,bid,bi,sh,o){','$& G.units.push(m.u);')
    .replace('function compileAlly(m,sh,cfg){','$& G.configs.push(cfg);'),ctx);
  ctx.PCC.setData(data);
  return ctx;
}

test('native and planner daily pair use individual scoring, fresh ranks and locks',()=>{
  assert.match(read('chrome/game.js'),/PCC\.dailyPair\(SNAP,f\.bid,f\.locked\)/);
  assert.match(read('chrome/app.js'),/C\.dailyPair\(SNAP,dailyId\)/);
  const {PCC:C,units,configs}=engine();
  const snap=r=>({mons:team(r).slice(0,2)});
  const p=C.dailyPair(snap(0),bid);
  assert.ok(p);
  assert.equal(C.dailyPair(snap(0),bid),p);
  assert.equal(units.length,2);
  C.dailyPair(snap(5),bid);
  assert.equal(units.length,4);
  assert.equal(C.dailyPair(snap(5),bid,new Set(['9'])),null);
  assert.equal(configs.length,0);
});

test('daily owned slots allow at most one legend',()=>{
  const {PCC:C}=engine();
  assert.ok(C.isLegend(150)&&C.isLegend(382));
  assert.equal(C.dailyPair({mons:[mon(150),mon(382)]},bid),null);
});

test('friend copies fill ally slots before NPCs and stay outside the owned pair',()=>{
  const {PCP:P,PCC:C}=engine();
  const uid='f:fixture:1';
  const snap=P.slim({mons:[{uid:'own',id:9,level:100}],fl:{day:'2026-12-24',copies:{
    [uid]:{uid,id:6,level:100,rank:5,lent:{from:'fixture',u:'1'}}
  }}});
  assert.equal(snap.mons.length,1);
  assert.equal(C.dailyPair(snap,bid),null);
});

test('daily entry HP scales once, power stays fixed, shiny and ally ranks contribute one',()=>{
  const {PCC:C,configs}=engine();
  const rows=[];
  for(const ms of [team(0),team(5),team(5,1),team(5,0,40),team(0)]) {
    const result=C.bossWin(bid,ms,C.shinyCtx({mons:ms}),16);
    const cfg=configs.at(-1);
    const A=official(ms);
    const base=rows[0]?.base??cfg.hpP;
    const hp=Math.floor(cfg.bStats.hp*2.5*cfg.ss*4.5*(base*A));
    rows.push({base,power:cfg.pwr,actual:[result.trial.aura,result.trial.hp],expected:[A,hp]});
  }
  const cold=engine().PCC, ms=team(5);
  const trial=cold.bossWin(bid,ms,cold.shinyCtx({mons:ms}),16).trial;
  assert.deepEqual([trial.aura,trial.hp],rows[1].actual,'cold vs warm rank 5');
  assert.equal(new Set(rows.map(x=>x.power)).size,1);
  assert.deepEqual(rows.map(x=>x.actual),rows.map(x=>x.expected));
});
