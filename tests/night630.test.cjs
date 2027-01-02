'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(require.resolve('../chrome/'+name+'.js'),'utf8');
const slice=(src,start,end)=>{
  const a=src.indexOf(start),b=src.indexOf(end,a+1);
  assert(a>=0&&b>a);return src.slice(a,b);
};
const game=read('game'),tower=read('tower');
const team=[1,2,3,4,5,6];
const s={owner:'A',team,mons:team.map(u=>({u,w:'box'}))};
const env={pilot7:{on:true,saved216:[],end:Date.now()+60000,owner:'A'},
  saveSnapshot:s,PCP:{ugOwner:s=>s.owner},stoneBusy106:()=>false,dead:()=>false,
  paused:false,pureAFK:false,document:{hidden:false},navigator:{onLine:true},pilotUntil7:0,
  tabOwner:{tick:()=>true},wildFresh:()=>true,qs588:()=>null,huntBusy:false,wildNav:false};
env.window=env;
vm.runInNewContext(slice(game,'function pilotLive7()', 'function pilotStop7(')+
  slice(game,'function teamBlock216(', 'function balanceSample216('),env);
assert.equal(env.pilotReady7(),true);
for(const id of ['2',2,{uid:'2'},{u:2}]){
  s.under={slots:[{mons:[id]}]};
  assert.match(env.teamBlock216(s),/地下/);
  assert.equal(env.pilotReady7(),false);
  delete s.under;
  s.candy={run:{mons:[id]}};
  assert.match(env.teamBlock216(s),/糖果工厂/);
  assert.equal(env.pilotReady7(true),false);
  delete s.candy;
}
s.candy={run:{mons:[{uid:'c:2',src:2}]}};
assert.match(env.teamBlock216(s),/糖果工厂/);
delete s.candy;
s.owner='B';assert.equal(env.pilotReady7(),false);
s.owner='A';s.team=[1,'1',3,4,5,6];assert.equal(env.pilotReady7(),false);
s.team=team;assert.equal(env.pilotReady7(),true);
const run={floor:195,mons:Array.from({length:9},(_,i)=>({uid:i+1,id:i+1,hp:1,level:80}))};
run.mons[1].level=69;
const model={Tower:{run:()=>run,levelOf:()=>80},CONFIG:{TEAM_SIZE:6},
  Game:{DEX:{},statsOf:()=>({hp:1,atk:1,def:1,spa:1,spd:1,spe:1}),singleOf:id=>id===3?2:id,S:{adv:{tower:true}}}};
vm.runInNewContext(slice(tower,'function roster459(', '// One engine per tower trial.')+'indexTeam(model)',{model});
const first=()=>Array.from(model.Tower.team());
assert.deepEqual(first(),[1,4,5,6,7,8]);
assert.equal(model.Tower.left(),7);
run.mons[3].hp=0;
assert.deepEqual(first(),[1,5,6,7,8,9]);
assert.equal(model.Tower.left(),6);
assert.match(game,/重打首层可上场 .*team\.join/);
assert.doesNotMatch(read('app'),/其他玩法会自动挑最痛招式，无需禁招/);
console.log('PASS live dispatch guard, mixed UID receipts, account, duplicate seat, 6/7 tower replacement (synthetic)');
