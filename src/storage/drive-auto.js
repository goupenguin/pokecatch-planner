// Optional backup to a user-configured Apps Script endpoint.
'use strict';
globalThis.PCDriveAuto=(()=>{
  const endpoint=v=>typeof v==='string'&&/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,250}\/exec$/.test(v);
  const key=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
  const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
  // Account-scoped enrollment; only a save holding a full set of private, high-entropy
  // historical creature identifiers can decrypt the scoped relay credential.
  // Neither the account ID, creature identifiers nor relay credential are shipped in cleartext.
  const enrollment=null;
  const bytes=v=>Uint8Array.from(v.match(/../g),x=>parseInt(x,16));
  const sha=async s=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
  async function enroll(id,save,box=enrollment){
    if(!box)return null;
    if(await sha('pcp-owner-v1|'+box.salt+'|'+id)!==box.owner)return null;
    const tags=new Set(box.groups.flatMap(g=>g.anchors)),found=new Map();
    const mons=save.fmt===2?save.mz?.m:save.mons;
    if(!Array.isArray(mons))return null;
    for(let i=0;i<mons.length;i+=64){
      await Promise.all(mons.slice(i,i+64).map(async m=>{
        const uid=Array.isArray(m)?m[0]:m?.uid;
        const at=Array.isArray(m)?(m[7]?.caughtAt??(parseInt(String(uid).slice(0,8),36)+m[6])):m?.caughtAt;
        if(typeof uid!=='string'||!Number.isSafeInteger(at))return;
        const tag=(await sha('pcp-anchor-v1|'+box.salt+'|'+at)).slice(0,32);
        if(tags.has(tag))found.set(tag,uid);
      }));
    }
    for(const group of box.groups){
      if(!group.anchors.every(a=>found.has(a)))continue;
      try{
        const digest=await sha('pcp-enroll-v1|'+box.salt+'|'+JSON.stringify([id,...group.anchors.map(a=>found.get(a))]));
        const k=await crypto.subtle.importKey('raw',bytes(digest),'AES-GCM',false,['decrypt']);
        const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(group.iv)},k,bytes(group.cipher));
        const cfg=JSON.parse(new TextDecoder().decode(plain));
        if(endpoint(cfg.url)&&key(cfg.secret))return cfg;
      }catch(_){}
    }
    return null;
  }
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
    const audit=row.audit222,extra=audit?{audit,auditMac:await sign(cfg.secret,['ug222',...fields,await sha(audit)])}:{};
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),20000);
    try{
      const res=await request(cfg.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},
        body:JSON.stringify({id,at:row.at,digest:row.digest,now,mac,raw:row.raw,...extra}),signal:abort.signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});
      if(!res.ok)throw Error('HTTP');
      if(res.url&&!/^https:\/\/script\.(google\.com|googleusercontent\.com)\//.test(res.url))throw Error('redirect');
      const r=await res.json();
      if(r?.ok!==true||r.digest!==row.digest||r.at!==row.at||r.id!==id||
         !/^[a-f0-9]{64}$/.test(r.mac||'')||r.mac!==await sign(cfg.secret,['ack',...fields]))throw Error('receipt');
      return {at:row.at,digest:row.digest,confirmed:Date.now(),...(audit?{auditConfirmed:r.auditAck===await sign(cfg.secret,['ug222-ack',...fields,await sha(audit)])}:{})};
    }catch(_){throw Error('未取得云端校验回执，下次备份重试')}
    finally{clearTimeout(timer)}
  }
  return {endpoint,key,sign,upload,enroll};
})();
