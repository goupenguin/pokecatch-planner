'use strict';
// Public offline client, synthetic profile. Exercise the client's own modal
// queue, never the real save selection or a cloud request.
const assert=require('node:assert/strict'),path=require('node:path');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright'),setup=require('./heat515.ui.cjs');
const engine=process.env.ENGINE407||'chromium',script=process.env.PCP_USER723;
process.env.REF515=script?'off':'working';
const client=require('./client673.cjs').selected;
assert(client&&['06354','0640'].includes(client.id),'select a supported, hash-verified client');
console.log('public offline client',client.version,client.build);
async function prepare(page){
  await page.evaluate(()=>{
    document.querySelectorAll('.title-fx,#title-screen').forEach(n=>n.remove());
    document.body.classList.remove('titled');
    if(typeof real440.UI.modal!=='function')throw Error('expected native modal');
    window.probe723={writes:0,clicks:0};
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k===real440.CONFIG.SAVE_KEY)throw Error('unexpected game write '+(++probe723.writes));
      return set.call(this,k,v);
    };
    document.addEventListener('click',e=>{
      if(e.target.closest('#modal-root')){probe723.clicks++;e.preventDefault();e.stopImmediatePropagation()}
    },true);
  });
}
async function check(browser,kind,width){
  await setup(browser,width,async p=>{
    if(script){
      await prepare(p);await p.evaluate(()=>{delete window.browser});await p.addScriptTag({path:path.resolve(script)});
      await p.waitForFunction(()=>window.__PCP_USERSCRIPT_3015_STABLE__&&window.__pcpFastSave?.(['stats'])?.stats);
    }
    const result=await p.evaluate(async kind=>{
      const [cls,body]={
        save:['cl-modal','<div class="cl-saves"></div>'],confirm:['cl-modal cl-warn',''],
        cloud:['cl-modal',''],cloudClose:['cl-modal','<button class="dc-x">×</button>'],
        otherTab:['tab-modal',''],gift:['tab-modal merge-dlg','']
      }[kind];
      const root=document.querySelector('#modal-root'),before=__pcpDiagnostics20().session;
      if(root.classList.contains('open'))throw Error('fixture started with a dialog');
      real440.UI.modal({className:'dexcard-modal '+cls,dismissable:false,body,
        actions:[{label:kind==='cloud'?'取消':'Demo',cls:kind==='cloud'?'ghost':'primary'}]});
      await new Promise(resolve=>setTimeout(resolve,120));
      const after=__pcpDiagnostics20().session;
      return {open:root.classList.contains('open'),native:!!root.querySelector('.modal .modal-actions button'),
        epoch:after.epoch-before.epoch,writes:probe723.writes,clicks:probe723.clicks};
    },kind);
    assert.deepEqual(result,{open:true,native:true,epoch:kind==='gift'?0:1,writes:0,clicks:0},JSON.stringify({kind,result}));
    if(process.env.SHOTS723){
      const button=p.locator('#modal-root .modal-actions button').first();
      await button.waitFor({state:'visible'});
      await p.waitForTimeout(280);
      const box=()=>button.evaluate(b=>{
        const r=b.getBoundingClientRect();
        if(r.width<=0||r.height<=0||r.left<0||r.top<0||r.bottom>innerHeight||r.right>innerWidth||
          !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))throw Error('native control covered');
        return [r.x,r.y,r.width,r.height];
      });
      const first=await box();
      await p.screenshot({path:path.join(process.env.SHOTS723,[engine,script?'script':'extension',width,kind].join('-')+'.png')});
      assert.deepEqual(await box(),first,'native button moved');
    }
    console.log('PASS',engine,width,script?'userscript':'extension',kind,JSON.stringify(result));
  },prepare);
}
(async()=>{
  const browser=await pw[engine].launch({headless:true});
  try{
    for(const [k,w] of [['save',390],['confirm',820],['cloud',390],['cloudClose',820],['otherTab',1280],['gift',390]])await check(browser,k,w);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
