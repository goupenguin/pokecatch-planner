'use strict';
// No live page or save. Exercise public client rules with synthetic trainers.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const file=process.argv[2]||process.env.PCP_PUBLIC_APP;
if(!file){console.log('SKIP optional 0.6.40 public client');process.exit(0)}
const client=require('./client673.cjs').client(file);
assert.equal(client.id,'0640');
const A=require('../scripts/audit-official569.cjs').loadOfficialBundle(file).win;
const G=A.Game,U=A.Underground,X=A.CONFIG.UNDERGROUND,L=X.LOOT;
global.self=global;
for(const f of ['core','calc','compute','idle416'])require('../chrome/'+f);
const s=G.reset(),day=PCP.ugDate();
s.trainer={...s.trainer,id:1,since:2};
s.adv={chapter:101,unlocked:101,badges:[X.OPEN_BADGE]};
s.travel={to:['kanto','johto','hoenn','sinnoh','unova','kalos']};
s.under={day,sent:0,n:2,extra:3,slots:[],used:{},best:150,next:['dark','crystal','volcanic','ancient']};
s.mons=[493,49301,49302,373,716,64602].map((id,i)=>({id,uid:'m'+i,level:100,rank:5,shiny:i===2,reg:'sinnoh'}));
const slim=()=>PCP.slim(s,{client640:true});
for(const r of A.STORY.REGIONS)r.open=s.travel.to.includes(r.key);
const trades=Object.fromEntries(A.STORY.CHAPTERS.flatMap(c=>c.steps).filter(t=>t.kind==='trade').flatMap(t=>t.offers));
assert.equal(Object.keys(trades).length,9);
for(const [key,id] of Object.entries(trades)){
  s.seen[id]=1;
  assert.equal(G.sellPrice(key),0);
  assert.equal(PCP.pushItemEconomy570(key,slim()).sellMoney,0);
  assert.equal(PCP.pushItemEconomy570(key,{client640:false}).sellMoney,10000);
  for(const registered of [id,...G.familyKids(id)]){
    s.dex[registered]={caught:0};
    assert.equal(PCP.pushItemEconomy570('it:'+key,slim()).sellMoney,G.sellPrice(key),key);
    assert.equal(G.sellPrice(key),10000);
    const region=A.STORY.REGIONS.find(r=>r.dex&&id>=r.dex[0]&&id<=r.dex[1]);
    if(region.key!=='kanto'){
      region.open=false;s.travel.to=s.travel.to.filter(r=>r!==region.key);
      assert.equal(PCP.pushItemEconomy570(key,slim()).sellMoney,G.sellPrice(key),key+' / closed');
      region.open=true;s.travel.to.push(region.key);
    }
    delete s.dex[registered];
  }
}
for(const key of ['jaw-fossil','sail-fossil'])assert.equal(PCP.pushItemEconomy570(key,slim()).sellMoney,G.sellPrice(key));

// Count only sellable item drops. Underground fossils arrive as Pokémon.
const near=(a,b,label)=>assert(Math.abs(a-b)<1e-7,label+' '+a+' vs '+b);
let rates=0;
for(const plateOpen of [true,false])for(const megaReady of [true,false]){
  const opts={...slim().under,plateOpen,megaReady};
  for(const f of [1,10,24,25,49,50,74,75,99,100,149,150,199,200,249,250,251,260,301]){
    const b=U.bandOf(f),mult=X.LOOT_MULT;
    let cash=L.FIGHT[b]*mult,items=0,fossil=0,mega=0;
    for(const guard of f%X.GUARD_EVERY?[false]:[false,true]){
      const weight=i=>(guard&&i.g||i.w)[b];
      const choices=L.ITEMS.filter(i=>(!guard||i.guard)&&(i.tier!==4||megaReady)&&(i.kind!=='plate'||plateOpen));
      const total=choices.reduce((n,i)=>n+weight(i),0);
      for(const i of choices){
        const n=weight(i)/total*mult*(guard?L.GUARD_ROLLS:L.WALL_ROLLS);
        if(i.kind==='money')cash+=n*L.MONEY[b]*(guard?L.GUARD_MULT:1);
        if(i.kind==='fossil')fossil+=n;
        if(i.tier===4)mega+=n;
        if(i.kind==='item')items+=n*G.sellPrice(i.of?.[0]||i.id);
      }
    }
    const a=PCC.ugLootEV(f,1,opts,true),z=PCC.ugLootEV(f-1,1,opts,true);
    for(const [k,value] of Object.entries({money:cash,value:cash+items,geode4:mega,fossil,berry:0}))
      near(a[k]-z[k],value,f+'/'+k);
    rates++;
  }
}
const legal=(ids,bay=0)=>assert.equal(PCP.ugRoster(slim()).valid(ids,bay),!U.canSend(ids),ids.join());
for(const ids of [['m0','m1','m4'],['m0','m2','m3'],['m0','m3','m4'],['m2','m3','m4']])legal(ids);
assert(!PCP.ugRoster({...slim(),mons:slim().mons.slice(0,4)}).canFill(0));
assert(PCP.ugRoster(slim()).canFill(0));
assert(!PCP.ugRoster(slim()).unique(['m0','m3','m4','m1']));
assert(PCP.ugRoster(slim()).unique(['m0','m3','m4','m2']));
s.under.used.m0=1;
assert.equal(U.godRest(s.mons[1]),'day');legal(['m1','m3','m4']);legal(['m2','m3','m4']);
s.under.used={};
const base=s.mons.shift();
s.under.slots=[{bay:0,theme:'dark',mons:[base]}];
assert.equal(U.godRest(s.mons[0]),'out');legal(['m1','m3','m4'],1);legal(['m2','m3','m4'],1);
s.under.slots=[];s.mons.unshift(base);
const x=slim(),roster=PCP.ugRoster(x);
const item=PCPIdle416.route418(x,roster,'standard',true,'test');
const worker=PCPIdle416.request418(item,'data/').snap;
assert.deepEqual(worker.god736,x.god736);assert(worker.under.rules640);
const src=fs.readFileSync(path.join(__dirname,'../chrome/game.js'),'utf8');
const view=new Function(src.slice(src.indexOf('  function friendView507('),src.indexOf('  const friendRosterJson617='))+';return friendView507;')();
const loan='f:demo:private',g={...x.god736,faces:x.god736.faces.concat({u:loan,i:493})};
const v=view({...x,world736:{types:['rock','ice','normal']},god736:g,
  under:{...x.under,slots:[{mons:[loan],loan520:{u:loan,i:249}}],used:{[loan]:1}}},u=>u===loan?'anonymous':u);
assert(v.client640&&v.under.rules640);assert.deepEqual(v.god736,x.god736);
assert.deepEqual(v.world736.types,['rock','ice','normal']);assert(!JSON.stringify(v).includes(loan));
assert.equal(PCC.pickGod736(1,1,[1.02],v=>v),1);
assert.equal(PCC.pickGod736(1,1,[1.04],v=>v),1.04);
assert.equal(PCC.switchRatio736(300,200,40,30),2);
assert.equal(PCC.switchRatio736(300,200,0,0),1);
console.log('PASS',client.version,rates,'band checks, direct fossil sales, revived rewards, Arceus slots, daily use, idle and lender snapshots');
