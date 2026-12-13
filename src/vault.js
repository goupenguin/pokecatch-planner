// Extension-private IndexedDB. No website data other than the one game save.
// Each game profile is independent. Only a user-selected directory is writable.
'use strict';
(()=>{
const api=globalThis.browser||globalThis.chrome;
const period=900000;
const hash=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),x=>x.toString(16).padStart(2,'0')).join('');
let database;
function db(){
  if(!database)database=new Promise((resolve,reject)=>{
    const q=indexedDB.open('pcp-save-v1',1);
    q.onupgradeneeded=()=>q.result.createObjectStore('profiles');
    q.onerror=()=>{database=null;reject(q.error)};
    q.onsuccess=()=>{q.result.onversionchange=()=>{q.result.close();database=null};resolve(q.result)};
  });
  return database;
}
async function transaction(key,change){
  const conn=await db();
  return new Promise((resolve,reject)=>{
    const tx=conn.transaction('profiles',change?'readwrite':'readonly'),store=tx.objectStore('profiles');
    const req=key?store.get(key):store.getAll();
    let value;
    req.onsuccess=()=>{
      value=req.result;
      if(change){
        value=change(value);
        if(value)store.put(value,key);
      }
    };
    tx.oncomplete=()=>resolve(value);
    tx.onabort=()=>reject(tx.error||Error('无法写入本机备份'));
  });
}
async function inspect(raw){
  if(typeof raw!=='string'||!raw.length||raw.length>16000000)throw Error('存档大小异常');
  const save=JSON.parse(raw),trainer=save?.trainer;
  const mons=save?.fmt===2?save.mz?.m:save?.mons;
  if(!(trainer?.id||trainer?.since)||!save.adv||!Array.isArray(mons)||!mons.length)throw Error('存档信息不完整');
  const id=(await hash(JSON.stringify([trainer.id,trainer.since]))).slice(0,20);
  const name=String(trainer.name||'训练家').slice(0,30);
  return {id,name,count:mons.length,digest:await hash(raw)};
}
async function verified(row){
  if(!row||typeof row.raw!=="string"||await hash(row.raw)!==row.digest)throw Error('备份校验失败');
  return row.raw;
}
async function audit(p,folder){
  const errors=[];
  for(const row of p.rows){
    try{
      const text=folder?await (await (await p.folder.getFileHandle(fileName(p,row))).getFile()).text():row.raw;
      const checked=await inspect(text);
      if(checked.id!==p.id||checked.digest!==row.digest||checked.count!==row.count)throw Error();
    }catch(_){errors.push(row.slot)}
  }
  return errors.length?'未通过的备份位 '+errors.join('、'):p.rows.length+' 份均可读取，内容校验一致';
}
const fileName=(p,row)=>'pcp-'+p.id+'-'+p.device+'-'+row.slot+'.json';
async function mirror(id,all=false){
  const profile=await transaction(id);
  if(!profile?.folder)return;
  const {folder,device}=profile;
  let status;
  try{
    if(await folder.queryPermission({mode:'readwrite'})!=='granted')throw Error('需重新选择同步目录');
    const files=all||profile.status?.error?profile.rows.slice().reverse():[profile.rows[0]];
    for(const row of files){
      const text=await verified(row),checked=await inspect(text);
      if(checked.id!==id||checked.count!==row.count)throw Error('备份身份或数量不一致，停止同步');
      const file=await folder.getFileHandle(fileName(profile,row),{create:true});
      const writable=await file.createWritable();
      try{await writable.write(text);await writable.close()}
      catch(e){await writable.abort().catch(()=>{});throw e}
      if(await hash(await (await file.getFile()).text())!==row.digest)throw Error('目录回读失败');
    }
    status={written:profile.rows[0].at};
  }catch(e){status={error:e.name==='Error'?e.message:'写入失败，请重选目录'} }
  await transaction(id,p=>p?.device===device?{...p,status}:null);
}
async function snapshot(raw){
  const {id,name,count,digest}=await inspect(raw);
  let retry=false;
  const result=await transaction(id,p=>{
    retry=!!(p?.folder&&p.status?.error);
    const last=p?.rows?.[0];
    const at=Date.now();
    if(last&&at>=last.at&&at-last.at<period)return;
    if(p?.rows?.some(r=>r.digest===digest&&r.raw===raw))return;
    const repair=p?.rows?.find(r=>r.digest===digest);
    const slot=repair?.slot||(p?.rows?.length===3?p.rows[2].slot:[1,2,3].find(k=>!p?.rows?.some(r=>r.slot===k)));
    const row={at,count,digest,slot,raw};
    return {...p,id,name,rows:[row,...(p?.rows||[]).filter(r=>r.slot!==slot).slice(0,2)]};
  });
  if(result?.folder)await mirror(id);
  else if(!result&&retry)await mirror(id,true);
  return {ok:true,changed:!!result};
}
const root=globalThis.document?.getElementById('pcpVault');
if(!root){
  api.runtime.onMessage.addListener((m,sender,send)=>{
    if(m?.pcp!=='backupSave'||sender.id!==api.runtime.id||sender.frameId!==0||
       !sender.url?.startsWith('https://pokecatch-online.app/'))return;
    snapshot(m.raw).then(send,()=>send({ok:false}));
    return true;
  });
  return;
}
const el=(parent,tag,label)=>{
  const n=document.createElement(tag);n.textContent=label;parent.append(n);return n;
};
const fmt=t=>new Date(t).toLocaleString('zh-CN',{hour12:false});
const notice=document.getElementById('status');
function button(parent,label,fn){
  const btn=el(parent,'button',label);
  btn.onclick=async()=>{
    btn.disabled=true;notice.textContent='';
    try{await fn()}
    catch(e){if(e.name!=='AbortError')notice.textContent=e.name==='Error'?e.message:'操作失败，请检查文件权限'}
    finally{btn.disabled=false}
  };
}
async function download(row,id){
  const raw=await verified(row),checked=await inspect(raw);
  if(checked.id!==id||checked.count!==row.count)throw Error('训练家或数量不一致，未下载');
  const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='pcp-'+id+'-'+row.at+'.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
// No network or account access. The OS picker decides which provider receives the files.
async function shareCopies(p){
  const files=[];
  for(const row of p.rows){
    const raw=await verified(row),checked=await inspect(raw);
    if(checked.id!==p.id||checked.count!==row.count)throw Error('训练家或数量不一致，未发送');
    files.push(new File([raw],'pcp-'+p.id+'-'+row.at+'.json',{type:'application/json'}));
  }
  if(!files.length||!navigator.canShare({files}))throw Error('系统不支持分享这些文件，请使用校验并下载');
  await navigator.share({files,title:'Poke’Catch 存档备份'});
  notice.textContent='已交给系统分享，请在目标应用确认上传状态。';
}
async function render(){
  const profiles=await transaction();
  root.replaceChildren();
  if(!profiles.length)el(root,'p','尚无备份。打开游戏并进入存档，约 30 秒后刷新。');
  for(const p of profiles){
    const box=el(root,'section','');
    el(box,'h2',p.name+' · '+p.id.slice(-6)+' · '+p.rows.length+'/3');
    for(const row of p.rows){
      const line=el(box,'div','');
      el(line,'span',fmt(row.at)+' · '+row.count+' 只');
      button(line,'校验并下载',()=>download(row,p.id));
    }
    if(navigator.share&&navigator.canShare&&typeof File==='function'){
      button(box,'分享 '+p.rows.length+' 份到云盘',()=>shareCopies(p));
    }
    const report=el(box,'p','');
    button(box,'校验全部备份',async()=>{
      const current=await transaction(p.id);
      report.textContent='本机 · '+await audit(current,false);
      if(current.folder)report.textContent+=' / 同步目录 · '+await audit(current,true);
    });
    if(p.folder){
      el(box,'p',p.folder.name+' · '+(p.status?.error||(p.status?.written?'已写入 '+fmt(p.status.written):'等待写入')));
      button(box,'重试同步',async()=>{
        if(await p.folder.requestPermission({mode:'readwrite'})!=='granted')throw Error('未取得写入权限');
        await mirror(p.id,true);await render();
      });
      button(box,'断开目录',async()=>{
        await transaction(p.id,x=>({...x,folder:null,status:null}));await render();
      });
    }
    if(typeof showDirectoryPicker==='function')button(box,p.folder?'更换目录':'选择 Google Drive 同步目录',async()=>{
      const folder=await showDirectoryPicker({mode:'readwrite'});
      if(await folder.requestPermission({mode:'readwrite'})!=='granted')throw Error('未取得写入权限');
      await transaction(p.id,x=>({...x,folder,status:null,device:x.device||crypto.randomUUID().slice(0,12)}));
      await mirror(p.id,true);await render();
    });
  }
}
document.getElementById('refresh').onclick=()=>render().catch(()=>notice.textContent='无法读取本机备份');
document.getElementById('check').onchange=async e=>{
  const files=Array.from(e.target.files||[]).slice(0,3);
  if(!files.length)return;
  const results=[];
  for(const file of files){
    try{
      if(file.size>16000000)throw Error();
      const raw=await file.text(),{id,name,count,digest}=await inspect(raw);
      const same=(await transaction(id))?.rows.some(r=>r.digest===digest);
      results.push(name+' · '+count+' 只 · '+(same?'与本机备份一致':'格式可读，未匹配本机备份'));
    }catch(_){results.push('文件不完整或格式不符')}
  }
  notice.textContent=results.map((s,i)=>files.length===1?s:(i+1)+' · '+s).join('\n')+(e.target.files.length>3?'\n只校验前 3 份':'');
  e.target.value='';
};
document.getElementById('refresh').click();
})();
