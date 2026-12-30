'use strict';
// Use the native game renderer, its own saves, and the exact read-only callback in game.js.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open}=require('./vx633-all-teamswitch-matrix.test.cjs');
const {setupPension710}=require('./pen710-feed.ui.cjs');
const old=process.argv.includes('--baseline712');
const source=f=>old?execFileSync('git',['show','4aebfe55:chrome/'+f+'.js'],{encoding:'utf8',maxBuffer:12e6,windowsHide:true}):
  fs.readFileSync(path.resolve(process.env.PCP_EXT712||'chrome',f+'.js'),'utf8');
function reader712(){
  const js=source('game').replaceAll('\r\n','\n');
  const a=js.indexOf('function eggSource422('),b=js.indexOf('\n}',a);
  const k=js.indexOf('(eggOnly=false',js.indexOf('PCP.pichu.mount(')),l=js.indexOf('\n  });',k);
  const r=old?a:js.indexOf('function receiptReader712(');
  assert(r>0&&r<=a&&b>a&&k>b&&l>k);
  return '(()=>{'+js.slice(r,b+2)+'\n'+
    'let saveRaw=null,saveSnapshot=null,saveApplied=1,saveSequence=1;'+
    'const rawSave=()=>window.inject712??localStorage.getItem(client633.CONFIG.SAVE_KEY),swallow588=(k,e)=>{window.readErrors712.push(k)};'+
    'window.readErrors712=[];window.ack712=()=>{saveRaw=rawSave();saveSnapshot=eggSource422(PCP.slim(JSON.parse(saveRaw),{}))};'+
    'window.snap712=()=>saveSnapshot;window.fresh712='+js.slice(k,l+4)+';ack712()})();';
}
async function fixture(browser,w=390,h=844){
  const page=await open(browser,w,h);
  await page.evaluate(setupPension710);
  for(const f of ['combat-core569','core','pichu'])await page.addScriptTag({content:source(f)});
  await page.addScriptTag({content:reader712()});
  await page.evaluate(key=>{
    window.refresh710=PCP.pichu.mount(snap712,key,()=>!!window.dead710,fresh712);
    window.start712=(minutes=239,stock=5)=>{
      const n=setup710('need',minutes,0,stock);
      ack712();refresh710();return n;
    };
  },require('../chrome/data/wild.json').key);
  return page;
}
async function confirm(browser,engine,w,h){
  const p=await fixture(browser,w,h);
  try{
    const result=await p.evaluate(()=>{
      const G=client633.Game,S=G.S,screen=document.querySelector('#screen-pension');
      const dialog=()=>document.querySelector('dialog[data-pcp="berry710"]');
      const button=()=>document.querySelector('#pen-berries [data-berry="berry-oran"]');
      const yes=()=>dialog().querySelector('button:last-child');
      const close=()=>dialog()?.querySelector('button').click();
      const res={};
      for(const name of ['stock','empty','refill','cancel','reopen','escape','pagehide','return','removed','server','parent','egg','speed','owner','waiting','restocked','relogin','irrelevant','accept']){
        const n=start712(239,name==='refill'?0:5);
        button().click();
        if(!dialog()?.open)throw Error('missing dialog '+name);
        const ok=yes(),d=dialog(),owner=S.trainer.id;
        switch(name){
          case 'stock':S.items['belue-berry']--;G.save();break;
          case 'empty':S.items['belue-berry']=0;G.save();break;
          case 'refill':S.items['belue-berry']=1;G.save();break;
          case 'cancel':close();break;
          case 'reopen':close();button().click();d.dispatchEvent(new Event('cancel'));break;
          case 'escape':d.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));break;
          case 'pagehide':window.dispatchEvent(new Event('pagehide'));break;
          case 'return':screen.classList.remove('active');refresh710();screen.classList.add('active');refresh710();break;
          case 'removed':d.remove();break;
          case 'server':window.Cloud.eggServer=true;break;
          case 'parent':S.pension.mons[1].mon.uid+='b';G.save();break;
          case 'egg':S.pension.laid++;G.save();break;
          case 'speed':S.items['berry-oran']--;G.save();break;
          case 'owner':S.trainer.id++;G.save();break;
          case 'waiting':S.pension.wait=[{id:25}];G.save();break;
          case 'restocked':
            S.items['belue-berry']--;G.save();ack712();refresh710();
            S.items['belue-berry']++;G.save();ack712();refresh710();break;
          case 'relogin':
            S.trainer.id++;G.save();ack712();refresh710();
            S.trainer.id--;G.save();ack712();refresh710();break;
          case 'irrelevant':S.mons[0].xp++;G.save();ack712();refresh710();break;
        }
        const before=state710();
        ok.click();
        if(name==='accept')ok.click();
        const after=state710();
        res[name]=[before[1]-after[1],after[0]-before[0],after[3]-before[3],Number(!!dialog()?.open)];
        if(after[2]!==before[2]||n>after[0])throw Error('unexpected native state '+name);
        close();S.trainer.id=owner;window.Cloud.eggServer=false;
        if(!d.isConnected){screen.classList.remove('active');refresh710();screen.classList.add('active');refresh710()}
      }
      if(readErrors712.length)throw Error(readErrors712.join(','));
      return res;
    });
    const used=Object.entries(result).filter(([,r])=>r[0]).map(([n])=>n);
    if(old){
      console.log('BASELINE',engine,w,'consumed',used.join(','));
      assert(used.includes('stock')&&used.includes('cancel')&&used.includes('restocked')&&used.includes('relogin'));
    }else{
      for(const [name,v] of Object.entries(result)){
        const count=+['irrelevant','accept'].includes(name);
        assert.deepEqual(v,[count,count,count,+(name==='reopen')],name);
      }
      console.log('PASS confirmations',engine,w,Object.keys(result).length);
    }
    assert.deepEqual(p.errors,[]);
  }finally{await p.close()}
}
async function hold(browser,engine){
  const p=await fixture(browser);
  try{
    const counts={};
    for(const test of ['parent','stock','owner','server','return','miss','cancel','hidden','release','unchanged']){
      await p.evaluate(()=>{window.Cloud.eggServer=false;start712(180)});
      const b=p.locator('#pen-berries [data-berry="berry-oran"]');
      await b.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      const box=await b.boundingBox();
      await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
      await p.mouse.down();
      await p.evaluate(test=>{
        const G=client633.Game,S=G.S,screen=document.querySelector('#screen-pension');
        if(state710()[1]!==99)throw Error('first native item was not consumed');
        switch(test){
          case 'stock':S.items['belue-berry']--;G.save();break;
          case 'parent':S.pension.mons[1].mon.uid+='x';G.save();break;
          case 'owner':S.trainer.id++;G.save();break;
          case 'server':window.Cloud.eggServer=true;break;
          case 'return':screen.classList.remove('active');refresh710();screen.classList.add('active');refresh710();break;
          case 'miss':window.inject712=JSON.stringify({...saved633(),items:{...S.items,'berry-oran':100}});break;
          case 'cancel':window.dispatchEvent(new PointerEvent('pointercancel'));break;
          case 'hidden':window.dispatchEvent(new Event('pagehide'));break;
        }
      },test);
      if(test==='release')await p.mouse.up();
      await p.waitForTimeout(520);
      if(test!=='release')await p.mouse.up();
      counts[test]=await p.evaluate(test=>{
        const G=client633.Game;
        if(test==='owner'){G.S.trainer.id--;G.save()}
        delete window.inject712;
        return 100-state710()[1];
      },test);
    }
    console.log(old?'BASELINE hold':'CHECK hold',engine,JSON.stringify(counts));
    if(old)assert(counts.parent>1&&counts.stock>1&&counts.return>1);
    else for(const [test,n] of Object.entries(counts))assert(test==='unchanged'?n>=2:n===1,test+' '+n);
    assert.deepEqual(p.errors,[]);
  }finally{await p.close()}
}
module.exports={fixture,old,reader712,source};
if(require.main===module)(async()=>{
  for(const name of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await pw[name].launch({headless:true});
    try{
      for(const [w,h] of old?[[390,844]]:[[390,844],[820,1180],[1280,800]])await confirm(b,name,w,h);
      await hold(b,name);
    }
    finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
