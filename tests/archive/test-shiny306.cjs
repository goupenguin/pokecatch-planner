const assert=require('assert/strict'),fs=require('fs'),{JSDOM}=require('jsdom');
global.self=global;require('./core.js');
const w=new JSDOM('<body></body>',{pretendToBeVisual:true}).window;
const W=require('./data/wild.json'),wildSpecies=require('./data/species.json'),huntRates=require('./data/capture.json'),huntEvo=require('./data/evo.json');
const now=Date.parse('2026-12-21T13:52:00+08:00'),s={seed:{since:456,id:123},story:{unlocked:101},rst:{ch:83,nodes:[]},wildGifts:{},buffs:{},dexCaught:[],dexShiny:[],wildN:0};
const R=PCP.mkRoll(W.key,s.seed.since,s.seed.id);
let at=24;while(R('wild',at,0)>=W.shinyRate||[0,1,2,3].some(i=>R('wildcatch',at,i)>.59))at++;
s.wildN=at-23;
let head={at,ci:1,seed:'456:123',id:25,nm:'Route 1',uid:'a'},q={items:[head],edit31:8};
const g=fs.readFileSync(__dirname+'/game.js','utf8');
const code=g.slice(g.indexOf('let review306='),g.indexOf('function wildLockTick()'));
function harness(){
 const window=w,document=w.document,wildData=W,tabOwner={tick:()=>true},dead=()=>false,wildFresh=()=>true,wildNav=false,huntBusy=false,wildNm=String,wildLockTick=()=>{};
 let saveSnapshot=s,wildLock=head,wildLockQueue=q,wildLast,cb;
 const setTimeout=f=>{cb=f},clearTimeout=()=>{};
 const persistWildLockQueue=x=>{wildLockQueue=x;wildLock=x.items[0]};
 const Date={now:()=>now};
 return eval(code+';({run:()=>reviewNear306(wildLock,s,now),rows:()=>shortlist306(head,s,now),fire:()=>cb(),get:()=>wildLock,edit:()=>wildLockQueue={...q,edit31:9}})');
}
const a=harness(),rows=a.rows(),id=p=>p.formId||p.id;
console.log(at,rows.length,rows.slice(0,3).map(id));assert(rows.length>1);
a.run();assert(w.document.querySelector('[data-pcp=shiny306]'));a.fire();assert.equal(id(a.get()),id(rows[0]));
const b=harness();b.run();w.document.querySelectorAll('button')[1].click();b.fire();assert.equal(id(b.get()),id(rows[1]));
const c=harness();c.run();c.edit();c.fire();assert.equal(c.get(),head);
const d=harness();d.run();s.rst.battleShiny=true;d.fire();assert.equal(d.get(),head);s.rst.battleShiny=false;
const e=harness();e.run();w.document.querySelector('button:last-child').click();e.fire();assert.equal(e.get(),head);
console.log('PASS timeout, manual, newer edit, in battle, keep');
