'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{firefox}=require('playwright');
(async()=>{
const browser=await firefox.launch({headless:true});
try{
const page=await browser.newPage({viewport:{width:320,height:700}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('http://localhost/**',r=>{
 const f='chrome'+new URL(r.request().url()).pathname;
 return fs.existsSync(f)?r.fulfill({path:f}):r.abort();
});
await page.addInitScript(()=>{
 window.fake={calls:[],fail:false};
 window.browser={runtime:{id:'local',getURL:x=>'http://localhost/'+x,getManifest:()=>({manifest_version:2}),onMessage:{addListener(fn){window.receive=fn}},sendMessage:m=>new Promise(resolve=>window.receive(m,{id:'local',url:'http://localhost/backup.html'},resolve))},permissions:{request:async()=>true}};
 window.fetch=async(url,opts)=>{
 const b=JSON.parse(opts.body);fake.calls.push(b.digest);
 if(fake.fail)throw Error('network');
 const secret='ab'.repeat(32),fields=[b.id,b.at,b.digest,b.now];
 if(b.mac!==await PCDriveAuto.sign(secret,fields))throw Error('signature');
 return {ok:true,url:'https://script.googleusercontent.com/macros/echo',json:async()=>({ok:true,id:b.id,at:b.at,digest:b.digest,mac:await PCDriveAuto.sign(secret,['ack',...fields])})};
 };
});
await page.goto('http://localhost/backup.html');
await page.evaluate(async()=>{
 const root=document.querySelector('#pcpVault');root.remove();
 const t=document.createElement('script');t.src='vault.js';await new Promise(r=>{t.onload=r;document.head.append(t)});
 const save={trainer:{id:13,since:2,name:'样例'},adv:{node:0,chapter:1},mons:[{uid:'a',id:25,level:30}]};
 window.record=async (s,manual=false)=>new Promise(resolve=>receive({pcp:'backupSave',raw:JSON.stringify(s),manual},{id:'local',frameId:0,url:'https://pokecatch-online.app/'},resolve));
 const real=Date.now;Date.now=()=>real()-1000;await record(save);Date.now=real;
 root.replaceChildren();document.body.append(root);const ui=document.createElement('script');ui.src='vault.js';await new Promise(r=>{ui.onload=r;document.head.append(ui)});
});
const button=n=>page.getByRole('button',{name:n,exact:true});
await button('设置自动同步').click();
await page.getByPlaceholder('Google 脚本部署网址').fill('https://script.google.com/macros/s/'+'a'.repeat(40)+'/exec');
await page.getByPlaceholder('64位配对密钥').fill('ab'.repeat(32));
await button('授权此训练家并同步').click();
await page.getByText(/已启用 · 最近校验/).waitFor();
assert.equal(await page.evaluate(()=>fake.calls.length),1);
await button('立即同步').click();assert.equal(await page.evaluate(()=>fake.calls.length),1);
const forced=await page.evaluate(()=>record({trainer:{id:13,since:2,name:'样例'},adv:{node:2,chapter:1},mons:[{uid:'a',id:25,level:32}]},true));
assert.equal(forced.cloud,'confirmed');assert.equal(await page.evaluate(()=>fake.calls.length),2);
// A changed save is locally captured at 15 minutes, but no cloud request before 30 minutes.
const scheduled=await page.evaluate(async()=>{const now=Date.now;const input={trainer:{id:13,since:2,name:'样例'},adv:{node:1,chapter:1},mons:[{uid:'a',id:25,level:31}]};Date.now=()=>now()+901000;const mid=await record(input);const requests=fake.calls.length;fake.fail=true;Date.now=()=>now()+1801000;const late=await record({...input,adv:{node:3,chapter:1}});Date.now=now;return {mid,requests,late}});
assert.equal(scheduled.mid.nextMs,900000);assert.equal(scheduled.mid.cloud,'pending');assert.equal(scheduled.mid.changed,true);assert.equal(scheduled.requests,2);assert.equal(scheduled.late.cloud,'error');
await button('刷新').click();await page.getByText(/云端未确认/).waitFor();
assert.equal(await page.evaluate(async()=>{const db=await new Promise(resolve=>{let r=indexedDB.open('pcp-save-v1');r.onsuccess=()=>resolve(r.result)});const q=db.transaction('profiles').objectStore('profiles').getAll();const rows=await new Promise(resolve=>q.onsuccess=()=>resolve(q.result));db.close();return rows[0].rows.length}),3);
await page.evaluate(()=>fake.fail=false);
await button('立即同步').click();await page.getByText(/已启用 · 最近校验/).waitFor();
assert.equal(await page.evaluate(()=>fake.calls.length),4);
await button('停止自动备份').click();await page.getByText(/未启用 · 开启后每30分钟/).waitFor();
assert(await page.evaluate(()=>document.body.scrollWidth<=320));
assert.deepEqual(errors,[]);
console.log('PASS Firefox 320px options, private IndexedDB, signed background upload, no duplicate, interrupted retry, disable');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
