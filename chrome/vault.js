// Extension-private IndexedDB. No website data other than the one game save.
// Each game profile is independent. Optional signed auto-backup is off until explicitly bound.
'use strict';
(()=>{
const api=globalThis.browser||globalThis.chrome;
const period=900000, cloudPeriod=1800000;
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
// Check deployment ownership in the same write transaction as enrollment.
// Ordinary save checks still read a single trainer, never the whole vault.
async function transaction(key,change,pair){
  const conn=await db();
  return new Promise((resolve,reject)=>{
    const tx=conn.transaction('profiles',change?'readwrite':'readonly'),store=tx.objectStore('profiles');
    const req=key&&!pair?store.get(key):store.getAll();
    let value;
    req.onsuccess=()=>{
      value=pair?req.result.find(p=>p.id===key):req.result;
      if(change){
        const taken=pair&&req.result.some(p=>p.id!==key&&p.autoDrive?.enabled&&
          (p.autoDrive.url===pair.url||p.autoDrive.secret===pair.secret));
        value=change(value,taken);
        if(value)store.put(value,key);
      }
    };
    tx.oncomplete=()=>resolve(value);
    tx.onabort=()=>reject(tx.error||Error('无法写入本机备份'));
  });
}
async function inspect(raw,includeSource=false){
  if(typeof raw!=='string'||!raw.length||raw.length>16000000)throw Error('存档大小异常');
  const save=JSON.parse(raw),trainer=save?.trainer;
  const mons=save?.fmt===2?save.mz?.m:save?.mons;
  if(!(trainer?.id||trainer?.since)||!save.adv||!Array.isArray(mons)||!mons.length)throw Error('存档信息不完整');
  const id=(await hash(JSON.stringify([trainer.id,trainer.since]))).slice(0,20);
  const name=String(trainer.name||'训练家').slice(0,30);
  return {id,name,count:mons.length,digest:await hash(raw),...(includeSource?{save}:{})};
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
// Serialize uploads by trainer. A second manual click waits for the
// preceding receipt and re-reads the newest row instead of trusting it.
const autoBusy=new Map(),checkedPair=new Map();
const currentRow=p=>p?.autoDrive?.pending||p?.staged||p?.rows?.[0];
function autoSync(id,force=false,observed,checked){
  const prev=autoBusy.get(id),binding=observed?.autoDrive?.binding,digest=currentRow(observed)?.digest;
  if(prev&&prev.binding===binding&&prev.digest===digest){
    if(!force||prev.force)return prev.op;
    // A manual save can bypass the automatic schedule. If this check
    // already attempted the upload, share its receipt or retry deadline.
    return prev.op.then(r=>r.cloud==='pending'?autoSync(id,true,observed,checked):r);
  }
  const op=(prev?prev.op.catch(()=>{}):Promise.resolve()).then(()=>uploadLatest(id,force,prev?null:observed,binding,digest,checked));
  autoBusy.set(id,{binding,digest,force,op});
  return op.finally(()=>{if(autoBusy.get(id)?.op===op)autoBusy.delete(id)});
}
function gameTime(row){
  // A clock correction can make a previously future-dated save valid.
  if(row?.gameAt!==undefined&&!row.invalidTime)return row.gameAt;
  try{return stamp(JSON.parse(row.raw).updatedAt)}catch(_){return 0}
}
function stamp(t){
  return Number.isSafeInteger(t)&&t>0&&t<=Date.now()+300000?t:0;
}
function result421(cloud,cfg){
  const due=cfg?.retryAt||(cfg?.lastAttempt||0)+cloudPeriod;
  const left=due-Date.now();
  // The check on the game page also services the local 15-minute history.
  const nextMs=left>0&&left<period-5000?Math.max(1000,left):period;
  return {cloud,nextMs,nextAt:Date.now()+nextMs,confirmed:cfg?.receipt?.confirmed||0};
}
async function uploadLatest(id,force,observed,binding,requested,checked){
  // Reuse the read/write transaction's view on uncontended checks. The
  // binding and newest row are checked again before any network request.
  const p=observed||await transaction(id),cfg=p?.autoDrive,row=currentRow(p);
  if(!cfg?.enabled||cfg.binding!==binding||!row)return result421('disabled');
  // A queued click refers to the exact bytes that were observed. Never borrow
  // the receipt for a newer candidate which happened to replace that row.
  if(requested&&row.digest!==requested)return result421('pending',cfg);
  if(row.invalidTime&&!gameTime(row))return result421('invalid',cfg);
  if(cfg.receipt?.digest===row.digest)return result421('confirmed',cfg);
  const now=Date.now(),due=cfg.retryAt||(cfg.lastAttempt||0)+cloudPeriod;
  if(!force&&cfg.lastAttempt&&now>=cfg.lastAttempt&&now<due)return result421('pending',cfg);
  // Sign the game's own save time when available. A late upload from an
  // older device must not appear newer just because it was sent later.
  const gameAt=gameTime(row),at=gameAt||row.at;
  if(cfg.receipt?.gameAt&&(!gameAt||gameAt<=cfg.receipt.gameAt))return result421('older',cfg);
  const current=q=>q?.autoDrive?.enabled&&q.autoDrive.binding===cfg.binding;
  const attempt=crypto.randomUUID();
  let status,skipped,existing,reserved=false;
  try{
    // snapshot already inspected this exact immutable string. On a retry,
    // rebind or changed bytes, verify the stored payload independently.
    const info=checked&&checked.raw===row.raw?checked:await inspect(row.raw,true);
    if(info.id!==id||info.digest!==row.digest)throw Error('备份身份不匹配');
    if('updatedAt' in info.save&&(!gameAt||stamp(info.save.updatedAt)!==gameAt))return result421('invalid',cfg);
    let audit222;
    try{
      const a=(await api.storage.local.get('pcpUgAudit')).pcpUgAudit;
      if(a?.profile&&a.items?.length&&(await hash(a.profile)).slice(0,20)===id){
        const summary=JSON.stringify(a.items.slice(0,30));
        if(summary.length<64000)audit222=summary;
      }
    }catch(_){}
    // Re-check the binding *after* async checks and signing. A stop or a
    // newer save while they ran must prevent dispatch, not just hide the ack.
    const request=async(url,opts)=>{
      const check=checkedPair.has(id)&&checkedPair.get(id)===binding?null:cfg;
      const started=await transaction(id,(q,taken)=>{
        if(!current(q)){skipped='disabled';return}
        if(taken){skipped='conflict';return}
        const candidate=currentRow(q);
        if(candidate?.digest!==row.digest){skipped='pending';return}
        if(candidate.raw!==row.raw){skipped='invalid';return}
        const latest=q.autoDrive.receipt;
        if(latest?.digest===row.digest){skipped='confirmed';existing=q.autoDrive;return}
        if(latest?.gameAt&&(!gameAt||latest.gameAt>=gameAt)){skipped='older';return}
        return {...q,autoDrive:{...q.autoDrive,lastAttempt:now,attempt}};
      },check);
      if(!started)throw Error('备份状态已变更');
      reserved=true;checkedPair.set(id,binding);
      return fetch(url,opts);
    };
    const receipt=await PCDriveAuto.upload(cfg,id,{...row,at,audit222},request);
    status={receipt:{...receipt,gameAt},error:null,retryAt:0,fail:0};
  }catch(_){
    if(skipped)return result421(skipped,existing);
    const fail=Math.min(5,(cfg.fail||0)+1);
    status={error:'云端未确认',fail,lastAttempt:now,retryAt:Date.now()+Math.min(period,60000*2**(fail-1))};
  }
  // Two extension contexts may finish in a different order. Compare inside
  // the serial IDB write transaction and leave newer receipt/retry data intact.
  let unchanged;
  const done=await transaction(id,q=>{
    if(!current(q))return;
    const live=q.autoDrive,proof=live.receipt;
    const oldProof=proof&&(proof.digest===row.digest||
      (proof.gameAt?(!gameAt||gameAt<=proof.gameAt):at<=proof.at));
    if(oldProof||live.attempt!==(reserved?attempt:cfg.attempt)){
      unchanged=live;return;
    }
    return {...q,autoDrive:{...live,...status}};
  });
  if(unchanged)return result421(unchanged.receipt?.digest===row.digest?'confirmed':'pending',unchanged);
  if(!done)return result421('disabled');
  const latest=currentRow(done);
  const state=!status.receipt?'error':latest?.digest===status.receipt.digest?'confirmed':'pending';
  return result421(state,done.autoDrive);
}
const enrollmentChecked=new Map();
async function snapshot(raw,force=false){
  const at=Date.now();
  const {id,name,count,digest,save}=await inspect(raw,true);
  const gameAt=stamp(save.updatedAt);
  let ownerPair=null;
  if(PCDriveAuto.canEnroll&&(!enrollmentChecked.has(id)||Date.now()-enrollmentChecked.get(id)>=3600000)){
    enrollmentChecked.set(id,Date.now());
    const p=await transaction(id);
    if(!p?.privatePairSeen&&!p?.autoDrive)ownerPair=await PCDriveAuto.enroll(id,save).catch(()=>null);
  }
  let retry=false,auto=false,changed=false,older=false,observed;
  const result=await transaction(id,(p,taken)=>{
    observed=p;
    retry=!!(p?.folder&&p.status?.error);
    const enroll=ownerPair&&!taken&&!p?.privatePairSeen&&!p?.autoDrive;
    auto=!!(p?.autoDrive?.enabled||enroll);
    const last=p?.rows?.[0],prior=currentRow(p);
    if(prior&&prior.digest!==digest){
      const priorTime=gameTime(prior);
      // The server refuses conflicting content at a confirmed game time.
      // Local progress can still advance before the first confirmation.
      const conflict=gameAt&&p.autoDrive?.receipt?.gameAt===gameAt;
      if(priorTime&&(!gameAt||gameAt<priorTime)||gameAt===priorTime&&(at<prior.at||conflict)){
        older=true;return;
      }
    }
    let local=null, config=enroll?{enabled:true,...ownerPair,binding:crypto.randomUUID()}:p?.autoDrive;
    const row={at,count,digest,raw,gameAt,...(!gameAt&&'updatedAt' in save?{invalidTime:true}:{})};
    // Keep the 15-minute history separate from the latest candidate.
    if(!last||force||at<last.at||at-last.at>=period){
      if(!p?.rows?.some(r=>r.digest===digest&&r.raw===raw)){
        const repair=p?.rows?.find(r=>r.digest===digest);
        const slot=repair?.slot||(p?.rows?.length===3?p.rows[2].slot:[1,2,3].find(k=>!p?.rows?.some(r=>r.slot===k)));
        local={...row,slot};changed=true;
      }
    }
    // Keep one candidate between local slots, including before first pairing.
    // Moving it between states must not rotate or discard the three backups.
    const pending=local||last?.digest===digest?null:prior?.digest===digest?prior:row;
    const staged=auto?undefined:pending||undefined;
    if(auto&&(config.pending||null)!==pending)config={...config,pending};
    if(!local&&config===p?.autoDrive&&staged===p?.staged)return;
    return {...p,id,name,staged,...(enroll?{privatePairSeen:true}:{}),autoDrive:config,rows:local?[local,...(p?.rows||[]).filter(r=>r.slot!==local.slot).slice(0,2)]:p.rows};
  },ownerPair);
  if(older)return {ok:true,changed:false,...result421('older')};
  if(ownerPair&&result?.autoDrive?.enabled&&!observed?.autoDrive)checkedPair.set(id,result.autoDrive.binding);
  if(changed&&result?.folder)await mirror(id);
  else if(!changed&&retry)await mirror(id,true);
  const outcome=auto?await autoSync(id,force,result||observed,
    {id,digest,raw,save:'updatedAt' in save?{updatedAt:save.updatedAt}:{}}):result421('disabled');
  return {ok:true,changed,gameAt,...outcome};
}
const root=globalThis.document?.getElementById('pcpVault');
if(!root){
  // Share identical concurrent saves before parsing, hashing and writing.
  // Release the raw string at settlement and never reuse it across a rebind.
  const active=new Map();
  function saveOnce(raw,manual){
    const prev=active.get(raw);
    if(prev&&(!manual||prev.manual))return prev.op;
    const op=snapshot(raw,manual).finally(()=>{if(active.get(raw)?.op===op)active.delete(raw)});
    active.set(raw,{manual,op});
    return op;
  }
  api.runtime.onMessage.addListener((m,sender,send)=>{
    if(m?.pcp==='autoDrive'&&sender.id===api.runtime.id&&sender.url===api.runtime.getURL('backup.html')){
      (async()=>{
        let p=await transaction(m.id);
        if(!p?.rows?.length)throw Error('还没有本机备份');
        if(m.action==='enable'){
          if(p.autoDrive?.enabled)throw Error('已绑定，请刷新查看');
          if(!PCDriveAuto.endpoint(m.url)||!PCDriveAuto.key(m.secret))throw Error('同步地址或密钥无效');
          let collision=false;
          const linked=await transaction(m.id,(q,taken)=>{
            if(taken){collision=true;return}
            if(!q?.rows?.length||q.autoDrive?.enabled)return;
            return {...q,staged:undefined,privatePairSeen:true,autoDrive:{enabled:true,url:m.url,secret:m.secret,binding:crypto.randomUUID(),pending:q.staged||null}};
          },m);
          if(collision)throw Error('此部署或密钥已绑定其他训练家');
          if(!linked)throw Error('绑定已变更，请刷新查看');
          p=linked;checkedPair.set(m.id,p.autoDrive.binding);active.clear();
        }else if(m.action==='disable'){
          await transaction(m.id,q=>({...q,staged:q.autoDrive?.pending||q.staged,privatePairSeen:true,autoDrive:null}));
          checkedPair.delete(m.id);active.clear();
        }else if(m.action!=='retry')throw Error('未知操作');
        if(m.action!=='disable')return {ok:true,...await autoSync(m.id,true,p)};
        return {ok:true};
      })().then(send,e=>send({ok:false,error:e.message}));
      return true;
    }
    if(m?.pcp!=='backupSave'||sender.id!==api.runtime.id||sender.frameId!==0||
       !sender.url?.startsWith('https://pokecatch-online.app/'))return;
    saveOnce(m.raw,m.manual===true).then(send,()=>send({ok:false}));
    return true;
  });
  return;
}
const el=(parent,tag,label)=>{
  const n=document.createElement(tag);n.textContent=label;parent.append(n);return n;
};
const fmt=t=>new Date(t).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hourCycle:'h23'});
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
async function drill(row,id){
  const raw=await verified(row),check=await inspect(raw);
  if(check.id!==id||check.count!==row.count)throw Error('备份与当前训练家不符');
  return new Promise((resolve,reject)=>{
    const w=new Worker('recovery.js');
    const finish=result=>{
      clearTimeout(timer);w.terminate();
      if(result?.ok&&result.count===row.count)resolve(result);
      else reject(Error('独立恢复未通过'));
    };
    const timer=setTimeout(()=>finish(null),15000);
    w.onerror=()=>finish(null);w.onmessage=e=>finish(e.data);
    w.postMessage({raw,count:row.count});
  });
}
function autoDriveBox(box,p){
  const area=el(box,'section','');
  el(area,'h2','Google Drive 自动备份');
  area.className='auto-drive';
  const cfg=p.autoDrive;
  const current=currentRow(p),saved=gameTime(current);
  const receipt=cfg?.receipt,same=receipt&&receipt.digest===current?.digest;
  const invalid=current.invalidTime&&!saved;
  el(area,'p',cfg?.enabled?'已启用 · '+(invalid?'存档时间异常，未上传':cfg.error||(!receipt?'等待首次校验':same?'最近校验通过':'有新存档待上传')):'未启用。首次使用请手动填写自己的 Google 脚本部署网址和配对密钥。开启后每 30 分钟自动备份。');
  if(saved)el(area,'p','游戏存档　'+fmt(saved));
  else el(area,'p','本机记录　'+fmt(current.at));
  if(receipt)el(area,'p','云端校验　'+fmt(receipt.confirmed)+(same?' · 与本机一致':' · 上一份'));
  if(cfg?.retryAt>Date.now())el(area,'p','下次重试　'+fmt(cfg.retryAt));
  async function command(action,extra={}){
    const msg={pcp:'autoDrive',id:p.id,action,...extra};
    const r=await (globalThis.browser?api.runtime.sendMessage(msg):new Promise(resolve=>api.runtime.sendMessage(msg,resolve)));
    if(!r?.ok)throw Error(r?.error||'后台未响应');
    await render();
    if(r.cloud==='older')notice.textContent='存档较旧或时间冲突，已保留原备份。';
    if(r.cloud==='invalid')notice.textContent='存档时间异常，未上传。';
    if(r.cloud==='conflict')notice.textContent='此部署或密钥已绑定其他训练家，请停止重复的配对。';
    if(r.cloud==='pending')notice.textContent='收到更新的存档，正在同步。';
  }
  if(cfg?.enabled){
    button(area,'立即同步',()=>command('retry'));
    button(area,'停止自动备份',()=>command('disable'));
  }else button(area,'设置自动同步',async()=>{
    if(area.querySelector('input'))return;
    const form=el(area,'div','');
    el(form,'p','每个训练家分别绑定自己的 Google Drive。');
    const url=el(form,'input','');url.placeholder='Google 脚本部署网址';url.type='url';
    const secret=el(form,'input','');secret.placeholder='64位配对密钥';secret.type='password';secret.autocomplete='off';
    el(form,'p','本训练家配对编号：'+p.id);
    button(form,'授权此训练家并同步',async()=>{
      const u=url.value.trim(),k=secret.value.trim();
      if(!PCDriveAuto.endpoint(u)||!PCDriveAuto.key(k))throw Error('同步地址或密钥无效');
      const access={origins:['https://script.google.com/*','https://script.googleusercontent.com/*']};
      // Both manifests already declare these hosts. Request access only
      // when the browser has actually withheld it.
      if(api.permissions?.contains&&!await api.permissions.contains(access)&&
         (!api.permissions.request||!await api.permissions.request(access)))throw Error('请允许扩展访问 Google 脚本');
      await command('enable',{url:u,secret:k});
    });
  });
}
function driveBox(box,p){
  if(!api.permissions?.request||!api.runtime.getManifest||api.runtime.getManifest().manifest_version!==3)return;
  const area=el(box,'details','');
  el(area,'summary','Google Drive 直传 · 可选');
  el(area,'p','仅点击上传时发送当前训练家的完整存档，含游戏标识。云端新增私有文件，不清理旧文件。需要已注册的 Google 客户端，单份最多 5 MB。');
  const client=el(area,'input','');
  client.placeholder='Google 网页客户端 ID';client.setAttribute('aria-label',client.placeholder);
  client.value=localStorage.getItem('pcp.drive.client')||'';
  el(area,'p','回调地址 https://'+api.runtime.id+'.chromiumapp.org/drive');
  const report=el(area,'p','');
  const valid=p.rows.filter(row=>p.drive?.files?.[row.digest]?.confirmed);
  if(valid.length)report.textContent='当前备份中 '+valid.length+' 份有回读记录 · 最近 '+fmt(Math.max(...valid.map(row=>p.drive.files[row.digest].confirmed)));
  const actions=el(area,'div','');
  let busy=false;
  button(area,'连接并核对账号',async()=>{
    if(busy)return;
    actions.replaceChildren();report.textContent='';busy=true;
    try{
      const key=client.value.trim();
      const drive=await PCDrive.connect(api,key);
      const account=await drive.account(),owner=await hash(account.id);
      if(p.drive?.owner&&owner!==p.drive.owner)throw Error('此训练家已绑定另一云盘，未上传');
      localStorage.setItem('pcp.drive.client',key);
      report.textContent='已连接 '+account.label+' · '+owner.slice(-6)+'。关闭此页结束本次连接。';
      button(actions,'上传并回读 '+p.rows.length+' 份',async()=>{
        if(busy)return;
        busy=true;
        try{
          const send=async()=>{
            let n=0;
            for(const row of p.rows){
              const raw=await verified(row),source=await inspect(raw);
              if(source.id!==p.id||source.count!==row.count)throw Error('本机身份或数量不符');
              function allowed(q){
                return q&&(!q.drive||q.drive.owner===owner)&&q.rows.some(x=>x.digest===row.digest&&x.slot===row.slot);
              }
              async function remember(id,confirmed){
                const latest=await transaction(p.id,q=>{
                  if(!allowed(q))return;
                  const files={};
                  for(const r of q.rows)if(q.drive?.files?.[r.digest])files[r.digest]=q.drive.files[r.digest];
                  if(files[row.digest]&&files[row.digest].id!==id)return;
                  files[row.digest]={id,confirmed};
                  return {...q,drive:{owner,files}};
                });
                if(!latest)throw Error('训练家、云盘或备份已改变，停止并刷新');
              }
              const current=await transaction(p.id);
              if(!allowed(current))throw Error('当前备份已变更，请刷新');
              const id=await drive.store(row,'pcp-'+p.id+'-'+row.at+'.json',current.drive?.files?.[row.digest],
                id=>remember(id,0),async copy=>{
                  const check=await inspect(copy);
                  return check.id===p.id&&check.digest===row.digest&&check.count===row.count;
                });
              await remember(id,Date.now());
              report.textContent='云盘回读一致 '+(++n)+' / '+p.rows.length+' 份 · '+fmt(Date.now());
            }
          };
          if(navigator.locks)await navigator.locks.request('pcp.drive.'+p.id,send);else await send();
        }finally{busy=false}
      });
    }finally{busy=false}
  });
}
async function render(){
  const profiles=await transaction();
  root.replaceChildren();
  if(!profiles.length)el(root,'p','尚无备份。打开游戏并进入存档，约 30 秒后刷新。');
  profiles.sort((a,b)=>currentRow(b).at-currentRow(a).at);
  for(const p of profiles){
    const box=el(root,'section','');
    el(box,'h2',p.name+' · '+p.id.slice(-6)+' · 本机 '+p.rows.length+'/3');
    autoDriveBox(box,p);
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
    button(box,'独立恢复演练',async()=>{
      const results=[];
      for(const row of p.rows){
        try{
          const x=await drill(row,p.id);
          results.push('备份 '+row.slot+' 通过（'+x.count+' 只）');
        }catch(_){results.push('备份 '+row.slot+' 未通过')}
      }
      report.textContent=results.join(' · ')+'。仅在独立内存中解包，未写入游戏。';
    });
    driveBox(box,p);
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
