const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/game.js','utf8');
const ctx={PKEL:null,opening:null,manualBoss20:()=>false,__pcpEconomy110:()=>true,pureAFK:false,paused:false,ASKED:{},SNAP:{mons:[1]},PREF:{bossTip:true}};
for(const [a,b] of [['async function recommend88','async function queuedRaid87'],['  function askPlan(','  // 有宝可梦在培育屋'],['  function legSimAsk','  function legLines'],['  function prefetch(kind,arg)','  function save(kind,v)'],['  async function bossTip(pk)','  function placeTip(pk)']]){
  const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);
  vm.runInNewContext(src.slice(i,j),ctx);
}
(async()=>{
 assert.equal(await ctx.recommend88(1,{}),null);
 assert.equal(ctx.legSimAsk(1,['a']),null);
 assert.equal(ctx.prefetch('bloc',1),false);
 for(const k of ['boss','candy','bloc'])ctx.askPlan({k,key:k,bid:1,type:'fire'});
 await ctx.bossTip({});
 assert.deepEqual(ctx.ASKED,{});
 console.log('PASS night battle planning gates');
})().catch(e=>{console.error(e);process.exitCode=1});
