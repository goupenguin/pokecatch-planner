'use strict';
// Optional differential test. Supply a local hash-pinned public client.
// No downloads, actual saves, browser profile or persisted game state.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const file=process.argv[2];
if(!file){console.log('SKIP #55/76 optional local official fixture');process.exit(0)}
const raw=fs.readFileSync(file);
const hash=createHash('sha256').update(raw).digest('hex');
const current=require('./client673.cjs').byHash(hash);
const modern=current?.id==='0640';
const source=raw.toString('utf8');
let ctx={};
function legacy(){
assert.equal(hash,'ed54d3cde596c9e0a5de48061fb86935bd22705a10fcb1f356622d1901241d35');
const cut=source.indexOf('}(),a.Tower=function()',source.indexOf('a.WorldBoss=function'));
assert(cut>0);
const noon=new Date(2026,11,24,12).getTime();
class FixtureDate extends Date{
 constructor(...args){super(...(args.length?args:[noon]))}
 static now(){return noon}
}
const noop=()=>{};
const element={style:{},classList:{add:noop,remove:noop},dataset:{},append:noop,appendChild:noop,addEventListener:noop,setAttribute:noop};
const storage={getItem:()=>null,setItem:noop,removeItem:noop};
ctx={Date:FixtureDate,LANG_PICK:{pref:'fr',lang:'fr',LANGS:['fr']},
 document:{addEventListener:noop,removeEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>element,body:element,head:element,documentElement:element},
 navigator:{language:'fr',userAgent:'fixture',onLine:false},location:new URL('https://fixture.invalid/'),
 localStorage:storage,sessionStorage:storage,addEventListener:noop,removeEventListener:noop,dispatchEvent:noop,
 setInterval:noop,clearInterval:noop,setTimeout:f=>setTimeout(f,0),clearTimeout,requestAnimationFrame:noop,cancelAnimationFrame:noop,
 fetch:async()=>{throw Error("offline")},AbortController,performance,URL,URLSearchParams,TextEncoder,TextDecoder,atob,btoa,crypto:global.crypto,Node:class{},CustomEvent:class{},structuredClone,
 matchMedia:()=>({matches:false,addEventListener:noop})};
ctx.window=ctx;ctx.self=ctx;
try{vm.runInNewContext(source.slice(0,cut+3)+';globalThis.fixture=a;})();',ctx,{timeout:10000,filename:'0.6.313 fixture'})}
catch(e){throw new Error('Local fixture failed: '+e.message)}
return ctx.fixture;
}
const A=current?require('../scripts/audit-official569.cjs').loadOfficialBundle(file,{timeout:f=>setTimeout(f,0)}).win:legacy();
const G=A.Game,U=A.Underground,config=A.CONFIG.UNDERGROUND,L=config.LOOT;
global.self=global;
require('../chrome/core');
const D=require('../chrome/data/rewards.json');
const meta={client640:modern,clientVersion:current?.version};
const expectedTop=current?.version==='0.6.421'?D.top.concat(
 ['normal','grass','electric','ice','poison','bug','ghost','dark','steel'].map(t=>t+':4')):D.top;
const regionList=A.STORY.REGIONS.filter(r=>r.key&&r.dex&&!r.follows),all=regionList.map(r=>r.key);
function setup(i=101,opened=all){
 const s=G.reset(); // inside the isolated VM, both storage adapters are no-ops
 Object.assign(s,{trainer:{...s.trainer,id:1,since:2},adv:{...s.adv,unlocked:i,chapter:i,badges:[]},travel:{to:opened},
  under:{n:0,geodes:[1,1,1,1,1],slots:[],opened:[0,0,0,0,0]},mega:{g:{},s:{}}});
 for(const r of regionList)r.open=opened.includes(r.key);
 return s;
}
// Check the two planner paths independently: variable-pool opening and depth rewards.
require('../chrome/calc');
assert.deepEqual(Array.from(config.GEODE_UP),[.1,.06,.03]);
assert.deepEqual(Array.from(config.MEGA_STONES.KEYS),D.stones);
assert.equal(A.Mega.SHINY_FIRST,.1);
for(let n=0;n<=60;n++){
 const m=config.MEGA_STONES;
 assert.equal(PCP.ugStoneChance252(n),Math.min(1,m.RATE+Math.max(0,n+2-m.PITY.FROM)*m.PITY.STEP));
}
let gems=0,stones=0,trips=0;
for(const chapter of [0,13,14,30,47,48,60,64,65,83,100,101]){
 const s=setup(chapter);
 assert.deepEqual(Array.from(U.gemKinds()[4]),expectedTop);
 const pred=PCP.rewards174(PCP.slim(s,meta),{opened:s.under.opened.slice()},D);
 for(const row of pred.rows){
  s.under.geodes[row.tier]=8;
  assert.equal(row.gems.length,8);
  for(const key of row.gems){assert.equal(U.openGeode(row.tier,true).key,key);gems++}
 }
}
{
 const s=setup();
 s.mons=[{id:49307,uid:1,level:100,rank:5,shiny:false,xp:0}];
 assert.equal(U.gemKinds()[3].includes('poison:3'),!modern);
 const pred=PCP.rewards174(PCP.slim(s,meta),{opened:s.under.opened.slice()},D);
 const row=pred.rows.find(r=>r.tier===3);
 s.under.geodes[3]=8;
 for(const key of row.gems){assert.equal(U.openGeode(3,true).key,key);gems++}
}
for(const [opened,miss,owned] of [[0],[8],[9],[39],[44],[39,0],[39,8],[39,9],[39,44],[39,null,'g'],[39,null,'s']]){
 const s=setup();
 s.under.opened[4]=opened;s.under.geodes[4]=128;
 if(miss!=null)s.under.stoneDry=miss;
 if(owned)s.mega[owned][D.stones[0]]=[0,1];
 const pred=PCP.rewards174(PCP.slim(s,meta),{opened:s.under.opened.slice()},D);
 const actual=[];
 for(let at=1;at<=128;at++){
  const reward=U.openGeode(4,true).stone;
  if(reward)actual.push({at,id:D.stones.indexOf(reward.key),sh:reward.shiny});
  stones++;
 }
 assert.deepEqual(pred.stones,actual);
}
const types=Object.keys(L.PLATES);
assert.deepEqual(types,Object.values(D.arceus).map(([g])=>g.split(':')[0]));
const category=id=>id==='rare-candy'?'rare':id.startsWith('exp-candy-')?'exp':id.includes('berry')?'berry':'evo';
// Audit ordinary estimates against the full, open reward pool, one depth at a time.
const columns=['money','shards','rare','exp','geode0','geode1','geode2','geode3','geode4','fossil','plate','berry','evo'];
for(const start of [1,...config.START_FLOORS]){
 const total=Object.fromEntries(columns.map(k=>[k,0])),mult=config.LOOT_MULT*U.bonusOf(start);
 for(let depth=start;depth<=(modern?280:210);depth++){
  const band=U.bandOf(depth);
  total.money+=L.FIGHT[band]*mult;
  if(depth%config.GUARD_EVERY===0)total.shards+=L.GUARD_SHARDS[band]*mult;
  for(const guard of depth%config.GUARD_EVERY===0?[false,true]:[false]){
   const weight=x=>(guard&&x.g||x.w)[band];
   const pool=L.ITEMS.filter(x=>weight(x)>0&&(!guard||x.guard));
   const sum=pool.reduce((n,x)=>n+weight(x),0);
   for(const item of pool){
    const key=item.kind==='item'?category(item.id):item.id;
    const factor=key==='money'?L.MONEY[band]*(guard?L.GUARD_MULT:1):key==='shards'?L.SHARDS[band]:1;
    total[key]+=(guard?L.GUARD_ROLLS:L.WALL_ROLLS)*mult*weight(item)/sum*factor;
   }
  }
  const ev=PCC.ugLootEV(depth,start,{rules640:modern});
  for(const key of columns)assert(Math.abs(total[key]-ev[key])<1e-7,[start,depth,key].join('/'));
 }
}
const categories=new Map();
for(const row of L.ITEMS.filter(r=>r.kind==='item'))for(const id of row.of||[row.id])categories.set(id,category(row.id));
const team=[64602,373,716].map((id,i)=>({id,uid:i+1,level:100,rank:5,shiny:i===1,xp:0}));
async function trip({start=150,seq=0,seen=true,have=0,reserved=false,open=all,theme='ancient',extraMons=[],expectPlates=null}={}){
 const s=setup(101,open);
 s.mons=structuredClone([...team,...extraMons]);s.team=team.map(t=>t.uid);
 s.under.n=seq;s.under.plates=Object.fromEntries(types.slice(0,have).map(k=>[k,1]));
 if(seen)s.seen[493]=1;
 if(reserved)s.under.slots=[{bay:0,theme:'flooded',mons:[],res:{loot:[[{k:'plate',type:types[have],t:1}]]}}];
 const snap=PCP.slim(s,meta);
 assert.equal(U.arceusOut(),snap.under.plateOpen);
 if(expectPlates!=null)assert.equal(snap.under.plateRemaining252,expectPlates);
 const actual=await U.simulate(s.mons.slice(0,team.length),U.themeOf(theme),start,seq);
 const ref=U.lootSum({res:actual},actual.floors),pred=PCP.ugPreview(snap,start,actual.floors);
 assert.deepEqual(pred.geo,Array.from(ref.geodes));
 const totals={rare:0,plate:ref.plates.length,money:ref.money,shards:ref.shards,exp:0,evo:0,berry:0,fossil:ref.fossils.length};
 for(const [id,count] of Object.entries(ref.items)){
  assert(categories.has(id));
  totals[categories.get(id)]+=count;
 }
 assert.deepEqual(pred.totals252,totals);
 if(modern){
  const sold=Object.entries(ref.items).reduce((n,[id,qty])=>n+G.sellPrice(id)*qty,0);
  assert.equal(pred.itemValue,sold,'client sale prices '+theme+'/'+start);
  const priced=PCP.ugPricedLoot(pred);
  assert.equal(priced.value,ref.money+sold);
  assert.equal(PCP.ugLendPayout440('value',priced,actual.floors,15),(ref.money+sold)*1.15);
 }
 trips++;
}
const guard=setTimeout(()=>{throw Error("Official simulation did not finish")},60000);
(async()=>{
 for(const op of [{},{seen:false},{have:17},{have:15,reserved:true},{have:16,reserved:true},
  {have:16,extraMons:[{id:49317,uid:4,level:100,rank:5,shiny:true,xp:0}],expectPlates:modern?1:0},
  {have:16,extraMons:[{id:49317,uid:4,level:100,rank:5,shiny:false,xp:0}],expectPlates:0},
  {open:['kanto']},{open:['kanto','johto']},{open:['kanto','johto','hoenn','sinnoh']}])await trip(op);
 for(const [i,start] of [1,...config.START_FLOORS].entries())await trip({start,seq:i+1,theme:['flooded','volcanic','crystal','dark','ancient','galleries'][i]});
 if(current)for(const {key} of config.THEMES.slice(6))await trip({theme:key,seq:trips+1});
 console.log('PASS',current?.version||'0.6.313','local synthetic opens',gems,'supreme stone checks',stones,'official loot comparisons',trips);
})().catch(e=>{console.error(e.stack);process.exitCode=1}).finally(()=>clearTimeout(guard));
