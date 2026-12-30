'use strict';
// Reverse breadth-first search over the picker, independent of the production
// planner. Only additions of missing members and exits of unwanted ones are
// allowed. Keep the same UID (including its shiny variant) in every receipt.
const assert=require('node:assert/strict');
require(process.env.PCP_REFERENCE687||'../chrome/team-switch630.js');
const {planEventOps}=PCTeamSwitch630;
const insert=(s,i,u)=>s.slice(0,i)+u+s.slice(i);
const drop=(s,i)=>s.slice(0,i)+s.slice(i+1);
const put=(s,i,u)=>s.slice(0,i)+u+s.slice(i+1);
const exchange=(s,i,j)=>put(put(s,i,s[j]),j,s[i]);
let failures=0;
function verify(name,goal,other,{size=6,swap=false,daily=false,loan='',blocks=[]}={}){
 const pool=goal+other,borrow=u=>loan.includes(u),side=u=>daily&&borrow(u);
 const members=new Map([...pool].map((u,i)=>[u,{u,i,borrowed:borrow(u)}]));
 const legal=s=>!blocks.some(([a,b])=>s.includes(a)&&s.includes(b))&&
   (daily?s.length-s.split('').filter(borrow).length<=2&&s.split('').filter(borrow).length<=4&&
     ![...s].some((u,i)=>side(u)&&i+1<s.length&&!side(s[i+1])):[...s].filter(borrow).length<=1);
 const legalTeam=ms=>legal(ms.map(x=>x.u).join(''));
 const end=(s,u)=>!daily||side(u)?s.length:[...s].filter(x=>!side(x)).length;
 const seat=(s,i)=>!daily||i+1===end(s,s[i])||[...s].filter(x=>side(x)===side(s[i])).length<(side(s[i])?4:2);
 const tapKey=size>2&&!daily&&!swap&&!loan&&goal.length===size?m=>m.u.toLowerCase():null;
 const target=[...goal],dist=new Map([[goal,0]]),queue=[goal];
 let steps=0,bad=0,max=0,examples=[];
 for(const s of queue){
   const d=dist.get(s);
   const add=p=>{if(!dist.has(p)&&legal(p)){queue.push(p);dist.set(p,d+1)}};
   for(let i=0;i<s.length;i++){
     const u=s[i],without=drop(s,i);
     for(let j=0;j<s.length;j++)if(i!==j&&side(s[j])===side(u))
       add(swap?exchange(s,i,j):insert(without,j,u));
     if(!goal.includes(u))continue;
     if(i===end(s,u)-1)add(without);
     if(seat(s,i))for(const v of other)if(!s.includes(v)&&side(v)===side(u))add(put(s,i,v));
   }
   if(s.length<size)for(const v of other)if(!s.includes(v))for(let i=0;i<=s.length;i++)add(insert(s,i,v));
 }
 for(const s of queue){
   let cur=s;
   const actions=[];
   let route=[];
   while(cur!==goal){
     if(!route.length)route=planEventOps([...cur.padEnd(size)].map(u=>u.trim()),target,members,{},{legalTeam,swap,daily,tapKey,path:process.argv.includes('--path')});
     const op=route.shift();
     assert(op&&actions.length<20,JSON.stringify({name,s,cur,actions}));
     const {uid:u,to:i,type}=op;
     const j=cur.indexOf(u);
     actions.push(type+':'+u+'@'+i);
     if(type==='move'){
       assert(j>=0&&i>=0&&i<cur.length&&i!==j&&side(u)===side(cur[i]),JSON.stringify({name,s,cur,op}));
       cur=swap?exchange(cur,i,j):insert(drop(cur,j),i,u);
     }else if(type==='replace'){
       assert(j<0&&goal.includes(u)&&i<cur.length&&!goal.includes(cur[i])&&side(u)===side(cur[i])&&seat(cur,i));
       if(op.tap&&!daily)assert(borrow(u)&&borrow(cur[i])||!legal(cur[i]+u));
       cur=put(cur,i,u);
     }else if(type==='remove'){
       assert(j===i&&!goal.includes(u));cur=drop(cur,j);
     }else{
       assert(type==='add'&&j<0&&goal.includes(u)&&cur.length<size);
       cur=insert(cur,end(cur,u),u);
     }
     assert(legal(cur),JSON.stringify({name,s,cur,actions}));
     if(op.expected)assert.equal(op.expected.map(u=>u||' ').join(''),cur.padEnd(size));
   }
   const actual=actions.length,optimal=dist.get(s);
   if(actual!==optimal){
     bad++;
     if(!examples.length||actual-optimal>max)examples.push({s,goal,actions,optimal});
     max=Math.max(max,actual-optimal);
   }
   steps+=actual;
 }
 console.log(name,queue.length,'states',steps,'gestures',bad,'non-minimal',max,'max excess',JSON.stringify(examples));
 failures+=bad;
}
verify('festival','ab','123',{size:2});
verify('festival-forms','ab','ABC',{size:2,blocks:['aA','bB','aC','bC']});
verify('festival-blocked','ab','AB1',{size:2,blocks:['aA','aB','bA']});
verify('factory','abcdef','123');
verify('same-form','abcdef','ABC',{blocks:['aA','bB','cC']});
verify('partial-conflict','abcdef','A23',{blocks:['aA']});
verify('loan','abcdeg','12h',{loan:'gh'});
verify('short','abcd','123');
verify('party','abcdef','123',{swap:true});
verify('party-forms','abcdef','ABC',{swap:true,blocks:['aA','bB','cC']});
verify('two-blockers','abcdef','AB1',{blocks:['aA','aB','bA']});
verify('borrowed-form','abcdeg','A1h',{loan:'gh',blocks:['gA','ah']});
verify('underground','abg','12h',{size:3,loan:'gh'});
verify('short-party','abcd','123',{swap:true});
verify('daily','abghij','12kl',{daily:true,loan:'ghijkl'});
verify('daily-forms','abghij','12kl',{daily:true,loan:'ghijkl',blocks:['ak','1h']});
verify('daily-short','abgh','12klm',{daily:true,loan:'ghklm'});
assert.equal(failures,0,'every eligible transition must match BFS');
