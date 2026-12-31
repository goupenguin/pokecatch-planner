'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
global.self=global;
for(const f of ['core','calc','bloc','cf','graduation403'])require('../chrome/'+f+'.js');
const D={};
for(const n of ['species','bloc','evo','moves','live','taste','xp','shortlist403','whole403','boss','ug','wild','obtainable'])D[n]=require('../chrome/data/'+n+'.json');
const {PCC:C,PCB:B,PCF:F,PCGraduate:G}=global,W=D.whole403;
C.setData(D);B.set(D.bloc);B.setMoves(D.moves);F.set(D.bloc,D.moves,D.species,D.evo);
const ids=Object.keys(D.species.sp).map(Number),open=new Set([...D.obtainable.ids,49317,73801,73821,73831]);
const shiny=i=>i!==90125&&i!==493&&!(i>=49301&&i<=49317);
const keys=a=>a.flatMap(i=>open.has(i)?[i+':0',...(shiny(i)?[i+':1']:[])]:[]).sort();
assert.equal(ids.length,910);
for(const i of ids){
 assert(W.mons[i]?.where&&D.bloc.sp[i]&&D.moves.learn[i]&&F.supports140({i}));
 for(const s of [0,1])assert.equal(G.open408({i,s},W),open.has(i)&&(!s||shiny(i)),i+':'+s);
}
const sizes=[711,71101,71102,71103],route=D.wild.ch.find(c=>c.label.includes('卡洛斯第9章')).routes.find(r=>r.nm==='Route 16');
for(const [j,i] of sizes.entries()){
 const pre=j?71000+j:710;
 assert(W.mons[i].src.endsWith(String(pre)));
 for(const [phase,k] of Object.entries(route.cb))assert.equal(route.pools[k].some(a=>a[0]===pre&&a[1]>0),phase.startsWith('night|'));
}
assert.equal(D.evo.from[711][0].item,'link-cable');
const mon=(i,s,u,l=72,r=3)=>({i,s,u,l,r,w:'box'});
const mons=[mon(711,0,'medium'),mon(71101,1,'small'),mon(71102,0,'f:loan'),mon(71103,1,'busy'),mon(711,0,'low',60,2)];
const own=G.owned({mons},m=>m.u!=='busy');
for(const i of sizes)for(const s of [0,1]){
 const x=G.brief(G.describe(G.target({i,s},'atk'),own,W));
 assert.equal(x.now?.u,({'711:0':'medium','71101:1':'small','71103:1':'busy'})[x.key]);
 assert.equal(x.can,!!x.now&&x.now.u!=='busy');
}
console.log('open',open.size,keys(ids).length,'shortlist metadata',D.shortlist403.count);
for(const kind of ['bloc','candy']){
 const seen=new Set(),lists=D.shortlist403[kind];
 assert.deepEqual(Object.keys(lists).sort(),(kind==='bloc'?Object.keys(D.bloc.bosses):[...F.TYPES]).sort());
 for(const [arg,entries] of Object.entries(lists)){
  const valid=kind==='bloc'?m=>!!D.bloc.sp[m.i]&&!!D.moves.learn[m.i]:F.supports140;
  const pool=G.collect(entries,W,valid),raw=[...new Set(entries.map(x=>x[0]))];
  assert(raw.every(i=>ids.includes(i)));
  assert.deepEqual(pool.map(G.key).sort(),keys(raw));
  for(const m of G.collect(entries,W,valid,true))assert.equal(!!m.future,!open.has(m.i)||!!m.s&&!shiny(m.i));
  const snap={mons:[],dexShiny:[],dexCaught:[],items:{},story:{},eventTeams:{}};
  const res=G[kind]({kind,arg,boss:+arg,left:0,used:0,taste:'atk',day:'2026-12-25',snap},D);
  const team=res.reference.team;
  for(const m of team){
   const x=res.sources.find(x=>x.key===G.key(m));
   assert(pool.some(a=>G.key(a)===G.key(m))&&x?.where&&!x.now&&!x.future&&m.l===100&&m.r===5);
  }
  for(const m of pool)seen.add(m.i);
  console.log([arg,kind==='bloc'?D.bloc.bosses[arg].t.join('/'):'-',raw.length,new Set(pool.map(m=>m.i)).size,pool.length,team.length,raw.filter(i=>!open.has(i)).join(',')||'-',sizes.filter(i=>raw.includes(i)).join(',')||'-',team.filter(m=>sizes.includes(m.i)).map(G.key).join(',')||'-'].join(' | '));
  if(process.argv.includes('--ids'))console.log('outside', [...open].filter(i=>!raw.includes(i)).join(','));
 }
 console.log('special omissions', [...open].filter(i=>i>=90000&&!seen.has(i)));console.log(kind,'union',seen.size,'missing pumpkins',sizes.filter(i=>!seen.has(i)));
}
// Exercise the production disclosure function in memory with minimal DOM nodes.
const source=fs.readFileSync(require.resolve('../chrome/grad-view403.js'),'utf8');
const compare=new Function('document',source.slice(source.indexOf('const fmt='),source.indexOf('function button('))+source.slice(source.indexOf('function compare446('),source.indexOf('function screen('))+'return compare446;');
const nodes=[],createElement=()=>{const n={style:{},dataset:{},childElementCount:0,append(){this.childElementCount++},addEventListener(k,f){this.toggle=f}};nodes.push(n);return n};
compare({createElement})(createElement(),{reference:{team:[mons[0]]},sources:[]},{team:[]},{snap:{mons}},m=>String(m.i),true);
nodes.find(n=>'dex446' in n.dataset).toggle();
const sizesPanel=nodes.find(n=>'sizes446' in n.dataset);sizesPanel.open=true;sizesPanel.toggle();
const line=nodes.find(n=>n.textContent?.startsWith('大尺寸 ·')).textContent;
console.log(line);
assert.equal(line.includes('72 级'),false,'borrowed large form shown as owned');
