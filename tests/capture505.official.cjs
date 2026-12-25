'use strict';
// Run with a local public 0.6.32 script. No network, accounts or real saves.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const ROOT = path.resolve(__dirname, '..');
const readDisk = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const readTarget = readDisk;
function makeSandboxWindow() {
  const noop = () => {};
  const win = {
    document: { documentElement: {}, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] },
    location: { hostname: 'localhost', search: '' },
    navigator: { language: 'fr' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    LANG_PICK: { pref: 'fr', lang: 'fr', LANGS: ['fr'] },
    fetch: () => new Promise(noop),
    performance: { now: () => Date.now() },
    setTimeout: () => 1, clearTimeout: noop,
    setInterval: () => 1, clearInterval: noop,
    requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
    addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
    CustomEvent: function (t, o) { this.type = t; this.detail = o && o.detail; },
    Node: function () {},
    AbortController, crypto, structuredClone, atob, btoa, TextEncoder, TextDecoder, URL, URLSearchParams, Intl,
    console: { log: noop, warn: noop, error: noop, info: noop }
  };
  win.window = win;
  win.self = win;
  win.globalThis = win;
  return win;
}

// 1. Load headless official core from dist/public478-app.js (up to a.Sfx)
const appSrc = readDisk('dist/public478-app.js');
assert.equal(require('node:crypto').createHash('sha256').update(appSrc).digest('hex'),'a209244c0ee7265284ae49e44d7bfd1a301a923fc2432ec23890ff89291ccbf5');
const sfxCut = appSrc.indexOf(',a.Sfx=new Proxy');
assert.ok(sfxCut > 0, 'public478-app.js headless cut marker found');
const appWin = makeSandboxWindow();
vm.runInContext(appSrc.slice(0, sfxCut).replace('function Kn(l){return{mon:l,level:l.level}}', 'globalThis.e4={Kn,Ra,ue,wo,$o};function Kn(l){return{mon:l,level:l.level}}') + ';globalThis.__APP=a})();', vm.createContext(appWin));
const APP = appWin.__APP;

const g=APP.Game,sp=readDisk('chrome/data/species.json'),species=JSON.parse(sp);
global.self=global;require('../chrome/core.js');
const W=require('../chrome/data/wild.json'),cap=require('../chrome/data/capture.json'),P=global.PCP;
const regions=APP.STORY.REGIONS.filter(x=>x.dex),ids=Object.keys(g.DEX).map(Number);
const st=g.freshState();
g.sandbox(st,()=>{
  APP.Adventure.ensure();
  const roots={},kids={},mega={},other={};
  const one=[...new Set([...Object.values(APP.CONFIG.PENSION.LAYS),...APP.CONFIG.PENSION.ONE_ONLY])];
  for(const group of regions)group.open=true;
  for(const id of ids){
    if(g.famRoot(id)!==id)roots[id]=g.famRoot(id);
    const k=[...g.familyKids(id)],m=[...g.megasOf(id)];
    if(k.length)kids[id]=k;
    if(m.length)mega[id]=m;
    if(id>721)other[id]=g.DEX[APP.FORMS.baseOf(id)]?.num??APP.FORMS.baseOf(id);
  }
  const rules={roots,kids,mega,other,one,legend:ids.filter(i=>g.isLegend(i))};
  if(process.argv.includes('--write')){
    W.catch505=rules;
    fs.writeFileSync(path.join(ROOT,'chrome/data/wild.json'),JSON.stringify(W));
  }
  assert.deepEqual(W.catch505,rules);
  for(const r of regions)r.open=r.key==='kanto';
  st.trainer={since:1,id:'sim505'};
  const R=P.mkRoll(W.key,1,'sim505');
  for(const wk of [0,1,100,285240,900003]){
    const rand=appWin.e4.ue(wk,'wildcatch');
    for(let j=0;j<4;j++)assert.equal(R('wildcatch',wk,j),rand());
  }
  console.log('Wildcatch sequences and family rules verified',ids.length,one);
  assert.equal(typeof P.wildCatcher505,'function');
  let count=0;
  for(const all of [false,true])for(const shiny of [true,false])for(const target of ['new','all','missing']){
    for(const r of regions)r.open=all||r.key==='kanto';
    st.travel={to:all?regions.map(x=>x.key):[]};
    st.adv.capture={on:true,shiny:target!=='new',target};
    const examples=[1,4,6,25,26,52,113,129,132,133,134,152,172,201,233,282,380,412,415,445,489,570,649,700,71002,722,17201,64602,90025].filter(i=>g.DEX[i]);
    for(let amount=0;amount<=5;amount++){
      st.mons=examples.flatMap(i=>Array.from({length:amount},(_,n)=>({uid:'s'+i+'-'+n,id:i,shiny,reg:'kanto',level:25})));
      st.keepDup=amount%2?{25:true,172:true,133:true,6:true}:{};
      const s=P.slim(st);
      const shot=P.wildCatcher505(s,W,species,cap);
      for(const id of examples){
        const m={id,level:25,shiny},paid=!g.isDup(m,null)&&!g.overRoom(m,null);
        const expected=!paid?'candy':!appWin.e4.$o(m)?'target':'throw';
        const outcome=shot(id,17,5,'kanto',shiny);
        if(!shiny&&paid&&expected==='throw'){assert.equal(outcome.why,'random');assert.equal(outcome.shakes,null)}
        const got=['hit','escape','random'].includes(outcome.why)?'throw':outcome.why;
        assert.equal(got,expected,JSON.stringify({id,amount,all,shiny,target,expected,got}));
        count++;
      }
    }
  }
  console.log('Native ball gates',count);
});
