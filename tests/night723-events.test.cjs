'use strict';
// Replay the bundled timetable, never a player's live save. Only the test
// clock and inventory vary. Count reads of parsed end times and stone names.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {execFileSync}=require('node:child_process'),root=process.env.CHROME515||'chrome';
const file='reminders.js',min=60000,hour=60*min;
const before=execFileSync('git',['show','c4f6f063:chrome/'+file],{encoding:'utf8',windowsHide:true});
const after=fs.readFileSync(root+'/'+file,'utf8');
const load=src=>{const ctx={Intl};vm.runInNewContext(src,ctx);return ctx.PCR};
const mega=JSON.parse(fs.readFileSync(root+'/data/mega.json','utf8'));
const at=t=>Date.parse(t.replace(' ','T')+':00+08:00');
const old=load(before),live=load(after),cfg={on:{mega:true,world:true},leadMin:10};
const inv=(id=1)=>({seed:{id,since:1},mega:{g:{},s:{}}});
const read=(p,now,snap,data,opts)=>{
  const ev=p.events(snap,opts,data,now);
  return JSON.stringify([ev,p.due(ev,now),p.todo(snap,data,now),p.hud(snap,data,now,opts),p.deadlines(snap,data,now)]);
};
let cases=0;
function compare(now,snap,data,opts=cfg){
  assert.equal(read(live,now,snap,data,opts),read(old,now,snap,data,opts),'diverged at '+now);
  cases++;
}
const first=mega.windows[0],st=at(first.s),en=at(first.e),only={mega:{...mega,windows:[first]}};
const target=mega.stones.find(s=>s.zh===first.st[0]);
for(const leadMin of [5,10,20,30]){
  const opts={...cfg,leadMin},snap=inv();
  for(const now of [st-48*hour-1,st-48*hour,st-24*hour-1,st-24*hour,st-leadMin*min-1,
      st-leadMin*min,st-1,st,st+1,en-1,en,en+1,st-1,en-1]){
    compare(now,snap,only,opts);
    const ev=live.events(snap,opts,only,now).filter(e=>e.kind==='mega');
    assert.equal(ev.length,+(now>=st-48*hour&&now<en));
    assert.equal(live.due(ev,now).length,+(now>=st-leadMin*min&&now<en));
    assert.equal(live.todo(snap,only,now).some(r=>r.stones),now>=st-24*hour&&now<en);
    assert.equal(live.hud(snap,only,now,opts).some(r=>r.kind==='mega'&&r.at===en),now>=st&&now<en);
  }
}
const person=inv(),g=person.mega.g,s=person.mega.s;
for(const [a,b,hint] of [[1,0,'只缺异色'],[0,1,'只缺普通'],[1,1,null],[0,0,target.zh]]){
  g[target.k]=a;s[target.k]=b;compare(st,person,only);
  const rows=live.events(person,cfg,only,st).filter(e=>e.kind==='mega');
  if(hint)assert(rows[0].body.includes(hint));else assert.equal(rows.length,0);
}
compare(st,inv(2),only);
const off={on:{mega:false}};
assert(!live.events(inv(),off,only,st).some(e=>e.kind==='mega'));
const other={mega:{windows:only.mega.windows,stones:mega.stones.map(x=>({...x,k:'new-'+x.k}))}};
other.mega.stones.reverse();compare(st,person,other);compare(st,person,only);
const world=Date.parse('2026-12-12T01:00:00+08:00');
for(const t of [world-10*min-1,world-10*min,world-1,world,world+1]){
  compare(t,person,{mega});
  const ev=live.events(person,cfg,{mega},t);
  assert.equal(live.due(ev,t).some(e=>e.kind==='world'),t>=world-10*min&&t<world);
}
const times=new Set();
for(const w of mega.windows)for(const t of [at(w.s)-48*hour,at(w.s)-24*hour,at(w.s)-10*min,at(w.s),at(w.e)])
  for(const d of [-1,0,1])times.add(t+d);
const sorted=[...times].sort((a,b)=>a-b);
for(const t of [...sorted,...sorted.slice().reverse()]){
  const k=mega.stones[cases%mega.stones.length].k;
  g[k]=cases%2;s[k]=cases%5;
  compare(t,person,{mega});
}
console.log('PASS events, due, todo, HUD, deadlines',cases,'comparisons, real windows',mega.windows.length);
function counts(src,start,full){
  const p=load(src),m=structuredClone(mega),snap=inv(),seen={end:0,names:0,keys:0};
  // Observe exactly the same property reads in both engines, without
  // editing production source or charging either side for our assertions.
  m.windows.map=function(fn){
    return Array.prototype.map.call(this,(w,i,rows)=>{
      const obj=fn(w,i,rows),end=obj.en;
      Object.defineProperty(obj,'en',{get(){seen.end++;return end}});
      return obj;
    });
  };
  if(full)for(const x of m.stones)snap.mega.g[x.k]=snap.mega.s[x.k]=true;
  for(const x of m.stones)for(const [key,id] of [['zh','names'],['k','keys']]){
    const v=x[key];Object.defineProperty(x,key,{get(){seen[id]++;return v}});
  }
  let digest=0;
  for(let i=0;i<60;i++){
    const now=start+i*1000;
    if(!full)snap.mega.g[target.k]=i%2;
    digest+=JSON.stringify(p.events(snap,cfg,{mega:m},now)).length;
  }
  return {seen,digest};
}
for(const [tag,time,full] of [['active',st+min],['expired',at(mega.windows.at(-1).e)+hour],['full',st+min,true]]){
  const a=counts(before,time,full),b=counts(after,time,full);
  assert.equal(a.digest,b.digest);
  console.log(tag,'60 calls',a.seen,'=>',b.seen);
  assert(b.seen.keys<=.8*a.seen.keys,tag+' key checks');
  if(!full){
    assert(b.seen.end<=.8*a.seen.end,tag+' schedule reads');
    assert(b.seen.names<=.8*a.seen.names,tag+' name checks');
  }
}
