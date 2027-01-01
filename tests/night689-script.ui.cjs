'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium';
async function main(){
  const b=await pw[engine].launch({headless:true});
  try{
    const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block',timezoneId:'Asia/Shanghai'});
    const errors=[];
    p.on('pageerror',err=>errors.push(err.message));p.setDefaultTimeout(12000);
    const host='https://pokecatch-online.app/';
    await p.route('**/*',r=>r.request().url()===host?r.fulfill({contentType:'text/html',body:'<!doctype html><div id="app"></div>'}):r.abort());
    await p.addInitScript(()=>{
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k==='gachamon-save-v1')throw Error('unexpected game save');
        return write.call(this,k,v);
      };
    });
    async function launch(){
      await p.goto(host);
      await p.addScriptTag({path:path.resolve('pcplanner.user.js')});
      await p.locator('[data-pcp=btn]').evaluate(el=>el.click());
      const f=await(await p.waitForSelector('iframe[data-pcp=panel][data-health=ok]')).contentFrame();
      await f.waitForFunction(()=>window.PCP_APP?.data()?.endgame565&&PCP_APP.data().moves);
      return f;
    }
    const scenario=require('./silent843-reload.cjs');
    for(let stage=0;stage<3;stage++){
      const frame=await launch();
      const result=await frame.evaluate(scenario,stage);
      console.log(engine,result);
      assert.equal(result.stage,stage);
      if(stage===2)assert.deepEqual(result.hits,['bloc','candy']);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS NIGHT843',engine,'single-file worker, IndexedDB, reload during a type and both morning proofs');
  }finally{await b.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1});
