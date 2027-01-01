// Only the planner loads this view. The game save and the combat engines stay read-only here.
(function(G){
'use strict';
const P=G.PCP, roman=['','I','II','III','IV','V'], levels=[400,2000,4000];
const regions={kanto:[13,'Maître'],johto:[29,'Maître Johto'],hoenn:[47,'Maître Hoenn'],sinnoh:[64,'Maître Sinnoh'],unova:[82,'Maître Unys'],kalos:[100,'Maître Kalos']};
const roams=new Set([243,244,245,380,381,481,641,642]);
const dayOnly=new Set([483,643,648,716,49201]),nightOnly=new Set([484,644,64801,717,492]);
const deoxys=[386,38601,38602,38603],genesect=[649,64901,64902,64903,64904];
const itemRules={487:[['griseous-orb','白金宝珠']],720:[['prison-bottle','惩戒之壶']],
  649:[['burn-drive','火焰卡带'],['douse-drive','水流卡带'],['shock-drive','闪电卡带'],['chill-drive','冰冻卡带']]};
const kinds={boss:'精英首领',roam:'游走首领',mega:'超级团战',league:'地区联盟'};
const typeName=t=>P.TYPE_ZH?.[String(t).toLowerCase()]||t;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const allTiers=[1,2,3,4,5];
function weeklyForm(at){
  const date=new Date(at),monday=Math.floor(at/86400000)-(date.getUTCDay()+6)%7;
  return deoxys[Math.floor(monday/7)%4];
}
function windowReason(id,night,at){
  if(dayOnly.has(id)&&night)return '白天可打';
  if(nightOnly.has(id)&&!night)return '夜间可打';
  if(id===488||id===491){
    const phase=Date.parse(P.ugDate(at-8*3600000))/86400000%8,full=id===488;
    if(!night||!(full?[0,1]:[4,5]).includes(phase))return full?'满月夜可打':'新月夜可打';
  }
  return '';
}
function reward(id,t,mega,sp){
  const item=itemRules[id]?.[t-1];
  if(item)return {type:'item',title:item[1],item:item[0]};
  if(t===(mega?3:5))return {type:'frame',title:'头像框'};
  const types=sp[id]?.t||[],type=String((t===3||mega&&t===5)&&types[1]||types[0]||'').toLowerCase();
  return {type:'gem',gem:type+(mega?':4':':3'),title:typeName(type)+(mega?'至尊':'传说')+'宝石'};
}
function targets(s,D,C,at=Date.now()){
  const entries=[],sp=D.species.sp,regs=D.species.regions,story=s.story,receipts=s.elite876;
  const dex=new Set([...(s.dexCaught||[]),...(s.dexLost||[])]),shiny=new Set(s.dexShiny||[]),own=new Set();
  for(const m of s.mons||[])if(!m.borrowed&&!m.lent&&!String(m.u).startsWith('f:'))own.add(+m.i);
  const day=P.ugDate(at),event=P.megaEvent417(s.program8,day,s);
  const sync=!receipts||!s.client640||!story||!Array.isArray(story.badges)||s.lockOnly?'入口待核实':'';
  const under=sync||(!story.badges.includes('Forêt')?'需先解锁地下通道':'');
  const regionDone=k=>story?.unlocked>regions[k][0]||story?.badges?.includes(regions[k][1]);
  const owned=id=>dex.has(id)&&own.has(id);
  const missing=id=>dex.has(id)?'未持有该形态':'需先捕获普通形态';
  const gate=(id,mega,best)=>{
    if(sync)return sync;
    if(mega){
      if(!regionDone('kalos')&&!receipts.megaOpen)return '需核对卡洛斯联盟进度';
      if(!event||event.slot!==day||!event.ids?.includes(id))return '非当前团战';
      if(!event.ready.includes(id))return '需持有基础形态';
      if(!s.elite?.[id]?.mcCaught)return '需先完成普通捕获';
      return '';
    }
    if(under)return under;
    if(id===386){
      if(!deoxys.every(x=>dex.has(x)))return '需集齐四种形态';
      if(!receipts.items.includes('auroraticket')&&!best)return '船票待核实';
    }else if(!owned(id))return missing(id);
    return windowReason(id,s.bossNight,at);
  };
  for(const id of [...Object.keys(D.guides.legends).map(Number),...P.megaIds417]){
    if(C.bossZone(id)!==id||C.isDrive93(id))continue;
    const mega=P.megaIds417.includes(id),reg=C.bossRegion670(id),entry=s.elite?.[id],best=entry?.r?.t??entry?.t??0;
    const bid=id===386?weeklyForm(at):id,reason=gate(id,mega,best);
    const tiers=allTiers.map(t=>{
      const r=reward(id,t,mega,sp),got=receipts?.got?.[id]?.[t-1];
      const claimed=got===r.type[0]||r.type==='frame'&&!!got||r.item&&receipts?.items.includes(r.item);
      const state=!receipts?'待核实':claimed?'已领':best>=t?'待核实':'未领';
      return {...r,bid,t,state,key:bid+'/'+t};
    });
    const forms=id===386?deoxys:id===649?genesect:[id];
    const captures=forms.map(f=>{
      const drive=C.isDrive93(f),caught=id===386?!!receipts?.forms.includes(f):!!s.elite?.[f]?.cx?.caught;
      const locked=drive?under||(!entry?.cx?.caught?'先捕获本体异色':!owned(f)?missing(f):''):
        reason||(f!==bid?'非本周形态':best<5&&!entry?.cx?.won?'需先通过精英 V':'');
      return {bid:f,t:6,key:f+'/6',title:sp[f]?.n||String(f),registered:shiny.has(f),caught,reason:locked,open:!locked&&!caught};
    });
    entries.push({id,bid,reg,region:regs[reg]?.zh,kind:mega?'mega':roams.has(id)?'roam':'boss',
      name:sp[bid]?.n||String(id),best,reason,open:!reason,tiers,shiny:captures});
  }
  for(const reg of Object.keys(regions)){
    const gyms=D.story.chapters.filter(c=>c.league&&c.reg===reg).flatMap(c=>c.gyms);
    const best=s.league89?.tiers?.[reg]||0,region=regs[reg].zh;
    const reason=under||(!regionDone(reg)?'需先通过'+region+'联盟':s.league89?.active?'联盟挑战中':'');
    const types=[...new Set(gyms.map(g=>g.type))],tiers=allTiers.map(t=>{
      const gem=receipts?.league?.[reg]?.[t-1];
      const state=!receipts?'待核实':best<t?'未领':gem===null?'待选':types.includes(gem)?'已领':'待核实';
      const title=(state==='已领'?typeName(gem):'自选')+'传说宝石'+(t===5?' ＋ 头像框':'');
      return {type:'choice',title,types,state,t,reg,key:reg+'/'+t};
    });
    entries.push({id:reg,reg,region,name:region+'联盟',kind:'league',best,reason,open:!reason,tiers,shiny:[]});
  }
  return entries;
}
// Remaining tiers form a chain. A preview behind a failed, untested or locked
// stage must never make a reward available, even at the lowest threshold.
function progress(r,results,threshold){
  let next=r.best,block=null;
  const rewards=[];
  if(r.open)for(const cell of r.tiers.slice(r.best)){
    const result=results.get(cell.key);
    if(!result||!(result.win>0&&result.win>=threshold)){block=cell;break}
    next=cell.t;
    if(cell.state==='未领')rewards.push(cell);
  }
  return {next,block,rewards};
}
G.PCElite876={targets,progress,reward,weeklyForm,windowReason};
})(globalThis);
