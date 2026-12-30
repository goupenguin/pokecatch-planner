'use strict';
const {chromium,firefox}=require(process.env.PW706||'playwright'),fs=require('fs'),assert=require('assert/strict');
const {app,host,gameFile,document677}=require('./boss677.browser-fixture.cjs');
const src=fs.readFileSync('chrome/game.js','utf8');
const helper=src.slice(src.indexOf('  async function enable706'),src.indexOf('  async function check706'));
(async()=>{
 for(const engine of [chromium,firefox]){
 const browser=await engine.launch({headless:true});
 try{
 const page=await browser.newPage();
 const html=document677({live:true,plain:true}).split('<script>('+ 'async function battle')[0];
 await page.route('**/*',r=>r.request().url()===host?r.fulfill({body:html,contentType:'text/html'}):r.request().url()===gameFile?r.fulfill({body:app,contentType:'text/javascript'}):r.abort());
 page.on('pageerror',e=>console.error(e.message.slice(0,130)));
 await page.goto(host);
 await page.evaluate(()=>{const a=client677;a.Game.load();document.querySelector('#options-btn').onclick=()=>a.Options.open()});
 await page.addScriptTag({content:'const NativeObserver=MutationObserver;'+helper});
 for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
 await page.setViewportSize({width,height});
 const out=await page.evaluate(async()=>{
   const s=client677.Game.S;s.autoSwitch=false;
   const skip=await enable706(()=>false);
   const ok=await enable706(()=>true);
   const m=document.querySelector("#modal-root");const first=[m.className,m.childElementCount];const again=await enable706(()=>true);
   return [first,skip,ok,again,s.autoSwitch,!!document.querySelector('#modal-root.open')];
 });
 console.log(engine.name(),width,out);assert.deepEqual(out,[['modal-root',0],false,true,false,true,false]);
 }
 }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
