'use strict';
// Offline before/after benchmark. Optional arguments: candidate and baseline
// extension directories. Without a baseline, use the previous exhaustive loop.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
global.self=global;
const dir=process.argv[2]?path.resolve(process.argv[2]):__dirname;
require(dir+'/core.js');
const weather=require(dir+'/data/wx.json');
const get=folder=>fs.readFileSync(path.join(folder,'game.js'),'utf8');
const read=get(dir),start='  const windows107=new Map();',end='  window.__pcpStoneCondition=stoneCondition;';
assert(read.includes(start)&&read.includes(end));
const candidate=read.slice(read.indexOf(start),read.indexOf(end));
let baseline;
if(process.argv[3]){
  const original=get(process.argv[3]);
  baseline=original.slice(original.indexOf('  function stoneCondition('),original.indexOf(end));
  assert(!baseline.includes('windows107'));
}else{
  baseline=candidate.slice(0,candidate.indexOf('    // The live check'))+
    'for(let t=Math.floor(now/3600000)*3600000+3600000;t<now+691200000;t+=3600000)if(match(t)===true){next=t;break}\n'+
    candidate.slice(candidate.indexOf('    const bj='));
}
const H=3600000,epoch=Date.UTC(2026,11,15,14);
function build(code,wx=weather){
  const env={window:{__pcpWX:wx},save:{},calls:0,sky:PCP.stoneSky};
  const proxy={stoneSky(...args){env.calls++;return env.sky(...args)}};
  env.proxy=proxy;
  env.test=Function('window','PCP','saveSnapshot',code+'\nreturn stoneCondition;')(env.window,proxy,env.save);
  return env;
}
const combos=[
  [0,'Route 1','rain'],[0,'Route 1','gale'],[1,'Pont Pépite','rain'],
  [38,'Sommet du Mont Mémoria','fog'],[34,'Route 112','sun'],[31,'Route 104','rain'],
  [52,'Jardin Trophée','night'],[88,'Route 10','night'],[17,'Parc Naturel','day'],
  [999,'Unknown','fog']
];
let checks=0;
function check(pair,[ci,name,when],t){
  const x={idx:[0],when},f={ci,nodeNames:[name]};
  assert.deepEqual(pair[1].test(x,f,t),pair[0].test(x,f,t),[ci,name,when,t].join(' '));
  checks++;
}
const pair=[build(baseline),build(candidate)];
for(let h=-15;h<=17;h++)for(const spec of combos)for(const ms of [0,1,250,1100,3599999]){
  check(pair,spec,epoch+h*H+ms);
}
// Roaming overrides can change and expire in the middle of an hour.
for(const env of pair)env.save.roam={at:{245:{ch:0,until:epoch+30000}},caught:[]};
for(const t of [1,29999,30000,30001])check(pair,combos[0],epoch+t);
for(const env of pair)env.save.roam.at[245].until=epoch+8*H;
check(pair,combos[0],epoch+40000);
for(const env of pair)env.save.roam.caught.push(245);
check(pair,combos[0],epoch+45000);
// Unknown conditions, weather resource replacement and strict end cutoff.
const fallback=[build(baseline,null),build(candidate,null)];
for(const env of fallback){
  env.proxy.stoneSky=()=>null;
  env.window.__pcpWX={t0:'2026-12-15 22:00',ch:{0:{nodes:{'Route 1':{eff:Array(193).fill('clear')}}}}};
  env.window.__pcpWX.ch[0].nodes['Route 1'].eff[192]='rain';
}
for(const t of [0,1,2,0,3])check(fallback,combos[0],epoch+t);
for(const env of fallback){
  const table=structuredClone(env.window.__pcpWX);
  table.ch[0].nodes['Route 1'].eff[1]='rain';
  env.window.__pcpWX=table;
}
check(fallback,combos[0],epoch+15);
for(const env of fallback)env.window.__pcpWX.ch[0].nodes['Route 1'].eff[1]='clear';
check(fallback,combos[0],epoch+16);
function bench(code){
  const env=build(code);
  const inputs=combos.slice(0,6).map(([ci,name,when])=>[{idx:[0],when},{ci,nodeNames:[name]}]);
  const rounds=1000;
  let rejected=0;
  const start=performance.now();
  for(let i=0;i<rounds;i++)for(const [x,f] of inputs)if(!env.test(x,f,epoch+500+i*3300).ok)rejected++;
  return {ms:+(performance.now()-start).toFixed(2),calls:env.calls,checks:rounds*inputs.length,rejected};
}
bench(candidate);bench(baseline);
const before=[],after=[];
for(let i=0;i<5;i++){
  if(i%2){after.push(bench(candidate));before.push(bench(baseline))}
  else {before.push(bench(baseline));after.push(bench(candidate))}
}
const median=a=>a.sort((a,b)=>a.ms-b.ms)[2],a=median(before),b=median(after);
assert.equal(a.rejected,b.rejected);
assert(b.calls>=b.checks&&b.calls<a.calls);
console.log(JSON.stringify({checks,baseline:a,candidate:b}));
