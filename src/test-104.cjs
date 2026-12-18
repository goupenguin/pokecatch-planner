process.chdir(__dirname);
const assert=require('node:assert/strict'),fs=require('fs');
global.self=global;require('./core');
const L=require('./data/live'),wildData=require('./data/wild'),window={__pcpWX:require('./data/wx'),__pcpMegaD:require('./data/mega')};
L.routes105=require('./data/route');L.rtNodes={};
for(const [k,arr] of Object.entries(require('./data/route').r))for(const o of arr)if(o.kind==='wild'){
  (L.rtNodes[o.ci]??={})[k]=o.nodes.map(n=>n.nm);
}
const S={adv:{chapter:1,unlocked:101},mons:[],trainer:{since:123,id:1},wildN:60,mega:{g:{},s:{}},elite:{}};
let saveSnapshot=PCP.slim(S,{}),parsedSave=()=>S,QCACHE=[];
const code=fs.readFileSync('game.js','utf8'),slice=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)));
const catalog=eval('(()=>{'+slice('function chapterRaid90','async function recommend88')+slice('let catalogKey104','// Only a completed planner')+'return stoneCatalog104})()');
const mapActions={catalog},F={ci:1,list:[]};window.__pcpFarmNow=()=>({F,LIVE:L});
const tgts=eval('(()=>{'+slice('const cnt=(S,g,sh)=>','let QCACHE=[]')+slice('function blockWhy(a)','const vis=e=>')+slice('let menu185;','function resetOptions')+'return tgts})()');
const rows=catalog(L);console.log(rows.length,rows.slice(0,2));assert(rows.length>3);
assert(rows.some(r=>r.k==='tyranitarite'));const {ci,k}=rows.find(r=>r.k==='aggronite');F.ci=S.adv.chapter=ci;F.list=[{tag:k,gems:[k,'extra'],kind:'drop',idx:[0]}];
const t=tgts();console.log(t[0],t.length);assert.equal(t[0].v,'m:'+k);assert.deepEqual(t[0].x.gems,[k]);
// The loop and time-limited Rotom rows are actions, not stones.
assert.equal(new Set(t.map(a=>a.v)).size,t.length);
const stones=t.filter(a=>a.v!=='loop'&&!a.v.startsWith('rotom:'));
assert.equal(new Set(stones.map(a=>a.k)).size,stones.length);assert(stones.every(a=>a.k));
const available=PCP.rotomRoutes.filter(r=>r.id===479&&r.chapter<=S.adv.unlocked&&PCP.eventOpen104(r,saveSnapshot,Date.now()));
assert.deepEqual(t.filter(a=>a.v.startsWith('rotom:')).map(a=>a.v),available.map(r=>'rotom:'+r.id));
QCACHE=[{k,want:'s'}];S.mega.g[k]=[0,1];assert.equal(tgts()[0].v,'q:'+k);assert(!tgts()[0].t.includes('普通'));
S.mega.s[k]=[1,0];assert(!tgts().some(a=>a.k===k));S.mega.g[k]=0;assert.equal(tgts()[0].v,'m:'+k);assert(!tgts()[0].t.includes('异色'));
S.adv.unlocked=25;saveSnapshot=PCP.slim(S,{});assert.deepEqual(tgts().map(a=>a.v),['loop']);
S.adv.unlocked=101;saveSnapshot=PCP.slim(S,{});const q=PCP.syncAuto({wishes:[]},saveSnapshot,wildData);
assert(q.wishes.some(a=>a.id===479));assert(!q.wishes.some(a=>a.id===47901));
saveSnapshot.dexCaught=[479];assert(PCP.syncAuto(q,saveSnapshot,wildData).wishes.some(a=>a.id===47901));
const rule=PCP.unlockRule(saveSnapshot,479);
assert([true,false].every(v=>Array.from({length:24},(_,i)=>PCP.eventOpen104(rule,saveSnapshot,Date.now()+3600000*i)).includes(v)));
const before=performance.now();for(let i=0;i<1000;i++)tgts();console.log('PASS 104, ms/menu',(performance.now()-before)/1000);
