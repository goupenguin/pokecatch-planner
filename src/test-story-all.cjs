// Offline, one synthetic box per chapter. Run from src with node test-story-all.cjs [shard] [shards] [seedOffset] [trials].
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
global.self=global;
require('./core');require('./calc');require('./compute');
const d=Object.fromEntries(['species','ug','boss','xp','taste','evo','live','bloc','moves','farm','story','wild'].map(k=>[k,require('./data/'+k+'.json')]));
PCJ.setData(d);
global.importScripts=f=>{if(f.endsWith('giant-engine.js'))vm.runInThisContext(fs.readFileSync(require.resolve('./'+f),'utf8'))};
require('./worker');PCC.tick=()=>{};
const [shard=0,shards=1,offset=91000,n=200]=process.argv.slice(2).map(Number);
assert(Number.isInteger(shards)&&shards>0&&Number.isInteger(shard)&&shard>=0&&shard<shards);
let visited212=0;
const check=(...args)=>PCC.verifyStory(...args,{n,offset});
const cs=d.story.chapters;
const fixedByRegion=new Map();
const fixedLeague=process.argv.includes('--fixed-league');
if(fixedLeague)assert.equal(shards,1,'Use a single shard for league continuity');
for(const c of cs)for(const g of c.gyms){
 if(fixedLeague&&!c.league)continue;
 const ch=c.i;if(ch%shards!==shard)continue;
 visited212++;const target={...g,ch,reg:c.reg,league:c.league};
 const ids=new Set();
 for(const area of d.wild.ch)if(area.i<=ch&&area.reg===c.reg)for(const r of area.routes)if(r.wild)
 for(const p of r.pools)for(const [id,w,min] of p)if(w>0&&d.bloc.sp[id]&&min<=Math.max(...g.team.map(x=>x[1])))ids.add(id);
 const base=Math.max(5,Math.max(...g.team.map(x=>x[1]))-8);
 for(let j=0;j<2;j++)for(const [id,rules] of Object.entries(d.evo.from))
 if(rules.some(r=>ids.has(r.from)&&r.level<=base&&Object.keys(r).every(k=>['from','level'].includes(k))))ids.add(+id);
 const mons=[...ids].filter(id=>d.bloc.sp[id]).map(id=>({uid:'u'+id,id,level:base,rank:0,reg:c.reg}));
 const badges=cs.slice(0,ch).flatMap(x=>x.gyms.map(y=>y.badge)).filter(Boolean);
 const link=c.reg==='kanto'?null:{side:'to',to:c.reg};
 const snap=PCP.slim({trainer:{id:1,since:1},adv:{chapter:ch,unlocked:ch,badges},autoSwitch:true,link,team:mons.slice(0,6).map(m=>m.uid),mons});
 const roster=PCC.storyRoster(snap),start=performance.now();
 if(fixedLeague&&fixedByRegion.has(c.reg)){
   const ids=fixedByRegion.get(c.reg);
   const team=ids.map(id=>roster.pool.find(m=>m.i===id));
   assert(team.every(Boolean));
   const levels=team.map(()=>Math.min(PCC.storyCap(snap),base+8));
   const replay=check(target,snap,team,levels,true,.8);
   assert.equal(replay.n,n);
   console.log(JSON.stringify({ch,ids,levels,win:replay.win}));continue;
 }
 const plan=PCC.storyPlan(snap,target,PCC.shinyCtx(snap)),ms=Math.round(performance.now()-start);
 const goal=plan?.recLevel,t=plan?.recTeam||[];
 const legal=!!goal&&t.length>0&&t.length<=6&&PCC.teamLegal(t,PCC.BOSSRULE.plain)&&t.every((m,i)=>m.u===plan.recOrder[i]&&roster.pool.some(p=>p.u===m.u&&p.i===m.i)&&goal.levels[i]>=m.l&&goal.levels[i]<=goal.cap);
 const roll=levels=>{const r=check(target,snap,t,levels,plan.autoSwitch,.8);if(r)assert.equal(r.n,n);return r?.win??null};
 const verified=legal&&goal.reachable&&goal.verified?.win>=.8&&goal.atWin>=.8;
 const win=legal?roll(goal.levels):null;
 const evolution=plan?.evolution;
 const conditional=evolution?.members.map(m=>({...snap.mons.find(x=>x.i===(m.before||m.i)),i:m.i,l:m.l}));
 const evoWin=conditional?check(target,snap,conditional,conditional.map(m=>m.l),plan.autoSwitch,.8)?.win:null;
 const row={sample:goal?.verified?.n,internal:goal?.verified?.win,evoWin,evolution:evolution?.members.map(m=>[m.before?d.species.sp[m.before].n:'',d.species.sp[m.i].n,m.l]),ch,reg:c.regZh,no:c.chNo,leader:g.leaderZh,kind:c.league?'联盟':g.badgeZh?.includes('徽章')?'道馆':'其他',count:mons.length,base,cap:PCC.storyCap(snap),ms,legal,verified:!!verified,win,n,extra:goal?.extra,avg:goal?.average,reason:plan?.err||(!legal?'名单异常':goal.unchecked?'未匹配':goal.failedCheck?'复核失败':!verified?'未达标':''),team:t.map((m,i)=>[d.species.sp[m.i].n,goal.levels[i]]),ids:t.map(m=>m.i)};
 if(fixedLeague){
   assert(verified);fixedByRegion.set(c.reg,row.ids);
   console.log(JSON.stringify({ch,ids:row.ids,levels:goal.levels,win}));
 }else console.log(JSON.stringify(row));
}

assert(visited212>0,'empty story shard');
