'use strict';
const {firefox}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const dirs=process.argv.slice(2).map(x=>path.resolve(x));
if(dirs.length!==2)throw Error('usage: node src/benchmark-ui220.cjs OLD NEW');
const med=rows=>rows.sort((a,b)=>a-b)[Math.floor(rows.length/2)];
(async()=>{
 const browser=await firefox.launch({headless:true});
 try{
  const results=[];
  for(const dir of dirs){
   const page=await browser.newPage({viewport:{width:360,height:810},timezoneId:'Asia/Shanghai'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.pathname==='/app.js'){
     const source=fs.readFileSync(path.join(dir,'app.js'),'utf8').replace('window.PCP_APP={setSnap,render,','window.PCP_APP={home,setSnap,render,');
     return route.fulfill({contentType:'text/javascript',body:source});
    }
    const file=path.join(dir,url.pathname);
    return url.origin==='http://localhost'&&/^\/[a-zA-Z0-9_./-]+$/.test(url.pathname)&&fs.existsSync(file)&&url.pathname!=='/'
      ?route.fulfill({path:file}):route.abort();
   });
   await page.addInitScript(()=>{
    window.testNow=Date.parse('2026-12-18T02:00:00+08:00');Date.now=()=>window.testNow;
    const memory={};window.browser={runtime:{id:'test',getURL:x=>location.origin+'/'+x,getManifest:()=>({version:'test'}),sendMessage:async()=>({}),onMessage:{addListener(){}}},storage:{local:{get:async()=>memory,set:async x=>Object.assign(memory,x),remove:async()=>{}},onChanged:{addListener(){}}}};
   });
   await page.goto('http://localhost/planner.html');
   await page.waitForFunction(()=>window.PCP_APP?.home&&window.PCP?.slim);
   const out=await page.evaluate(()=>{
    const ids=[445,149,373,376,530,385,6,9,3,130,212,68,248,151,150,383,384,382,94,249,250,25,70061,143,65,448,658];
    const raw={trainer:{since:111,id:27},adv:{unlocked:101,chapter:83,node:0,nodes:[{type:'wild',name:'Giant Chasm'}]},mons:ids.map((id,j)=>({id,uid:j+1,level:47+j,rank:j%5,shiny:j%3===0,taste:{h:'def',up:{atk:3,spe:2}}})),team:[1,2,3,4,5,6],mega:{},elite:{},wildN:100,lastTick:window.testNow};
    const snap=PCP.slim(raw,{});Object.assign(snap,{under:{extra:3,sent:6,slots:[],day:PCP.ugDate(),next:['flooded','dark','ancient','crystal'],best:150,used:{},regionBlocked:[],gems:{}},travelTo:['kanto','kalos','johto'],items:{'exp-candy-big':5},
      eggs:[{id:25,hatchAt:window.testNow+46750}],buffs:{shiny:{key:'starf-berry',until:window.testNow+90750}},tradeExp:window.testNow+150750});PCP_APP.setSnap(snap,'benchmark');
    let plans=0,todos=0;const plan=PCP.plan98,todo=PCR.todo;PCP.plan98=(...a)=>{plans++;return plan(...a)};PCR.todo=(...a)=>{todos++;return todo(...a)};
    const samples=[],hashes=[];
    for(let batch=0;batch<9;batch++){
     const start=performance.now();
     for(let i=0;i<600;i++){
      window.testNow+=1000;
      const html=PCP_APP.home();
      if(batch===0)hashes.push(html.match(/class="index106".*?<b>(.*?)<\/b>/g));
     }
     samples.push(performance.now()-start);
    }
    const beforeChange=plans;
    const changed={...snap,mons:snap.mons.map((m,i)=>i?m:{...m,l:m.l+1})};
    PCP_APP.setSnap(changed,'changed benchmark');window.testNow+=1000;hashes.push(PCP_APP.home().match(/class="index106".*?<b>(.*?)<\/b>/g));
    return {ms:samples.slice(2),plans,todos,changedPlans:plans-beforeChange,hashes};
   });
   assert.deepEqual(errors,[]);results.push(out);await page.close();
  }
  assert.equal(results[0].hashes.length,results[1].hashes.length);
  for(let i=0;i<results[0].hashes.length;i++)assert.deepEqual(results[0].hashes[i],results[1].hashes[i],'home output '+i);
  const values=results.map(x=>med(x.ms));
  assert.equal(results[0].changedPlans,6);assert.equal(results[1].changedPlans,6);
  const ratio=values[1]/values[0];
  assert.equal(results[0].todos,results[1].todos);assert(results[0].hashes.every(x=>x?.length));

  console.log(JSON.stringify({oldMs:values[0],newMs:values[1],ratio,oldPlans:results[0].plans,newPlans:results[1].plans,oldTodos:results[0].todos,newTodos:results[1].todos,changedPlans:results[1].changedPlans,hash:crypto.createHash('sha256').update(results[1].hashes.join('\n')).digest('hex')}));
  assert.ok(ratio<=.8,'home build time above target');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
