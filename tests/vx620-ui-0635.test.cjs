'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium, firefox} = require('playwright');
const root = path.resolve(__dirname, '../chrome');
global.self = global;
require('../chrome/combat-core569.js');
require('../chrome/core.js');
require('../chrome/calc.js');

const old = {flooded:'水淹', volcanic:'火山', crystal:'水晶', dark:'幽暗', ancient:'远古', galleries:'坑道'};
const added = {lush:'繁茂', industrial:'工业', frozen:'冰封', ossuary:'骸骨', hideout:'巢穴', meteor:'陨石'};
const icons = {lush:'🌿', industrial:'⚡', frozen:'❄️', ossuary:'🦴', hideout:'🕳️', meteor:'☄️'};
const types = {lush:'Grass Bug Fairy', industrial:'Electric Steel Poison', frozen:'Ice Water Flying',
  ossuary:'Ghost Ground Rock', hideout:'Fighting Dark Normal', meteor:'Dragon Fire Psychic'};
const names = {...old,...added};
const hash = 'cd5ebdd3b7';
const audit = PCP.auditClient558('https://pokecatch-online.app/bundle/app.cd5ebdd3b7.js');
assert.deepEqual([audit.hash,audit.version,audit.known,audit.driftBlock],[hash,'0.6.35',true,false]);
assert.deepEqual(PCP.AUDITED_BUNDLES558[hash],{ver:'0.6.35',rewards:true,odds:true,solo:false});
assert.deepEqual(PCP_NAMES.biome,names);
for(const [biomes,valid] of [[old,true],[names,true],[{...old,lush:'繁茂'},false]]){
  assert.equal(!PCP.selfCheck558({ug:{biomes}}).failed.includes('ug'),valid);
}
console.log('PASS #56 cd5ebdd3b7 0.6.35, all 12 Chinese names');

const walls = {WALL_MS:30000,WALL_FROM:{25:28000,50:25000,75:22000,100:18000,150:10000},WALL_DEEP:{FROM:250,MS:5000}};
assert.equal(PCP.ugWallSeconds620(1,2),90);
assert.equal(PCP.ugWallSeconds620(1,2,walls),60);
assert.equal(PCP.ugWallSeconds620(75,250,walls),175*22+5);
assert.equal(PCP.ugWallSeconds620(150,251,walls),100*10+2*5);

// Exercise the private dispatch function without exporting test-only entry points.
const source = fs.readFileSync(path.join(root,'compute.js'),'utf8');
const slots = new Function('C','D',source.slice(source.indexOf('const dispatchThemes='),source.indexOf('function depthStats308'))+
  ';return {dispatch:dispatchSlots,enumerate:dispatchEnumerated}');
for(const keys of [Object.keys(old),Object.keys(names)]){
  const ug = {biomes:Object.fromEntries(keys.map(b=>[b,{}]))};
  const previous=PCC.UG_THEMES;
  PCC.UG_THEMES=keys;
  const calc = {ugBiomes:()=>keys,ugThemePool:PCC.ugThemePool};
  const {dispatch,enumerate} = slots(()=>calc,{ug});
  const unknown=dispatch({},10,[0,1,2,3]);
  for(const row of unknown){
    assert.equal(row.b,null);
    for(const b of keys)assert.ok(Math.abs(row.odds[b]-1/keys.length)<1e-10);
  }
  if(keys.length===12){
    delete calc.ugBiomes;
    const rows=dispatch({next:Object.keys(added).slice(0,4)},10,[0,1,2,3]);
    assert.deepEqual(rows.slice(0,4).map(r=>r.b),Object.keys(added).slice(0,4));
    for(const b of keys)assert.equal(rows[4].odds[b]||0,b in old||['hideout','meteor'].includes(b)?1/8:0);
    // Compare against explicit enumeration of all outcomes on small mixed queues.
    for(const under of [{next:['lush','lush']},{slots:[{bay:0,theme:'industrial'}],next:['ossuary',null]}]){
      const expected=enumerate(keys,[1,0],5,[null,under.slots?.[0].theme||null],under.next.slice().reverse());
      dispatch(under,5,[1,0]).forEach((r,i)=>{
        assert.equal(r.b,expected[i].b);
        for(const b of keys)assert.ok(Math.abs((r.odds[b]||0)-(expected[i].odds[b]||0))<1e-10,b);
      });
    }
  }
  PCC.UG_THEMES=previous;
}
console.log('PASS 6/12 theme dispatch, unknown bays, duplicate/active exclusions and wall timing');

const snap = {
  ...PCP.slim({trainer:{id:'test620',since:1700000000000},adv:{unlocked:101,chapter:59,badges:[],gifts:{}},
    stats:{},mons:[],team:[],dex:{}}),
  seed:{id:'test620',since:1700000000000},readAt:Date.now(),
  mons:[6,9,130].map(i=>({u:'m'+i,i,l:80,r:2,s:0,w:'box',x:0})),
  under:{day:PCP.ugDate(),sent:0,extra:3,used:{},regionBlocked:[],slots:[],best:80,
    next:['lush','industrial','frozen','ossuary'],shown:['hideout','meteor']}
};
const ug = require('../chrome/data/ug.json');
// Only the UI fixture needs all twelve type labels before the data branch lands.
const expanded = {...ug,biomes:{...ug.biomes}};
for(const [b,list] of Object.entries(types))expanded.biomes[b]??={...ug.biomes.flooded,types:list.split(' ')};
const endgame = require('../chrome/data/endgame565.json');
const eg = {...endgame,allMega:null,ug:{...endgame.ug}};
for(const b of Object.keys(added))eg.ug[b]??=eg.ug.flooded;

async function panels(page){
  const result = await page.evaluate(async ({snap,eg,keys})=>{
    const host = document.createElement('div');
    document.body.append(host);
    PCEndgameView565.render(host,snap,{endgame565:eg});
    const click = label=>[...host.querySelectorAll('button')].find(el=>el.textContent.includes(label)).click();
    click('各玩法最强队');
    click('地下通道');
    const titles = host.innerText;
    host.replaceChildren();
    const text = [];
    const controller = PCInvestView.controller(()=>({
      terminate(){},
      postMessage(){this.onmessage({data:{res:{goal:'depth',base:50,rows:[]}}});}
    }), '/', String);
    for(const b of keys){
      controller.mount(host,'under',snap,{b,bay:0,start:1,team:snap.mons.map(m=>m.u)});
      await new Promise(resolve=>setTimeout(resolve,0));
      text.push(host.innerText);
    }
    controller.stop();
    host.remove();
    return {titles,text};
  },{snap,eg,keys:Object.keys(added)});
  assert.ok(result.titles.includes('12生态'));
  Object.values(added).forEach((zh,i)=>{
    assert.ok(result.titles.includes(zh+'通道'),zh+' endgame');
    assert.ok(result.text[i].includes('第 1 队 · '+zh+' · 1 层起'),result.text[i]);
  });
}

async function run(launcher){
  // Firefox worker imports can bypass page.route. Use the real checkout for these imports.
  const local=await require('./static454.cjs')(root);
  const browser=await launcher.launch({headless:true});
  try{
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      const page=await browser.newPage({viewport:{width,height},timezoneId:'Asia/Shanghai'});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('crash',()=>errors.push('page crashed'));
      page.setDefaultTimeout(10000);
      let full=false;
      await page.route('**/*',route=>{
        const url=new URL(route.request().url());
        if(url.origin!==local)return route.abort();
        const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
        if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404});
        if(full&&url.pathname==='/data/ug.json')return route.fulfill({json:expanded});
        return route.fulfill({path:file});
      });
      await page.addInitScript(s=>{
        const store={pcpSnap:s},events={addListener(){},removeListener(){}};
        window.chrome={
          runtime:{id:'vx620',getManifest:()=>({version:'6.2.0'}),getURL:p=>new URL(p,location.href).href,
            sendMessage:(m,cb)=>cb?.({ok:false}),onMessage:events},
          storage:{onChanged:events,local:{
            get(k,cb){const v=typeof k==='string'?{[k]:store[k]}:{...store};cb?.(v);return Promise.resolve(v);},
            set(o,cb){Object.assign(store,o);cb?.();return Promise.resolve();}
          }}
        };
      },snap);
      for(const expandedData of [false,true]){
        full=expandedData;
        await page.goto(local+'/planner.html');
        await page.click('#tabs .subtabs button[data-t="ug"]');
        const main=page.locator('#main[data-page="ug"]');
        await main.locator('.remsec').waitFor();
        const text=await main.innerText();
        for(const [b,zh] of Object.entries(added)){
          assert.ok(text.includes(icons[b]+' '+zh),b+' '+text.slice(0,650));
          assert.ok(!text.includes(b),b);
        }
        if(full){
          assert.equal(await page.evaluate(()=>PCC.ugBiomes().length),12);
          const cards=await main.locator('summary').allTextContents();
          for(const zh of Object.values(added))assert.ok(cards.some(t=>t.includes(zh)&&t.includes('今天可选')),zh);
        }
        const overflow=await main.evaluate(el=>[document.documentElement,el,...el.querySelectorAll('.remsec,.remgrid,.remz,.remz-h')]
          .filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>[x.className,x.clientWidth,x.scrollWidth]));
        assert.deepEqual(overflow,[]);
        assert.ok((await page.screenshot()).length>1000);
      }
      await panels(page);
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('PASS '+launcher.name()+' '+width+'x'+height+' Planner icons, today labels, view140, endgame, zero overflow/errors');
    }
  }finally{await browser.close();}
}
(async()=>{await run(chromium);await run(firefox);})().catch(e=>{console.error(e);process.exitCode=1;});
