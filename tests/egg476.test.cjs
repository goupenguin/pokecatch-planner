'use strict';
// node tests/egg476.test.cjs [path/to/official453/game440.js]
// Synthetic offline fixture. No save loading, cloud, actual UI or inventory.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const game=fs.readFileSync(process.argv[2]||path.join(process.env.PCP_OFFICIAL||path.join(root,'dist/official453'),'game440.js'),'utf8');
assert.equal(require('node:crypto').createHash('sha256').update(game).digest('hex'),
  'd2ae51c7ababba976ec439f286b6184646248e345121f40d28411d9fdcdc26d6');
function part(start,end){
  const i=game.indexOf(start),j=game.indexOf(end,i);
  assert(i>=0&&j>i&&j-i<3500,start);
  return game.slice(i,j);
}
global.self=global;
require('../chrome/core');
const key=require('../chrome/data/wild.json').key;
const ctx={PCP:{...PCP}};
vm.runInNewContext(fs.readFileSync(path.join(root,'chrome/pichu.js'),'utf8')
  .replace('PCP.pichu={','PCP.pichu={getSequence166,slotResult207,form446,nextChance,'),ctx);
const p=ctx.PCP.pichu;
let now=1e10,zone='Asia/Shanghai',weather='sun',room=true,uid=0;
const pen={eggs:[],laid:13,bx:4},owned=new Set();
const k={trainer:{since:456,id:123},mons:[],stats:{hatched:0},seenShiny:{}};
const a={Game:{S:{},time:()=>now},WEATHER:{parkNode:()=>42,current:n=>{assert.equal(n,42);return weather}}};
// Separate lexical scopes match the public bundle. Only weather forms are needed.
a.FORMS=vm.runInNewContext('(()=>{const I=['+part('{id:35101,base:351','{id:38601,base:386')+'];'+
  part('function Oa(O){const P=a.WEATHER','const Re=O=>')+'const '+
  part('ie=[[[[66603,66616]','const ke=Object.fromEntries(I.filter')+
  'return {hatchForm:Oa,vivillonHere:X,vivillonPool:k,vivillonZone:Ne}})()',
  {a,Intl:{DateTimeFormat:()=>({resolvedOptions:()=>({timeZone:zone})})}});
a.EVOLUTIONS=vm.runInNewContext('({'+part('664:[{to:665','667:[{to:668')+'})');
const Qt=vm.runInNewContext('({'+part('LAYS:{490:489','NO_EGG_FORMS:')+
  part('HATCH_MIN:240,EGG_LEVEL:5','NO_EGG:[')+'})');
// Stub parent eligibility/base mapping, storage, dex ownership and persistence.
const env={a,k,Qt,Ne:true,c:()=>pen,le:()=>String(++uid),Be:()=>now,Je:()=>4,
  So:id=>[25,26].includes(id)?172:id,sr:()=>null,gr:m=>m,Un:()=>null,Ho:()=>1,
  Da:(id,level,o)=>({id,level,...o}),Lt:()=>room,pr:()=>false,e:x=>x,Q:()=>{},Ut:()=>1,
  mr:m=>{k.mons.push(m);return {isNew:true}},hn:(_,id)=>owned.has(id),uo:()=>true,t:{}};
const api=vm.runInNewContext(part('const fn=g=>Qt.SHINY_RATE','function Co(){return Number.isFinite(k.wildN)')+
  part('function Ae(g){return"shiny"in g',',Ds=()=>c().mons')+';'+
  part('function Ur(g,Ce=Be())','const ii=()=>+c().bx')+
  part('function co(g,Ce=Be()', 'async function Br(g)')+
  part('function xi(g){const Ce=c()', 'const ti=t.ONLINE_TRADE')+
  'const '+part('Sn=(g,Ce)=>{const ha=Ce?"e"+Ce.uid','const xo=g=>(a.EVOLUTIONS')+
  '({Ur,co,xi,go,Ae,Qn})',env);
a.Game.fixedRoll=api.Qn;
const snap=()=>({seed:k.trainer,eggLaid:pen.laid,belue:pen.bx||0,eggs:pen.eggs.map(x=>({...x})),
  mons:[132,26,25].map(i=>({i,s:+(i===26),w:'pension'}))});
const seq=()=>p.getSequence166(snap(),key);
const lay=id=>{const egg=api.Ur([{mon:{id}}]);pen.eggs.push(egg);return egg};
function verifySlots(s,eggs){
  const children=eggs.map(e=>({
    dataset:{egg:e.uid},classList:{contains:name=>name==='pen-egg'},
    matches:selector=>selector.split(',').includes('.pen-egg'),
    hasAttribute(name){return name==='data-egg'||(name==='data-pcp-egg-shiny'&&!!this.shiny)},
    toggleAttribute(name,value){this.shiny=value}
  }));
  if(!children.length)return;
  assert(p.markNativeSlots208({querySelector:()=>({children})},s,key));
  children.forEach((el,i)=>{
    const e=s.eggs.find(x=>x.uid===eggs[i].uid);
    assert.equal(el.dataset.pcpEggMark,!e?'待同步':api.Ae(e)?'✨ 预计闪':'普');
    assert.equal(!!el.shiny,!!e&&api.Ae(e));
  });
}
function check(){
  verifySlots(snap(),pen.eggs.slice().reverse());
  const s=snap(),html=p.eggTable166(s,key);
  s.eggs.forEach((egg,i)=>{
    assert.equal(p.slotResult207(egg,seq()),api.Ae(egg));
    assert(html.includes('槽 '+(i+1)+p.form446(egg,seq())+' · 第 '+(egg.k+1)+' 颗'));
  });
  return html;
}
function take(egg){
  const predicted=p.slotResult207(egg,seq()),before=pen.laid;
  const {mon}=api.xi(egg.uid);
  assert.equal(mon.uid,egg.uid);assert.equal(mon.ek,egg.k);assert.equal(mon.shiny,predicted);
  assert.equal(api.xi(egg.uid),null);assert(!pen.eggs.includes(egg));
  assert.equal(pen.laid,before);check();return mon;
}
assert.equal(p.slotResult207({id:664},seq()),null);
assert.match(p.form446({id:592},seq()),/待核/);
assert.match(p.form446({id:664},seq()),/进化/);
assert.doesNotMatch(check(),/已产蛋 ·|进化时看花纹/);
const first=lay(351),bug=lay(664),second=lay(351),other=lay(664);
assert.match(check(),/孵化时看天气/);
assert.equal(api.xi(first.uid),null);
assert.equal(first.hatchAt-first.laidAt,14400000);
now=first.hatchAt;weather='storm';
assert.equal(take(second).id,35102);
weather='snow';assert.equal(take(first).id,35103);
const bugs=[take(other),take(bug)];
assert.equal(a.Game.S.vivz,undefined);
for(const m of bugs){
  assert.equal(m.id,664);m.level=9;
  assert.equal(api.go(m).to,665);m.id=665; // synthetic application of the selected target
}
assert.equal(a.Game.S.vivz,undefined);
zone='Asia/Tokyo';
assert.equal(api.go(bugs[0]),null); // map(Sn) precedes level filter
assert.equal(a.Game.S.vivz.z,'east');
zone='Asia/Shanghai';
for(const m of bugs){
  m.level=12;
  const r=api.Qn('vivillon','e'+m.uid,0);
  const target=api.go(m).to;
  assert.equal(target,r<.6?66610:r<.9?66612:66614);
  owned.add(target);
  assert.equal(api.go(m).to,target===66610?66612:66610);
  owned.clear();
}
for(const id of a.FORMS.vivillonPool())owned.add(id);
assert.equal(api.go(bugs[0]),null);owned.clear();
now+=30*864e5;
assert([66603,66616,66605,66619,66615,66608].includes(api.go(bugs[0]).to));
assert.equal(a.Game.S.vivz.z,'cn');
// A failed PC insertion has already mutated the slotted egg.
const stuck=lay(351);now=stuck.hatchAt;room=false;weather='sun';
assert(api.xi(stuck.uid).error);assert.equal(stuck.id,35101);
assert.match(p.form446(stuck,seq()),/已定晴天/);
assert.match(p.form446({id:35102},seq()),/已定雨天/);
assert.match(p.form446({id:35103},seq()),/已定雪天/);
assert.match(p.form446({id:665},seq()),/地区可能已锁定/);
room=true;weather='rain';assert.equal(take(stuck).id,35101);
// A queued gift consumes its number only when a slot opens.
const batch=[351,664,664,351].map(lay),start=pen.laid;
assert(api.co(664,now,null,true).waiting);assert.equal(pen.laid,start);
assert.doesNotMatch(p.eggTable166({...snap(),eggWait165:1},key),/data-current446/);
now=batch[0].hatchAt;
const released=api.xi(batch[1].uid).mon;
assert.equal(released.uid,batch[1].uid);assert.equal(pen.laid,start+1);
const gift=pen.eggs[3];assert.equal(gift.k,start);assert.equal(gift.laidAt,now);
assert.equal(api.xi(gift.uid),null);check();
for(const egg of [batch[3],batch[0],batch[2]])take(egg);
now=gift.hatchAt;take(gift);
let stars=0,rare=0;
for(let id=1;id<=16;id++){
  k.trainer={since:456,id};pen.bx=4;
  const s=snap(),future=p.futureEggs207(s,seq(),24);
  assert.equal(future.length,24);
  const next=p.nextChance(s.seed,s.eggLaid,key);
  let target=pen.laid;
  while(target<pen.laid+10000&&api.Qn('egg',target,2)>=.01)target++;
  assert.equal(next.count,target-pen.laid+1);
  for(const f of future){
    const egg=api.Ur([{mon:{id:26,shiny:true}},{mon:{id:25}}]);
    pen.eggs.push(egg);now=egg.hatchAt;
    assert.equal(egg.id===17201,api.Qn('egg',egg.k,2)<.01);
    assert.equal(!!egg.bx,f.boost);assert.equal(api.Ae(egg),f.result);
    stars+=+take(egg).shiny;rare+=+(egg.id===17201);
  }
}
assert(stars&&rare);
// Mix a shiny and normal egg of the same species, then simulate a stale DOM.
const pair=[];
for(let n=0;n<1000&&pair.length<2;n++){
  const egg=api.Ur([{mon:{id:25,shiny:true}}]);
  if(egg.id===172&&api.Ae(egg)===(pair.length===0))pair.push(egg);
}
assert.equal(pair.length,2);
pen.eggs.push(...pair);now=pair[1].hatchAt;check();
take(pair[0]);verifySlots(snap(),pair);take(pair[1]);
assert.equal(k.stats.hatched,396);
console.log({hatched:k.stats.hatched,forecast:384,stars,rare,zone:a.Game.S.vivz.z});
