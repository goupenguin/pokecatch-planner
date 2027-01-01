'use strict';
// Official 0.6.34–0.6.342. Synthetic saves only, no network or game actions.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const chrome = name => path.resolve(__dirname, '../chrome', name);
global.self = global;
for (const file of ['combat-core569','engine-data570','giant-engine','core','calc','compute','strategy','view140','vx570-ui'])
  require(chrome(file + '.js'));
const D = Object.fromEntries(['species','ug','rewards','xp','live','taste','evo','bloc','moves','wild','breed','capture']
  .map(k => [k, require(chrome('data/' + k + '.json'))]));
PCC.setData(D);
PCJ.setData(D);
const now = Date.now();
const day = PCP.ugDate(now);
const base = {seed:{id:'test611',since:1},story:{unlocked:120,badges:[]},ugGoal:'legend',
  mons:[6,9,130,149,248,260].map((i,n)=>({i,u:'m'+n,w:'box',l:100,r:5,s:1,c:1000+n}))};
const app = fs.readFileSync(chrome('app.js'),'utf8');
const options = vm.runInNewContext('(' + app.match(/function ugStartOptions602\(s\)\{[\s\S]*?\n\}/)[0] + ')',
  {PCP,ugStartPref602:150});
function underground(best,top) {
  const under = {day,best,top,sent:0,slots:[],next:['flooded'],shown:['flooded'],used:{}};
  const original = JSON.stringify(under);
  const snap = {...base,under:PCP.slim({under}).under};
  assert.equal(JSON.stringify(under),original);
  assert.equal(snap.under.top ?? 0,top ?? 0);
  return snap;
}
const migrated = underground(0,150), legacy = underground(100);
assert.equal(PCP.ugPeak611({best:175,top:150}),175);
assert.equal(PCP.ugPeak611({best:0,top:'150'}),150);
assert.equal(PCP.ugPeak611(),0);
for (const [s, floors] of [[migrated,[1,25,50,75,100,150]],[legacy,[1,25,50,75,100]]]) {
  assert.equal(PCP.ugPeak611(s.under),floors.at(-1));
  const html = options({...s,ugStart:150});
  const enabled = [...html.matchAll(/<option value="(\d+)"([^>]*)>/g)]
    .filter(m => +m[1] && !m[2].includes('disabled')).map(m => +m[1]);
  assert.deepEqual(enabled,floors);
  assert.ok(html.includes('value="' + floors.at(-1) + '" selected'));
  for (const ugStart of PCP.ugStartFloors602.slice(1)) {
    const snap = {...s,ugStart}, start = Math.min(ugStart,floors.at(-1));
    assert.equal(PCP.ugStart(snap),start);
    const result = PCJ.run({k:'ugday',goal:'legend',routeOnly:true},snap,'6.1.1');
    const trips = result.route.filter(row=>row.team.length===3);
    assert.ok(trips.length);
    assert.ok(trips.every(row => row.start === start));
    if (ugStart === 150) {
      const selected = {...snap,eventTeams:{'under:0':trips[0].team}};
      assert.equal(!!PCP.ugSelection(selected,PCP.ugRoster(selected),0,'flooded',150),floors.includes(150));
      const rows = [];
      PCStrategy.scenario(snap,result,now,0,row=>rows.push(row));
      assert.equal(rows.some(r=>r.kind==='start150'),floors.includes(150));
      const pick = PCJ.run({k:'ugPicker',bay:0,b:'flooded',start:150,locked:[]},snap,'6.1.1');
      assert.equal(!!pick.none,!floors.includes(150));
    }
  }
  const starts = new Set(), depth = PCC.ugDepthFast;
  try {
    PCC.ugDepthFast = function(...args){ starts.add(args[3]); return depth.apply(this,args); };
    PCJ.run({k:'ugday',goal:'legend'},s,'6.1.1-auto');
  } finally { PCC.ugDepthFast = depth; }
  assert.deepEqual([...starts].sort((a,b)=>a-b),floors);
}
for (const stamp of ['stamp','bayStamp560']) {
  const key = s => PCP.ugRoster(s,day)[stamp](0);
  assert.equal(key(legacy),key(underground(100,0)));
  assert.equal(key(migrated),key(underground(150)));
  assert.notEqual(key(migrated),key(underground(0,100)));
}
console.log('PASS underground: migrated and legacy starts, caches, dispatch, picker, strategy and planner options');

const key = 'egg:490:shiny';
const live = {adv:{chapter:59,unlocked:95,badges:[],gifts:{},nodes:[],questFrom:{'egg:490':1,[key]:40}},
  stats:{hatched:139},dex:{},mons:[{uid:'sea',id:490}],team:[]};
const egg = (snap={},k=key) => PCP.itemResetRows555(snap,live,now).find(r=>r.itemKey===k);
assert.equal(egg().reason,'先成为神奥冠军');
live.adv.badges.push('Maître Sinnoh');
assert.match(egg({},'egg:490').desc,/锁闪|不会.*异色/);
live.stats.hatched = 20;
assert.equal(egg({},'egg:490').reason,'成为神奥冠军后再孵 20 颗蛋（19/20）');
live.stats.hatched = 139;
live.adv.gifts['egg:490'] = true;
assert.equal(egg().reason,'先孵出并登记玛纳霏');
for (const snap of [{dexCaught:[490]},{dexShiny:[490]}])
  assert.equal(egg(snap).reason,'获得玛纳霏后再孵 100 颗蛋（99/100）');
live.dex[490] = {shiny:true};
assert.equal(egg().reason,'获得玛纳霏后再孵 100 颗蛋（99/100）');
live.stats.hatched++;
assert.equal(egg().reason,'请先把玛纳霏放入出战队伍');
live.team.push('sea');
delete live.adv.questFrom[key];
assert.match(egg().reason,/（0\/100）/);
live.adv.questFrom[key] = 40;
for (const [chapter,name] of [[58,'Chenal 220'],[59,'Chenal 223'],[65,'Chenal 226']]) {
  Object.assign(live.adv,{chapter,nodes:[{type:'item',name}]});
  assert.equal(egg().here,true);
  assert.equal(egg().preview304,false);
  assert.match(egg().desc,/全异色则出普通/);
  assert.equal(PCP.itemResetPlan555(key,live,{},now).stopAt,0);
}
live.adv.gifts[key] = true;
assert.equal(egg(),undefined);
assert.equal(PCP.itemResetPlan555(key,live,{},now).completed,true);
const claimed = PCP.slim(live);
delete live.adv.gifts[key];
assert.equal(egg(claimed),undefined);
console.log('PASS Manaphy: independent egg counters, registration, party, 220/223/226 and claimed gift');

const marketData = {...D,species:{...D.species,forms:[],market72:{...D.species.market72,
  score:{132:1,458:1,442:1},tiers:{132:0,458:0,442:0}}}};
const raw = {travel:{to:['sinnoh']},adv:{unlocked:101},dex:{458:{n:0}},mons:[]};
const market = PCP.market72(raw,marketData,now);
assert.equal(market.normal(458),false);
assert.deepEqual(market.recommend,[{id:458,shiny:true}]);
assert.deepEqual(PCP.tradeReport72(raw,marketData,now).eligible,[458]);
assert.deepEqual(PCP.tradeReport72({...raw,dex:{442:{n:1}}},marketData,now).eligible,[442,458]);
assert.deepEqual(PCP.market72({...raw,dex:{458:{shiny:true}}},marketData,now).recommend,[]);
assert.deepEqual(PCP.market72({...raw,worldReset1912:true,worldDay:{d:market.day,ns:[2,0,0]}},marketData,now).recommend,[]);
console.log('PASS shiny wishlist: no normal prerequisite, Ditto, quest locks, ownership and quota retained');

const species = {sp:{25:{n:'皮卡丘'},4:{n:'小火龙'}},market72:{tiers:{25:0,4:1}}};
const order = {mon:{id:25,shiny:true},want:4,world:true,expires:now+3600000,dem:3,at:now};
function snapshot(fields) {
  return {...PCP.slim({worldOuts:[{...order,...fields}]}),seed:base.seed};
}
for (const [fields,fee] of [[{fee:125},125],[{paidFee:201},201],[{cost:303},303],
  [{fee:0,paidFee:44},44],[{},null],[{fee:-1,paidFee:Infinity,cost:'42'},null]]) {
  const raw = {tradeOut:{...order,...fields}}, before = JSON.stringify(raw);
  const [entry] = PCP.tradeLedger107(raw,species,now).offers;
  assert.equal(entry.paidFee,fee);
  assert.equal(entry.cancelLossFee,fee);
  assert.equal(JSON.stringify(raw),before);
  const html = PCP_UI570.tradeListingAdvisor(snapshot(fields),{species});
  assert.ok(html.includes(fee ? '主动撤单将损失实付 '+fee+' ₽（自然到期退回）' : '实付手续费未知'));
}
assert.equal(PCP.tradeLedger107({tradeOut:{...order,fee:20,expires:now}},species,now).offers[0].cancelLossFee,null);
assert.doesNotMatch(PCP_UI570.tradeListingAdvisor(snapshot({fee:20,expires:now-1}),{species}),/主动撤单/);
const mixed = PCP.slim({worldOuts:[
  {...order,id:'bright',paidFee:35},
  {...order,id:'plain',mon:{id:25,shiny:false},cost:86},
  {...order,id:'old',status:'withdrawn',fee:900},
  {...order,id:'closed',settled:true,fee:901}
]});
assert.equal(mixed.trade107.totalOffers,2);
assert.deepEqual(PCP.tradeState107(mixed,species,now).pending,[1,0,0]);
const labels = PCP_UI570.tradeListingAdvisor(mixed,{species});
const bills=labels.split('<div data-trade-order>').slice(1).map(s=>s.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim());
assert.equal(bills.length,2);
assert.match(bills[0],/^异色皮卡丘 → 小火龙 .*主动撤单将损失实付 35 ₽/);
assert.doesNotMatch(bills[0],/86 ₽/);
assert.match(bills[1],/^普通皮卡丘 → 小火龙 主动撤单将损失实付 86 ₽/);
assert.doesNotMatch(bills[1],/35 ₽|高需求承诺/);
assert.doesNotMatch(labels,/900|901|bright|plain/);
console.log('PASS ledger and planner: exact paid fees, invalid or absent amounts unknown, expiry excluded');

async function checkDialog() {
  const browser = await require(process.env.PCP_PLAYWRIGHT || 'playwright').chromium.launch({headless:true});
  try {
    const page = await browser.newPage();
    await page.route('**/*',r=>r.abort());
    await page.clock.setFixedTime(new Date(now));
    await page.setContent('<main id="modal-root" class="open"><div class="ot-dlg"><div class="ot-box give"></div><div class="ot-box get"></div><div class="ot-dlg-top"><div class="ot-facts"><span class="ot-dem d3">需求</span></div></div></div></main>');
    for (const f of ['core','calc','view140','trade428']) await page.addScriptTag({path:chrome(f+'.js')});
    await page.evaluate(({snap,species})=>{
      window.snap = snap;
      window.dialog = PCP.tradeDialog428({Observer:MutationObserver,idOf:n=>n.classList.contains('give')?25:4,
        shiny:()=>true,snapshot:()=>window.snap,active:()=>true,request:async()=>[[25,5,true,.5]],
        load:async()=>[species,{score:{25:9999},shinyScore:{25:3,4:1}}]});
      dialog.bind(true);
    },{snap:snapshot({fee:125}),species});
    const tip = page.locator('[data-pcp="quote428-tip"]');
    await tip.waitFor({timeout:4000});
    for (const [width,height] of [[1280,800],[820,1180],[390,844]]) {
      await page.setViewportSize({width,height});
      assert.match(await tip.innerText(),/主动撤单将损失实付 125 ₽（自然到期退回）/);
      assert.ok(await tip.evaluate(n=>n.scrollWidth<=n.clientWidth));
      await page.screenshot();
    }
    await page.evaluate(s=>{window.snap=s;dialog.refresh();},snapshot({}));
    assert.match(await tip.innerText(),/实付手续费未知/);
    assert.doesNotMatch(await tip.innerText(),/125|9999/);
    for (const fields of [{want:7},{expires:now-1},{status:'withdrawn'},{mon:{id:25,shiny:false}}]) {
      await page.evaluate(s=>{window.snap=s;dialog.refresh();},snapshot({...fields,fee:78}));
      assert.doesNotMatch(await tip.innerText(),/主动撤单|78 ₽/);
    }
  } finally { await browser.close(); }
  console.log('PASS Chromium trade dialog: paid vs unknown, no quote substitution or overflow at three sizes');
}
checkDialog().catch(err=>{console.error(err);process.exitCode=1;});
