'use strict';
// node tests/edge491.replay.cjs 490001 1 600 dist/base491
// Synthetic pairs. PCP_OFFICIAL points to the local game fixture used by push474sim.
// Track every admission, outlet, side hole, and prize still on the board or in flight.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.self=global;require('../chrome/core.js');
const old=require('./push474sim.cjs'),stock=old.ref;
const [first='490001',count='1',shots='52',previous]=process.argv.slice(2);
function load(root){
  const p={};
  new Function('PCP',fs.readFileSync(path.join(root,'chrome/push425.js'),'utf8'))(p);
  return p;
}
const strategies={current:load('.')};
if(previous)strategies.previous=load(previous);
function plan(mode,total){
  const p=strategies[mode];
  let at=-1,prev;
  return ({coins,paid,t})=>{
    const time=Math.floor(t/4)*4;
    if(at!==time){
      const items=coins.filter(c=>c.item).map(c=>[Math.round(c.x*10)/10,Math.round(c.y*10)/10,'it:'+c.item,c.z||0]);
      prev=p.pushAim474({board474:{t:time,items}},prev,total-paid,total);at=time;
    }
    return prev?.target??old.pulse({paid});
  };
}
function run(seed,mode,total){
  const k0=seed%4,unlocked=[12,30,47,82,101][seed%5];
  function prize(i){
    return PCP.prizePreview221({seed:{since:1000000+seed,id:seed},story:{unlocked},casino:{push:{k:k0+i}}},'push')[0];
  }
  const bins=()=>[0,0,0,0,0,0,0,0,0]; // 0..4, left/right holes, table, air
  const coin=bins(),item=bins(),dx=bins(),abs=bins(),trace=[];
  let st,frames=0,initial,firstItems;
  const ref={...stock,create(...args){
    st=stock.create(...args);st.gauge=(seed*23)%50;initial=st.coins.length+st.air.length;
    for(const c of [...st.coins,...st.air])if(c.item){const tag='gem:'+(c.g||'water')+'.0';c.item='gem';c.g=trace.length;trace.push({x:c.x,kind:c.item,tag});initial--}firstItems=trace.length;return st;
  },sky(s,q){
    // g is payload only. Carry the drop index through step and bin removal.
    const g=trace.length,p=prize(g-firstItems),tag=p.g?'gem:'+p.g:p.item,slot=[0,1,3,4][(k0+g-firstItems)%4],x=s.P.W*s.P.SKY.slots[slot][0];
    trace.push({x,kind:p.item,tag,slot});stock.sky(s,{...q,x,item:p.item,g});
  },step(s){
    frames++;
    stock.step(s);
    for(const o of s.out)if(!o.wall){
      const k=o.kind==='hole'?(o.side===-1?5:6):o.bin;
      assert.equal(Boolean(o.lost||o.kind==='hole'),![1,3].includes(k));
      record(o,k);
    }
  }};
  function record(o,k){
    assert(Number.isInteger(k)&&k>=0&&k<9);
    if(!o.item){coin[k]++;return}
    const q=trace[o.g];assert(q&&q.kind===o.item&&q.k===undefined);
    q.k=k;q.delta=o.x-q.x;item[k]++;dx[k]+=q.delta;abs[k]+=Math.abs(q.delta);
  }
  const sim=new Function('ref','aim','assert','trace','const P=ref.DEF,fps=60,flight=46,tail=360;return ('+old.simulate.toString().replace('({x,y,item,z})=>({x,y,item,z})','({x,y,item,z,g})=>({x,y,item:item?trace[g].tag:null,z})')+')')(ref,old.aim,assert,trace);
  const r=sim(seed,plan(mode,total),total,seed*.153);
  for(const c of st.coins)record(c,7);
  for(const c of st.air)record(c,8);
  const sum=a=>a.reduce((x,y)=>x+y,0);
  assert.equal(sum(coin),initial+total+r.rain);assert.equal(sum(item),trace.length);assert.equal(trace.length-firstItems,Math.floor(((seed*23)%50+total)/50));
  assert.equal(r.holes,coin[5]+coin[6]+item[5]+item[6]);
  assert.deepEqual([coin[1],coin[3],item[1],item[3]],[r.left,r.right,r.itemLeft,r.itemRight]);
  assert.equal(r.net,10*(coin[1]+coin[3]-total));
  return {seed,mode,frames,initial,coin,item,dx,abs,trace,paid:r.paid,rain:r.rain,sky:r.sky,net:r.net,won:r.items,lost:r.lostItems};
}
for(let i=0;i<Number(count);i++){
  const rows=Object.keys(strategies).map(m=>run(Number(first)+i,m,Number(shots)));
  for(const r of rows){
    for(const k of ['initial','paid','rain','sky'])assert.equal(r[k],rows[0][k]);
    assert.deepEqual(r.trace.map(t=>t.tag),rows[0].trace.map(t=>t.tag));
  }
  console.log(JSON.stringify(process.env.AIM_ROWS?rows:rows.map(({trace,dx,abs,...totals})=>totals)));
}
