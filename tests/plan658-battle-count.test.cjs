'use strict';
// Independent per-battle recursion. Losing leaves the throw count untouched.
const assert=require('node:assert/strict');
global.self=global;require('../chrome/core.js');
function benchmark(raw,m,w){
  let live=[1],q50=0,q90=0;
  for(let n=1;n<=6000;n++){
    const next=[];
    let miss=0;
    for(let i=0;i<live.length;i++){
      const a=live[i],p=Math.min(.60,3/255+Math.max(0,raw+i-249)/1000)*m;
      next[i]=(next[i]||0)+a*(1-w);
      next[i+1]=a*w*(1-p);
      miss+=a*(1-w*p);
    }
    if(!q50&&miss<=.5+1e-12)q50=n;
    if(!q90&&miss<=.1+1e-12){q90=n;break}
    while(next.length>1&&next.at(-1)<1e-22)next.pop();
    live=next;
  }
  let expected=0,stay=1;
  for(let n=0;stay>1e-14&&n<4000;n++){
    expected+=stay/w;
    stay*=1-Math.min(.60,3/255+Math.max(0,raw+n-249)/1000)*m;
  }
  assert(q50>0&&q90>=q50);
  return {q50,q90,mean:Math.round(expected)};
}
assert.deepEqual(benchmark(2,1,.875),{q50:67,q90:223,mean:94});
let count=0;
for(const raw of [0,2,33,65,191,240,249,250,251,284,500,839,1500]){
  for(const mult of [1,1.25,1.5]){
    for(const win of [1,.99975,.875,.60,1/3,.05]){
      const got=PCP.legendBattles658(raw,mult,win),expected=benchmark(raw,mult,win);
      assert.deepEqual(got,expected,JSON.stringify({raw,mult,win,got,expected}));count++;
      assert.deepEqual(PCP.legendBattles658(raw,mult,win),expected);
      if(win===1){
        const c=PCP.legendCatch559(raw,mult);
        assert.deepEqual(got,{q50:c.q50,q90:c.q90,mean:c.mean});
      }
    }
  }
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
for(const w of [0,-1,NaN,null,Infinity,1.1])assert.equal(PCP.legendBattles658(2,1,w),null);
const rare=PCP.legendBattles658(1,1,.00025);
assert(rare.q90>rare.q50&&rare.q50>200000&&rare.q90<=Math.ceil(Math.log(.1)/Math.log1p(-3/255*.00025)));
for(const flag of ['mega','mcap','roam','elite','chroma','shiny','wb']){
  const d=PCP.legendCatch559(500,1.5,{[flag]:true});
  assert(!d.eligible);assert.equal(d.pity,0);
}
console.log('PASS',count,'battle distributions, three berry modifiers, 250th / 251st ball, no-win and rare win',rare);
