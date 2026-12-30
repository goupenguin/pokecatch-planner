'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
process.env.PCP_OFFICIAL440||=path.resolve(__dirname,'../dist/official453');
process.chdir(path.resolve(__dirname,'..'));
const play=require(process.env.PCP_PLAYWRIGHT||require('node:os').homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const src=fs.readFileSync('tests/friends472.ui.cjs','utf8').replace('top:90px;left:45px','top:730px;left:190px')
.replace("if(solo){","if(mode==='raid'&&window.preused)S.fl.used['f:demo:y']=1;if(solo){")
.replace('window.started=0','window.preused=abort==="quota";window.started=0')
.replace("zone:150,size:", "zone:150,elite:window.eliteTest?1:0,legends:window.eliteTest?1:undefined,size:")
.replace('window.started=0','window.eliteTest=abort==="elite";window.started=0')
.replace("if(abort)return setTimeout",`if(abort?.includes('Switch')&&comparisons===2){
        // Force a second, otherwise legal recommendation which would remove a selected loan.
        const deliver=this.onmessage;
        this.onmessage=e=>{if(e.data?.result)e.data.result.team=['u0','u1','u2','u3','u4','u5'];deliver(e)};
      }
      if(abort)return setTimeout`)
.replace("locator('#try472').click()", "locator('#try472').tap()");
const fixture=new (require('node:module'))(__filename,module);
fixture.filename=__filename;
fixture.paths=module.paths;
fixture._compile(src.replace('comparisons++;','comparisons++;window.normal500=d.normal;'),__filename);
const {setup}=fixture.exports;
const cases=['legend','mega','elite','league','under','raid','short','quota','lateQuota','withdraw','expiry','reopen','manual','retainedWithdraw','retainedExpiry','reopenManual','retainedWithdrawSync','retainedSame','retainedDirectWithdraw','retainedDirectOther','retainedDirectSame','retainedHiddenOnly','retainedSwitchDirectWithdraw','retainedSwitchHidden','retainedSwitchDirect'];
async function one(browser,name){
 const mode=['quota','lateQuota'].includes(name)?'raid':cases.slice(0,7).includes(name)&&name!=='elite'?name:'legend';
 const {page,state,errors,key}=await setup(browser,mode,390,name);
 const wait=()=>page.waitForFunction(()=>document.querySelector('[data-friend472]')&&!document.querySelector('[data-friend472]').textContent.includes('正在'),null,{timeout:16000});
 const tap=s=>page.locator(s).first().tap({timeout:2200});
 const info=()=>page.evaluate(()=>({comparisons,gestures,caption:document.querySelector('[data-friend472]')?.textContent,tab:document.querySelector('#evt-seg .on')?.dataset.tab,slots:[...document.querySelectorAll('#evt-team >.slot[data-uid]')].map(x=>x.dataset.uid).filter(Boolean),normal:window.normal500,offers:real440.FriendLend.offers().length,max:real440.FriendLend.MAX,open:!!document.querySelector('#evt-pick.open')}));
 try{
 await page.waitForFunction(()=>comparisons===1);
 if(/reopen|retained/.test(name)){
   if(name.startsWith('retained'))await wait();
   await tap('#evt-pick [data-evt-close]');
   assert.equal((await info()).open,false);
   await page.locator('#try472').evaluate(b=>{document.documentElement.append(b);b.style.zIndex='2147483647'});await tap('#try472');
   await page.waitForFunction(()=>comparisons===2,null,{timeout:3500});
 }
 const before=await state(),g=(await info()).gestures;
 if(/manual/i.test(name))await tap('#evt-seg [data-tab=lend]');
 if(/withdraw|expiry|lateQuota|Direct|HiddenOnly/i.test(name))await page.evaluate(n=>{
   const a=real440,k=a.CONFIG.SAVE_KEY,s=JSON.parse(localStorage.getItem(k));
   if(n.includes('Direct'))window.Cloud=a.Cloud;
   if(n==='retainedDirectOther')a.Cloud.friends.list[0].lend=a.Cloud.friends.list[0].lend.filter(m=>m.u!=='x');
   else if(n==='retainedDirectWithdraw'||n==='retainedHiddenOnly')a.Cloud.friends.list[0].lend=a.Cloud.friends.list[0].lend.filter(m=>m.u!=='a');
   else if(/withdraw/i.test(n)){a.Cloud.friends.list[0].lend=[];if(n.endsWith('Sync')){a.FriendLend.keep();a.Game.save()}}
   else if(/expiry|lateQuota/i.test(n)){if(n==='lateQuota')s.fl.used['f:demo:y']=1;else s.fl.day='2000-01-01';localStorage.setItem(k,JSON.stringify(s))}
 },name);
 const changed=await state();const guard=/manual|withdraw|expiry|lateQuota/i.test(name);
 if(guard)await page.waitForTimeout(2500);else await wait();
 await page.waitForTimeout(150);
 const [team,saved,starts]=await state(),r=await info();
 console.log(name,JSON.stringify({team,saved,starts,...r,errors}));
 if(['legend','elite','mega'].includes(name))assert.equal(r.normal,name==='legend');assert.equal(starts,0);assert.deepEqual(errors,[]);assert.equal(r.max,3);
 assert.deepEqual(team,saved);if(!name.endsWith('Sync'))assert.deepEqual(team,r.slots);
 if(name==='retainedSwitchDirect'){
   assert.deepEqual(team,['u0','u1','u2','u3','u4','u5']);assert.match(r.caption,/已选自有队/);return;
 }
 if(name.startsWith('retainedSwitch')){
   assert.equal(r.gestures,g);assert.deepEqual(await state(),before);
   assert.match(r.caption,name.includes('Direct')?/好友借用状态已变化/:/借宠待核实/);return;
 }
 if(name==='retainedWithdraw')assert.match(r.caption,/好友列表有变化/);
 if(name==='retainedDirectWithdraw')assert.match(r.caption,/好友借用状态已变化/);
 if(guard){
   assert.deepEqual(await state(),name.endsWith('Sync')?changed:before);assert.equal(r.gestures,g);
   assert.doesNotMatch(r.caption||'',/已借入|已核对|优势不足|异色捕捉|正在/);
   if(/manual/i.test(name))assert.equal(r.tab,'lend');
 }else{
   if(name.startsWith('retained')){
     assert.deepEqual(await state(),before);assert.equal(r.gestures,g);
     if(name.includes('Direct'))assert.doesNotMatch(r.caption,/待核实/);
     else {assert.match(r.caption,/借宠待核实/);assert.doesNotMatch(r.caption,/保留当前队|已核对/)}
   }
   assert.match(r.caption,name.startsWith('retained')?/优势不足|已核对|异色捕捉|当前队模拟全胜，没找到稳定更快的队/:/已借入/);assert.equal(r.tab,'pc');
   assert.equal(team.filter(x=>x.startsWith('f:demo:')).length,mode==='raid'&&name!=='quota'?2:1);
   assert.equal(team.filter(x=>x.startsWith('f:two:')).length,mode==='raid'?2:0);
   assert(!team.includes('f:demo:z'));assert.equal(new Set(team).size,team.length);
 }
 }catch(e){console.log('FAIL',name,e.message,JSON.stringify(await info()));process.exitCode=1}
 finally{await page.close()}
}
(async()=>{const b=await play[process.env.ENGINE407||'chromium'].launch({headless:true,executablePath:process.env.ENGINE407==='firefox'?path.join(process.env.LOCALAPPDATA,'ms-playwright/firefox-1572/firefox/firefox.exe'):path.join(process.env.LOCALAPPDATA,'ms-playwright/chromium-1255/chrome-win64/chrome.exe')});
try{const q=process.argv.length>2?process.argv.slice(2):cases.slice();await Promise.all(Array.from({length:3},async()=>{while(q.length)await one(b,q.shift())}))}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
