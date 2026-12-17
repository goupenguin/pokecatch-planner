// Private Google-owned Apps Script relay. Only a fixed configured trainer is accepted.
'use strict';
globalThis.PCDriveAuto=(()=>{
  const endpoint=v=>typeof v==='string'&&/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,250}\/exec$/.test(v);
  const key=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
  const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
  async function sign(secret,fields){
    const bytes=new Uint8Array(secret.match(/../g).map(x=>parseInt(x,16)));
    const k=await crypto.subtle.importKey('raw',bytes,{name:'HMAC',hash:'SHA-256'},false,['sign']);
    return hex(await crypto.subtle.sign('HMAC',k,new TextEncoder().encode(fields.join('\n'))));
  }
  async function upload(cfg,id,row,request=fetch,now=Date.now()){
    if(!endpoint(cfg.url)||!key(cfg.secret)||!/^[a-f0-9]{20}$/.test(id)||!/^[a-f0-9]{64}$/.test(row.digest)||
       !Number.isSafeInteger(row.at)||typeof row.raw!=='string'||new Blob([row.raw]).size>5000000)throw Error('同步设置或存档无效');
    const fields=[id,row.at,row.digest,now];
    const mac=await sign(cfg.secret,fields);
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),20000);
    try{
      const res=await request(cfg.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},
        body:JSON.stringify({id,at:row.at,digest:row.digest,now,mac,raw:row.raw}),signal:abort.signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});
      if(!res.ok)throw Error('HTTP');
      if(res.url&&!/^https:\/\/script\.(google\.com|googleusercontent\.com)\//.test(res.url))throw Error('redirect');
      const r=await res.json();
      if(r?.ok!==true||r.digest!==row.digest||r.at!==row.at||r.id!==id||
         !/^[a-f0-9]{64}$/.test(r.mac||'')||r.mac!==await sign(cfg.secret,['ack',...fields]))throw Error('receipt');
      return {at:row.at,digest:row.digest,confirmed:Date.now()};
    }catch(_){throw Error('未取得云端校验回执，下次备份重试')}
    finally{clearTimeout(timer)}
  }
  return {endpoint,key,sign,upload};
})();
