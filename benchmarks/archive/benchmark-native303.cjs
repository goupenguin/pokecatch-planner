'use strict';
// Exercise the same visible pension screen in both versions, including minute ticks.
const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=(d,file)=>fs.readFileSync(d+'/'+file+'.js','utf8');
const key=require('./data/wild.json').key;
const roots=[process.argv[2]||'../base/chrome','chrome'];
const median=xs=>xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)];
const sample=[[],[]];
(async()=>{
for(let n=0;n<8;n++)for(const j of [n%2,1-n%2]){
 const d=new JSDOM('<main><div id="screen-pension" class="active"><div class="pen-panel"><div class="pen-top"></div></div></div></main>',{runScripts:'outside-only',pretendToBeVisual:true});
 const w=d.window;
 for(const f of ['core','pichu'])w.eval(read(roots[j],f));
 let s={seed:{id:123,since:456},eggLaid:24,eggs:[],mons:[{w:'pension',i:26,s:true},{w:'pension',i:132}],incubators:4,eggProgress:.1},dead=false;
 const t=performance.now(),refresh=w.PCP.pichu.mount(()=>s,key,()=>dead);
 const panel=w.document.querySelector('[data-pcp=eggs171]');panel.open=true;
 panel.dispatchEvent(new w.Event('toggle'));
 const cold=performance.now()-t;
 let changes=0;
 const observer=new w.MutationObserver(()=>{});observer.observe(panel.lastChild,{childList:true});
 const cpu=process.cpuUsage(),start=performance.now();
 for(let i=1;i<=30;i++){
   s={...s,eggProgress:.1+i/240,eggLaid:24+Math.floor(i/10)};
   refresh();changes+=observer.takeRecords().length;
 }
 const dt=performance.now()-start,c=process.cpuUsage(cpu);
 assert(panel.textContent.includes('#28'));
 if(n>=2)sample[j].push([cold,dt,(c.user+c.system)/1000,changes]);
 dead=true;refresh();observer.disconnect();w.close();
}
console.log('cold wall ms, 30 ticks wall ms, CPU ms, redraws',sample.map(rows=>rows[0].map((_,k)=>median(rows.map(r=>r[k])))));
})().catch(e=>{console.error(e);process.exitCode=1});
