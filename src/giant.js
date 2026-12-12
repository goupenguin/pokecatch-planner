/* 巨人洞窟：只采用同章节、同队伍且糖果数量未变化的相邻采样。 */
(function(G){
'use strict';
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
function measure(log,uid,chapter,team,C,now=Date.now()){
 const rows=log&&Array.isArray(log.s)?log.s:[];let ms=0,xp=0,cycleMs=0,runs=0,pairs=0;
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i],dt=b.t-a.t;
  if(b.t<now-6*3600000||dt<=0||dt>15*60000||a.ch!==chapter||b.ch!==chapter||!same(a.team,team)||!same(b.team,team)||!same(a.loops,[String(chapter)])||!same(b.loops,[String(chapter)]))continue;
  if(!a.candies||!b.candies)continue;
  const keys=new Set([...Object.keys(a.candies),...Object.keys(b.candies)]);
  if([...keys].some(k=>(+a.candies[k]||0)!==(+b.candies[k]||0)))continue;
  const ga=a.m&&a.m[uid],gb=b.m&&b.m[uid];if(!ga||!gb||ga[2]!==gb[2]||gb[0]<ga[0])continue;
  const dx=C.cum(gb[0],gb[1],gb[2])-C.cum(ga[0],ga[1],ga[2]);if(dx<0)continue;
  ms+=dt;xp+=dx;pairs++;
  if(Number.isFinite(a.runs)&&Number.isFinite(b.runs)){const d=b.runs-a.runs;if(d>=0&&d<1000){cycleMs+=dt;runs+=d}}
 }
 return {ok:ms>=30*60000&&pairs>=2,rate:ms?xp*3600000/ms:0,minutes:ms/60000,pairs,cycleSeconds:runs?cycleMs/runs/1000:null,runs};
}
G.PCGIANT={measure};
})(typeof window!=="undefined"?window:globalThis);
