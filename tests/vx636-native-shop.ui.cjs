'use strict';
// Official shop and candy card, isolated from player storage and the network.
process.env.PCP_PUBLIC_APP||='dist/public-0635b-app.js';
const run=require('./candy514.ui.cjs'),assert=require('node:assert/strict');
run('long',{probe:async (page)=>{
 const nativeFed=await page.evaluate(()=>{
  const e=real440.Game,read=k=>e.S.items['exp-candy-'+k],out=[];
  for(const k of ['s','m']){
   const first=read(k);
   document.querySelector('button.dc-candy:has(> img[src*="exp-candy-'+k+'"])').click();
   out.push(first-read(k));
  }
  return out;
 });
 assert.deepEqual(nativeFed,[1,1]);
 const ui=await page.evaluate(()=>{
  const a=real440,E=a.Game,shop=a.Screens.shop;
  document.querySelector('.dc-x')?.click();
  document.querySelectorAll('.screen.active').forEach(el=>el.classList.remove('active'));
  document.getElementById('screen-shop').classList.add('active');
  a.App.refresh=()=>shop.render();
  shop.init?.();shop.enter?.();shop.render();
  const root=document.getElementById('screen-shop');
  root.querySelector('[data-sh-mode=sell]').click();
  const calls=[],sell=E.sell;
  E.sell=(...args)=>{calls.push(args[0]);return sell.apply(E,args)};
  const rows=[];
  for(const k of ['exp-candy-s','exp-candy-m','exp-candy-xl']){
   const row=root.querySelector('.sh-sell[data-id="'+k+'"]'),first=E.S.items[k];
   if(!row)throw new Error('native row missing '+k);
   const button=row.querySelector('button.sell'),qty=row.querySelector('.sh-qty');
   const hidden=button.getClientRects().length===0,locked=getComputedStyle(row,'::after').content.includes('留作喂糖');
   if(k!=='exp-candy-xl')qty.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
   button.click();
   rows.push([k,hidden,locked,first-E.S.items[k]]);
  }
  return {calls,rows};
 });
 assert.deepEqual(ui,{calls:['exp-candy-xl'],rows:[['exp-candy-s',true,true,0],['exp-candy-m',true,true,0],['exp-candy-xl',false,false,1]]});
 console.log('PASS',process.env.ENGINE407||'chromium',process.argv[2]||390,'offline official shop S/M both feedable, Enter and sell blocked, XL sale works');
}}).catch(e=>{console.error(e);process.exitCode=1});