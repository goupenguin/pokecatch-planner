const fs=require('fs'),assert=require('assert/strict');
global.self=global.window=global;
for(const k of ['core','calc','compute','bloc','cf'])require('./'+k+'.js');
const js=fs.readFileSync(__dirname+'/bg.js','utf8'),BG_REV=0,BG_PAUSED=false,bgActive=async()=>true;
const B={runtime:{getURL:x=>x,getManifest:()=>require('./manifest.json')}};
const fetch=async name=>({ok:true,json:async()=>require('./'+name)});
const plan=eval('(()=>{'+js.slice(js.indexOf('let CALCD='),js.indexOf('\n',js.indexOf('CALCD=D;return D}',js.indexOf('let CALCD='))))+'\n'+js.slice(js.indexOf('async function bossPlan('),js.indexOf('try{B.runtime.onMessage.addListener',js.indexOf('async function bossPlan(')))+';return bossPlan})()');
const snap=PCP.slim({trainer:{id:45,since:123},adv:{chapter:52},dex:{717:true},mons:[609,644,248,462,464,25,558,483,310,150].map((id,i)=>({uid:i+1,id,level:100,rank:5})),elite:{}},{device:'Android'});
const msg={picker36:snap,bid:717,elite:true,available88:true,size:6,owner:PCP.ugOwner(snap)};
(async()=>{
 const r=await plan(msg,{deadline:Date.now()+13000});
 console.log(r);assert.equal(r.ok,1);assert.equal(new Set(r.team).size,6);
 assert.equal((await plan({...msg,picker36:{...snap,mons:snap.mons.slice(0,5)}},{})).err,'roster');
})().catch(e=>{console.error(e);process.exitCode=1});
