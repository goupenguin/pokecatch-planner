'use strict';
const tabs=(globalThis.browser||globalThis.chrome).tabs;
const [id,minutes,end]=location.hash.slice(1).split(',').map(Number);
const title=document.querySelector('h1'),clock=document.querySelector('strong');
let timeout,returning=false;
function render(){
  clearTimeout(timeout);
  const left=Math.max(0,Math.ceil((end-Date.now())/1000));
  clock.textContent=[Math.floor(left/60),left%60].map(n=>String(n).padStart(2,'0')).join(':');
  const label=left?'首领战 · '+minutes+' 分钟计时':'时间到 · 回游戏查看';
  if(title.textContent!==label)document.title=title.textContent=label;
  if(left&&!document.hidden)timeout=setTimeout(render,1000);
}
const link=document.querySelector('a');
document.querySelector('#when').textContent='预计返回（北京时间） '+new Date(end).toLocaleString('zh-CN',{hour12:false,timeZone:'Asia/Shanghai'});
link.hidden=false;
link.onkeydown=e=>{if(e.key==='Enter'&&e.repeat)e.preventDefault()};
link.onclick=async event=>{
  event.preventDefault();
  if(returning||document.hidden||link.hidden)return;
  returning=true;
  try{
    const tab=await tabs.get(id);
    if(document.hidden||window.closed)return;
    if(!tab.url?.startsWith('https://pokecatch-online.app/')){
      link.hidden=true;
      document.querySelector('p:last-of-type').textContent='原游戏页已关闭或已变化。请先检查其他标签，再从原入口打开游戏。';
      return;
    }
    await tabs.update(id,{active:true});
  }catch{
    document.querySelector('p:last-of-type').textContent='未能切回原游戏页，请检查标签页后重试。';
  }finally{returning=false}
};
document.addEventListener('visibilitychange',render);
render();
