/* Standalone launcher. All executable code and battle data come from this file. */
(async function(){
'use strict';
const page=globalThis;
const active441=()=>document.documentElement.dataset.pcpInst&&!page.dispatchEvent(new Event('pcp-probe441',{cancelable:true}));
if(page.self!==page.top||page.__PCP_USERSCRIPT_3015_STABLE__||active441())return;
page.__PCP_USERSCRIPT_3015_STABLE__=true;
const version='__VERSION__',base=location.origin+'/__pcp_offline__/',nativeFetch=page.fetch.bind(page),NativeWorker=page.Worker;
const compressed='__BUNDLE__';
function decode600(text){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text);
  const raw=atob(text),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return bytes;
}
const binary=decode600(compressed);
const files=await new Response(new Blob([binary]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
if(active441())return; // An extension can start while the bundle decompresses.
// Restore the original byte grids once, before creating worker URLs.
__GRID_RESTORE__
const types={html:'text/html',json:'application/json',js:'text/javascript',css:'text/css',png:'image/png'};
const assets=Object.create(null);
function blob(src,type='text/javascript'){return URL.createObjectURL(new Blob([src],{type}))}
// ES2018 preserves the exact function source. Recover shared assets without
// evaluating strings or changing the page's synchronous script order.
const source600=Function.prototype.toString.call(localCode600).replace(/\r\n/g,'\n');
const start600=source600.indexOf('\n')+1;
for(const [name,entry] of Object.entries(files)){
  if(name.endsWith('.html'))continue;
  let s=entry;
  if(Array.isArray(entry)){
    const [start,end,qualifiers]=entry;
    s=source600.slice(start600+start,start600+end);
    for(const [offset,prefix] of qualifiers)s=s.slice(0,offset)+prefix+s.slice(offset);
    files[name]=s;
  }
  const ext=name.split('.').pop();
  assets[name]=blob(ext==='png'?decode600(s):s,types[ext]);
}
function local(url){
  const key=String(url?.url||url).replace(base,'').replace(/^\.\//,'').split('?')[0];
  return Object.hasOwn(assets,key)?assets[key]:null;
}
function get(url,opts){return nativeFetch(local(url)||url,opts)}
const header='const files403='+JSON.stringify(assets)+',base403='+JSON.stringify(base)+';\n'+
  'const fetch403=self.fetch.bind(self),import403=self.importScripts.bind(self);\n'+
  'function file403(x){const k=String(x.url||x).replace(base403,"").replace(/^\\.\\//,"").split("?")[0];return Object.hasOwn(files403,k)?files403[k]:null}\n'+
  'self.fetch=(u,o)=>fetch403(file403(u)||u,o);self.importScripts=(...a)=>import403(...a.map(u=>{const f=file403(u);if(!f)throw Error("Unsupported worker file");return f}));self.__PCP_BASE=base403;\n';
function localWorker403(url,candy=false){
  if(String(url).startsWith('blob:'))return new NativeWorker(url);
  const k=String(url).replace(base,'').split('?')[0];
  if(!Object.hasOwn(files,k)||!k.endsWith('.js'))throw Error('Worker missing');
  let text=files[k];
  if(candy&&k==='giant-worker.js')text=text.replace("importScripts('giant-engine.js')","importScripts('candy-engine.js')");
  const script=blob(header+text);
  const w=new NativeWorker(script);
  setTimeout(()=>{try{URL.revokeObjectURL(script)}catch(_){}},15000);
  return w;
}
const event=()=>{const listeners=new Set();return {listeners,addListener:f=>listeners.add(f),removeListener:f=>listeners.delete(f),hasListener:f=>listeners.has(f)}};
const store=Object.create(null),change=event(),messages=event();
// Two days of compressed forecasts can be much larger than the live
// settings. Keep their names for getKeys(), and fetch only requested cards.
const night843=k=>typeof k==='string'&&(k.startsWith('pcpNight689_')||k==='pcpNightWork843');
const deferred843=Symbol();
let db;
try{
  db=await new Promise((ok,no)=>{
    const req=indexedDB.open('pcp-local-script',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('planner');
    req.onerror=()=>no(req.error);req.onsuccess=()=>ok(req.result);
  });
  await new Promise((ok,no)=>{
    const tx=db.transaction('planner'),table=tx.objectStore('planner'),keys=table.getAllKeys();
    tx.oncomplete=()=>ok();tx.onabort=()=>no(tx.error);
    keys.onsuccess=()=>{
      for(const k of keys.result){
        if(night843(k)){store[k]=deferred843;continue}
        const req=table.get(k);req.onsuccess=()=>{store[k]=req.result};
      }
    };
  });
  if(!Object.keys(store).length)Object.assign(store,JSON.parse(localStorage.getItem('pcp-userscript-store-v1')||'{}'));
}catch{}
function publish843(changes){
  queueMicrotask(()=>{for(const fn of change.listeners)try{fn(changes,'local')}catch{}});
}
function update(changes){
  // Publish a card and clear its partial history only after the transaction
  // commits. On quota failure leave both the old card and checkpoint intact.
  if(db&&Object.keys(changes).some(night843))return new Promise((ok,no)=>{
    const tx=db.transaction('planner','readwrite'),table=tx.objectStore('planner');
    tx.onabort=()=>no(tx.error||Error('Storage write aborted'));
    tx.oncomplete=()=>{
      for(const [k,x] of Object.entries(changes)){
        if(x.newValue===undefined)delete store[k];
        else store[k]=night843(k)?deferred843:x.newValue;
      }
      publish843(changes);ok();
    };
    try{
      for(const [k,x] of Object.entries(changes)){
        if(x.oldValue===deferred843){
          const req=table.get(k);req.onsuccess=()=>{x.oldValue=req.result};
        }
        if(x.newValue===undefined)table.delete(k);else table.put(x.newValue,k);
      }
    }catch(err){try{tx.abort()}catch{}no(err)}
  });
  let tx;
  try{tx=db?.transaction('planner','readwrite').objectStore('planner')}catch{}
  for(const [k,x] of Object.entries(changes)){
    if(x.newValue===undefined){delete store[k];try{tx?.delete(k)}catch{}}
    else {store[k]=x.newValue;try{tx?.put(x.newValue,k)}catch{}}
  }
  publish843(changes);
}
const localStore={
  async updateCalc884(merge){
    const k='pcpCalcCache026';
    if(!db){
      const value=merge(store[k]);if(!value)return false;
      await localStore.set({[k]:value});return true;
    }
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('planner','readwrite'),table=tx.objectStore('planner'),req=table.get(k);
      let next;
      tx.onabort=()=>reject(tx.error||Error('Calculation cache write aborted'));
      req.onsuccess=()=>{
        try{next=merge(req.result);if(next)table.put(next,k)}
        catch(e){tx.abort();reject(e)}
      };
      tx.oncomplete=()=>{
        store[k]=next||req.result;
        publish843({[k]:{oldValue:req.result,newValue:store[k]}});
        resolve(!!next);
      };
    });
  },
  async getKeys(cb){const keys=Object.keys(store);cb?.(keys);return keys},
  async get(q,cb){
    const out={},cold=[];
    for(const k of q==null?Object.keys(store):typeof q==='string'?[q]:Array.isArray(q)?q:Object.keys(q)){
      if(store[k]===deferred843||db&&k==='pcpCalcCache026')cold.push(k);
      else if(Object.hasOwn(store,k))out[k]=store[k];else if(q&&!Array.isArray(q)&&typeof q==='object')out[k]=q[k];
    }
    const copy=structuredClone(out);
    if(cold.length)await new Promise((ok,no)=>{
      const tx=db.transaction('planner'),table=tx.objectStore('planner');
      tx.onabort=()=>no(tx.error);tx.oncomplete=()=>ok();
      for(const k of cold){
        const req=table.get(k);req.onsuccess=()=>{if(req.result!==undefined)copy[k]=req.result};
      }
    });
    cb?.(copy);return copy;
  },
  async set(o,cb){const task=update(Object.fromEntries(Object.entries(structuredClone(o)).map(([k,v])=>[k,{oldValue:store[k],newValue:v}])));if(task)await task;cb?.()},
  async remove(keys,cb){const task=update(Object.fromEntries((Array.isArray(keys)?keys:[keys]).map(k=>[k,{oldValue:store[k]}])));if(task)await task;cb?.()}
};
const noop=()=>{},id='pcplanner-userscript',tab={id:1,active:true,url:location.href};
function sendMessage(msg,cb,senderUrl){
  return new Promise(resolve=>{
    let sent=false,wait=false;
    const respond=value=>{if(sent)return;sent=true;if(typeof cb==='function')cb(value);resolve(value)};
    for(const fn of messages.listeners)try{
      const r=fn(msg,{id,tab,url:senderUrl||location.href,frameId:0},respond);
      if(r===true)wait=true;else if(r?.then){wait=true;r.then(x=>{if(x!==undefined)respond(x)},()=>respond())}
    }catch{}
    // A background listener can claim the request asynchronously (notably the
    // underground reader, whose private list must stay in memory).
    if(!sent&&!wait&&(msg?.pcp==='readFriends570'||msg?.pcp==='readFriendsAnyTab584')){
      respond(pageFriends662(msg.owner,'cards'));
    }else if(!wait)respond();else if(!sent)setTimeout(respond,45000);
  });
}
const runtime={id,onMessage:messages,onInstalled:event(),onStartup:event(),getManifest:()=>({version,manifest_version:2}),reload:noop,
  getURL:k=>k.endsWith('.png')?assets[k]:base+k,localWorker403,sendMessage};
const api={storage:{local:localStore,onChanged:change},runtime,tabs:{getCurrent:async()=>tab,get:async()=>tab,query:async()=>[tab],create:async()=>null,onActivated:event(),sendMessage:(_,q)=>sendMessage(q)},
  action:{onClicked:event()},browserAction:{onClicked:event()},alarms:{create:noop,clear:async()=>{},getAll:async()=>[],onAlarm:event()},notifications:{create:async()=>null}};

// No tab permissions in the userscript. Only operate on the popup opened by
// this click and the current game. Refuse to proceed if focus cannot be verified.
const saveKey588='gachamon-save-v1',bonuses588=[0,3,6,10,15];
const sandbox588=page.window||page;
function roots588(){
  const roots=new Set();
  try{if(typeof unsafeWindow!=='undefined'&&unsafeWindow)roots.add(unsafeWindow)}catch{}
  try{if(sandbox588.wrappedJSObject)roots.add(sandbox588.wrappedJSObject)}catch{}
  roots.add(sandbox588);roots.add(page);
  return [...roots];
}
function pageFriends662(owner,kind){
  if(!owner||page.navigator?.onLine===false||sandbox588.ONLINE===0)return {ok:false,cards:[]};
  try{
    for(const root of roots588()){
      if(!root.Cloud?.friends?.loaded)continue;
      const result=page.PCP?.friendPage662?.(owner,kind,root);
      if(result?.ok)return result;
      break;
    }
  }catch{}
  return {ok:false,cards:[]};
}
// Compatibility helper for manual offline previews only. Never use snapshot
// copies to answer a live request from the planner.
function readBattleLoans588(){
  const roots=roots588(),cards=[];
  try{
    for(const root of roots){
      if(!root.Cloud?.friends?.loaded)continue;
      const owner=page.PCP?.ugOwner?.({seed:root.Game?.S?.trainer});
      const data=pageFriends662(owner,'cards');
      if(data.ok)return data.cards;
      break;
    }
  }catch{}
  try{
    let raw;
    for(const root of roots){
      try{raw=root.localStorage?.getItem(saveKey588)}catch{continue}
      if(raw!=null)break;
    }
    if(!raw)return [];
    const save=JSON.parse(raw);
    // Raw game saves use fl. Reuse the core's anonymizer for those copies.
    const copies=save?.ugLend440?.copies??page.PCP?.ugLendSave440?.(save?.fl)?.copies;
    const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,Number.isFinite(+x)?+x:lo));
    for(const [k,c] of Object.entries(copies||{})){
      // Only snapshot keys are anonymous. Never echo a raw f:<uid>:<slot>.
      if(!/^[\w-]+$/.test(k)||!c||!Number.isInteger(+c.i))continue;
      const tier=Math.round(clamp(c.tier,0,4));
      const bonus=Number.isFinite(+c.bonus)?clamp(c.bonus,0,15):bonuses588[tier];
      cards.push({key:'snap:'+k,i:+c.i,l:Math.round(clamp(c.l??100,1,100)),r:Math.round(clamp(c.r,0,5)),
        s:+!!c.s,sb:c.sb!=null&&Number.isFinite(+c.sb)?clamp(c.sb,0,20):10,tier,bonus});
    }
    return cards;
  }catch{return []}
}
page.__pcpLoanBridge588=Object.freeze({readBattleLoans588});

// Storage is a WebIDL named-property object. Guard the method where it is
// defined, never assign to a storage key. Overlapping calls share the guard.
const guards588=new WeakMap();
function guardSave588(storage){
  let owner=storage;
  while(owner&&!Object.hasOwn(owner,'setItem'))owner=Object.getPrototypeOf(owner);
  if(!owner)return noop;
  let guard=guards588.get(owner);
  if(!guard){
    const desc=Object.getOwnPropertyDescriptor(owner,'setItem');
    const guarded=function(key,...args){
      if(String(key)===saveKey588)throw Error('Read-only game save');
      return desc.value.call(this,key,...args);
    };
    Object.defineProperty(owner,'setItem',{...desc,value:guarded});
    guard={desc,guarded,count:0};guards588.set(owner,guard);
  }
  guard.count++;
  return ()=>{
    if(--guard.count)return;
    guards588.delete(owner);
    if(owner.setItem===guard.guarded)Object.defineProperty(owner,'setItem',guard.desc);
  };
}
// The bundled MAIN readers close over this local binding. Select the page
// window only during their call, without eval or writing globals to the game.
let window=sandbox588;
async function execute588({func,args,files,file}={}){
  if(files||file||typeof func!=='function')return [];
  const roots=roots588(),restore=[];
  try{
    for(const storage of new Set(roots.map(root=>root.localStorage)))if(storage)restore.push(guardSave588(storage));
    const previous=window;
    let result;
    try{
      window=roots[0];
      if(roots.length>1)for(const root of roots){
        try{if(root.Cloud?.friends?.loaded){window=root;break}}catch{}
      }
      result=func(...(args||[]));
    }finally{window=previous}
    if(result?.then)result=await result;
    return [{result}];
  }finally{for(const release of restore)release()}
}
api.scripting={executeScript:execute588};
api.tabs.executeScript=async (id,details)=> (await execute588(details??id)).map(x=>x.result);

let planner588;
window.addEventListener('message',e=>{
  if(e.data?.pcp!=='request-friends584'||!planner588?.tk||e.data.tk!==planner588.tk||
     e.source!==planner588.frame.contentWindow||!e.source||e.origin!==location.origin)return;
  // game.js also handles this message in extensions. Reply only once here.
  e.stopImmediatePropagation();
  const {owner,requestId}=e.data;
  if(!owner||typeof requestId!=='string'||!requestId||requestId.length>80)return;
  const result=pageFriends662(owner,'cards');
  e.source.postMessage({pcp:'friends584',tk:planner588.tk,owner,requestId,ok:!!result.ok,
    cards:result.cards||[],nextIn:result.nextIn??null},location.origin);
},true);
runtime.openPlanner403=(frame,params)=>{
  const panel={frame,tk:new URLSearchParams(params).get('tk')};
  planner588=panel;
  const hooks=[],ev={addListener(fn){hooks.push(fn);change.addListener(fn)},removeListener(fn){change.removeListener(fn)}};
  const frameApi={...api,storage:{local:localStore,onChanged:ev}};
  const frameEvent=event();
  frameApi.runtime={...runtime,sendMessage:(msg,cb)=>sendMessage(msg,cb,base+'planner.html'),onMessage:{addListener(fn){frameEvent.addListener(fn);messages.addListener(fn)},removeListener(fn){messages.removeListener(fn)}}};
  const off=()=>{if(planner588===panel)planner588=null;for(const fn of hooks)change.removeListener(fn);for(const fn of frameEvent.listeners)messages.removeListener(fn)};
  Object.defineProperty(frame,'_pcpLocal',{configurable:true,value:{api:frameApi,params,localWorker403,get,off}});
  const setup=blob('(()=>{const a=frameElement._pcpLocal;window.browser=a.api;window.chrome=a.api;window.fetch=a.get;window.Worker=a.localWorker403;window.pcpQuery403=a.params;window.addEventListener("pagehide",a.off,{once:true})})()');
  let html=files['planner.html'].replace(/(src|href)="([\w.\/-]+)"/g,(m,attr,k)=>Object.hasOwn(assets,k)?attr+'="'+assets[k]+'"'+(k.endsWith('.js')?' data-pcp-file="'+k+'"':''):m);
  html=html.replace('<head>','<head><script src="'+setup+'"></script>');
  frame.addEventListener('load',()=>URL.revokeObjectURL(setup),{once:true});frame.srcdoc=html;
};
function localCode600(){
__LOCAL_CODE__
}
localCode600();
})().catch(()=>console.warn('规划器未能载入，请检查浏览器版本和脚本安装情况。'));
