
const fs=require('fs'),vm=require('vm'),path=require('path');
const W='work-042';
const mkEl=()=>{const f=function(){};const el=new Proxy(f,{get(t,k){if(k===Symbol.toPrimitive)return()=>'';if(k==='then')return undefined;if(k==='length')return 0;if(k==='style'||k==='dataset'||k==='classList')return new Proxy({},{get:(a,b)=>b==='contains'?()=>false:()=>{},set:()=>true});if(k==='innerHTML'||k==='textContent'||k==='value'||k==='innerText')return t['_'+String(k)]||'';if(k==='querySelectorAll'||k==='children')return ()=>[];if(k==='getBoundingClientRect')return()=>({left:0,top:0,width:0,height:0,right:0,bottom:0});return t[k]||mkEl()},set(t,k,v){t['_'+String(k)]=v;t[k]=v;return true},apply(){return mkEl()}});return el};
const store={};
const doc=mkEl();doc.addEventListener=()=>{};doc.querySelector=()=>mkEl();doc.querySelectorAll=()=>[];doc.getElementById=()=>mkEl();doc.createElement=()=>mkEl();doc.hidden=false;doc.documentElement=mkEl();doc.body=mkEl();doc.head=mkEl();
const errors=[];
const ctx={console:{log:()=>{},warn:()=>{},error:(...a)=>errors.push('console.error '+a.map(String).join(' ').slice(0,200)),info:()=>{}},JSON,Math,Date,Object,Array,String,Number,Boolean,Map,Set,WeakMap,Promise,RegExp,Error,Symbol,Intl,URL,URLSearchParams,TextEncoder,TextDecoder,parseInt,parseFloat,isNaN,isFinite,encodeURIComponent,decodeURIComponent,Uint8Array,Float64Array,Int32Array,ArrayBuffer,structuredClone,
 setTimeout:(f,t)=>{if(!ctx.__sync)return 0;return 0},clearTimeout:()=>{},setInterval:()=>0,clearInterval:()=>{},requestAnimationFrame:()=>0,cancelAnimationFrame:()=>{},queueMicrotask,
 document:doc,navigator:{userAgent:'Mozilla/5.0 (Android 14; Mobile) Firefox',language:'zh-CN',hardwareConcurrency:4},
 location:{href:'moz-extension://x/planner.html?embed=1',search:'?embed=1',hash:'',hostname:'x',origin:'x'},
 localStorage:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}},
 sessionStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}},
 performance:{now:()=>Date.now()},innerWidth:400,innerHeight:800,scrollY:0,scrollTo:()=>{},getComputedStyle:()=>({}),matchMedia:()=>({matches:false,addEventListener:()=>{}}),
 fetch:async u=>{const p=String(u).replace(/^.*?(data\/)/,W+'/data/');let txt;try{txt=fs.readFileSync(p,'utf8')}catch(e){return {ok:false,json:async()=>{throw e},text:async()=>''}}return {ok:true,json:async()=>JSON.parse(txt),text:async()=>txt}},
 Worker:class{constructor(){}postMessage(){}terminate(){}},Notification:{permission:'denied'},
 chrome:{runtime:{getURL:x=>x,getManifest:()=>({version:'0.4.13'}),sendMessage:()=>Promise.resolve({}),onMessage:{addListener:()=>{}}},storage:{local:{get:(k,cb)=>{const o={};cb&&cb(o);return Promise.resolve(o)},set:()=>Promise.resolve(),remove:()=>{}},onChanged:{addListener:()=>{}}},tabs:{}},
 addEventListener:()=>{},removeEventListener:()=>{},postMessage:()=>{},parent:null,
};
ctx.window=ctx;ctx.self=ctx;ctx.globalThis=ctx;ctx.parent=ctx;ctx.browser=undefined;ctx.CSS={escape:x=>x};ctx.__sync=false;
vm.createContext(ctx);
const files=['reminders.js','config.js','glue.js','core.js','calc.js','bloc.js','compute.js','cache.js','giant.js','app.js'];
for(const f of files){try{vm.runInContext(fs.readFileSync(path.join(W,f),'utf8'),ctx,{filename:f})}catch(e){errors.push('LOAD '+f+': '+e.name+': '+e.message)}}
(async()=>{for(let k=0;k<40;k++)await new Promise(r=>setImmediate(r));console.error('loaded; errors:',errors.length);for(const e of errors)console.error(e);console.error('PCJ?',typeof ctx.PCJ,'CACHE?',typeof ctx.PCP_CACHE,'PCC?',typeof ctx.PCC);})();
