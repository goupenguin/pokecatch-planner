// Run with Node, Playwright and Chromium. No network, real save or game account.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const source=fs.readFileSync(path.resolve(process.argv[2]||path.join(__dirname,'game.js')),'utf8');
const first=source.indexOf('const wlShown='),last=source.indexOf('let wildPending84',first);
assert(first>=0&&last>first,'navigation source not found');
async function run(){
  const local=path.resolve(__dirname,'../browser');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(fs.existsSync(local)?local:undefined),args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.route('**/*',r=>r.abort());
    await page.setContent('<main id="test"></main>');
    await page.addScriptTag({content:`
      const rawSleep=t=>new Promise(resolve=>setTimeout(resolve,Math.min(10,t)));
      const dead=()=>false,paused=false,conflict103=()=>false,conflictMsg103='';
      const fillRaid88=async()=>()=>true;
      ${source.slice(first,last)}
      window.execute=wlClickMapChapter;
    `});
    const cases=[
      ['Kalos champion from Unova',{kalos:100,delay:true},'go'],
      ['Kalos after champion',{kalos:101,tab:true},'go'],
      ['locked Kalos',{kalos:101,locked:true},''],
      ['delayed cross-region',{delay:true},'go'],
      ['same region',{same:true},'go'],
      ['hidden previous buttons',{old:true},'go'],
      ['repaint after selection',{rerender:true},'go'],
      ['wrong active region',{wrong:true},''],
      ['changed while opening',{delay:true,change:true},''],
      ['changed at click',{cancel:true},''],
      ['cannot enter locked chapter',{locked:true},''],
      ['restart only',{restart:true},'restart'],
      ['restart button absent',{restart:true,noRestart:true},''],
      ['league row names overlap',{park:true},'go'],
      ['chapter button after raid tab',{tab:true},'go'],
      ['raid entry',{raid:true},'raid'],
      ['hidden old raid entry',{raid:true,old:true},'raid']
    ];
    const failures=[];
    for(const [label,opts,expected] of cases){
      const result=await page.evaluate(async o=>{
        const root=document.querySelector('#test');
        const time=[],actions=[],ci=o.kalos||(o.park?9:52),region=o.kalos?'kalos':o.park?'kanto':'sinnoh',rowKey=o.park?'L':ci;
        let valid=true;
        root.innerHTML='<div id="tabs"><button data-screen="map">progress</button></div><div id="screen-map"></div>';
        const map=document.querySelector('#screen-map');
        const old=o.old?'<aside hidden><button class="rg open active" data-rg="'+region+'">old</button><button class="mp-row" data-ch="'+rowKey+'">old</button><button class="mp-go" data-zone="9000077">old</button><button class="mp-go" data-go="'+rowKey+'">old</button></aside>':'';
        function paint(active,selected=false,tabReady=false){
          const pressed=active===region;
          const key=pressed?rowKey:'L';
          const action=o.raid?'<button class="mp-go" data-zone="9000077">raid</button>':
            (o.noRestart?'':'<button class="mp-restart" data-restart="'+ci+'">restart</button>')+
            '<button class="mp-go" data-go="'+rowKey+'" '+(o.locked?'disabled':'')+'>go</button>';
          map.innerHTML=old+
            '<button class="rg open '+(pressed?'':'active')+'" data-rg="johto">Johto</button>'+
            '<button class="rg open '+(pressed?'active':'')+'" data-rg="'+region+'">target</button>'+
            '<button class="mp-row '+(selected?'sel':'')+'" data-ch="'+key+'">select</button>'+
            (selected?(o.tab&&!tabReady?'<button data-ch-tab="chapter">chapter</button>':action):'');
        }
        map.onclick=e=>{
          const b=e.target;
          if(b.closest('aside'))return actions.push('hidden');
          if(b.dataset.rg){
            time.push('region');
            if(o.change)valid=false;
            setTimeout(()=>paint(region),o.delay?80:0);
          }else if(b.dataset.ch){
            time.push('row');
            if(!map.querySelector('.rg.active[data-rg="'+region+'"]'))return actions.push('wrong area');
            if(o.rerender)paint(region);
            setTimeout(()=>paint(o.wrong?'johto':region,true),o.rerender?60:5);
          }else if(b.dataset.chTab){
            time.push('tab');paint(region,true,true);
          }else actions.push(b.innerText);
        };
        document.querySelector('#tabs button').onclick=()=>{
          time.push('map');map.classList.add('active');
          setTimeout(()=>paint(o.same?region:o.kalos?'unova':'johto'),o.delay?45:0);
        };
        const guard=stage=>valid&&!(o.cancel&&stage==='final');
        const ret=await window.execute(ci,region,o.raid?'mega87':o.restart?'restart':'switch',guard,!!o.park,9000077,[1,2,3,4,5,6]);
        return {actions,time,ret};
      },opts);
      const pass=result.actions.join(',')===expected&&!!result.ret.ok===!!expected;
      console.log(pass?'PASS':'FAIL',label,JSON.stringify(result));
      if(!pass)failures.push(label);
    }
    assert.deepEqual(failures,[]);
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
