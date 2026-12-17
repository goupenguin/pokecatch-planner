const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global;require('./core.js');
const code=fs.readFileSync(__dirname+'/game.js','utf8');
const part=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)));
const window={},LIVE={gz:{hound:'黑鲁加石',blaze:'火焰鸡石'}},canTxt=()=>'',stoneCondition=()=>({ok:true}),stoneEta=()=>'';
const S={adv:{chapter:2},trainer:{id:2,since:1}},parsedSave=()=>S;
let RAW0='a',saveRaw='a',saveApplied=1,saveSequence=1,paused=false,pureAFK=false,FSIG='',active;
const row=(tag,n)=>({tag,gems:[tag],kind:'drop',rate:.01,n,dry:n,pred:{left:100-n,g:tag}});
const F={ci:2,list:[row('hound',83),row('a',5),row('b',6),row('blaze',12)]};
window.__pcpStoneTarget=()=>active&&({key:active.tag,x:active});
let paints=0;window.__pcpBarRefresh=()=>paints++;
eval(part('function lines(F,S)','// 速度优先')+part("let farmOwner=",'let RAW0=')+`
farmOwner='[1,2]';
active=F.list[0];window.__pcpFarm=lines(F,S);displayTarget=active;
assert.equal(window.__pcpFarm[0].progress,83);
active=F.list[3];window.__pcpRetargetHUD();
assert.equal(window.__pcpFarm[0].progress,12);
assert.match(window.__pcpFarm[0].txt,/火焰鸡石.*12\\/100/);
active=row('missing',1);window.__pcpRetargetHUD();
assert.equal(window.__pcpFarm[0].progress,undefined);
for(const change of [()=>F.ci++,()=>saveRaw='b',()=>S.trainer.id++,()=>saveSequence++]){
 F.ci=2;saveRaw='a';S.trainer.id=2;saveSequence=1;
 active={...F.list[3]};change();window.__pcpRetargetHUD();assert.deepEqual(window.__pcpFarm,[]);
}
assert.equal(paints,6);`);
assert.match(code,/arPaint\(\);window\.__pcpRetargetHUD\?\.\(\);return 'switched'/);
console.log('MHUD01 OK');
