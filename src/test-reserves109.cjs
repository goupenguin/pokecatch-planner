const assert=require('node:assert/strict'),dir=require('node:path').resolve(process.argv[2]||__dirname)+'/';
global.self=global;
for(const p of ['core','pichu','calc','compute'])require(dir+p);
const D={};for(const f of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides'])D[f]=require(dir+'data/'+f+'.json');
PCC.setData(D);PCJ.setData(D);PCJ.setLate();

function simulate(ids,n=1,blocked=[],goal='legend'){
 const s=PCP.slim({trainer:{since:1700000000000,id:1302},adv:{unlocked:101,chapter:1},mons:ids.map((id,j)=>({id,uid:j+1,level:100,rank:5})),mega:{},elite:{}},{});
 Object.assign(s,{ugGoal:goal,under:{...s.under,extra:n-1,sent:8+Math.min(n-1,2)-n,slots:[],day:PCP.ugDate(),next:['ancient','dark'].slice(0,n),best:150,used:{},regionBlocked:blocked}});
 const r=PCJ.run({k:'ugday',routeOnly:true},s,'109'),ro=PCP.ugRoster(s);
 const all=r.plan.flatMap(p=>p.team);
 assert.equal(all.length,new Set(all).size);
 for(const p of r.plan){assert(ro.valid(p.team,p.bay));assert(Number.isFinite(p.value)&&p.seconds>0)}
 return r.plan.map(p=>({...p,members:p.team.map(u=>s.mons.find(m=>m.u===u))}));
}
const noGrid=[1,4,7,2,5,8,16];
assert(noGrid.every(i=>!D.ug.biomes.ancient.cand[i]));
const one=simulate(noGrid.slice(0,3));
console.log('Out-of-table team',one.map(p=>p.team));
assert.equal(one.length,1);assert.equal(one[0].team.length,3);
assert.equal(simulate([1,4,7],1,['1']).length,0);
assert.equal(simulate([1,1,1]).length,0);
const two=simulate(noGrid,2,['1']);
assert.equal(two.length,2);
const fixture=[655, 641, 612, 376, 149, 450, 706, 494, 232, 94, 482, 716, 232, 150, 445, 623, 445, 472, 382, 561, 473, 150, 6, 472, 302, 717, 31, 521, 721, 630, 472, 382, 84, 382, 245, 169, 376, 484, 488, 381, 376, 481, 383, 251, 250, 628, 641, 384, 716, 386, 130, 481, 561, 473, 646, 302, 373, 31, 534, 534];
const p=simulate(fixture)[0];
const sh={ugLimit:721,bonus:()=>0};
function independent(team){
 const samples=[];PCC.ugDepth('ancient',team,sh,p.start,192,197,samples);
 return samples.reduce((a,f)=>a+PCJ.ugLegend(PCC.ugLootEV(f,p.start)),0)/samples.length;
}
const old=[382,716,383].map((i,u)=>({i,u,l:100,r:5,s:0}));
const after=independent(p.members),before=independent(old);
console.log('Independent 192',p.members.map(m=>m.i),p.start,before,after);
assert.equal(p.start,100);assert(after>before);
console.log('PASS legal reserve teams, unassigned slots, duplicates, region blocks, independent yield');
