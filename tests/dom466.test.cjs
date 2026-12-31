'use strict';
// node tests/dom466.test.cjs — no checkout changes, network, browser profile or save files.
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path');
const dockScreens694=['screen-team','screen-trade','screen-pension','screen-underground','screen-shop','screen-casino'];
const base=require('node:child_process').execFileSync('git',['show','6dffb9f:chrome/game.js'],
  {cwd:__dirname,encoding:'utf8',maxBuffer:16<<20});
function patched(){return require('node:fs').readFileSync('chrome/game.js','utf8')}
function trial(src){
  function section(a,b){
    const i=src.indexOf(a),j=src.indexOf(b,i);
    assert(i>=0&&j>i,a);return src.slice(i,j);
  }
  let stats,now=6000000,w=114,h=32,edge=722,gap=null;
  const reset=()=>stats={geometry:0,queries:0,textWrites:0,attributes:0,styleWrites:0};
  reset();
  const states=[],styles={},priority={};
  function label(){
    let value='';
    return {get textContent(){return value},set textContent(t){stats.textWrites++;value=t}};
  }
  const miniTime=label(),miniNote=label(),miniIc={
    set title(t){stats.attributes++;this.tip=t},get title(){return this.tip},
    setAttribute(k,v){stats.attributes++;this[k]=v}
  };
  const line={
    get offsetWidth(){stats.geometry++;return w},get offsetHeight(){stats.geometry++;return h},
    classList:{scrollable:false,toggle(k,v){this[k]=v},contains(k){return !!this[k]}},scrollHeight:100,clientHeight:60,
    style:{getPropertyValue:k=>styles[k]||'',getPropertyPriority:k=>priority[k],
      setProperty(k,v,p){stats.styleWrites++;styles[k]=v;priority[k]=p}}
  };
  const rect=r=>({getBoundingClientRect(){stats.geometry++;return r()}});
  const tabs={classList:{contains:()=>true},...rect(()=>({top:edge}))};
  const bar={...rect(()=>({bottom:54})),querySelector(){stats.queries++;return gap&&rect(()=>gap)}};
  const button={...rect(()=>({left:0,right:120,top:40,bottom:95,width:120,height:55})),
    closest:()=>null,hasAttribute:()=>false,matches:()=>true};
  const nativeGroup={tagName:'DIV',classList:{contains:()=>false},matches:()=>false,
    querySelectorAll(){stats.queries++;return [button]}};
  const document={hidden:false,body:{children:[nativeGroup]},getElementById(k){stats.queries++;return k==='tabs'?tabs:k==='topbar'?bar:null},
    querySelector(){stats.queries++;return null},querySelectorAll(){stats.queries++;return [button]}};
  const ctx={document,line,miniTime,miniNote,miniIc,window:{},navigator:{onLine:true},
    Date:{now:()=>now},bjHM:t=>new Date(t+28800000).toISOString().slice(11,16),
    tabOwner:{blocked:false},pcpDead:()=>false,PCP:{ugOwner:s=>s.owner},
    saveSnapshot:{owner:'A',wildN:10},saveWild:{next:{left:5}},paused:false,pureAFK:false,
    POSOK:true,POS:null,MINI:true,raidView416:false,hudPage418:'map',innerWidth:390,innerHeight:800};
  const nodes=src.includes('function el588(')?'const nodes588=new Map(),stopped588=false;'+section('function el588(', 'function first588('):'';
  const api=vm.runInNewContext(nodes+section('function clamp(x,y){','  // 0.2.9.3')+
    section('function miniHint(rows,now,env){','function syncMini(){')+
    '({render(rows,t){miniRows=rows;renderMini(t)},place:applyPos,drag:clamp,clear(){FDC=null}})',ctx);
  function record(){
    states.push([miniTime.textContent,miniNote.textContent,miniIc.title,miniIc['aria-label'],
      {...styles},{...priority},line.classList.scrollable]);
  }
  function show(rows=[],dt=0){
    now+=dt;api.render(rows,now);record();assert.equal(miniIc.title,miniIc['aria-label']);
    return miniNote.textContent;
  }
  const jobs=[{kind:'mega',at:now+900001},{kind:'under',at:now+120001},{kind:'egg',at:now+120001}];
  assert.match(show(jobs),/归队 3分/);const cold=stats;
  const idle=reset();for(let i=0;i<100;i++)show(jobs);
  const stableLayout=reset();for(let i=0;i<100;i++){api.place();record()}
  const active=reset();
  assert.match(show(jobs,1),/归队 2分/);show(jobs,60000);show(jobs,60000);
  show([{kind:'berry',at:1}]);show([{kind:'mega',at:now+900000}]);
  show([{stoneKey:'x',short:'S',left:2}]);show([{warn:true,kind:'wild'}]);
  ctx.saveWild.next.left=2;assert.match(show([{warn:true,kind:'wild'}]),/2 只/);
  const lock={wlActive:true,wlStatus:'tracking',targetAt:25};
  show([lock]);ctx.saveSnapshot.wildN=22;assert.match(show([lock]),/4 只/);
  ctx.window.__pcpLastSnipe={owner:'A',when:now,name:'Test',status:'caught'};
  for(const wlStatus of ['takeover','handoff'])assert.match(show([{...lock,wlStatus}]),/闪光接管/);
  for(const wlStatus of ['drift_pause','encountered','guard'])show([{...lock,wlStatus}]);
  assert.match(show([]),/Test/);ctx.saveSnapshot.owner='B';assert.equal(show([]),'');
  ctx.saveSnapshot.owner='A';show([],179999);assert.equal(show([],1),'');
  ctx.paused=true;show([lock],60000);ctx.paused=false;
  ctx.tabOwner.blocked=true;show([lock]);ctx.tabOwner.blocked=false;
  ctx.navigator.onLine=false;show([lock]);ctx.navigator.onLine=true;
  document.hidden=true;show([lock],60000);document.hidden=false;show([lock]);
  ctx.pureAFK=true;show();ctx.pureAFK=false;
  const layout=reset();
  for(const width of [390,1024])for(const size of [[0,0],[165,34],[460,45]]){
    ctx.innerWidth=width;[w,h]=size;
    for(const pos of [null,{x:-20,y:999},{right:true,bottom:true,x:1,y:2}]){
      ctx.POS=pos;edge=690;api.clear();api.place();record();
      edge=655;api.place();record();const d=api.drag(999,999);states.push([d.x,d.y]);
    }
  }
  ctx.POS=null;ctx.innerWidth=390;ctx.raidView416=true;ctx.hudPage418='raid';w=120;h=32;
  for(gap of [null,{width:200,left:80,top:30}]){api.clear();api.place();record()}
  // That historical build cached placement by dimensions alone. Compare
  // its fresh expanded position against today's automatic invalidation
  // when a clock and the expanded panel happen to have the same size.
  ctx.MINI=false;if(src===base)api.clear();api.place();record();
  return {states,cold,idle,stableLayout,active,layout};
}
const candidate=patched();
const before=trial(base),after=trial(candidate);
assert.deepEqual(after.states,before.states);
assert.equal(after.idle.textWrites+after.idle.geometry+after.idle.queries,0);
for(const k of ['cold','active','layout'])for(const f of ['geometry','queries'])
  assert(after[k][f]<=before[k][f]*.8,k+' '+f);
assert(after.active.textWrites<=before.active.textWrites*.8);
assert(after.stableLayout.geometry<=before.stableLayout.geometry*.8);
console.log('Equivalent states:',after.states.length);
for(const {states,...metrics} of [before,after])console.log(metrics);
