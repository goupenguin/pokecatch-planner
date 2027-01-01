'use strict';
// Per-throw rates. A loss never consumes a capture roll.
const assert=require('node:assert/strict');
global.self=global;require('../chrome/core.js');
let count=0;
for(const raw of [0,1,2,248,249,250,251,284,500,837,838,839,1500])for(const mult of [1,1.25,1.5]){
  const c=PCP.legendCatch559(raw,mult);
  const extra=Math.max(0,raw-249)*.001;
  assert.equal(c.rate,Math.min(.6,3/255+extra)*mult);
  assert.equal(c.pity,extra);
  assert.equal(c.eligible,true);
  count++;
}
// Optionally compare against the offline 0.6.351 battle functions themselves.
if(process.argv[2]){
  const src=require('node:fs').readFileSync(process.argv[2],'utf8');
  const cfg=src.match(/CAPTURE_BONUS:([.\d]+),CAPTURE_MAX:([.\d]+),LEGENDARY_CAPTURE_RATE:(\d+),LEGEND_PITY:\{FROM:(\d+),STEP:([.\d]+)\}/);
  const i=src.indexOf('function qa(d){const S=a.LEGEND_PITY'),j=src.indexOf('const Ms=d=>o.tierOf(',i);
  assert(cfg&&i>0&&j>i&&j-i<1000,'Expected offline 0.6.351 capture functions');
  const state={mult:1,zone:{id:150},rule:{},tries:{150:0},mon:{id:150}};
  const world={S:{legTries:state.tries},DEX:{150:{legendary:true}},buffMult:()=>state.mult};
  const api={LegendZones:{get:()=>state.rule}};
  const settings={CAPTURE_BONUS:+cfg[1],CAPTURE_MAX:+cfg[2],LEGENDARY_CAPTURE_RATE:+cfg[3],LEGEND_PITY:{FROM:+cfg[4],STEP:+cfg[5]}};
  const capture=require('node:vm').runInNewContext(src.slice(i,j)+';bs',{o:world,t:api,z:()=>state,a:settings},{timeout:1000});
  let checked=0;
  for(const flag of ['ordinary','elite','chroma','shiny','mega']){
    state.mon.shiny=flag==='shiny';state.rule.mega=flag==='mega';
    state.zone.elite=flag==='elite'?1:0;state.zone.chroma=flag==='chroma'?2:0;
    for(const raw of [0,2,249,250,251,284,500,839,1500])for(const m of [1,1.25,1.5]){
      state.tries[150]=raw;state.mult=m;
      const odds=PCP.legendCatch559(raw,m,{[flag]:true});
      assert(Math.abs(capture(state)-odds.rate)<1e-12,flag+' '+raw+' '+m);checked++;
    }
  }
  assert(src.includes('CHROMA:{ON:!0,CATCH:.01}'));
  assert(src.includes('zone?.mcap){const I=gn(S,!0,{prob:a.ELITE.CHROMA.CATCH'));
  console.log('PASS',checked,'official 0.6.351 base rates and exclusions, special capture constants');
}
for(const flag of ['mega','mcap','roam','elite','chroma','shiny','wb']){
  const d=PCP.legendCatch559(500,1.5,{[flag]:true});
  assert(!d.eligible);assert.equal(d.pity,0);
}
console.log('PASS',count,'rates, three berry modifiers, 250th / 251st ball and exclusions');
