'use strict';
// Local public client in an offline VM only. Expose the real board's two
// per-minute generators to avoid its time-sliced UI and live trade endpoints.
const assert=require('node:assert/strict'),path=require('node:path');
const {loadOfficialBundle}=require('../scripts/audit-official569.cjs');
const {schedule221}=require('../chrome/market221.js');
const species=require('../chrome/data/species.json'),market=require('../chrome/data/market221.json');
const file=process.argv[2]||path.join(process.env.PCP_DIST633||'dist','public-0640-app.js');
const build=require('./client673.cjs').client(file),version=build.id;
assert(['0640','06354'].includes(version));
const modern=version==='0640';
const ids=Object.keys(market.score).map(Number);
const all=new Set([...ids,...Object.values(market.forms).flat()]);
const {win:a}=loadOfficialBundle(file,{instrument(src){
  const client=build.name,marker=','+client+'.Sfx=new Proxy';
  const from=src.indexOf(','+client+'.WORLD_POP='),to=src.indexOf(','+client+'.MarketFx=',from);
  assert(from>0&&to>from&&src.includes(marker));
  const harness=build.version==='0.6.41'?'Se=bright;const pool=Qe(regs,ok,"all");return {pool,batch:m=>V(m,pool,mine),wish:(m,i)=>b(m,pool,mine,i)}':
    build.version==='0.6.401'?'ye=bright;const pool=Be(regs,ok,"all");return {pool,batch:m=>q(m,pool,mine),wish:(m,i)=>k(m,pool,mine,i)}':
    modern?'Z=bright;const pool=Ve(regs,ok,"all");return {pool,batch:m=>A(m,pool,mine),wish:(m,i)=>w(m,pool,mine,i)}':
    'C=bright;const pool=Q(regs,ok,"all");return {pool,batch:m=>b(m,pool,mine),wish:(m,i)=>M(m,pool,mine,i)}';
  const extra=src.slice(from,to).replace('.WorldTrade={','.WorldTrade={bench(regs,ok,mine,bright){'+harness+'},');
  return src.replace(marker,()=>extra+marker);
}});
const g=a.Game,t=a.WorldTrade;
g.load();
const now=Date.parse('2026-12-31T08:22:01.123+08:00'),start=Math.floor(now/60000);
g.time=()=>now;a.Clock.now=()=>now;
const regs=['kanto','johto','hoenn','sinnoh','unova','kalos'];
const cases=[0,21,62,98,100,...(modern?[87]:[])],duration=+process.env.MIN736||60;
const report={cases:0,rows:0,shiny:0,wishes:0,more:0,can:0,unknown:0};
for(const share of cases){
 const raw={trainer:{id:'board736-'+share,since:700},dex:{},mons:[],team:[],client640:modern,client641:build.version==='0.6.41',market354:!modern,
   tradeWish:[{id:25,shiny:true},{id:7,shiny:false},{id:66603,shiny:true}]};
 const avoid=new Set([442,479,636,637,610,611,612,132]);
 for(const id of ids){
   const bright=(id*71)%100<share;
   raw.dex[id]={n:1,shiny:bright};
   if(id%4===1&&!avoid.has(id))raw.mons.push({uid:'m'+id,id,level:80,shiny:bright});
 }
 if(share===62)for(const id of [20101,66603,71001])if(all.has(id)){
   raw.dex[id]={n:1,shiny:true};
   raw.mons.push({uid:'m'+id,id,level:80,shiny:true});
 }
 if(share===87){
   raw.shinyNew=[];
   for(const id of ids){
     if(id%6===0)raw.dex[id].n=0;
     if(raw.dex[id].shiny&&id%3===0)raw.shinyNew.push([id,now+(id%5)*60000]);
   }
   raw.adv={gifts:{'egg:636':true,'axew-nest':true}};
   for(const id of [636,610,612]){raw.dex[id]={n:0,shiny:true};raw.mons.push({id,shiny:true,level:80,uid:'quest'+id})}
   raw.team=[raw.mons[0].uid,raw.mons[1].uid];
   raw.mons[0].hp=20;raw.mons[1].hp=0;raw.mons[2].fav=true;
   raw.pension={mons:[{sup:true,at:now-1000,mon:{id:113,shiny:true,level:80,uid:'supp'}}]};
   raw.mons=raw.mons.filter(m=>m.id!==113);
 }
 Object.assign(g.S,{shinyNew:[],adv:{gifts:{}},pension:{mons:[]}},raw);
 const last=g.roadLastUid();
 const eligible=raw.mons.filter(m=>!g.tradeBlock(m,{last}));
 if(share===87){
   assert.equal(last,raw.team[0]);
   assert.equal(eligible.some(m=>m.fav||m.uid===last),false);
   assert(g.supportLeft('supp')>0);
 }
 const mine=[...new Set(eligible.map(m=>m.id))],bright=[...new Set(eligible.filter(m=>m.shiny).map(m=>m.id))];
 const ok=id=>{
   const mon=g.DEX[id],quest=a.CONFIG.ONLINE_TRADE.QUEST.includes(id);
   return mon&&!mon.legendary&&!mon.mythical&&!mon.unique&&(!mon.mega&&g.questTrade(id,false)||quest&&id!==17201&&raw.dex[id]?.n!==1);
 };
 const gen=t.bench(regs,ok,mine,bright);
 assert.deepEqual([...gen.pool.pool],ids);
 const source=JSON.stringify(raw);
 const expected=[],end=now+duration*60000;
 for(let m=start;m*60000<end;m++){
   const batch=gen.batch(m);
   for(const x of [...batch,...raw.tradeWish.flatMap(w=>[...gen.wish(m,w)])]){
     if(x.from<now||x.from>=end)continue;
     const offer=x.give_id||x.rep;
     const base=id=>a.FORMS.baseOf(id)??id;
     const can=x.want_id?(x.give_shiny?bright:mine).includes(x.want_id):bright.some(id=>g.tierIndex(id)===t.tier(offer)&&base(id)!==base(offer)&&(!x.min||t.shinyScore(id)>=x.min));
     const wish=x.id.includes('-w');
     const missing=x.give_shiny?!!x.give_id&&!g.shinyGot(x.give_id):raw.dex[x.give_id]?.n!==1&&raw.dex[base(x.give_id)]?.n!==1;
     expected.push([x.from,Date.parse(x.expires_at),t.tier(offer),x.give_id,x.give_shiny,wish,x.want_id,!x.want_id,can,x.min?Math.round(x.min*100)/100:0,missing]);
     report.shiny+=+x.give_shiny;report.more+=+x.id.includes('-x');report.wishes+=+wish;report.can+=+can;report.unknown+=+!x.give_id;
   }
 }
 expected.sort((a,b)=>a[0]-b[0]);
 const board=schedule221(raw,species,market,now,duration);
 const compact=PCP.packMarket718(board);
 assert(PCP.marketBlocks718(compact,now,end));
 assert.deepEqual(PCP.marketSlice718(compact,now,end),board);
 const actual=board.rows.map(r=>[r.at,r.end,r.tier,r.id,!!r.shiny,r.wish,r.want,r.any,r.can,r.minScore,r.missing]);
 assert.equal(JSON.stringify(raw),source);
 const first=expected.findIndex((r,i)=>JSON.stringify(r)!==JSON.stringify(actual[i]));
 if(first!==-1)console.error({share,first,expected:expected[first],actual:actual[first],sizes:[expected.length,actual.length]});
 assert.equal(first,-1);assert.equal(actual.length,expected.length);
 report.cases++;report.rows+=actual.length;
}
assert(report.shiny&&report.more&&report.can&&report.unknown);
console.log('PASS',version,'NPC board',JSON.stringify(report));
