'use strict';
// Build-time, no trainer data. Keep specialists by move coverage and by damage as well as bulk.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../chrome');
const data=k=>JSON.parse(fs.readFileSync(path.join(root,'data',k+'.json'),'utf8'));
const realm={};realm.self=realm;vm.createContext(realm);
for(const f of ['bloc','cf'])vm.runInContext(fs.readFileSync(path.join(root,f+'.js'),'utf8'),realm,{filename:f});
const {PCB:B,PCF:F}=realm,species=data('species'),bloc=data('bloc'),moves=data('moves'),{mons}=data('whole403');
B.set(bloc);B.setMoves(moves);F.set(bloc,moves,species,data('evo'));
const base=Object.keys(mons).map(Number).filter(i=>!mons[i].unconfirmed&&F.supports140({i})&&![10,129,360].includes(i));
const full=(i,k)=>({i,u:i,s:1,r:5,l:100,taste:{up:{[k]:25},h:k==='atk'?'spa':'atk'}});
const bonus=()=>.2, top=(rows,n,score)=>[...rows].sort((a,b)=>score(b)-score(a)||a.m.i-b.m.i).slice(0,n);
const result={v:1,count:base.length,bloc:{},candy:{}};
for(const [id,foe] of Object.entries(bloc.bosses)){
  const list=base.map(i=>full(i,B.pick(i,100,[],foe.t)?.cat==='spec'?'spa':'atk'));
  const prepared=B.templates403(+id,list,bonus);
  const rows=[...prepared].map(([m,c])=>{
    const mult=foe.t.reduce((v,t)=>v*(bloc.tc[c.mv.type]?.[t]??1),1);
    const damage=c.mv.power*c.stab*Math.max(.25,mult)*c.st[c.cat]/foe.st[c.cat==='atk'?2:4];
    return {m,k:c.cat,damage,score:damage*Math.sqrt(c.hp*Math.min(c.st.def,c.st.spd))};
  });
  const picks=[...new Set([...top(rows,46,x=>x.score),...top(rows,32,x=>x.damage)])];
  result.bloc[id]=picks.map(x=>[x.m.i,x.k,Math.round(x.damage*100)]);
}
for(const type of F.TYPES){
  const pool=F.pool(type,721),byType=new Map();
  for(const id of pool)byType.set(bloc.sp[id][1].slice().sort().join('/'),id);
  const rows=[];
  for(const i of base){
    const stats=bloc.sp[i][0];
    if(stats.reduce((s,x)=>s+x,0)<330&&Math.max(stats[1],stats[3])<100)continue;
    const modes=['atk','spa','spe'].map(k=>{
      const m=full(i,k);
      if(k==='spe')m.taste.h=stats[1]>=stats[3]?'spa':'atk';
      const score=F.trainingScore(m,type,bonus,721,89);
      return {m,k,score};
    });
    rows.push(top(modes,1,x=>x.score)[0]);
  }
  const picks=new Set(top(rows,42,x=>x.score));
  for(const id of byType.values()){
    for(const row of top(rows,2,x=>{
      const d=F._duel(x.m,bonus,id,89);
      return d.dA/Math.max(1,d.eHp)/Math.max(1,d.dE);
    }))picks.add(row);
  }
  result.candy[type]=[...picks].map(x=>[x.m.i,x.k,Math.round(x.score*10000),x.m.taste.h]);
}
const file=path.join(root,'data','shortlist403.json');
const bytes=JSON.stringify(result)+'\n';
if(process.argv.includes('--check')){
  if(fs.readFileSync(file,'utf8')!==bytes)throw Error('shortlist out of date');
}else fs.writeFileSync(file,bytes);
console.log('Catalog',base.length,'types',Object.keys(result.candy).length,'bosses',Object.keys(result.bloc).length,'bytes',Buffer.byteLength(bytes));
