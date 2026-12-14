// Compare each accelerated counter with the original full string hash.
const assert=require('node:assert/strict');
global.self=global;
require('./core.js');
const K=require('./data/wild.json').key;
const roll=PCP.mkRoll(K,12345,'bench');
function ref(tag,n,i=0){
  let a=1779033703^(K[0]<<16|K[1]),b=3144134277^(K[2]<<16|K[3]);
  const str=`12345:bench|${tag}|${n}|${i}`;
  for(let j=0;j<str.length;j++){
    const c=str.charCodeAt(j);
    a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);
  }
  a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);
  b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);
  return (4294967296*(2097151&b)+(a>>>0))/9007199254740992;
}
for(let n=0;n<1000000;n++)assert.equal(roll('wild',n,n%10),ref('wild',n,n%10));
for(const n of [1,0,999,1000,1e9,2147483647,2147483648,-1,2.1,'016','雨天',null,0]){
  for(const slot of [0,1,5,10,-1,'a',undefined])assert.equal(roll('spot',n,slot),ref('spot',n,slot));
}
for(const rate of [1/2048,1/1024,1/512]){
  assert.deepEqual(PCP.predictWildShinies(roll,233947,rate,20),PCP.predictWildShinies(ref,233947,rate,20));
}
for(const mega of [{g:{},s:{}},{g:{a:1},s:{}},{g:{a:1},s:{a:1}}]){
  for(const fast of [false,true]){
    assert.deepEqual(PCP.predictRaid(roll,'a',41,.01,.02,mega,fast),PCP.predictRaid(ref,'a',41,.01,.02,mega,fast));
  }
  assert.deepEqual(PCP.predictSpot(roll,'a',.01,99,mega,.1),PCP.predictSpot(ref,'a',.01,99,mega,.1));
}
console.log('PASS 1M exact rolls, decimal boundaries, stream changes, wild, raid and spot results');
