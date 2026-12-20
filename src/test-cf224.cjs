'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium,firefox}=require('playwright');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8'),game=read('game.js'),worker=read('giant-worker.js');
const summary=new Function(worker.slice(worker.indexOf('function candySummary224'),worker.indexOf('function replayTeam'))+';return candySummary224')();
assert.deepEqual(summary([88,89,90,95]),{n:4,conservative:88,average:90.5,p90:50,p95:25});
assert.equal(summary(Array.from({length:32},(_,i)=>i)).conservative,3);
global.self=global;require('./core.js');
const ids=[289,64601,70651,250,484,537],team=ids.map((_,i)=>String(i+1));
const mons=ids.map((id,i)=>({uid:team[i],id,level:100,rank:5,shiny:[2,5].includes(i),ban:[],xp:0}));
const s=PCP.slim({mons,trainer:{id:123,since:1},team,road:team,adv:{chapter:100,unlocked:100,badges:[],nodes:[]},eventTeams:{candy:team},candy:{last:{team:[...team].reverse(),day:'2026-12-20',type:'ghost',floor:88,from:1}}},{});
assert.deepEqual(s.eventTeams.candy,team);assert.equal(s.candy.last.team[0],'6');
const script=game.slice(game.indexOf('async function createPCPWorker'),game.indexOf('const DATA_PROMISES'))+
game.slice(game.indexOf('  // CF224'),game.indexOf('  function trainingNative140'))+
`const TZH={ghost:'幽灵'},DAY={},dayL=()=>'2026-12-20',host=document.querySelector('.cr-body');
function renderRaid8(){mount224(host,window.snap)}renderRaid8();`;
(async()=>{
for(const engine of process.env.CHROMIUM_PATH?[chromium,firefox]:[firefox]){
 const b=await engine.launch(engine===chromium?{executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']}:{});try{
 const p=await b.newPage({viewport:{width:320,height:700}});p.on('pageerror',console.error);
 await p.route('https://example.test/**',r=>{const f=r.request().url().split('/').pop();return r.fulfill({contentType:f?'text/javascript':'text/html',body:f?read(f):'<meta charset="utf-8"><div class="cr-body"><div class="cr-hero"><span class="type" data-type="ghost"></span></div><button data-cr-team>队伍</button></div>'})});
 await p.goto('https://example.test/');
 await p.evaluate(s=>{window.snap=s;window.chrome={runtime:{getURL:f=>location.origin+'/'+f}};window.browser=chrome},s);
 await p.addScriptTag({content:script});
 const card=p.locator('[data-pcp="cf224"]');
 await p.waitForFunction(()=>document.body.innerText.includes('32 趟模拟'),null,{timeout:90000});
 const first=await card.innerText();console.log(engine.name(),first);
 for(const t of ['保守','平均','过 90 层','过 95 层'])assert(first.includes(t));
 assert(await p.evaluate(()=>document.body.scrollWidth<=320));
 await card.locator('button').first().click();assert((await card.innerText()).includes('实战 88 层'));
 assert(await p.evaluate(()=>!!candyJob224&&JSON.parse(candyJob224.signature).team[0]==='6'));
 await card.locator('button').first().click();assert.equal(await card.innerText(),first);
 await card.locator('button').last().click();
 assert(await p.evaluate(()=>!!candyJob224&&document.querySelector('[data-pcp=cf224]').lastChild.hidden));
 await p.evaluate(()=>{snap.autoSwitch=false;renderRaid8()});assert((await card.innerText()).includes('换人关'));
 await p.evaluate(()=>{snap.mons.pop();renderRaid8()});assert((await card.innerText()).includes('不完整'));assert.equal(await card.count(),1);
 }finally{await b.close()}
}
})().catch(e=>{console.error(e);process.exitCode=1});
