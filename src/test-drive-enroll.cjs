const assert=require('node:assert/strict'),crypto=require('node:crypto');
require('./drive-auto.js');
const a=globalThis.PCDriveAuto,sha=s=>crypto.createHash('sha256').update(s).digest('hex');
(async()=>{
 const id='a'.repeat(20),salt='b'.repeat(48),mons=Array.from({length:24},(_,i)=>({uid:crypto.randomBytes(10).toString('hex'),caughtAt:1700000000000+i}));
 const cfg={url:'https://script.google.com/macros/s/'+'a'.repeat(40)+'/exec',secret:'a'.repeat(64)};
 const groups=Array.from({length:2},(_,i)=>{
  const g=mons.slice(i*12,i*12+12),iv=crypto.randomBytes(12);
  const k=Buffer.from(sha('pcp-enroll-v1|'+salt+'|'+JSON.stringify([id,...g.map(m=>m.uid)])),'hex');
  const c=crypto.createCipheriv('aes-256-gcm',k,iv),cipher=Buffer.concat([c.update(JSON.stringify(cfg)),c.final(),c.getAuthTag()]);
  return {anchors:g.map(m=>sha('pcp-anchor-v1|'+salt+'|'+m.caughtAt).slice(0,32)),iv:iv.toString('hex'),cipher:cipher.toString('hex')};
 });
 const box={salt,owner:sha('pcp-owner-v1|'+salt+'|'+id),groups};
 assert.deepEqual(await a.enroll(id,{mons},box),cfg);
 assert.deepEqual(await a.enroll(id,{mons:mons.slice(12)},box),cfg);
 assert.equal(await a.enroll('b'.repeat(20),{mons},box),null);
 assert.equal(await a.enroll(id,{mons:mons.map(m=>({...m,uid:'bad'}))},box),null);
 const mz={m:mons.map(m=>[m.uid,0,0,0,0,0,0,{caughtAt:m.caughtAt}])};
 assert.deepEqual(await a.enroll(id,{fmt:2,mz},box),cfg);
 assert.equal(await a.enroll(id,{mons}, {...box,groups:groups.map(g=>({...g,cipher:'00'+g.cipher.slice(2)}))}),null);
 console.log('PASS account-bound encrypted enrollment, two groups, compressed data, wrong account, changed IDs and tampered ciphertext');
})().catch(e=>{console.error(e);process.exitCode=1});
