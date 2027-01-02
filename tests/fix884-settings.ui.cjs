'use strict';
// Synthetic settings, offline local resources, no real system notifications.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const dir=process.env.PCP_PANEL884||path.resolve(__dirname,'../chrome'),shots=process.env.PCP_SHOTS884;
async function panel(browser,script){
  const name=browser.browserType().name(),mode=script?'script':'extension';
  const ctx=await browser.newContext({serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
  try{
    await ctx.route('**/*',r=>{
      const u=new URL(r.request().url()),rel=u.pathname.slice(1);
      if(u.origin==='https://planner.test'&&/^(?:data\/)?[\w.-]+$/.test(rel)&&fs.existsSync(path.join(dir,rel)))
        return r.fulfill({path:path.join(dir,rel)});
      return r.abort();
    });
    await p.addInitScript(({script,version})=>{
      const store={},calls=[];window.calls884=calls;window.ack884='denied';
      window.chrome=window.browser={runtime:{id:script?'pcplanner-userscript':'qa',getURL:k=>location.origin+'/'+k,
        getManifest:()=>({version}),onMessage:{addListener(){}},sendMessage:async m=>{
          if(['notify-status','test'].includes(m.pcp)){calls.push(m.pcp);return {status:window.ack884}}
          return {};
        }},storage:{local:{get:async()=>store,set:async v=>Object.assign(store,v),remove:async()=>{}},onChanged:{addListener(){}}}};
    },{script,version:JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).version});
    await p.goto('https://planner.test/planner.html');
    await p.waitForFunction(()=>!!window.PCP_APP?.data()?.species);
    await p.evaluate(()=>{
      const mons=[248,6,3,9,25,150].map((i,j)=>({i,u:'n'+j,l:60,r:3,s:0,w:'box'}));
      PCP_APP.setSnap({v:1,seed:{id:'fixture884',since:1},mons,team:mons.map(m=>m.u),readAt:Date.now(),items:{},
        under:{day:PCP.ugDate(),slots:[],shown:[]},story:{chapter:40,unlocked:40,badges:[]},dexCaught:[],dexShiny:[]},'manual');
    });
    await p.locator('#tabs [data-t=rem]').first().click();
    const ref=p.locator('details[data-fold=alerts]'),out=p.locator('#r-notify-state'),btn=p.locator('#r-test');
    await ref.locator('summary').click();
    if(script){
      assert.equal(await btn.count(),0);assert.match(await ref.innerText(),/用户脚本只在游戏页内提醒/);
      assert.equal(await p.locator('#r-banner:checked,#r-ring:checked').count(),2);
    }else{
      await p.waitForFunction(()=>document.querySelector('#r-notify-state')?.textContent.includes('禁止'));
      for(const [status,expected] of [['accepted','已接收'],['failed','发送失败'],['paused','暂停'],['unavailable','无法使用']]){
        await p.evaluate(a=>window.ack884=a,status);await btn.click();assert.ok((await out.innerText()).includes(expected));
      }
      await p.locator('#r-notify').uncheck();await btn.click();assert.match(await out.innerText(),/已关闭/);
      assert.equal(await p.evaluate(()=>calls884.filter(x=>x==='test').length),4);
      await p.locator('#r-notify').check();await p.evaluate(()=>window.ack884='accepted');await btn.click();
    }
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      await p.setViewportSize({width,height});
      await ref.evaluate(el=>el.scrollIntoView({block:'center'}));
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      const issues=await ref.evaluate(el=>[...el.querySelectorAll('button,input,p,summary')].flatMap(n=>{
        const r=n.getBoundingClientRect();
        if(!r.width||!r.height)return [];
        const mid=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        return r.left<0||r.right>innerWidth+1||!n.contains(mid)&&!n.closest('label')?.contains(mid)?[n.id||n.tagName]:[];
      }));
      assert.deepEqual(issues,[],name+' '+width+' '+mode+' '+issues.join(','));
      if(shots){fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:path.join(shots,'alerts-'+name+'-'+mode+'-'+width+'.png')})}
      console.log('PASS',name,mode,width);
    }
    assert.deepEqual(errors,[]);
  }finally{await ctx.close()}
}
(async()=>{
  for(const name of ['chromium','firefox']){
    const b=await play[name].launch({headless:true});
    try{for(const script of [false,true])await panel(b,script)}finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
