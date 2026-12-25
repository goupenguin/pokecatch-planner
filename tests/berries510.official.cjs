'use strict';
// Test native 0.6.32 top-up boundaries and isolated snapshots. No player data.
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path');
const read=name=>require('node:fs').readFileSync(path.join(__dirname,'../chrome',name+'.js'),'utf8');
const src=require('node:fs').readFileSync(path.join(__dirname,'../dist',process.env.PCP_PUBLIC510||'public509-app.js'),'utf8');
function part(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return s.slice(i,j)}
const now=Date.parse('2026-12-25T09:00:00Z'),M=60000,k='starf-berry',gold='golden-razz-berry';
const config=part(src,'BUFF_MIN:60,BUFF_STACK:',',UNDERGROUND:');
const bag=part(src,'Fs=h=>y.items[h]||0','let In=null');
const active=part(src,'Uo=(h,ke=Zn())=>{const Pa=y.buffs',',ns=h=>');
const top=part(src,'pn=(h,ke=sa())=>h.until-ke>', 'function Hn()');
const sim=vm.runInNewContext('(y)=>{const sa=()=>'+now+',Zn=sa,a={},t={'+config+'},'+bag+'const '+active+','+top+';return {Nn,Uo,pn}}');
const store=new Map(),ctx=vm.createContext({localStorage:{getItem:key=>store.get(key),setItem:(key,v)=>store.set(key,v)}});
ctx.self=ctx;
for(const name of ['reminders','core','calc','farm150'])vm.runInContext(read(name),ctx,{filename:name});
const states=vm.runInContext(part(read('app'),'const BERRY={min:', 'const fmtLeft=')+';berryStates',ctx);
const snap=(id,ms,n=40)=>({seed:{id,since:7},story:{chapter:101,unlocked:101},items:{[k]:n,'belue-berry':20},buffs:{shiny:{key:k,until:now+ms}},stats:{},itemSince:1});
for(const [ms,gain] of [[419*M,60*M],[420*M,60*M],[420*M+1,60*M-1],[475*M-1,5*M+1],[475*M,5*M],[475*M+1,0],[479*M,0],[480*M,0]]){
 const s=snap(1,ms),game=sim(s),{full,gain:predicted}=states(s,now)[0];
 assert.equal(game.pn(s.buffs.shiny),!gain);
 assert.equal(full,!gain);assert.equal(predicted,gain);
 const r=game.Nn(k);
 assert.equal(r?.gain??0,gain);assert.equal(s.buffs.shiny.until,now+ms+gain);
 assert.equal(s.items[k],40-Number(!!gain));assert.equal(s.stats.itemOut?.[k]??0,Number(!!gain));
 assert.equal(game.Nn(k),null);
 console.log(ms+'ms left, gain '+gain+'ms, UI full='+full,full!==!gain?'MISMATCH':'OK');
}
const s=snap(1,480*M);s.items[gold]=1;s.buffs.capture={key:'razz-berry',until:now+480*M};
const r=sim(s).Nn(gold);assert.equal(r.replaced,'razz-berry');assert.equal(r.until,now+60*M);
assert.equal(s.buffs.shiny.until,now+480*M);assert.equal(s.items[gold],0);assert.equal(s.items[k],40);
const empty=snap(1,0,0);empty.link={stash:{items:{[k]:10}}};assert.equal(sim(empty).Nn(k),null);
const linked=snap(1,480*M);linked.link={side:'to'};linked.buffs.shiny.side='from';
assert.equal(sim(linked).Uo('shiny'),null);assert.equal(states(linked,now).length,0);
assert.equal(sim(linked).Nn(k).until,now+60*M);
const balance=x=>ctx.PCFarm150.berryChoice208(x,now,ctx.PCP.ugDate(now),12);
const a=snap(1,420*M),b=snap(2,0,11);
assert.equal(balance(a).net[0],0);assert.equal(balance(b).net[0],0);
sim(a).Nn(k);assert.equal(balance(a).net[0],-1);assert.equal(balance(b).net[0],0);
a.items[k]+=2;assert.equal(balance(a).net[0],1);assert.equal(balance({...a,items:undefined}),null);
const reminders=s=>ctx.PCR.events(s,{on:{berry:true}},null,now).filter(e=>e.kind==='berry');
assert.equal(reminders(snap(4,20*M)).length,2);
const hidden=snap(4,20*M);hidden.linkSide='to';hidden.buffs.shiny.side='from';
assert.equal(reminders(hidden).length,0);assert.equal(states(hidden,now).length,0);
for(const f of [ctx.PCR.deadlines,ctx.PCR.hud]){
 assert.equal(f(hidden,null,now).filter(x=>x.kind==='berry').length,0);
 assert.equal(f({...hidden,linkSide:'from'},null,now).filter(x=>x.kind==='berry').length,1);
}
balance(snap(3,0,24));
for(let n=10;n<55;n++){
 const x=snap(3,480*M,n);x.items['belue-berry']=50;x.link={side:'to'};x.buffs.shiny.side='from';
 const withHidden=balance(x).ci,without=balance({...x,buffs:{}}).ci;
 assert.equal(withHidden,without);if(n===16)assert.equal(withHidden,83);
}
const {berryStart510:start,berryReceipt510:confirm}=ctx.PCP;
for(const [key,fam] of [[k,'shiny'],[gold,'capture'],['rowap-berry','roam']]){
 const st={items:{[key]:1},trainer:{id:7,since:9},buffs:{}};
 const ticket=start(st,key,now);
 assert.ok(ticket);assert.equal(confirm(st,ticket,now),false);
 sim(st).Nn(key);assert.equal(st.items[key],0);
 assert.equal(confirm(st,ticket,now+1),true);
 assert.equal(confirm(st,ticket,now+60*M),false);
 for(const items of [null,{},undefined,{[key]:1},{[key]:-1},{[key]:'0'},{[key]:null}]){
  assert.equal(confirm({...st,items},ticket,now+1),false);
 }
 for(const mod of [{trainer:{id:8,since:9}},{trainer:{id:7,since:19}},{link:{side:'from'}},{buffs:{}},{buffs:{[fam]:{key,until:now}}}]){
  assert.equal(confirm({...st,...mod},ticket,now+1),false);
 }
 assert.equal(confirm(st,{key,time:now},now+1),false);
 assert.equal(confirm(st,{...ticket,stock:2},now+1),false);
 assert.equal(confirm(st,{...ticket,until:st.buffs[fam].until},now+1),false);
 assert.equal(start({...st,items:{[key]:2}},key,now+1),null);
 if(key!=='rowap-berry')assert.equal(confirm(ctx.PCP.lockSnapshot({...st,adv:{},mons:[],dex:{}}),ticket,now+1),true);
}
console.log('PASS 8 official boundaries, family replacement, link/stash, 45 route checks, raw and compact zero/missing bag, owner, side, inventory and expiry');
