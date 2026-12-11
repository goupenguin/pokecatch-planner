/* 宝可方块首领：照游戏源码 BlocBoss.plan()（app.6f04d2f87f.js）逐行移植。10 只、150 秒、打掉的血量和打到第几档，不是输赢。
   同一天、同一支队伍（按顺序）结果是固定的：游戏用「日期|队伍编号」做随机种子。只读，不碰游戏。数据来自 data/bloc.json（从游戏里导出）。 */
(function(G){'use strict';
let X=null;const SK=['hp','atk','def','spa','spd','spe'];
const B={};
B.set=d=>{X=d;X._tk={};d.tk.forEach((k,i)=>X._tk[k]=i);X._mv={};for(const b of Object.keys(d.bosses))for(const m of d.bosses[b].mv)X._mv[m[0]]=m};
B.ready=()=>!!X;
const fnv=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const rng=seed=>{let r=seed%2147483647||1;return()=>(r=r*16807%2147483647)/2147483647};
const steps=t=>t===X.multi?X.msteps:X.steps;
B.steps=steps;
function bossAt(id,step,taste){const pe=steps(taste)[step],bs=X.bosses[id].st,oe=Object.fromEntries(SK.map((k,i)=>[k,bs[i]]));const me=bs.reduce((a,b)=>a+b,0),ne=X.cfg.BST/me,Te=pe.lv,ze=X.rs**(pe.r||0);
  const M=J=>Math.floor((Math.floor(2*oe[J]*ne*Te/100)+5)*ze*(J===taste?1+X.cfg.LIKE:1));const W=Math.floor((Math.floor(2*oe.hp*ne*Te/100)+Te+10)*ze);
  return {level:Te,types:X.bosses[id].t,stats:{atk:M('atk'),def:M('def'),spa:M('spa'),spd:M('spd'),spe:M('spe')},hp:Math.round(W*X.cfg.HP_K*(pe.hp??1))}}
const eff=(t,types)=>types.reduce((a,p)=>a*((X.tc[t]&&X.tc[t][p])??1),1);
const dmgF=(l,p,a,d)=>Math.floor(Math.floor(Math.floor(2*l/5+2)*p*a/Math.max(1,d))/50)+2;
const tmult=(ta,k)=>{if(!ta||k==='hp')return 1;const n=+((ta.up||{})[k]||0);return 1+X.teff[Math.min(X.teff.length-1,Math.max(0,Math.floor(n)))]-(k===ta.h?X.dis:0)};
// 一只宝可梦在这个玩法里的能力：游戏 statsOf / maxHp（不在冒险区域里时，血量乘 HP_BOOST）
function unit(m,shb,btypes){const s=X.sp[m.i];if(!s)return null;const lv=Math.min(100,m.l||1),rk=Math.min(X.rmax,Math.max(0,Math.floor(+m.r||0)));
  const La=(1+(m.s?shb(m):0))*X.rs**rk;const st={};SK.forEach((k,i)=>{st[k]=k==='hp'?Math.floor((Math.floor(2*s[0][0]*lv/100)+lv+10)*La):Math.floor((Math.floor(2*s[0][i]*lv/100)+5)*La*tmult(m.taste,k))});
  const hp=Math.floor(st.hp*Math.min(X.hlm,1+X.hls*lv/100)*X.hpb);
  const br=X.best[m.i]&&X.best[m.i][X._tk[btypes.join('/')]];let mi=null;if(br)for(let j=0;j<br.length;j+=2){if(br[j]<=lv)mi=br[j+1];else break}
  const mv=mi==null?null:X.moves[mi];if(!mv)return null;
  return {m,st,mv:{key:mv[0],type:mv[1],cat:mv[2],power:mv[3]},cat:mv[2]==='spec'?'spa':'atk',L:lv,stab:s[1].includes(mv[1])?1.5:1,hp,max:hp,ko:null,types:s[1]}}
// team：按顺序的 10 只（快照里的宝可梦，带 u 编号）；day：{day:'YYYY-MM-DD',boss,taste}
B.plan=(team,day,shb,seed)=>{const pe=X.cfg,boss=day.boss,taste=day.taste;const oe=rng(seed??fnv(day.day+'|'+team.map(m=>m.u).join()));const ne=team.length,Te=steps(taste);
  let ze=0,M=bossAt(boss,0,taste),W=M.hp,J=0,last=0;
  const ce=team.map(m=>unit(m,shb,M.types));if(ce.some(x=>!x))return null;
  const Ee=pe.BOSS_S/(taste==='spe'?1+pe.LIKE:1),Gm=X.bosses[boss].mv;let _e=Ee,u=Math.floor(oe()*Gm.length);
  const Be=ce.map((s,i)=>({hit:.3+i*pe.HIT_S/ne,sp:pe.SPECIAL_S*(.35+.65*i/ne)}));
  const He=(t,a,x)=>{const q=a.cat==='atk'?M.stats.def:M.stats.spd,we=oe()<1/16,Pe=.85+.15*oe();
    const Ce=Math.round(dmgF(a.L,a.mv.power,a.st[a.cat],q)*a.stab*Math.max(.25,eff(a.mv.type,M.types))*Pe*(we?1.5:1)*x*pe.TEAM_K);J+=Ce;let r=Ce;
    while(r>=W&&ze<Te.length-1){r-=W;ze++;M=bossAt(boss,ze,taste);W=M.hp;last=t}W=Math.max(0,W-r)};
  for(let it=0;it<2e4;it++){const alive=ce.filter(c=>c.ko==null);if(!alive.length)break;let ya=_e,q=-1,we='boss';
    ce.forEach((c,i)=>{if(c.ko!=null)return;if(Be[i].sp<ya){ya=Be[i].sp;q=i;we='sp'}if(Be[i].hit<ya){ya=Be[i].hit;q=i;we='hit'}});
    if(ya>=pe.RIPOSTE_S)break;last=ya;
    if(we==='hit'){He(ya,ce[q],1);Be[q].hit=ya+pe.HIT_S*(.92+.16*oe())}
    else if(we==='sp'){He(ya,ce[q],pe.SPECIAL_X);Be[q].sp=ya+pe.SPECIAL_S;Be[q].hit=Math.max(Be[q].hit,ya+1)}
    else{const mv=Gm[u++%Gm.length],k=mv[0],pw=mv[3],sp=pe.SPREAD.includes(k),ka=mv[2]==='spec'?M.stats.spa:M.stats.atk,Ua=X.bosses[boss].t.includes(mv[1])?1.5:1;
      const tg=sp?alive:[alive[Math.floor(oe()*alive.length)]];
      for(const c of tg){const Qa=mv[2]==='spec'?c.st.spd:c.st.def;const Mt=Math.round(dmgF(M.level,pw,ka,Qa)*Ua*eff(mv[1],c.types)*(.85+.15*oe())*(sp?pe.SPREAD_X:1)*pe.BOSS_K);c.hp=Math.max(0,c.hp-Mt);if(!c.hp)c.ko=ya}
      _e=ya+Ee}}
  const allKo=ce.every(c=>c.ko!=null);const got=Te.slice(1,ze+1).reduce((a,s)=>a+(s.g||0),0),rb=Te.slice(1,ze+1).reduce((a,s)=>a+(s.rb||0),0);
  return {step:ze,pct:W/M.hp,dmg:J,allKo,dur:allKo?last:pe.RIPOSTE_S,got,rb,moves:ce.map(c=>c.mv.key),hpMax:ce.map(c=>c.max)}};
B.stepName=(step,taste)=>{const s=steps(taste)[step];if(!s)return '';const R=['I','II','III','IV','V','VI','VII','VIII','IX','X'];return s.r?'等阶'+R[Math.floor(s.r)-1]+(s.r%1?'+':''):'Lv.'+s.lv};
// 每天的随机种子不同：拿 n 天的日期算一遍，给中位数和最差/最好
const DAYS=n=>{const o=[];const t0=Date.UTC(2026,0,1);for(let i=0;i<n;i++)o.push(new Date(t0+i*86400000).toISOString().slice(0,10));return o};
B.spread=(team,boss,taste,shb,n=24)=>{const r=DAYS(n).map(day=>B.plan(team,{day,boss,taste},shb)).filter(Boolean);if(!r.length)return null;
  const st=r.map(x=>x.step+(1-x.pct)).sort((a,b)=>a-b),dm=r.map(x=>x.dmg).sort((a,b)=>a-b);const q=(a,p)=>a[Math.min(a.length-1,Math.floor(p*(a.length-1)+.5))];
  return {med:q(st,.5),lo:st[0],hi:st[st.length-1],dmg:q(dm,.5),medStep:Math.floor(q(st,.5)),loStep:Math.floor(st[0]),hiStep:Math.floor(st[st.length-1]),allKo:r.filter(x=>x.allKo).length/r.length,got:r.map(x=>x.got).sort((a,b)=>a-b)[r.length>>1]}};
// 选 10 只：先按「单打一下的伤害 × 耐打程度」挑 20 个候选，再在候选里两两换人，按 n 天的平均档位（含当前档打掉的比例）找最好的一队
B.best=(boss,taste,mons,shb,o={})=>{if(!X||!X.bosses[boss])return null;const size=X.cfg.TEAM,M0=bossAt(boss,0,taste);
  const full=mons.filter(m=>(m.l||0)>=100);let pool=full.length>=size?full:mons;
  const sc=pool.map(m=>{const c=unit(m,shb,M0.types);if(!c)return null;const q=c.cat==='atk'?M0.stats.def:M0.stats.spd;const d=dmgF(c.L,c.mv.power,c.st[c.cat],q)*c.stab*Math.max(.25,eff(c.mv.type,M0.types));
    const tough=c.hp*Math.min(c.st.def,c.st.spd);return {m,v:d*Math.sqrt(tough)}}).filter(Boolean).sort((a,b)=>b.v-a.v);
  // 同一只（同种同编号）不会重复；同种不同个体可以一起上（游戏没禁止）
  const cand=sc.slice(0,o.cand||20).map(x=>x.m);if(!cand.length)return null;let team=cand.slice(0,size);const N=o.days||8;
  const score=t=>{const s=B.spread(t,boss,taste,shb,N);return s?s.med*1+s.lo*0.25+s.dmg*1e-9:-1};let best=score(team);
  for(let round=0;round<3;round++){let imp=false;for(let i=0;i<team.length;i++)for(const c of cand){if(team.includes(c))continue;const t=team.slice();t[i]=c;const s=score(t);if(s>best+1e-9){best=s;team=t;imp=true}}if(!imp)break}
  return {team,res:B.spread(team,boss,taste,shb,o.final||24)}};
G.PCB=B})(typeof self!=='undefined'?self:window);
