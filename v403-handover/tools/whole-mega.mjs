
import fs from 'fs';
import path from 'path';
import vm from 'vm';
const w=process.env.WORK_DIR;
const raw=JSON.parse(fs.readFileSync(process.env.SAVE_PATH || '','utf8'));
const ctx={console,setTimeout,clearTimeout,Date,Math,JSON,Array,Object,Map,Set,WeakMap,Number,String,Boolean,Error,Promise,Intl,performance:{now:()=>Date.now()}};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
for(const f of ['core.js','calc.js']) vm.runInContext(fs.readFileSync(path.join(w,f),'utf8'),ctx,{filename:f});
const D={};
for(const n of ['species','moves','bloc','boss','guides','taste','evo','live','mega']) D[n]=JSON.parse(fs.readFileSync(path.join(w,'data/'+n+'.json'),'utf8'));
ctx.D=D;ctx.PCC.setData(D);
const C=ctx.PCC;
const slim=ctx.PCP.slim(raw,{device:'t'});
const sp=D.species.sp;
const whole=JSON.parse(fs.readFileSync(path.join(w,'data/whole403.json'),'utf8'));
const BID=+(process.argv[2]||73831);
const mode=process.argv[3]||'mega';
const own=slim.mons.filter(m=>!m.w||m.w==='box');
const sh=C.shinyCtx(slim);
const rule=mode==='mega'?(C.BOSSRULE.mega||C.BOSSRULE.elite):C.BOSSRULE.elite;
const best=new Map();
for(const m of slim.mons){const k=m.i+':'+(m.s?1:0);const c=best.get(k);if(!c||(m.r||0)>(c.r||0)||((m.r||0)===(c.r||0)&&m.l>c.l))best.set(k,m);}
const cands=[];
for(const m of best.values()) cands.push({...m,owned:true});
for(const [id,info] of Object.entries(whole.mons)) for(const s of [0,1]){const k=id+':'+s;if(best.has(k))continue;cands.push({u:'vg:'+k,i:+id,l:info.l,r:0,s,w:'box',virt:true,owned:false});}
const stages=['精英 I','精英 II','精英 III','精英 IV','精英 V','异色捕获'];
const stageIdx=process.argv[4]!=null?[+process.argv[4]]:mode==='mega'?[0,1,2,3,4,5]:[0];
const N=+(process.env.N||96);
function setStage(i){ if(mode!=='mega') return; C.setBattleMode(BID,Math.min(i+1,5),i===5); }
function win(team,i,n=N){ setStage(i); try{ const q=C.bossWin(BID,team,sh,n,{trialSeed:30401}); return q&&!q.invalid&&Number.isFinite(q.win)?q:{win:null,dealt:0}; } finally { C.setTiers(slim);} }
// current recommended team from owned (+friends if any)
const rec=C.bossTeam(BID,own,sh,6,[],rule);
const cur=(rec?.team||[]).map(x=>x.m||x);
const out={bid:BID,mode,curTeam:cur.map(m=>({u:m.u,i:m.i,s:m.s,l:m.l,r:m.r})),stages:[]};
console.log('current team',cur.map(m=>(m.s?'S':'')+sp[m.i]?.n+' L'+m.l+'R'+m.r).join(', '));
// whole game strongest team (all maxed)
const maxedAll=cands.map(m=>({...m,l:100,r:5}));
for(const si of stageIdx){
  setStage(si);
  const strong=C.bossTeam(BID,maxedAll,sh,6,[],rule);
  const strongTeam=(strong?.team||[]).map(x=>x.m||x);
  const cw=win(cur,si,192);
  const sw=win(strongTeam,si,192);
  // per-candidate: best replacement slot in current team
  const rows=[];
  const t0=Date.now();
  for(const c of cands){
    const up={...c,l:100,r:5};
    if(cur.some(m=>String(m.u)===String(c.u))) {
      // already in team: evaluate upgrading itself
    }
    let bestW=null,bestSlot=-1,bestTeam=null;
    const inIdx=cur.findIndex(m=>String(m.u)===String(c.u));
    const slots=inIdx>=0?[inIdx]:cur.map((_,j)=>j);
    for(const j of slots){
      const t=cur.slice();t[j]=up;
      if(!C.teamLegal(t,rule))continue;
      const q=win(t,si);
      if(q.win==null)continue;
      if(!bestW||q.win>bestW.win||(q.win===bestW.win&&q.dealt>bestW.dealt)){bestW=q;bestSlot=j;bestTeam=t;}
    }
    if(bestW&&cw.win!=null&&bestW.win>cw.win+1e-9) rows.push({u:c.u,i:c.i,s:c.s,owned:!!c.owned,curL:c.l,curR:c.r||0,win:bestW.win,slot:bestSlot,replaces:cur[bestSlot]?.u,team:bestTeam.map(m=>m.u)});
  }
  rows.sort((a,b)=>b.win-a.win);
  // refine top 25 with 192 samples
  const top=rows.slice(0,25);
  for(const r of top){ const t=r.team.map(u=>u===r.u?{...cands.find(c=>c.u===u),l:100,r:5}:cur.find(m=>m.u===u)); const q=win(t,si,192); r.win192=q.win; }
  const cw2=cw;
  const top2=top.filter(r=>r.win192>cw2.win+1e-9).sort((a,b)=>b.win192-a.win192);
  // joint top1..3 using refined best
  const joint=[];
  for(let k=1;k<=Math.min(3,top2.length);k++){
    // greedy: start from current team, place each of top k maxed into best slot
    let t=cur.slice();
    for(const r of top2.slice(0,k)){
      const c=cands.find(x=>x.u===r.u);const up={...c,l:100,r:5};
      let bw=null,bt=null;
      const inIdx=t.findIndex(m=>String(m.u)===String(c.u));
      const slots=inIdx>=0?[inIdx]:t.map((_,j)=>j);
      for(const j of slots){ if(inIdx<0&&top2.slice(0,k).some(z=>z!==r&&String(t[j].u)===String(z.u)))continue; const tt=t.slice();tt[j]=up;if(!C.teamLegal(tt,rule))continue;const q=win(tt,si,192); if(!bw||q.win>bw.win){bw=q;bt=tt;} }
      if(bt)t=bt;
    }
    const q=win(t,si,192);
    joint.push({k,uids:top2.slice(0,k).map(r=>r.u),win:q.win,team:t.map(m=>(m.s?'S':'')+sp[m.i]?.n)});
  }
  const label=mode==='mega'?stages[si]:'闪光团体战';
  out.stages.push({stage:label,curWin:cw.win,strongTeam:strongTeam.map(m=>({u:m.u,i:m.i,s:m.s})),strongWin:sw.win,positive:rows.length,top:top2.slice(0,12),joint,ms:Date.now()-t0});
  console.log(label,'cur',cw.win,'strongTeamWin',sw.win,strongTeam.map(m=>(m.s?'S':'')+sp[m.i]?.n).join(','),'positive',rows.length,'ms',Date.now()-t0);
  for(const r of top2.slice(0,10)) console.log('  ',(r.s?'S':'N')+sp[r.i]?.n,'win',r.win192,'owned',r.owned,'cur',r.curL+'/'+r.curR,'slot',r.slot);
  for(const j of joint) console.log('  joint',j.k,j.win,j.team.join(','));
}
fs.writeFileSync((process.env.OUT_DIR || '.') + '/whole-'+mode+'-'+BID+(process.argv[4]!=null?'-s'+process.argv[4]:'')+'.json',JSON.stringify(out,null,1));
