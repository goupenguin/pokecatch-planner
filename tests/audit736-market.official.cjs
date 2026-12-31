'use strict';
// Local public client in an offline VM only. Expose the real board's two
// per-minute generators to avoid its time-sliced UI and live trade endpoints.
const assert=require('node:assert/strict'),path=require('node:path');
const {loadOfficialBundle}=require('../scripts/audit-official569.cjs');
const {schedule221}=require('../chrome/market221.js');
const species=require('../chrome/data/species.json'),market=require('../chrome/data/market221.json');
const file=process.argv[2]||path.join(process.env.PCP_DIST633||'dist','public-0640-app.js');
assert.equal(require('./client673.cjs').client(file).id,'0640');
const ids=Object.keys(market.score).map(Number);
const all=new Set([...ids,...Object.values(market.forms).flat()]);
const {win:a}=loadOfficialBundle(file,{instrument(src){
  const from=src.indexOf(',hs.WORLD_POP='),to=src.indexOf(',hs.MarketFx=',from);
  assert(from>0&&to>from&&src.includes(',hs.Sfx=new Proxy'));
  const extra=src.slice(from,to).replace('hs.WorldTrade={','hs.WorldTrade={bench(regs,ok,mine,bright){Z=bright;const pool=Ve(regs,ok,"all");return {pool,batch:m=>A(m,pool,mine),wish:(m,i)=>w(m,pool,mine,i)}},');
  return src.replace(',hs.Sfx=new Proxy',()=>extra+',hs.Sfx=new Proxy');
}});
const g=a.Game,t=a.WorldTrade;
g.load();
const now=Date.parse('2026-12-31T08:22:01.123+08:00'),start=Math.floor(now/60000);
g.time=()=>now;a.Clock.now=()=>now;
const regs=['kanto','johto','hoenn','sinnoh','unova','kalos'];
const cases=[0,21,62,98,100],duration=+process.env.MIN736||60;
const report={cases:0,rows:0,shiny:0,wishes:0,more:0,can:0,unknown:0};
for(const share of cases){
 const raw={trainer:{id:'board736-'+share,since:700},dex:{},mons:[],team:[],client640:true,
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
 Object.assign(g.S,raw,{shinyNew:[]});
 const mine=raw.mons.map(m=>m.id),bright=raw.mons.filter(m=>m.shiny).map(m=>m.id);
 const gen=t.bench(regs,id=>all.has(id),mine,bright);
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
 const actual=board.rows.map(r=>[r.at,r.end,r.tier,r.id,!!r.shiny,r.wish,r.want,r.any,r.can,r.minScore,r.missing]);
 assert.equal(JSON.stringify(raw),source);
 const first=expected.findIndex((r,i)=>JSON.stringify(r)!==JSON.stringify(actual[i]));
 if(first!==-1)console.error({share,first,expected:expected[first],actual:actual[first],sizes:[expected.length,actual.length]});
 assert.equal(first,-1);assert.equal(actual.length,expected.length);
 report.cases++;report.rows+=actual.length;
}
assert(report.shiny&&report.more&&report.can&&report.unknown);
console.log('PASS 0.6.40 NPC board',JSON.stringify(report));
