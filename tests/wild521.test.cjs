'use strict';
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/core');require('../chrome/wild-options');
const P=PCP,H=3600000,M=60000;
const noon=new Date(2026,11,25,11,45).getTime(),seed={id:42,since:10};
const base={seed,wildN:10,story:{unlocked:4},dexShiny:[],dexCaught:[],mons:[],items:{},buffs:{},
  capture505:{on:true,shiny:true,full:false}};
const sp={sp:{1:{y:1},2:{y:2},3:{y:2}},regions:{}};
const cap={1:[30,0],2:[230,0],3:[255,0]};
const roll=(need=.65)=>(k,n,j)=>k==='wild'?(n===13?.15:n===11?.3:.8):k==='wildcatch'?Math.pow(need,.25):.4;
const mixed=[{id:1,w:1},{id:2,w:1,when:['rain']}];
function run({now=noon,ms=M,R=roll(),s={},weather=()=>null,rt={},opts={},routes}={}){
  const snap={...base,wildPace:{owner:P.ugOwner(base),at:now,ms,n:10},...s};
  const W={key:'fixture',shinyRate:.2,ch:[{i:1,label:'小路',reg:'kanto',routes:routes||[{nm:'A',wild:3,pool:mixed,...rt}]}]};
  const before=JSON.stringify(snap);
  const out=P.wildOptions521(snap,W,sp,null,cap,{now,filter:'miss',R,wxOf:weather,...opts});
  assert.equal(before,JSON.stringify(snap),'calculations must be read only');
  return out;
}
const rare='nanab-berry',capture='razz-berry',gold='golden-razz-berry',star='starf-berry',dex='enigma-berry';
const items={[rare]:1,[capture]:1};
const weather=(_ci,_nm,_indoor,t)=>t>=noon+15*M?'rain':null;
const combo=run({weather,s:{items}}).rows[0];
assert(combo);
assert.deepEqual([combo.id,combo.at,combo.left,combo.sky,combo.start,combo.end],[2,13,4,'rain',noon+11*M,noon+15*M]);
assert.deepEqual(combo.use.map(x=>[x.key,x.n]),[[rare,1],[capture,1]]);
assert(Math.abs(combo.odds-.6*230/255*1.25)<1e-10);
for(const bag of [{[rare]:1},{[capture]:1},{}])assert.equal(run({weather,s:{items:bag}}).rows.length,0);
assert.equal(run({weather,s:{items,story:{unlocked:0}}}).rows.length,0);
assert.equal(run({weather,s:{items,dexShiny:[2]}}).rows.length,0);
assert.equal(run({weather,s:{items,dexShiny:[2]},opts:{filter:'gone'}}).rows[0].state,'gone');
assert.equal(run({weather,s:{items},opts:{reserved:[13]}}).why,'reserved');
assert.equal(run({weather,s:{items},opts:{reserved:[12]}}).rows.length,0);
assert(run({weather,s:{items},opts:{reserved:[14]}}).rows.length);
assert.equal(run({weather,s:{items},routes:[{nm:'B',wild:4,pool:[{id:1,w:1}]},{nm:'A',wild:2,pool:mixed}]}).rows.length,0);
console.log('PASS combo weather plus two berries, same ordinal, availability and reservations');
const fixed={pool:[{id:2,w:1}]};
assert.equal(run({ms:15*M,s:{items},rt:fixed}).rows.length,0);
const two=run({ms:15*M,s:{items:{[capture]:2}},rt:fixed}).rows[0];
assert.equal(two.use[0].n,2);assert.equal(two.end,noon+H);
const running={...base,buffs:{capture:{key:capture,until:noon+H}},items};
assert.equal(P.wildSpend521(running,'capture',capture,noon,noon+H-1),null);
assert.equal(P.wildSpend521(running,'capture',capture,noon,noon+H).n,1);
assert.equal(P.wildSpend521({...running,items:{[gold]:1}},'capture',gold,noon,noon+H),null);
assert.equal(P.wildSpend521({...running,items:{[gold]:1}},'capture',gold,noon,noon+1).replace,capture);
assert.equal(P.wildSpend521({...running,buffs:{capture:{key:capture,until:noon+475*M}}},'capture',capture,noon,noon+479*M).n,1);
assert.equal(P.wildSpend521({...running,buffs:{capture:{key:capture,until:noon+476*M}}},'capture',capture,noon,noon+479*M),null);
assert.equal(P.wildSpend521({...running,items:{[capture]:20}},'capture',capture,noon,noon+8*H),null);
const opposite={linkSide:'to',buffs:{capture:{side:'from',key:gold,until:noon+8*H}}};
assert.equal(run({rt:fixed,s:opposite}).rows.length,0);
assert.equal(run({rt:fixed,s:{...opposite,items}}).rows[0].use[0].replace,'');
const both=run({s:{items:{[rare]:1,[dex]:1},dexHere:{kanto:[1]}},R:(k,n,j)=>k==='wildsp'?.17:roll(.31)(k,n,j),rt:{pool:[{id:1,w:1},{id:2,w:1}]}});
assert.deepEqual(both.rows[0].use.map(x=>x.key),[rare,dex]);
console.log('PASS strict end, top-up, cap, linked side and cross-family costs');
const night=new Date(2026,11,25,19,53).getTime();
const gated=run({now:night,ms:2*M,R:roll(.4),rt:{...fixed,night:true}}).rows[0];
assert.equal(gated.start,night+M);assert.equal(gated.end,night+9*M);assert.equal(gated.phase,'night');
const t0=Math.floor(noon/(6*H))*6*H+3*H-7*M;
const tide=run({now:t0,ms:2*M,R:roll(.35),rt:{...fixed,tide:'high'}}).rows[0];
assert.equal(tide.start,t0+M);assert.equal(tide.at,13);
const starfR=(k,n,j)=>k==='wildcatch'?Math.pow(n===11?.65:.95,.25):roll()(k,n,j);
const better=run({rt:fixed,R:starfR,s:{items:{[star]:1,[capture]:1}}}).rows[0];
assert.deepEqual([better.id,better.at,better.left,better.end,better.total],[2,11,2,noon+2*M,2]);
assert.deepEqual(better.use.map(x=>x.key),[star,capture]);
const limit=run({rt:fixed,R:roll(.9),s:{items:{[gold]:8}}});
assert.equal(limit.why,'limit');assert.equal(limit.stats.maps,0);
const existing=run({R:roll(.4),rt:fixed,s:{buffs:{shiny:{key:star,until:noon+2*M}}}}).rows[0];
assert.equal(existing.at,13,'buff ending exactly at the earlier hit cannot move the point');
console.log('PASS entry tide and night, expiry at hit, different ordinal with Starf and absolute cap');
for(const [s,why] of [[{wildPace:null},'pace'],[{wildPace:{n:10,at:noon,ms:M,owner:'wrong'}},'pace'],
  [{wildPace:{n:10,at:noon-91000,ms:M,owner:P.ugOwner(base)}},'pace'],[{rst:{battleShiny:true}},'shiny'],
  [{capture505:{on:false}},'off'],[{capture505:{on:true,full:true}},'full']]){
  const out=run({s,rt:fixed});assert.equal(out.why,why);assert.equal(out.stats.maps,0);
}
console.log('PASS no forecast without pace, owner, storage or capture permission');

// Check offer receipts against the regular forecast, using production map,
// weather and capture tables. The synthetic account never leaves this process.
const [W,SP,WX,CAP]=['wild','species','wx','capture'].map(k=>require('../chrome/data/'+k+'.json'));
let checked=0,charges=0,changed=0;
for(let i=0;i<24;i++){
  const now=noon+i*19*M;
  const s={...base,story:{unlocked:101},seed:{since:651,id:i+1},patternZone:'cn',dexHere:{},
      items:Object.fromEntries(P.wildFruits521.map(k=>[k,(i%4)+1]))};
  s.wildPace={owner:P.ugOwner(s),n:s.wildN,at:now,ms:1200+i*70};
  if(i%3===0)s.buffs={rare:{key:rare,until:now+H/2},shiny:{key:star,until:now+11*M}};
  const period=i%3,results=P.wildOptions521(s,W,SP,WX,CAP,{now,period,filter:'miss'});
  const R=P.mkRoll(W.key,s.seed.since,s.seed.id),registered=P.wildRegistered(SP,s);
  for(const r of results.rows){
    const buffs={...s.buffs};
    for(const f of r.use){
      assert(f.n>0&&f.n<=s.items[f.key]);
      let left=buffs[f.family]?.key===f.key?Math.max(0,buffs[f.family].until-r.start):0;
      for(let j=0;j<f.n;j++){
        assert(left<=475*M);left=Math.min(8*H,left+H);
      }
      assert.equal(f.until,r.start+left);assert(f.until>r.end);
      buffs[f.family]={key:f.key,until:f.until};charges+=f.n;
      if(f.family==='shiny')changed++;
    }
    const copy={...s,buffs},forecast=P.wildForecast(R,s.wildN,W,copy,{...s.wildPace,at:r.start},r.start);
    const [one]=P.predictWildRegions(R,s.wildN,W,{unlocked:101,buff:P.wildShinyBuff(copy,r.start),
      registered,shinyState:P.wildShinyIndex(s),regions:SP.regions,regs:[r.reg],enterAt:r.start,
      period,forecast,phaseOf:t=>P.wildPhaseAt(t,101),wxOf:(i,nm,b,t)=>P.wildSky(i,nm,b,t,null,WX),
      buffOf:t=>P.wildBuffCtx({buffs,W,dexHere:s.dexHere,now:t,tierOf:i=>+SP.sp[i]?.y||0}),patternZone:s.patternZone});
    assert.equal(one.next.at,r.at);assert.equal(one.next.left,r.left);assert.equal(one.next.time,r.end);
    const entry=one.maps.find(m=>m.ci===r.ci&&m.part===r.part);
    assert(entry&&entry.wildCount>0&&r.left>entry.wildBefore);
    assert.equal(entry.formId||entry.id,r.id);assert.equal(entry.shinyState,'miss');
    const verify=P.wildCatcher505(copy,W,SP,CAP,{R})(r.id,r.at,r.end,r.reg,true,undefined,entry);
    assert(verify.ok);assert.equal(verify.shakes,4);assert.equal(verify.odds,r.odds);
    checked++;
  }
}
assert(checked>=20&&charges>0&&changed>0);
console.log('PASS production maps replay',checked,'candidates,',charges,'fruit and',changed,'Starf scenarios');
