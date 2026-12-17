'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync('src/game.js','utf8'),code=src.slice(src.indexOf('let backupDue='),src.indexOf('// Idle watch needs only'));
let now=1000,click,marker=null,conflict=false,active=true,paused=false,raw='first',sent=[],timers=[],toasts=[];
const c={Date:{now:()=>now},dead:()=>false,get paused(){return paused},document:{hidden:false,body:{classList:{contains:()=>false},append(){}},createElement:()=>({setAttribute(){},style:{},set textContent(t){toasts.push(t)},remove(){}}),addEventListener:(name,fn)=>{if(name==='click')click=fn}},tabOwner:{tick:()=>active},conflict103:()=>conflict,wildFastTimer:0,rawSave:()=>raw,saving110:()=>false,nightStats:null,localStorage:{getItem:()=>marker},chrome:{runtime:{sendMessage:(m,cb)=>{sent.push(m);cb({ok:true,nextMs:300000,cloud:'confirmed'})}}},setTimeout:(fn,ms)=>{if(ms<1000)timers.push(fn);return 1},clearTimeout(){}};
vm.createContext(c);vm.runInContext(code,c);
function event(sel,trusted=true){click({isTrusted:trusted,target:{closest:s=>s===sel}});while(timers.length)timers.shift()()}
event('#save-btn',false);assert.equal(sent.length,0);
event('#save-btn');assert.equal(sent.length,1);assert.equal(sent[0].manual,true);assert.equal(toasts.at(-1),'Google Drive 存档已校验');
event('#modal-root');assert.equal(sent.length,1);
raw='after';marker='confirmed-native';event('#modal-root');assert.equal(sent.length,2);assert.equal(sent[1].raw,'after');
event('#modal-root');assert.equal(sent.length,2);
conflict=true;event('#save-btn');assert.equal(sent.length,2);conflict=false;
active=false;event('#save-btn');assert.equal(sent.length,2);active=true;
paused=true;event('#save-btn');assert.equal(sent.length,2);paused=false;
vm.runInContext('backupTick(Date.now())',c);assert.equal(sent.length,2);
console.log('PASS trusted native save, native confirmation followup, cooldown bypass, conflict/owner/pause guards, verified receipt notice');
