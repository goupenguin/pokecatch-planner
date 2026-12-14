// Run with node src/test-story-064.cjs [directory with another planner build].
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.self=global;
const req=require('node:module').createRequire(require('node:path').resolve(process.argv[2]||__dirname,'worker.js'));
req('./core');req('./calc');req('./compute');
const names=['species','ug','boss','xp','taste','evo','live','bloc','moves','farm','story'];
const data=Object.fromEntries(names.map(k=>[k,req('./data/'+k+'.json')]));
PCJ.setData(data);
global.importScripts=file=>{if(file.endsWith('giant-engine.js'))vm.runInThisContext(fs.readFileSync(req.resolve('./'+file),'utf8'))};
req('./worker');PCC.tick=()=>{};
const results=[];
for(const [ch,l,num] of [[99,100,721],[45,35,200],[0,7,30],[98,60,400],[0,7,12]]){
  const target={...data.story.chapters[ch].gyms.at(-1),ch};
  const mons=Array.from({length:num},(_,i)=>({uid:'u'+i,id:1+i*47%721,level:l,rank:l===100?5:0,shiny:l===100}));
  const snap=PCP.slim({trainer:{id:1,since:1},adv:{unlocked:ch,chapter:ch,badges:[]},team:mons.slice(0,6).map(m=>m.uid),mons});
  let previewMs;
  PCC.storyPreview=draft=>{
    assert.equal(draft.scope,PCC.storyRoster(snap).scope);
    assert(draft.team.every(u=>mons.some(x=>x.uid===u)));
    assert.equal(draft.levels.length,draft.team.length);
    previewMs=Math.round(performance.now()-start);
  };
  const start=performance.now(),plan=PCC.storyPlan(snap,target,PCC.shinyCtx(snap));
  const ms=Math.round(performance.now()-start),g=plan.recLevel;
  console.log({ch,num,ms,previewMs,extra:g.extra,replay:g.verified});
  assert(ms<30000&&g.reachable&&g.verified.win>=.8);
  assert(PCC.teamLegal(plan.recTeam,PCC.BOSSRULE.plain));
  assert(plan.recTeam.every((m,i)=>m.u===plan.recOrder[i]&&mons.some(x=>x.uid===m.u&&x.id===m.i)));
  const away=giantEngine.Game.awayDice;
  results.push(()=>{
    giantEngine.Game.awayDice=seed=>away(seed+80000);
    try{
      const r=PCC.verifyStory(target,snap,plan.recTeam,g.levels,plan.autoSwitch,.8);
      console.log('independent replay',ch,num,r);
      assert(r?.win>=.8);
    }finally{giantEngine.Game.awayDice=away}
  });
}
if(!process.argv[2])for(const test of results)test();
