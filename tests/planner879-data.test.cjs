'use strict';
// Public, bundled coefficients only. Nothing from extension storage is needed.
const {readFileSync}=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {packedTables765}=require('../scripts/classic-build.cjs');
const raw=f=>readFileSync('chrome/'+f,'utf8');
const boss='data/boss.json',files=new Map([boss,'data/ug.json'].map(f=>[f,raw(f)]));
const packed=packedTables765(files).extensions[boss],source=JSON.parse(raw(boss));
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
