'use strict';
const assert=require('node:assert/strict');
global.window=global.self=global;
for(const n of ['core','calc','giant','farm150'])require('./'+n+'.js');
for(const n of ['chrome','firefox','src']){
 const files=require('../'+n+'/manifest.json').content_scripts[0].js;
 assert(files.indexOf('giant.js')>=0&&files.indexOf('giant.js')<files.indexOf('game.js'));
}
const data=Object.fromEntries(['species','bloc','evo'].map(k=>[k,require('./data/'+k+'.json')]));
PCC.setData(data);assert(PCC.passengerData165());
const legal=t=>PCC.teamLegal(t,PCC.BOSSRULE.plain),lines=[100,100,96,89,83,77];
const mon=(i,u,l=50,r=2)=>({u,i,s:true,w:'box',l,r,reg:'kanto'});
const snap=()=>({story:{unlocked:101},seed:{id:13,since:22},team:[1,2,3,4,5,6],dexShiny:[],dexCaught:[],under:{slots:[]},
 mons:[25,1,2,3,4,5,150,16,383,6,7].map((id,i)=>mon(id,i+1,i===1?96:50))});
const change=s=>PCC.pilotPassengers162(s,lines,legal);
function reference(s){
 const {scores}=PCC.scoreIndex(PCGIANT_GLOBAL)(s.mons,PCC.shinyCtx(s));
 return s.mons.slice(6).map(m=>({...scores.get(m.u),m})).sort((a,b)=>(7*b.base+3*b.training)-(7*a.base+3*a.training))[0];
}
const s=snap();s.mons[7].r=5;s.mons[7].l=76;
const top=reference(s),result=change(s);
assert.equal(result.team[1].u,top.m.u);assert.notEqual(top.m.u,8);
assert.equal(result.changes[0].base,top.base);assert.equal(result.changes[0].training,top.training);
s.mons[7].fav=true;assert.equal(change(s).team[1].u,8);
s.under.slots=[{mons:[8]}];assert.notEqual(change(s).team[1].u,8);
s.candy={run:{mons:[top.m.u]}};assert(![8,top.m.u].includes(change(s).team[1].u));
s.mons[1].protected=true;assert.equal(change(s),null);
const q=snap();q.mons[2].l=99;q.mons[3].l=99;
const swap=change(q);assert.equal(swap.changes.length,3);assert.equal(swap.team[0].u,1);assert.equal(new Set(swap.team.map(m=>m.u)).size,6);
q.link={side:'to',to:'johto'};assert.equal(change(q),null);
const t=snap();t.mons=t.mons.slice(0,6).concat(mon(150,7,41),mon(150,8,59));assert.equal(change(t).team[1].u,8);
t.mons[6].l=61;assert.equal(change(t).team[1].u,7);
t.mons[6].l=t.mons[7].l=96;assert.equal(change(t),null);
const f=snap();f.mons[6].i=25;f.mons[6].fav=true;assert.notEqual(change(f).team[1].u,7);
console.log('PASS original training scores, high potential, progress, multi-seat, line, held, favorite, illegal species, region');
