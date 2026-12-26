'use strict';
// Historical failures are part of --all, including tests that require local
// public game files. Verify scenario receipts, not just process exit codes.
const assert=require('node:assert/strict');
const groups=[
  ...['chromium','firefox'].map(browser=>[
    'batch514.ui.cjs '+browser,
    ['batch 390 normal','batch 820 quota','batch 820 empty','batch 820 default','used','cancel','changed',
     'batch 320 four','batch 820 slow','failed','stop','joint quota goes to second bay','batch 820 retain',
     'withdrawn after reselect','withdrawn before dispatch',
     ...['prior0','prior1','prior2','partial','reorder'].map(x=>'batch 820 '+x),
     'joint guard priorGone','joint guard priorChanged',
     ...['withdraw','limit','switch','manual','wild','level'].map(k=>'joint guard '+k)].map(x=>'PASS '+x)]),
  ...['chromium','firefox'].flatMap(browser=>['extension','script'].map(form=>[
    'reconnect517.ui.cjs '+browser+' '+form,['PASS '+browser+' '+form+' 503, bounded retry']])),
  ...[390,820].map(width=>['candy514.ui.cjs '+width,
    ['long','full','delay','reserve','missing','owner','config','noRare','unset','cancel','hold','optout'].map(x=>x+' ')]),
  ...['chromium','firefox'].map((engine,i)=>['feedthumb551.ui.cjs '+[390,820][i]+' '+engine,
    ['eighty','largest','smallest','tiny','short','partial','twin','zero','one','reset','rarechange','above'].map(k=>'PASS feed551 '+engine+' '+k)]),
  ['push552.ui.cjs',['PASS push552 chromium','PASS push552 firefox']],
  ['bossloan555.ui.cjs',['PASS bossloan555 chromium','PASS bossloan555 firefox']],
  ['shinyraid555.ui.cjs',['PASS shinyraid555 chromium','PASS shinyraid555 firefox']],
  ['resetitems555.test.cjs',['PASS resetitems555 all 13 legendary-unlock & one-time chapter item loops']],
  ['resetitems555.ui.cjs',['PASS resetitems555-ui chromium','PASS resetitems555-ui firefox']],
  ['wild556.test.cjs',['PASS 1/3 wildOrdinalInfo556','PASS 2/3 starf_expire','PASS 3/3 wait_sky']],
  ...['chromium','firefox'].map(engine=>['wild556.ui.cjs '+engine,[
    'PASS 5502.jpg unflushed Game.S battle XP feed '+engine,
    'PASS live background battle drift + mid-feed dynamic replan '+engine,
    'PASS native #screen-adventure wild threshold guide & HUD '+engine,
    'PASS planner 5499.jpg explain556, starf_expire, queuedWarn, nextCatchable & per-row shakes '+engine
  ]]),
  ['perf557.test.cjs',[
    'PASS 1/4 combat557 poison-gas 75%',
    'PASS 2/4 open557 34 arenas',
    'PASS 3/4 reuse557 native fast-calc',
    'PASS 4/4 recalc557 explicit full-recalc'
  ]],
  ...['chromium','firefox'].map(engine=>['perf557.ui.cjs '+engine,[
    'PASS perf557-ui '+engine+' scoped :has('
  ]]),
  ['pushui502.ui.cjs',['chromium','firefox'].flatMap(e=>[320,390,768].map(w=>'PASS '+e+' '+w))],
  ['aim427.test.cjs',['PASS side shots','PASS aim 2 layouts']],
  ['feedcost554.test.cjs',['PASS feedcost554 shared XP']],
  ['yellow554.test.cjs',['PASS yellow554 six tiers','PASS yellow554 farm tiers','PASS yellow554 worker six tiers']],
  ['doses550.test.cjs',['PASS doses550 big to small','PASS 6000 inventories','PASS 3600 stepwise','PASS level 5 to 80']],
  ['worker547.test.cjs',['PASS ordinary, nested','PASS worker continuity','PASS paired XP updates']],
  ['alias549.test.cjs',['PASS 100 empty deltas']],
  ['labels512.ui.cjs',[320,390,820].flatMap(w=>['chromium','firefox'].map(e=>'PASS labels, remount, recovery and tabs '+w+' '+e))],
  ...['chromium','firefox'].map(browser=>['lite519.ui.cjs '+browser,['PASS '+browser+' stable controls']]),
  ...['chromium','firefox'].map(engine=>['under522.ui.cjs '+engine,['PASS '+engine+' underground stable saves']]),
  ['ugview513.ui.cjs',[320,360,390,820].map(w=>w+' after scroll true')],
  ['drops476.test.cjs',['PASS drops476 synthetic trip matching']],
  ['boss518.test.cjs',Array.from({length:6},(_,i)=>'PASS '+(i+1)+'/6 ')],
  ['wild518.test.cjs',Array.from({length:5},(_,i)=>'PASS '+(i+1)+'/5 ')],
  ['wild521.test.cjs',['PASS combo weather','PASS strict end','PASS entry tide','PASS no forecast','PASS production maps replay']],
  ...['chromium','firefox'].map(engine=>['wild521.ui.cjs '+engine,[320,820].map(w=>'PASS options521 '+engine+' '+w)]),
  ['period479.test.cjs',['period479 OK']],
  ['outcomes520.test.cjs',['PASS worker to tracker','PASS egg, NPC','PASS wild and underground evidence']],
  ...['chromium','firefox'].map(browser=>['outcomes520.ui.cjs '+browser,[
    'PASS '+browser+' observed egg and NPC','PASS '+browser+' receipt panel 320','PASS '+browser+' receipt panel 820']]),
  ...['chromium','firefox'].map(engine=>['hud539.ui.cjs '+engine,['open','closed'].map(state=>'PASS HUD counter '+engine+' '+state+' 16')]),
  ['budget519.test.cjs',['PASS 710 live reserves']],
  ['idle518.test.cjs',['PASS 240 unchanged','PASS 8 capture settings']],
  ['nursery518.official.cjs',['PASS public 0.6.32']],
  ['npc515.official.cjs',['Official Xe/Gt vs prediction: 1300 matched','10 quota, clock and settlement checks passed']],
  ['clock483.test.cjs',['PASS Paris reset','PASS deliberate wait']],
  ['clock483.ui.cjs 390',['PASS underground midnight 390']],
  ['collection527.test.cjs',['PASS spiky actual counts','PASS 24 dry eggs']],
  ['family528.test.cjs',['PASS four maxed Mega donors','PASS active-side grouping','PASS separate producer clocks']],
  ['pension-cost529.test.cjs',['PASS family input all','PASS family input filtered']],
  ['pension529.official.cjs',['PASS original At As','PASS original #830-853',...['four','clocks','tied','link','cap'].map(m=>'PASS pension ticks '+m+' ')]],
  ...['chromium','firefox'].map(engine=>['pension529.ui.cjs '+engine,[320,820].map(w=>'PASS family UI '+engine+' '+w)]),
  ['read535.test.cjs',['PASS batch 16 reads']],
  ['friend490.test.cjs',['ℹ pass 57','ℹ fail 0','ℹ skipped 0']],
  ['league541.test.cjs',['faster guest','one slow round','slower series','equal saves quota','one loss costs the series',
    'screen gain lost on verification'].map(x=>'PASS league541 '+x)],
  ['today542.test.cjs',['route order','raid proof','wild, reservation','budget reuse'].map(x=>'PASS today542 '+x)],
  ...['chromium','firefox'].flatMap(engine=>[
    ['today542.ui.cjs '+engine,[320,820].map(w=>'PASS today542 '+engine+' '+w)],
    ['overlay540.ui.cjs '+engine,[320,820].map(w=>'PASS overlay540 '+engine+' '+w)],
    ['panel543.ui.cjs '+engine,['PASS panel543 '+engine+' 96']],
    ['water544.ui.cjs '+engine,['PASS water544 '+engine+' six themes']]
  ]),
  ['casino540.ui.cjs',['PASS casino540 native wallet changes']],
  ['joint535.test.cjs',['PASS joint last quota','PASS joint vs exhaustive 500']],
  ['ug472.test.cjs',['PASS joint aliases reuse','PASS ug472 joint teams']],
  ['raidmoves530.test.cjs',['PASS split moves 10300','PASS full wins prefer speed']],
  ...['chromium','firefox'].map(engine=>['raid530.ui.cjs '+engine,[
    ...['kanto','johto','hoenn','sinnoh','unova','kalos'].flatMap((r,i)=>['edit','lend'].map(e=>
      'PASS raid530 '+r+' '+e+' '+(i%3===1?'empty':'normal')+' '+[320,390,820][(i+(e==='lend'))%3])),
    'PASS raid530 kanto lend late 390','PASS raid530 kanto lend isolated 390','PASS raid530 kanto lend partial 390',
    ...['stuck','used','withdraw','manual','switch','close','day','region'].map(k=>'PASS guard530 '+k)
  ]]),
  ['forecast558.test.cjs',[
    'PASS forecast558 client audit and 8-table self-check',
    'PASS forecast558 ug sequential plate deduction and barriers',
    'PASS forecast558 cross-mode outcomes and mismatch guards',
    'PASS forecast558 7-day confirmed vs unknown and egg forms',
    'PASS forecast558 clean recovery drill and all-mode <15s check'
  ]],
  ...['chromium','firefox'].map(engine=>['forecast558.ui.cjs '+engine,[390,820].map(w=>'PASS forecast558 '+engine+' '+w)]),
  ['v0633_559.test.cjs',[
    'PASS 1/8 v0633 species, signature powers, Darkrai dark-void & De learnsets',
    'PASS 2/8 v0633 LegendZones 717-72001 & MegaRaid weatherDamage',
    'PASS 3/8 v0633 night bonus scope & 4-mode cache stability',
    'PASS 4/8 v0633 borrowed shiny sb retention across UG, Raids & League',
    'PASS 5/8 v0633 horde 5x Mega Stone rolls & pomeg-berry',
    'PASS 6/8 v0633 rowap-berry (雾莲果) 2h Chapter Mega Raid & weather',
    'PASS 7/8 v0633 pushsky gemUsable reroll & GEM_SHARDS [5,10,20,50]',
    'PASS 8/8 v0633 LEGEND_PITY (250/+0.1%)'
  ]],
  ['unified560.test.cjs',[
    'PASS 1/4 syncedEventSlots560, 0.6.332 auditClient558 & ugRoster invariants',
    'PASS 2/4 Chapter Mega Raid 6-Legendary rule & cold Auto-Picker == Planner Panel identity',
    'PASS 3/4 Legend Mega Raid cold Auto-Picker == Planner Panel team & 4,000-trial win rate identity',
    'PASS 4/4 Unified Boss friend-upgrade with canonical 4,000-trial ownedWin560 baseline'
  ]],
  ...['chromium','firefox'].map(engine=>['autoswitch560.ui.cjs '+engine,[
    'PASS '+engine+' 5507.jpg (800 VGrid + 82 friends + stale pruned loan + 400ms saves) & 5508->5509.jpg stability + resume',
    'PASS '+engine+' multi-bay batch replaces weak old loan & tolerates stale pruned loan',
    'PASS '+engine+' 0.6.332 VGrid + stale pruned loan auto-switch: legend ',
    'PASS '+engine+' 0.6.332 VGrid + stale pruned loan auto-switch: raid ',
    'PASS '+engine+' 0.6.332 VGrid + stale pruned loan auto-switch: league '
  ]]),
  ['wild561.test.cjs',['PASS 1/4 ','PASS 2/4 ','PASS 3/4 ','PASS 4/4 ']],
  ...['chromium','firefox'].map(engine=>['wild561.ui.cjs '+engine,[
    'PASS planner dead-shiny candy stop-loss tab, rescue & booking '+engine,
    'PASS native #screen-adventure dead-shiny candy stop-loss guide '+engine
  ]]),
  ['regret562.official.cjs',['PASS 1/6 ','PASS 2/6 ','PASS 3/6 ','PASS 4/6 ','PASS 5/6 ','PASS 6/6 ']],
  ['v06332_563.test.cjs',['PASS 1/4 ','PASS 2/4 ','PASS 3/4 ','PASS 4/4 ']],
  ['slim563.test.cjs',['PASS slim563 ']],
  ['v06332_565.test.cjs',['PASS slowbronite ','PASS sharpedonite ','PASS glalitite ','PASS 0.6.332 MegaChapters ','PASS v06332_565']],
  ...['chromium','firefox'].map(engine=>['autoswitch565.ui.cjs '+engine,[
    'PASS '+engine+' isolated-world active loan replacement + Giant Chasm level-up/catch resilience:',
    'PASS '+engine+' owned-only underground preparePicker survives rapid 180ms Giant Chasm saves + scrolled VGrid',
    'PASS '+engine+' French UI multi-bay batch survives pre-tap Giant Chasm catch & isolated world'
  ]]),
  ['trade566.test.cjs',['PASS 1/4 ','PASS 2/4 ','PASS 3/4 ','PASS 4/4 ']],
  ['towercf566.official.cjs',['PASS 1/3 ','PASS 2/3 ','PASS 3/3 ']],
  ...['chromium','firefox'].map(engine=>['ui566.ui.cjs '+engine,[
    'PASS ui566 '+engine+' 320x844 ',
    'PASS ui566 '+engine+' 390x844 ',
    'PASS ui566 '+engine+' 820x1180 ',
    'PASS ui566 '+engine+' 1280x800 '
  ]]),
  ...['chromium','firefox'].map(engine=>['vx568.ui.cjs '+engine,engine==='chromium'?[
    'PASS vx568-push chromium ',
    'PASS vx568-update ',
    'PASS vx568-ug '
  ]:[
    'PASS vx568-push firefox '
  ]]),
  ['vx569.test.cjs',['PASS 1/5 ','PASS 2/5 ','PASS 3/5 ','PASS 4/5 ','PASS 5/5 ']],
  ...['chromium','firefox'].map(engine=>['vx569.ui.cjs '+engine,[
    'PASS vx569-ui '+engine+' 390x844 ',
    'PASS vx569-ui '+engine+' 768x1024 ',
    'PASS vx569-ui '+engine+' 1280x800 '
  ]]),
  ['vx570-overhaul.test.cjs',[
    'PASS 1/7 ',
    'PASS 2/7 ',
    'PASS 3/7 ',
    'PASS 4/7 ',
    'PASS 5/7 ',
    'PASS 6/7 ',
    'PASS 7/7 '
  ]],
  ['vx570-overhaul.ui.cjs',[
    'PASS vx570-ui planner chromium 390px',
    'PASS vx570-ui planner chromium 1280px',
    'PASS vx570-ui push425 unified economy chromium 320px',
    'PASS vx570-ui planner firefox 390px',
    'PASS vx570-ui planner firefox 1280px',
    'PASS vx570-ui push425 unified economy firefox 320px'
  ]],
  ['vx572.test.cjs',['PASS 1/3 ','PASS 2/3 ','PASS 3/3 ']],
  ...['chromium','firefox'].map(engine=>['vx572.ui.cjs '+engine,[
    'PASS vx572-ui '+engine+' '
  ]]),
  ['vx575.test.cjs',['PASS 1/5 ','PASS 2/5 ','PASS 3/5 ','PASS 4/5 ','PASS 5/5 ']],
  ['vx582.test.cjs',['PASS 1/5 ','PASS 2/5 ','PASS 3/5 ','PASS 4/5 ','PASS 5/5 ']],
  ['vx582-push-smart.test.cjs',['PASS vx582-push-smart ']],
  ['vx582-push-smart.ui.cjs',['PASS vx582-ui chromium 320px','PASS vx582-ui firefox 320px']],
  ['vx582-pusher-teamswitch.test.cjs',['PASS 1/4 ','PASS 2/4 ','PASS 3/4 ','PASS 4/4 ']],
  ...['chromium','firefox'].map(engine=>['vx582-pusher-teamswitch.ui.cjs '+engine,[
    'PASS vx582-ui '+engine+' '
  ]]),
  ['vx585-lead503.test.cjs',['PASS 1/7 ','PASS 2/7 ','PASS 3/7 ','PASS 4/7 ','PASS 5/7 ','PASS 6/7 ','PASS 7/7 ']],
  ...['chromium','firefox'].map(engine=>['vx585-lead503.ui.cjs '+engine,['PASS vx585-lead503 '+engine+' 390']]),
  ['vx584-overnight-load.test.cjs',['PASS 1/6 ','PASS 2/6 ','PASS 3/6 ','PASS 4/6 ','PASS 5/6 ','PASS 6/6 ']],
  ['vx584-boss-calc.test.cjs',['PASS 1/5 ','PASS 2/5 ','PASS 3/5 ','PASS 4/5 ','PASS 5/5 ']],
  ['vx584-boss-calc.ui.cjs',['PASS vx584-ui chromium 320px','PASS vx584-ui chromium 390px','PASS vx584-ui chromium 1280px','PASS vx584-ui firefox 320px','PASS vx584-ui firefox 390px','PASS vx584-ui firefox 1280px']],
  ['vx587.test.cjs',['PASS 1/4 ','PASS 2/4 ','PASS 3/4 ','PASS 4/4 ']]
];
const tasks=groups.map(([name])=>'tests/'+name);
function check(log){
  const cases=new Map();
  assert.equal(new Set(tasks).size,tasks.length,'duplicate regression test');
  for(const line of log.split(/\r?\n/)){
    const start=line.match(/^\[START\] #(\d+) (.+)$/);
    if(start){
      const i=Number(start[1])-1;
      assert.equal(tasks[i],start[2],'wrong regression task');
      assert(!cases.has(i),'duplicate start');
      cases.set(i,{expected:[...groups[i][1]],done:false});
      continue;
    }
    const row=line.match(/^\[#(\d+)\] (.*)$/);
    if(row){
      const record=cases.get(Number(row[1])-1);
      assert(record&&!record.done,'unexpected test output');
      assert(!/^\s*(?:SKIP|FAIL)\b/i.test(row[2]),'skip or failure in regression suite');
      const i=record.expected.findIndex(p=>row[2].startsWith(p));
      if(i!==-1)record.expected.splice(i,1);
      continue;
    }
    const pass=line.match(/^\[PASS\] #(\d+) (.+) \d+ms$/);
    if(pass){
      const i=Number(pass[1])-1,record=cases.get(i);
      assert(record&&!record.done&&tasks[i]===pass[2],'wrong regression completion');
      assert.equal(record.expected.length,0,pass[2]+' missing '+record.expected.join(', '));
      record.done=true;
    }
    assert(!line.startsWith('[FAIL]'),'regression failed');
  }
  assert.equal(cases.size,tasks.length,'missing regression task');
  for(const r of cases.values())assert(r.done,'unfinished regression task');
  return groups.reduce((sum,[,expected])=>sum+expected.length,0);
}
function runRegression(run,jobs,temp){
  const env={...process.env,EXT517:temp,PCP_OFFICIAL440:process.env.PCP_OFFICIAL440||process.env.PCP_OFFICIAL};
  // Single-case selectors and baseline overrides are for exploratory runs only.
  for(const k of ['CASE514','ENGINE407','CHROME515','REF515','MODE515'])delete env[k];
  const log=run('scripts/qa-parallel.cjs',['--jobs',String(jobs),'--timeout-ms','300000','--',...tasks],env,true);
  console.log('PASS',check(log),'historical checks in',tasks.length,'tasks');
}
module.exports={groups,tasks,check,runRegression};
