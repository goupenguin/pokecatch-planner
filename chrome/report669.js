// Runs before the main panel, so the report is still usable if a later script fails.
(()=>{
  'use strict';
  const diag=window.PCPD,tools=document.getElementById('tools');
  const copy=document.getElementById('copy-diag669'),download=document.getElementById('export-diag569');
  const status=document.getElementById('diag669-status'),field=document.getElementById('diag669-text');
  if(!diag||!tools||!copy||!download||!status||!field)return;
  const host='https://pokecatch-online.app';
  function getTab(){
    return window.PCP_APP?.diagnosticTab?.()||'加载中';
  }
  function scriptName(script){
    // Blob URLs have no file name. The bundled user script marks each local script.
    return script?.dataset?.pcpFile||script?.src?.split(/[?#]/)[0].split('/').pop()||'';
  }
  function onError(e){
    try{
      const loading=e.target?.tagName==='SCRIPT';
      if(!loading&&e.target!==window)return;
      const script=loading?e.target:[...document.scripts].find(s=>s.src&&s.src===e.filename);
      const file=scriptName(script);
      const line=Number.isInteger(e.lineno)&&e.lineno>0&&e.lineno<=999999?':'+e.lineno:'';
      const prefix=loading?'ui.load.':'ui.';
      const candidate=prefix+file+line;
      const tag=file&&diag.publicTag(candidate)!=='other'?candidate:loading?'ui.load':'ui.error';
      diag.swallow(tag,e.error);
    }catch{diag.swallow('ui.error')}
  }
  function onReject(e){
    try{diag.swallow('ui.promise',e.reason)}catch{diag.swallow('ui.promise')}
  }
  const life=new AbortController(),{signal}=life;
  window.addEventListener('error',onError,{signal,capture:true});
  window.addEventListener('unhandledrejection',onReject,{signal});

  // Ask only this panel's game page for a short list of known error labels.
  // No polling, persistence, network request or raw error string.
  let generation=0,cancel=null;
  function readGame(){
    if(parent===window||!window.PCP_TK||typeof MessageChannel!=='function')return null;
    return new Promise(resolve=>{
      let channel,timer;
      const done=rows=>{
        clearTimeout(timer);
        channel?.port1.close();
        if(cancel===done)cancel=null;
        resolve(Array.isArray(rows)?diag.publicErrors(rows):null);
      };
      try{
        channel=new MessageChannel();
        cancel=done;
        timer=setTimeout(done,500);
        channel.port1.onmessage=e=>done(e.data);
        channel.port1.onmessageerror=()=>done();
        parent.postMessage({pcp:'diagnose669',tk:window.PCP_TK},host,[channel.port2]);
      }catch{done()}
    });
  }
  function reset(){
    generation++;
    cancel?.();
    field.hidden=true;field.value='';
    status.textContent='';status.hidden=true;
    copy.disabled=download.disabled=false;
  }
  function tell(text,fallback){
    status.hidden=false;status.textContent=text;
    if(fallback){
      field.value=fallback;field.hidden=false;
      field.focus({preventScroll:true});field.select();
    }
    (fallback?field:status).scrollIntoView({block:'nearest'});
  }
  function describe(label,rows){
    if(!rows)return label+'未连接';
    if(!rows.length)return label+'未记录到异常';
    return label+rows.slice(-4).reverse().map(r=>r.tag+' '+r.name+(r.count?' ×'+r.count:'')).join('、');
  }
  function shortReport(bundle){
    const env=bundle.env;
    const engine=env.firefox?'Firefox':env.chromium?'Chromium':'其他浏览器';
    return ['规划器 '+bundle.version+' · '+bundle.page+' · '+engine+' '+env.viewport+(env.online?'':' · 离线'),
      describe('面板 · ',bundle.swallowed),describe('游戏页插件 · ',bundle.game)].join('\n');
  }
  function saveFile(text,version){
    const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
    try{
      const a=document.createElement('a');
      a.href=url;a.download='pcp-diag-'+version+'.json';a.click();
    }finally{setTimeout(()=>URL.revokeObjectURL(url),4000)}
  }
  async function report(file){
    if(copy.disabled||download.disabled)return;
    reset();
    const id=generation;
    copy.disabled=download.disabled=true;
    try{
      const game=await readGame();
      if(id!==generation)return;
      const bundle=file?diag.publicBundle():{version:diag.versionOf(),env:diag.environment(),swallowed:diag.recent()};
      bundle.game=game;
      bundle.page=getTab();
      const text=file?JSON.stringify(bundle,null,2):shortReport(bundle);
      if(file){
        try{saveFile(text,bundle.version);tell('已请求下载，请在浏览器的下载记录里查看。')}
        catch(e){diag.swallow('diag.download',e);tell('没能下载，请长按下方文字复制。',text)}
      }else{
        try{
          await navigator.clipboard.writeText(text);
          if(id===generation)tell('已复制报错信息。可直接粘贴给开发者。');
        }catch(e){
          if(id!==generation)return;
          diag.swallow('clipboard.write',e);
          tell('复制受限，请长按下方文字复制。',text);
        }
      }
    }catch(e){
      diag.swallow('panel.diagnosis',e);
      if(id===generation)tell('没能生成报错信息，请重试。');
    }finally{
      if(id===generation)copy.disabled=download.disabled=false;
    }
  }
  copy.addEventListener('click',()=>report(false),{signal});
  download.addEventListener('click',()=>report(true),{signal});
  tools.addEventListener('toggle',()=>{if(!tools.open)reset()},{signal});
  window.addEventListener('pagehide',reset,{signal});
  window.PCPReport669=Object.freeze({reset,dispose(){reset();life.abort()}});
})();
