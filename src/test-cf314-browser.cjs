'use strict';
const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const p=await b.newPage();p.on('pageerror',e=>console.error(e.message));
  await p.route('**/*',r=>{
    const name=new URL(r.request().url()).pathname.slice(1);
    if(!name)return r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});
    if(!/^(data\/)?[\w.-]+\.(js|json)$/.test(name))return r.abort();
    return r.fulfill({path:'chrome/'+name,contentType:name.endsWith('.js')?'application/javascript':'application/json'});
  });
  await p.goto('https://example.test/');
  for(const f of ['core','calc','compute','cf','bloc'])await p.addScriptTag({url:'/'+f+'.js'});
  const src=fs.readFileSync('chrome/bg.js','utf8');
  const result=await p.evaluate(async src=>{
    const data={pcpSnap:{seed:{id:333,since:1},mons:[643,383,74451,150,64601,250,483,376].map((i,j)=>({i,u:j+1,s:true,l:6,r:0,w:'box'})),story:{chapter:85,unlocked:101,badges:[]},dexShiny:[],dexCaught:[]}};
    const B={runtime:{getURL:n=>location.origin+'/'+n,getManifest:()=>({version:'314'}),onMessage:{addListener(){}}},storage:{onChanged:{addListener(){},removeListener(){}},local:{set(d){Object.assign(data,structuredClone(d))}}}};
    const P=async()=>structuredClone(data),BG_REV=1,BG_PAUSED=false,BG_WORKERS=new Set(),bgActive=async()=>true;
    const BG_W_EVT={acquire:()=>new Worker('evtworker.js'),drop(){},arm(){}};
    const evt=eval(src+';evtPlan'),m={kind:'candy',type:'poison'};
    const first=await evt(m,{});if(!first.res?.pending314)throw Error(JSON.stringify(first));
    for(let i=0;i<600;i++){
      const row=data.pcpEvtPlan[first.key]?.res;
      if(!row.pending314){
        const other=await evt(m,{});
        return [row.trials314,row.rows314?.length,other.cached,other.res?.team.join()==row.team.join(),BG_WORKERS.size];
      }
      await new Promise(r=>setTimeout(r,100));
    }
    throw Error('no result');
  },src.slice(src.indexOf('let CALCD='),src.indexOf('// P-08'))+src.slice(src.indexOf('const EVT_BUSY='),src.indexOf('try{B.runtime.onMessage.addListener((m,s,send)=>{if(m&&m.pcp===\'evtPlan\'')));
  assert.equal(result[0],32);assert(result[1]>=2);assert.deepEqual(result.slice(2),[1,true,0]);
  console.log('PASS real quick worker -> replay worker -> cached team',result);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
