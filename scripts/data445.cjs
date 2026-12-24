'use strict';
// Classic reads its packaged tables, not the historical src/core/remote-config.
// Inspect the same bytes before the first pack/write. No fetch or code evaluation.
const {isDeepStrictEqual:equal}=require('node:util');
function check(ok,where){
  if(!ok)throw Error('data445: '+where);
}
const positive=x=>Number.isFinite(x)&&x>0;
const integer=x=>Number.isSafeInteger(x)&&x>0;
const rate=x=>Number.isFinite(x)&&x>=0&&x<=1;
const list=a=>Array.isArray(a)&&a.length>0;
const unique=a=>list(a)&&new Set(a).size===a.length;
const label=s=>typeof s==='string'&&s.trim()&&!/[<>\0]/.test(s);
function dataOnly(value,name){
  if(!value||typeof value!=='object')return;
  if(Array.isArray(value)){
    for(const row of value)dataOnly(row,name);
    return;
  }
  for(const k of Object.keys(value)){
    check(!/^(?:__proto__|constructor|prototype|script|js|html|eval|code|css)$/i.test(k),name+' unexpected field '+k);
    dataOnly(value[k],name);
  }
}

function bosses(boss,known){
  const {bosses:ids,kind,cand,officialTips026:tips}=boss;
  check(unique(ids)&&Object.keys(kind).length===ids.length&&ids.every(id=>known(id)&&
    ['legend','raid','mega','bloc'].includes(kind[id])&&Object.hasOwn(cand,id)&&
    (kind[id]!=='mega'||Object.hasOwn(tips,id))),'boss.json bosses/kind');
  for(const [id,row] of Object.entries(cand)){
    check(known(+id)&&Array.isArray(row)&&row.length===ids.length,'boss.json cand '+id+' width');
    for(let i=0;i<row.length;i++){
      const p=row[i];
      // Immunities can score zero. Survival may use a large finite sentinel.
      if(!Array.isArray(p)||p.length!==2||!Number.isFinite(p[0])||p[0]<0||!positive(p[1]))
        throw Error('data445: boss.json cand '+id+' vs '+ids[i]);
    }
  }
  for(const [id,team] of Object.entries(tips))
    check(kind[id]==='mega'&&unique(team)&&team.every(known),'boss.json officialTips026 '+id);
}

function rewards(r,s,stones,known,types){
  // compute.js accepts only this fixed-sequence schema. Source versions of
  // unrelated tables need not agree and are never rewritten to look current.
  check(r.version==='0.6.252'&&r.solo===true,'rewards.json fixed sequence version/solo');
  check(unique(r.floors)&&r.floors.length===r.stones.length&&r.floors.length===r.only.length&&
    r.floors.every((n,i)=>integer(n)&&(!i||n>r.floors[i-1]))&&
    r.stones.every(k=>stones.has(k))&&r.only.every(known),'rewards.json floors/stones/only');
  const gems=(items,tier)=>unique(items)&&items.every(k=>typeof k==='string'&&
    k.endsWith(':'+tier)&&Object.hasOwn(types,k.slice(0,-2)));
  check(gems(r.top,4),'rewards.json top');
  for(const [id,items] of Object.entries(r.arceus))check(known(+id)&&gems(items,3),'rewards.json arceus '+id);
  for(const [reg,{lo,hi}] of Object.entries(s.regions)){
    const row=r.by[reg];
    check(row&&Number.isSafeInteger(row.first)&&row.first>=0&&integer(row.last)&&row.last>=row.first&&
      unique(row.ids)&&row.ids.length===hi-lo+1&&row.ids.every((id,i)=>known(id)&&id===lo+i&&r.reg[id]===reg)&&
      unique(row.eggs)&&row.eggs.every(id=>known(id)&&r.home[id]===reg)&&
      Array.isArray(row.gems)&&row.gems.length===4&&row.gems.every(gems),'rewards.json by '+reg);
  }
  for(const k of ['kids','megas','forms'])for(const [id,a] of Object.entries(r[k]))
    check(known(+id)&&unique(a)&&a.every(known),'rewards.json '+k+' '+id);
  for(const [id,root] of Object.entries(r.roots))check(known(+id)&&known(root),'rewards.json roots '+id);
}

function chapters(live,stones,files){
  const source=files.get('calc.js')?.match(/const LZT=(.+?);/)?.[1];
  check(source,'calc.js missing LZT');
  const zones=JSON.parse(source);
  check(list(live.raids)&&unique(live.raids.map(r=>r.mega))&&
    live.raids.length===Object.values(zones).filter(z=>z.mc).length,'live.json raids count');
  for(const r of live.raids){
    const z=zones[r.mega];
    check(stones.get(r.key)?.mega===r.mega&&z?.mc===1&&positive(r.hp)&&positive(r.power)&&
      equal(z.n,[r.hp,r.power])&&(z.w||null)===r.when&&!!z.sh===r.shiny,'live.json / calc.js raid '+r.mega);
  }
  // Two embedded engines hold copies. Convert just their small literal tables
  // to JSON, preserving quoted strings. Any expression fails JSON.parse.
  for(const file of ['giant-engine.js','candy-engine.js']){
    const literal=files.get(file)?.match(/MegaChapters=function\(\).{0,200}?(\[\{key:.*?\}\])/)?.[1];
    check(literal,file+' missing MegaChapters');
    const rows=JSON.parse(literal.replace(/"(?:[^"\\]|\\.)*"|[,{]\w+(?=:)|:\.|:![01]/g,t=>{
      if(t[0]==='"')return t;
      if(t===':.')return ':0.';
      if(t[0]===':')return t===':!0'?':true':':false';
      return t[0]+'"'+t.slice(1)+'"';
    }));
    check(equal(rows.map(r=>({when:null,gem:null,trainer:null,shiny:false,...r})),live.raids),
      file+' / live.json MegaChapters');
  }
}

function styles(files){
  const panel=files.get('planner.html');
  for(const file of ['style.css','fonts.css','hud-style.js']){
    const raw=files.get(file);
    check(raw&&(file.endsWith('.js')?raw.includes('pcpHudStyle220='):panel?.includes('href="'+file+'"')),file+' entry');
    const css=raw.replace(/\/\*[\s\S]*?\*\//g,'');
    check(!/\/\*|\\|@import\b|expression\s*\(|javascript\s*:|url\s*\(\s*(?!["']?data:(?:font\/woff2;base64,|image\/svg\+xml,))/i.test(css),
      file+' unexpected resource or declaration');
    let depth=0;
    for(const m of css.matchAll(/[{}]/g)){
      depth+=m[0]==='{'?1:-1;
      if(depth<0)break;
    }
    check(!depth&&css.includes('{'),file+' braces');
    if(file==='style.css'){
      const colors=new Set(['bg','panel','line','text','muted','red','blue','green','yellow']);
      for(const [,key,value] of css.matchAll(/--(bg|panel|line|text|muted|red|blue|green|yellow)\s*:\s*([^;}]+)/g)){
        check(/^#[0-9a-f]{6}$/i.test(value.trim()),file+' --'+key);
        colors.delete(key);
      }
      check(!colors.size,file+' missing theme colors');
    }
  }
}

module.exports=function validateData445(tables,files){
  const get=name=>{
    const obj=tables.get('data/'+name+'.json');
    check(obj&&typeof obj==='object'&&!Array.isArray(obj),name+'.json missing or invalid');
    return obj;
  };
  const s=get('species'),l=get('live'),r=get('rewards'),xp=get('xp'),types=get('bloc').tc,boss=get('boss');
  // The 90k numeric cells are checked by bosses() in one pass.
  dataOnly(l,'live.json');
  dataOnly(r,'rewards.json');
  dataOnly(xp,'xp.json');
  dataOnly({...boss,cand:null},'boss.json');
  const known=id=>integer(id)&&Object.hasOwn(s.sp,id);
  const mega=get('mega').stones,keys=get('meta')._stones;
  const stones=new Map(mega.map(row=>[row.k,row]));
  check(stones.size===mega.length&&unique(keys)&&stones.size===keys.length&&keys.every(k=>stones.has(k)),
    'mega.json / meta.json stones');
  for(const [k,row] of stones)check(label(l.gz[k])&&known(row.mega)&&known(row.base)&&
    r.megas[row.base]?.includes(row.mega),'mega.json / rewards.json '+k);
  for(const [id,row] of Object.entries(s.sp)){
    check(known(+id)&&known(row.b)&&label(row.n)&&positive(s.statTotal[id])&&Object.hasOwn(s.regions,r.reg[id])&&
      unique(row.t)&&row.t.every(t=>Object.hasOwn(types,t.toLowerCase())),'species.json '+id);
    // 4.0.43 has no candidate row for form 49317. Do not invent its scores.
    check(row.x||id==='49317'||Object.hasOwn(boss.cand,id),'boss.json missing cand '+id);
  }
  check([l.shinyFirst,l.spotRate,l.raidGem,l.raidShiny,l.k.RAID_CATCH,l.k.WB_CATCH,l.k.ROAM_CATCH,l.k.SHINY_RATE].every(rate)&&
    integer(l.spotGap)&&integer(l.k.RAID_PITY),'live.json rates');
  check(list(l.drops)&&l.drops.every(d=>{
    const gems=Array.isArray(d.gem)?d.gem:[d.gem];
    return rate(d.rate)&&unique(d.fam)&&d.fam.every(known)&&unique(gems)&&gems.every(k=>stones.get(k)?.rate===d.rate);
  }),'live.json drops');
  check([xp.rate_base,xp.pinap,xp.buddy,xp.rank_xp].every(positive)&&Array.isArray(xp.slot_mult)&&
    xp.slot_mult.length===6&&xp.slot_mult.every(positive),'xp.json multipliers');
  for(let i=5;i<=99;i++)check(integer(xp.rem_r0[i])&&(i===5||xp.rem_r0[i]<xp.rem_r0[i-1]),'xp.json level '+i);
  bosses(boss,known);
  rewards(r,s,stones,known,types);
  chapters(l,stones,files);
  styles(files);
};
