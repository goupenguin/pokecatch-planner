'use strict';
// Compare the previous and current dialogs on the same offline picker and calls.
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const base=process.env.TRADE688_BASE||'72730844';
const prior=cp.execFileSync('git',['show',base+':chrome/trade428.js'],{encoding:'utf8',windowsHide:true});
async function run(b,code,updated){
  const page=await b.newPage({viewport:{width:390,height:844}});
  try{
    await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<div id="modal-root" class="open"></div>'}));
    await page.goto('https://example.invalid/');
    await page.addScriptTag({path:'chrome/core.js'});
    await page.addScriptTag({content:code});
    const result=await page.evaluate(async({updated,tables})=>{
      const root=document.getElementById('modal-root'),save={seed:{since:1,id:1},dexCaught:[19,20,25,52],dexShiny:[25],dexLost:[],
        mons:[{i:4,s:0},{i:19,s:0},{i:20,s:0},{i:25,s:1}],capture505:{open:['kanto'],trades:[],keep:[]}};
      for(let i=0;i<1496;i++)save.mons.push({i:7,s:i%2});
      const snap=id=>({...save,seed:{since:1,id},_calcSig:'box|same'});
      let s=snap(1),on=true,prices=0,loads=0,clicks=0,checks=0,wait=false;
      const row=id=>'<button type="button" class="ot-cell"><i class="ot-box get" data-id="'+id+'"></i><span class="ot-dem d2"></span></button>';
      root.innerHTML='<div class="ot-dlg ot-pickdlg"><div class="dc-head"><span class="dc-sum"></span></div>'+
        '<div class="ot-pick-give"><i class="ot-box give" data-id="4"></i></div><div class="ot-pick-search"></div>'+
        '<div class="ot-grid"><div class="ot-dem-sep"><b>120</b></div>'+Array.from({length:120},(_,i)=>row(i+1)).join('')+'</div></div>';
      root.onclick=()=>clicks++;
      const dialog=PCP.tradeDialog428({
        Observer:MutationObserver,idOf:node=>+node.dataset.id,shiny:()=>false,active:()=>on,snapshot:()=>s,syncing:()=>wait,
        loadRoom:async()=>{loads++;return tables},request:async()=>[[4,5,false,.5]],
        load:async()=>[{sp:{},market72:{tiers:{4:0}}},{score:{4:2}}]
      });
      const state=PCP.tradeState107,room=PCP.tradeRoom688;
      PCP.tradeState107=(...args)=>{prices++;return state(...args)};
      PCP.tradeRoom688=(...args)=>{checks++;return room(...args)};
      window.IntersectionObserver=undefined;
      Date.now=()=>1800000000000;
      const bar=()=>root.querySelector('[data-pcp=want688]');
      const next=()=>new Promise(ok=>setTimeout(ok,0));
      const start=performance.now();
      dialog.bind(true);await next();
      const cold=performance.now()-start;
      const before=prices,t=performance.now();
      for(let i=0;i<40;i++)dialog.refresh();
      const elapsed=performance.now()-t,repeat=prices-before;
      const quotes=root.querySelectorAll('[data-pcp=quote428]').length;
      const quote=[...root.querySelectorAll('[data-pcp=quote428]')].map(n=>n.textContent);
      const log=[];
      if(updated){
        const flags=()=>[...bar().querySelectorAll('button')].map(b=>b.getAttribute('aria-checked')==='true'?1:0).join('');
        const mark=id=>root.querySelector('.ot-grid [data-id="'+id+'"]').parentNode.dataset.pcpWant||'-';
        log.push(flags(),mark(19),mark(6),loads);
        bar().lastElementChild.click();await next();log.push(flags(),mark(19),mark(52),loads,checks);
        s={...s,money:88,battles:99,_calcSig:'box|activity'};dialog.refresh();log.push(checks);
        s={...s,capture505:{...s.capture505,keep:[19]}};dialog.refresh();log.push(mark(19),checks);
        const node=bar(),same=s;wait=true;s=null;dialog.refresh();log.push(node===bar());
        s=same;wait=false;dialog.refresh();
        s=snap(2);dialog.refresh();log.push(flags(),mark(19));bar().firstElementChild.nextElementSibling.click();log.push(flags());
        s=snap(1);dialog.refresh();log.push(flags(),mark(19));on=false;dialog.bind(false);
        log.push(!!bar(),root.querySelectorAll('[data-pcp-want],[data-pcp=quote428]').length,root.querySelector('.ot-dem-sep b').textContent);
        on=true;root.querySelector('.ot-pickdlg').classList.add('ot-wishdlg');dialog.bind(true);await next();log.push(!!bar());
      }
      dialog.hide();
      return {quotes,quote,cold,elapsed,repeat,clicks,log};
    },{updated,tables:{wild:{catch505:require('../chrome/data/wild.json').catch505},evo:require('../chrome/data/evo.json')}});
    assert.equal(result.quotes,120);assert.equal(result.clicks,0);
    return result;
  }finally{await page.close()}
}
(async()=>{
  const b=await pw.chromium.launch({headless:true});
  try{
    const old=await run(b,prior,false),cur=await run(b,fs.readFileSync('chrome/trade428.js','utf8'),true);
    assert.deepEqual(cur.quote,old.quote);
    assert.deepEqual(cur.log,['10','-','missing',0,'11','-','plus',1,1,1,'plus',2,true,'10','-','00','11','-',false,0,'120',false]);
    assert.equal(old.repeat,40);assert.equal(cur.repeat,0);
    for(const [label,r] of [['previous',old],['current',cur]])console.log(label,'quotes',r.quotes,'repeat calls',r.repeat,'open ms',r.cold.toFixed(1),'40 refreshes ms',r.elapsed.toFixed(1));
    console.log('PASS owner, preference, receipt changes, sync, close, wishes, no native clicks');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
