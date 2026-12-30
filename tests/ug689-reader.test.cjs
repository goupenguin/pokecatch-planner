'use strict';
// Compare exactly the fast native-receipt reader and an independent full parse.
// Only synthetic rosters are used. Neither browser storage nor a live save is read.
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync('chrome/game.js','utf8');
const start=src.indexOf('let readSwitch689='),end=src.indexOf('function arReadSave(',start);
const reader=src.indexOf('function receiptReader712('),last=src.indexOf('\n}',reader);
assert(start>0&&end>start&&reader>0&&last>reader);
function edit(raw=null,plain=false){
  const ctx=Function('fullSaveRaw566','fullSaveObj566','fullSavePlain689',
    src.slice(reader,last+2)+'\n'+src.slice(start,end)+';return {beginSwitchRead689,get:()=>readSwitch689}')(raw,raw&&JSON.parse(raw),plain);
  const ac=new AbortController();
  ctx.beginSwitchRead689(ac.signal);
  return {parse:ctx.get(),finish:()=>{ac.abort();assert.equal(ctx.get(),null)}};
}
let comparisons=0,reused=0;
for(const pack of [false,true]){
  const key=pack?'mz':'mons';
  const list=Array.from({length:1544},(_,i)=>({uid:'ex'+i,id:i%711+1,level:91,xp:i,rank:3,shiny:i%2===0}));
  const box=pack?{r:['kanto'],w:['box'],m:list.map(m=>[m.uid,m.id,m.level,m.xp,0,0,null,{rank:m.rank,shiny:m.shiny}])}:list;
  const base={trainer:{id:89,since:3},[key]:box,fmt:pack?2:1,team:['ex0'],eventTeams:{bloc:['ex1']},adv:{chapter:83},
    under:{slots:[]},fl:{day:'test',used:{a:0}}};
  const original=JSON.stringify(base);
  function check(parse,raw){
    const got=parse(raw);
    assert.deepEqual(got,JSON.parse(raw));
    comparisons++;return got;
  }
  const e=edit(original,!pack),first=check(e.parse,original);
  assert.equal(first,e.parse(original));
  for(let i=0;i<14;i++){
    const s={...base,team:['ex'+i],eventTeams:{bloc:['ex'+(i+1)]},fl:{...base.fl,used:{a:i%3}}};
    if(i%2)s.adv={battle:{kind:'wild',enemies:[{shiny:true}]}};
    if(i%3===0)s.under={slots:[{bay:0,mons:[{uid:'ex89'}]}]};
    const raw=JSON.stringify({frame:'x'.repeat(i),...s});
    const actual=check(e.parse,raw);
    assert.equal(actual[key],first[key]);reused++;
  }
  assert.throws(()=>e.parse(original.slice(0,-1)),SyntaxError);
  e.finish();
  for(const change of [
    s=>{s.trainer.id++},s=>{s.trainer.since++},
    s=>{if(pack)s.mz.m[1543][2]--;else s.mons[1543].level--},
    s=>{if(pack)s.mz.r[0]='johto';else s.mons[31].shiny=true},
    s=>{if(pack)s.mz.m.splice(700,1);else s.mons.splice(700,1)},
    s=>{s.adv.note='@pcp-switch-box'},
    s=>{s.team=['ex7'];s.unknown={nested:'@pcp-switch-box'}}
  ]){
    const edit1=edit(),copy=structuredClone(base);
    const prior=check(edit1.parse,original);change(copy);
    const actual=check(edit1.parse,JSON.stringify(copy));
    assert.notEqual(actual[key],prior[key]);edit1.finish();
  }
  for(const raw of [
    JSON.stringify({nested:base,...base,[key]:[]}),
    JSON.stringify({nested:base,...base,[key]:'@pcp-switch-box'}),
    original.replace('"ex0"','"\\u0065x0"'),
    original.slice(0,-1)+',"'+key+'":[]}',
    original.slice(0,-1)+',"'+key+'":"@pcp-switch-box"}',
    original.slice(0,-1)+',"'+key+'":"\\u0040pcp-switch-box"}',
    JSON.stringify({...base,fmt:2,mz:{m:[],r:[],w:[]}}),
    JSON.stringify({...base,fmt:1,mons:list.slice(0,3)}),
    JSON.stringify({team:['ex31'],trainer:{id:89,since:3}})
  ]){
    const a=edit();check(a.parse,original);check(a.parse,raw);a.finish();
  }
}
console.log('PASS',comparisons,'full parse comparisons,',reused,'reused ordinary and packed boxes');
