const dir='chrome',fs=require('fs'),assert=require('assert/strict');
global.self=global.window=global;
require(require('path').resolve(dir,'core.js'));
const src=fs.readFileSync(dir+'/game.js','utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)};
const part=cut('const evo224=', 'let advisor217')+cut('const modes217=', '  advisor217=')+cut('function batches222','  function pending224')+cut('const preview229=', '  function balls222')+cut('  function enabled222','  function credit224')+cut('  function shown217','  onWin(\'blur\',()=>{if(pending169)');


const make=Function('PCP','preview105','budgetPct','quick225','enabled222','loop224',part+';return {select217,forecast229,time222}');
for(let i=0;i<100;i++){
 const get=mys=>PCP.casinoAnalyze({seed:{id:i+1,since:1234},casino:{mys}},{tab:'pachi'}).pachi
 for(let j=0;j<10;j++){const p=get(j*8);assert.deepEqual(p.mysNext,[]);assert.equal(p.rareCount,null);assert.equal(p.mysHighlights.rareCandy,null)}

}

const api=make(PCP,0,100,()=>true,()=>true,()=>true);
let different=0;
for(let id=1;id<=80;id++){
 const s={money:1616238,seed:{id,since:1234},casino:{coins:1659,sq:{},mys:0}},before=JSON.stringify(s);
 const a=api.select217(s,s.money,'quick',true,true),b=api.select217(s,s.money,'full',true,true);
 assert.equal(JSON.stringify(s),before);
 const turns=p=>p.picks.reduce((n,x)=>n+x.steps,0);for(const p of [a,b])assert(turns(p)>0&&p.cost<=s.money);
 if(turns(a)<turns(b))different++;
}
assert(different>0);console.log({different});
