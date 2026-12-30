'use strict';
// A queue can reserve only complete steps. A comparison may quote three members.
const assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(process.env.PCP_ROOT726||'chrome');
global.self=global;
for(const f of ['core','calc','grad-view403','vx570-ui'])require(path.join(root,f+'.js'));
const D=Object.fromEntries(['live','species','xp','ug'].map(k=>[k,require(path.join(root,'data',k+'.json'))]));
const C=PCC,U=PCP_UI570;
C.setData(D);
const mon=(i,r=4,s=0,u=i+'-'+s)=>({i,r,s,u,l:100,x:0,w:'box'});
const target=(m,extra={})=>({m,i:m.i,s:m.s,plus:'spa',fill:0,rainbow:0,goal642:'t-'+m.u,total:4,candy:['water'],bloc:[71],...extra});
const a=target(mon(149)),b=target(mon(147)),c=target(mon(130));
const gem=(d=5,f=5,w=0)=>({'dragon:2':d,'flying:2':f,'water:2':w,'dragon:1':99});
const snapshot=(gems=gem(),items={})=>({story:{unlocked:100,badges:['Maître Kalos']},travelTo:['kanto','johto','hoenn','sinnoh','unova','kalos'],
  items:{'exp-candy-big':99999,...items},under:{gems}});
const plan=(targets,kind='candy')=>({kind,targets,note:'gain'});
const queue=(snap,todo,plans=[plan(todo)],pins=[])=>{
  const prefs=U.queuePrefs641(snap);prefs.state.pins=pins.map(U.queueId641);prefs.stamp=JSON.stringify(prefs.state);
  const before=JSON.stringify([snap,todo,plans]);
  const q=U.trainingQueue641({todo},snap,0,prefs,{plans,stamp:'fixture'});
  assert.equal(JSON.stringify([snap,todo,plans]),before);
  return q;
};
const cost=(targets,s)=>C.trainingPrice172(targets.map(x=>x.m),s);
const detail=(targets,s)=>PCGraduateView.stock406({input:{gems:10},gemUsers:targets.map(x=>x.m)},s,C,m=>D.species.sp[m.i].n);
function measure(){
  const s=snapshot(gem(10,0));
  let n=0,r=0;
  const price=C.trainingPrice172,pay=C.reserveRanks;
  C.trainingPrice172=(...args)=>{n++;return price(...args)};
  C.reserveRanks=(...args)=>{r++;return pay(...args)};
  const q=queue(s,[a,b],[plan([a,b]),plan([a],'bloc')]);
  assert.equal(q.gains.length,2);assert.equal(q.gems['dragon:2'],0);
  C.trainingPrice172=price;C.reserveRanks=pay;
  assert.equal(q.used['exp-candy-big'],cost([a,b],s).big);
  const result={quotes:n,reservations:r,used:q.used['exp-candy-big']};
  console.log('measured',result);
  return result;
}
const s=snapshot(),before=JSON.stringify(s);
const measured=measure();
console.log('mixed',cost([a,b],s).missing,detail([a,b],s),queue(s,[a,b]).rows.map(x=>x.readyNow));
if(process.argv.includes('--baseline'))process.exit(0);
assert.equal(cost([a,b],s).missing,0);
assert.equal(measured.quotes,2);
assert.match(detail([a,b],s)[0],/手选.*飞行.*5/);
assert.match(detail([a,b],s)[1],/有 5，够了/);
assert.equal(cost([a,b],snapshot(gem(5,4))).missing,1);
assert.equal(cost([b,a],s).missing,0);
assert.equal(cost([a,b],{...s,under:{}}).missing,null);
assert.equal(cost([a,target(mon(999999))],s).missing,null);
assert.equal(cost([a,b],snapshot(gem(-1,5))).missing,5);
assert.equal(cost([a,b],snapshot(gem(5,4.9))).missing,5);
assert.equal(cost([a,a],s).big,cost([a],s).big);
assert.equal(cost([a,target(mon(149,4,1))],s).big,2*cost([a],s).big);
for(const plans of [[],[plan([a,b])],[plan([a]),plan([b],'bloc')],[plan([a,b]),plan([a],'bloc')]]){
  const q=queue(s,[a,b],plans);
  assert.deepEqual(q.rows.map(y=>y.readyNow),[true,true]);
  assert.deepEqual(q.rows[0].paid,{'flying:2':5});assert.deepEqual(q.rows[1].paid,{'dragon:2':5});
  assert.match(q.rows[0].manual726,/手选.*飞行.*5/);
  assert.equal(q.gems['flying:2'],0);assert.equal(q.gems['dragon:2'],0);
  assert.equal(q.gems['dragon:1'],99);
  assert.equal(q.used['exp-candy-big'],cost([a,b],s).big);
  assert.equal(q.gains?.length||0,plans.length);
}
const short=queue(snapshot(gem(5,4)),[a,b],[plan([a,b]),plan([a],'bloc')],[a,b]);
assert.equal(short.rows[1].readyNow,false);
assert.equal(short.rows[1].price.missing,1);
assert.deepEqual(short.gains.map(p=>p.kind),['bloc']);
assert.deepEqual(short.pendingGains726.map(p=>p.kind),['candy']);
assert.deepEqual(short.rows[0].paid,{'dragon:2':1,'flying:2':4});
assert.equal(short.gems['flying:2'],0);assert.equal(short.gems['dragon:2'],4);
assert.equal(short.rows[1].paid,undefined);
assert.equal(cost([b],snapshot(short.gems)).missing,short.rows[1].price.missing);
assert.equal(short.used['exp-candy-big'],cost([a],s).big);
const noTaste=target(b.m,{fill:1});
const hold=queue(snapshot(gem(),{'taste-bitter':25}),[a,noTaste]);
assert(!hold.rows[1].readyNow);assert.match(hold.rows[1].tag,/缺蓝·涩/);
assert.equal(hold.rows[0].manual726,undefined);assert.equal(hold.gems['flying:2'],5);
assert.equal(hold.gains.length,0);assert.equal(hold.pendingGains726.length,1);
const free=queue(s,[a,b],[plan([a]),plan([a],'bloc')]);
assert.equal(free.gains.length,2);assert.equal(free.rows.length,2);
assert.equal(free.rows[1].readyNow,true);
const pinned=queue(s,[a,b],[plan([a,b])],[b]);
assert.equal(pinned.rows[0].x,b);assert(pinned.rows[0].pinned);
assert(pinned.rows.every(y=>y.readyNow&&!y.manual726));
assert.equal(JSON.stringify(s),before);
// Force a two-hop reassignment. No spare dragon, then no spare flying.
const triple=[c,a,b],three=snapshot(gem(5,5,5));
assert.equal(cost(triple,three).missing,0);
assert.equal(detail(triple,three).filter(line=>line.includes('够了')).length,3);
assert.equal(queue(three,triple,[plan(triple)]).rows.length,2);
assert.equal(cost([target(mon(149,3)),b],snapshot(gem(6,8))).missing,0);
assert.match(detail([target(mon(149,3)),b],snapshot(gem(6,8)))[0],/手选/);
// Independent optimum: a middle dragon/flying user, a water/flying user and a pure dragon.
let cases=0;
for(const order of [[a,b,c],[c,a,b],[b,c,a],[a,c,b],[c,b,a],[b,a,c]]){
  for(let d=0;d<=10;d++)for(let f=0;f<=10;f++)for(let w=0;w<=5;w++){
    let best=15;
    for(let dragon=0;dragon<=5;dragon++)for(let water=0;water<=5;water++)
      best=Math.min(best,Math.max(0,dragon+5-d)+Math.max(0,water-w)+Math.max(0,10-dragon-water-f));
    const stock=gem(d,f,w),copy={...stock},solved=C.rankPlan726(order.map(x=>x.m),stock);
    assert.equal(solved.missing,best);
    for(const row of solved.rows){
      assert.equal(Object.values(row.paid).reduce((n,v)=>n+v,0)+row.missing,5);
      for(const [key,n] of Object.entries(row.paid)){assert(row.keys.includes(key));copy[key]-=n;assert(copy[key]>=0)}
    }
    assert.deepEqual(solved.left,copy);
    cases++;
  }
}
console.log('PASS BAG726',cases,'independent allocations, order, paid and pending cross-mode benefits, one bill, no save writes');
