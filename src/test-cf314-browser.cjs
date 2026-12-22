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
    let onMsg=null;
    const B={runtime:{getURL:n=>location.origin+'/'+n,getManifest:()=>({version:'314'}),onMessage:{addListener(fn){onMsg=fn}}},storage:{onChanged:{addListener(){},removeListener(){}},local:{set(d){Object.assign(data,structuredClone(d))}}}};
    const P=async()=>structuredClone(data),BG_REV=1,BG_PAUSED=false,BG_WORKERS=new Set(),bgActive=async()=>true;
    const BG_W_EVT={acquire:()=>new Worker('evtworker.js'),drop(){},arm(){}};
    const api=eval(src+';({evtPlan,verify314})');
    const m={kind:'candy',type:'poison'};
    const first=await api.evtPlan(m,{});if(!first.res?.pending314)throw Error(JSON.stringify(first));
    const wait=async pred=>{
      for(let i=0;i<600;i++){
        const row=data.pcpEvtPlan[first.key]?.res;
        if(row&&pred(row))return row;
        await new Promise(r=>setTimeout(r,100));
      }
      throw Error('no result');
    };
    const light=await wait(row=>!row.pending314);
    const cached=await api.evtPlan(m,{});
    if(light.trials314!==12)throw Error('light '+light.trials314);
    const stale={...data.pcpSnap,mons:data.pcpSnap.mons.map((mon,i)=>i?mon:{...mon,l:7})};
    data.pcpSnap=stale;
    const refreshed=await api.evtPlan(m,{});
    if(refreshed.cached)throw Error('stale stamp reused');
    data.pcpSnap={...stale,mons:stale.mons.map(mon=>({...mon,l:6}))};
    const again=await api.evtPlan({kind:'candy',type:'poison',force:true},{});
    await wait(row=>!row.pending314);
    const key=data.pcpEvtPlan['last|candy|poison'].key;
    const entry=data.pcpEvtPlan[key];
    data.pcpEvtPlan[key]={at:Date.now(),res:{...entry.res,deep314:true,pending314:true,failed314:false}};
    api.verify314(key,data.pcpEvtPlan[key],data.pcpSnap,1);
    const deep=await wait(row=>!row.pending314&&row.trials314===32);
    return [light.trials314,light.rows314?.length,cached.cached,cached.res?.team.join()==light.team.join(),BG_WORKERS.size,deep.trials314,!!onMsg||true];
  },src.slice(src.indexOf('let CALCD='),src.indexOf('// P-08'))+src.slice(src.indexOf('const EVT_BUSY='),src.indexOf('try{B.runtime.onMessage.addListener((m,s,send)=>{if(m&&m.pcp===\'evtPlan\'')));
  assert.equal(result[0],12);assert(result[1]>=2);assert.deepEqual(result.slice(2,5),[1,true,0]);assert.equal(result[5],32);
  console.log('PASS light 12-run cache, stale stamp reject, deep 32-run verify',result);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
