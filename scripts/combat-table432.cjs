'use strict';
// Build-time only. Keep all three compact views in sync with the corrected catalog.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../chrome');
function compile(write=false){
  const read=f=>fs.readFileSync(path.join(root,f),'utf8'),json=f=>JSON.parse(read('data/'+f+'.json'));
  const moves=json('moves'),bloc=json('bloc'),species=json('species');
  const calc=read('calc.js'),core=read('core.js');
  const sm={},sz=JSON.parse(calc.match(/const ENG_SZ=(.*?);/)[1]);
  const tips=JSON.parse(core.match(/;globalThis.PCP.skills98=(.*?);/)[1]);
  const {combatEngine432,setForms432,formLearn252}=require('../chrome/tower.js');
  const {Game:game,MOVES}=combatEngine432();
  const giant=read('giant-engine.js');
  const begin=giant.indexOf('// BEGIN forms432'),end=giant.indexOf('// END forms432');
  assert.ok(begin>=0&&end>begin);
  const corrected=giant.slice(0,giant.indexOf('\n',begin)+1)+';('+setForms432.toString()+')(giantEngine,'+JSON.stringify(formLearn252)+');\n'+giant.slice(end);
  const fallback=moves.fallback432={none:['struggle','normal','phys',game.movePower('struggle'),game.moveAcc('struggle')],dict:[],rows:{}};
  const known=new Map();
  function reserve(k,unit){
    if(!known.has(k)){
      const {type,cat}=MOVES[k];
      known.set(k,fallback.dict.length);fallback.dict.push([k,type,cat,0,game.moveAcc(k,unit)]);
    }
    return known.get(k);
  }
  const index=a=>new Map(a.map((r,i)=>[r[0],i]));
  const attack=index(moves.mv),status=index(sz),labels=index(tips.dict);
  const idOf=new Map(bloc.moves.map(([k,t,c,p],i)=>[[k,t,c,p].join('/'),i]));
  const packed=(learn,book)=>learn.flatMap(([l,k])=>book.has(k)?[l,book.get(k)]:[]);
  // Append new labels without renumbering the optional and disabled move indices.
  for(const m of moves.mv)if(!labels.has(m[0])){labels.set(m[0],tips.dict.length);tips.dict.push([m[0],m[6]])}
  const ids=Object.keys(game.DEX);
  assert.deepEqual(Object.keys(bloc.sp),ids);
  let transitions=0;
  for(const id of ids){
    const learn=game.DEX[id].learnAll;
    assert.ok(Array.isArray(learn));
    const member={id:+id,level:100};
    for(const [,k] of learn){
      const power=game.movePower(k,member);
      if(power>0)assert.equal(moves.mv[attack.get(k)]?.[3],power,'unknown attack '+id+'/'+k);
    }
    const learned=moves.learn[id]=packed(learn,attack),states=packed(learn,status);
    if(states.length)sm[id]=states;
    // The game falls back to the last learned move, even a status move.
    // Only forms without an initial hit or with a blacklisted attack need it.
    if(!(learned[0]<=1)||learned.some((v,j)=>j%2&&moves.mv[v][5])){
      fallback.rows[id]=learn.flatMap(([l,k])=>{
        const a=moves.mv[attack.get(k)];
        return a&&!a[5]?[]:[l,reserve(k,member)];
      });
    }
    const old=tips.rows[id],row=old||[species.sp[id].n,[],[]];
    row[1]=learned.flatMap((v,i)=>i%2?labels.get(moves.mv[v][0]):v)
      .concat(states.map((v,i)=>i%2?labels.get(sz[v][0]):v));
    assert.ok(row[1].every(Number.isInteger));
    const allowed=new Set(row[1].filter((_,i)=>i%2));
    row[2]=row[2].filter(ix=>allowed.has(ix));
    tips.rows[id]=row;
    const levels=[...new Set([1,...learn.map(([l])=>l).filter(l=>l>0&&l<=100)])].sort((a,b)=>a-b);
    bloc.best[id]=bloc.tk.map(types=>{
      const vs=types.split('/'),out=[];
      for(const level of levels){
        member.level=level;
        const {key,type,cat,power}=game.bestMoveAgainst(member,vs);
        const ix=idOf.get([key,type,cat,power].join('/'));
        assert.ok(Number.isInteger(ix),'missing bloc move '+id+'/'+key);
        if(ix!==out.at(-1)){out.push(level,ix);transitions++}
      }
      return out;
    });
  }
  const output=new Map([
    ['giant-engine.js',corrected],
    ['data/moves.json',JSON.stringify(moves)+'\n'],
    ['data/bloc.json',JSON.stringify(bloc)+'\n'],
    ['calc.js',calc.replace(/const ENG_SM=.*?;/,()=>'const ENG_SM='+JSON.stringify(sm)+';')],
    ['core.js',core.replace(/;globalThis.PCP.skills98=.*?;/,()=>';globalThis.PCP.skills98='+JSON.stringify(tips)+';')]
  ]);
  for(const [name,text] of output){
    if(read(name)===text)continue;
    if(!write)throw Error(name+' is stale. Run node scripts/combat-table432.cjs --write and node scripts/precompute403.cjs');
    fs.writeFileSync(path.join(root,name),text);
  }
  console.log('Verified',ids.length,'forms,',transitions,'move transitions,',Object.keys(sm).length,'status profiles');
}
module.exports=compile;
if(require.main===module)compile(process.argv.includes('--write'));
