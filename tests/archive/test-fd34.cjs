const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844}});
 const js=fs.readFileSync(__dirname+'/game.js','utf8');
 await p.addScriptTag({content:js.slice(js.indexOf('function familyDex34'),js.indexOf('function paint185'))});
 const sp=require('./data/species.json').sp;
 for(const w of [320,390]){
 await p.setViewportSize({width:w,height:700});
 await p.setContent('<style>.dc-sec{display:flex;gap:20px}button{flex:1;min-width:0;height:120px;position:relative}i{position:absolute;top:1px;right:1px;height:16px}</style><main><div class="dc-hero"><img src="/584.gif"></div><div class="dc-sec evo-chain">'+[582,583,584].map(i=>'<button class="evo" data-evo="'+i+'"><i>●</i><div><img class="art" src="/s/'+i+'.gif"></div>'+sp[i].n+'</button>').join('')+'</div></main>');
 const result=await p.evaluate(sp=>{
 const card=document.querySelector('main'),s={dexShiny:[584],dexLost:[582],dexCaught:[584]};
 const draw=x=>familyDex34(card,x,sp),marks=()=>Array.from(card.querySelectorAll('[data-pcp]'));
 draw(s);const a=marks(),before=a.map(x=>x.textContent);
 const rect=e=>e.getBoundingClientRect();
 const fit=a.every(x=>rect(x).left>=rect(x.parentNode).left&&rect(x).top>=rect(x.parentNode.querySelector('i')).bottom);
 const start=performance.now();for(let i=0;i<200;i++)draw(s);
 const ms=(performance.now()-start)/200;
 const same=marks().every((x,i)=>x===a[i]);draw(null);const unknown=marks()[0].textContent;
 draw({...s,dexShiny:[582]});const after=marks().map(x=>x.textContent);
 card.querySelector('button').remove();draw(s);
 return {fit,same,before,after,unknown,n:marks().length,ms}
 },sp);
 assert(result.fit&&result.same);assert.deepEqual(result.before,['图✓ 闪未开','图× 闪未开','图✓ 闪已开']);
 assert.equal(result.after[0],'图✓ 闪已开');assert.equal(result.after[2],'图✓ 闪未开');assert.equal(result.unknown,'图? 闪待核');assert.equal(result.n,2);
 console.log('PASS FD34',w,result.ms);
 }
 }finally{await browser.close()}
})()
