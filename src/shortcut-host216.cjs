'use strict';
// Shared offline hosts. No game scripts, network requests or real resources.
module.exports=async()=>{
 const prefs=[{owner:JSON.stringify({since:123,id:45}),off:true,skip:[]}];
 const queue={v:1,updatedAt:1,edit31:1,items:[],wishes:[],prefs};
 localStorage.setItem('pcp-wild-lock-queue',JSON.stringify(queue));
 await browser.storage.local.set({pcpWildLockQueue:queue});
 window.visits=[];window.resources=0;window.logs=[];
 for(const ev of ['pointerdown','pointerup','click'])addEventListener(ev,e=>logs.push([ev,e.target.tagName,e.target.dataset.pcp,e.clientX,e.clientY]),true);
 const s=JSON.parse(localStorage.getItem('gachamon-save-v1'));
 s.money=250000;s.casino={n:{sq:{}}};s.items={coin:11};
 s.pension={laid:24,open:{eggs:2},eggs:[{uid:6,id:172,k:23,sp:2,hatchAt:Date.now()+600000}]};
 s.under={day:JSON.parse(localStorage.getItem('pokecatch.dayfile')).day,extra:3,best:150,used:{},sent:4,next:['flooded','ancient','dark','galleries'],slots:[]};
 localStorage.setItem('gachamon-save-v1',JSON.stringify(s));
 document.body.insertAdjacentHTML('afterbegin','<style>body{min-height:2000px;margin:0}div[id^=screen-]:not(.active){display:none}</style>'+
   '<nav id="tabs"></nav><div id="screen-shop"></div><div id="screen-map"><div class="mp-act"><button class="mp-go" data-go="0">前往</button></div></div>'+
   '<div id="screen-pension"><div class="pen-panel"><div class="pen-top">饲育屋</div><div id="pen-eggs"><button class="pen-egg" data-egg="6"></button></div></div></div>'+
   '<div id="screen-underground"><div id="ug-root"><div data-ug-bays>'+[0,1,2,3].map(b=>'<div class="ug-bay idle" data-bay="'+b+'"><div class="ug-theme">'+['水淹','远古','幽暗','坑道'][b]+'</div><button data-ug-slot="'+b+'.0">空位</button><select data-ug-from="'+b+'"><option>1</option><option>25</option><option>50</option><option>75</option><option>100</option><option selected>150</option></select><button data-ug-go="'+b+'">出发</button></div>').join('')+'</div></div></div>');
 document.querySelector('#screen-team').innerHTML='<div id="team-slots">'+s.team.map(u=>'<div class="slot" data-uid="'+u+'"></div>').join('')+'</div>';
 const casino=document.querySelector('#screen-casino');
 casino.dataset.tab='slots';casino.innerHTML='<div id="cs-root"><div class="cs-tabs"></div><div class="cs-slots"><button class="cs-mult">×1</button><button class="cs-start"><span class="cs-betv">2500</span></button></div></div>';
 window.bets=0;
 const mult=casino.querySelector('.cs-mult'),amount=casino.querySelector('.cs-betv'),steps=[1,5,10,50,100,250];
 let i=0;
 mult.onclick=()=>{i=(i+1)%steps.length;mult.textContent='×'+steps[i];amount.textContent=2500*steps[i]};
 casino.querySelector('.cs-start').onclick=()=>bets++;
 for(const btn of document.querySelectorAll('.mp-go,.pen-egg,[data-cr-team],[data-ug-go],[data-ug-slot]'))btn.onclick=()=>resources++;
 for(const screen of document.querySelectorAll('div[id^=screen-]')){
   const id=screen.id.slice(7),b=document.createElement('button');
   b.dataset.screen=id;b.textContent=id;
   b.onclick=()=>{visits.push(id);document.querySelector('div.active')?.classList.remove('active');screen.classList.add('active')};
   document.querySelector('#tabs').append(b);
 }
};
