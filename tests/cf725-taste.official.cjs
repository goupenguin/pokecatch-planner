'use strict';
// Compare the advertised four builds to the public client's own draw and
// feed functions. Use only synthetic state. Never open the game or spend.
const assert=require('node:assert/strict'),path=require('node:path');
const file=process.argv[2]||path.join(process.env.PCP_DIST633||'dist','public-06354-app.js');
const client=require('./client673.cjs').client(file);
const {Game,TASTES}=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win;
global.self=global;
require('../chrome/core.js');require('../chrome/calc.js');
const D=Object.fromEntries(['moves','bloc','live','taste','species','endgame565'].map(k=>[k,require('../chrome/data/'+k+'.json')]));
PCC.setData(D);
const flavors={atk:'辣',spa:'涩',spd:'苦',def:'酸',spe:'甜'};
const pair={atk:'spa',spa:'atk',def:'spe',spd:'atk',spe:'def'};
let checks=0,rolls=0,shortages=0,kept=0;
function fill(taste,stat){
  let n=0;
  while(!(taste.up[stat]>=25-1e-6)){
    const r=TASTES.feed(taste,stat);
    assert(r.t&&!r.no);taste=r.t;
    assert(++n<=50);
  }
  return n;
}
for(const seed of [{id:22,since:11},{id:736,since:50}]){
  const state=Game.freshState();state.trainer=seed;
  Game.sandbox(state,()=>{
    for(let i=0;i<32;i++){
      const m={u:123+i,i:73831,r:3,l:86,s:i%2,td:i%8,taste:{h:'def',up:{spe:9.0377},sw:{},n:0}};
      const snap={seed,mons:[m],items:{'taste-dry':i%2?13:0,'taste-spicy':i%3?25:0,'taste-bitter':200,'mystery-candy':i%4?i:0}};
      const original=JSON.stringify(snap);
      const a=PCP.careTaste(m,snap,PCP.careDefault(m,snap,D),D);
      assert.equal(a.builds.length,4);
      const draws=[m.taste];
      for(let step=0;step<Math.max(4,...a.builds.map(x=>x.n));step++){
        let k=0;
        const t=TASTES.draw(draws.at(-1),()=>Game.fixedRoll('taste',m.u+':'+(m.td+step),k++));
        if(step<3)assert.deepEqual(a.preview[step],{up:Object.keys(t.up)[0],h:t.h});
        draws.push(t);rolls++;
      }
      for(const b of a.builds){
        const t=draws[b.n],stock=snap.items[TASTES.ITEM[b.plus]],rainbow=snap.items['mystery-candy'];
        assert.equal(t.h,b.minus);assert.equal(fill(t,b.plus),b.fill);
        const lack=(n,have)=>n>have?'（缺 '+(n-have)+'）':'';
        assert.equal(b.cost,'彩虹 × '+b.n+lack(b.n,rainbow)+' ＋ '+flavors[b.plus]+'糖 × '+b.fill+lack(b.fill,stock));
        // Prefer the first usable penalty. Wait for an exact roll only if it
        // fixes a shortfall and there are enough rainbow candies to reach it.
        for(let j=1;j<b.n;j++)if(draws[j].h===b.minus){
          assert(fill(draws[j],b.plus)>stock&&b.n<=rainbow&&b.fill<=stock);
        }
        if(stock<b.fill)shortages++;
        checks++;
      }
      const next={...m,td:m.td+1,taste:draws[1]};
      const moved=PCP.careTaste(next,snap,PCP.careDefault(next,snap,D),D);
      assert.deepEqual(moved.preview,a.preview.slice(1).concat({h:draws[4].h,up:Object.keys(draws[4].up)[0]}));
      assert.equal(JSON.stringify(snap),original);
    }
    for(const plus of Object.keys(flavors))for(const h of new Set([pair[plus],'spe'].filter(h=>h!==plus))){
      for(const fed of [1,9.0377,21,25]){
        const m={u:701,i:73831,l:100,r:5,s:1,td:3,taste:{h,up:{[plus]:fed},sw:{},n:1}};
        const s={seed,items:{[TASTES.ITEM[plus]]:2}};
        const p=PCP.careTaste(m,s,{plus,minus:h,cats:3},D);
        assert(p.keep&&!p.builds.length);assert.equal(p.route.n,0);
        assert.equal(p.route.fill,fill(m.taste,plus));
        assert(!p.tip.includes('彩虹'));kept++;
      }
    }
  });
}
assert(shortages>100);
console.log('PASS',client.version,'taste builds',checks,'public draws',rolls,'shortages',shortages,'already good',kept);
