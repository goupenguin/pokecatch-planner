'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const file=fs.readFileSync(__dirname+'/game.js','utf8');
function part(a,b){const i=file.indexOf(a),j=file.indexOf(b,i+1);assert(i>=0&&j>i);return file.slice(i,j)}
const code=part('window.__pcpWildHandoff=','window.__pcpWildLockStats=')+
 part('function slotsFree182()', 'casinoBatch164=s=>')+
 part('globalThis.__pcpCasinoHold164=', 'const pilotKey7=')+
 part('async function wlClickMapChapter(', 'async function selectChapter108(')+
 part('function gap83(', 'function routes87(');
(async()=>{
for(const action of ['switch','restart']){
 let wait=10,rawReads=0,native=false;
 const root={dataset:{tab:'slots'},classList:{contains:()=>true},querySelector:()=>native};
 const ctx={wildLock:{uid:'q'},wildLockRec:{status:'free',action:'none'},wildNav:false,hunt:null,huntBusy:false,
 wildPending84:false,saveSnapshot:{rst:{}},saveObject:{},saveRaw:'{}',saveApplied:1,saveSequence:1,
 rawSave(){rawReads++;return '{}'},WL_MARGIN:6,wlFindCh:()=>({}),wlHandoffSig:'',PCP:{wildPhaseAt:()=>1,wildLockGuide:()=>({state:'wait',wait})},
 wildFresh(){ctx.rawSave();return true},dead:()=>false,paused:false,stoneBusy106:()=>false,candyOwns166:()=>false,conflict103:()=>false,travelling:false,pureAFK:false,
 AUTO:{},pilot7:null,document:{getElementById:()=>root},selectChapter108:async(ci,r,k,valid)=>({ok:valid()&&valid('final')})};
 ctx.window=ctx;vm.runInNewContext(code,ctx);
 assert(ctx.manualSafe166());assert.equal(rawReads,1);assert(ctx.gap83({},true));assert(!ctx.gap83({}));
 wait=6;assert(!ctx.manualSafe166());assert(!ctx.gap83({},true));
 wait=11;ctx.wildLockRec.status='drift_pause';assert(!ctx.manualSafe166());
 ctx.wildLockRec={status:'takeover',action};assert(!ctx.manualSafe166());
 assert(ctx.__pcpCasinoHold164());assert(!ctx.__pcpCasinoHold164('wild'));
 assert(!(await ctx.wlClickMapChapter(3,'kanto',action,()=>true)).ok);
 ctx.wildNav=true;ctx.AUTO.who='wild';
 assert((await ctx.wlClickMapChapter(3,'kanto',action,()=>true)).ok);
 assert(!(await ctx.wlClickMapChapter(3,'kanto',action,()=>false)).ok);
 native=true;assert(ctx.__pcpCasinoHold164('wild'));
 native=false;root.dataset.tab='pachi';assert(ctx.__pcpCasinoHold164('wild'));
 console.log('PASS slots +',action,'free, six encounters, drift, navigation, stale guard and native controls');
}
})().catch(e=>{console.error(e);process.exitCode=1})
