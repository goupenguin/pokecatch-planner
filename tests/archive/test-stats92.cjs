const s=require('fs').readFileSync('src/game.js','utf8'),a=require('node:assert/strict')
const localStorage={getItem:()=>null,setItem(){}},window={}
const [note,lines]=new Function('localStorage','window',s.slice(s.indexOf('  let LEG={}'),s.indexOf('  function lines(F,S)'))+';return [legNote,legLines]')(localStorage,window)
const Z={id:382,foe:73821,elite:5,chroma:2,tries:1}
const S={adv:{zone:Z},trainer:{id:9},stats:{battles:0,wins:0},cxTries:{382:{tries:0}},road:[1,2,3,4,5,6]}
function start(){
 const uid=++S.stats.battles
 S.adv.battle={zone:382,enemies:[{id:73821,uid}]}
 note(S);note(S)
 return lines(null,S,S.adv.battle)[1].txt
}
function finish(win,ball=win){
 if(win)S.stats.wins++
 if(ball)S.cxTries[382].tries++
 S.adv.battle=null;note(S);Z.tries++;note(S)
}
a.match(start(),/暂无已结算场次/)
for(let i=0;i<8;i++){finish(i<5);var line=start()}
console.log(line);a.match(line,/已结算 8 场 · 5 胜 3 负 · 62.5% · 进行中 1 场/)
finish(false);a.match(start(),/9 场 · 5 胜 4 负 · 55.6%/)
finish(true,false);a.match(start(),/10 场 · 6 胜 4 负 · 60% .*投球 5 次/)
finish(true);S.road[1]=7;a.match(start(),/暂无已结算场次/)
S.stats.wins++;Z.tries++;a.match(start(),/1 场 · 1 胜 0 负/)
S.stats.battles++;Z.tries+=2;a.match(start(),/1 场 · 1 胜 0 负/)
console.log('PASS')
