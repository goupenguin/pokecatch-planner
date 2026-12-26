/* 0.2.9.5：宝可方块的推荐队伍和各口味结果放到后台线程算，不卡界面。只读存档副本，纯计算。 */
importScripts('combat-core569.js','bloc.js');
let ready=false;
onmessage=e=>{const m=e.data;if(!m)return;
  if(m.t==='data'){PCB.set(m.bloc);if(m.moves)PCB.setMoves(m.moves);ready=true;return}
  if(m.t!=='run'||!ready)return;
  try{const bon=m.bonus||{};const shb=x=>bon[x.u]||0;
    postMessage({t:'progress',key:m.key,label:'\u8ba1\u7b97\u4e2d\uff1a\u63a8\u8350\u961f\u4f0d'});const pool=PCB.pool?PCB.pool(m.mons):m.mons;const t=PCB.best(m.bid,m.taste||'atk',pool,shb,{days:4,cand:14,today:m.today,attempt:m.attempt});if(!t){postMessage({t:'done',key:m.key,r:null});return}
    const rows=m.tastes.map(([k,zh],i)=>{postMessage({t:'progress',key:m.key,label:`\u8ba1\u7b97\u4e2d ${i+1}/${m.tastes.length}`});return {k,zh,s:k===m.taste?t.res:PCB.todayResult(t.team,m.bid,k,shb,m.today,m.attempt)}});
    let adv=[];try{adv=PCB.banAdvice(pool.filter(x=>(x.l||0)>=50||(x.r||0)>=4),shb)}catch(_){}
    postMessage({t:'done',key:m.key,r:{team:t.team.map(x=>x.u),rows,adv}})}catch(err){postMessage({t:'done',key:m.key,err:String(err&&err.message||err)})}};
