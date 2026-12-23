// Optional backup page only. No token is stored or passed to the game.
'use strict';
globalThis.PCDrive=(()=>{
  const scope='https://www.googleapis.com/auth/drive.file';
  async function connect(api,client){
    if(!/^\d+[-\w]*\.apps\.googleusercontent\.com$/.test(client))throw Error('需要此插件的 Google 网页客户端 ID');
    if(!await api.permissions.request({permissions:['identity']}))throw Error('未允许授权窗口');
    const redirect=api.identity.getRedirectURL('drive'),state=crypto.randomUUID();
    const params=new URLSearchParams({response_type:'token',client_id:client,scope,state,redirect_uri:redirect,prompt:'select_account consent'});
    let url;
    try{
      const callback=await api.identity.launchWebAuthFlow({url:'https://accounts.google.com/o/oauth2/v2/auth?'+params,interactive:true});
      url=new URL(callback);
    }catch(_){throw Error('未完成授权，请检查账号与回调地址')}
    const hash=new URLSearchParams(url.hash.slice(1));
    if(url.origin+url.pathname!==redirect||url.search||hash.get('state')!==state||hash.get('error')||
      !hash.get('access_token')||!hash.get('scope')?.split(' ').includes(scope))throw Error('授权回执不符，未传输');
    return service(hash.get('access_token'));
  }
  function service(token,request=fetch,sleep=ms=>new Promise(r=>setTimeout(r,ms))){
    async function call(path,options={},text=false){
      for(let i=0;i<3;i++){
        const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),30000);
        let res;
        try{
          res=await request('https://www.googleapis.com/'+path,{...options,cache:'no-store',redirect:'error',credentials:'omit',
            referrerPolicy:'no-referrer',signal:abort.signal,headers:{Authorization:'Bearer '+token,...options.headers}});
          if(res.ok)return text?await res.text():await res.json();
          if(options.method==='POST'&&res.status===409&&path.startsWith('upload/'))return null;
        }catch(_){res=null}
        finally{clearTimeout(timer)}
        if(res&&res.status!==429&&res.status<500)throw Error(res.status===401?'授权已过期，请重新连接':'云盘请求失败（'+res.status+'），未确认成功');
        if(i<2)await sleep(500*2**i);
      }
      throw Error('云盘无有效回执，已重试两次。可稍后重试');
    }
    const valid=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,256}$/.test(id);
    return {
      async account(){
        const {user}=await call('drive/v3/about?fields=user(permissionId,displayName)');
        if(!valid(user?.permissionId))throw Error('无法确认云盘账号');
        return {id:user.permissionId,label:user.displayName||'当前云盘'};
      },
      async store(row,name,receipt,reserve,verify){
        if(new Blob([row.raw]).size>5000000)throw Error('单份超过 5 MB，请使用同步目录');
        let id=receipt?.id;
        if(!id){
          const data=await call('drive/v3/files/generateIds?count=1&space=drive&type=files');
          id=data?.ids?.[0];if(!valid(id))throw Error('未取得文件编号');
          await reserve(id);
        }
        if(!valid(id))throw Error('回执编号无效');
        if(!receipt?.confirmed){
          const boundary='pcp'+crypto.randomUUID();
          const body=['--'+boundary,'Content-Type: application/json; charset=UTF-8','',JSON.stringify({id,name,mimeType:'application/json'}),
            '--'+boundary,'Content-Type: application/json; charset=UTF-8','',row.raw,'--'+boundary+'--',''].join('\r\n');
          const sent=await call('upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body});
          if(sent&&sent.id!==id)throw Error('上传编号不一致');
        }
        const meta=await call('drive/v3/files/'+id+'?fields=id,trashed,ownedByMe,shared');
        if(meta.id!==id||meta.trashed||!meta.ownedByMe||meta.shared)throw Error('云端文件不在当前账号私有目录内');
        const raw=await call('drive/v3/files/'+id+'?alt=media',{},true);
        if(!await Promise.resolve().then(()=>verify(raw)).catch(()=>false))throw Error('云端回读校验失败，保留本机原件');
        return id;
      }
    };
  }
  return {connect,service};
})();
