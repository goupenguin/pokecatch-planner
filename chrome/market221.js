// Offline NPC board model. Only the species, requirements and appearance time are
// simulated. The board cannot establish a real trade, a fee or a receipt.
'use strict';
if(typeof module!=='undefined'&&!globalThis.PCP){
  globalThis.self??=global;
  require('./core.js');
}
const sequence221=key=>globalThis.PCP.marketSequence221(key);
const climate221=hour=>globalThis.PCP.marketClimate221(hour);
const SHINY_NEW_KEEP=0.15,NORMAL_BAND=1.8,SHINY_BAND=1.8,LOG_NBAND=Math.log(NORMAL_BAND),LOG_SBAND=Math.log(SHINY_BAND);
const isLastReg221=id=>id>=650&&id<=721;
function fnvInit221(str){
  let n=2166136261;
  for(let i=0;i<str.length;i++)n=Math.imul(n^str.charCodeAt(i),16777619);
  return n;
}
function fnvFold221(h,str){
  for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);
  return h;
}
function fnvFoldInt221(h,num){
  if(num<10)return Math.imul(h^(48+num),16777619);
  if(num<100){h=Math.imul(h^(48+((num/10)|0)),16777619);return Math.imul(h^(48+(num%10)),16777619)}
  return fnvFold221(h,String(num));
}
function mul32Once221(n){
  n=(n+0x6d2b79f5)|0;
  let x=Math.imul(n^(n>>>15),n|1);
  x^=x+Math.imul(x^(x>>>7),x|61);
  return ((x^(x>>>14))>>>0)/4294967296;
}
function weighted221(ids,weight){
  if(!ids.length)return null;
  const n=ids.length,ends=new Float64Array(n);
  let total=0;
  for(let i=0;i<n;i++){total+=weight(ids[i]);ends[i]=total}
  return random=>{
    const x=random()*total;
    let lo=0,hi=n-1;
    while(lo<hi){const mid=(lo+hi)>>>1;if(ends[mid]<x)lo=mid+1;else hi=mid}
    return ids[lo];
  };
}
function makeBandTable221(ids,weightFn){
  if(!ids.length)return null;
  const sorted=ids.slice().sort((a,b)=>weightFn(a)-weightFn(b));
  const n=sorted.length,sc=new Float64Array(n),cum=new Float64Array(n);
  let tot=0;
  for(let i=0;i<n;i++){const w=weightFn(sorted[i]);sc[i]=w;tot+=w;cum[i]=tot}
  const meta=new Array(800);
  return {ids:sorted,sc,cum,tot,meta};
}
function bandMeta221(tbl,saScore,family){
  let m=tbl.meta[family];
  if(m)return m;
  const n=tbl.ids.length,sc=tbl.sc;
  const lb=val=>{let lo=0,hi=n;while(lo<hi){const mid=(lo+hi)>>>1;if(sc[mid]<val)lo=mid+1;else hi=mid}return lo};
  const lo=lb(saScore/NORMAL_BAND),hi=lb(saScore*NORMAL_BAND*(1+1e-9))-1;
  const baseCum=lo?tbl.cum[lo-1]:0,span=lo<=hi?tbl.cum[hi]-baseCum:0;
  let fallback=null,bestDist=Infinity;
  for(const idx of [lo-2,lo-1,lo,hi,hi+1,hi+2]){
    if(idx<0||idx>=n||tbl.ids[idx]===family)continue;
    const d=Math.abs(Math.log(sc[idx]/saScore));
    if(d<bestDist){bestDist=d;fallback=tbl.ids[idx]}
  }
  m={lo,hi,baseCum,span,fallback};
  tbl.meta[family]=m;
  return m;
}
function pickNormalBand221(tbl,saScore,family,hNband){
  if(!tbl||!tbl.ids.length)return null;
  const m=bandMeta221(tbl,saScore,family);
  if(m.lo<=m.hi){
    let st=hNband;
    const cum=tbl.cum,ids=tbl.ids,mLo=m.lo,mHi=m.hi,bc=m.baseCum,spn=m.span;
    for(let k=0;k<6;k++){
      st=(st+0x6d2b79f5)|0;
      let x=Math.imul(st^(st>>>15),st|1);
      x^=x+Math.imul(x^(x>>>7),x|61);
      const target=bc+(((x^(x>>>14))>>>0)/4294967296)*spn;
      let a=mLo,b=mHi;
      while(a<b){const mid=(a+b)>>>1;if(cum[mid]<target)a=mid+1;else b=mid}
      if(ids[a]!==family)return ids[a];
    }
  }
  return m.fallback;
}
const FN_NBAND=fnvInit221('nband:');
const FN_ANY=fnvInit221('any:');
const FN_MYST=fnvInit221('myst:');
const FN_NEW=fnvInit221('new:');
const FN_BAND=fnvInit221('band:');
const FN_LACK=fnvInit221('lack:');
// Both 0.6.354 and 0.6.40 rank eligible species independently. Filtering
// a species out must not shuffle any of the surviving candidates.
function stableOffer736(list,seed,skip,other){
  let best=-1,id;
  for(let i=0;i<list.length;i++){
    const candidate=list[i];
    if(candidate===skip||candidate===other)continue;
    let n=Math.imul(seed^Math.imul(candidate,2654435761),2246822507);
    n=Math.imul(n^(n>>>13),3266489909);
    const weight=(n^(n>>>16))>>>0;
    if(weight>best){best=weight;id=candidate}
  }
  return id;
}
function schedule221(S,data,market,now,minutes=180,scoreAt=now,inventoryAt=scoreAt){
  if(!S?.trainer?.id||!S.dex||!Array.isArray(S.mons)||S.link)
    throw Error(S?.link?'跨区连接中，暂不推算分区报价':'请先同步训练家、盒子与图鉴');
  const modern=S.client640===true||S.market354===true;
  const {forms}=market,{sp}=data,tiers=data.market72.tiers;
  const score=S.client640?globalThis.PCP.marketScores736(market.score):market.score;
  const base=id=>id<800?id:(sp[id]?.b||id);
  const normalArr=new Uint8Array(800),knownArr=new Uint8Array(800),tierArr=new Int8Array(800).fill(-1);
  const scoreArr=new Float64Array(800),sScoreArr=new Float64Array(800);
  const known=new Set();
  for(const [k,d] of Object.entries(S.dex)){
    const id=+k,b=base(id);
    if(d?.n===1&&b<800)normalArr[b]=1;
    if(d?.shiny){known.add(id);known.add(b);if(b<800)knownArr[b]=1}
  }
  const normal=id=>id<800?normalArr[id]===1:(S.dex[id]?.n===1||normalArr[base(id)]===1);
  const sScoreOf=id=>{const b=base(id);if(b<800){let v=sScoreArr[b];if(!v){v=globalThis.PCP.shinyScore563(b,scoreAt);sScoreArr[b]=v}return v}return globalThis.PCP.shinyScore563(b,scoreAt)};
  const quests=new Set([442,479,47901,47902,47903,47904,47905,636,637,610,611,612,17201]);
  // Official 0.6.332 OnlineTrade o() passes all game-open regions (Kanto..Kalos).
  const ids=Object.keys(score).map(Number);
  const poolSet=new Set(ids);
  for(const id of ids){
    if(id<800){tierArr[id]=globalThis.PCP.marketTier736(id,tiers,S.client640);scoreArr[id]=score[id];sScoreArr[id]=globalThis.PCP.shinyScore563(id,scoreAt)}
  }
  const activeForms=forms||{};
  const wanted=(S.tradeWish||[]).filter(w=>w&&(poolSet.has(w.id)||activeForms[base(w.id)]?.includes(w.id)));
  const team=new Set(S.team||[]),standing=S.mons.filter(m=>team.has(m.uid)&&m.hp!==0);
  const held=new Set(),bright=new Set(),heldArr=new Uint8Array(800);
  const pension=(S.pension?.mons||[]).filter(x=>!modern||!x?.sup||globalThis.PCP.penUntil836(x,S.client641,inventoryAt)<=inventoryAt);
  for(const m of [...S.mons,...pension.map(x=>x.mon)]){
    if(!m||m.fav||m.id===17201||m.shiny&&m.id===132||m===standing[0]&&standing.length===1||
      modern&&team.size===1&&team.has(m.uid)||
      quests.has(m.id)&&S.dex[m.id]?.n!==1&&!(modern&&m.shiny&&globalThis.PCP.tradeQuest736(m.id,S))||!poolSet.has(base(m.id))||
      m.id!==base(m.id)&&!activeForms[base(m.id)]?.includes(m.id))continue;
    held.add(m.id);if(m.id<800)heldArr[m.id]=1;if(m.shiny)bright.add(m.id);
  }
  const sorted=ids.slice().sort((x,y)=>score[y]-score[x]);
  const median=sorted[sorted.length-1-(sorted.length>>1)],hot=Math.round(ids.length*.1);
  const density=new Float64Array(800);
  let perSum=0;
  for(let i=0;i<sorted.length;i++){
    const id=sorted[i],d=i<hot?14-7*i/Math.max(1,hot-1):Math.min(10,5*Math.pow(score[median]/score[id],.8));
    density[id]=d;perSum+=d;
  }
  const per=perSum/90;
  const draw=weighted221(ids,id=>density[id]);
  const bins=[0,1,2].map(t=>{
    const group=ids.filter(id=>tierArr[id]===t),seen=group.filter(id=>knownArr[id]===1);
    const all=weighted221(group,id=>scoreArr[id]),share=group.length?seen.length/group.length:0;
    const missIds=group.filter(id=>!held.has(id));
    const missing=weighted221(missIds,id=>scoreArr[id])||all;
    const shinyList=[...bright].filter(id=>tierArr[modern?id:base(id)]===t);
    const shinyScores=shinyList.map(sScoreOf);
    const shinyBases=shinyList.map(base);
    const box=[...held].filter(id=>tierArr[modern?id:base(id)]===t);
    return {
      group,all,missing,normalBandTbl:makeBandTable221(missIds.length?missIds:group,id=>scoreArr[id]),
      box,boxBandCache:new Array(800),shiny:shinyList,shinyScores,shinyBases,shinySet:new Set(shinyList),shinyBandCache:new Array(800),
      accept:.1*Math.max(.15,share),keep:SHINY_NEW_KEEP,
      lack:weighted221(group.filter(id=>knownArr[id]===0),id=>sScoreOf(id)),
      allShiny:modern?weighted221(group,sScoreOf):null,
      registered:modern?null:weighted221(group.filter(id=>normalArr[id]===1),id=>density[id]),
      duplicates:modern?seen:seen.filter(id=>normalArr[id]===1),
      kalosLack:group.filter(x=>isLastReg221(x)&&knownArr[x]===0)
    };
  });
  // The game excludes new shiny registrations until the next whole minute
  // when constructing an offer. "Missing" still describes the live dex.
  const latest=new Map();
  if(modern&&Array.isArray(S.shinyNew))for(const row of S.shinyNew){
    const id=+row?.[0],minute=Math.floor(row?.[1]/60000);
    if(known.has(id)&&minute>=Math.floor(now/60000))latest.set(id,Math.max(latest.get(id)||0,minute));
  }
  const boundary=latest.size?new Set([Math.floor(now/60000),...[...latest.values()].map(m=>m+1)]):null;
  let recent;
  function updateKnown(minute){
    recent=new Set();
    for(const [id,at] of latest){
      if(at>=minute)recent.add(id);
      if(id<800)knownArr[id]=+(at<minute);
    }
    for(const b of bins){
      const seen=b.group.filter(id=>knownArr[id]);
      b.duplicates=seen;
      b.accept=.1*Math.max(.15,seen.length/b.group.length);
      b.lack=weighted221(b.group.filter(id=>!knownArr[id]),sScoreOf);
      b.kalosLack=b.group.filter(id=>isLastReg221(id)&&!knownArr[id]);
      b.shinyBandCache.fill(undefined);
    }
  }
  const until=now+minutes*60000,rows=[],hours=[],uid=S.trainer.id;
  const pick=(a,r)=>a[Math.floor(r()*a.length)];
  const hasOther=(a,id)=>a.length>1||a.length===1&&a[0]!==id;
  function pickOther(a,id,r){
    const skip=a.indexOf(id);
    if(skip<0)return pick(a,r);
    const pos=Math.floor(r()*(a.length-1));
    return a[pos>=skip?pos+1:pos];
  }
  const h0=Math.floor(now/3600000);
  for(let h=h0;h*3600000<until;h++)hours.push({at:h*3600000,level:climate221(h)});
  for(let minute=Math.floor(now/60000);minute*60000<until;minute++){
    if(boundary?.has(minute))updateKnown(minute);
    const level=hours[Math.floor(minute/60)-h0].level;
    const boost=[.3,1,2,3][level];
    const minStr=String(minute)+':';
    const hNbandMin=fnvFold221(FN_NBAND,minStr);
    const hAnyMin=fnvFold221(FN_ANY,minStr);
    const hMystMin=fnvFold221(FN_MYST,minStr);
    const hNewMin=fnvFold221(FN_NEW,minStr);
    const hBandMin=fnvFold221(FN_BAND,minStr);
    const hLackMin=fnvFold221(FN_LACK,minStr);
    function one(r,index,id,wish,extra=false){
      const family0=base(id),t=tierArr[family0],b=bins[t];if(!b||b.group.length<2)return;
      if(id===666&&activeForms[666])id=pick(activeForms[666],r);
      const family=family0;
      const hasBox=hasOther(b.box,family);
      const fromHeld=hasBox&&r()<.1;
      let ask=fromHeld?pickOther(b.box,family,r):b.missing(r);
      for(let n=0;n<6&&ask===family;n++)ask=(n<3?b.missing:b.all)(r);
      const variants=activeForms[family];
      let swap=false;
      if(variants){
        const form=sequence221('form:'+minStr+index+':'+family);
        if(family!==666&&(!wish||wish.id===family))id=pick(variants,form);
        swap=form()<.5;
        if(swap){
          const alt=variants.filter(x=>x!==id),own=alt.filter(x=>held.has(x));
          ask=own.length&&form()<.1?pick(own,form):pick(alt,form);
        }
      }
      if(!swap&&ask===family)return;
      const at=minute*60000+Math.floor(r()*60000),life=Math.min(240,1-Math.log(1-r())*90);
      const shiny=wish?!!wish.shiny:extra||r()<.2;
      r(); // level
      if(at<now||at>=until)return;
      const isIntIdx=typeof index==='number';
      if(!shiny){
        if(!swap){
          const hNb=isIntIdx?fnvFoldInt221(hNbandMin,index):fnvFold221(hNbandMin,index);
          if(fromHeld){
            let inBand=b.boxBandCache[family];
            if(!inBand){
              const saScore=scoreArr[family];
              inBand=b.box.filter(x=>base(x)!==family&&Math.abs(Math.log(scoreArr[base(x)]/saScore))<=LOG_NBAND);
              b.boxBandCache[family]=inBand;
            }
            if(inBand.length)ask=inBand[Math.floor(mul32Once221(hNb)*inBand.length)];
          }else{
            const picked=pickNormalBand221(b.normalBandTbl,scoreArr[family],family,hNb);
            if(picked!=null)ask=picked;
          }
        }
        rows.push({at,end:Math.floor(at+60000*life),tier:t,id,shiny:false,wish:!!wish,
          want:ask,any:false,can:ask<800?heldArr[ask]===1:held.has(ask),minScore:0,missing:!normal(id)});
        return;
      }
      // Shiny path (~20% of offers)
      const hAnyId=fnvFoldInt221(Math.imul((isIntIdx?fnvFoldInt221(hAnyMin,index):fnvFold221(hAnyMin,index))^58,16777619),id);
      let mystery=false,rejected=false,duplicate=false,any=!swap&&mul32Once221(hAnyId)<.3;
      const key=minStr+index;
      const acc=sequence221('sacc:'+key+':'+id);
      const stock=swap?variants.filter(x=>x!==id&&b.shinySet.has(x)):modern?b.shiny:b.shiny.filter(x=>base(x)!==family);
      const possible=any||(modern&&!swap?hasOther(stock,family):stock.length>0);
      if(acc()<b.accept*boost&&possible){
        if(!any)ask=modern?stableOffer736(stock,fnvInit221('own:'+key),swap?id:family):pick(stock,acc);
      }else if(!swap&&!wish&&b.duplicates.length>1&&acc()<.08*boost&&possible){
        if(!any)ask=modern?stableOffer736(stock,fnvInit221('own:'+key),swap?id:family):pick(stock,acc);
        duplicate=true;
      }else{
        any=false;rejected=true;
        const missingVar=swap?variants.filter(x=>x!==id&&(!known.has(x)||recent?.has(x))):null;
        if(swap&&missingVar.length)ask=pick(missingVar,acc);
        else if(b.lack)for(let n=0;n<6&&(n===0||base(ask)===family);n++){
          let wanted;
          if(modern)for(let j=0;j<40;j++){
            const trial=b.allShiny(acc);
            if(!knownArr[trial]){wanted=trial;break}
          }
          ask=wanted??b.lack(acc);
        }
        if(!(swap&&missingVar?.length)&&base(ask)===family)return;
      }
      if(!any&&!swap&&!wish&&!duplicate){
        const hMystId=fnvFoldInt221(Math.imul((isIntIdx?fnvFoldInt221(hMystMin,index):fnvFold221(hMystMin,index))^58,16777619),id);
        mystery=mul32Once221(hMystId)<.02;
      }
      if(!modern&&!swap&&!mystery&&!wish&&!rejected&&!duplicate&&!normal(id)&&b.registered){
        const lack=sequence221('lack:'+key);
        let next=b.registered(lack);
        for(let n=0;n<6&&next===base(ask);n++)next=b.registered(lack);
        const options=(activeForms[next]||[]).filter(normal);
        if(options.length)next=pick(options,lack);
        if(any||base(next)!==base(ask))id=next;
      }
      let demoted=false;
      if(!rejected&&!duplicate&&!swap&&!wish&&(mystery||knownArr[base(id)]===0)){
        const hNew=isIntIdx?fnvFoldInt221(hNewMin,index):fnvFold221(hNewMin,index);
        if(extra||mul32Once221(hNew)>=b.keep){duplicate=demoted=true;mystery=false}
      }
      if(duplicate){
        const hL=isIntIdx?fnvFoldInt221(hLackMin,index):fnvFold221(hLackMin,index);
        const list=modern?b.duplicates:b.duplicates.filter(x=>x!==base(ask)&&x!==family);
        const next=modern?stableOffer736(list,hL,base(ask),family):list[Math.floor(mul32Once221(hL)*list.length)];
        if(next!=null)id=next;
        else if(demoted)return;
      }
      let minScore=0,can=false;
      if(!rejected&&!swap&&!mystery){
        const saBase=base(id);
        let sb=b.shinyBandCache[saBase];
        if(!sb){
          const isLast=isLastReg221(saBase),saSc=sScoreOf(saBase);
          const inBand=[];
          let maxOther=0,closest=null,closestD=Infinity,hasAnyOther=false;
          for(let k=0;k<b.shiny.length;k++){
            if(b.shinyBases[k]===saBase)continue;
            hasAnyOther=true;
            const sc=b.shinyScores[k];
            if(sc>maxOther)maxOther=sc;
            const d=Math.abs(Math.log(saSc/sc));
            if(d<=LOG_SBAND)inBand.push(b.shiny[k]);
            if(d<closestD){closestD=d;closest=b.shiny[k]}
          }
          const minS=isLast?saSc/SHINY_BAND:(hasAnyOther?Math.min(saSc/SHINY_BAND,maxOther):0);
          const anyCan=minS>0?(maxOther>=minS):hasAnyOther;
          const kalosAlt=isLast&&!inBand.length?b.kalosLack.filter(x=>x!==saBase):null;
          sb={isLast,inBand,closest,hasAnyOther,minS,anyCan,kalosAlt};
          b.shinyBandCache[saBase]=sb;
        }
        if(any){
          minScore=sb.minS;can=sb.anyCan;
        }else if(sb.hasAnyOther){
          const hB=isIntIdx?fnvFoldInt221(hBandMin,index):fnvFold221(hBandMin,index);
          if(!sb.inBand.length&&sb.isLast){
            if(!sb.kalosAlt.length)return;
            ask=modern?stableOffer736(sb.kalosAlt,hB):sb.kalosAlt[Math.floor(mul32Once221(hB)*sb.kalosAlt.length)];
            can=false;
          }else{
            ask=sb.inBand.length?(modern?stableOffer736(sb.inBand,hB):sb.inBand[Math.floor(mul32Once221(hB)*sb.inBand.length)]):sb.closest;
            can=true;
          }
        }
      }else{
        can=any?hasOther(b.shiny,base(id)):(modern?bright:b.shinySet).has(ask);
      }
      rows.push({at,end:Math.floor(at+60000*life),tier:t,id:mystery?0:id,shiny:true,wish:!!wish,
        want:any?0:ask,any:!!any,can:!!can,minScore:minScore?Math.round(minScore*100)/100:0,
        missing:!mystery&&!known.has(id)});
    }
    const r=sequence221('world:'+minStr+uid),count=Math.floor(per)+(r()<per%1?1:0);
    for(let i=0;i<count;i++)one(r,i,draw(r));
    if(modern){
      const more=sequence221('more:'+minStr+uid),rate=per*.2*3;
      const n=Math.floor(rate)+(more()<rate%1?1:0);
      for(let i=0;i<n;i++)one(more,'x'+i,draw(more),null,true);
    }
    for(const w of wanted){
      const suffix=w.id+(w.shiny?'s':''),wr=sequence221('wish:'+minute+'|'+suffix+':'+uid);
      if(wr()<.032*(w.shiny?.2:1))one(wr,'w'+suffix,w.id,w);
    }
  }
  return {now,until,hours,rows:rows.sort((a,b)=>a.at-b.at)};
}
function clampMinutes221(minutes){
  if(minutes===undefined||minutes===null||minutes==='')return 180;
  const n=Number(minutes);
  return Number.isFinite(n)?Math.max(0,Math.min(2880,n)):180;
}
let data221=null;
if(typeof module!=='undefined')module.exports={schedule221,climate221,clampMinutes221};
else self.onmessage=async ({data})=>{
  try{
    const root=self.__PCP_BASE||'';
    if(!self.PCP)importScripts(root+'core.js');
    data221??=Promise.all(['species','market221'].map(k=>fetch(root+'data/'+k+'.json').then(x=>x.json())));
    const [species,market]=await data221;
    const now=data?.now!=null&&Number.isFinite(Number(data.now))?Number(data.now):Date.now();
    // A new tail can start after the daily score change. Full-board weights
    // are evaluated at the requested window's start, not at the tail.
    const at=data.compact718&&Number.isFinite(data.scoreAt)?data.scoreAt:now;
    const raw=PCP.unpack(JSON.parse(data.raw));
    raw.client640=data.client640===true;
    raw.client641=data.client641===true;
    raw.market354=data.market354===true;
    const board=schedule221(raw,species,market,now,clampMinutes221(data?.minutes),at,Date.now());
    postMessage(data.compact718?PCP.packMarket718(board):board);
  }catch(e){
    const msg=e?.message||'';
    if(!/^(跨区|请先)/.test(msg))data221=null;
    postMessage({error:/^(跨区|请先)/.test(msg)?msg:'未能读取本地交换数据，请重试'});
  }
};
