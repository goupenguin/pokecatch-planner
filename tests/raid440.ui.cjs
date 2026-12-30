'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const width=+(process.argv[2]||390),height=width===390?844:width===820?1180:800;
const dir=process.env.PCP_RAID_SHOTS||'dist/raid440',engine=process.env.ENGINE407||'chromium';
fs.mkdirSync(dir,{recursive:true});
const shot=(p,name)=>p.screenshot({path:dir+'/'+name+'-'+engine+'-'+width+'.png'});
async function planner(){
 const browser=await play[engine].launch({headless:true});
 try{
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,timezoneId:'Asia/Shanghai'});
  p.setDefaultTimeout(9000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
    const u=new URL(r.request().url()),path='chrome'+u.pathname;
    if(u.origin==='http://localhost'&&/^\/(?:data\/)?[\w.-]+$/.test(u.pathname)&&fs.existsSync(path))return r.fulfill({path});
    return r.abort();
  });
  await p.addInitScript(()=>{
    const store={};
    window.browser={runtime:{id:'offline',getURL:s=>location.origin+'/'+s,getManifest:()=>({version:'4.0.39'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>store,set:async o=>Object.assign(store,o),remove:async()=>{}},onChanged:{addListener(){}}}};
    window.worker440=0;window.paint440=0;window.daily440=0;
    const post=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(m,...rest){if(m?.kind==='prep304')worker440++;return post.call(this,m,...rest)};
  });
  await p.goto('http://localhost/planner.html');
  await p.evaluate(()=>{
    const mons=[445,149,373,376,530,385,6,9,3,130,212,68,248,151,150,383,384,382,94,249,250,25,70061,143,65,448,658].map((id,j)=>({id,uid:j+1,level:89+j%10,rank:3,shiny:j%2===0}));
    const s=PCP.slim({trainer:{since:111,id:27},adv:{unlocked:101,chapter:1,node:0,nodes:[{type:'wild',name:'Route 1'}]},mons,team:[1,2,3,4,5,6],mega:{},elite:{},wildN:100},{});
    const day=PCP.ugDate(),d=new Date(day+'T12:00Z');d.setUTCDate(d.getUTCDate()+(9-d.getUTCDay())%7);
    const slot=d.toISOString().slice(0,10);
    Object.assign(s,{under:{extra:3,sent:6,slots:[],day,next:['flooded','dark','ancient','crystal'],best:150,used:{},regionBlocked:[],gems:{}},travelTo:['kanto','kalos','johto'],items:{'exp-candy-big':5},elite:{[PCC.bossZone(73831)]:{t:5,mcCaught:true,cx:{caught:false}}}});
    s.story.badges=['Maître Kalos'];s.team=[1,2,3,4,5,6];
    s.program8={day,seed:'demo',mega:slot===day?73831:73801,preview304:{day:slot,id:73831},bosses:{kanto:25,johto:160,hoenn:260,sinnoh:392,unova:500,kalos:658}};
    window.sample440=s;
    const raw=PCMega417.paint,report=PCP.raids8;
    PCMega417.paint=(...a)=>{paint440++;return raw(...a)};
    PCP.raids8=(...a)=>{daily440++;return report(...a)};
    PCP_APP.setSnap(s,'离线样例');
  });
  const tap=async l=>l[width<1200?'tap':'click']();
  const tab=p.locator('[data-t="raids"]:visible').first();
  await tap(tab);
  const open=p.locator('[data-prep304]'),field=p.locator('#foe304'),tier=p.locator('[data-tier417="6"]');
  await open.waitFor();
  await shot(p,'planner');
  assert.equal(await field.inputValue(),'73831');
  await tap(open);
  await tier.waitFor({timeout:20000}).catch(async e=>{console.log(await p.locator('#main').innerText().then(t=>t.slice(0,310)),errors);throw e});
  await tap(tier);
  await shot(p,'planner-six');
  const team=p.locator('[data-raid-team440]');
  assert.equal(await p.locator('#raid440').count(),1);
  assert.equal(await p.locator('#raid440 #dailydet,#raid440 #skills94').count(),2);
  assert.equal(await p.locator('[data-bo="73831"],#main .next105').count(),0);
  assert.equal(await team.locator('.slot.ok').count(),6);
  assert.equal(await p.locator('#pcp-boss-setteam[data-boss-id="73831"]').count(),1);
  assert.match(await p.locator('#result304').innerText(),/4,000 场/);
  assert.equal(await p.locator('#foe304 option').count(),8);
  const original=await team.innerText(),before=await tier.evaluate(el=>el.offsetTop);
  assert.match(original,/本队场均直接伤害最高/);
  assert.match(original,/图鉴单击第一/);
  assert.match(original,/只练一只/);
  const expand=team.locator('summary').filter({hasText:'查看个人排名'});
  await tap(expand);
  for(const [n,label] of ['直接伤害','可用的','普通色'].entries()){
    await tap(team.locator('[data-rank-tab458="'+n+'"]'));
    const chart=team.locator('[data-chart458]');
    assert.match(await chart.innerText(),new RegExp(label));
    assert.equal(await chart.locator(':scope > div').count(),n?11:7);
    assert.equal(await team.locator('[data-rank-tab458][aria-pressed=true]').count(),1);
    assert(await team.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    if(n===2)await shot(p,'dex-rank');
  }
  await tap(expand);
  assert.equal(await p.evaluate(()=>worker440),1);
  for(let n=1;n<=6;n++){
    await tap(p.locator('[data-tier417="'+n+'"]'));
    assert.equal(await p.locator('[data-tier417][aria-pressed="true"]').count(),1);
    assert.equal(await team.locator('.slot.ok').count(),6);
    assert.equal(await tier.evaluate(el=>el.offsetTop),before,'tier controls moved on changing the team');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  assert.equal(await team.innerText(),original);
  await p.locator('#dailydet').evaluate(d=>d.open=false);
  await p.evaluate(()=>{
    window.selected440=document.querySelector('[data-tier417="6"]');
    window.before440={paint440,worker440,daily440};
  });
  for(let i=1;i<=5;i++){
    await p.evaluate(i=>PCP_APP.setSnap({...structuredClone(sample440),_sig:'change'+i,_calcSig:'same',money:i,battles:i,readAt:Date.now()},'离线样例'),i);
    await p.waitForTimeout(190);
  }
  const stat=()=>p.evaluate(()=>({paint440,worker440,daily440,same:document.querySelector('[data-tier417="6"]')===selected440,before440}));
  const counts=await stat();
  assert(counts.same);
  assert.deepEqual([counts.paint440,counts.worker440,counts.daily440],[1,1,1]);
  assert.equal(await tier.getAttribute('aria-pressed'),'true');
  assert.equal(await team.innerText(),original);
  await tap(open);await tier.waitFor({state:'detached'});
  await tap(open);await tier.waitFor();
  assert.equal(await tier.getAttribute('aria-pressed'),'true');
  await field.selectOption('73801');
  await p.locator('#pcp-boss-setteam[data-boss-id="73801"]').waitFor({timeout:20000});
  await field.selectOption('73831');
  await p.locator('#pcp-boss-setteam[data-boss-id="73831"]').waitFor();
  await tap(tier);
  assert.equal(await team.innerText(),original);
  assert.equal(await p.evaluate(()=>worker440),2,'A → B → A should reuse A');
  assert.equal(await p.locator('#dailydet').evaluate(d=>d.open),false);
  await p.evaluate(()=>{
    window.clip440='';
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>window.clip440=t}});
    document.execCommand=()=>false;
  });
  await tap(p.locator('#pcp-boss-copy'));
  await p.waitForFunction(()=>clip440.includes('原始固拉多'));
  const copied=await p.evaluate(()=>clip440.split('\n').slice(1).map(line=>line.replace(/^\d+[.] /,'').split('（')[0]));
  assert.deepEqual(copied,await team.locator('.slot .sn').allTextContents());
  await tap(open);await tier.waitFor({state:'detached'});
  await field.selectOption('73801');
  const ordinary=p.locator('[data-ordinary440]');
  await tap(ordinary);
  await p.locator('#bdetail').waitFor();
  assert.equal(await p.locator('[data-tier417]').count(),0);
  await tap(ordinary);
  await p.locator('#bdetail').waitFor({state:'detached'});
  await tap(p.locator('details[data-fold="chapter699"]>summary'));
  await tap(p.locator('.bmini[data-bo]').first());
  await p.locator('.bgrid2 #bdetail').waitFor();
  assert.equal(await p.locator('[data-tier417]').count(),0);
  console.log('PASS planner',engine,width,counts,'A-B-A, ordinary, chapter');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
planner().catch(e=>{console.error(e.stack);process.exitCode=1});
