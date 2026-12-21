'use strict';
const tabs=(globalThis.browser||globalThis.chrome).tabs;
const [id,minutes,token]=location.hash.slice(1).split(',');
const game=Number(id),limit=Number(minutes),origin='https://pokecatch-online.app/';
const title=document.querySelector('h1'),clock=document.querySelector('strong');
const info=document.querySelector('#info'),cancel=document.querySelector('button'),link=document.querySelector('a');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let stopped=false,turn=0,selfTab,timer;
function ensure(condition,message='页面状态已变化'){
  if(stopped||!condition)throw Error(message);
}
async function command(op){
  ensure(true);
  const d=await tabs.sendMessage(game,{pcp:'inspect310',op,token,turn});
  ensure(d?.ok,d?.error||'未收到游戏页回执');
  return d;
}
async function guard(active){
  const list=await tabs.query({url:origin+'*'});
  const tab=list[0],here=await tabs.get(selfTab.id);
  ensure(list.length===1&&tab.id===game&&!tab.pinned&&tab.windowId===here.windowId&&
    tab.active===active&&here.active!==active&&tab.status==='complete'&&!tab.discarded,'游戏页或活动标签已变化');
}
function stop(message){
  if(stopped)return;
  stopped=true;
  tabs.sendMessage(game,{pcp:'inspect310',token,op:'stop'}).catch(()=>{});
  title.textContent='筛选已停止';info.textContent=message;clock.textContent='—';cancel.hidden=true;
}
cancel.onclick=()=>stop('游戏页已保留。');
function countdown(end){
  clearTimeout(timer);
  const seconds=Math.max(0,Math.ceil((end-Date.now())/1000));
  clock.textContent=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
  title.textContent=document.title=seconds?'游戏已关 · 倒计时':'时间到，回来查看';
  info.textContent='回来时间 '+new Date(end).toLocaleString('zh-CN',{hour12:false});
  link.hidden=false;cancel.hidden=true;
  if(seconds&&!document.hidden)timer=setTimeout(()=>countdown(end),1000);
}
link.onclick=async e=>{
  e.preventDefault();
  const existing=await tabs.query({url:origin+'*'});
  if(existing.length)await tabs.update(existing[0].id,{active:true});
  else location.replace(origin);
};
async function run(){
  const end=Number(sessionStorage.getItem(token));
  if(end){
    document.addEventListener('visibilitychange',()=>countdown(end));countdown(end);return;
  }
  ensure(!sessionStorage.getItem('started'),'计时页已刷新，请重新启动筛选');
  sessionStorage.setItem('started','1');
  selfTab=await tabs.getCurrent();
  for(turn=1;turn<=30;turn++){
    const start=Date.now();
    title.textContent='自动寻找 '+limit+' 分钟内的机会';
    clock.textContent=turn+' / 30';
    info.textContent='请保持此页打开';
    await sleep(700);await guard(false);
    const sample=await command('sample');
    if(sample.elapsed){
      // Leave time for the game's 30 s unload-save guard even on a first-ball catch.
      const due=start+Math.max(45000,sample.elapsed+5000);
      title.textContent='预计第 '+sample.balls+' 球抓到';
      while(Date.now()-start<34000){
        ensure(!document.hidden);
        clock.textContent=Math.ceil((34000-Date.now()+start)/1000)+' 秒';
        info.textContent='即将自动关页，约 '+new Date(due).toLocaleTimeString('zh-CN')+' 回来查看。';
        await sleep(1000);
      }
      await guard(false);
      ensure(!document.hidden&&Date.now()<due,'已超过预计返回时刻');
      await command('confirm');
      await guard(false);
      ensure(!document.hidden);
      cancel.disabled=true;
      await tabs.remove(game);
      stopped=true;
      sessionStorage.setItem(token,String(due));
      document.addEventListener('visibilitychange',()=>countdown(due));countdown(due);
      return;
    }
    if(turn===30)break;
    info.textContent='自动重试中…';
    await sleep(1500);await guard(false);
    ensure(!document.hidden);
    await tabs.update(game,{active:true});
    await sleep(5500);await guard(true);await command('resume');
    await tabs.update(selfTab.id,{active:true});
  }
  stop('30 次均未命中。已保留游戏页。');
}
run().catch(e=>stop(e.message));
