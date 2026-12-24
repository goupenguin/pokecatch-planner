'use strict';
// node tests/push474sim.cjs [shots] [seeds CSV] [initial sweep offset in seconds]
// Offline only. Extract the standalone physics closure, never initialize the game.
const assert = require('node:assert/strict');
const js = require('node:fs').readFileSync(require('node:path').join(process.env.PCP_OFFICIAL||'dist/official453','game440.js'),'utf8');
const b=js.indexOf('function(t){const r={W:272,D:254'), z=js.indexOf('(typeof a<"u"?a:globalThis)',b);
assert(js.includes('v0.6.313') && b>0 && z>b && z-b<14000);
const ref=new Function('const env={};('+js.slice(b,z)+')(env);return env.CoinPusher')();
const P=ref.DEF, fps=60, flight=Math.ceil(.760*fps), tail=6*fps;
assert.equal(P.DT,1/fps);
const aim=t=>9+254*(1-Math.abs(2*(t/3.2%1)-1));
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const center=()=>136;
const pulse=({paid})=>119+17*(paid%3);
// Favor the most advanced item. Push from its outside when it strays
// from the slot axis. Correct only part of observed peg drift, no lookahead.
function item({coins,paid,drift=0}) {
  let best,score=-Infinity;
  for(const c of coins) if(c.item){
    const d=Math.abs(c.x-(c.x<136?64:208));
    const s=c.y-.5*d+(c.item==='mega'?300:0);
    if(s>score){score=s;best=c}
  }
  if(!best)return pulse({paid});
  const axis=best.x<136?64:208;
  return clamp(best.x+.55*(best.x-axis)-.35*drift,27,245);
}
const strategies={center,pulse,item};
function simulate(seed,strategy='center',total=50,offset=0){
  assert(Number.isSafeInteger(seed)&&Number.isSafeInteger(total)&&total>0&&total<3300&&Number.isFinite(offset)&&offset>=0);
  const choose=typeof strategy==='function'?strategy:strategies[strategy];
  assert.equal(typeof choose,'function');
  const begin=performance.now(), st=ref.create({},seed);
  // Keep path draws identical by shot even when rain overlaps different shots.
  const weather=ref.rng(seed^0x474),events=new Map();
  function at(i,fn){if(!events.has(i))events.set(i,[]);events.get(i).push(fn)}
  const r={seed,strategy:choose.name,paid:0,left:0,right:0,itemLeft:0,itemRight:0,
    lostCoins:0,lostItems:0,holes:0,won:0,sky:0,rain:0};
  const initial=st.coins.length+st.air.length;
  let ready=0,fire=-1,x=0,drift=0,last=Infinity;
  for(let i=0;i<=last+tail;i++){
    for(const fn of events.get(i)||[])fn();
    events.delete(i);
    if(i===ready && r.paid<total){
      const target=choose({paid:r.paid,coins:st.coins.map(({x,y,item,z})=>({x,y,item,z})),drift,t:i/fps});
      assert(Number.isFinite(target)&&target>=9&&target<=263);
      fire=i;
      while(Math.abs(aim(offset+fire/fps)-target)>254/1.6*.024)fire++;
    }
    if(i===fire){
      x=aim(offset+i/fps);
      const p=ref.path(st,x),start=x;
      r.paid++;ready=i+flight;
      if(r.paid===total)last=ready;
      at(ready,()=>{
        ref.land(st,p);drift=.65*drift+.35*(p.x-start);
        if(p.sky){
          const slot=[0,1,3,4][r.sky++%4];
          at(i+flight+48,()=>ref.sky(st,{...p.sky,x:P.W*P.SKY.slots[slot][0],item:p.sky.kind}));
        }
        if(p.rain){
          const n=p.rain.n;r.rain+=n;
          for(let j=0;j<n;j++){
            const drop={x:P.R+weather()*(P.W-2*P.R),y:P.PMAX+(P.D-P.PMAX)*(.06+weather()*.74),n:1};
            const jitter=ref.rng(Math.floor(weather()*2**32));
            at(i+flight+Math.ceil(fps*(1+1.8*(j+weather()*.8)/n)),()=>{
              const rand=st.rand;st.rand=jitter;ref.rain(st,drop);st.rand=rand;
            });
          }
        }
      });
    }
    ref.step(st);
    for(const o of st.out.splice(0)){
      if(o.wall)continue;
      assert(!o.tp);
      if(o.kind==='hole')r.holes++;
      if(o.lost||o.kind==='hole')r[o.item?'lostItems':'lostCoins']++;
      else{
        assert(o.bin===1||o.bin===3);
        r[o.item?(o.bin===1?'itemLeft':'itemRight'):(o.bin===1?'left':'right')]++;
        r.won+=o.jetons;
      }
    }
  }
  r.items=r.itemLeft+r.itemRight;r.net=r.won-r.paid*P.COIN;
  r.sec=last/fps;r.cpuMs=Math.round(performance.now()-begin);
  assert.equal(events.size,0);
  assert.equal(r.won,(r.left+r.right)*P.COIN);
  assert.equal(initial+total+r.rain+r.sky,st.coins.length+st.air.length+r.left+r.right+r.items+r.lostCoins+r.lostItems);
  return r;
}
module.exports={simulate,strategies,center,pulse,item,aim,ref};
if(require.main===module){
  const [shots='50',csv='1,2,3',offset='0']=process.argv.slice(2);
  const sums={};
  for(const seed of csv.split(',').map(Number)){
    const rows=Object.keys(strategies).map(name=>simulate(seed,name,+shots,+offset));
    for(const row of rows){
      assert.equal(row.rain,rows[0].rain);assert.equal(row.sky,rows[0].sky);
      console.log(JSON.stringify(row));
      const sum=sums[row.strategy]??={};
      for(const [key,v] of Object.entries(row))if(typeof v==='number'&&key!=='seed')sum[key]=(sum[key]||0)+v;
    }
  }
  console.log(JSON.stringify({sums}));
}
