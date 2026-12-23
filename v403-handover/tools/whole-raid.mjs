
import fs from 'fs'; import path from 'path'; import vm from 'vm';
const w=process.env.WORK_DIR;
const raw=JSON.parse(fs.readFileSync(process.env.SAVE_PATH || '','utf8'));
const df=JSON.parse(fs.readFileSync(path.join(w,'data/dayfile-snapshot.json'),'utf8'));
const ctx={console,setTimeout,clearTimeout,performance,Math,Date,JSON,Number,String,Array,Object,Set,Map,WeakMap,RegExp,Error,Promise,Intl};
ctx.globalThis=ctx;ctx.window=ctx;ctx.self=ctx;vm.createContext(ctx);
for(const f of ['core.js','calc.js','bloc.js','cf.js']) vm.runInContext(fs.readFileSync(path.join(w,f),'utf8'),ctx,{filename:f});
const D={};for(const n of ['species','evo','bloc','moves','live','boss','taste','guides','mega']) D[n]=JSON.parse(fs.readFileSync(path.join(w,'data/'+n+'.json'),'utf8'));
ctx.D=D;ctx.PCC.setData(D);ctx.PCB.set(D.bloc);ctx.PCB.setMoves(D.moves);
const C=ctx.PCC;const slim=ctx.PCP.slim(raw,{device:'t'});const sp=D.species.sp;
const whole=JSON.parse(fs.readFileSync(path.join(w,'data/whole403.json'),'utf8'));
const best=new Map();
for(const m of slim.mons){const k=m.i+':'+(m.s?1:0);const c=best.get(k);if(!c||(m.r||0)>(c.r||0)||((m.r||0)===(c.r||0)&&m.l>c.l))best.set(k,m);}
const cands=[];for(const m of best.values())cands.push({...m,owned:true});
for(const [id] of Object.entries(whole.mons))for(const s of [0,1]){const k=id+':'+s;if(best.has(k))continue;cands.push({u:'vg:'+k,i:+id,l:whole.mons[id].l,r:0,s,w:'box',virt:true,owned:false});}
const sh=C.shinyCtx(slim);
const own=slim.mons.filter(m=>!m.w||m.w==='box');
const byU=new Map(slim.mons.map(m=>[String(m.u),m]));
const nm=m=>(m.s?'S':'N')+(sp[m.i]?.n||m.i)+' L'+m.l+'R'+(m.r||0)+(m.owned===false?' [unowned]':' [owned]');
const N=128;
const out={};
for(const [reg,bid] of Object.entries(df.raidsToday)){
  const pair=C.dailyPair(slim,bid);
  const cur=(pair?.team||[]).map(u=>byU.get(String(u))).filter(Boolean);
  const win=(t,n=N)=>{const q=C.bossWin(bid,t,sh,n,{trialSeed:30401});return q&&!q.invalid?q:null;};
  const cw=cur.length===2?win(cur,192):null;
  // candidate: maxed candidate paired with best partner from whole-game maxed pool (top partners by off)
  const maxed=cands.map(m=>({...m,l:100,r:5}));
  const rows=[];
  // partners: top 40 of whole-game maxed pool by offense against this boss
  const scored=maxed.map(m=>{const u=C.engUnitOf?null:null;return m;});
  const off=m=>{try{const q=C.bossPower(bid,[m],sh);return q||0}catch(e){return 0}};
  const partners=maxed.slice().sort((a,b)=>off(b)-off(a)).slice(0,60);
  for(const c of maxed){
    let bw=null,bp=null;
    for(const p of partners){
      if(p.u===c.u)continue;
      const t=[c,p];
      if(!C.teamLegal(t,C.BOSSRULE.plain))continue;
      const q=win(t,48); if(!q)continue;
      if(!bw||q.win>bw.win||(q.win===bw.win&&q.dealt>bw.dealt)){bw=q;bp=p;}
    }
    if(bw)rows.push({u:c.u,i:c.i,s:c.s,owned:c.owned,l:cands.find(x=>x.u===c.u).l,r:cands.find(x=>x.u===c.u).r||0,partner:bp.u,win:bw.win,dealt:bw.dealt});
  }
  // refine top 30 with 192
  rows.sort((a,b)=>b.win-a.win||b.dealt-a.dealt);
  for(const r of rows.slice(0,30)){const c=maxed.find(x=>x.u===r.u),p=maxed.find(x=>x.u===r.partner);const q=win([c,p],192);r.win192=q?.win;r.dealt192=q?.dealt;}
  const top=rows.slice(0,30).sort((a,b)=>b.win192-a.win192||b.dealt192-a.dealt192);
  out[reg]={bid,name:sp[bid]?.n,cur:cur.map(nm),curWin:cw?.win,top:top.slice(0,12).map(r=>({...r,name:nm({...r}),partnerName:nm(maxed.find(x=>x.u===r.partner))}))};
  console.log(reg, sp[bid]?.n, 'cur', cur.map(nm).join(' + '), 'win', cw?.win);
  for(const r of top.slice(0,10)) console.log('   ', nm({...r}), 'partner', nm(maxed.find(x=>x.u===r.partner)), 'win', r.win192);
}
fs.writeFileSync((process.env.OUT_DIR || '.') + '/whole-raid.json',JSON.stringify(out,null,1));
