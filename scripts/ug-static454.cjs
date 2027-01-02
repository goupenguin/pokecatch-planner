// Rebuild only public, roster-independent tables, never personal route scores.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.self=global;
const base=path.resolve(__dirname,'../chrome'),load=k=>require(path.join(base,k));
for(const f of ['combat-core569','core','calc','compute'])load(f+'.js');
const file=path.join(base,'data/ug-ult.json'),out=JSON.parse(fs.readFileSync(file));
const can=PCC.canEngUg;
for(const engine of [false,true]){
 const data={};
 for(const name of ['species','ug','boss','xp','taste','evo','live','obtainable','bloc','moves'])data[name]=load('data/'+name+'.json');
 PCJ.setData(data);
 PCC.compat=!engine; // Exercise the real legacy solver, never the missing-engine null sentinel.
 PCC.canEngUg=engine?can:()=>false;
 for(const mode of ['obtainable','all']){
   const key=mode+(engine?'_eng':'');
   const allowed=PCJ.ultimateIds(mode,Object.keys(data.species.sp).map(Number));
   const {sig,zone,trips,precomp}=PCJ.ugUltTheory(mode,allowed,true);
   assert.equal(precomp,false);assert.equal(Object.keys(zone).length,12);assert.equal(trips.length,10);
   for(const row of [...Object.values(zone),...trips])assert(Number.isFinite(row.floor)&&row.floor>0,key+" invalid depth");
   const used=new Set();
   for(const t of trips){
     assert.equal(t.ids.length,3);assert(PCC.teamLegal(PCJ.theoMons(t.ids),PCC.BOSSRULE.ug));
     for(const id of t.ids){
       const sp=data.species.sp[id],family=sp.L?sp.b||id:id;
       assert(allowed.includes(id)&&!used.has(family));used.add(family);
     }
   }
   if(process.argv.includes('--write'))out[key]={sig,zone,trips};
   else assert.deepEqual({sig,zone,trips},out[key]);
   console.log(key,sig,used.size);
 }
}
if(process.argv.includes('--write'))fs.writeFileSync(file,JSON.stringify(out)+'\n');
