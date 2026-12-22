const assert=require('assert'),fs=require('fs'),vm=require('vm');
const prior={v:2,byKey:{},byTag:{}};
for(let i=0;i<400;i++){prior.byKey['k'+i]={at:i,res:{i}};prior.byTag['t'+i]='k'+i}
const storage={getItem:k=>k==='pcpCalcCache026'?JSON.stringify(prior):null,setItem(){}};
const context={PCP_NAMES:{biome:{}},localStorage:storage,console,setTimeout:()=>1,clearTimeout(){},Date,Promise};
context.window=context;
// Expose the existing worker message handler only inside this isolated test.
const code=fs.readFileSync(__dirname+'/cache.js','utf8').replace('G.PCP_CACHE=Cache;','G.PCP_CACHE=Cache;G.testMessage=onMsg;');
vm.runInNewContext(code,context);
(async()=>{await context.PCP_CACHE.ready();const c=context.PCP_CACHE;
  assert.equal(Object.keys(c.byKey).length,256);assert(!c.byKey.k0);assert(c.byKey.k399);assert(!c.byTag.t0);
  for(let i=0;i<2000;i++)context.testMessage({data:{t:'done',key:'new'+i,tag:'newtag'+i,res:{i}}});
  assert.equal(Object.keys(c.byKey).length,256);
  assert(Object.values(c.byTag).every(k=>c.byKey[k]));assert(c.byKey.new1999);
  const posted=[];
  context.Worker=class{postMessage(message){posted.push(message.jobs[0].job.k)}};
  context.PCJ={usesUgRoster:job=>job.k!=='ugult',verOf:()=>1,keyOf:job=>job.k,tagOf:job=>job.k};
  context.PCP={ugRoster:snap=>({current:snap.current}),ugDate:()=>1};
  context.PCC={shinyCtx:()=>({}),bossStage:()=>null};
  const jobs=[{k:'ugday'},{k:'ug'},{k:'lv',goal:'ug:all'},{k:'ugult'}];
  const schedule=current=>c.schedule({current,mons:[],_calcSig:'fixture'}, {}, {}, 'test',{jobs,force:1});
  assert.equal(schedule(false).need,1);
  assert.deepStrictEqual(posted,['ugult']);
  context.testMessage({data:{t:'idle',gen:c.gen}});
  assert.equal(schedule(true).need,4);
  assert(posted.includes('ugday'));
  console.log('PASS: cache load and 2,000 worker results stay bounded; tags reference retained entries');
})().catch(e=>{console.error(e);process.exitCode=1});
