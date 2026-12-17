'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const data=Object.fromEntries(['species','bloc','evo'].map(k=>[k,require('./data/'+k+'.json')]));
function load(dir){const c=vm.createContext({});c.window=c.self=c;for(const f of ['core','calc','giant'])vm.runInContext(fs.readFileSync(path.join(dir,f+'.js'),'utf8'),c);c.PCC.setData(data);return c}
const newer=load(__dirname),older=process.argv[2]?load(path.resolve(process.argv[2])):load(__dirname);
const input=n=>({mons:Array.from({length:n},(_,i)=>({u:i+1,i:i+1,w:'box',s:i%3===0,l:i===1?100:40+i%30,r:2,reg:'kanto'})),team:[1,2,3,4,5,6],seed:{id:13,since:22},story:{unlocked:101},dexShiny:[1,4,7],dexCaught:[],under:{slots:[]}});
const lines=[100,100,96,89,83,77],json=x=>JSON.stringify(x);
const a=older.PCC.scoreIndex(older.PCGIANT_GLOBAL),b=newer.PCC.scoreIndex(newer.PCGIANT_GLOBAL);
const s=input(721),sh={bonus:m=>m.s?.12:0};
const cmp=(rows,bonus=sh,internal=true)=>{const x=a(rows,bonus,internal),y=b(rows,bonus,internal);assert.equal(x.computed,y.computed);assert.equal(json([...x.scores]),json([...y.scores]));return y};
const varied=newer.PCGIANT_GLOBAL.rows.map(({id,atkStat},i)=>({u:'form:'+id,i:id,l:1+(i*37)%100,r:i%6,s:i%2===0,taste:{h:['atk','spa','def','spd','spe'][i%5],up:{[atkStat]:i%26,def:(i*3)%26,spd:(i*7)%26,spe:(i*11)%26}}}));cmp(varied,sh);cmp(varied.map(m=>({...m,l:100,r:5})),sh);
const first=cmp(s.mons);assert.equal(first.computed,721);assert.equal(cmp(s.mons.map(m=>({...m,x:1}))).computed,0);
s.mons[700].l++;assert.equal(cmp(s.mons).computed,1);assert.equal(cmp(s.mons.slice().reverse()).computed,0);
const same=s.mons.slice();same[3]={...same[4]};cmp(same);cmp(s.mons);s.mons[5].taste={h:'def',up:{def:4,atk:7,spe:3}};cmp(s.mons);cmp(s.mons,{bonus:m=>m.s?.18:0});cmp(s.mons.slice(0,50),sh,false);cmp(s.mons,sh,true);
cmp(s.mons.map((m,i)=>i===2?{...m,u:undefined}:i===3?{...m,l:NaN}:m));cmp(s.mons);
const publicMap=cmp(s.mons,sh,false),publicSaved=json([...publicMap.scores]);cmp(s.mons,sh,false);assert.equal(json([...publicMap.scores]),publicSaved);
const memory=cmp(s.mons),saved=json([...memory.scores]);s.mons[500].l++;cmp(s.mons);assert.equal(json([...memory.scores]),saved,'returned previous map not mutated');
const pick=(ctx,s)=>ctx.PCC.pilotPassengers162(s,lines,t=>ctx.PCC.teamLegal(t,ctx.PCC.BOSSRULE.plain),true);
for(const n of [100,721]){const s=input(n);const compare=()=>assert.equal(json(pick(newer,s)),json(pick(older,s)));compare();s.mons[30].fav=true;compare();s.under.slots=[{mons:[31]}];compare();s.mons[1].protected=true;compare();s.mons[1].protected=false;s.mons[2].l=100;compare();s.link={side:'to',to:'johto'};compare();s.seed={id:99,since:33};delete s.link;s.dexShiny=[1,2,3,4];compare();s.mons.reverse();compare()}
for(let i=0;i<80;i++){const z=input(100+i%3*100);const k=i%z.mons.length;z.mons[k].l=100;z.mons[k].r=i%6;z.mons[(k+7)%z.mons.length].fav=!!(i%2);if(i%5===0)z.under.slots=[{mons:[k+1,7]}];if(i%7===0)z.mons[(k+8)%z.mons.length].w='underground';if(i%9===0)z.mons.reverse();assert.equal(json(pick(newer,z)),json(pick(older,z)));}
const newIndex=newer.PCC.scoreIndex(newer.PCGIANT_GLOBAL);const beforeData=newIndex(s.mons.slice(0,20),sh,true);newer.PCC.setData({...data,bloc:{...data.bloc,sp:{...data.bloc.sp}}});assert.equal(newIndex(s.mons.slice(0,20),sh,true).computed,20);assert.equal(json([...beforeData.scores]),json([...newIndex(s.mons.slice(0,20),sh,true).scores]));newer.PCC.setData(data);
console.log('PASS exact scores, computed-count, saved maps, order, duplicate, taste, bonus, changed roster, account, candidate protection, selection');
if(!process.argv[2])process.exit(0);
const cpu=()=>{const t=process.cpuUsage();return (t.user+t.system)/1000},median=v=>v.sort((a,b)=>a-b)[Math.floor(v.length/2)];
for(const n of [100,721])for(const kind of ['scores-warm','scores-changing','public-warm','public-changing','rotation-warm','rotation-changing']){
 const make=ctx=>{const s=input(n),idx=ctx.PCC.scoreIndex(ctx.PCGIANT_GLOBAL);return (j)=>{if(kind.endsWith('changing'))s.mons[n-1].l=43+(j%2);return kind.startsWith('scores')?idx(s.mons,sh,true):kind.startsWith('public')?idx(s.mons,sh,false):pick(ctx,s)}};
 const runs=[make(older),make(newer)],times=[[],[]];for(let i=0;i<200;i++){runs[0](i);runs[1](i)}
 for(let r=0;r<7;r++)for(const i of r%2?[1,0]:[0,1]){const t=cpu();for(let j=0;j<300;j++)runs[i](j);times[i].push(cpu()-t)}
 const x=median(times[0]),y=median(times[1]);console.log(`${n} ${kind}: ${x.toFixed(3)} -> ${y.toFixed(3)} ms, ${((1-y/x)*100).toFixed(1)}%`);
}

for(const n of [100,721]){
 const s=input(n),runs=[older,newer].map(ctx=>()=>ctx.PCC.scoreIndex(ctx.PCGIANT_GLOBAL)(s.mons,sh,true)),times=[[],[]];
 for(let j=0;j<5;j++){runs[0]();runs[1]();}
 for(let r=0;r<7;r++)for(const i of r%2?[1,0]:[0,1]){const t=cpu();for(let j=0;j<8;j++)runs[i]();times[i].push(cpu()-t);}
 const x=median(times[0]),y=median(times[1]);console.log(`${n} scores-cold: ${x.toFixed(3)} -> ${y.toFixed(3)} ms, ${((1-y/x)*100).toFixed(1)}%`);
}
