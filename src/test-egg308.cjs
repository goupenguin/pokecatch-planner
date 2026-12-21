const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
const p=await browser.newPage({viewport:{width:320,height:680},hasTouch:true});
await p.setContent('<main><div id="screen-pension" class="active"><div id="pen-grid"></div><div class="pen-panel"><div class="pen-top"></div><div id="pen-eggs"></div></div></div></main>');
for(const f of ['core','pichu'])await p.addScriptTag({path:'chrome/'+f+'.js'});
const rows=await p.evaluate(key=>{
 const roll=PCP.mkRoll(key,9,7);
 const find=fn=>{for(let i=0;i<100000;i++)if(fn(roll('egg',i,0),roll('egg',i,2),i))return i;throw Error('fixture')};
 const normal=find((v,r,i)=>v>.2&&roll('egg',i+1,0)<1/512&&r>.01), shiny=find((v,r)=>v<1/512&&r>.01),berry=find((v,r)=>v>=1/512&&v<1/256&&r>.01),rare=find((v,r)=>r<.01);
 const base={seed:{since:9,id:7},eggLaid:normal,johtoEgg183:true,eggs:[],mons:[{i:132,w:'pension'},{i:25,w:'pension'}]};
 let s=base;const refresh=PCP.pichu.mount(()=>s,key,()=>false);
 return [{},{eggLaid:shiny},{eggWait165:true},{eggEstimated165:true},{mons:[]},{eggLaid:berry},{eggLaid:berry,belue:1},{eggLaid:rare},{lockOnly:true},{}].map(x=>{
 s={...base,...x};refresh();const el=document.querySelector('[data-pcp=eggs171]>summary');
 if(el.scrollWidth>el.clientWidth+1)throw Error('overflow');return el.textContent;
 });
},require('./data/wild.json').key);
[/^下一颗预计普通.*第 2 颗/,/^下一颗预计闪光/,/^下一颗待确认/,/^下一颗待确认/,/^下一颗待确认/,/^下一颗预计普通.*靛莓果/,/^下一颗预计闪光/,/^下一颗预计.*刺刺耳皮丘/,/^下一颗待确认/,/^下一颗预计普通/].forEach((x,i)=>assert.match(rows[i],x));
console.log('PASS EGG308 320px',rows.length);
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
