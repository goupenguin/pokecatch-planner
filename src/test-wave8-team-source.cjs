const assert=require('assert'),fs=require('fs'),path=require('path');
global.self=global;require('./core.js');require('./calc.js');
const read=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'data',n+'.json'),'utf8'));
PCC.setData({species:read('species'),boss:read('boss')});
const source=fs.readFileSync(process.argv[2]||path.join(__dirname,'../src-live/app.js'),'utf8');
// Minified variable names change across game builds.
assert.match(source,/([\w$]+)=>\1!=null&&[\w$]+\.FORMS\?\.single\(\1\)\|\|null/);
assert.match(source,/([\w$]+)=>\1\?[\w$]+\(\1\)\?[\w$]+:[\w$]+\(\1\.id\)\|\|\(\1\.shiny\?"shiny:":"mon:"\)\+\1\.id:null/);
assert.match(source,/([\w$]+)=>\1\?[\w$]+\(\1\)\?[\w$]+:[\w$]+\(\1\.id\)\|\|"sp:"\+\1\.id:null/);
assert.match(source,/([\w$]+)=>[\w$]+\([\w$]+\(\1\)\);function [\w$]+\([\w$]+,[\w$]+,[\w$]+=[\w$]+\)/);
assert(source.includes('TEAM_APART:[[643,[64602]],[644,[64601]]]'));
const pair=(a,b,rule={})=>PCC.teamLegal([a,b],rule);
require('./bloc.js');require('./cf.js');
const species=read('species').sp;
const megas=Object.keys(species).map(Number).filter(PCC.isMegaForm);
assert(megas.includes(74451));
for(const id of megas){
  const base=species[id].b;
  const team=[{i:id,s:1,u:'mega'},{i:base,s:0,u:'normal'}];
  for(const order of [team,team.slice().reverse()]){
    assert(!PCC.teamLegal(order,PCC.BOSSRULE.elite));assert(!PCC.teamLegal(order));
    assert(!PCB.legal(order));assert(!PCF.legal(order));assert(PCC.bossWin(485,order,{},1).invalid);
  }
}
assert(PCC.bossWin(485,Array.from({length:7},(_,index)=>({i:index+1})),{},1).invalid);
assert(!pair({i:25,u:'same'},{i:26,u:'same'}));
assert(pair({i:25,s:0},{i:25,s:1},PCC.BOSSRULE.plain));
assert(!pair({i:25,s:0},{i:25,s:1},PCC.BOSSRULE.elite));
assert(!pair({i:25,s:0},{i:25,s:1},PCC.BOSSRULE.mega));
assert(!pair({i:643,s:0},{i:644,s:0},PCC.BOSSRULE.mega));
assert(pair({i:643,s:0},{i:644,s:0},PCC.BOSSRULE.plain));
assert(!pair({i:25,s:0},{i:25,s:0},PCC.BOSSRULE.plain));
assert(!pair({i:386,s:0},{i:38601,s:1},PCC.BOSSRULE.plain));
assert(!pair({i:70031,s:0},{i:70061,s:1},PCC.BOSSRULE.plain));
assert(!pair({i:643,s:0},{i:64602,s:1},PCC.BOSSRULE.plain));
const sh={bonus:m=>m.s?.2:0};
const monsters=[{i:25,s:0,l:100,r:0,u:'n'},{i:25,s:1,l:100,r:0,u:'s'}];
const plain=PCC.bossTeam(145,monsters,sh,2,[],PCC.BOSSRULE.plain);
assert.equal(plain.team.length,2,'dominance pruning must preserve differently legal normal/shiny candidates');
const elite=PCC.bossTeam(145,monsters,sh,2,[],PCC.BOSSRULE.elite);
assert.equal(elite.team.length,1);
console.log('Source-backed ordinary/elite exclusions and normal-shiny candidate pruning passed.');
