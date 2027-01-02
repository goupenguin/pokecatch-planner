'use strict';
// Synthetic residents only. Compare the planner with the loaded game's own
// eligibility checks, selected parents and berries, including the reduced receipt.
const assert=require('node:assert/strict');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {fixture,source}=require('./pen712-confirm.ui.cjs');
const baseline=process.argv.includes('--baseline730');
async function verify(browser,engine){
  const page=await fixture(browser);
  try{
    await page.addScriptTag({content:source('pichu').replace('PCP.pichu={','PCP.pichu={getSequence166,fruitRisk710,')});
    const out=await page.evaluate(({ids,key})=>{
      const {Game:G}=client633,S=G.S,p=PCP.pichu;
      start712(10);
      const modern=!!G.penSupports,v41=!!G.penLay;
      if(modern)PCP.client640=Object.assign(()=>true,{clientVersion:client633.CONFIG.VERSION,client641:v41,noMegaSupport:v41||client633.CONFIG.VERSION==='0.6.401'});
      const pen=S.pension,fail={},checks={};
      const check=(type,pass,info)=>{
        checks[type]=(checks[type]||0)+1;
        if(!pass){const f=fail[type]??={n:0,examples:[]};if(++f.n<=3)f.examples.push(info)}
      };
      const set=list=>{
        pen.mons=list.map(([id,shiny=false,noEgg=false],i)=>({mon:{id,shiny,noEgg,level:82,uid:'case'+i,rank:1,reg:'kanto'},candy:0}));
        if(modern){
          const ditto=pen.mons.find(x=>x.mon.id===132);
          if(ditto)Object.assign(ditto,{sup:1,...v41&&!ditto.mon.shiny?{lay:1}:{}});
        }
      };
      const snap=()=>PCP.slim({trainer:S.trainer,adv:S.adv,mega:S.mega,pension:pen,items:S.items},{});
      const checkList=(type,list)=>{
        set(list);
        const q=p.pensionParents207(snap()),want=G.pensionLayers().map(x=>x.mon);
        check(type,q.ditto===(modern?Number(G.pensionHasDitto()):list.filter(m=>m[0]===132).length)&&q.colors.length===want.length&&
          want.every((m,i)=>!!m.shiny===q.colors[i]&&(!q.ids||m.id===q.ids[i])),[list,want.map(m=>m.id),q.colors]);
      };
      S.adv.gifts={};S.mega={g:{},s:{}};
      for(const id of ids)checkList('species',[[132],[id,true]]);
      for(const id of [442,479,47901,47902,47903,47904,47905]){
        const gift=({442:'spiritomb',479:'rotom-tv'})[id]||'rotom-'+['heat','wash','frost','fan','mow'][id-47901];
        for(const keys of [[],[gift],['rotom-tv'],[gift,'rotom-tv']]){
          S.adv.gifts=Object.fromEntries(keys.map(x=>[x,true]));
          checkList('quests',[[132],[id,true],[25]]);
        }
      }
      S.adv.gifts={};
      for(const id of [531,75311])for(const shiny of [false,true])for(const unlocked of [80,101]){
        S.adv.unlocked=unlocked;S.adv.badges=[];
        for(const found of ['none','g','s']){
          S.mega={g:{},s:{}};
          if(found!=='none')S.mega[found].audinite=[0,1];
          for(const others of [[],[[26]],[[132]],[[150]],[[531,!shiny]]])checkList('nurse',[[132],[id,shiny],...others]);
        }
      }
      S.mega={g:{},s:{}};
      const combos=[[[132],[132,true]],[[132,true],[132]],[[132,true,true],[25],[132,true],[26]],
        [[1,true],[132],[132,false,true],[26]],[[25],[132,true],[4,true],[150,true]],
        [[132],[490,true],[489],[47901,true]],[[132],[531,true],[25]],[[132],[25,true],[233],[474]]];
      for(const list of combos){
        checkList('mixed',list);
        for(const bx of [0,1,2,4])for(const start of [0,13,57,100,933,1261]){
          pen.eggs=[];pen.laid=start;pen.bx=bx;pen.egg=0;S.items['berry-oran']=8;
          const s=snap(),seq=p.getSequence166(s,key),next=p.futureEggs207(s,seq,4);
          for(let i=0;i<4;i++){
            pen.egg=239*60000;
            const e=G.usePensionBerry('berry-oran')?.eggs?.[0];
            if(!e)throw Error('native lay '+JSON.stringify([list,start,i]));
            const chosen=G.pensionLayers().findIndex(x=>x.mon.uid===e.pa.uid);
            const actual=G.fixedRoll('egg',e.k)<G.eggRate(e),row=next[i];
            check('eggs',row.result===actual&&row.boost===!!e.bx&&e.k===start+i&&
              (row.parentIndex===undefined||row.parentIndex===chosen),[list,start,bx,i,chosen,row.result,actual]);
          }
          const left=pen.bx||0;
          check('full',!G.usePensionBerry('berry-oran')&&pen.eggs.length===4&&left===(pen.bx||0),[list,start]);
        }
      }
      pen.eggs=[];pen.bx=0;pen.egg=239*60000;
      for(const list of [[[132],[132,true]],[[132,true],[25],[26,true]],[[132],[150,true],[25]]]){
        set(list);
        const s=snap(),layers=G.pensionLayers();
        let hit=0;
        for(let k=0;k<25000&&hit<10;k++){
          const roll=G.fixedRoll('egg',k);
          if(G.fixedRoll('egg',k,2)<.01||roll>=.125)continue;
          const parent=layers[Math.floor(G.fixedRoll('egg',k,1)*layers.length)].mon;
          const rate=G.eggRate({reg:parent.reg,sp:parent.shiny?2:0,sd:s.pen734?.mult||1});
          if(roll<rate||roll>=rate*2)continue;
          const current={...s,eggLaid:k};
          check('fruit',p.eggAdvice300(current,key).includes('用靛莓果后预计会闪')&&p.fruitRisk710(current,key,'berry-oran')?.now===true,[list,k]);
          hit++;
        }
        if(hit!==10)throw Error('need a larger deterministic sample');
      }
      for(const list of [[[132],[47902,true],[25]],[[132],[531,true],[25]],[[132],[75311],[26,true]]]){
        set(list);
        for(const earned of [true,false]){
          S.adv.gifts=earned?{'rotom-tv':true,'rotom-wash':true}:{};
          S.mega={s:earned?{audinite:[1,0]}:{},g:{}};
          S.pension.laid++;
          G.save();
          const light=fresh712(true,{}),full=snap();
          check('receipt',JSON.stringify(p.pensionParents207(light))===JSON.stringify(p.pensionParents207(full)),[list,earned]);
        }
      }
      return {checks,fail};
    },{ids:Object.keys(require('../chrome/data/species.json').sp).map(Number),key:require('../chrome/data/wild.json').key});
    console.log(baseline?'BASELINE':'CHECK',engine,JSON.stringify(out));
    if(!baseline)assert.deepEqual(out.fail,{});
    assert.deepEqual(page.errors,[]);
  }finally{await page.close()}
}
(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await pw[engine].launch({headless:true});
    try{await verify(b,engine)}finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
