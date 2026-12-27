// Rebuild only the six new public theme pools. Parse the pinned client as text.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),vm=require('node:vm');
const app=fs.readFileSync(process.env.PCP_PUBLIC_APP,'utf8');
assert.equal(crypto.createHash('sha256').update(app).digest('hex'),'cd5ebdd3b78b6384e06f3e8f38a896509d54ea5cdfa9539d42524a17f7c6ebba');
const slice=(a,b)=>{const i=app.indexOf(a),j=app.indexOf(b,i);assert(i>=0&&j>i);return app.slice(i,j)};
const dex=slice('Rs.POKEDEX=[','Rs.EVOLUTIONS=').split(/{id:(?=\d+,name:)/).slice(1);
assert.equal(dex.length,721);
const ev=slice('Rs.EVOLUTIONS={','},Rs.MOVES=');
const targets=new Map(Array.from(ev.matchAll(/(\d+):\[([^\]]*)\]/g),m=>[+m[1],Array.from(m[2].matchAll(/to:(\d+)/g),a=>+a[1])]));
const rows=dex.map(s=>({id:parseInt(s),types:JSON.parse(s.match(/types:(\[[^\]]+\])/)[1]),
 bst:s.match(/stats:\{([^}]+)/)[1].match(/\d+/g).reduce((sum,n)=>sum+Number(n),0),
 skip:/(?:legendary|mythical|baby|unique):!0/.test(s)}));
assert.equal(new Set(rows.map(m=>m.id)).size,721);
const spec=slice('UNDERGROUND:{OPEN_BADGE','LOOT:{BANDS');
assert(spec.includes('WALL_MS:3e4,WALL_SLOW:[1.8,1.8,1.2,1],WALL_FROM:{25:28e3,50:25e3,75:22e3,100:18e3,150:1e4},WALL_DEEP:{FROM:250,MS:5e3}'));
const themes=Array.from(spec.matchAll(/key:"(\w+)",name:"[^"]+",types:(\[[^\]]+\])/g),m=>[m[1],JSON.parse(m[2])]);
assert.equal(themes.length,12);
const ug=require('../chrome/data/ug.json'),biomes=ug.biomes;
const cand=new Set(themes.slice(0,6).flatMap(([key])=>Object.keys(biomes[key].cand)));
const before=JSON.stringify(ug);
global.self=global;
require('../chrome/combat-core569.js');require('../chrome/core.js');
const src=fs.readFileSync('chrome/calc.js','utf8'),anchor='function synthGrid562(b,id){';
assert(src.includes(anchor));
vm.runInThisContext(src.replace(anchor,'C.buildGrid635=synthGrid562;'+anchor));
PCC.setData({ug,bloc:require('../chrome/data/bloc.json'),moves:require('../chrome/data/moves.json')});
for(const [key,types] of themes.slice(6)){
 const pool=(lo,hi)=>rows.filter(m=>m.id>=lo&&m.id<=hi&&!m.skip&&m.types.some(t=>types.includes(t))&&
   !(targets.get(m.id)||[]).some(id=>id<=hi&&rows.some(o=>o.id===id)));
 const wild=pool(1,721).map(m=>m.id);
 const guards=pool(387,493).sort((a,b)=>b.bst-a.bst||a.id-b.id).slice(0,10).map(m=>m.id);
 assert(wild.length&&guards.length);
 const extra=[151,251,386,493,649].map(n=>pool(1,n).map(m=>m.id).filter(id=>!wild.includes(id)));
 const row=biomes[key]={types:types.map(t=>t[0].toUpperCase()+t.slice(1)),wild,guards,extra,cand:{}};
 for(const id of cand){
   const table=PCC.buildGrid635(key,+id);
   assert.equal(table.length,ug.Q.length*(wild.length+guards.length));
   assert(table.every(Number.isFinite));
   row.cand[id]=Buffer.from(Array.from(table,x=>Math.max(0,Math.min(255,Math.round(x*20+190))))).toString('base64');
 }
 console.log(key,wild.length,guards.length,cand.size);
}
if(process.argv.includes('--write'))fs.writeFileSync('chrome/data/ug.json',JSON.stringify(ug)+'\n');
else assert(JSON.stringify(ug)===before,'pool or grid drift');
