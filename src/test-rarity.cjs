global.self=global;require('./core');
const W=require('./data/wild.json'),sp=require('./data/species.json').sp;
const best=new Map(),raw=new Map();
for(const c of W.ch)for(const r of c.routes)if(r.wild)for(const pool of r.pools){
 const total=pool.reduce((a,x)=>a+x[1],0),m=new Map(),b=new Map();
 for(const [id,w,l,h] of pool){
 b.set(id,(b.get(id)||0)+w/total);
 for(let lv=l;lv<=h;lv++)for(const st of PCP.wildStages(W,id,lv,c.reg)){
 const f=W.female[st.id],p=w/total/(h-l+1)*st.p*(c.myth?1-W.mew:1)/(f?2:1);
 for(const i of f?[st.id,+f]:[st.id])m.set(i,(m.get(i)||0)+p)
 }}
 for(const [map,source] of [[best,m],[raw,b]])for(const [id,p] of source)if(p>(map.get(id)?.p||0))map.set(id,{id,p,c:c.i,route:r.nm});
}
const assert=require('node:assert/strict');
const below=[...best.values()].filter(x=>x.p<.001);
console.log('Best pool per form, before berry bonuses',best.size,'below 0.1%',below);
console.table([...best.values()].sort((a,b)=>a.p-b.p).slice(0,15).map(x=>({...x,name:sp[x.id]?.n})));
console.log('Independent mythical roll',W.mew,Object.values(W.myth).map(x=>sp[x.id].n));
assert.equal(below.length,0);
assert.equal(W.mew,.0003);
assert.equal(raw.size,515);
