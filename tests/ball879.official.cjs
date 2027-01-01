'use strict';
// Compare each forecast directly with the native game in an offline sandbox.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const file=process.env.PCP_PUBLIC_APP||path.join(process.env.PCP_DIST633||'dist','public-0640-app.js');
const build=require('./client673.cjs').client(file);
assert.equal(build.id,'0640');
global.self=global;
require('../chrome/core.js');
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win;
const {Game:G,Adventure:B,MegaRaid:M}=A;
A.UI={fmt:String};
G.load();B.ensure();
const src=fs.readFileSync('chrome/game.js','utf8');
function part(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i+1);
  assert(i>=0&&j>i,a);return src.slice(i,j);
}
const ui={PCP};
vm.runInNewContext(part('  function legBuff(','  const pctL=')+
  part('  function legProfile658(','  // One in-memory stream'),ui);
const fixed=A.CONFIG.ELITE.CHROMA.CATCH;
assert.equal(fixed,.01);assert.equal(A.CONFIG.WORLDBOSS.CATCH,fixed);
const mega=A.LegendZones.MEGA_ZONES[0].id;
let scenarios=0,throws=0;
for(const [mode,id,shiny] of [['legend',150,false],['fixed',493,false],['fixed',150,true],['mega',mega,false],['mega',mega,true]]){
  for(const tries of [0,249,250,251,837,838,1238,1239]){
    for(const mult of [1,1.25,1.5]){
      const s=G.freshState(),serial=tries%27;
      G.sandbox(s,()=>{
        B.ensure();
        s.adv.zone={id,foe:id,elite:shiny?5:0,chroma:shiny?2:0,mcap:mode==='mega'&&!shiny};
        s.trainer={id:811+tries,since:1670000000000+serial};
        s.buffs={};s.legTries={[id]:tries};
        s.bossN=serial;s.elite={[mega]:{cx:{tries:shiny?tries:1},mc:{tries:shiny?1:tries}}};
        if(mult>1)s.buffs.capture={key:mult===1.25?'razz-berry':'golden-razz-berry',until:Date.now()+1e7};
        const mon=G.makeMon(id,100,{shiny}),view={...s,client640:true};
        const forecast=PCP.bossForecast736(view,{mode,tries,mult});
        const profile=ui.legProfile658(view,id,id,tries,shiny?5:0,shiny?2:0,shiny,mode==='mega'&&!shiny);
        assert.equal(profile.buff.mult,mode==='legend'?mult:1);
        assert.equal(profile.p,forecast.rate);
        assert.match(ui.legHint736(view,profile,tries),/其他首领投球也占序号/);
        const next=mode==='mega'?()=>M.odds(id,shiny):mode==='legend'?()=>B.catchProb({mon}):()=>fixed;
        assert.equal(forecast.rate,next());
        const dice=Array.from({length:4},(_,k)=>G.fixedRoll('bosscatch',serial+1,k));
        assert.equal(forecast.first===1,dice.every(v=>v<Math.pow(next(),.25)));
        for(let n=1;n<=forecast.first;n++){
          const result=B.tryCapture(mon,true,mode==='legend'?null:{prob:next()});
          assert.equal(result.success,n===forecast.first);
          assert.equal(s.bossN,serial+n);
          if(n===1)assert.equal(result.shakes,forecast.shakes);
          if(mode==='mega')s.elite[mega][shiny?'cx':'mc'].tries++;
          if(mode==='legend')s.legTries[id]++;
          throws++;
        }
        assert(forecast.first>0);scenarios++;
      });
    }
  }
}
assert.equal(scenarios,120);
console.log('PASS',build.version,'capture',scenarios,'scenarios',throws,'native throws');

const app=fs.readFileSync('chrome/app.js','utf8');
const panel={PCP,C:{bossZone:()=>150},SNAP:{client640:true,mons:[{i:150},{i:150,s:true},{i:151}]},
  nm:()=> '超梦',esc:String,capTxt:String,legEta758:()=>'',fixedBall736:()=>''};
vm.runInNewContext(app.slice(app.indexOf('function legendCaptureInfo('),app.indexOf('// 精英 V 后进入异色捕获')),panel);
const capture=(tier={})=>panel.legendCaptureInfo({bid:150},tier);
for(const value of [undefined,[],{150:-1},{150:null},{150:1.5},{150:'3'}]){
  panel.SNAP.legTries=value;
  assert.match(capture(),/投球次数待同步/);
}
panel.SNAP.legTries={};
assert.match(capture(),/已投 0 球.*投球序号待同步/);
for(const best of [1,5]){
  const text=capture({elite:true,best});
  assert.match(text,/箱中 超梦 2 只（含异色）/);
  assert.match(text,best===1?/精英战不投球/:/固定 1%/);
}
console.log('PASS unknown counters, known zero, ownership and shiny distinction');
