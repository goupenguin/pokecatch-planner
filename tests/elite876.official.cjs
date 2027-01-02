'use strict';
// Compare official, public 0.6.41 functions on a disposable in-memory save.
const path=require('node:path'),assert=require('node:assert/strict');
const file=path.join(process.env.PCP_DIST633||'dist','public-0640-app.js');
const client=require('./client673.cjs').client(file);
assert.equal(client.rules641,true);
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win;
const G=A.Game,Z=A.LegendZones;A.UI={fmt:String};G.load();
global.self=global;
for(const f of ['combat-core569','core','calc','elite-earnings'])require('../chrome/'+f);
const D=Object.fromEntries(['species','guides','story'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCC.setData(D);
const S=G.S,meta={clientVersion:client.version};
Object.assign(S,{adv:{badges:['Forêt'],gifts:{},unlocked:102},mons:[],dex:{},under:{slots:[]},elite:{},eliteLeague:{},items:{auroraticket:1}});
const ids=[...Z.ZONES,...Z.ROAM_ZONES,...Z.MEGA_ZONES];
for(const id of new Set(ids.flatMap(z=>z.forms||[z.base||z.id]))){
  S.mons.push({uid:'sample'+id,id,level:100,rank:5});S.dex[id]={caught:1};
}
let now=Date.parse('2026-12-29T05:00:00Z');
A.Clock={now:()=>now,sure:true};Date.now=()=>now;
const rows=()=>PCElite876.targets(PCP.slim(S,meta),D,PCC,now);
const all=rows();let awards=0,moons=0,forms=0,entries=0;
assert.deepEqual(all.filter(r=>r.bid).map(r=>r.id).sort(),ids.filter(z=>!z.noElite).map(z=>z.id).sort());
for(const r of all){
  if(r.kind==='league'){
    assert.equal(r.open,Z.leagueOpen(r.id),r.id);
    for(const x of r.tiers){
      assert.deepEqual(x.types,[...Z.leagueTypes(r.id)]);
      assert.equal(x.title.includes('头像框'),Z.leagueFrame(x.t));awards++;
    }
    continue;
  }
  const z=Z.get(r.id);
  if(!z.mega&&!z.when&&!z.moon){assert.equal(r.open,Z.eliteOpen(z),String(r.id));entries++}
  for(const c of r.tiers){
    assert.equal(c.type,Z.eliteReward(c.t,r.id),r.id+' stage '+c.t);
    if(c.type==='gem')assert.equal(c.gem,Z.eliteGem(r.bid,c.t),r.id+' stage '+c.t);
    if(c.type==='item')assert.equal(c.item,Z.eliteItem(r.id,c.t));
    awards++;
  }
}
for(let i=0;i<63;i++){
  for(let hour of [0,7,8,18,23]){
    const at=now+i*86400000+hour*3600000;
    for(const id of [488,491]){
      assert.equal(!PCElite876.windowReason(id,true,at),Z.moon(at)===Z.get(id).moon);
      assert.ok(PCElite876.windowReason(id,false,at));moons++;
    }
    const n=Math.floor(Date.parse(A.Tower.weekKey(at))/(7*86400000))%4;
    assert.equal(PCElite876.weeklyForm(at),Z.get(386).forms[n]);forms++;
  }
}
for(const reg of ['kanto','johto','hoenn','sinnoh','unova','kalos']){
  const last=Math.max(...D.story.chapters.filter(x=>x.league&&x.reg===reg).map(x=>x.i));
  for(const n of [last,last+1]){
    S.adv.unlocked=n;
    assert.equal(rows().find(r=>r.id===reg).open,Z.leagueOpen(reg),reg+' '+n);
  }
}
// The game checks keyHeld (including a linked stash), not an old gift or
// a previous win. Per-form wins are also distinct from capture receipts.
S.adv.unlocked=102;
const weekly=PCElite876.weeklyForm(now);
S.elite[386]={r:{t:2},cxf:{[weekly]:{won:now}}};
S.adv.gifts.auroraticket=1;
for(const [held,linked] of [[0,0],[1,0],[0,1]]){
  S.items.auroraticket=held;S.link={stash:{items:{auroraticket:linked}}};
  const r=rows().find(x=>x.id===386);
  assert.equal(r.open,Z.eliteOpen(Z.get(386)));
  for(const c of r.shiny)assert.equal(c.open,r.open&&c.bid===weekly&&Z.chromaStage(386,c.bid)===2);
}
S.link=null;
for(const z of ids.filter(z=>z.when)){
  assert.equal(!PCElite876.windowReason(z.id,true,now),z.when==='night');
  assert.equal(!PCElite876.windowReason(z.id,false,now),z.when==='day');
}
assert.equal(awards,370);
console.log(JSON.stringify({client:client.version,awards,moons,forms,entries,leagueBoundaries:12,aurora:3,clockGates:20}));
