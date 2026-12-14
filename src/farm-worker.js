/* Read-only drop prediction worker; input contains only the relevant save fields. */
'use strict';
importScripts((self.__PCP_BASE||'')+'core.js');
let LIVE=null;
// Only reuse a search while all returned hits are still in the new search
// window and the owned-stone state is unchanged. Missing hits cannot safely be
// reused after advancing because the 50,000-step window gains a new tail.
const predictionMemo=new Map();
const predictionStats={searches:0,steps:0,reuses:0};
function exactHits(key,n,count,search){
  const old=predictionMemo.get(key);
  if(old && (n===old.n || (n>old.n && old.hits.length===count && n<=old.hits[0].at))){
    predictionStats.reuses++;
    return old.hits.map(h=>({...h,left:h.at-n+1}));
  }
  predictionStats.searches++;
  // A previously empty interval remains empty on the overlap. Only
  // inspect the newly exposed tail. A rewind or a hit resets this shortcut.
  const from=old&&!old.hits.length&&n>old.n?Math.min(n+50000,Math.max(n,old.n+50000)):n;
  const hits=search(from);
  predictionMemo.delete(key);predictionMemo.set(key,{n,hits});
  while(predictionMemo.size>512)predictionMemo.delete(predictionMemo.keys().next().value);
  return hits.map(h=>({...h,left:h.at-n+1}));
}
const predictionKey=(S,...parts)=>JSON.stringify([S.trainer?.since,S.trainer?.id,...parts]);
const publicHits=hits=>hits.map(({at,...hit})=>hit);
const pcpDropSe=(d,node,reg)=>!d.at||d.at.some(z=>z===node||z===reg+':'+node||z===reg+':*');
const pcpDropNames=(LIVE,d,ch)=>{const RN=(LIVE.rtNodes||{})[ch]||{};return new Set([].concat(d.gem).flatMap(g=>[...(RN[g]||[])]))};
const pcpDropIdx=(LIVE,d,A,ch,reg)=>{const nodes=(A.nodes||[]).map(n=>n&&n.name);if(!nodes.length)return [];const rn=pcpDropNames(LIVE,d,ch);
  return nodes.map((n,i)=>n&&A.nodes[i].type==='wild'&&(rn.size?rn.has(n):(d.at?pcpDropSe(d,n,reg):false))?i:-1).filter(i=>i>=0)};
// pcpLiveInfo：每次重置后地图会重新随机掺训练家，所以每一轮都拿「现在这一轮」存档里的 A.nodes 重新算；算不出来返回 null
  const mkRoll=globalThis.PCP.mkRoll;
  const cnt=(S,g,sh)=>{const v=((S.mega||{})[sh?'s':'g']||{})[g];return Array.isArray(v)?(+v[0]||0)+(+v[1]||0):(+v||0)};
  const own=(S,g,sh)=>cnt(S,g,sh)>0;
  const se=(d,node,reg)=>!d.at||d.at.some(z=>z===node||z===reg+':'+node||z===reg+':*');
  // Chapter layout only changes on reset. Index once per request, independent of the number of drops.
  function wildNodeIndex(A,reg){
    const byName=new Map(),all=[];
    (A.nodes||[]).forEach((node,i)=>{
      if(node?.type!=='wild'||!node.name)return;
      all.push(i);
      for(const key of [node.name,reg+':'+node.name]){
        if(!byName.has(key))byName.set(key,[]);
        byName.get(key).push(i);
      }
    });
    byName.set(reg+':*',all);
    return keys=>{
      if(!keys)return [];
      const hits=[];
      for(const k of keys){const indices=byName.get(k);if(indices)hits.push(...indices)}
      return hits.length>1?[...new Set(hits)].sort((a,b)=>a-b):hits;
    };
  }
  function farmInfo(S){if(!S||!S.adv||!LIVE)return null;const A=S.adv,ch=+A.chapter||0,C=LIVE.ch[ch];if(!C)return null;const reg=C[1];const nodes=(A.nodes||[]).map(n=>n&&n.name);
    let indexed;const cur=nodes[+A.node||0];const R=S.trainer?mkRoll(LIVE.key,S.trainer.since,S.trainer.id):null;const out=[];
    for(const d of LIVE.drops){
      const We=[].concat(d.gem).filter(g=>!(own(S,g,false)&&own(S,g,true)));if(!We.length)continue;
      const RN=(LIVE.rtNodes||{})[ch]||{};const rn=new Set([].concat(d.gem).flatMap(g=>[...(RN[g]||[])]));
      let idx=nodes.length?(indexed??=wildNodeIndex(A,reg))(rn.size?rn:d.at):[];
      // 存档还没写下本节点名时：按 route.json 的 pos（从 1 起，和章节步骤下标一致）直接定早退格
      if(!idx.length&&!nodes.length){const mt0=((LIVE.rtMeta||{})[ch]||{})[d.tag||([].concat(d.gem)[0])]||((LIVE.rtMeta||{})[ch]||{})[[].concat(d.gem)[0]];
        if(mt0&&mt0.pos)idx=[mt0.pos-1];else if(rn.size)idx=[0]}
      if(!idx.length)continue;
      const tag=d.tag||d.gem;const n=Math.max(0,Math.floor(+((S.mega||{}).n||{})[tag]||0));
      let pred=null,pred2=null;if(R){const state=We.map(g=>[g,own(S,g,false),own(S,g,true)]);
        const hits=publicHits(exactHits(predictionKey(S,'gem',tag,d.rate,LIVE.shinyFirst,state),n,2,from=>{
          const hits=[];let gOwn={...Object.fromEntries(We.map(g=>[g,own(S,g,false)]))},sOwn={...Object.fromEntries(We.map(g=>[g,own(S,g,true)]))};
          for(let k=from;k<n+50000&&hits.length<2;k++){predictionStats.steps++;if(R('gem:'+tag,k,0)>=d.rate)continue;const pool=We.filter(g=>!(gOwn[g]&&sOwn[g]));if(!pool.length)break;
            const g=pool[Math.min(pool.length-1,Math.floor(R('gem:'+tag,k,1)*pool.length))];const sh=gOwn[g]?true:sOwn[g]?false:R('gem:'+tag,k,2)<LIVE.shinyFirst;
            hits.push({at:k,g,sh});if(sh)sOwn[g]=true;else gOwn[g]=true}return hits}));
        pred=hits[0]||null;pred2=hits[1]||null}
      const place=[...new Set(idx.map(i=>(C[2]||{})[nodes[i]]).filter(Boolean))];
      const mt=((LIVE.rtMeta||{})[ch]||{})[tag]||((LIVE.rtMeta||{})[ch]||{})[We[0]]||null;
      out.push({kind:'drop',tag,gems:We,rate:d.rate,when:d.when||null,n,pred,pred2,idx,here:idx.includes(+A.node||0),fam:d.fam.map(f=>LIVE.fz[f]).filter(Boolean),place,label:C[0],to:mt&&mt.to,pos:mt&&mt.pos,nSteps:mt&&mt.nSteps})}
    for(const p of LIVE.spots){const [r,nm]=p.at.split(':');if(r!==reg||!nodes.includes(nm))continue;if(own(S,p.gem,false)&&own(S,p.gem,true))continue;
      const q=Math.max(0,Math.floor(+((S.mega||{}).q||{})[p.gem]||0));let pred=null,pred2=null;if(R){const hits=publicHits(exactHits(predictionKey(S,'spot',p.gem,LIVE.spotRate,LIVE.shinyFirst,own(S,p.gem,false),own(S,p.gem,true)),q,2,from=>{
          const hits=[];let hasN=own(S,p.gem,false),hasS=own(S,p.gem,true);
          for(let k=from;k<q+50000&&hits.length<2;k++){predictionStats.steps++;if(R('spot:'+p.gem,k,0)>=LIVE.spotRate)continue;const sh=hasN?true:hasS?false:R('spot:'+p.gem,k,1)<LIVE.shinyFirst;hits.push({at:k,g:p.gem,sh});if(sh)hasS=true;else hasN=true}return hits}));
        pred=hits[0]||null;pred2=hits[1]||null}
      out.push({kind:'spot',tag:p.gem,gems:[p.gem],rate:LIVE.spotRate,when:p.when||null,n:q,pred,pred2,idx:[nodes.indexOf(nm)],here:nodes[+A.node||0]===nm,team:p.team.map(f=>LIVE.fz[f]).filter(Boolean),place:[(C[2]||{})[nm]].filter(Boolean),label:C[0]})}
    const activeRaid=A.battle?.megaRaid||A.zone?.mch||null;let raidPred=null;if(R&&LIVE.raids&&activeRaid){for(const rd of LIVE.raids){if(rd.key!==activeRaid)continue;if(own(S,rd.key,false)&&own(S,rd.key,true))continue;const rn=Math.max(0,Math.floor(+((S.mega||{}).r||{})[rd.key]||0));const rate=rd.gem!=null?+rd.gem:(LIVE.raidGem||0.03);
      const hits=publicHits(exactHits(predictionKey(S,'raid',rd.key,rate,rd.shiny,LIVE.raidShiny,own(S,rd.key,false),own(S,rd.key,true)),rn,1,from=>{
        for(let k=from;k<rn+50000;k++){predictionStats.steps++;if(R('mraid:'+rd.key,k,1)<rate){const sh=!!rd.shiny||R('mraid:'+rd.key,k,0)<(LIVE.raidShiny||0.1);if((sh&&own(S,rd.key,true))||(!sh&&own(S,rd.key,false)))continue;return [{at:k,g:rd.key,sh}]}}return []}));
      if(hits[0])raidPred={...hits[0],n:rn};
      if(raidPred)break}}
    return {label:C[0],ci:ch,cur,nodeNames:nodes,node:+A.node||0,nodes:nodes.length,list:out,raidPred,mode:A.event?'活动':A.zone?'传说区域':A.tower?'对战塔':A.league?'精英联盟':'',battle:A.battle||null}}
  // 近期刷怪节奏：只记在本机 localStorage
  // Only recompute deterministic drop predictions when their inputs change.

self.onmessage=e=>{const d=e.data||{};try{if(d.type==='init'){LIVE=d.live;predictionMemo.clear();self.postMessage({type:'ready'});return}if(d.type==='stats'){self.postMessage({type:'stats',id:d.id,stats:{...predictionStats}});return}if(d.type==='farm'){self.postMessage({type:'farm',id:d.id,result:farmInfo(d.save)});}}catch(error){self.postMessage({type:'error',id:d.id,message:String(error&&error.message||error)})}};
