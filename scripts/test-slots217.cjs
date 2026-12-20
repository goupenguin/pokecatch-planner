const dir=process.argv[2]||'src',fs=require('fs'),assert=require('assert/strict');
global.self=global.window=global;
require(require('path').resolve(dir,'core.js'));
const src=fs.readFileSync(dir+'/game.js','utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)};
const part=cut('const evo224=', 'let advisor217')+cut('const modes217=', '  advisor217=')+cut('function batches222','  function pending224')+cut('const preview229=', '  function balls222')+cut('  function enabled222','  function credit224')+cut('  function shown217','  onWin(\'blur\',()=>{if(pending169)');

const {select217,forecast229,observe217,hourly217,wait217}=Function(part+';return {select217,forecast229,observe217,hourly217,wait217}')();
let t=0,d=0,w=0,spins=0,scenarios=0;
for(let i=1;i<=5;i++)for(const money of [2500,25000,625000,1000000,5000000,30000000]){
 const s={money,seed:{id:'test'+i,since:123456},casino:{ledger:PCP.csLedger({balls:300,paid:1500,money:12000,items:{'rare-candy':5,'exp-candy-s':12}}),meter160:{battles:1},sq:{'5x3':i},coins:i}};
 const start=JSON.stringify(s);
 let res=[];
 for(const mode of ['quick','value','full']){
 const before=performance.now();
 const p=select217(s,money,mode,true,true);if(!p)continue;
 const f=forecast229(s,p,money,mode==='quick',true,true,undefined,undefined,mode);
 t+=performance.now()-before;scenarios++;
 res.push(p.out);
 assert(f.count>=0&&f.rounds<=12&&f.cash>=0&&Number.isFinite(f.tokens));
 assert.equal(start,JSON.stringify(s));
 const live=structuredClone(s);
 while(p.picks.length){
 const {m,key,cost}=PCP.slotDebit212(live,p);
 p.wait={m,key,coins:live.casino.coins};live.money-=cost;live.casino.coins+=PCP.slotWin164(live,m,p.sq[key]);live.casino.sq[key]=p.sq[key]+1;
 assert.equal(PCP.slotReceipt212(live,p,p),'ok');spins++
 }
 assert.equal(p.won,p.out);assert(live.money>=0);
 assert(select217(s,money,mode,true,true).picks.length>0);
 }
 if(new Set(res).size>1)d++;
 observe217(s,Date.now()-61000,true);observe217({...s,money:money+100000,casino:{meter160:{battles:4}}},Date.now(),true);
 if(wait217(s,money,null,100))w++;
}
console.log({scenarios,spins,d,w,t})
global.localStorage={getItem(k){return this[k]??null},setItem(k,v){this[k]=v}};
global.saveSnapshot={money:5000000,seed:{since:123456,id:'test3'},casino:{coins:0,sq:{},ledger:PCP.csLedger(null)}};
const nodes={};
function get(k){return nodes[k]??={isConnected:true,style:{},dataset:{},classList:{contains:()=>true},querySelector:get,after(){},removeAttribute(){}}}
const screen={querySelector(k){if(k.includes('img'))return null;return get(k)}};
Object.assign(global,{manual166:null,notice166:'',pending169:null,preview105:0,budgetPct:100,budgetKey100:'demo',fmtN:String});
const api=Function(part+';function quick225(){return mode217()==="quick"}return {draw166,select217,mode217}')();
global.render=()=>api.draw166(screen,PCP.casinoAnalyze(saveSnapshot,{lookahead:400}).slots.portfolio.tokens,saveSnapshot);
render();
get('[data-compare217]').open=true;
for(const mode of ['quick','value','full']){
 const m=get('[data-mode225]');m.value=mode;m.onchange();assert.equal(api.mode217(),mode);
 assert(get('[data-time222]').textContent.includes('预计'));assert(!get('[data-fast166]').disabled);
 console.log(mode,get('[data-time222]').textContent);
}
assert(get('div').textContent.includes('极限榨干'));
const cb=get('[data-auto222]');cb.checked=false;cb.onchange();assert(get('[data-sugar225]').textContent.includes('0 颗'));
const s=saveSnapshot,p=select217(s,s.money,'quick',true,true);
for(const change of [{money:0},{seed:{id:'other',since:89}},{casino:{sq:{'1x3':1}}}])assert.equal(PCP.slotDebit212({...s,...change},p),null);
assert.equal(select217(s,0,'value',true,true),null);
for(const policy of ['split','fast','10','50','100','optimal']){
 assert(PCP.setSlotPolicy213(s,policy));const b=select217(s,s.money,'value',true,true);
 assert.equal(b.policy,policy);if(Number(policy))assert(b.picks.every(x=>x.mult<=Number(policy)));
}
for(const cash of [25000,625000,5000000,30000000]){
 const z={...s,money:cash};
 const exact=PCP.casinoAnalyze(z,{tab:'slots',lookahead:400}).slots.portfolio.tokens;
 const b=select217(z,cash,'full',true,true);assert.equal(b?.out||0,exact.out);
}
