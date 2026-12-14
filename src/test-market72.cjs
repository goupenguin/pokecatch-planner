const assert=require('node:assert/strict');
global.self=global;
require('./core');
const d=Object.fromEntries(['species','evo','breed','wild','capture'].map(k=>[k,require('./data/'+k+'.json')]));
const now=1800000000000;
const mon=(uid,id,level,extra)=>({uid,id,level,shiny:true,...extra});
const s={trainer:{id:'test',since:1},adv:{unlocked:101,badges:['Maître Johto','Maître Sinnoh','Maître Kalos']},
  dex:Object.fromEntries(Array.from({length:721},(_,i)=>[i+1,{n:1,caught:1}])),
  mons:[mon('a',25,5,{fav:true}),mon('b',25,10),mon('c',25,11),mon('d',25,2,{rank:1}),
    mon('u',61,1),mon('v',10,7),mon('w',10,8,{fav:true})],team:['v','c'],
  tradeWish:[{id:442,shiny:true}]};
const before=JSON.stringify(s),a=PCP.market72(s,d,now);
assert.equal(JSON.stringify(s),before);
assert.deepEqual(a.left,[5,2,1]);
assert.deepEqual(a.safe.map(x=>x.uid),['b']);
assert(a.recommend.every(x=>a.compare(x.offer.id).hard&&x.id!==442));
assert(a.recommend.length<=5);
assert([442,479,41201,610].every(i=>a.compare(i).hard));
assert([1,25,10,113,570].every(i=>!a.compare(i).hard));
assert(a.rows.every(r=>r.end>now&&r.end-r.at<=5400000&&(!r.mystery||!r.id)));
assert.equal(new Set(a.rows.map(x=>x.key)).size,a.rows.length);
const b=PCP.market72({...s,worldDay:{d:a.day,ns:[3,1,1]},worldTaken:[{id:a.rows[0].key}]},d,now);
assert.deepEqual(b.left,[2,1,0]);assert(!b.rows.some(x=>x.key===a.rows[0].key));
assert(!b.recommend.some(x=>x.offer.t===2));
assert.deepEqual(a.rows.slice(1),b.rows);
const c=PCP.market72({...s,trainer:{id:'other'}},d,now);
assert.notDeepEqual(a.rows.slice(0,3),c.rows.slice(0,3));
// Independent BigInt reference for the 25% wish trigger.
function roll(text){
 const mask=0xffffffffn;
 let h=2166136261n;
 for(const ch of text)h=((h^BigInt(ch.charCodeAt(0)))*16777619n)&mask;
 const k=(h+1831565813n)&mask;
 let v=((k^(k>>15n))*(k|1n))&mask;
 v^=(v+(((v^(v>>7n))*(v|61n))&mask))&mask;
 return Number(v^(v>>14n))/2**32;
}
const expected=[];
for(let i=30000000;i<=30000060;i++)if(roll('wish:'+i+'|442s:test')<.25)expected.push(i);
assert.deepEqual(a.rows.filter(x=>x.wish&&x.at>=now).map(x=>Math.floor(x.at/60000)),expected);
console.log('OK',a.rows.length,'offers;',expected.length,'wish triggers');
const t0=performance.now();
PCP.tradeReport72(s,d,now);
const t1=performance.now(),cached=PCP.tradeReport72(s,d,now+60000);
const t2=performance.now(),fresh=PCP.tradeReport72(s,{...d},now+60000);
assert.deepEqual(cached,fresh);
assert(cached.rows.every(x=>cached.compare[x.id].hard));
assert.deepEqual(PCP.tradeReport72({...s,mons:[]},d,now+60000).safe,[]);
console.log('Cold / next minute ms',Math.round(t1-t0),Math.round(t2-t1));
