'use strict';
// Each synthetic serial has a separate form roll, parent pick and colour.
const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;require('../chrome/core');
function fixture(){
  const colours=[.14,.145,.070,.003,.14,.2,.06,.05,.04,.06,.06,.06,.06,.06,.06];
  const roll=(domain,k,slot)=>{
    if(domain==='two')return [0,1,3].includes(k)?0:1;
    if(slot===2)return k<colours.length?.005:.5;
    if(slot===1)return [0,1,4].includes(k)?.75:.25;
    return colours[k]??.9;
  };
  const PCP={dittoCompare880:global.PCP.dittoCompare880,mkRoll:()=>roll,eggRoll105:(_,seed,k)=>k<colours.length?k:null};
  vm.runInNewContext(fs.readFileSync(require.resolve('../chrome/pichu.js'),'utf8'),{PCP});
  const parent=(i,s=true)=>({w:'pension',i,s});
  const s={seed:{id:'synthetic',since:1},mons:[parent(26)],eggLaid:0,eggs:[],incubators:4,johtoEgg183:true,belue:0,
    client641:true,pen734:{aid:[{id:132,rank:5,shiny:true}],mult:1.25,hatch:270}};
  const p=PCP.pichu,key='fixture';
  return {s,p,key,parent,render:()=>p.eggTable166(s,key),advice:()=>p.eggAdvice300(s,key),series:()=>p.timeline183(s,key)};
}
const serials=rows=>Array.from(rows,x=>x.k);
test('EGG880 a helper and a berry together can make the next spiky egg shiny',()=>{
  const {s,render,advice,series}=fixture();
  assert.match(advice(),/刺刺耳/);
  assert.match(advice(),/靛莓果/);
  assert.equal(series().fruit[0].k,0);
  assert.equal(series().stars[0].k,2);
  assert.match(render(),/异色百变怪[^<]*×1\.25/);
  s.belue=1;
  assert.match(advice(),/预计闪光/);
  assert.doesNotMatch(advice(),/再喂|产前用|产蛋前用/);
  assert.equal(series().stars[0].k,0);
  const old=s.pen734;
  s.pen734={aid:[],lay:{shiny:true},mult:1,hatch:270};
  assert.doesNotMatch(advice(),/预计闪光/);
  assert.match(render(),/产蛋位[^<]*不加成|移到辅助位/);
  assert.equal(series().fruit[0].k,2);
  s.pen734=old;
  assert.equal(series().stars[0].k,0);
});
test('EGG880 a different family cannot supply the spiky form or inherit its colour',()=>{
  const {s,p,key,parent,render,series,advice}=fixture();
  s.mons.push(parent(1));
  const mixed=series();
  assert.equal(mixed.assumed,false);
  assert.deepEqual(serials(mixed.forms),[2,3,5]);
  assert.deepEqual(serials(mixed.fruit),[2,3,6]);
  assert.equal(p.plan(s,key).target,2);
  assert.match(advice(),/其他亲本|其他蛋|换亲本|换成/);
  const html=render();
  assert.match(html,/混养/);
  assert.match(html,/只留闪光|只放闪光/);
  assert.doesNotMatch(html,/<tr data-order303="1" data-pichu303/);
  // Same colour mask, same serial, different order. The highlight must move too.
  s.mons.reverse();
  assert.deepEqual(serials(series().forms),[0,1,4]);
  assert.equal(p.plan(s,key).target,0);
  assert.match(render(),/<tr data-order303="1" data-pichu303/);
  s.mons[1].s=false;
  assert.equal(series().fruit.length,0);
  s.mons[0].noEgg=true;
  assert.equal(series().assumed,false);
  assert.equal(series().forms[0].k,0);
  s.mons[1].noEgg=true;
  assert.equal(series().assumed,true);
});
test('EGG880 twins skip a roll when a non-Pichu parent won the first egg',()=>{
  const {s,p,key,parent,series}=fixture();
  s.mons.push(parent(1,false));
  s.pen734.twin=20;
  s.eggLaid=1;
  const t=series();
  assert.deepEqual(serials(t.forms),[3,5,6]);
  assert.equal(p.plan(s,key).target,3);
  const rows=p.futureEggs207(s,p.getSequence166(s,key),5);
  assert.equal(rows[1].twin,true);
  assert.equal(!!rows[3].twin,false,'a spiky egg never starts a twin nest');
  assert.equal(p.timeline183({...s,eggServer:true},key),null);
  for(const patch of [{eggWait165:1},{eggEstimated165:true},{lockOnly:true},{eggServer:true},{johtoEgg183:false}]){
    assert.doesNotMatch(p.eggTable166({...s,...patch},key),/data-spiky457|data-spiky880/);
  }
});
test('EGG880 the egg slot keeps the multiplier recorded when it was laid',()=>{
  const {s,p,key}=fixture();
  s.eggLaid=2;
  s.eggs=[{id:17201,k:0,sp:2,bx:true},{id:17201,k:1,sp:2,bx:true,sd:1.25}];
  for(const mult of [1.25,1,1.05]){
    s.pen734.mult=mult;
    assert.deepEqual(Array.from(p.eggForecast520(s,key),x=>x.expect),[false,true]);
  }
});
test('EGG880 compare the first possible shiny with the same family and berry use',()=>{
  const {s,render}=fixture();
  const info=()=>render().match(/data-ditto880[^>]*>([^<]+)/)?.[1]||'';
  assert.match(info(),/#3 提前到 #1，少等 2 颗/);
  s.pen734={aid:[],open:1,lay:{shiny:false},mult:1};
  assert.equal(info(),'');
  const ditto={i:132,s:1,w:'box',u:'d',r:5};
  s.mons=[...s.mons,ditto];
  assert.match(info(),/×1\.25.*#3 提前到 #1，少等 2 颗/);
  assert.match(info(),/要用靛莓果/);
  s.belue=1;assert.match(info(),/已含靛莓果/);assert.doesNotMatch(info(),/要用靛莓果/);s.belue=0;
  s.pen734.autoBelueFrom=1;s.items={'belue-berry':1};
  assert.match(info(),/等谢米喂靛莓果/);delete s.pen734.autoBelueFrom;
  s.team=['d'];assert.equal(info(),'');s.team=[];
  s.pen734.aid=[{id:494}];assert.equal(info(),'');
  s.pen734.open=2;assert.match(info(),/×1\.3/);
  s.pen734.aid=[];
  s.mons=[s.mons[0],{...ditto,r:0}];
  assert.match(info(),/×1\.05.*仍是 #3/);
  s.mons=[s.mons[0],{...ditto,r:3}];
  s.eggLaid=2;
  assert.match(info(),/仍是 #3.*不用靛莓果/);
  s.eggLaid=0;
  for(const extra of [{borrowed:true},{lent:true},{w:'under0'},{w:'candy'},{s:false},{link89:true}]){
    s.mons=[s.mons[0],{...ditto,...extra}];assert.equal(info(),'');
  }
  s.pen734.lay={shiny:true};
  s.mons=[s.mons[0],{...ditto,w:'pension',penSupport:true,penLay:true}];
  assert.match(info(),/×1\.25.*少等 2 颗/);
  for(const extra of [{client641:false},{eggServer:true},{johtoEgg183:false},{eggWait165:1},{eggEstimated165:true},{lockOnly:true}])
    assert.equal(global.PCP.dittoCompare880({...s,...extra}),0);
});
