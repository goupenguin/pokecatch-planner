'use strict';
// Run at project root with the local public 0.6.32 script.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8').replace(/\r/g,'');
const files={};
for(const file of ['game','calc','raid417']){
  const path='chrome/'+file+'.js';
  files[path]=read(path);new vm.Script(files[path],{filename:path});
}
const official=read(process.argv[2]||'dist/public478-app.js');
for(const needle of ['BONUS:[1.03,1.06,1.1,1.15]','if(je.includes(pa.uid)||!se(pa))','a.FriendGifts.level(qe().total(pa.f))','a.FriendGifts?.bonus(fa?nt.total(fa):0)','bot:!0,owner:Wa.name','Places libres : des dresseurs'])assert(official.includes(needle),needle);
const regression=read('tests/daily472.test.cjs').replace('const read=f=>','const read=f=>files["chrome/"+f]??');
new Function('require','__dirname','files',regression)(require,__dirname,files);
const game=files['chrome/game.js'],calc=files['chrome/calc.js'];
const rows=new Function('document',game.slice(game.indexOf('const busyCell620='),game.indexOf('function sameFriend472'))+';return friendRows472')({createElement:()=>({dataset:{},setAttribute(){},remove(){warning=null}})});
const bonus=new Function("borrowedShinyBonus559","client640",calc.slice(calc.indexOf('function dailyGuest505'),calc.indexOf('function engUnitOf'))+';return battleBonus472')(PCC.borrowedShinyBonus559,false);
const sh={bonus:()=>.2};
for(const tag of [{bot:true},{uid:'rl-f-u1-0'},{u:'rl-f-u1-0'},{borrowed:true},{npc:true}]){
  assert.equal(1+bonus({...tag,shiny:true,statMult:1.15},sh),1.1*1.15);
  assert.equal(PCC.auraOf([{l:100},{...tag,l:100,r:5}],true),1);
}
assert.equal(bonus({s:1},sh),.2);
assert(PCC.auraOf([{l:100},{l:100,r:5}],true)>1);
let warning=null,cells=[];
const uid='f:a:one',slot={dataset:{uid},querySelector:()=>({dataset:{id:'130'}})};
const line={append:n=>warning=n,querySelector:q=>q==='b'?{textContent:'1 / 4'}:q.includes('gain')?{textContent:'补位说明'}:warning};
const pk={querySelector:()=>line,querySelectorAll:q=>q.includes('grid')?cells:[slot]};
const card=(uid,tier,locked=false)=>({dataset:{uid},matches:()=>locked,classList:{contains:()=>locked},getAttribute:()=>null,
 closest:q=>q.includes('grid')?{previousElementSibling:{matches:()=>true,querySelector:()=>({textContent:String(tier)})}}:null,
 querySelector:q=>q==='.lvl'?{textContent:'Lv. 88',querySelector:()=>null}:q.includes('img')?{dataset:{id:'10'}}:null});
const target='raid:kanto',snap={seed:{since:1,id:2},eventTeams:{[target]:[uid]}},day='2026-01-01';
const fl=PCP.ugLendSave440({day,copies:{[uid]:{uid,lent:{from:'a',u:'one'},id:130,level:77,rank:3,shiny:true}}});
const get=()=>PCP.lendOffers472(snap,target,fl,rows(pk),[uid],{10:{},130:{}},day);
const other=card('f:ab:two',4);
for(const extra of [[],[card('f:a:x','?')],[card('f:a:x',2,true),card('f:a:y',3,true)]]){
  cells=[other,...extra];
  const out=get();assert.deepEqual(out.map(m=>m.i),[10]);assert.match(warning.textContent,/倍率无法核实/);
  assert(!out.some(m=>m.selected)); // existing friendLane472 rejects missing selected alias before worker creation
}
for(const [tier,mult] of [1,1.03,1.06,1.1,1.15].entries()){
  cells=[other,card('f:a:two',tier,true)];
  const out=get();assert.equal(warning,null);assert.equal(out.length,2);
  const m=out.find(m=>m.selected);
  assert.deepEqual([m.i,m.l,m.r,m.s,m.statMult],[130,77,3,1,mult]);
}
const own=[9,134].map(i=>({u:String(i),i,l:100,r:2,s:0}));
const fn=PCMega417.friends472;
assert.equal(fn({mons:own},6,own,[{...get()[1],statMult:undefined}]),null);
const raw={uid:'rl-f-x-0',id:130,level:77,rank:3,shiny:true,statMult:1.15,bot:true};
const before=PCC.bossWin;let checked=0;
PCC.bossWin=(id,team,...rest)=>{
 const m=team[2];assert.deepEqual([m.i,m.l,m.r,m.s,m.statMult],[130,77,3,true,1.15]);checked++;
 return before(id,team,...rest);
};
try{fn({mons:own,dexShiny:[]},6,own,[],{npcs:[raw]});assert(checked)}finally{PCC.bossWin=before}
console.log('daily505 PASS');
