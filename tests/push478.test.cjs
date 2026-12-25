'use strict';
// Run with node --expose-internals tests/push478.test.cjs (Node 24).
// Parse only the pusher. Never initialize the game or read player data.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
if (!process.execArgv.includes('--expose-internals')) {
  require('node:child_process').execFileSync(process.execPath,['--expose-internals',__filename],{stdio:'inherit'});
  process.exit(0);
}
const acorn = require('internal/deps/acorn/acorn/dist/acorn');
function load(file, version) {
  const js = fs.readFileSync(file,'utf8');
  assert(js.includes('v'+version));
  const start = js.indexOf('function(t){const r={W:272,D:254');
  const end = js.indexOf('(typeof a<"u"?a:globalThis)',start);
  assert(start>0 && end>start && end-start<14000);
  const physics = js.slice(start,end);
  const first = js.lastIndexOf('const ',js.indexOf('=a.CoinPusher,',end));
  const last = js.lastIndexOf('function ',js.indexOf('<div class="sh-item sh-prize">',first));
  assert(first>end && last-first>26000 && last-first<28000);
  const ui = js.slice(first,last);
  const ref = new Function('const env={};('+physics+')(env);return env.CoinPusher')();
  return {physics:'('+physics+')',ui,ref};
}
const old = load(path.join(process.env.PCP_OFFICIAL||'dist/official453','game440.js'),'0.6.313');
const now = load(process.env.PCP_PUBLIC_APP||'dist/public478-app.js','0.6.32');
function canonical(source) {
  const names = new Map();
  const tree = acorn.parse(source,{ecmaVersion:'latest'});
  return JSON.stringify(tree,function(key,v){
    if(key==='start'||key==='end'||key==='shorthand')return;
    if(v?.type==='Identifier' && !((key==='property'||key==='key')&&!this.computed)){
      if(!names.has(v.name))names.set(v.name,names.size);
      return '@'+names.get(v.name);
    }
    return v;
  });
}
for(const key of ['physics','ui']){
  const x=canonical(old[key]), y=canonical(now[key]);
  let i=0;
  while(i<x.length && x[i]===y[i])i++;
  assert(i===x.length && i===y.length,key+' AST differs at '+i);
  console.log(key,'normalized AST equal',old[key].length,now[key].length);
}
const {ui,ref}=now;
assert.deepEqual(old.ref.DEF,ref.DEF);
assert(ui.includes('Pi="alakazite"') && ui.includes('li=3300,_r=1400'));
assert(ui.includes('else if(!Vo()&&!Qi()&&!ei)') && ui.includes('vt.mc>=li&&(vt.mc=0'));
assert(ui.includes('V.coinIn(P.jetons),Vt.won+=P.jetons,ps.won=(ps.won||0)+P.jetons'));
const found = ui.match(/Vo=(\(\)=>!!a\.Mega.*?),li=/)[1];
const award = ui.match(/const Ms=Pi,gn=a\.Mega,wn=.*?gn\?\.give\(Ms,wn\);/)[0];
const settle = new Function('a','Math','const Pi="alakazite",Vo='+found+';'+award+'return Vo()');
for(const mask of [0,1,2,3])for(const roll of [.0999,.1]){
  let got;
  const Mega={found:(k,s)=>!!(mask&(s?2:1)),give:(k,s)=>{got=[k,s]}};
  assert.equal(settle({Mega},{random:()=>roll}),mask===3);
  assert.deepEqual(got,['alakazite',mask===0?roll<.1:mask===1]);
}
const itemFn=ui.slice(ui.indexOf('function El('),ui.indexOf('const nl='));
// The two public 0.6.32 builds changed the local binding of the evolution list.
const [,name,items]=ui.match(/Pi="alakazite",(\w+)=(\["kings-rock",.*?\])/);
const evo=JSON.parse(items);
assert(itemFn.includes('item:'+name+'['));
const pick=new Function('V','De','Ae',name,itemFn+'return El(7)');
for(const [roll,expected] of [[.2,{item:'gem',g:'normal.3'}],[.7,{item:'fire-stone'}],[.95,{item:'kings-rock'}]]){
  assert.deepEqual(pick({fixedRoll:(k,n,i)=>{assert.equal(k,'pushsky');assert.equal(n,7);return [roll,.999,0,0][i]}},ref,()=>['fire-stone'],evo),expected);
}
console.log('8 ownership/roll cases, 3 item categories passed');
function outcome(api,x,item,y=260){
  const st=api.create({FILL:0},1);
  st.coins.push({x,y,k:item?'it':'c',r:item?st.P.IR:st.P.R,item,z:0});
  api.step(st);
  assert.equal(st.out.length,1);
  return st.out[0];
}
for(const x of [12,64,136,208,260,-12,284])for(const item of [undefined,'gem','fire-stone','kings-rock','mega']){
  const hole=x<0||x>272, win=x===64||x===208;
  const args=[x,item,hole?110:260];
  const result=outcome(ref,...args);
  assert.deepEqual(result,outcome(old.ref,...args));
  if(!win&&item==='mega')assert.equal(result.tp,true);
  else {
    assert.equal(result.jetons,win&&!item?10:0);
    assert.equal(result.item,item);
    if(hole)assert.equal(result.kind,'hole');
    else if(!win)assert.equal(result.lost,true);
    else assert.equal(result.bin,x===64?1:3);
  }
}
console.log('35 bin/side/teleport cases passed');
function replay(api,seed){
  const st=api.create({},seed),events=[];
  for(let shot=1;shot<=100;shot++){
    const p=api.drop(st,[64,136,208][shot%3]);
    events.push(p);
    for(let i=0;i<46;i++)api.step(st);
    if(shot%10===0)events.push(api.pack(st));
  }
  return {events,out:st.out,board:api.pack(st)};
}
for(const seed of [1,2,3]){
  const r=replay(ref,seed);
  assert.deepEqual(r,replay(old.ref,seed));
  console.log({seed,shots:100,sky:r.events.filter(p=>p.sky).length,out:r.out.length,jetons:r.out.reduce((n,o)=>n+(o.jetons||0),0)});
}
