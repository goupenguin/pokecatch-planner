
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/game.js','utf8');
const a=src.indexOf('  // 0.4.13 legend zone'), b=src.indexOf('  function lines(F,S)');
assert(a>0&&b>a);
const code=src.slice(a,b);
const store={};
const ctx={console,Date,Math,JSON,Number,String,Array,Object,Promise,setTimeout,
 localStorage:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)}},
 window:{__pcpSP:JSON.parse(fs.readFileSync(__dirname+'/data/species.json','utf8'))},
 B:{runtime:{sendMessage:(m,cb)=>{cb&&cb({err:'nosnap'})}}}, RAW0:null, tick:()=>{}};
vm.createContext(ctx);
vm.runInContext(code+'\n;this.legCatch=legCatch;this.legLines=legLines;this.legNote=legNote;this.LEG=()=>LEG;',ctx);
const save={adv:{},buffs:{},trainer:{id:1,since:100},mons:[]};
const base=JSON.parse(JSON.stringify(save));
function mk(zid,opts={}){const s=JSON.parse(JSON.stringify(base));s.adv.zone={id:zid,foe:zid,level:100};if(opts.elite)s.adv.zone.elite=opts.elite;s.adv.battle={kind:'static',zone:zid,enemies:[{uid:opts.uid||'u1',id:+zid,level:100,shiny:!!opts.shiny}]};s.legTries={[zid]:opts.tries==null?12:opts.tries};if(opts.berry)s.buffs.capture={key:opts.berry,until:Date.now()+3600e3};else delete s.buffs.capture;return s}
// catch rates
let r=ctx.legCatch(mk('716'),false);console.log('zone no berry',r.p.toFixed(6),'(expect',(3/255).toFixed(6)+')');assert(Math.abs(r.p-3/255)<1e-12);
r=ctx.legCatch(mk('716',{berry:'razz-berry'}),false);console.log('zone razz',r.p.toFixed(6));assert(Math.abs(r.p-3/255*1.25)<1e-12);
r=ctx.legCatch(mk('716',{berry:'golden-razz-berry'}),false);console.log('zone golden',r.p.toFixed(6));assert(Math.abs(r.p-3/255*1.5)<1e-12);
const exp=mk('716',{berry:'golden-razz-berry'});exp.buffs.capture.until=Date.now()-1;r=ctx.legCatch(exp,false);assert(Math.abs(r.p-3/255)<1e-12);console.log('expired berry -> base ok');
r=ctx.legCatch(mk('493',{berry:'golden-razz-berry'}),true);assert.equal(r.p,0.01);console.log('world boss golden berry still',r.p);
function show(title,S){ctx.legNote(S);const L=ctx.legLines({battle:S.adv.battle},S,S.adv.battle);console.log('--- '+title);for(const x of L)console.log(x.icon+' '+x.txt);return L.map(x=>x.txt).join('\n')}
ctx.legNote(mk('716',{tries:0}));
let S=mk('716',{tries:12});
let txt=show('Xerneas, no berry',S);
assert(txt.includes('哲尔尼亚斯'));assert(txt.includes('1.18%'));assert(txt.includes('已投球 12 次'));assert(txt.includes('50% 约 59 把'));assert(txt.includes('90% 约 195 把'));
txt=show('Xerneas, golden berry',mk('716',{berry:'golden-razz-berry',tries:12}));assert(txt.includes('1.76%'));assert(txt.includes('金色蔓莓果'));
txt=show('World boss Arceus',mk('493',{tries:5}));assert(txt.includes('世界首领'));assert(txt.includes('阿尔宙斯'));assert(txt.includes('1%'));
// cycle tracking: simulate battle uid changes
const t0=Date.now;let now=Date.now();Date.now=()=>now;
let s1=mk('716',{uid:'b1',tries:12});ctx.legNote(s1);
now+=20000;s1=mk('716',{uid:'b1',tries:12});s1.adv.battle=null;ctx.legNote(s1);
now+=5000;s1=mk('716',{uid:'b2',tries:13});ctx.legNote(s1);
now+=20000;s1.adv.battle=null;ctx.legNote(s1);
now+=5000;s1=mk('716',{uid:'b3',tries:13});ctx.legNote(s1);
txt=show('after cycles',s1);
assert(txt.includes('一轮约 25.0 秒'),'cycle');assert(txt.includes('轮/小时'));
Date.now=t0;
// real save untouched check
console.log('PASS legend HUD');
