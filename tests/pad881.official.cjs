'use strict';
const assert=require('node:assert/strict');
global.window=global.self=global;
for(const f of ['combat-core569','core','calc','compute','legend-pace'])require('../chrome/'+f);
const D=Object.fromEntries('species boss ug rewards xp live taste evo bloc moves guides mega'.split(' ').map(k=>[k,require('../chrome/data/'+k+'.json')]));
const C=PCC,P=PCP,L=PCPad881;
PCJ.setData(D);
const at=Date.parse('2027-01-01T15:12:00Z');
const raw=()=>({trainer:{id:'pad-test',since:9},bossN:0,mons:[],dex:{},team:[],adv:{unlocked:0,chapter:0,badges:[]},elite:{},stats:{},items:{},buffs:{}});
const view=x=>P.slim(x,{client640:true,client641:true});
// Use the local, unmodified public client in its offline VM. Synthetic states only.
const {win:A}=require('../scripts/audit-official569.cjs').loadOfficialBundle(process.env.PCP_PUBLIC_APP);
const {Game:G,LegendZones:Z}=A;
A.UI={fmt:String};
const zones=[...Z.ZONES,...Z.ROAM_ZONES];
const forms=[386,38601,38602,38603];
const registered=Object.keys(D.guides.legends).map(Number);
function generate(i){
  const x=G.freshState();
  x.trainer={id:'pad-fixture-'+i,since:1};x.bossN=13*i;
  G.sandbox(x,()=>{
    A.Adventure.ensure();
    const a=x.adv;
    a.unlocked=i===1?0:i%7===0?66:101;a.chapter=a.unlocked||0;
    a.badges=i%6===1?[]:['Forêt','Maître','Maître Sinnoh','Maître Kalos','Maître Unys'];
    a.questFrom={'legend:716':30};
    x.stats.ko=i%3?32000:500;x.stats.hatched=i%4?160:35;x.stats.byReg={sinnoh:{trainers:i%5?1400:70}};
    x.items={};
    if(i%2)for(const key of ['auroraticket','adamant-orb','lustrous-orb','griseous-orb','light-stone','dark-stone','reveal-glass',
      'douse-drive','shock-drive','burn-drive','chill-drive','prison-bottle','gracidea','zygarde-cell'])x.items[key]=100;
    x.zoneDoors=i%3?Object.fromEntries(Object.keys(Z.RIDDLES).map(k=>[k,true])):{};
    x.dex={};x.elite={};x.mons=[];
    if(i%4!==1)for(let id=1;id<=721;id++)if(i%4===2||!D.species.sp[id].L&&(i%4===3||id%9!==4))x.dex[id]={caught:1};
    if(i%2)x.mons.push({id:703,uid:'other'});
    x.aurora={id:38601,week:A.Tower.weekKey()};
    for(const id of registered){
      if(i%4!==1&&(i%4===2||(id+i)%4===0||i%8===7)){
        x.mons.push({id,uid:'held-'+id});x.dex[id]={caught:1};
        x.elite[id]={r:{t:i%8===7?5:(id+i)%6},cx:{caught:(id+i)%5===0,won:(id+i)%5===3}};
      }
    }
    if(x.elite[386])x.elite[386].cxf=Object.fromEntries(forms.map(id=>[id,{caught:(id+i)%5===0}]));
  });return x;
}
let gates=0,shots=0;
for(let i=0;i<32;i++){
  const time=at+i*12*3600000;
  // Tower.weekKey reads the server clock, while offline fights use Game.now.
  A.Clock={...A.Clock,now:()=>time};G.setClock(time);assert.equal(A.Tower.weekKey(),L.week(time).monday);
  const x=generate(i);
  G.sandbox(x,()=>{
    const night=Z.shut(483);
    const s={...view(x),bossNight:night};
    const actual=L.targets(s,D,C,time).open.map(r=>r.key).sort();
    const expected=[];
    for(const z of zones){
      const state=Z.state(z),bid=state==='done'?Z.chromaFoe(z):Z.foe(z);
      if(state==='open')expected.push(bid+'/0');
      else if(state==='done'&&Z.chromaStage(z.id)===2&&(z.chromaOf||Z.eliteOpen(z)))expected.push(bid+'/1');
      gates++;
    }
    assert.deepEqual(actual,expected.sort(),'capture gates '+i+' extra '+actual.filter(k=>!expected.includes(k))+' missing '+expected.filter(k=>!actual.includes(k)));
    const r={bid:150,shiny:true,ms:12345,wins:4000};
    const list=L.timeline(s,[r],{at:time});
    const mon=G.makeMon(150,100,{shiny:true});x.adv.zone={id:150,chroma:2,elite:5};x.adv.battle=null;
    for(const interval of list){
      for(let k=1;k<=interval.n;k++){
        const z=A.Adventure.tryCapture(mon,true,{prob:A.CONFIG.ELITE.CHROMA.CATCH});
        assert.equal(z.success,k===interval.n);shots++;
      }
      assert.equal(x.bossN,s.bossN+interval.balls);
    }
    assert.equal(list.length,20);
  });
}
console.log('PASS PAD881 official gates',gates,'periods',32*20,'throw outcomes',shots);
