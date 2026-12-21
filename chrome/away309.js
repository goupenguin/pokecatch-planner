'use strict';
const tabs=(globalThis.browser||globalThis.chrome).tabs;
const [id,minutes]=location.hash.slice(1).split(',').map(Number);
const title=document.querySelector('h1'),clock=document.querySelector('strong');
const key='end'+location.hash;
let end=Number(sessionStorage.getItem(key)),timeout;
function render(){
  clearTimeout(timeout);
  const left=Math.max(0,Math.ceil((end-Date.now())/1000));
  clock.textContent=[Math.floor(left/60),left%60].map(n=>String(n).padStart(2,'0')).join(':');
  document.title=title.textContent=left?'首领战 · '+minutes+' 分钟计时':'时间到 · 回游戏查看';
  if(left&&!document.hidden)timeout=setTimeout(render,1000);
}
function start(tabId){
  if(tabId!==id)return;
  tabs.onRemoved.removeListener(start);
  if(!end){
    end=Date.now()+minutes*60000;
    sessionStorage.setItem(key,String(end));
  }
  document.querySelector('#when').textContent='预计返回（本地时间） '+new Date(end).toLocaleString('zh-CN',{hour12:false});
  document.querySelector('a').hidden=false;
  document.addEventListener('visibilitychange',render);
  render();
}
if(end)start(id);
else{
  tabs.onRemoved.addListener(start);
  tabs.get(id).catch(()=>{if(!end)start(id)});
}
