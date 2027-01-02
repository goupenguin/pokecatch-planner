'use strict';
// Native entry with a saved team. No pre-solved day plan or worker responses.
const assert=require('node:assert/strict');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {open,inject}=require('./vx633-all-teamswitch-matrix.test.cjs');
const {setup888}=require('./ug888.ui.cjs');
async function scenario(browser,mode,w=390,h=844){
 const page=await open(browser,w,h);
 try{
  await setup888(page,'auto');
  const orig=await page.evaluate(mode=>{
    const a=client633,g=a.Game,s=g.S,list=Cloud.friends.list;
    const held=mode.startsWith('held'),id='f:guest0:p0';
    // Fully trained support and an exact saved order. Only the user's entry
    // event may open the team editor. The fixture never dispatches a team.
    store633.pcpUgGoal='mega';store633.pcpUgStart=mode==='manual'?1:150;
    if(held){
      s.fl.copies[id]={...list[0].lend[0],uid:id,xp:0,lent:{from:'guest0',u:'p0'}};
      s.eventTeams['under:0']=['m10','m11',id];
      if(mode==='heldOnly'){
        s.mons=s.mons.filter(m=>m.uid==='m10'||m.uid==='m11');
        s.team=[];
      }
      if(mode==='heldGone'){list.splice(0);a.Cloud.friends.test?.(list)}
    }
    if(mode==='weaker'){
      Object.assign(list[0].lend[0],{id:25,shiny:false,rank:0,level:1});a.Cloud.friends.test?.(list);
    }
    s.adv.layout=6;
    g.save();a.Screens.underground.render();
    const d=window.diag895={jobs:[],responses:[],events:0,starts:0},seen=new WeakSet();
    document.addEventListener('click',e=>{
      if(e.target.closest('[data-ug-go],#evt-go,[data-cr-go]')){e.preventDefault();e.stopImmediatePropagation();d.starts++}
      if(e.target.closest('#evt-grid .pc-cell,#evt-team .slot,#evt-save'))d.events++;
    },true);
    const post=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(m,...rest){
      for(const {job:j} of m?.jobs||[])if(j.k==='ugPicker'){
        const l=j.lend440;
        d.jobs.push({start:j.start,fixed:j.fixed252,goal:m.snap.ugGoal,base:l?.base,current:l?.current,offers:l?.offers.map(x=>[x.selected,x.bonus])});
      }
      if(!seen.has(this)){
        this.addEventListener('message',({data:x})=>{
          if(x?.t==='done'&&x?.res&&(x.res.borrow440||x.res.compared514||x.res.chosen535||x.res.unverified507)){
            const r=x.res,c=r.borrow440||r.compared514;
            d.responses.push({team:r.chosen535||c?.team,before:c?.before?.value,after:c?.after?.value,better:c?.better,retained:c?.retained,unknown:r.unverified507});
          }
        });
        seen.add(this);
      }
      return post.call(this,m,...rest);
    };
    window.state895=()=>{
      const raw=saved633(),st=test633.status();
      return {team:raw.eventTeams['under:0'],sent:raw.under.sent,from:document.querySelector('[data-ug-from="0"]')?.value,slots:raw.under.slots.length,
        open:!!document.querySelector('#evt-pick.open'),status:st,copy:!!raw.fl.copies?.[id],...diag895,go:run888.go,leaks:run888.ids};
    };
    return [...s.eventTeams['under:0']];
  },mode);
  await inject(page);
  const slot=page.locator('[data-ug-slot="0.0"]');
  await slot.waitFor({state:'visible'});
  await page.waitForFunction(value=>document.querySelector('[data-ug-from="0"]')?.value===value,mode==='manual'?'1':'150',{timeout:6000});
  await slot.tap();
  await page.locator('#evt-pick.open').waitFor({state:'visible'});
  if(mode==='cancel')await page.locator('[data-evt-close]').first().tap();
  await page.waitForFunction(()=>{const st=state895();return !st.open||st.status.cancelled||st.status.done&&!st.status.running},null,{timeout:12500}).catch(()=>{});
  const result=await page.evaluate(()=>state895());
  console.log('OBS',mode,JSON.stringify(result));
  assert.equal(result.sent,0);assert.equal(result.slots,0);assert.equal(result.go,0);assert.equal(result.starts,0);
  assert.equal(result.leaks,0);
  assert.deepEqual(page.errors,[]);
 }catch(e){
   console.error(mode,await page.evaluate(()=>window.state895?.()).catch(()=>null));
   throw e;
 }finally{await page.close()}
}
(async()=>{
 const b=await pw[process.env.ENGINE407||'chromium'].launch({headless:true});
 const args=process.argv.slice(2);
 try{for(const mode of args.length?args:['own','held','weaker','heldOnly','heldGone','manual','cancel'])await scenario(b,mode)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
