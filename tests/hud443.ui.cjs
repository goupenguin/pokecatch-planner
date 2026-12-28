'use strict';
// Compare the shipped HUD layout functions with the previous tree in an offline DOM.
const assert=require('node:assert/strict'),fs=require('node:fs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const baseline=require('node:child_process').execFileSync('git',['show','bc8b4241c5209b03e24688922ecf5aba0a17fe33:chrome/game.js'],{encoding:'utf8',maxBuffer:8<<20});
const current=fs.readFileSync('chrome/game.js','utf8');
require('../chrome/hud-style.js');
function extract(src){
  function section(a,b){
    const i=src.indexOf(a),j=src.indexOf(b,i);
    assert(i>=0&&j>i,a);return src.slice(i,j);
  }
  const tail=section("paint();line.style.display='flex';applyPos();","try{window.__pcpPlaceReset");
  return [
    src.includes('function el588(')?'const nodes588=new Map(),stopped588=false;'+section('function el588(', 'function first588('):'',
    section('function clamp(x,y){','// 拖动（手指'),
    section('function fitSize(v){','let rz=null'),
    section('function showRows(){','// Preserve the touch target'),
    'function redraw(){applySize();'+tail+'}'
  ].join('\n').replace('function applyPos(){','function applyPos(){stats.positions++;');
}
async function check(page,source){
  return page.evaluate(source=>{
    document.body.innerHTML='<nav id="tabs" class="side-nav" style="position:fixed;bottom:0;height:60px;width:100%"></nav><button style="position:absolute;left:10px;top:70px">按钮</button><div data-pcp="minbar" data-mode="medium" style="position:fixed"><span class="pcp-mini-ic">12:34</span><span class="pcp-mb-body"></span><button data-pcp="hud-count"></button></div>';
    const line=document.querySelector('[data-pcp=minbar]'),count=line.lastChild,body=count.previousSibling;
    const stats={positions:0,writes:0,count:0};
    const put=line.style.setProperty.bind(line.style);
    line.style.setProperty=function(k,...args){
      if(['left','right','top','bottom'].includes(k))stats.writes++;
      return put(k,...args);
    };
    const obs=new MutationObserver(()=>{});
    obs.observe(count,{childList:true,attributes:true});
    const POSOK=true,HMINW=56,miniT=0,HSHR=false,defSize=()=>({w:380,h:200});
    let POS=null,hudPage418='',raidView416=false,MINI=false,hudMode=1,allRows=false,HMAN=false,HSZ=null,pureAFK=false;
    const makeRows=n=>body.innerHTML='<span class="pcp-ml">活动<span class="pcp-sub">详情</span></span>'.repeat(n);
    const paint=()=>showRows();
    const [redraw,showRows,scheduleMini]=eval('"use strict";'+source+'\n;[redraw,showRows,scheduleMini]');
    const states=[];
    function record(){
      redraw();
      const r=line.getBoundingClientRect();
      states.push([r.x,r.y,r.width,r.height,line.className,count.textContent,count.hidden,count.getAttribute('aria-expanded'),
        [...body.children].map(el=>el.className),['left','right','top','bottom'].map(k=>line.style.getPropertyPriority(k))]);
    }
    function measure(){
      obs.takeRecords();
      stats.positions=stats.writes=0;
      for(let i=0;i<100;i++)redraw();
      stats.count=obs.takeRecords().length;
      return {...stats};
    }
    makeRows(4);record();const automatic=measure();
    const button=document.querySelector('body > button').getBoundingClientRect(),rect=line.getBoundingClientRect();
    const covered=rect.x<button.right&&rect.right>button.x&&rect.y<button.bottom&&rect.bottom>button.y;
    allRows=true;record();allRows=false;makeRows(1);record();
    body.querySelector('.pcp-sub').remove();record();
    makeRows(5);body.lastChild.dataset.stonePin='';record();
    POS={x:5000,y:5000};record();
    POS={x:80,y:90,right:true,bottom:true};HMAN=true;HSZ={w:270,h:175};record();
    const manual=measure();
    HSZ={w:470,h:280};record();
    POS={x:-70,y:-45};record();
    HMAN=false;POS=null;MINI=true;record();const mini=measure();
    MINI=false;record();hudMode=0;record();hudMode=2;record();
    line.style.setProperty('left',line.style.left);
    scheduleMini();record();
    return {states,automatic,manual,mini,covered};
  },source);
}
(async()=>{
  for(const name of ['chromium','firefox']){
    const browser=await play[name].launch({headless:true});
    try{
      for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
        const page=await browser.newPage({viewport:{width,height}});
        await page.addStyleTag({content:global.pcpHudStyle220});
        const a=await check(page,extract(baseline)),b=await check(page,extract(current));
        assert.deepEqual(b.states,a.states,name+' '+width);
        assert.equal(b.covered,false,'top-level action remains visible');
        assert(b.states.every(x=>x[9].every(v=>v==='important')));
        for(const k of ['automatic','manual','mini']){
          assert.equal(a[k].positions,k==='manual'?100:200);
          assert.equal(b[k].positions,100);
          assert.equal(b[k].writes,0);
          assert.equal(b[k].count,0);
        }
        console.log('PASS',name,width,...['automatic','manual','mini'].map(k=>[k,a[k].writes,b[k].writes,a[k].count,b[k].count].join('/')));
        await page.close();
      }
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e.stack.slice(0,1100));process.exitCode=1});
