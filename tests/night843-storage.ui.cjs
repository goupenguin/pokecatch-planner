'use strict';
// Real IndexedDB. Count values read by the userscript before the first request.
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const engine=process.env.ENGINE407||'chromium';
const source=fs.readFileSync('scripts/classic-user.template.js','utf8');
const adapter=source.slice(source.indexOf('const event=()=>'),source.indexOf("const noop=()=>{}"));
assert.ok(adapter.includes("indexedDB.open('pcp-local-script'"));
(async()=>{
  const b=await pw[engine].launch({headless:true});
  try{
    const p=await b.newPage();
    await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<html></html>'}));
    await p.goto('https://planner.test/');
    const result=await p.evaluate(async code=>{
      const open=Function('return (async()=>{'+code+';return {localStore,change,db}})()');
      const a=await open(),data={ordinary:{version:1},pcpNightWork843:{partial:true}};
      const keys=Array.from({length:230},(_,i)=>'pcpNight689_'+i);
      for(const [i,k] of keys.entries())data[k]={id:i,data:'b'.repeat(9000)};
      await a.localStore.set(data);a.db.close();
      const t=performance.now(),proto=IDBCursorWithValue.prototype,old=Object.getOwnPropertyDescriptor(proto,'value');
      let read=0;
      Object.defineProperty(proto,'value',{...old,get(){if(String(this.key).startsWith('pcpNight'))read++;return old.get.call(this)}});
      const get=IDBObjectStore.prototype.get;
      IDBObjectStore.prototype.get=function(key){if(String(key).startsWith('pcpNight'))read++;return get.call(this,key)};
      const {localStore:api,change,db}=await open();
      const startup=read,ms=Math.round(performance.now()-t),size=(await api.getKeys()).length;
      const selected=await api.get([keys[2],keys[4],'ordinary']);
      const first=read;
      const events=[];change.addListener((c,area)=>events.push([area,c[keys[2]]?.oldValue?.id,c[keys[2]]?.newValue?.id]));
      selected[keys[2]].id=-1;
      const ordinary=await api.get({ordinary:null,other:3});
      await api.set({[keys[2]]:{id:250},pcpNightWork843:null});
      const changed=await api.get([keys[2],'pcpNightWork843']);
      const orig=IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put=function(value,key){
        if(key===keys[2]){this.transaction.abort();throw Error('quota')}
        return orig.call(this,value,key);
      };
      let rejected=false;try{await api.set({pcpNightWork843:{partial:'must not commit'},[keys[2]]:{id:333}})}catch{rejected=true}
      IDBObjectStore.prototype.put=orig;
      const prior=await api.get([keys[2],'pcpNightWork843']);
      await api.remove(keys[2]);
      const after=await api.get(null);
      const gone=!(keys[2] in after)&&!(await api.getKeys()).includes(keys[2]);
      db.close();
      return {startup,first,size,ms,events,changed,prior,rejected,gone,ordinary,loaded:after[keys[229]].id};
    },adapter);
    console.log(engine,result);
    assert.equal(result.size,232);assert.equal(result.startup,0);assert.equal(result.first,2);
    assert.deepEqual(result.events,[['local',2,250],['local',250,undefined]]);
    assert.deepEqual(result.changed,result.prior);assert.equal(result.prior.pcpNightWork843,null);
    assert.equal(result.rejected,true);assert.equal(result.gone,true);assert.equal(result.loaded,229);
    assert.deepEqual(result.ordinary,{ordinary:{version:1},other:3});
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
