const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:320,height:680},hasTouch:true}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3200);
 await p.setContent('<main><div id="screen-pension" class="active"><div id="pen-grid"><button class="pc-cell" data-uid="a"><span id="bad">寄放</span></button><button class="pc-cell" data-uid="b">皮卡丘</button></div><div id="pen-res"><button class="pen-res" data-uid="p">替换</button></div><div class="pen-panel"><div class="pen-top"></div><div id="pen-eggs"><button data-egg="9" class="pen-egg ready">孵化</button></div></div></div></main>');
 for(const f of ['core','pichu'])await p.addScriptTag({path:'chrome/'+f+'.js'});
 await p.evaluate(key=>{
  const r=PCP.mkRoll(key,9,7);let n=1;while(r('egg',n,2)>=.01||r('egg',n+1,2)<.01)n++;
  window.s={seed:{since:9,id:7},eggLaid:n,johtoEgg183:true,eggs:[],mons:[{u:'a',i:1,w:'box'},{u:'b',i:25,w:'box'},{u:'d',i:132,w:'pension'},{u:'p',i:26,w:'pension'}]};
  window.n=n;window.other=n+1;while(r('egg',other,2)>=.01)other++;window.log=[];window.refresh=PCP.pichu.mount(()=>s,key,()=>false);
  for(const el of document.querySelectorAll('button'))el.onclick=()=>log.push(el.dataset.uid||el.dataset.egg);
 },require('./data/wild.json').key);
 const d=p.locator('dialog[data-pcp=guard305]'),logs=()=>p.evaluate(()=>log);
 const bad=()=>p.locator('#bad').tap(),yes=()=>d.getByText(/^仍要/).click();
 await bad();assert.match(await d.innerText(),/确定要错过/);assert.deepEqual(await logs(),[]);
 assert(await d.evaluate(n=>n.scrollWidth<=n.clientWidth&&n.contains(document.activeElement)&&document.activeElement.textContent.startsWith('取消')));
 await p.keyboard.press('Enter');assert.deepEqual(await logs(),[]);
 await bad();await p.keyboard.press('Escape');assert.deepEqual(await logs(),[]);
 await bad();await yes();assert.deepEqual(await logs(),['a']);
 await bad();await p.evaluate(()=>{s.eggLaid++});await yes();assert.deepEqual(await logs(),['a']);
 await bad();assert.deepEqual(await logs(),['a','a']);
 await p.evaluate(()=>{s.eggLaid=n});await p.getByText('皮卡丘',{exact:true}).click();assert.deepEqual(await logs(),['a','a','b']);
 await p.evaluate(()=>document.querySelector('.pc-cell').classList.add('picked'));await p.locator('.pen-res').click();await yes();assert.equal((await logs()).at(-1),'p');
 await p.evaluate(()=>{s={...s,eggLaid:other,mons:[...s.mons,{u:'x',i:4,w:'pension'}],incubators:1,eggs:[{uid:'9',id:172,k:n-1}]};refresh()});
 await d.getByText('知道了，去调整').click();await p.evaluate(()=>refresh());assert.equal(await d.count(),0);
 await p.locator('.pen-egg').click();await d.getByText('取消，保留机会').click();assert(!(await logs()).includes('9'));
 await p.locator('.pen-egg').click();await p.evaluate(()=>{s={...s,seed:{since:8,id:7},johtoEgg183:false};refresh()});
 assert.equal(await d.count(),0);assert(!(await logs()).includes('9'));await p.locator('.pen-egg').click();assert.equal((await logs()).at(-1),'9');
 assert.deepEqual(errors,[]);console.log('PASS 320px touch, Enter, escape, confirmation once, stale serial, eligible parent, swap, reminder, hatch, owner, Johto');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
