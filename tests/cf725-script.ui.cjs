'use strict';
// Open the single-file build through its ordinary launcher. Real iframe, queue
// storage and embedded workers, with an isolated synthetic snapshot.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium',dir=process.env.PCP_SHOTS||'dist/qa-script725';
fs.mkdirSync(dir,{recursive:true});
async function test(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,serviceWorkers:'block',timezoneId:'Asia/Shanghai'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
  const host='https://pokecatch-online.app/';
  await p.route('**/*',r=>r.request().url()===host?r.fulfill({contentType:'text/html',body:'<!doctype html><div id="app"></div>'}):r.abort());
  await p.addInitScript(()=>{
    const write=Storage.prototype.setItem;
    window.writes725=0;
    Storage.prototype.setItem=function(k,v){
      if(k==='gachamon-save-v1')throw Error('unexpected write '+(++window.writes725));
      return write.call(this,k,v);
    };
  });
  try{
    await p.goto(host);
    await p.addScriptTag({path:path.resolve('pcplanner.user.js')});
    await p.locator('[data-pcp=btn]').evaluate(b=>b.click());
    const f=await(await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
    await f.waitForFunction(()=>window.PCP_APP?.data()?.endgame565&&PCP_APP.data().moves);
    await f.evaluate(async()=>{
      const ids=[73831,248,473,461,464,471,131,6,9,149];
      const s=PCP.slim({trainer:{id:22,since:11},mons:ids.map((id,i)=>({id,uid:123+i,level:86,rank:3,td:0,shiny:i===0,where:'box'})),
        items:{'mystery-candy':10,'taste-spicy':25,'taste-dry':25}});
      const team=s.mons.map(m=>m.u),day=PCP.ugDate();
      Object.assign(s,{lastTick:Date.now(),team:team.slice(0,6),eventTeams:{bloc:team,candy:team.slice(0,6),'under:0':team.slice(0,3)},
        story:{chapter:2,unlocked:6,badges:[]},cur:{foe:145,elite:0},under:{next:['flooded'],slots:[],gems:{}},
        program8:{day,candy:'grass',bloc:{boss:71,taste:'atk'}}});
      const stats=window.stats725={posts:0,trials:0};
      // The script factory returns its own worker object. Observe the instance.
      window.Worker=new Proxy(window.Worker,{construct(factory,args){
        const worker=Reflect.construct(factory,args),post=worker.postMessage.bind(worker);
        worker.postMessage=(data,...transfer)=>{
          const q=data?.experiment;
          if(q?.mode==='candy'){stats.posts++;stats.trials+=q.paired403-(q.prefix404?.floors?.length||0)}
          return post(data,...transfer);
        };
        return worker;
      }});
      await (window.browser||window.chrome).storage.local.set({pcpSnap:s,pcpEvtDay:{candy:{day,type:'grass'},bloc:{day,boss:71,taste:'atk'}}});
      PCP_APP.setSnap(s,'manual');
    });
    await f.locator('#tabs [data-t=lv]').first().tap();
    await f.locator('#tabs [data-t=box]').first().tap();
    const card=f.locator('[data-box-care="123"]');
    await card.locator('>summary').tap();await card.getByText('🌈 口味',{exact:true}).tap();
    const fold=card.locator('[data-pcp=taste-preview]');
    await fold.locator('summary').tap();
    const compare=fold.locator('section[data-taste680]'),btn=compare.getByText('糖厂',{exact:true});
    let scores;
    for(let n=0;n<4;n++){
      await btn.tap();await btn.waitFor({timeout:65000});
      const values=await compare.locator('div b').allTextContents();
      console.log(engine,width,n,values,await compare.locator('div').last().textContent(),await f.evaluate(()=>stats725));
      assert.equal(values.length,4);
      assert(values.every(x=>x&&!/undefined|NaN/.test(x)));
      if(n)assert.deepEqual(values,scores);
      else scores=values;
      assert.deepEqual(await f.evaluate(()=>stats725),{posts:4,trials:48});
    }
    await compare.screenshot({path:path.join(dir,engine+'-'+width+'.png')});
    assert.equal(await p.evaluate(()=>writes725),0);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,width,'4 routes x 4 clicks, 48 total trials, 0 writes');
  }finally{await p.close()}
}
(async()=>{
  const browser=await pw[engine].launch({headless:true});
  try{for(const [w,h] of [[390,844],[820,1180],[1280,800]])await test(browser,w,h)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
