'use strict';
// Read-only structural check for locally captured game markup. Never loads
// scripts, styles, iframes, images or external URLs. No snapshot text, paths,
// team identifiers or account values are included in the report.
const fs=require('node:fs');
const {JSDOM,VirtualConsole}=require('jsdom');
const raid='#screen-raid.active #raid-root';
const targets={
 team:['#screen-team.active','#team-slots .slot','#pc-grid','#pc-search'],
 pension:['#screen-pension.active .pen-panel','.pen-top','#pen-eggs .pen-egg'],
 map:['#screen-map.active','.mp-act [data-go],.rg.open.active'],
 dex:['#modal-root.open .dexcard','.dc-top .dc-hero img','.evo.cur[data-evo]'],
 underground:['#screen-underground.active #ug-root','.ug-bay[data-bay] [data-ug-slot]','[data-ug-from]','[data-ug-go]'],
 world:['#evt-pick.open','#evt-pick-head .wb-leg,#evt-pick-head .evt-leg [data-id="493"]','#evt-team .slot','#evt-pc'],
 raid:[raid,'[data-raid-drawer="mega"],[data-raid-draw],[data-raid-reroll],[data-raid-page="chroma"]'],
 tower:[raid+' #tower-root','.tw-body .tw-card'],
 bloc:[raid+' #bloc-root','.bb-body .bb-boss','[data-bb-team]'],
 candy:[raid,'.cr .cr-hero','[data-cr-team]'],
 casino:['#screen-casino.active #cs-root','.cs-tabs','.cs-slots .cs-mult','.cs-slots .cs-start'],
 trade:['#screen-trade.active #trade-root','[data-ot-tab]']
};
function inspect(html){
 // Both script execution and external resource loading are off by default.
 const dom=new JSDOM(html,{virtualConsole:new VirtualConsole()});
 try{return collect(dom.window.document)}
 finally{dom.window.close()}
}
function collect(doc){
 const found=[];
 if(doc.querySelector('#tabs[aria-label="规划"],#recalc-panel,#minpanel'))return found;
 for(const el of doc.querySelectorAll('script,style,template,noscript,iframe,object,embed,[data-pcp],[id^="pcp-"],[hidden],[inert],[aria-hidden="true"]'))el.remove();
 for(const el of doc.querySelectorAll('[style]')){
   if(el.style.display==='none'||['hidden','collapse'].includes(el.style.visibility))el.remove();
 }
 if(doc.querySelectorAll('[id^=screen-].active').length>1)return found;
 for(const [name,[selector,...parts]] of Object.entries(targets)){
   const roots=doc.querySelectorAll(selector);
   if(roots.length!==1)continue;
   const root=roots[0];
   if(!parts.every(s=>root.querySelector(s)))continue;
   if(name==='team'&&root.querySelectorAll('#team-slots .slot').length!==6)continue;
   if(name==='world'&&root.querySelectorAll('#evt-team .slot').length!==6)continue;
   found.push(name);
 }
 return found;
}
module.exports={inspect};
if(require.main===module){
 const files=process.argv.slice(2);
 if(!files.length){console.error('Provide local HTML snapshots');process.exitCode=2}
 else{
   const seen=new Set();
   for(const [index,file] of files.entries()){
     try{
       if(!fs.statSync(file).isFile())throw Error();
       const matches=inspect(fs.readFileSync(file,'utf8'));
       for(const name of matches)seen.add(name);
       console.log(JSON.stringify({snapshot:index+1,matches}));
     }catch{console.error('Unreadable snapshot',index+1);process.exitCode=2}
   }
   const missing=Object.keys(targets).filter(k=>!seen.has(k));
   console.log(JSON.stringify({scope:'markup only',matched:seen.size,missing}));
   if(missing.length&&!process.exitCode)process.exitCode=1;
 }
}
