(function (root) {
  'use strict';
  const buildOf=snap=>snap.client640?'c06-tower736':'c06-tower614';
  // A saved battle tick changes every few seconds. Battle Tower combat ignores
  // DAYTIME/night bonus in 0.6.33+; only the UTC day (weekly theme) matters.
  function clockKey614(time){
    return String(Math.floor((Number(time)||Date.now())/86400000));
  }
  if (!root.createTowerEngine && typeof module !== 'undefined' && module.exports) require('./tower-engine.js');

  // Version 0.6.252: inherited moves for alternate forms and fairy Arceus.
  // Store battle-rule facts only; retain the planner's independent execution path.
  const formLearn252=[{"ids":[42101],"learn":[[1,"tackle",420],[1,"morning-sun",420],[6,"leafage",420],[10,"growth",420],[15,"helping-hand",0],[15,"grass-knot",420],[20,"magical-leaf",0],[25,"sunny-day",0],[28,"leech-seed",0],[30,"giga-drain",420],[35,"take-down",0],[40,"lucky-chant",420],[48,"worry-seed",0],[54,"solar-beam",0]]},{"ids":[52101],"learn":[[1,"gust",519],[1,"growl",519],[4,"leer",519],[8,"quick-attack",519],[12,"taunt",0],[15,"aerial-ace",519],[20,"swagger",0],[26,"feather-dance",0],[30,"secret-power",519],[36,"detect",0],[50,"roost",0],[50,"sky-attack",0],[58,"tailwind",0]]},{"ids":[66601,66606,66611,66615],"learn":[[1,"tackle",664],[1,"string-shot",664],[6,"stun-spore",664],[9,"protect",665],[11,"gust",0],[12,"light-screen",0],[15,"bug-bite",664],[19,"struggle-bug",665],[24,"air-cutter",0],[29,"psybeam",0],[31,"safeguard",0],[31,"aromatherapy",0],[33,"supersonic",0],[37,"draining-kiss",0],[42,"air-slash",0],[45,"quiver-dance",0],[47,"bug-buzz",0],[55,"hurricane",0],[55,"powder",0]]},{"ids":[66602,66607,66612],"learn":[[1,"tackle",664],[1,"string-shot",664],[6,"stun-spore",664],[9,"protect",665],[11,"gust",0],[12,"light-screen",0],[16,"bug-bite",664],[20,"struggle-bug",665],[24,"air-cutter",0],[29,"psybeam",0],[31,"safeguard",0],[31,"aromatherapy",0],[34,"supersonic",0],[38,"draining-kiss",0],[42,"air-slash",0],[45,"quiver-dance",0],[47,"bug-buzz",0],[55,"hurricane",0],[55,"powder",0]]},{"ids":[66603],"learn":[[1,"tackle",664],[1,"string-shot",664],[6,"stun-spore",664],[9,"protect",665],[10,"gust",0],[12,"light-screen",0],[15,"bug-bite",664],[20,"struggle-bug",665],[24,"air-cutter",0],[28,"psybeam",0],[31,"safeguard",0],[31,"aromatherapy",0],[33,"supersonic",0],[37,"draining-kiss",0],[41,"air-slash",0],[45,"quiver-dance",0],[46,"bug-buzz",0],[55,"hurricane",0],[55,"powder",0]]},{"ids":[66604,66608,66613,66618],"learn":[[1,"tackle",664],[1,"string-shot",664],[6,"stun-spore",664],[9,"protect",665],[10,"gust",0],[12,"light-screen",0],[15,"bug-bite",664],[20,"struggle-bug",665],[24,"air-cutter",0],[28,"psybeam",0],[31,"safeguard",0],[31,"aromatherapy",0],[33,"supersonic",0],[38,"draining-kiss",0],[42,"air-slash",0],[45,"quiver-dance",0],[46,"bug-buzz",0],[55,"hurricane",0],[55,"powder",0]]},{"ids":[66605,66614,66619],"learn":[[1,"tackle",664],[1,"string-shot",664],[6,"stun-spore",664],[9,"protect",665],[10,"gust",0],[12,"light-screen",0],[15,"bug-bite",664],[20,"struggle-bug",665],[25,"air-cutter",0],[29,"psybeam",0],[31,"safeguard",0],[31,"aromatherapy",0],[33,"supersonic",0],[38,"draining-kiss",0],[43,"air-slash",0],[45,"quiver-dance",0],[47,"bug-buzz",0],[55,"hurricane",0],[55,"powder",0]]},{"ids":[66609],"learn":[[1,"tackle",664],[1,"string-shot",664],[6,"stun-spore",664],[9,"protect",665],[10,"gust",0],[12,"light-screen",0],[15,"bug-bite",664],[20,"struggle-bug",665],[25,"air-cutter",0],[29,"psybeam",0],[31,"safeguard",0],[31,"aromatherapy",0],[33,"supersonic",0],[38,"draining-kiss",0],[42,"air-slash",0],[45,"quiver-dance",0],[46,"bug-buzz",0],[55,"hurricane",0],[55,"powder",0]]},{"ids":[66610],"learn":[[1,"tackle",664],[1,"string-shot",664],[6,"stun-spore",664],[9,"protect",665],[11,"gust",0],[12,"light-screen",0],[15,"bug-bite",664],[19,"struggle-bug",665],[24,"air-cutter",0],[28,"psybeam",0],[31,"safeguard",0],[31,"aromatherapy",0],[32,"supersonic",0],[37,"draining-kiss",0],[42,"air-slash",0],[45,"quiver-dance",0],[46,"bug-buzz",0],[55,"hurricane",0],[55,"powder",0]]},{"ids":[66616],"learn":[[1,"tackle",664],[1,"string-shot",664],[6,"stun-spore",664],[9,"protect",665],[11,"gust",0],[12,"light-screen",0],[16,"bug-bite",664],[20,"struggle-bug",665],[24,"air-cutter",0],[29,"psybeam",0],[31,"safeguard",0],[31,"aromatherapy",0],[34,"supersonic",0],[38,"draining-kiss",0],[43,"air-slash",0],[45,"quiver-dance",0],[48,"bug-buzz",0],[55,"hurricane",0],[55,"powder",0]]},{"ids":[66617],"learn":[[1,"tackle",664],[1,"string-shot",664],[6,"stun-spore",664],[9,"protect",665],[10,"gust",0],[12,"light-screen",0],[15,"bug-bite",664],[20,"struggle-bug",665],[24,"air-cutter",0],[29,"psybeam",0],[31,"safeguard",0],[31,"aromatherapy",0],[34,"supersonic",0],[38,"draining-kiss",0],[42,"air-slash",0],[45,"quiver-dance",0],[47,"bug-buzz",0],[55,"hurricane",0],[55,"powder",0]]},{"ids":[66801],"learn":[[1,"tackle",667],[1,"leer",667],[5,"ember",667],[8,"work-up",667],[11,"headbutt",0],[15,"noble-roar",0],[16,"swift",667],[23,"fire-fang",0],[28,"endeavor",0],[30,"burning-jealousy",0],[35,"tera-blast",667],[40,"flamethrower",0],[44,"crunch",0],[48,"heat-wave",667],[53,"hyper-voice",0],[68,"overheat",0]]},{"ids":[66901],"learn":[[1,"tackle",0],[5,"vine-whip",0],[9,"fairy-wind",0],[10,"safeguard",0],[10,"lucky-chant",0],[15,"razor-leaf",0],[20,"draining-kiss",0],[20,"wish",0],[24,"magical-leaf",0],[24,"grassy-terrain",0],[30,"dazzling-gleam",0],[33,"synthesis",0],[33,"aromatherapy",0],[36,"giga-drain",0],[37,"misty-terrain",0],[41,"moonblast",0],[54,"energy-ball",0],[74,"petal-dance",0]]},{"ids":[66902],"learn":[[1,"tackle",0],[6,"vine-whip",0],[10,"fairy-wind",0],[10,"safeguard",0],[10,"lucky-chant",0],[15,"razor-leaf",0],[20,"draining-kiss",0],[20,"wish",0],[24,"magical-leaf",0],[24,"grassy-terrain",0],[30,"dazzling-gleam",0],[33,"synthesis",0],[33,"aromatherapy",0],[36,"giga-drain",0],[37,"misty-terrain",0],[41,"moonblast",0],[54,"energy-ball",0],[74,"petal-dance",0]]},{"ids":[66903],"learn":[[1,"tackle",0],[6,"vine-whip",0],[10,"fairy-wind",0],[10,"safeguard",0],[10,"lucky-chant",0],[15,"razor-leaf",0],[20,"draining-kiss",0],[20,"wish",0],[24,"grassy-terrain",0],[25,"magical-leaf",0],[30,"dazzling-gleam",0],[33,"synthesis",0],[33,"aromatherapy",0],[36,"giga-drain",0],[37,"misty-terrain",0],[41,"moonblast",0],[54,"energy-ball",0],[74,"petal-dance",0]]},{"ids":[66904],"learn":[[1,"tackle",0],[6,"vine-whip",0],[10,"safeguard",0],[10,"lucky-chant",0],[11,"fairy-wind",0],[15,"razor-leaf",0],[19,"draining-kiss",0],[20,"wish",0],[24,"magical-leaf",0],[24,"grassy-terrain",0],[30,"dazzling-gleam",0],[33,"synthesis",0],[33,"aromatherapy",0],[36,"giga-drain",0],[37,"misty-terrain",0],[41,"moonblast",0],[54,"energy-ball",0],[74,"petal-dance",0]]},{"ids":[67001],"learn":[[1,"tackle",66900],[5,"vine-whip",66900],[9,"fairy-wind",66900],[10,"safeguard",0],[10,"lucky-chant",66900],[15,"razor-leaf",0],[20,"wish",0],[20,"draining-kiss",66900],[25,"magical-leaf",0],[27,"grassy-terrain",0],[30,"dazzling-gleam",66900],[33,"aromatherapy",66900],[36,"giga-drain",66900],[38,"synthesis",0],[43,"misty-terrain",0],[46,"moonblast",0],[54,"energy-ball",66900],[74,"petal-dance",0]]},{"ids":[67002],"learn":[[1,"tackle",66900],[6,"vine-whip",66900],[10,"safeguard",0],[10,"fairy-wind",66900],[10,"lucky-chant",66900],[15,"razor-leaf",0],[20,"wish",0],[20,"draining-kiss",66900],[25,"magical-leaf",0],[27,"grassy-terrain",0],[30,"dazzling-gleam",66900],[33,"aromatherapy",66900],[36,"giga-drain",66900],[38,"synthesis",0],[43,"misty-terrain",0],[46,"moonblast",0],[54,"energy-ball",66900],[74,"petal-dance",0]]},{"ids":[67003],"learn":[[1,"tackle",66900],[6,"vine-whip",66900],[10,"safeguard",0],[10,"lucky-chant",66900],[11,"fairy-wind",66900],[15,"razor-leaf",0],[19,"draining-kiss",66900],[20,"wish",0],[25,"magical-leaf",0],[27,"grassy-terrain",0],[30,"dazzling-gleam",66900],[33,"aromatherapy",66900],[36,"giga-drain",66900],[38,"synthesis",0],[43,"misty-terrain",0],[46,"moonblast",0],[54,"energy-ball",66900],[74,"petal-dance",0]]},{"ids":[67004],"learn":[[1,"tackle",66900],[5,"vine-whip",66900],[10,"safeguard",0],[10,"fairy-wind",66900],[10,"lucky-chant",66900],[15,"razor-leaf",0],[19,"draining-kiss",66900],[20,"wish",0],[25,"magical-leaf",0],[27,"grassy-terrain",0],[30,"dazzling-gleam",66900],[33,"aromatherapy",66900],[36,"giga-drain",66900],[38,"synthesis",0],[43,"misty-terrain",0],[46,"moonblast",0],[54,"energy-ball",66900],[74,"petal-dance",0]]},{"ids":[67101],"learn":[[1,"tackle",66900],[6,"vine-whip",66900],[10,"safeguard",67000],[10,"fairy-wind",66900],[10,"lucky-chant",66900],[15,"razor-leaf",67000],[20,"wish",67000],[20,"draining-kiss",66900],[25,"magical-leaf",67000],[27,"grassy-terrain",67000],[30,"dazzling-gleam",66900],[33,"aromatherapy",66900],[36,"giga-drain",66900],[38,"synthesis",67000],[43,"misty-terrain",67000],[46,"moonblast",67000],[54,"energy-ball",66900],[74,"petal-dance",67000]]},{"ids":[67102],"learn":[[1,"tackle",66900],[6,"vine-whip",66900],[10,"safeguard",67000],[10,"lucky-chant",66900],[11,"fairy-wind",66900],[15,"razor-leaf",67000],[19,"draining-kiss",66900],[20,"wish",67000],[25,"magical-leaf",67000],[27,"grassy-terrain",67000],[30,"dazzling-gleam",66900],[33,"aromatherapy",66900],[36,"giga-drain",66900],[38,"synthesis",67000],[43,"misty-terrain",67000],[46,"moonblast",67000],[54,"energy-ball",66900],[74,"petal-dance",67000]]},{"ids":[67103,67104],"learn":[[1,"tackle",66900],[5,"vine-whip",66900],[10,"safeguard",67000],[10,"fairy-wind",66900],[10,"lucky-chant",66900],[15,"razor-leaf",67000],[19,"draining-kiss",66900],[20,"wish",67000],[25,"magical-leaf",67000],[27,"grassy-terrain",67000],[30,"dazzling-gleam",66900],[33,"aromatherapy",66900],[36,"giga-drain",66900],[38,"synthesis",67000],[43,"misty-terrain",67000],[46,"moonblast",67000],[54,"energy-ball",66900],[74,"petal-dance",67000]]}];
  // 0.6.252 arena class metadata affects the combat PRNG: a paired name
  // consumes two or more random draws. Only flags and type rules, not art/names.
  const arenaFacts252=[[0,0,null],[1,0,null],[0,0,["bug"]],[0,0,null],[1,0,null],[0,0,null],[0,0,["rock","ground"]],[0,0,["water"]],[1,0,null],[0,0,null],[1,0,null],[0,0,["flying"]],[0,0,null],[1,0,null],[0,0,["fighting"]],[0,0,["psychic"]],[1,0,["psychic"]],[0,0,null],[0,0,["water","fighting"]],[0,0,["water"]],[1,0,["water"]],[0,0,null],[0,0,["electric"]],[1,1,null],[0,0,["bug","poison","ghost"]],[1,0,null],[1,0,["fighting"]],[0,0,null],[0,0,null],[1,0,null],[0,1,null],[0,1,["water"]],[0,0,null],[1,0,null],[0,0,["bug"]],[0,0,null],[1,0,null],[0,0,null],[0,0,["rock","ground"]],[0,0,["water"]],[1,0,null],[0,0,null],[1,0,null],[0,0,["flying"]],[0,0,null],[1,0,null],[0,0,["fighting"]],[0,0,["psychic"]],[1,0,["psychic"]],[0,0,null],[0,0,["water","fighting"]],[0,0,["water"]],[1,0,["water"]],[0,0,null],[0,0,["electric"]],[1,1,null],[1,0,["ice"]],[0,0,["ice"]],[0,0,null],[1,0,["grass"]],[0,0,["rock","ground"]],[0,0,["electric","normal"]],[1,0,["electric","normal"]],[1,0,null],[0,0,null],[0,0,null],[0,0,["dragon"]],[0,0,["water"]],[1,0,["water"]],[0,0,null],[1,0,null],[0,0,null],[0,0,["rock","ground"]],[0,0,["water"]],[1,0,null],[0,0,null],[1,0,null],[0,0,null],[1,0,null],[0,0,["fighting"]],[0,0,["psychic"]],[1,0,["psychic"]],[0,0,null],[0,0,["electric"]],[0,0,["water"]],[1,0,["water"]],[0,0,null],[1,1,null],[0,0,["electric","poison"]],[0,0,["poison"]],[0,0,["flying"]],[0,0,null],[1,0,null],[0,0,null],[0,0,["rock","ground"]],[0,0,["water"]],[0,0,["water"]],[1,0,["water"]],[1,0,null],[1,0,null],[0,0,null],[0,0,null],[1,0,null],[0,0,null],[1,0,null],[0,0,["fighting"]],[1,0,["fighting"]],[0,0,["psychic"]],[1,0,["psychic"]],[1,1,null],[0,0,["electric","poison"]],[0,0,null],[1,0,null],[0,0,null],[1,0,null],[0,0,["flying"]],[1,0,["fairy"]],[1,0,["ghost","psychic"]],[0,0,null],[1,0,null],[0,0,null],[1,0,null],[0,0,null],[0,0,null],[1,0,null]];
  function arenaClass252(types,roll){
    const general=arenaFacts252.filter(x=>!x[2]);
    const themed=arenaFacts252.filter(x=>x[2]&&types.every(t=>t.some(v=>x[2].includes(v))));
    const pool=themed.length&&roll<.5?themed:general;
    const r=themed.length?(roll<.5?roll*2:roll*2-1):roll;
    const x=pool[Math.floor(r*pool.length)];
    return {name:'Tower trainer',sprite:'tower',f:!!x[0],duo:!!x[1]};
  }
  function engine252(math,date,modern=false){
    const e=root.createTowerEngine(math,date);
    e.STORY.selectTowerClass=arenaClass252;
    setForms432(e,formLearn252);
    e.client640=modern===true;
    if(e.client640)e.CONFIG.TOWER.SHINY={FLOORS:[201,211,221],STAT:15};
    e.applyTowerRules736?.();
    return e;
  }
  function setForms432(e,formLearn252){
    const {Game:g,FORMS:f,MOVES:m}=e;
    for(const {ids,learn} of formLearn252)for(const id of ids){
      g.DEX[id].learnAll=learn.map(([level,move,origin])=>[level,move,origin===0?id:origin===66900||origin===67000?origin+id%100:origin]);
    }
    if(!g.DEX[49317]){
      const id=49317,from=g.DEX[49316],convert=move=>move==='judgment-steel'?'judgment-fairy':move;
      m['judgment-fairy']={...m['judgment-steel'],type:'fairy'};
      const form={id,base:493,slug:'arceus-fairy',form:'Fairy',types:['fairy'],single:true,plate:'fairy'};
      f.LIST.push(form);f.ids.push(id);
      const dex={...from,id,form:'Fairy',types:['fairy'],learn:from.learn.map(([l,v])=>[l,convert(v)]),learnAll:from.learnAll.map(([l,v])=>[v==='swift'||v==='earth-power'?l-1:l,convert(v),id])};
      g.DEX[id]=dex;e.POKEDEX.push(dex);
      for(const [key,value] of Object.entries({baseOf:493,single:493,isForm:true,plateOf:'fairy'})){
        const raw=f[key];f[key]=x=>+x===id?value:raw(x);
      }
    }
    return e;
  }
  // The offline compiler uses the same corrected inheritance and form rules.
  if(typeof module==='object'&&module.exports)Object.assign(module.exports,{
    combatEngine432:(math=Math,date=Date,modern=false)=>engine252(math,date,modern),setForms432,formLearn252
  });
  const catalogs=[];
  const catalog721=s=>catalogs[+(s?.client640===true)]??=engine252(Math,Date,s?.client640);
  const tower = s => catalog721(s).Tower;
  // Distinct R5 forms include residents outside the Tower pool. Older slim
  // snapshots and standalone replays may lack the precomputed form list.
  const god736=m=>(m.i===493||m.i>=49301&&m.i<=49317)&&!m.lent&&!m.borrowed&&!String(m.u).startsWith('f:');
  const bonus736=root.PCP?.godBonus736||(n=>n===18?.2:n*.01);
  function mastered736(snap){
    if(snap.god736?.mastered)return snap.god736.mastered;
    const forms=new Set();
    for(const m of snap.mons)if(m.r>=5&&god736(m))forms.add(m.i);
    return [...forms];
  }
  const godBonus736=snap=>snap.client640?snap.god736?.colours?.map(x=>x.bonus)??snap.god736?.bonus??bonus736(mastered736(snap).length):0;
  function quick736(snap){
    const all=pool(snap),mons=all.filter(m=>m.l===100);
    if(!mons.length)return null;
    const out={...snap,mons};
    if(snap.client640&&mons.some(god736)){
      // The quick training list limits entrants, not the plates they can use.
      out.towerForms736=[...new Set(all.filter(god736).map(m=>m.i))].sort((a,b)=>a-b);
      if(!snap.god736?.mastered){
        const mastered=mastered736(snap);
        out.god736={mastered,count:mastered.length,bonus:bonus736(mastered.length)};
      }
    }
    return out;
  }
  function trained736(snap,selected,upgrade){
    if(snap.client640&&snap.god736?.colours){
      const changed=[],first=new Map(),colourOf=new Map();
      const mons=snap.mons.map(m=>{
        const next=selected(m)?upgrade(m):m;
        if(god736(m)){
          colourOf.set(m.u,!!m.s);
          if(next!==m)changed.push(next);
          if(next.r>=5&&m.r<5&&!snap.god736.colours[+!!m.s].mastered.includes(m.i)){
            const key=m.i+'|'+Number(!!m.s);
            first.set(key,first.has(key)?null:m.u);
          }
        }
        return next;
      });
      const g=root.PCP.refreshGod736(snap,changed);
      for(let i=0;i<mons.length;i++)if(god736(mons[i])){
        const bonus=g.colours[+!!mons[i].s].bonus;
        if(mons[i].god736!==bonus)mons[i]={...mons[i],god736:bonus};
      }
      return {...snap,mons,god736:g,towerSupport736:{colourOf,owners:new Set(colourOf.keys()),
        promoted:new Set([...first.values()].filter(u=>u!=null))}};
    }
    let forms,added;
    const mons=snap.mons.map(m=>{
      if(!selected(m))return m;
      const next=upgrade(m);
      if(snap.client640&&next.r>=5&&god736(m)&&!(m.r>=5)){
        forms??=new Set(mastered736(snap));
        if(!forms.has(m.i)){
          forms.add(m.i);
          (added??=new Map()).set(m.i,m.u);
        }else added?.delete(m.i); // two promotions of the same form give only one bonus
      }
      return next;
    });
    const out={...snap,mons};
    if(added){
      out.god736={...snap.god736,count:forms.size,mastered:[...forms],bonus:bonus736(forms.size)};
      out.towerSupport736={promoted:new Set(added.values()),owners:new Set(mons.filter(god736).map(m=>m.u))};
    }
    return out;
  }
  const weekKey = (time = Date.now()) => {
    const date = new Date(time);
    date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
    return date.toISOString().slice(0, 10);
  };
  // Match Tower.newRun's allMons + underMons order, including tied stats.
  // A linked destination group is excluded regardless of which side is open.
  function pool(snap) {
    const home=[],under=[],seen=new Set(),to=snap.towerInput?.to;
    for(const m of snap.mons){
      const region=m.towerRegion==='kanto2'?'johto':m.towerRegion||'kanto';
      if(m.towerLocked||m.link89===true||to&&region===to||m.u==null||seen.has(String(m.u)))continue;
      const list=!m.w||m.w==='box'||m.w==='candy'?home:/^under\d+$/.test(m.w)?under:null;
      if(list){seen.add(String(m.u));list.push(m)}
    }
    return home.concat(under);
  }
  // The game stores a weekly best and an all-time best, not the last failed run.
  // Fall back to the last saved week before using the all-time record. Never
  // round to a reward milestone or substitute a simulated run for a record.
  const validGoal635=n=>Number.isSafeInteger(n)&&n>=1&&n<=1000000;
  // A Monday rollover can clear the in-memory run before the next game save.
  function runFloor749(snap,week=weekKey()){
    const t=snap?.tower;
    return validGoal635(t?.runFloor)&&(!t.runWeek||t.runWeek===week)?t.runFloor:0;
  }
  function record635(snap,week){
    const t=snap.tower||{},live=Math.max(0,runFloor749(snap,week)-1);
    const best=validGoal635(t.bestFloor)&&(!t.bestWeek||t.bestWeek<=week)?t.bestFloor:0;
    if(live>best)return {floor:live,label:'本趟已过'};
    if(best)return {floor:best,label:t.bestWeek===week?'本周纪录':'上次纪录'};
    if(validGoal635(t.top))return {floor:t.top,label:'历史纪录'};
    return {floor:0,label:'还没有过层纪录'};
  }
  function nextTarget(snap,week){
    const chosen=root.PCInvestView?.selected635?.(snap,week);
    return validGoal635(chosen)?chosen:Math.min(1000000,record635(snap,week).floor+10);
  }
  const switchAt=snap=>Number.isSafeInteger(snap.towerSwitchAt)&&snap.towerSwitchAt>=1?snap.towerSwitchAt:null;
  const switching = snap => (snap.autoSwitch ?? snap.training?.autoSwitch) !== false;
  const shinyIds600=snap=>snap.mons.filter(m=>m.s).map(m=>m.i);
  // Candy Factory copies remain home entrants in Tower.newRun, in box order.
  const place739=w=>w==='candy'?'box':w;
  const inputs = (snap,available=pool(snap),shiny=shinyIds600(snap)) => JSON.stringify([buildOf(snap), ...(snap.client640?[godBonus736(snap),snap.towerForms736,snap.god736?.colourKey??snap.god736?.mastered]:[]), clockKey614(snap.lastTick), snap.seed?.id, snap.seed?.since, switching(snap), switchAt(snap), snap.tower?.bestWeek,Math.floor((snap.tower?.bestFloor||0)/10),
      snap.towerInput?.chapter,snap.towerInput?.unlocked,snap.towerInput?.to,snap.dexShiny,shiny,
      available.map(mon => {
        const up=mon.taste?.up;
        return [mon.u,mon.i,mon.l,mon.r,mon.s,mon.taste?.h,up?.atk||0,up?.def||0,up?.spa||0,up?.spd||0,up?.spe||0,
          mon.towerBan||mon.b,mon.towerRegion,place739(mon.w)];
      })]);
  const hashInputs600 = input => {
    let hash = 2166136261;
    for (let index = 0; index < input.length; index++) hash = Math.imul(hash ^ input.charCodeAt(index), 16777619);
    return hash >>> 0;
  };
  let sigInput600 = null;
  const signature = snap => {
    const input = sigInput600 !== null ? sigInput600 : inputs(snap);
    sigInput600 = null;
    return hashInputs600(input);
  };
  // The native card, planner, background request and idle task must agree
  // on one roster and week. An idle write must never replace other events.
  const key418=(snap,week,ver,pace=2.5,sig=signature(snap))=>
    ['tower',week,ver,buildOf(snap),sig,'p'+pace].join('|');
  function valid418(r,snap,week,pace,sig,allowed721){
    const n=r?.samples;
    if(!Number.isInteger(n)||n<1||n>11||r.autoSwitch!==true||r.switchAt!=null||r.model!==4||r.build!==buildOf(snap)||r.kind!=='tower'||
       r.week!==week||r.signature!==sig||r.pace!==pace||!Array.isArray(r.floors)||r.floors.length!==n||
       !r.floors.every(v=>Number.isInteger(v)&&v>=0)||!Array.isArray(r.range)||r.range.length!==2)return false;
    const sorted=r.floors.slice().sort((a,b)=>a-b),q=x=>sorted[Math.floor((n-1)*x)];
    if(r.floor!==(sorted[Math.floor(n/2)]+q(.5))/2||r.range[0]!==q(.1)||r.range[1]!==q(.9)||r.max!==sorted[n-1])return false;
    const first=r.first418;
    if(first?.seed!==1||first.floor!==r.floors[0]||!Array.isArray(r.roster)||!r.roster.length)return false;
    const roster=new Set(r.roster),allowed=allowed721||new Set(pool(snap).map(m=>m.u));
    const validTeam=x=>Array.isArray(x.team)&&x.team.length&&Number.isInteger(x.openingLimit)&&
      x.team.length<=x.openingLimit&&new Set(x.team).size===x.team.length&&x.team.every(u=>roster.has(u))&&
      Array.isArray(x.entered)&&x.entered.every(pair=>Array.isArray(pair)&&roster.has(pair[0])&&Number.isInteger(pair[1]));
    return roster.size===r.roster.length&&r.roster.every(u=>allowed.has(u))&&
      Array.isArray(first.roster)&&first.roster.length===r.roster.length&&
      first.roster.every((u,i)=>u===r.roster[i])&&validTeam(r)&&validTeam(first);
  }
  function complete418(r,snap,week,pace=2.5,sig=signature(snap),allowed721){
    return r?.samples===11&&valid418(r,snap,week,pace,sig,allowed721);
  }
  function report418(snap,week,ver,plans,idle,pace=2.5,preparedSig,allowed721){
    if(!snap?.mons||snap.lockOnly||(!plans?.['last|tower|'+week]&&!idle))return null;
    const sig=preparedSig??signature(snap),key=key418(snap,week,ver,pace,sig);
    const manual=plans?.[key]?.res;
    if(complete418(manual,snap,week,pace,sig,allowed721))return manual;
    if(idle?.key===key&&complete418(idle.res,snap,week,pace,sig,allowed721))return idle.res;
    if(idle?.next?.key===key&&complete418(idle.next.res,snap,week,pace,sig,allowed721)){
      const r=idle.next.res,target=nextTarget(snap,week);
      return r.target===target?r:{...r,target};
    }
    // A foreground attempt may finish a smaller batch on a slow device.
    // Keep its actual sample count visible. Idle work still requires eleven.
    return manual?.samples<11&&valid418(manual,snap,week,pace,sig,allowed721)?manual:null;
  }
  // Project the chosen floor onto existing reports. A new target, a changed
  // party and an absent future report never trigger a background simulation.
  function weeks721(snap,week,ver,plans,idle,target){
    const dates=[0,1,2].map(n=>new Date(Date.parse(week)+n*604800000).toISOString().slice(0,10));
    let sig,allowed;
    if(snap?.mons&&!snap.lockOnly&&(idle||dates.some(w=>plans?.['last|tower|'+w]))){
      const available=pool(snap);
      sig=hashInputs600(inputs(snap,available));
      allowed=new Set(available.map(m=>m.u));
    }
    return dates.map(w=>{
      const r=allowed?report418(snap,w,ver,plans,idle,2.5,sig,allowed):null;
      return {week:w,report:r,hits:r?r.floors.filter(f=>f>=target).length:null,theme:theme478(target,w)};
    });
  }
  function stateOf(engine, snap, prep583=null) {
    const state = engine.Game.freshState();
    state.trainer = {...snap.seed};
    if(snap.client640)state.godBonus736=prep583?.godBonus736??godBonus736(snap);
    if(snap.client640&&snap.towerForms736)state.towerForms736=snap.towerForms736;
    if (prep583) {
      state.dex = {...prep583.dex};
      state.autoSwitch = prep583.autoSwitch;
      const src = prep583.mons, out = new Array(src.length);
      for (let i = 0; i < src.length; i++) {
        const m = src[i];
        out[i] = {uid:m.uid, id:m.id, level:m.level, rank:m.rank, shiny:m.shiny, taste:m.taste, ban:m.ban, reg:m.reg};
      }
      state.mons = out;
    } else {
      for(const id of snap.dexShiny||[])state.dex[id]={caught:1,shiny:true};
      for(const m of snap.mons)if(m.s)state.dex[m.i]={caught:1,shiny:true};
      state.autoSwitch = switching(snap);
      state.mons = pool(snap).filter(mon => !engine.Game.DEX[mon.i]?.unique).map(mon => ({uid:mon.u, id:mon.i, level:mon.l, rank:mon.r,
        shiny:!!mon.s, taste:mon.taste, ban:mon.towerBan || mon.b, reg:mon.towerRegion}));
    }
    engine.Game.sandbox(state, () => {
      const adventure = engine.Adventure.ensure();
      adventure.chapter = snap.towerInput?.chapter ?? 0;
      adventure.unlocked = snap.towerInput?.unlocked ?? engine.STORY.CHAPTERS.length;
    });
    if (snap.towerInput?.to) state.link = {to:snap.towerInput.to, side:'from', stash:{money:0, items:{}, team:[], teamSets:null}};
    return state;
  }
  // 0.6.313 picks level-appropriate survivors first. Overlevel reserves
  // fill empty positions in ascending level and then ascending stat total.
  // Deduplication precedes both the level gate and knockout checks.
  function roster459(mons,statsOf,group){
    const seen=new Set(),unique=[],scores=new Map();
    for(const m of mons){
      const k=group(m.id)||m.id;
      if(seen.has(k))continue;
      seen.add(k);unique.push(m);
    }
    function score(m){
      if(!scores.has(m)){
        const s=statsOf(m);
        scores.set(m,s.hp+s.atk+s.def+s.spa+s.spd+s.spe);
      }
      return scores.get(m);
    }
    let extra,previous,ordered;
    return level=>{
      if(level===previous&&ordered)return ordered;
      const lo=level-10,hi=level+10;
      const fit=unique.filter(m=>m.level>=lo&&m.level<=hi);
      if(hi<100){
        extra??=unique.slice().sort((a,b)=>a.level-b.level||score(a)-score(b));
        for(const m of extra)if(m.level>hi)fit.push(m);
      }
      previous=level;return ordered=fit;
    };
  }
  // Read only the saved run, never substitute a new run or infer the order
  // from the player's current box. Keep trainer and individual IDs local.
  function lineup721(snap,run,week){
    if(!run||run.week!==week||!validGoal635(run.floor)||run.floor!==runFloor749(snap,week)||
       !Array.isArray(snap.mons)||!Array.isArray(run.mons)||!run.mons.length)return null;
    const {Game:g,Tower,CONFIG}=catalog721(snap),uid=new Set(),sources=new Set(),groups=new Set(),unique=[];
    const group=id=>g.singleOf(id)||id;
    for(const m of run.mons){
      if(!m||m.uid==null||m.src==null||uid.has(m.uid)||sources.has(m.src)||!Number.isSafeInteger(m.id)||!g.DEX[m.id]||
         !Number.isSafeInteger(m.level)||m.level<1||m.level>CONFIG.TOWER.LEVEL_MAX||
         m.hp!=null&&!Number.isFinite(m.hp))return null;
      uid.add(m.uid);sources.add(m.src);
      const key=group(m.id);
      if(g.DEX[m.id].unique||groups.has(key))continue;
      groups.add(key);unique.push(m);
    }
    const state=g.freshState(),level=Tower.levelOf(run.floor);
    state.adv={tower:{}};
    if(snap.client640)state.godBonus736=godBonus736(snap);
    for(const id of snap.dexShiny||[])state.dex[id]={caught:1,shiny:true};
    // A tower copy gets the regional shiny bonus only while its original
    // is still owned. Without the source UID the game uses the guest bonus.
    for(const m of snap.mons)if(sources.has(m.u))state.mons.push({uid:m.u});
    const ordered=g.sandbox(state,()=>roster459(unique,m=>g.statsOf(m),group)(level));
    const alive=ordered.filter(m=>m.hp==null||m.hp>0),limit=CONFIG.TEAM_SIZE;
    const member=m=>({i:m.id,l:m.level,s:!!m.shiny});
    const available=pool(snap);
    let same=0;
    for(const m of available)if(!sources.has(m.u)&&groups.has(group(m.i)))same++;
    return {floor:run.floor,level,team:alive.slice(0,limit).map(member),next:alive[limit]?member(alive[limit]):null,
      reserve:Math.max(0,alive.length-limit),knocked:ordered.length-alive.length,low:unique.length-ordered.length,
      same,unavailable:snap.mons.length-available.length};
  }
  function reasons721(r){
    return [r.low&&('低于 '+(r.level-10)+' 级 '+r.low+' 只'),r.knocked&&('已倒下 '+r.knocked+' 只'),
      r.same&&('同种或同组形态另有 '+r.same+' 只'),r.unavailable&&('培育屋或不可用区域 '+r.unavailable+' 只')].filter(Boolean).join(' · ');
  }
  function indexTeam(engine) {
    const {Tower, CONFIG} = engine;
    // The original de-duplicates by legal form family before applying its level
    // gate. Level is fixed within a floor and HP is checked on each call.
    let rosterRef,ordered,rosterFloor,forms=[],eligible=[],cachedTeam=[],cachedTeamMons=[];
    const available = limit => {
      const run=Tower.run(),count=limit===Infinity;
      if(!run)return count?0:[];
      // Only plate holders can change form inside a run, including while
      // automatic switching is off. Rebuild the order before taking a slot.
      const changed=run!==rosterRef||forms.length&&forms.some(([mon,id])=>mon.id!==id);
      if(changed||run.floor!==rosterFloor){
        if(changed){
          const usable=run.mons.filter(m=>!engine.Game.DEX[m.id]?.unique);
          forms=usable.filter(m=>m.forms?.length>1).map(m=>[m,m.id]);
          ordered=roster459(usable,mon=>engine.Game.statsOf(mon),id=>engine.Game.singleOf(id));
        }
        rosterRef=run;rosterFloor=run.floor;
        eligible=ordered(Tower.levelOf(run.floor));
        cachedTeamMons.length=0;cachedTeam.length=0;
      }
      if(!count&&cachedTeamMons.length){
        let ok=true;
        for(let i=0;i<cachedTeamMons.length;i++){const m=cachedTeamMons[i];if(m.hp!=null&&!(m.hp>0)){ok=false;break}}
        if(ok)return cachedTeam.slice();
      }
      // For a legal tower entrant max HP is positive. The engine's
      // min(hp,maxHp) > 0 therefore needs no stats lookup or UID array
      // when the caller only counts survivors. Never cache current HP.
      const active=count?null:[];
      let n=0;
      if(!count)cachedTeamMons.length=0;
      for(let i=0;i<eligible.length;i++){
        const mon=eligible[i];
        if(mon.hp!=null&&!(mon.hp>0))continue;
        if(count)n++;
        else{
          cachedTeamMons.push(mon);
          if(active.push(mon.uid)===limit)break;
        }
      }
      if(!count)cachedTeam=active.slice();
      return count?n:active;
    };
    // The engine's private UID map survives an interrupted sandbox. Bind it to
    // the actual isolated run object, not the previous trial.
    let lastRun, byUid;
    Tower.runMon = uid => {
      const run=Tower.run();
      if(run!==lastRun){lastRun=run;byUid=new Map((run?.mons||[]).map(m=>[m.uid,m]));}
      return byUid?.get(uid)||null;
    };
    Tower.team = () => available(CONFIG.TEAM_SIZE);
    Tower.left = () => available(Infinity);
    const origTeamMons = engine.Game.teamMons;
    engine.Game.teamMons = () => {
      if (!engine.Game.S.adv?.tower) return origTeamMons();
      available(CONFIG.TEAM_SIZE);
      return cachedTeamMons.slice();
    };
    engine.Game.hasTeam583 = () => {
      if (!engine.Game.S.adv?.tower) return origTeamMons().length > 0;
      const run = Tower.run();
      if (run && run === rosterRef && run.floor === rosterFloor && cachedTeamMons.length &&
          !(forms.length && forms.some(([mon, id]) => mon.id !== id))) {
        let ok = true;
        for (let i = 0; i < cachedTeamMons.length; i++) {
          const m = cachedTeamMons[i];
          if (m.hp != null && !(m.hp > 0)) { ok = false; break; }
        }
        if (ok) return true;
      }
      available(CONFIG.TEAM_SIZE);
      return cachedTeamMons.length > 0;
    };
  }
  // One engine per tower trial. Reuse only stable move inputs in this run.
  // Damage, targeting, HP, effects and dice are always evaluated by the engine.
  function cacheTowerMoves140(game){
    for(const key of ['movePower','moveAcc','minPower']){
      const raw=game[key],learn=Object.create(null),normal=Object.create(null);
      game[key]=function(id,m){
        const map=m?.learn?learn:normal;
        return map[id]??=raw.call(this,id,m);
      };
    }
    const learnOf=game.learnOf,cache=new WeakMap();
    game.learnOf=function(m){
      const prev=cache.get(m);
      if(prev&&prev.i===m.id&&prev.l===m.level&&prev.b===m.ban&&prev.learn===m.learn)return prev.value;
      const value=learnOf.call(this,m);
      cache.set(m,{i:m.id,l:m.level,b:m.ban,learn:m.learn,value});
      return value;
    };
  }
  // A tower has no external level cap or HP-zone modifier. Cache immutable
  // combat inputs per sandbox; HP, status, damage and dice remain live.
  function cacheStats252(game){
    function row(m){
      const s=game.S;
      let r=m._cs574;
      if(!r||r.s!==s||r.id!==m.id||r.level!==m.level||r.rank!==m.rank||r.shiny!==m.shiny||
         r.taste!==m.taste||r.statMult!==m.statMult||r.hpMult!==m.hpMult||r.uid!==m.uid||r.src!==m.src||r.foe!==m.foe){
        r={s,id:m.id,level:m.level,rank:m.rank,shiny:m.shiny,taste:m.taste,statMult:m.statMult,hpMult:m.hpMult,uid:m.uid,src:m.src,foe:m.foe};
        if('_cs574' in m)m._cs574=r;
        else Object.defineProperty(m,'_cs574',{value:r,writable:true,configurable:true,enumerable:false});
      }
      return r;
    }
    const stats=game.statsOf,max=game.maxHp,cur=game.curHp,lvlOrig=game.lvl;
    game.statsOf=m=>{
      const s=game.S;
      if(!s.adv?.tower)return stats(m);
      const r=m._cs574;
      if(r&&r.s===s&&r.id===m.id&&r.level===m.level&&r.rank===m.rank&&r.statMult===m.statMult&&r.stats)return r.stats;
      return row(m).stats??=stats(m);
    };
    game.maxHp=m=>{
      const s=game.S;
      if(!s.adv?.tower)return max(m);
      const r=m._cs574;
      if(r&&r.s===s&&r.id===m.id&&r.level===m.level&&r.rank===m.rank&&r.statMult===m.statMult&&r.hpMult===m.hpMult&&r.max!=null)return r.max;
      return row(m).max??=max(m);
    };
    game.curHp=m=>{
      const s=game.S;
      if(!s.adv?.tower)return cur(m);
      const hp=m.hp;
      if(hp!=null){
        const r=m._cs574;
        if(r&&r.s===s&&r.id===m.id&&r.level===m.level&&r.rank===m.rank&&r.hpMult===m.hpMult&&r.statMult===m.statMult&&r.max!=null&&hp<=r.max)return hp;
      }
      const r=row(m),mx=r.max??=max(m);
      return hp==null?mx:(hp<mx?hp:mx);
    };
    game.lvl=m=>game.S.adv?.tower?m.level:lvlOrig(m);
  }
  // Training and combined training can request an identical trial. A trace
  // must still emit every event. Include shiny bench members excluded by pool.
  const trials176=new Map(),openings176=new Map();
  function run(snap,week,seed,observe,until=Infinity,session=null,preKey583=null,prep583=null){
    if(observe||!snap.lastTick||!Number.isSafeInteger(seed)||typeof structuredClone!=='function')
      return trial176(snap,week,seed,observe,until,null,null,session,prep583);
    if(Date.now()>=until)throw Error('timeout');
    const key=preKey583?(preKey583+'|'+seed):JSON.stringify([snap.seed,week,seed,clockKey614(snap.lastTick),prep583?.input??inputs(snap),prep583?.shiny??shinyIds600(snap)]);
    if(trials176.has(key)){
      // Trials are valid throughout the UTC day. The displayed phase still
      // belongs to the clock of this request, including future weeks.
      const hit=structuredClone(trials176.get(key));
      hit.phase=(session||sessionC05(snap,week)).phase;
      return hit;
    }
    // Re-run official selection after an upgrade. An unchanged starting
    // roster, dex, chapter, phase and seed gives the very same trial.
    let opening;
    const result=trial176(snap,week,seed,observe,until,preKey583?null:(run,clock,state)=>{
      opening=JSON.stringify([snap.seed,week,seed,!!snap.client640,state.godBonus736,clockKey614(clock),switching(snap),switchAt(snap),snap.towerInput,state.dex,run.mons]);
      const hit=openings176.get(opening);
      return hit&&structuredClone(hit);
    },null,session,prep583);
    if(opening&&!openings176.has(opening)){
      if(openings176.size>=12)openings176.delete(openings176.keys().next().value);
      openings176.set(opening,structuredClone(result));
    }
    if(trials176.size>=16)trials176.delete(trials176.keys().next().value);
    trials176.set(key,structuredClone(result));
    return result;
  }
  let sharedTower575=null;
  function sessionC05(snap,week){
    const time=snap.lastTick||Date.now(),clock=time+Date.parse(week)-Date.parse(weekKey(time));
    if(!sharedTower575||sharedTower575.engine.client640!==(snap.client640===true)){
      const ctrl={stream:1,clock};
      const dice=Object.create(Math);
      dice.random=()=> (ctrl.stream=(Math.imul(ctrl.stream,1664525)+1013904223)>>>0)/4294967296;
      const engine=engine252(dice,class extends Date{
        constructor(...a){if(!a.length)super(ctrl.clock);else super(...a)}
        static now(){return ctrl.clock;}
      },snap.client640);
      const {Game}=engine;
      indexTeam(engine);
      cacheTowerMoves140(Game);
      cacheStats252(Game);
      sharedTower575={engine,ctrl,caches579:new Map()};
    }
    sharedTower575.ctrl.clock=clock;
    const phaseKey=sharedTower575.engine.DAYTIME?.phase?.().key||'day';
    let cache574=sharedTower575.caches579.get(phaseKey);
    if(!cache574||cache574.unitNames.size>2048){
      cache574={unitNames:new Map(),direct:[],moveMap:new Map(),matchup:new Map(),matchupArr:[],status:[],singleMv:[]};
      sharedTower575.caches579.set(phaseKey,cache574);
    }
    return {engine:sharedTower575.engine,clock,phase:phaseKey,cache574,reset:seed=>{sharedTower575.ctrl.stream=seed},stream:()=>sharedTower575.ctrl.stream};
  }
  function trial176(snap, week, seed, observe, until=Infinity,lookup=null,live=null,session=null,prep583=null) {
    const {engine,clock,cache574,reset,stream}=session||sessionC05(snap,week);
    reset(seed);
    const {Game, Tower, Adventure, DAYTIME} = engine;
    const state = stateOf(engine, snap, prep583);
    return Game.sandbox(state, () => {
      if(Tower.weekKey()!==week)throw Error('tower week');
      if(live){
        const point=structuredClone(live);
        state.tower={run:point.run};
        if(Tower.run()!==point.run)throw Error('tower resume');
        if(point.mode==='suspended'){
          // Start only the isolated copy at its saved floor. Never replay the unrelated raid.
          if(!Adventure.startTower(true))throw Error('tower resume');
        }else {
          Object.assign(state.adv,point.adv,{paused:false});
          Tower.resume();
        }
      }else if(!Adventure.startTower(true))throw new Error('tower start');
      const repeated=lookup?.(Tower.run(),clock,state);
      if(repeated){repeated.phase=DAYTIME.phase().key;return repeated}
      state.pcpReady574=state.adv;
      state.pcpTower574=cache574;
      state.pcpHeadless583=!observe;
      const roster = Tower.run().mons.map(mon => mon.src);
      const firstFloor=new Map();
      const losses=new Set();
      const seenUid=new Set();
      let floor=Tower.run().floor;
      const enter=uid=>{
        if(seenUid.has(uid))return;
        seenUid.add(uid);
        const src=Tower.runMon(uid)?.src;
        if(src!=null&&!firstFloor.has(src))firstFloor.set(src,floor);
      };
      const team = Tower.team().map(uid => Tower.runMon(uid).src);
      const ids = Tower.team().map(uid => Tower.runMon(uid).id);
      const eligible = Tower.fit();
      const eligibleAlive = Tower.left();
      const phase = DAYTIME.phase().key;
      const theme = Tower.themeOf(1);
      let actions = 0;
      let doubles = 0;
      let bossDoubles = 0;
      let endStream;
      const threshold=switchAt(snap);
      const milestones=[];
      if (observe) {
        const finish = Tower.finish;
        Tower.finish = () => {endStream = stream(); return finish();};
      }
      reset(seed);
      const batchFn = !observe && Adventure.tickBatchHeadless583;
      let nextCheck583 = 64;
      while (state.adv.tower) {
        if (actions >= nextCheck583) {
          if (Date.now() >= until) throw Error('timeout');
          nextCheck583 = actions + 64;
        }
        if (actions >= 100000) throw new Error('tower tick limit');
        if (threshold != null) state.autoSwitch = Tower.run().floor >= threshold;
        let events;
        if (batchFn) {
          const cap = Math.min(64, 100001 - actions);
          const br = batchFn(cap, enter);
          actions += br.steps;
          if (actions > 100000) throw new Error('tower tick limit');
          events = br.events;
        } else {
          if (++actions > 100000) throw new Error('tower tick limit');
          events = Adventure.tick();
          if (observe) observe(events, engine, endStream ?? stream());
        }
        for (let ei = 0; ei < events.length; ei++) {
          const event = events[ei];
          const et = event.type;
          if (et === 'attack') {
            if (event.side === 'ally') enter(event.uid);
            continue;
          }
          if(et==='battleStart'){
            floor=event.node?.tower||floor;
            for(const uid of event.allies||[])enter(uid);
            if (event.slots === 2) {
              doubles++;
              if (event.node.boss) bossDoubles++;
            }
          }else if(et==='send'&&event.side==='ally'){
            enter(event.uid);
          }else if(et==='allyKo'){
            enter(event.uid);losses.add(event.uid);
          }else if(et==='towerFloor'&&event.floor%10===0){
            const tr583=Tower.run();
            const log=tr583?.log?.at(-1);
            if(log?.f===event.floor)milestones.push({floor:log.f,ko:log.ko?.length||0,injured:log.hp?.length||0});
          }else if (et === 'towerEnd') return {floor:event.floor, seed, actions, doubles, bossDoubles,
            ms:actions * engine.CONFIG.STEP_MS, gameMs:actions * (engine.CONFIG.ACTION_MS || 2800), roster, team, ids, eligible, eligibleAlive, bench:eligible-team.length,
            entered:[...firstFloor],knockedOut:losses.size,openingLimit:engine.CONFIG.TEAM_SIZE,
            phase, theme, maxDex:Tower.maxDex(),milestones};
        }
      }
      throw new Error('missing towerEnd');
    });
  }
  // Retain three weeks for one immutable input, never multiple full boxes.
  let recentKey;
  const weeksCache721=new Map();
  function* simulate(snap, week, pace, samples, progress, deadline=Infinity,frame) {
    const start = Date.now();
    if (!Number.isSafeInteger(samples) || samples < 1) throw new Error('invalid samples');
    const {input:inp583,shiny,available}=frame;
    if(inp583!==recentKey){recentKey=inp583;weeksCache721.clear()}
    const recent=weeksCache721.get(week)||[];
    weeksCache721.delete(week);
    if(weeksCache721.size===3)weeksCache721.delete(weeksCache721.keys().next().value);
    weeksCache721.set(week,recent);
    let session, prep583;
    const runs = [], clock=()=>root.performance?.now?.()??Date.now(), t0=clock();
    for(let index=0;index<samples;index++){
      // Only count complete runs. Leave room for the final simulation.
      if(frame.overnight){
        if(Date.now()>=deadline-450)throw Error('timeout');
      }else{
        if(index>0&&(clock()-t0)*(index+1)/index>18600)break;
        if(index&&Date.now()+(clock()-t0)/index>=deadline-450)break;
      }
      if (!recent[index] && !session) {
        session = sessionC05(snap, week);
        const dex = {};
        for (const id of snap.dexShiny || []) dex[id] = {caught: 1, shiny: true};
        for (const id of shiny) dex[id] = {caught: 1, shiny: true};
        const DEX = session.engine.Game.DEX;
        prep583 = {
          dex,godBonus736:godBonus736(snap),
          autoSwitch: switching(snap),
          mons: available.filter(mon => !DEX[mon.i]?.unique).map(mon => ({uid:mon.u, id:mon.i, level:mon.l, rank:mon.r,
            shiny:!!mon.s, taste:mon.taste, ban:mon.towerBan || mon.b, reg:mon.towerRegion}))
        };
      }
      let result = recent[index];
      if (!result) {
        // Each seed starts with a fresh roster. Only the immutable preparation
        // and complete results for identical inputs are shared between trials.
        result = trial176(snap,week,index+1,null,deadline-200,null,null,session,prep583);
      }
      if(index<32)recent[index]=result;
      progress?.(index+1);
      runs.push(result);
      if(frame.overnight&&index+1<samples)yield index+1;
    }
    samples=runs.length;
    const floors = runs.map(result => result.floor),first418=runs[0];
    runs.sort((left, right) => left.floor-right.floor);
    const quantile = fraction => runs[Math.floor((samples-1)*fraction)].floor;
    const median = runs[Math.floor(samples/2)];
    const floor = (median.floor + quantile(.5))/2;
    return {...median,roster:median.roster.slice(),team:median.team.slice(),ids:median.ids.slice(), kind:'tower', model:4, build:buildOf(snap), week, samples, floors, first418, range:[quantile(.1),quantile(.9)],
      autoSwitch:switching(snap), autoOrder:true, pace,
      floor, max:Math.max(...floors), observedBest:snap.tower?.bestWeek===week?(snap.tower.bestFloor||0):0, msCalc:Date.now()-start, at:Date.now()};
  }
  function plan(snap, week = weekKey(snap.lastTick || Date.now()), pace = 2.5, samples = 11, progress, deadline) {
    return planSteps689(snap,week,pace,samples,progress,deadline,false).next().value;
  }
  // Yield only between completed trials. All eleven trials share the same
  // immutable inputs, prepared engine and roster as an ordinary plan().
  function* planSteps689(snap,week,pace,samples,progress,deadline,overnight=true){
    // Fresh preparation assumes auto-switch on, never changes the game setting.
    const planned={...snap,autoSwitch:true,towerSwitchAt:null};
    const available=pool(planned),shiny=shinyIds600(planned),input=inputs(planned,available,shiny);
    const result=yield* simulate(planned,week,pace,samples,progress,deadline,{available,shiny,input,overnight});
    // The planner forces switching on, but the public signature describes the actual setting.
    const actualAutoSwitch=switching(snap);
    sigInput600=actualAutoSwitch&&switchAt(snap)==null?input:inputs(snap,available,shiny);
    let sig;
    try{sig=signature(snap)}finally{sigInput600=null}
    return {...result,signature:sig,actualAutoSwitch,target:nextTarget(snap,week,result.floor),switchAt:switchAt(planned)};
  }
  // Rank all possible promotions, prioritizing real high-ceiling carries first
  // so early batches never waste slots on low-BST fodder (e.g. Zigzagoon/Kakuna).
  let orderEngine577=null;
  function trainingOrder(snap,first){
    if(!orderEngine577||orderEngine577.client640!==(snap.client640===true))orderEngine577=engine252(Math,Date,snap.client640);
    const engine=orderEngine577,state=stateOf(engine,snap);
    const available=pool(snap).filter(m=>!m.pickType735&&(m.l<100||(m.r||0)<5));
    const by=new Map(available.map(m=>[m.u,m]));
    const opening=new Set(first.team);
    const lateRank=new Map();
    const lateList=first.entered.filter(([u])=>!opening.has(u)).reverse();
    lateList.forEach(([u],idx)=>lateRank.set(u,1-idx/Math.max(1,lateList.length)));
    const full=engine.Game.sandbox(state,()=>{
      const sum=m=>Object.values(engine.Game.statsOf(m)).reduce((a,b)=>a+b,0);
      return state.mons.filter(m=>by.has(m.uid)).map(m=>{
        const total=sum({...m,src:m.uid,uid:'t:'+m.uid,level:100,rank:5});
        const entered=lateRank.get(m.uid)||0;
        const shinyBoost=m.shiny?1.02:1;
        // Prioritize true Lv100/R5 ceiling; modest boost for late-floor entrants & shiny,
        // without ever letting low-stat fodder jump ahead of high-stat carries.
        const priority=total*shinyBoost*(1+0.05*entered)+(opening.has(m.uid)?total*0.03:0);
        return {u:m.uid,total,priority};
      });
    });
    full.sort((a,b)=>b.priority-a.priority||b.total-a.total);
    const order=[];
    const seen=new Set();
    for(const x of full){
      const m=by.get(x.u);
      if(m&&!seen.has(m.u)){seen.add(m.u);order.push(m)}
    }
    for(const m of available){
      if(!seen.has(m.u)){seen.add(m.u);order.push(m)}
    }
    return order;
  }
  // This path never shares a cache with a fresh start. Every trial owns its HP and battle queue.
  function checkpoint184(S){
    const r=S?.tower?.run,a=S?.adv;
    if(!r||!Number.isSafeInteger(r.floor)||r.floor<1||!Array.isArray(r.mons)||!r.mons.length||
       !/^\d{4}-\d{2}-\d{2}$/.test(r.week||'')||
       !r.mons.every(m=>m&&m.uid!=null&&m.src!=null&&Number.isFinite(+m.id)&&+m.id>0&&Number.isFinite(+m.level)&&+m.level>0&&
         (m.hp==null||Number.isFinite(m.hp))))return null;
    const run={week:r.week,floor:r.floor,ms:r.ms||0,mons:r.mons,plated:r.plated,log:[]};
    const active=!!a?.tower&&(a.tower.kind||'tower')==='tower';
    if(active){
      if(a.nodes?.[a.node]?.tower!==r.floor)return null;
      return {run,mode:'active',adv:{tower:a.tower,node:a.node,nodes:a.nodes,battle:a.battle||null}};
    }
    // A tower left with its run retained has no resumable in-floor battle.
    // Use its saved HP / DR / roster as a new attempt at the same floor.
    return {run,mode:'suspended',adv:null};
  }
  function compare184(snap,week,live,until=Infinity,progress,goal,pairedOnly=false){
    const start=live?.run.floor||1,auto=switching(snap),pairs=[[],[]],mixed=[],begin=Date.now();
    const target=validGoal635(goal)?goal:nextTarget(snap,week);
    let eligibleAlive=null;
    if(live&&(live.run.week!==week||start!==runFloor749(snap,week)||!live.run.mons.every(m=>m.uid!=null&&m.src!=null&&m.id&&m.level)))throw Error('invalid checkpoint');
    const session=sessionC05(snap,week);
    for(let i=1;i<=11;i++){
      if(i>1&&Date.now()+(Date.now()-begin)/(i-1)>until-400)break;
      const test=enabled=>{const r=trial176({...snap,autoSwitch:enabled,towerSwitchAt:null},week,i,null,until-200,null,live,session);if(live&&eligibleAlive==null)eligibleAlive=r.eligibleAlive;return r.floor;};
      try{
        const current=test(auto),other=test(!auto);
        if(Math.min(current,other)<start-1)throw Error('invalid floor');
        pairs[0].push(current);pairs[1].push(other);progress?.(pairs[0].length);
        if(!live&&!pairedOnly){try{const m=trial176({...snap,autoSwitch:false,towerSwitchAt:50},week,i,null,until-200,null,null,session);mixed.push(m.floor);}catch(e){if(e.message==='timeout')break;throw e;}}
      }catch(e){if(e.message==='timeout'&&pairs[0].length)break;throw e}
    }
    const summarize=values=>{
      const a=values.slice().sort((x,y)=>x-y),n=a.length;
      return {median:(a[(n-1)>>1]+a[n>>1])/2,min:a[0],max:a[n-1],hits:a.filter(x=>x>=target).length};
    };
    return {start,auto,target,n:pairs[0].length,pairedFloors:pairs,mixedFloors:mixed,current:summarize(pairs[0]),other:summarize(pairs[1]),mixed:mixed.length?summarize(mixed):null,mixedAt:50,mixedN:mixed.length,eligibleAlive,
      alive:live?.run.mons.filter(m=>m.hp==null||m.hp>0).length,roster:live?.run.mons.length,
      turn:live?.adv?.battle?.turn,mode:live?.mode||'fresh',ms:live?.run.ms};
  }
  // Keep the native panel independent of the battle worker. The official
  // weekly theme is a shuffle of 18 types, refreshed every 90 floors.
  let themeKey478,types478;
  function theme478(floor,week=weekKey()){
    if(!Number.isInteger(floor)||floor<1)return [];
    const key=week+'|'+Math.floor((floor-1)/90);
    if(key!==themeKey478){
      let state=2166136261;
      for(const c of key)state=Math.imul(state^c.charCodeAt(0),16777619);
      state=(state>>>0)%2147483647||1;
      types478=Object.keys(root.PCT.ZH);
      for(let i=types478.length-1;i>0;i--){
        state=state*16807%2147483647;
        const j=Math.floor(state/2147483647*(i+1));
        [types478[i],types478[j]]=[types478[j],types478[i]];
      }
      themeKey478=key;
    }
    const i=Math.floor((floor-1)%90/10)*2;
    return types478.slice(i,i+2);
  }
  // Pass the report's UTC Monday, snap.tower and two already simulated cleared
  // floors (candidate, reference). Omit reference to compare with the week best.
  function week477(week, tower, floor, reference) {
    const unknown = {themeText:'下周主题未知', rewardText:'整次奖励与差值未知'};
    const monday = w => typeof w === 'string' && /^\d{4}-\d\d-\d\d$/.test(w) &&
      new Date(w).getUTCDay() === 1 && new Date(w).toISOString().slice(0,10) === w;
    if (!monday(week)) return unknown;
    const nextWeek = new Date(Date.parse(week)+604800000).toISOString().slice(0,10);
    const result = {...unknown, nextWeek};
    const PCT=root.PCT, names=PCT.ZH;
    try {
      const rows = [1,11,21].map(f => {
        const pair = PCT.themeOf(f,nextWeek);
        if (!Array.isArray(pair) || pair.length !== 2 || pair[0] === pair[1] ||
            !pair.every(k => Object.hasOwn(names,k))) throw Error('theme');
        return f+'–'+(f+9)+'层 '+pair.map(k=>names[k]).join('/');
      });
      result.themeText = '下周 '+nextWeek+' 起（按现规则推算）· '+rows.join(' · ');
    } catch { /* No engine or unrecognised type. */ }

    // Records and milestones pay independently. The one-off
    // Nov 23 catch-up is outside the supported weeks. No historic back pay.
    const valid = f => Number.isSafeInteger(f) && f >= 0 && f <= 1000000;
    const ledger = tower?.paid ?? {};
    if (week <= '2026-11-23' || !tower || typeof ledger !== 'object' ||
        Array.isArray(ledger) || !valid(floor)) return result;
    if (tower.bestWeek !== null && (!monday(tower.bestWeek) || tower.bestWeek > week)) return result;
    const record = tower.bestWeek === week ? tower.bestFloor : 0;
    const paid = Object.hasOwn(ledger,week) ? ledger[week] ?? 0 : 0;
    const base = reference === undefined ? record : reference;
    if (![record,paid,base].every(valid)) return result;

    // Prefix sums of bpOf and steps. No floor scan or combat replay.
    const bp = f => 5*f + 20*Math.floor(f/10);
    const tri = n => n*(n+1)/2;
    const steps = n => 20*tri(n)-5*tri(Math.min(n,10));
    function pay(f) {
      const floorBP = Math.max(0,bp(f)-bp(record));
      const stepBP = Math.max(0,steps(Math.floor(f/10))-steps(Math.floor(paid/10)));
      const reached = n => paid < n && n <= f;
      return {floorBP, stepBP, bp:floorBP+stepBP, eggs:[80,150,200].filter(reached).length,
        frame:+reached(90), gold:+reached(100), look:+reached(100)};
    }
    const total = pay(floor), prior = pay(base);
    const delta = Object.fromEntries(Object.keys(total).map(k=>[k,total[k]-prior[k]]));
    function label(p, signed) {
      const units = {bp:'BP',eggs:'蛋',frame:'普通框',gold:'金框',look:'外观'};
      return Object.keys(units).filter(k=>k==='bp'||p[k])
        .map(k=>(signed && p[k]>0?'+':'')+p[k]+units[k]).join(' ');
    }
    const catchUp=base===record?{...prior}:pay(record);
    // A missing ledger may cover floors already reached. Separate those
    // milestones before comparing two new runs, including a shorter replay.
    const after=value=>Object.fromEntries(Object.keys(value).map(k=>[k,Math.max(0,value[k]-catchUp[k])]));
    const net=catchUp.bp?after(total):total,prev=catchUp.bp?after(prior):prior;
    const diff=catchUp.bp?Object.fromEntries(Object.keys(net).map(k=>[k,net[k]-prev[k]])):delta;
    const due=catchUp.bp?'已达标待补发 '+catchUp.bp+'BP，塔蛋按队列核对。补发后':'本周';
    return {...result, record, paid, total, prior, delta, catchUp,
      rewardText:due+'通关 '+floor+' 层预计新增 '+label(net,false)+(base===floor?'':' · 比 '+base+' 层 '+label(diff,true))};
  }
  // Changing the goal never changes combat. Keep all completed single trials,
  // including candidates that were below the previous target's cut.
  function rankTraining640(samples,base,record,paid,filtered,target,fallback){
    const {first,clock,ids,checked,week640:week}=samples,n=base.values.length;
    const hits=values=>values.filter(f=>f>=target).length,before=hits(base.values),rows=[];
    for(const x of samples.best){
      const count=hits(x.values);
      if(count>before||count===before&&x.gain>0)rows.push({...x,hits:count});
    }
    rows.sort((a,b)=>b.hits-a.hits||(a.hits===n?a.need-b.need:0)||b.gain-a.gain||a.need-b.need);
    const reward=week477(week,{bestWeek:week,bestFloor:record,paid:{[week]:paid}},target,target-1);
    const extra=reward.total?Object.fromEntries(Object.entries({bp:'floorBP',stepBP:'stepBP',eggs:'eggs',tower:'frame',towerElite:'gold',look:'look'})
      .map(([k,v])=>[k,reward.total[v]-reward.prior[v]])):fallback?.();
    if(!extra)return null;
    return {kind:'tower',base,record,paid,rows,checked,total:ids.length,filtered,extra:null,steps164:null,team:undefined,
      rotation:first,clock174:clock,samples635:samples,resume:checked<ids.length?samples:null,
      next:{f:target,label:null,n,before,extra},flavor:null};
  }
  // Only the worker supplies play(). The page can consume a whole verified
  // route or return null for a miss. Never run a simulation on the page.
  function route640(res,play,progress){
    const {rows,next,samples635:samples}=res,n=res.base.values.length;
    const path=res.path174?.slice()||[rows[0]],selected=new Set(path.map(x=>x.u));
    const routes=new Map(samples?.routes640||[]);
    let index=res.next174??1,partial=res.partial174?.slice(),changed=false;
    for(;index<rows.length;index++){
      const prev=path.at(-1),u=rows[index].u;
      if(prev.hits===n)break;
      // The game picks in box order, independent of the order we trained in.
      const key=JSON.stringify([...selected,u].sort());
      let values=routes.get(key);
      if(values!==null&&(!Array.isArray(values)||values.length!==n||!values.every(Number.isSafeInteger))){
        if(!play)return null;
        values=partial||[];
        try{
          const trial=play(selected,u);
          while(values.length<n){
            const floor=trial(values.length+1);
            if(floor===null){values=null;break}
            values.push(floor);
          }
        }catch(e){
          if(e.message!=='timeout')throw e;
          partial=values;break;
        }
        // null proves at least one member did not participate. Incomplete
        // trials never enter this map, even when the deadline changes.
        if(routes.size>=96)routes.delete(routes.keys().next().value);
        routes.set(key,values);changed=true;
      }
      partial=undefined;
      if(values){
        const mean=values.reduce((s,v)=>s+v,0)/n,hits=values.filter(f=>f>=next.f).length;
        if(hits>prev.hits||hits===prev.hits&&mean>prev.mean){
          selected.add(u);path.push({u,mean,hits,gain:mean-prev.mean});
        }
      }
      progress?.(index+1,true);
    }
    const out={...res,path174:path,next174:index,done174:index===rows.length||path.at(-1).hits===n};
    if(partial)out.partial174=partial;else delete out.partial174;
    if(changed&&samples){
      out.samples635={...samples,routes640:[...routes]};
      if(out.resume)out.resume=out.samples635;
    }
    return out;
  }
  // Cost-only tower projection used by the idle report. The worker supplies
  // baseline and candidate replays. This helper never runs combat, never
  // mutates the save, and never treats a fixed-seed sample as a guarantee.
  function costPlans642(input={}){
    const baseline=Array.isArray(input.baselineValues)?input.baselineValues.filter(Number.isFinite):null;
    const maxCandidates=Math.max(1,Math.min(12,Math.floor(+input.maxCandidates||12)));
    const targets=Array.isArray(input.target)?input.target.map(Number).filter(Number.isFinite):
      Number.isFinite(+input.target)?[+input.target+10,+input.target+20]:[];
    const shape={targets:[],guaranteed:false,evidence:'fixed-seed-replay',objective:'先看样本命中率，再按宝石缺口、神奇糖果、经验缺口、各级经验糖的向量排序，最后看平均层数'};
    if(!baseline?.length||!targets.length)return {...shape,status:'waiting',reason:'缺少当前层或固定样本',solutions:[]};
    const candidates=(Array.isArray(input.candidates)?input.candidates:[]).slice(0,maxCandidates).filter(Boolean);
    if(!candidates.length)return {...shape,status:'waiting',reason:'缺少候选宝可梦',solutions:[]};
    const fields=['big','xl','m','s','rare','short','missing'];
    const normalizePrice=price=>{
      if(!price||typeof price!=='object')return {price:null,costKnown:false};
      const out=Object.fromEntries(fields.map(k=>[k,
        price[k]===null||price[k]===undefined||price[k]===''?null:
          Number.isFinite(+price[k])?+price[k]:null]));
      return {price:out,costKnown:fields.every(k=>Number.isFinite(out[k]))};
    };
    const costFn=root.PCC?.trainingPrice172;
    const costOf=(members,source)=>{
      const supplied=source?.price??source?.cost;
      const direct=normalizePrice(supplied);
      if(supplied&&direct.costKnown)return direct;
      try{
        if(typeof costFn==='function'&&input.snap){
          const mons=members.map(x=>x.mon||x).filter(x=>x&&x.i!=null);
          if(mons.length===members.length){
            const p=normalizePrice(costFn(mons,input.snap));
            if(p.price)return p;
          }
        }
      }catch{}
      return supplied?direct:{price:null,costKnown:false};
    };
    const plans=[];
    let rejected=0;
    for(const candidate of candidates){
      // A candidate is a complete fixed-seed replay. Combining independent
      // single-member replays by taking a per-sample maximum is unsound, so
      // callers must provide the actual team replay when asking for 6/8/10.
      const values=Array.isArray(candidate.values)?candidate.values.map(Number):null;
      if(!values||values.length!==baseline.length||!values.every(Number.isFinite)){rejected++;continue;}
      const rawMembers=Array.isArray(candidate.members)?candidate.members:
        Array.isArray(candidate.team)?candidate.team:
        Array.isArray(candidate.mons)?candidate.mons:
        Array.isArray(candidate.ids)?candidate.ids:
        candidate.u!=null?[candidate]:[];
      const members=rawMembers.map(m=>m&&typeof m==='object'?(m.u??m.id??m.uid??m.i):m).filter(x=>x!=null);
      const teamSize=Number.isInteger(+candidate.teamSize)&&+candidate.teamSize>0?+candidate.teamSize:
        Number.isInteger(+candidate.size)&&+candidate.size>0?+candidate.size:
        (members.length||1);
      const cost=costOf(rawMembers,candidate);
      const meanFloor=values.reduce((a,v)=>a+v,0)/values.length;
      plans.push({
        ids:members.slice(),members:members.slice(),teamSize,trainCount:members.length||1,
        values,meanFloor,sampleCount:values.length,price:cost.price,costKnown:cost.costKnown,
        evidence:'fixed-seed-replay',guaranteed:false
      });
    }
    if(!plans.length)return {...shape,status:'waiting',reason:rejected?'缺少完整队伍固定样本回放':'缺少候选宝可梦',solutions:[]};
    const costTuple=plan=>{
      if(!plan.costKnown||!plan.price)return [1,Number.POSITIVE_INFINITY,Number.POSITIVE_INFINITY,Number.POSITIVE_INFINITY,Number.POSITIVE_INFINITY,Number.POSITIVE_INFINITY,Number.POSITIVE_INFINITY,Number.POSITIVE_INFINITY];
      const p=plan.price;
      // Costs have different units. Keep the comparison explicit and
      // lexicographic instead of inventing exchange rates between items.
      return [0,p.missing,p.rare,p.short,p.big,p.xl,p.m,p.s];
    };
    const cmp=(a,b)=>{
      const ac=a.hitRate>=1,bc=b.hitRate>=1;if(ac!==bc)return ac?-1:1;
      if(!ac&&Math.abs(a.hitRate-b.hitRate)>1e-12)return b.hitRate-a.hitRate;
      const at=costTuple(a),bt=costTuple(b);
      for(let i=0;i<3;i++){const d=at[i]-bt[i];if(d)return d}
      return b.meanFloor-a.meanFloor;
    };
    for(const target of targets){
      const evaluated=plans.map(x=>({...x,target,hitRate:x.values.filter(v=>v>=target).length/x.sampleCount}));
      const bySize=Object.fromEntries([6,8,10].map(n=>[n,null]));
      for(const n of [6,8,10])bySize[n]=evaluated.filter(x=>(x.teamSize??x.trainCount)===n).sort(cmp)[0]||
        {teamSize:n,trainCount:n,target,status:'unavailable',reason:'尚未同步该人数的完整固定样本重放',members:[],ids:[],price:null,costKnown:false,meanFloor:null,sampleCount:baseline.length,hitRate:null,guaranteed:false,evidence:'fixed-seed-replay'};
      shape.targets.push({target,solutions:bySize,best:evaluated.sort(cmp)[0]||null,checked:evaluated.length,guaranteed:false,evidence:'fixed-seed-replay'});
    }
    return {...shape,status:'ok',candidateCount:candidates.length,checked:plans.length,rejected};
  }
  function retarget640(previous,target,week){
    const s=previous?.samples635;
    if(!s||s.week640!==week||!validGoal635(target)||s.checked>96||s.checked!==s.best?.length||
      !s.values?.length||s.clock!==previous.clock174||!s.best.every(x=>x.values?.length===s.values.length))return null;
    const r=rankTraining640(s,previous.base,previous.record,previous.paid,previous.filtered,target);
    if(!r||r.rows.length<2||r.next.before===s.values.length||r.rows[0].hits===s.values.length)return r;
    return route640(r);
  }
  root.PCT = {planSteps689,quick736,trained736,place739,runFloor749,rankTraining640,route640,costPlans642,retarget640,week477,key418,complete418,report418,trainingSession:sessionC05,nextTarget,record635,validGoal635,group184:id=>catalog721().Game.singleOf(id)||id,lineup721,checkpoint184,compare184,trainingOrder,bpOf:f=>tower().bpOf(f),steps:f=>tower().steps(f),weekKey, signature, pool, plan, run, RULES:{SPEED_PACE:2.5}, set() {},
    ZH:{normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'},
    roster459,reasons721,weeks721,floorOf:(week, floor, snap={client640:root.PCP?.client640?.()}) => tower(snap).floorOf(floor, week),
    themeOf:theme478,
    poolOf:theme => tower().poolOf(theme).map(mon => mon.id),
    levelOf:floor => tower().levelOf(floor), isBoss:floor => tower().isBoss(floor),
    rankPtsOf:(floor, boss) => tower().rankPtsOf(floor, boss),
    ranksOf:(points, size) => tower().ranksOf(points, size),
    ready:() => typeof root.createTowerEngine === 'function',
    best:(mons, bonus, options={}) => plan({mons,client640:options.client640??root.PCP?.client640?.(), autoSwitch:options.autoSwitch, lastTick:options.lastTick}, options.week, options.pace, options.samples)};
})(globalThis);
