'use strict';
// Local, hash-checked clients with disposable game state. Evaluate the actual
// map picker condition against the game's own zone and elite records.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {loadOfficialBundle}=require('../scripts/audit-official569.cjs');
const {client}=require('./client673.cjs');
global.window=global.self=global;
require('../chrome/core');require('../chrome/calc');
const dir=process.env.PCP_DIST633||'dist';
function gate(src){
  const match=src.match(/t\.FriendLend\s*&&\s*!([\w$]+)\.wb\s*&&\s*\(([\w$]+)\.dataset\.lzChroma\s*\|\|\s*!([\w$]+)\(\)\.eliteReplay\(\1\.id,\s*([\w$]+)\)\)/);
  assert(match,'legendary team editor must check world status and replay');
  const [code,zone,button,zones,tier]=match;
  return (L,id,n,chroma)=>!!vm.runInNewContext(code,{t:{FriendLend:true},[zone]:L.get(id),
    [button]:{dataset:{lzChroma:chroma?'1':''}},[zones]:()=>L,[tier]:n});
}
function worldPickers(src){
  const start=src.indexOf('.WorldBossView'),end=src.indexOf('function os(re,',start);
  assert(start>=0&&end>start);
  const view=src.slice(start,end);
  assert.equal(view.match(/EventTeam\.open\(/g)?.length,3,'shield, elite/shiny and normal capture');
  assert.match(view,/stage:\s*re\s*\?\s*6\s*:\s*Ye/);
  assert.doesNotMatch(view,/\bborrow\b|stepBorrow/);
}
let checks=0;
for(const ver of ['06354','0640']){
  const file=path.join(dir,'public-'+ver+'-app.js'),build=client(file);
  assert.equal(build.id,ver);
  const A=loadOfficialBundle(file).win,L=A.LegendZones,src=fs.readFileSync(file,'utf8');
  A.Game.load();
  assert.equal(L.get(493).wb,true);
  const gates=[gate(src)];
  if(build.version==='0.6.401'){
    worldPickers(src.slice(src.indexOf('.WorldBossView=function()')));
    if(process.argv[2]){
      const pretty=fs.readFileSync(process.argv[2],'utf8');
      gates.push(gate(pretty));
      worldPickers(pretty.slice(pretty.indexOf('.WorldBossView = (function ()')));
    }
  }
  for(const id of [493,145,386,71501,64901])for(const progress of [{t:4},{t:5},{t:5,r:{t:4}},{t:2,r:{t:5}},{t:5,r:{}}]){
    const elite=A.Game.S.elite={[id]:progress};
    for(const [tier,chroma] of [[0,false],[1,false],[2,false],[3,false],[4,false],[5,false],[5,true]]){
      for(const canBorrow of gates){
        const expected=canBorrow(L,id,tier,chroma);
        assert.equal(!PCP.bossLoanIssue774(id,{elite},tier,chroma),expected,
          JSON.stringify({version:build.version,id,progress,tier,chroma}));
        checks++;
      }
    }
  }
}
console.log('PASS ARC774 official map loan decisions',checks);
