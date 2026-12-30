'use strict';
// Offline public client only. All game actions use an isolated synthetic roster.
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {bootRealPage}=require('./frontend-e2e680.ui.cjs');
const baseline=process.argv.includes('--baseline714');
const src=baseline?cp.execFileSync('git',['show','c41dfcf6:chrome/game.js'],{encoding:'utf8',maxBuffer:12e6,windowsHide:true}):
  fs.readFileSync(process.env.SOURCE714||'chrome/game.js','utf8');
const feed='[data-pcp="feed503"]',redBtn='.dc-head [data-pcp=candy-green]';
const big='exp-candy-big',xl='exp-candy-xl',small='exp-candy-s',rare='rare-candy';
const width=+(process.env.WIDTH714||390),height=({390:844,820:1180,1280:800})[width];
async function run(b,engine,name){
  const red=name==='red',line=red?89:79,numeric=name==='numeric',plain=name==='plain';
  const stopAt=name==='reserve'?6:2;
  const cfg={engine,width,height,hasTouch:true,boxCount:1544,distinctBox:true,plainJson:plain,numericUids:numeric,
    slot1Lv:line-1,slot1Rank:3,slot1XpGap:810000*3+202500,
    items:{'exp-candy-big':12,'exp-candy-xl':16,'exp-candy-m':20,'exp-candy-s':25,'rare-candy':25}};
  const {page:p,errors}=await bootRealPage(b,cfg,src);
  const action=p.locator(feed);
  const read=()=>p.evaluate(()=>window.state714());
  try{
    await p.evaluate(({stopAt,red})=>{
      const G=real440.Game,S=G.S,uid=S.team[1],owner=PCP.ugOwner({seed:S.trainer});
      const reserve='pcpReserve429-'+owner;
      window.reserve714=reserve;
      const m=window.m714={rows:0,full:0,one:0,slims:0,reads:[],begin:null},unpack=PCP.unpack,slim=PCP.slim;
      PCP.unpack=function(v,...a){
        if(m.begin!=null&&Array.isArray(v?.mz?.m)){
          m.rows+=v.mz.m.length;
          if(v.mz.m.length>1)m.full++;else m.one++;
        }
        return unpack.call(this,v,...a);
      };
      PCP.slim=function(v,...a){
        if(m.begin!=null&&v?.mons?.length>10)m.slims++;
        return slim.call(this,v,...a);
      };
      // Count work from a real button press up to its first native use.
      document.addEventListener('click',e=>{
        if(e.target.closest?.('[data-pcp="feed503"]'))m.begin=performance.now();
      },true);
      const use=G.useItem;
      G.useItem=function(...args){
        if(m.begin!=null){m.reads.push(+(performance.now()-m.begin).toFixed(1));m.begin=null}
        const ok=use.apply(this,args);
        if(ok&&__doses680.length===stopAt){
          const cover=document.createElement('div');
          cover.className='modal dexcard-modal oc-modal';
          document.getElementById('modal-root').appendChild(cover);
        }
        return ok;
      };
      window.state714=()=>{
        const member=G.getMon(uid),a=document.querySelector('[data-pcp=feed503]'),s=unpack(JSON.parse(localStorage.getItem(real440.CONFIG.SAVE_KEY)));
        const mon=s.mons.find(r=>r.uid===uid);
        return {lv:member.level,xp:member.xp,gap:G.xpForNext(member.level,member)-member.xp,rank:member.rank,team:S.team.slice(),items:{...S.items},metrics:m,rows:s.mons.length,live:S.mons.length,
          saved:[mon.level,mon.xp,mon.rank,s.items,s.team],confirm:!!document.querySelector('.rk-modal'),
          cover:!!document.querySelector('.oc-modal'),action:a?.textContent,info:document.querySelector('[data-pcp=feed514]')?.innerText,
          allSame:__doses680.every(a=>a[1]===uid),used:__doses680.map(a=>a[2]),writes:__illegalSaveWrites.slice()};
      };
      return browser.storage.local.set({[reserve]:red?20:10});
    },{stopAt,red});
    await p.locator('#team-slots > .slot').nth(1).tap();
    await p.locator(feed+':enabled').waitFor();
    if(red)await p.locator(redBtn).tap();
    await p.waitForFunction(({redBtn,red})=>document.querySelector(redBtn)?.dataset.mode===(red?'red':'yellow'),{redBtn,red});
    const before=await read();
    assert.equal(before.lv,line-1);
    assert.equal(before.gap,cfg.slot1XpGap,'fixture must match the loaded region');
    assert.equal(before.rows,cfg.boxCount+6);
    assert.equal(before.live,before.rows,'the client must not merge fixture members');
    await action.tap();
    await p.waitForFunction(()=>document.querySelector('.oc-modal')&&document.querySelector('[data-pcp=feed503]').textContent==='一键喂糖');
    await p.waitForTimeout(160);
    const interrupted=await read();
    assert.equal(interrupted.used.length,stopAt,JSON.stringify(interrupted.used));
    assert(interrupted.cover&&interrupted.allSame&&!interrupted.confirm);
    await p.evaluate(async name=>{
      document.querySelector('.oc-modal').remove();
      const G=real440.Game,m=G.getMon(G.S.team[1]);
      if(name==='natural'){
        // The open card can lag behind XP earned in the adventure.
        m.xp=G.xpForNext(m.level,m)-1;
        G.save();
      }
      if(name==='reserve')await browser.storage.local.set({[reserve714]:21});
    },name);
    if(name==='no-rare')await p.locator('[data-pcp=feed514] input').uncheck();
    await p.waitForTimeout(350);
    assert.equal((await read()).used.length,stopAt,'must wait for an explicit retry');
    await p.locator(feed+':enabled').waitFor();
    await action.tap();
    await p.waitForFunction(()=>document.querySelector('[data-pcp=feed503]').textContent!=='取消喂糖');
    await p.waitForTimeout(390);
    const after=await read();
    const nRare=name==='no-rare'?0:name==='reserve'?4:red?5:15;
    const exp=name==='natural'?[big,big,small]:[big,big,big,xl];
    const expected=exp.concat(Array(nRare).fill(rare));
    console.log(baseline?'BASELINE':'CHECK',engine,name,'lvl',after.lv,'items',after.used.length,'rare',after.items[rare],'read',JSON.stringify(after.metrics));
    assert.deepEqual(after.used,expected,after.info);
    assert.equal(after.lv,line+nRare);
    assert.deepEqual(after.saved,[after.lv,after.xp,after.rank,after.items,after.team]);
    const stock={...before.items};
    for(const key of expected)stock[key]--;
    assert.deepEqual(after.items,stock);
    assert.deepEqual(after.team,before.team);
    assert(after.allSame&&!after.confirm&&!after.cover&&after.rank===3);
    assert.deepEqual(after.writes,[]);assert.deepEqual(errors,[]);
    assert.equal(after.metrics.reads.length,2);
    if(!baseline){assert.equal(after.metrics.full,0);assert.equal(after.metrics.slims,0)}
    else if(!plain)assert.equal(after.metrics.rows>=before.rows,true,'initial load must reproduce whole-box decoding');
  }finally{await p.close()}
}
(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await pw[engine].launch({headless:true});
    try{
      for(const name of (process.env.CASE714||'yellow,red,reserve,no-rare,natural,numeric,plain').split(','))await run(b,engine,name);
    }finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
