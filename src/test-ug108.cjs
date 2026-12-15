// Run from root: node src/test-ug108.cjs chrome [app]. The game is parsed, never run.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve(process.argv[2]||'chrome'),app=process.argv[3]||fs.existsSync('app')?fs.readFileSync(process.argv[3]||'app','utf8'):null;
global.self=global;
require(path.join(dir,'core.js'));
const source=fs.readFileSync(path.join(dir,'calc.js'),'utf8');
require('node:vm').runInThisContext(source.replace('G.PCC=C;', 'G.PCC=C;G.probe={ugCompileAlly,ugEncounter,ugCompilePair};'));
require(path.join(dir,'compute.js'));
const D={};for(const f of ['species','bloc','boss','xp','evo','live','moves','taste','ug','farm','story','mega','wild','guides'])D[f]=require(path.join(dir,'data',f+'.json'));
PCC.setData(D);PCJ.setData(D);PCJ.setLate();
const C=PCC,sh={bonus:()=>0,ugLimit:721};
const before=!!process.env.UG108_BASELINE;
const team=[445,149,373].map((i,k)=>({u:k+1,i,l:100,s:0,r:5}));
function trials(b){
 const levels=[],meta={};C.ugDepth(b,team,sh,150,32,7,[]);
 const mean=C.ugDepth(b,team,sh,150,256,7,levels,meta);
 assert.equal(levels.length,256);assert.equal(meta.koFloor,mean+1);
 const geodes=levels.map(f=>C.ugLootEV(f,150)).reduce((v,e)=>v+e.geode0+e.geode1+e.geode2+e.geode3+e.geode4,0)/256;
 console.log(b,'n=256,seed=7,from=150,cleared/EV geodes',mean.toFixed(3),geodes.toFixed(3));
}
for(const b of ['ancient','galleries','dark'])trials(b);
if(before)process.exit(0);
// Digest of the ordered lists, checked against the .249 bundle. The optional
// file argument adds the independent extraction without serving any game code.
const matrix=Object.keys(D.ug.biomes).sort().map(k=>[k,[151,251,386,493,649,721].map(n=>C.ugWild(k,n)),C.ugGuards(k)]);
assert.equal(require('node:crypto').createHash('sha256').update(JSON.stringify(matrix)).digest('hex'),'c0f4b96dd1e9489c30f0fb980d0c9b7744283ba6f17255a04ff055a0ee4f1b24');
if(app){
function part(a,b){const start=app.indexOf(a),end=app.indexOf(b,start);assert(start>=0&&end>start,a);return app.slice(start,end)}
const types=Object.fromEntries([...part('UNDERGROUND:{OPEN_BADGE','LOOT:{BANDS').matchAll(/key:"(\w+)",name:"[^"]+",types:(\[[^\]]+\])/g)].map(m=>[m[1],JSON.parse(m[2])]));
assert.equal(Object.keys(types).length,6);
const dex=[];
for(const m of part('a.POKEDEX=[','a.EVOLUTIONS={').matchAll(/{id:(\d+),name:"[^"]+",key:"[^"]+",types:(\[[^\]]+\]),stats:{([^}]+)},captureRate:\d+,legendary:!1,mythical:!1/g)){
 const id=+m[1],bst=[...m[3].matchAll(/:(\d+)/g)].reduce((n,z)=>n+Number(z[1]),0);
 if(id<=721)dex.push({id,bst,ty:JSON.parse(m[2])});
}
assert(dex.length>650);
const evo={};
for(const m of part('a.EVOLUTIONS={','},a.').matchAll(/(\d+):\[(.*?)\]/g))evo[m[1]]=[...m[2].matchAll(/to:(\d+)/g)].map(x=>+x[1]);
assert(/([\w$]+)=\{137:\[233\],233:\[474\]\};for\(const\[[\w$]+,[\w$]+\]of Object\.entries\(\1\)\)/.test(app),"evolution exclusions");delete evo[137];delete evo[233];
assert(app.includes('GUARD_POOL:10'));assert(app.includes('ONE_ONLY:[17201]'));
for(const [theme,ty] of Object.entries(types)){
 const eligible=(min,limit)=>dex.filter(d=>d.id>=min&&d.id<=limit&&d.ty.some(t=>ty.includes(t))&&!evo[d.id]?.some(next=>next<=limit));
 for(const limit of [151,251,386,493,649,721])assert.deepEqual(C.ugWild(theme,limit),eligible(1,limit).map(d=>d.id),theme+' '+limit);
 assert.deepEqual(C.ugGuards(theme),eligible(387,493).sort((a,b)=>b.bst-a.bst||a.id-b.id).slice(0,10).map(d=>d.id),theme+' guards');
}
console.log('PASS 36 regional wild pools and six Sinnoh guard pools from app');
// Minified identifiers change between game releases. Check identity and the
// copy operation, including both references to the same Ditto ID.
const transforms=[...app.matchAll(/([\w$]+)\.id===([\w$]+)&&([\w$]+)\.id!==\2\?\{\.\.\.\1,id:\3\.id\}:\1/g)];
assert(transforms.some(m=>app.includes('const '+m[2]+'=132,')),'Ditto transform');
assert(app.includes('className:"dexcard-modal cl-modal"')&&app.includes('class="cl-saves"'),'Check save conflict selectors');
console.log('PASS conflict dialog markers in supplied game');
}else console.log('PASS 0.6.249 pool digest. No bundle supplied for fresh extraction.');
const ally=probe.ugCompileAlly(team[0],sh),foe=probe.ugEncounter([ally],132,75,1.15).foe,pair=probe.ugCompilePair(ally,foe);
assert.equal(foe.st.atk,Math.floor((Math.floor(2*48*.75)+5)*1.15));
assert.equal(pair.f.att.st.atk,Math.floor((Math.floor(2*130*.75)+5)*1.15));
assert.equal(pair.f.att.lv,75);
assert.deepEqual(pair.f.att.ty,['dragon','ground']);
assert(pair.f.moves.options.some(o=>o.stab===1.5));
assert.equal(pair.a.def,foe);
const ditto=probe.ugCompileAlly({i:132,l:100,r:0},sh),target=probe.ugEncounter([ditto],445,90,1).foe;
assert.equal(probe.ugCompilePair(ditto,target).a.att.st.atk,265);
assert.equal(ditto.st.atk,101);
console.log('PASS Ditto attack form, level, rank, STAB, original defending stats');
if(app)assert(/if\(\w+\.some\((\w+)=>\1\.type==="defeat"\)\)\{[^}]*\.guard\?"guard":"wild"[^}]*break\}.{0,150}const (\w+)=\(\w+\.floorAt\[\w+\.node\]\?\?\w+\(\)\.FLOORS\+1\)-1;\2>(\w+)&&\(\3=\2,/.test(app),'count completed floors only after defeat check');
const trip=(floors,steps,lost='wild',recalled=null,from=150)=>PCP.slim({trainer:{id:1,since:100},adv:{chapter:1,unlocked:101},mons:[],under:{slots:[{from,res:{floors,steps,lost},recalled,mons:[]}]},mega:{},elite:{}},{}).under.slots[0].trip;
assert.deepEqual(trip(0,8),{last:149,passed:0,reach:150,complete:false});
for(const bad of [trip(0,8,'guard'),trip(0,0),trip(0,200001),trip(0,8,'wild',1),trip(148,8)])assert.equal(bad,null);
assert.equal(trip(150,9).reach,151);assert.equal(trip(1000,1234).reach,1000);
const weak=[1,4,7].map((i,k)=>({i,u:k+1,l:1,r:0})),samples=[],meta={};
assert.equal(C.ugDepth('ancient',weak,sh,150,32,9,samples,meta),149);
assert.equal(meta.koFloor,150);assert.equal(C.ugLootEV(149,150).value,0);
console.log('PASS deep-start loss, bad saves, recalls, 1000 cap, zero-loot boundary');
