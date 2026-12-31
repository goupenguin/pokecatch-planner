'use strict';
// Fixed board, otherwise identical game, CSS, seed, viewport and extension entry.
const assert=require('node:assert/strict'),setup=require('./heat515.ui.cjs');
const engine=process.env.ENGINE407||'chromium',play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const old=process.env.OLD733==='1';
process.env.REF515='working';
async function seed(page){
  await page.evaluate(()=>{
    const g=real440.Game,s=g.S;
    s.dex={};s.seen={};s.seenShiny={};
    for(let i=1;i<=721;i++){s.dex[i]={caught:1,n:1};s.seen[i]=true}
    s.dex[25].shiny=true;s.seenShiny[25]=true;
    s.tradeWish=[{id:25,shiny:true},{id:7,shiny:false},{id:1,shiny:true},{id:47901,shiny:true}];
    s.mons[0].fav=true;real440.Mega.rankBack();g.save();
    const layout=Element.prototype.getClientRects;
    const send=Worker.prototype.postMessage;
    window.meter733={layouts:0,workers:0,clicks:0};
    Element.prototype.getClientRects=function(){
      if(this.hasAttribute('data-meter733'))meter733.layouts++;
      return layout.call(this);
    };
    Worker.prototype.postMessage=function(m,...args){
      if(m?.t==='market72')meter733.workers++;
      return send.call(this,m,...args);
    };
  });
}
(async()=>{
  const browser=await play[engine].launch({headless:true});
  try{await setup(browser,390,async p=>{
    p.setDefaultTimeout(12000);
    await p.evaluate(()=>{
      document.body.classList.remove('titled');
      document.querySelectorAll('.title-fx,#title-screen').forEach(x=>x.remove());
      document.querySelectorAll('.screen.active').forEach(x=>x.classList.remove('active'));
      const screen=document.getElementById('screen-trade');
      screen.innerHTML='<div id="trade-root"><div class="ot-tabs"><button data-ot-tab="">普通</button><button data-ot-tab="1" class="on">异色</button></div><div class="ot-board pc-grid ot-spgrid" id="ot-offers"></div></div>';
      const board=document.getElementById('ot-offers');
      window.make733=(id,shiny=true)=>{
        const btn=document.createElement('button');
        btn.type='button';btn.className='ot-sp ot-cell';btn.dataset.meter733='';
        btn.dataset.k=id+':'+(+shiny);btn.dataset.n='1';
        btn.innerHTML=real440.Screens.trade.monBox(id,shiny,'get',72);
        return btn;
      };
      window.replace733=()=>board.replaceChildren(...[...Array.from({length:317},(_,i)=>i+1),479,47901,47902].map(id=>make733(id)));
      replace733();board.addEventListener('click',()=>meter733.clicks++);
      screen.classList.add('active');dispatchEvent(new Event('pageshow'));
    });
    const live=()=>p.locator('#ot-offers [data-pcp-hard]').evaluateAll(nodes=>nodes.map(n=>n.dataset.k||n.dataset.oid).sort());
    const wait=keys=>p.waitForFunction(keys=>JSON.stringify([...document.querySelectorAll('#ot-offers [data-pcp-hard]')].map(x=>x.dataset.k||x.dataset.oid).sort())===JSON.stringify(keys),keys.slice().sort());
    await p.locator('[data-pcp=market72] summary').waitFor();
    const expected=['25:1','1:1','47901:1'];
    if(!old)await wait(expected);
    const initial=await live();
    assert.ok(old?initial.length>200:initial.length===3);
    await p.evaluate(()=>{
      window.before733=localStorage.getItem(real440.CONFIG.SAVE_KEY);
      meter733.layouts=0;meter733.workers=0;
    });
    const samples=[];
    for(let i=0;i<8;i++){
      const before=await p.evaluate(()=>{replace733();return meter733.layouts});
      await p.waitForFunction(cnt=>document.querySelectorAll('#ot-offers [data-pcp-hard]').length===cnt,initial.length);
      samples.push(await p.evaluate(()=>meter733.layouts)-before);
    }
    const after=await p.evaluate(()=>({...meter733,save:before733===localStorage.getItem(real440.CONFIG.SAVE_KEY)}));
    console.log(engine,old?'old':'new','320 groups, initial marks',initial.length,'rebuilds',samples,'layouts',after.layouts,'reports',after.workers);
    assert.equal(after.clicks,0);assert.ok(after.save);assert.equal(after.workers,0);
    if(old){assert.ok(after.layouts>=1600);return}
    assert.ok(after.layouts<=3*8);
    await p.evaluate(()=>{
      const board=document.getElementById('ot-offers');
      for(let j=0;j<60;j++)board.querySelector('[data-k="7:1"]').setAttribute('data-n',String(j+1));
    });
    await p.waitForTimeout(390);
    assert.equal(await p.evaluate(()=>meter733.layouts),after.layouts,'irrelevant quote updates');
    await p.evaluate(()=>{
      const group=k=>document.querySelector('[data-k="'+k+'"]');
      group('1:1').dataset.n='0';
      group('25:1').classList.add('ot-gone');
      group('47901:1').dataset.k='47902:1';
    });
    await wait([]);
    await p.evaluate(()=>{
      const b=document.getElementById('ot-offers');
      b.replaceChildren(make733(7,false),make733(7,true),make733(479),make733(47902),make733(25,false));
      const tile=(key,get,give,extra='')=>{
        const n=document.createElement('button');
        n.className='ot-tile '+extra;n.dataset.oid=key;
        n.innerHTML=real440.Screens.trade.monBox(get,true,'get',60)+real440.Screens.trade.monBox(give,true,'give',60);
        b.append(n);
      };
      tile('receive',1,7);tile('send',7,1);tile('own',1,7,'own');tile('gone',1,7,'ot-gone');
    });
    await wait(['receive']);
    await p.evaluate(()=>document.querySelector('[data-oid="receive"]').classList.add('own'));
    await wait([]);
    await p.evaluate(()=>document.getElementById('ot-offers').replaceChildren(make733(47901)));
    await wait(['47901:1']);
    await p.evaluate(()=>{real440.Game.S.tradeWish=[];real440.Game.save()});
    await wait([]);
    await p.evaluate(()=>{meter733.layouts=0;replace733()});
    await p.waitForTimeout(390);
    assert.deepEqual(await live(),[]);assert.equal(await p.evaluate(()=>meter733.layouts),0);
    assert.equal(await p.evaluate(()=>meter733.clicks),0);
    console.log('PASS receipt side, removal, owned, hidden, forms, colors, empty wishes and no automated exchange');
  },seed)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
