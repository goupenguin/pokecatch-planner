// Offline NPC board model. Worker uses the 0.6.332 retention rule. Only the species and appearance time are
// simulated. The board cannot establish a real trade, a fee or a receipt.
'use strict';
if(typeof module!=='undefined'&&!globalThis.PCP){
  globalThis.self??=globalThis;
  require('../chrome/core.js');
}
const sequence221=key=>globalThis.PCP.marketSequence221(key);
const climate221=hour=>globalThis.PCP.marketClimate221(hour);
// SHINY_NEW is a retention curve by tier, not an order acceptance rate.
const keepCurve440=[[.15,1],[.3,.45],[.5,.23],[.7,.16],[.9,.23]];
function keepNew440(share){
  if(share<=keepCurve440[0][0])return keepCurve440[0][1];
  for(let i=1;i<keepCurve440.length;i++){
    const [hi,b]=keepCurve440[i];
    if(share<=hi){
      const [lo,a]=keepCurve440[i-1];
      return a+(b-a)*(share-lo)/(hi-lo);
    }
  }
  return keepCurve440[keepCurve440.length-1][1];
}
function weighted221(ids,weight){
  if(!ids.length)return null;
  let total=0;
  const ends=ids.map(id=>total+=weight(id));
  return random=>{
    const x=random()*total;
    let lo=0,hi=ids.length-1;
    while(lo<hi){const mid=(lo+hi)>>>1;if(ends[mid]<x)lo=mid+1;else hi=mid}
    return ids[lo];
  };
}
// Historical Node replay for the six archived 0.6.313 board digests.
function schedule221(S,data,market,now,minutes=180){
  return board221(S,data,market,now,minutes,keepNew440);
}
// WORLD_TRADE.SHINY_NEW has one knot [[0, .15]]. Both ends clamp to it.
function keepNew332(){return .15}
function schedule332(S,data,market,now,minutes=180){
  return board221(S,data,market,now,minutes,keepNew332);
}
function board221(S,data,market,now,minutes,retention){
  if(!S?.trainer?.id||!S.dex||!Array.isArray(S.mons)||S.link)
    throw Error(S?.link?'跨区连接中，暂不推算分区报价':'请先同步训练家、盒子与图鉴');
  const {score,forms}=market,{sp}=data,tiers=data.market72.tiers;
  const base=id=>sp[id]?.b||id,normal=id=>S.dex[id]?.n===1||S.dex[base(id)]?.n===1;
  const known=new Set();
  for(const [id,d] of Object.entries(S.dex))if(d?.shiny){known.add(+id);known.add(base(+id))}
  const wanted=(S.tradeWish||[]).filter(w=>w&&(score[w.id]||forms[base(w.id)]?.includes(w.id)));
  const quests=new Set([442,479,47901,47902,47903,47904,47905,636,637,610,611,612,17201]);
  const team=new Set(S.team||[]),standing=S.mons.filter(m=>team.has(m.uid)&&m.hp!==0);
  const held=new Set(),bright=new Set();
  for(const m of [...S.mons,...(S.pension?.mons||[]).map(x=>x.mon)]){
    if(!m||m.fav||m.id===17201||m.shiny&&m.id===132||m===standing[0]&&standing.length===1||
      quests.has(m.id)&&S.dex[m.id]?.n!==1||!score[base(m.id)]||m.id!==base(m.id)&&!forms[base(m.id)]?.includes(m.id))continue;
    held.add(m.id);if(m.shiny)bright.add(m.id);
  }
  const ids=Object.keys(score).map(Number),sorted=ids.slice().sort((x,y)=>score[y]-score[x]);
  const median=sorted[sorted.length-1-(sorted.length>>1)],hot=Math.round(ids.length*.1);
  const density={};
  sorted.forEach((id,i)=>density[id]=i<hot?14-7*i/(hot-1):Math.min(10,5*Math.pow(score[median]/score[id],.8)));
  const per=ids.reduce((sum,id)=>sum+density[id],0)/90;
  const draw=weighted221(ids,id=>density[id]);
  const bins=[0,1,2].map(t=>{
    const group=ids.filter(id=>tiers[id]===t),seen=group.filter(id=>known.has(id));
    const all=weighted221(group,id=>score[id]),share=group.length?seen.length/group.length:0;
    const shinyList=[...bright].filter(id=>tiers[id]===t);
    return {all,missing:weighted221(group.filter(id=>!held.has(id)),id=>score[id])||all,
      box:[...held].filter(id=>tiers[id]===t),shiny:shinyList,shinySet:new Set(shinyList),
      accept:.1*Math.max(.15,share),keep:retention(share),
      lack:weighted221(group.filter(id=>!known.has(id)),id=>score[id]),registered:weighted221(group.filter(normal),id=>density[id]),
      duplicates:seen.filter(normal)};
  });
  const until=now+minutes*60000,rows=[],hours=[],uid=S.trainer.id;
  const pick=(a,r)=>a[Math.floor(r()*a.length)];
  // Both pools come from sets. Skip the single excluded slot without
  // allocating a filtered copy on every quote, preserving order and draws.
  const hasOther=(a,id)=>a.length>1||a.length===1&&a[0]!==id;
  function pickOther(a,id,r){
    const skip=a.indexOf(id);
    if(skip<0)return pick(a,r);
    const pos=Math.floor(r()*(a.length-1));
    return a[pos>=skip?pos+1:pos];
  }
  for(let h=Math.floor(now/3600000);h*3600000<until;h++)hours.push({at:h*3600000,level:climate221(h)});
  for(let minute=Math.floor(now/60000);minute*60000<until;minute++){
    const level=hours[Math.floor(minute/60)-Math.floor(now/3600000)].level;
    const boost=[.3,1,2,3][level];
    function one(r,index,id,wish){
      const t=tiers[base(id)],b=bins[t];if(!b)return;
      if(id===666)id=pick(forms[666],r);
      const family=base(id);
      // The request side consumes draws even when it will not be shown.
      let ask=hasOther(b.box,family)&&r()<.1?pickOther(b.box,family,r):b.missing(r);
      for(let n=0;n<6&&ask===family;n++)ask=(n<3?b.missing:b.all)(r);
      const variants=forms[family],key=minute+':'+index;
      const form=variants&&sequence221('form:'+key+':'+family);
      if(form&&family!==666&&(!wish||wish.id===family))id=pick(variants,form);
      const swap=!!form&&form()<.5;
      if(!swap&&ask===family)return;
      const at=minute*60000+Math.floor(r()*60000),life=Math.min(240,1-Math.log(1-r())*90);
      const shiny=wish?!!wish.shiny:r()<.2;
      r(); // level
      if(at<now||at>=until)return;
      let mystery=false;
      if(shiny){
        const tag=key+':'+id,acc=sequence221('sacc:'+tag),any=!swap&&sequence221('any:'+tag)()<.3;
        const stock=swap?variants.filter(x=>x!==id&&b.shinySet.has(x)):b.shiny;
        const possible=any||(swap?stock.length>0:hasOther(stock,family));
        const accepted=acc()<b.accept*boost&&possible;
        const duplicate=!accepted&&!swap&&!wish&&b.duplicates.length>1&&acc()<.08*boost&&possible;
        if(accepted||duplicate){if(!any)ask=swap?pick(stock,acc):pickOther(stock,family,acc)}
        else if(!swap||!variants.some(x=>x!==id&&!known.has(x))){
          if(swap)ask=family;
          if(b.lack)for(let n=0;n<6&&(n===0||base(ask)===family);n++)ask=b.lack(acc);
          if(base(ask)===family)return;
        }
        mystery=!swap&&!wish&&!duplicate&&!(accepted&&any)&&sequence221('myst:'+tag)()<.02;
        if(accepted&&!swap&&!wish&&!mystery&&!normal(id)&&b.registered){
          const lack=sequence221('lack:'+key);
          let next=b.registered(lack);
          for(let n=0;n<6&&next===base(ask);n++)next=b.registered(lack);
          const options=(forms[next]||[]).filter(normal);
          if(options.length)next=pick(options,lack);
          if(any||base(next)!==base(ask))id=next;
        }
        // Test the final offered family after the normal-dex replacement. A
        // reroll starts its own lack stream, even if we drew from one above.
        if(duplicate||accepted&&!swap&&!wish&&b.duplicates.length>1&&
            (mystery||!known.has(base(id)))&&sequence221('new:'+key)()>=b.keep){
          mystery=false;
          const list=b.duplicates.filter(x=>x!==base(ask)&&x!==family);
          if(list.length)id=pick(list,sequence221('lack:'+key));
        }
      }
      rows.push({at,end:Math.floor(at+60000*life),tier:t,id:mystery?0:id,shiny,wish:!!wish,
        missing:!mystery&&(shiny?!known.has(id):!normal(id))});
    }
    const r=sequence221('world:'+minute+':'+uid),count=Math.floor(per)+(r()<per%1?1:0);
    for(let i=0;i<count;i++)one(r,i,draw(r));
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
if(typeof module!=='undefined')module.exports={schedule221,schedule332,keepNew332,climate221,clampMinutes221};
else self.onmessage=async ({data})=>{
  try{
    const root=self.__PCP_BASE||'';
    if(!self.PCP)importScripts(root+'core.js');
    data221??=Promise.all(['species','market221'].map(k=>fetch(root+'data/'+k+'.json').then(x=>x.json())));
    const [species,market]=await data221;
    const now=data?.now!=null&&Number.isFinite(Number(data.now))?Number(data.now):Date.now();
    postMessage(schedule332(PCP.unpack(JSON.parse(data.raw)),species,market,now,clampMinutes221(data?.minutes)));
  }catch(e){
    const msg=e?.message||'';
    if(!/^(跨区|请先)/.test(msg))data221=null;
    postMessage({error:/^(跨区|请先)/.test(msg)?msg:'未能读取本地交换数据，请重试'});
  }
};
