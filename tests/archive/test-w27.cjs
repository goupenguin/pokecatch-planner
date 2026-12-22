const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
global.self=global;require('./core.js');
const W=require('./data/wild.json'),G=fs.readFileSync(__dirname+'/game.js','utf8'),A=fs.readFileSync(__dirname+'/app.js','utf8');
const snap={seed:{since:1,id:2},wildN:100,rst:{battleKind:'trainer'}};
const ctx={window:{},PCP,wildPace:null,hunt:null,wildData:W,wildLockQueue:{items:[{at:632,id:127}]},wildLock:{at:208,id:677,seed:'1:2'},wildLockRec:{status:'free',left:109,wait:103,hudText:'还差 109 只',hudSub:''},saveSnapshot:snap,wildNm:String};
vm.runInNewContext(G.slice(G.indexOf('window.__pcpWildLockHud='),G.indexOf('window.__pcpWildLockNoticeHud=')),ctx);
const read=ctx.window.__pcpWildLockHud;
assert.match(read().txt,/109/);assert.match(read().sub,/训练家战不计/);assert.match(read().following.label,/533/);
snap.rst.battleKind='wild';snap.wildN++;
assert.match(read().txt,/108/);assert.match(read().following.label,/532/);assert.equal(ctx.wildLockRec.left,109);
snap.wildN--;assert.match(read().txt,/109/);
snap.wildN=210;assert.doesNotMatch(read().txt,/还差 -/);
const book=vm.runInNewContext(A.slice(A.indexOf('function snipeBook('),A.indexOf('// Only planner previews'))+';snipeBook',{esc:String,nm:String});
assert.match(book({mons:[{s:1,i:261,wk:99}]},[]),/预约记录外.*261.*#99/);
assert.doesNotMatch(book({mons:[{s:1,i:261,wk:99,o:1}]},[]),/预约记录外/);
let found=0;
for(let k=0;k<48;k++){
 const R=PCP.mkRoll(W.key,1700000000000,'w27-'+k);
 const r=PCP.predictWildRegions(R,100,W,{regs:['hoenn'],unlocked:101,phase:'night',enterAt:1797435300000,wxOf:()=>'storm'})[0];
 if(r.maps.some(x=>x.id===261&&PCP.wildFilterMatch(x,'miss')))found++;
}
assert(found>0);console.log('PASS W27, Poochyena present in',found,'of 48 synthetic forecasts');
