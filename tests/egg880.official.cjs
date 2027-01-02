'use strict';
// Hash-pinned public game, synthetic rosters, VM storage only.
const assert=require('node:assert/strict');
const file=process.argv[2]||require('node:path').join(process.env.PCP_DIST633||'dist','public-0640-app.js');
const info=require('./client673.cjs').client(file);
assert.equal(info.rules641,true);
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win,G=A.Game;
A.UI={fmt:String};G.load();
const now=Date.parse('2027-01-01T03:00:00Z'),period=14400000;
A.Clock={now:()=>now,sure:true};Date.now=()=>now;
global.self=global;for(const f of ['core','pichu'])require('../chrome/'+f);
const key=require('../chrome/data/wild.json').key,pred=PCP.pichu,S=G.S,meta={clientVersion:info.version};
Object.assign(S,{adv:{gifts:{},badges:['Forêt'],unlocked:102},team:[],travel:{to:['johto','kalos']},mega:{g:{},s:{}},
  trainer:{since:1701000000000,id:'test-egg-880'},under:{slots:[]},items:{},mons:[]});
A.STORY.REGIONS[1].open=true;
const snap=()=>PCP.slim(S,meta),mon=(id,shiny=false,rank=0,uid='i'+id)=>({id,uid,level:84,xp:0,reg:'kanto',rank,shiny});
const row=(mon,ext={})=>({mon,candy:0,sup:1,at:now,...ext});
const set=(parents,...aides)=>S.pension={pts:44000,supIn:1,mons:[...parents.map((m,i)=>({mon:mon(...m),candy:0})),...aides],eggs:[],tick:now,egg:0,laid:0};
const lay=(shiny=false)=>row(mon(132,shiny,5,'lay'),{lay:1,at:undefined}),aid=rank=>row(mon(132,true,rank));
function layOne(p,k,charges=0){
 p.laid=k;p.bx=charges;p.egg=0;p.tick=now-period;p.eggs=[];G.pensionTick();
 assert.equal(p.eggs.length,1);
 return p.eggs.shift();
}

const counts={roles:0,nests:0,twins:0,forms:0,first24:0};
const colour=e=>G.fixedRoll('egg',e.k)<G.eggRate(e);
const pure=[[26,true]],mixed=[[26,true],[1,false]],reverse=mixed.slice().reverse();
const rows=a=>a.map(x=>x.k);
const checkColour=(p,s,seq)=>{
  const t=pred.timeline183(s,key);
  const frozen=JSON.stringify(S);
  const grid=pred.futureEggs207(s,seq,24),target=pred.plan(s,key);
  assert.equal(t.assumed,false);assert.equal(target.target,t.forms[0].k);
  assert.equal(JSON.stringify(S),frozen,'planner wrote into the synthetic game');
  const normal=[],berry=[],shiny=[];
  // Walk real nests in order. Let the game decide when to consume two serials.
  while(p.laid<s.eggLaid+100000&&(normal.length<3||berry.length<3||shiny.length<3||p.laid<s.eggLaid+24)){
    const egg=layOne(p,p.laid,p.bx);
    counts.nests++;if(egg.two)counts.twins++;
    for(const e of egg.two?[egg,{...egg,bx:0,...egg.two}]:[egg]){
      const i=e.k-s.eggLaid;
      if(i<24){
        const x=grid[i];assert.equal(x.result,colour(e));assert.equal(!!x.twin,e!==egg);
        const special=G.fixedRoll('egg',e.k,2)<.01;
        assert.equal(special&&!x.twin&&!x.otherParent,e.id===17201);
        counts.first24++;
      }
      if(e.id!==17201)continue;
      counts.forms++;normal.push(e.k);
      if(colour(e))shiny.push(e.k);
      if(colour({...e,bx:1}))berry.push(e.k);
    }
  }
  assert.deepEqual(rows(t.forms),normal.slice(0,3));
  assert.deepEqual(rows(t.fruit),berry.slice(0,3));
  assert.deepEqual(rows(t.stars),shiny.slice(0,3));
  for(const row of t.forms)assert.equal(row.shiny,shiny.includes(row.k));
};
for(const [i,f] of [pure,mixed,reverse,[[25,false],[26,true],[7,true]],[[26,true],[25,false]]].entries()){
  for(const a of [[lay(true)],[aid(5)],[lay(),aid(5),row(mon(113,false,5))],[aid(5),row(mon(494))]]){
    const p=set(f,...a);p.laid=i*83;p.bx=i;
    const s=snap();
    if(info.transfer&&a[0].lay&&a[0].mon.shiny){
      assert.equal(s.pen734.dittoMove,'aid');
      G.pensionTick();
    }
    assert.equal(s.pen734.mult,G.support('eggs')||1);
    checkColour(p,s,pred.getSequence166(s,key));counts.roles++;
  }
}
// Use the same colour roll to isolate a change due only to the support slot.
const chosen=Array.from({length:100000},(_,i)=>i).find(k=>G.fixedRoll('egg',k,2)<.01&&
  G.fixedRoll('egg',k)>=1/8&&G.fixedRoll('egg',k)<1.25/8);
assert.notEqual(chosen,undefined);
for(const a of [[lay()],[lay(true)],...[0,1,2,3,4,5].map(rank=>[aid(rank)]),[lay(),aid(5)],[aid(5),row(mon(494))]]){
  for(const bx of [0,1]){
    const p=set(pure,...a);p.laid=chosen;p.bx=bx;
    const s=snap(),t=pred.timeline183(s,key),label=pred.eggAdvice300(s,key);
    const e=layOne(p,chosen,bx);
    assert.equal(e.id,17201);assert.equal(e.sd||1,s.pen734.mult);
    assert.equal(t.forms[0].shiny,colour(e));assert.equal(t.forms[0].boost,colour({...e,bx:1}));
    assert.equal(/预计闪光/.test(label),colour(e));
    assert.equal(/用靛莓果可闪/.test(label),!colour(e)&&colour({...e,bx:1}));
    const other=set(pure,...(s.pen734.mult>1?[lay(!info.transfer)]:[aid(5)]));
    other.laid=e.k+1;other.eggs=[e];
    assert.equal(pred.eggForecast520(snap(),key)[0].expect,colour(e),'changing slots after laying');
    counts.roles++;
  }
}
// Ask the real client to move a shiny Ditto from either the box or its
// dedicated laying slot. In both runs only the colour bonus may change.
const comparisons={cases:0,earlier:0,same:0,nests:0};
const firstFruit=(p,start)=>{
  p.laid=start;
  while(p.laid<start+100000){
    const e=layOne(p,p.laid,1);comparisons.nests++;
    if(e.id===17201&&colour(e))return e.k;
  }
};
for(const fromLay of [true,false])for(const extra of [0,494,113])for(let rank=0;rank<=5;rank++){
  const first=rank===5?chosen:rank*111;
  const parents=rank===5?pure:rank%2?mixed:reverse;
  const d=mon(132,true,rank,'candidate');
  S.mons=fromLay?[]:[d];
  const p=set(parents,fromLay?row(d,{lay:1,at:undefined}):lay(),...(extra?[row(mon(extra,false,5))]:[]));
  p.laid=first;
  const before=snap(),rate=PCP.dittoCompare880(before);
  const plain=pred.timeline183(before,key,undefined,true,rate);
  if(info.transfer&&fromLay){
    // From 0.6.42 the game moves a compatible old Ditto by itself.
    assert.equal(rate,1);
    assert.equal(before.pen734.dittoMove,'aid');
    G.pensionTick();
    assert.equal(before.pen734.mult,G.support('eggs'));
    assert.equal(plain.fruit[0]?.k,firstFruit(p,first));
    assert.deepEqual(rows(plain.forms),rows(pred.timeline183(before,key).forms));
    comparisons.cases++;
    continue;
  }
  assert(rate>1);
  assert.equal(plain.fruit[0]?.k,firstFruit(p,first));
  p.laid=first;p.bx=0;
  const moved=G.toPension(d.uid,Infinity,true);
  assert.ok(moved.mon,moved.error);
  const after=snap(),baseline=PCP.dittoCompare880(after);
  assert.equal(rate,G.support('eggs'));assert.equal(baseline,1);
  const aided=pred.timeline183(after,key,undefined,true,baseline);
  assert.deepEqual(rows(plain.forms),rows(aided.forms));
  assert.equal(plain.compared?.k,firstFruit(p,first));
  assert.equal(plain.compared?.k,aided.fruit[0]?.k);
  assert.equal(aided.compared?.k,plain.fruit[0]?.k);
  assert(aided.fruit[0].k<=plain.fruit[0].k);
  comparisons[aided.fruit[0].k===plain.fruit[0].k?'same':'earlier']++;comparisons.cases++;
}
assert(comparisons.earlier>0&&comparisons.same>0);
console.log('PASS EGG880 current official game',counts,comparisons);
