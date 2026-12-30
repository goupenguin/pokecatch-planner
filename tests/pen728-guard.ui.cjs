'use strict';
// Exercise the real content listener. Only the simulated native page changes the test save.
const assert=require('node:assert/strict');
const run=require('./page407.cjs'),fixture=require('./plan679-pension-loop.ui.cjs');
const cases=[
  // case, resident clicks, native confirmations, positive box receipts, reopened picker
  ['picked',0,0,0],['swap',0,0,0],['preopened',0,0,0],['no-close',0,0,0],
  ['empty',0,0,0],['corrupt',0,0,0],['no-owner',0,0,0],['wrong-owner',0,0,0],
  ['wrong-target',0,0,0],['duplicate',0,0,0],['changed-on-enter',0,0,0],
  ['wrong-modal',1,0,0],['wrong-label',1,0,0],['wrong-name',1,0,0],
  ['switch',1,0,0],['conflict',1,0,0],['changed',1,0,0],['moved',1,0,0],
  ['missing',1,1,0],['other-species',1,1,0],['other-color',1,1,0],['underground',1,1,0],
  ['other-uid',1,1,0],['unconfirmed',1,1,0],['partial',2,1,1],['no-return',1,1,1],
  ['zh',1,1,1,true],['fr',1,1,1,true],['two',2,2,2,true]
];
async function setup(page){
  await fixture(page);
  await page.evaluate(()=>{
    const handlers=[];
    browser.runtime.onMessage.addListener=fn=>handlers.push(fn);
    window.panelRequest728=msg=>new Promise(resolve=>{
      for(const fn of handlers)if(fn(msg,{id:browser.runtime.id,url:browser.runtime.getURL('bg.js'),frameId:0},resolve)===true)return;
      throw Error('No pension listener');
    });
    window.original728=structuredClone(mock);
  });
}
async function scenario(label){
  const q=s=>document.querySelector(s);
  Object.assign(mock,structuredClone(original728));
  const multi=['partial','two'].includes(label);
  if(multi)mock.pension.mons.push({mon:mock.mons.pop(),candy:0});
  pcpGameSave679();
  const root=q('#modal-root'),picker=q('#evt-pick');
  root.classList.remove('open');root.replaceChildren();
  picker.classList.remove('open');
  q('#tabs [data-screen=raid]').click();
  const entered=()=>q('#screen-pension.active'),members=mock.pension.mons.map(({mon:m})=>({u:m.uid,i:m.id,s:+m.shiny}));
  const msg={pcp:'pensionWithdraw678',target:'candy',owner:PCP.ugOwner(PCP.slim(mock)),day:PCP.ugDate(),members,uids:members.map(m=>m.u)};
  if(label==='no-owner')delete msg.owner;
  if(label==='wrong-owner')msg.owner='other';
  if(label==='wrong-target')members[0].s=0;
  if(label==='duplicate'){mock.mons.push({...mock.pension.mons[0].mon});pcpGameSave679()}
  if(label==='preopened'){root.innerHTML='<div class="modal"><button>保留</button></div>';root.classList.add('open')}
  if(label==='no-close'){picker.classList.add('open');q('[data-evt-close]').onclick=null}
  const signal=new AbortController();
  const handle=(el,fn,capture=false)=>el.addEventListener('click',fn,{capture,signal:signal.signal});
  let resident=0,confirmed=0,edit=0,swaps=0;
  const mutate=fn=>{fn();pcpGameSave679()};
  handle(q('#tabs'),()=>{
    if(!entered())return;
    if(label==='picked')q('#pen-grid .pc-cell').classList.add('picked');
    if(label==='swap')q('#pen-res .pen-res').classList.add('swap');
    if(label==='changed-on-enter')mutate(()=>mock.pension.mons[0].mon.id=25);
  });
  handle(q('#pen-res'),e=>{
    resident++;
    if(q('.pc-cell.picked,.pen-res.swap')){swaps++;e.stopImmediatePropagation()}
  },true);
  handle(q('#pen-res'),()=>{
    const p=q('#modal-root .modal-body p'),ok=q('#modal-root [data-confirm]');
    if(label==='wrong-modal'||(label==='partial'&&resident===2)){p.textContent='确认交换？';ok.textContent='交换'}
    if(label==='wrong-label')ok.textContent='交换';
    if(label==='wrong-name')p.textContent=p.textContent.replace('#73831','#25');
    if(label==='fr'){p.textContent='Récupérer #73831 ? Il retourne dans le PC et ses compteurs repartent à zéro.';ok.textContent='Récupérer';q('[data-cancel]').textContent='Annuler'}
    if(label==='switch')mutate(()=>mock.trainer.id++);
    if(label==='changed')mutate(()=>mock.pension.mons[0].mon.shiny=false);
    if(label==='moved')mutate(()=>mock.mons.push(mock.pension.mons.pop().mon));
    if(label==='conflict')q('#modal-root .modal').classList.add('cl-modal','cl-warn');
  });
  handle(root,e=>{
    if(!e.target.closest('[data-confirm]'))return;
    confirmed++;
    if(label==='unconfirmed'){e.stopImmediatePropagation();root.classList.remove('open')}
  },true);
  handle(root,()=>{
    if(label==='missing')mutate(()=>mock.mons.pop());
    if(label==='other-uid')mutate(()=>mock.mons.at(-1).uid='somebody-else');
    if(label==='other-species')mutate(()=>mock.mons.at(-1).id=25);
    if(label==='other-color')mutate(()=>mock.mons.at(-1).shiny=false);
    if(label==='underground')mutate(()=>mock.under.slots.push({mons:[mock.mons.pop()],end:Date.now()+300000}));
  });
  handle(q('[data-cr-team]'),e=>{edit++;if(label==='no-return')e.stopImmediatePropagation()},true);
  const read=Storage.prototype.getItem;
  if(label==='empty'||label==='corrupt')Storage.prototype.getItem=function(k){
    return k==='gachamon-save-v1'?(label==='empty'?null:'{'):read.call(this,k);
  };
  try{
    await browser.storage.local.set({pcpPenLoan679:null});
    const result=await panelRequest728(msg);
    const loan=setup407.pcpPenLoan679?.uids||[];
    return {resident,confirmed,edit,swaps,loan,result,open:!!q('#evt-pick.open'),battles:pcpTestBattles679,writes:pcpUnauthorizedSaveWrite679};
  }finally{
    signal.abort();Storage.prototype.getItem=read;
    q('[data-evt-close]').onclick=()=>picker.classList.remove('open');
  }
}
run(async(page,errors)=>{
  const failed=[];
  for(const [name,clicks,confirm,count,returned=false] of cases){
    const v=await page.evaluate(scenario,name);
    const pass=v.resident===clicks&&v.confirmed===confirm&&!v.swaps&&!v.battles&&!v.writes&&
      v.result.withdrawn===count&&v.result.ok===returned&&v.loan.join(',')===['pg_lv','pika_s'].slice(0,count).join(',')&&
      v.edit===(returned||name==='no-return'?1:0)&&v.open===(returned||name==='no-close')&&
      (name!=='partial'||/1.*2/.test(v.result.message));
    if(!pass){failed.push(name);console.log('MISMATCH',name,JSON.stringify(v))}
  }
  console.log('PEN728',process.env.ENGINE407||'chromium',cases.length,'cases, failed',failed.length,failed.join(','));
  assert.deepEqual(failed,[]);assert.deepEqual(errors,[]);
},{prepare407:setup}).catch(e=>{console.error(e);process.exitCode=1});
