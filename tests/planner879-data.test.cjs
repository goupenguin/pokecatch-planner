'use strict';
// Public, bundled coefficients only. Nothing from extension storage is needed.
const {readFileSync}=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {packedTables765}=require('../scripts/classic-build.cjs');
const raw=f=>readFileSync('chrome/'+f,'utf8');
const bloc='data/bloc.json',boss='data/boss.json',files=new Map([boss,bloc,'data/ug.json'].map(f=>[f,raw(f)]));
const tables=packedTables765(files).extensions,packed=tables[boss],source=JSON.parse(raw(boss));
const env=vm.createContext({console,atob,btoa,performance,TextEncoder,TextDecoder});env.self=env;
for(const f of ['core','combat-core569','calc','compute'])vm.runInContext(raw(f+'.js'),env,{filename:f+'.js'});
const C=env.PCC,J=env.PCJ,keys=Object.keys(source.cand);
const data=Object.fromEntries(['moves','bloc','species'].map(k=>[k,JSON.parse(raw('data/'+k+'.json'))]));
data.boss=JSON.parse(packed);
C.validateCombat(data);J.setData(data);C.setData(data);
const table=data.boss.cand;
const expanded=()=>Object.values(Object.getOwnPropertyDescriptors(table)).filter(x=>'value'in x).length;
assert.deepEqual(Object.keys(table),keys);
assert.equal(expanded(),0,'boot must validate every coefficient without materializing row arrays');
const id=keys[25],row=table[id];
assert.equal(table[id],row);
assert.equal(expanded(),1);
assert.deepEqual(structuredClone(row),source.cand[id]);
assert.deepEqual(structuredClone(data.boss),source);
assert.equal(JSON.stringify(data.boss),JSON.stringify(source));
assert.equal(expanded(),keys.length);
C.setData(data);assert.equal(table,data.boss.cand);
const fresh=JSON.parse(packed);
C.setData({boss:fresh});
fresh.cand[id]=row;
assert.equal(fresh.cand[id],row);
assert.equal(Object.getOwnPropertyDescriptor(fresh.cand,id).writable,true);
const good=JSON.parse(packed).cand;
for(const patch of [
  {d:good.d.slice(0,-1)+'\\'}, {ids:[...good.ids.slice(0,-1),good.ids[0]]},
  {ids:['__proto__',...good.ids.slice(1)]}, {ex:good.ex.slice(1)}, {ex:[...good.ex,8280]},
  {ex:[...good.ex.slice(0,-1),-1]}, {planes765:4}, {d:good.d.slice(0,-1)}
]){
  const cand={...good,...patch},bad={boss:{bosses:source.bosses,cand}};
  assert.throws(()=>C.setData(bad),/首领数据损坏/);
  assert.equal(bad.boss.cand,cand);
  assert.equal(fresh.cand[id],row);
}
const old=source.cand;
C.setData({boss:source});
assert.equal(old,source.cand);
console.log('PASS',keys.length,'rows',source.bosses.length*keys.length*2,'values, plain JSON, override, clone and malformed payloads');

vm.runInContext(raw('bloc.js'),env,{filename:'bloc.js'});
const B=env.PCB,base=JSON.parse(raw(bloc)),compressed=JSON.parse(tables[bloc]);
assert.equal(compressed.bestRefs879,1);
assert.ok(tables[bloc].length<raw(bloc).length);
const unique=Object.values(compressed.best).flat().filter(Array.isArray).length;
const team=[1,6,9,25,94,130,149,248,445,70031].map((i,n)=>({i,u:n+1,s:n%2,l:9+n*10,r:n%6,...(n===1?{b:['scratch']}:null)}));
function runs(input){
  B.set(input);B.setMoves(data.moves);
  const out=[];
  for(const client640 of [false,true]){
    B.useClient736({client640});
    for(const bid of Object.keys(base.bosses)){
      const result=B.plan(team,{day:'2027-01-01',boss:bid,taste:'atk'},()=>.1);
      assert.ok(result,'must actually simulate a legal team');
      out.push(structuredClone(result));
    }
  }
  return out;
}
const expected=runs(structuredClone(base));
assert.deepEqual(runs(compressed),expected);
assert.deepEqual(structuredClone(compressed.best),base.best);
assert.equal(new Set(Object.values(compressed.best).flat()).size,unique);
const materialized=compressed.best;
B.set(compressed);
assert.equal(compressed.best,materialized);
for(const corrupt of [
  t=>t.bestRefs879=3,t=>delete t.best[1],t=>t.best[1].pop(),t=>t.best[1][0]=0,
  t=>t.best[1][1]=-1,t=>t.best[1][0].pop(),t=>t.best[1][0][1]=t.moves.length,
  t=>{t.best[1][1]=0;t.best[1][2]=1},t=>t.best[1][0][0]=null,
  t=>t.best[Object.keys(t.best).at(-1)][0]=1
]){
  const bad=JSON.parse(tables[bloc]);corrupt(bad);
  const before=JSON.stringify(bad);
  assert.throws(()=>B.set(bad),/方块招式表损坏/);
  assert.equal(JSON.stringify(bad),before);
}
assert.deepEqual(runs(structuredClone(base)),expected);
const future=structuredClone(base);
future.best[1][0][0]=.5;
const sourceText=JSON.stringify(future);
assert.equal(packedTables765(new Map(files).set(bloc,sourceText)).extensions[bloc],sourceText);
console.log('PASS',Object.values(base.best).flat().length,'move lists,',unique,'stored;',expected.length,'battle plans identical, corrupted references rejected before publish');
