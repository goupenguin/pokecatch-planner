'use strict';
const assert=require('node:assert/strict'),{schedule221,climate221}=require('./market221'),species=require('./data/species.json'),market=require('./data/market221.json');
const now=Date.parse('2026-12-20T11:24:01.123Z');
const sample={trainer:{id:27,since:123},adv:{unlocked:101},mons:[],dex:{},team:[],tradeWish:[{id:66603,shiny:true},{id:47905,shiny:false},{id:25,shiny:true},{id:1,shiny:false}]};
const before=JSON.stringify(sample),simulate=(s,minutes)=>schedule221(s,species,market,now,minutes);
const result=simulate(sample);
assert.equal(result.rows.length,8295);
assert.deepEqual(result.hours.map(x=>x.level),[1,2,3,1]);
assert.equal(climate221(Date.UTC(2026,11,19,15)/3600000),3);
assert(result.rows.every((x,i)=>x.at>=now&&x.at<result.until&&x.end>x.at&&(!i||x.at>=result.rows[i-1].at)));
assert(result.rows.some(x=>x.wish));assert(result.rows.some(x=>x.shiny&&!x.id));
for(const tier of [0,1,2])for(const shiny of [true,false])assert(result.rows.some(x=>x.tier===tier&&x.shiny===shiny));
assert.deepEqual(simulate(sample,5).rows,result.rows.filter(x=>x.at<now+300000));
assert.notDeepEqual(simulate({...sample,trainer:{id:28}},5).rows,simulate(sample,5).rows);
assert.throws(()=>simulate({...sample,link:{side:'from'}}),/跨区/);
assert.throws(()=>simulate({...sample,trainer:{}}),/同步/);
global.self=global;require('./core');
const s=PCP.slim({...sample,casino:{n:{mys:45},push:{k:12}}});
const prizes=tab=>PCP.prizePreview221(s,tab);
assert.equal(prizes('pachi').length,12);assert.equal(prizes('push').length,8);
assert.equal(prizes('pachi')[0].seq,45);assert.equal(prizes('push')[0].k,12);
for(const tab of ['push','pachi']){
 const c=structuredClone(s);c.casino.mys++;c.casino.push.k++;
 assert.deepEqual(prizes(tab).slice(1),PCP.prizePreview221(c,tab).slice(0,-1));
 assert.deepEqual(PCP.prizePreview221({...s,seed:null},tab),[]);
 assert.deepEqual(PCP.prizePreview221({...s,linkSide:'from'},tab),[]);
}
assert.equal(JSON.stringify(sample),before);
console.log('PASS 3h NPC board, filters, mystery, account, linked view, hourly mood and prize cursors');
