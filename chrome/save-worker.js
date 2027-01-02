/* Parses the save and computes live predictions away from the game page. */
'use strict';
if(typeof importScripts==='function')importScripts((self.__PCP_BASE||'')+'combat-core569.js',(self.__PCP_BASE||'')+'core.js',(self.__PCP_BASE||'')+'calc.js');
function pcpCreateSaveProcessor(self){
const PCP=self.PCP;
// Resolve intrinsics once for the worker's hot loops.
const {Math,JSON,Array,Object,Number,String,Map,Set}=globalThis;
let LIVE=null,WILD=null,XPD=null,lvPace=null;
const B={storage:{local:{set:o=>{lvPace=o.pcpLvPace||null}}}};
let candyData,candyPlan,smartPlan,lastLvAck566=0,lastLvVal566=null,lastWildAck566=0,lastWildVal566=null;
// Decoded and slim arrays are immutable within this worker. Cache only
// membership, never level estimates, inventory, rules or action eligibility.
const rosters441=new WeakMap();
function roster441(rows,ids,owner,field){
  if(!Array.isArray(rows)||!ids.length)return new Map();
  const prior=rosters441.get(rows);
  if(prior&&prior.owner===owner&&prior.field===field&&ids.length===prior.ids.length&&ids.every((id,i)=>id===prior.ids[i]))return prior.members;
  const want=new Set(ids),members=new Map(),indices=new Map();
  let i=-1;
  for(const m of rows){
    i++;
    if(!m||!want.has(m[field]))continue;
    members.set(m[field],m);indices.set(m[field],i);
    if(members.size===want.size)break;
  }
  rosters441.set(rows,{owner,field,ids:ids.slice(),members,indices});
  return members;
}
function carryParty639(prev,next,changed){
  const prior=rosters441.get(prev);
  if(!prior||changed.some(i=>prev[i]?.[prior.field]!==next[i]?.[prior.field]))return;
  const members=new Map();
  for(const [id,i] of prior.indices)members.set(id,next[i]);
  rosters441.set(next,{...prior,members});
}

let loadedData,retryDataAt=0;const dataReady=()=>Date.now()<retryDataAt?null:loadedData ||= Promise.all(['live','wild','species','xp'].map(n=>fetch((self.__PCP_BASE||'')+'data/'+n+'.json').then(r=>r.ok===false?null:r.json()).catch(()=>null))).then(([live,wild,sp,xp])=>{LIVE=live;WILD=wild;self.__pcpSP=sp;XPD=xp;candyData={live,species:sp,xp};
  if(!live||!wild||!sp||!xp){loadedData=null;retryDataAt=Date.now()+15000}
  wildReady=false;lvKey=null;
});
  function phaseNow(unlocked){return PCP.wildPhaseAt(Date.now(),unlocked)}
  function shinyBuff(S){return PCP.wildShinyBuff(S)}
  function wildNOf(S){return S.wildN!=null&&Number.isFinite(+S.wildN)?Math.max(0,Math.floor(+S.wildN)):Math.max(0,Math.floor(+((S.stats&&S.stats.battles)||0)))}
  function regionCaughtDone(S,reg){
    const registered=PCP.wildRegistered(self.__pcpSP,{dexCaught:Object.keys(S.dex||{}).filter(id=>S.dex[id]).map(Number)});
    return PCP.wildRegionDone(self.__pcpSP?.regions?.[reg],registered);
  }
  // Cache only immutable dex projections. Buff eligibility and expiry stay live.
  let region466,here466;
  function caught466(dex,region){
    if(region466?.dex!==dex||region466.region!==region)
      region466={dex,region,ids:Object.keys(dex).filter(id=>dex[id]?.regs?.[region]).join(',')};
    return region466.ids;
  }
  function dexHere466(dex){
    if(here466&&here466.dex===dex)return here466.rows;
    const rows={};
    for(const [id,d] of Object.entries(dex||{}))if(d&&d.regs)for(const rg of Object.keys(d.regs))if(d.regs[rg])(rows[rg]||(rows[rg]=[])).push(+id);
    here466={dex,rows};
    return rows;
  }
  let wildUpMemo583=null;
  function wildPredict(S0,done,needUp=true){if(!WILD||!self.__pcpSP?.regions||!S0||!self.PCP)return null;const S=PCP.unpack?PCP.unpack(S0):S0;if(PCP.setWildMeta)PCP.setWildMeta(WILD,S.adv?.gifts||{});const skyState=PCP.wildRoamSlim?PCP.wildRoamSlim(S.roam,S.adv,S.buffs,S.link?.side):S.roam,pattern=PCP.patternZone508?.(S);
    const weatherNow=(ci,nm)=>PCP.wildSky(ci,nm,false,Date.now(),skyState);const tr=S.trainer;if(!tr)return null;
    const R=PCP.mkRoll(WILD.key||(LIVE&&LIVE.key),tr.since,tr.id);if(!R)return null;
    let buffSig583='';
    if(PCP.setWildBuff){
      const now=Date.now(),b=S.buffs||{};
      const hasDex=b.dex&&+b.dex.until>now&&b.dex.key==='enigma-berry'&&!(b.dex.side==='from'&&S.link&&S.link.side==='to');
      const hasRare=b.rare&&+b.rare.until>now&&!(b.rare.side==='from'&&S.link&&S.link.side==='to');
      if(hasDex||hasRare){
        const dexHere=hasDex?dexHere466(S.dex):{};
        const SP=self.__pcpSP&&self.__pcpSP.sp||{};
        PCP.setWildBuff(PCP.wildBuffCtx({buffs:b,dexHere,tierOf:id=>{const s=SP[id];return s?(+s.y||0):0},linkSide:S.link&&S.link.side,W:WILD,now}));
        buffSig583=(hasDex?b.dex.key+':'+caught466(S.dex,WILD.ch?.find(x=>x.i===(+(S.adv?.chapter)||0))?.reg||''):'')+'|'+(hasRare?b.rare.key:'');
      }else PCP.setWildBuff(null);
    }
    const ch=+((S.adv&&S.adv.chapter)||0);const C=(WILD.ch||[]).find(x=>x.i===ch);if(!C)return null;
    const A=S.adv||{},node=+A.node||0,rawNodes=Array.isArray(A.nodes)?A.nodes:[];
    const start=node+(A.battle?1:0);
    const route=PCP.wildRouteAt(C,rawNodes,node)||C.routes[0];if(!route)return null;
    const ph=phaseNow(A.unlocked),wx=route.indoor?null:weatherNow(C.i,route.nm);
    // 源码 Ve：SHINY_RATE × (该地区图鉴全捉到 ? 2 : 1)，再 × buffMult("shiny")
    const base=+(WILD.shinyRate||(LIVE&&LIVE.k&&LIVE.k.SHINY_RATE)||1/2048);done??=regionCaughtDone(S,C.reg);const rate=PCP.wildRate(base,done,shinyBuff(S));
    const n0=wildNOf(S);const next=PCP.predictWildShiny(R,n0,rate);
    // VX583: When wild grid is hidden/folded/deep-idle (needUp===false), skip 24-encounter simulation.
    // When needUp===true, reuse the shifted tail of the previous 24-encounter window and compute only the newly exposed tail slots (bit-exact).
    let up=[];
    if(needUp){
      const wxFn=r=>weatherNow(C.i,r.nm);
      let wxAll='';
      if(C.routes.length===1)wxAll=wx||'';
      else for(let ri=0;ri<C.routes.length;ri++){const r=C.routes[ri];wxAll+=(ri?',':'')+(r.indoor?'':(wxFn(r)||''))}
      const baseKey=[tr.since??'',tr.id??'',ch,ph,wxAll,rate,buffSig583,pattern||'',rawNodes.length].join('|');
      let shifted=null;
      const m=wildUpMemo583;
      if(m&&m.baseKey===baseKey&&m.up.length>0&&n0>m.n0&&n0-m.n0<=6&&start>=m.start){
        const dn=n0-m.n0;
        if(dn<m.up.length){
          let firstWild=-1;
          for(let i=start;i<rawNodes.length;i++){
            const nd=rawNodes[i];
            if(nd?.type==='wild'&&!nd.roamer){firstWild=i;break}
          }
          if(firstWild===m.up[dn].node){
            let sameNodes=true;
            const prevNodes=m.nodes;
            if(prevNodes!==rawNodes){
              for(let i=firstWild;i<rawNodes.length;i++){
                const a=rawNodes[i],b=prevNodes[i];
                if(a?.type!==b?.type||!!a?.roamer!==!!b?.roamer||a?.name!==b?.name){sameNodes=false;break}
              }
            }
            if(sameNodes){
              shifted=[];
              for(let k=dn;k<m.up.length;k++){
                const row=m.up[k];
                shifted.push({...row,step:row.step-dn});
              }
              const need=24-shifted.length;
              if(need>0){
                const afterNode=shifted[shifted.length-1].node+1;
                const tail=PCP.upcomingWildNodes(R,n0+shifted.length,rawNodes,afterNode,C,ph,wxFn,rate,need,WILD,pattern);
                for(let k=0;k<tail.length;k++)shifted.push({...tail[k],step:shifted.length+1});
              }
            }
          }
        }
      }
      up=shifted||PCP.upcomingWildNodes(R,n0,rawNodes,start,C,ph,wxFn,rate,24,WILD,pattern);
      wildUpMemo583={baseKey,n0,start,nodes:rawNodes,up};
    }
    // P-12：先数剩余野生格数量，next.left<=up.length 直接 O(1) 复用，超出剩余格数直接 null，不再整章重算 next.left 格，且删除无用的死代码 maps 循环
    let curSp=null;
    if(next){
      if(next.left<=up.length){
        const cand=up[next.left-1];curSp=cand&&cand.step===next.left?cand:null;
      }else if(next.left<=rawNodes.length-start){
        // Only a target beyond the preview can require another lookup.
        let remaining=next.left;
        for(let i=start;i<rawNodes.length;i++){
          const nd=rawNodes[i];
          if(nd?.type!=='wild'||nd.roamer||--remaining)continue;
          const one=PCP.upcomingWildNodes(R,next.at,rawNodes,i,C,ph,r=>weatherNow(C.i,r.nm),rate,1,WILD,pattern)[0];
          if(one)curSp={...one,step:next.left};
          break;
        }
      }
    }
    const out={n0,rate,next,up,maps:[],cur:curSp,label:C.label,routeZh:(route.zh&&!/Route\s*\d+|号道路|道路\s*\d+/i.test(route.zh)?route.zh:''),route,ph,wx,ci:C.i,reg:C.reg,done};
    if(!needUp)out.upDeferred583=true;
    return out}
  let lvObservation=null;function noteLv(b,team){lvObservation={b,team}}
  function teamLv(S,by){if(!XPD||!S)return null;const ids=Array.isArray(S.team)?S.team:[];
    const buddy=S.buddy&&S.buddy.uid;const team=[];ids.forEach((u,i)=>{const m=by.get(u);if(m&&(+m.level||1)<100)team.push({uid:u,id:+m.id,sh:!!m.shiny,level:+m.level||1,xp:+m.xp||0,r:Math.max(0,Math.min(5,Math.floor(+m.rank||0))),slot:i,buddy:buddy===u})});
    if(!team.length)return {list:[]};noteLv(S.stats&&S.stats.battles,team);const out={},list=[];
    for(const m of team){const meas=null;const rate=self.PCC.xpRate(candyPlan.rules?.region,m.slot,m.buddy,XPD);
      const t=L=>{if(L==null)return null;if(m.level>=L)return {done:1,L};const xp=self.PCC.candyXpTo({l:m.level,x:m.xp,r:m.r},L,candyPlan.rules);return xp==null?{L,blocked:true}:{L,h:xp/rate}};
      const o={uid:m.uid,id:m.id,sh:m.sh,l:m.level,r:m.r,est:!meas,rate,slot:m.slot,buddy:m.buddy,lead:m.slot===0,green:m.slot===0?null:t(self.PCC.candyLine429(candyPlan,{u:m.uid,r:m.r})),full:t(100),dose:candyPlan.rows.find(row=>row.uid===m.uid)};list.push(o);out[m.uid]={rate,est:!meas}}
    try{B.storage.local.set({pcpLvPace:{at:Date.now(),r:out}})}catch(_){}
    return {list,mode:candyPlan.mode,mult:candyPlan.rules?.mult,cap:candyPlan.rules?.cap}}
// Only reuse a parsed save if every byte outside the root updatedAt number is
// identical. A hash alone cannot safely establish that other fields are unchanged.
// The parser first validates the entire document; this scanner only locates an
// unescaped root key in that validated document. Other spellings fall back.
let previousRaw=null,previousSave=null,updatedSpan=null,saveTime435=null;
function updatedAtSpan(raw){
  let depth=0,inString=false,escape=false,start=-1;
  for(let i=0;i<raw.length;i++){
    const c=raw[i];
    if(inString){if(escape){escape=false;continue}if(c==='\\'){escape=true;continue}if(c==='"'){
      inString=false;
      if(depth===1&&raw.slice(start,i+1)==='"updatedAt"'){
        let j=i+1;while(/\s/.test(raw[j]||''))j++;if(raw[j]!==':')continue;j++;while(/\s/.test(raw[j]||''))j++;
        const match=/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(raw.slice(j));
        if(match){
          // Ambiguous root keys must use the normal JSON last-key rule.
          if(raw.indexOf('"updatedAt"',j)!==-1||raw.indexOf('\\u',j)!==-1)return null;
          return [j,j+match[0].length];
        }
      }
    }continue}
    if(c==='"'){inString=true;start=i}else if(c==='{'||c==='[')depth++;else if(c==='}'||c===']')depth--;
  }return null;
}
// Reuse large, exactly matched top-level JSON values. Only splice a verified
// earlier canonical value; a nested key or a non-canonical document falls back.
const fragments174=new Map();
// One edge only. Keeping an old array on each new array would retain the
// entire save history. Every consumer must match both ends by identity.
let rosterPatch639=null,decodedPatch639=null;
const aligned639=new WeakSet();
// Locate the closing bracket of the last plain group. A row may contain
// arrays or quoted brackets. The group still has to round-trip as JSON.
function plainEnd650(raw,start){
  let nested=0,quoted=false;
  for(let i=start,end=Math.min(raw.length,start+65536);i<end;i++){
    const c=raw[i];
    if(quoted&&c==='\\'){i++;continue}
    if(c==='"')quoted=!quoted;
    else if(!quoted){
      if(c==='[')nested++;
      else if(c===']'&&nested--===0)return i;
    }
  }
  return -1;
}
// A party need not be the first six entries. Keep the fast prefix path,
// then compare canonical runs of 12 rows anywhere in the box. Delimiters
// only locate candidates. Accept a change after parsing the complete run,
// checking its size, and matching both dictionaries and the outer document.
function changedBox547(raw,start,chunk,plain=false){
  const rows=plain?chunk.value:chunk.value.m,step=12;
  let groups=chunk.groups;
  if(!groups){
    groups=[];
    for(let i=0;i<rows.length;i+=step)groups.push(JSON.stringify(rows.slice(i,i+step)).slice(1,-1));
    if(chunk.head+groups.join(',')+chunk.close!==chunk.text)return;
  }
  let cursor=start+chunk.head.length,copy;
  const next=groups.slice(),indices=[];
  for(let i=0;i<groups.length;i++){
    if(i&&raw[cursor++]!==',')return;
    const text=groups[i];
    if(raw.slice(cursor,cursor+text.length)===text){cursor+=text.length;continue}
    // Bound the work on insertions, reordered boxes and unrelated saves.
    let j=i+1,end=-1;
    for(;j<=Math.min(i+3,groups.length);j++){
      if(plain&&j===groups.length){end=plainEnd650(raw,cursor);break}
      const marker=j===groups.length?chunk.close:','+groups[j].slice(0,80);
      end=raw.indexOf(marker,cursor);
      if(end>cursor)break;
    }
    if(end<=cursor)return;
    const part=raw.slice(cursor,end);
    if(part.includes('\\u')||part.includes('@pc174'))return;
    let changed;
    try{changed=JSON.parse('['+part+']')}catch{return}
    if(changed.length!==Math.min(rows.length,j*step)-i*step)return;
    const encoded=[];
    for(let k=0;k<changed.length;k+=step)encoded.push(JSON.stringify(changed.slice(k,k+step)).slice(1,-1));
    if(encoded.join(',')!==part)return;
    copy??=rows.slice();
    for(let k=0;k<changed.length;k++){
      const at=i*step+k;
      copy[at]=changed[k];indices.push(at);
    }
    for(let k=0;k<encoded.length;k++)next[i+k]=encoded[k];
    cursor=end;i=j-1;
  }
  if(!copy||!raw.startsWith(chunk.close,cursor))return;
  const end=cursor+chunk.close.length;
  if(raw[end]!==','&&raw[end]!=='}')return;
  return {key:plain?'mons':'mz',start,end,value:plain?copy:{...chunk.value,m:copy},groups:next,indices};
}
function parseBlocks174(raw){
  rosterPatch639=null;
  if(raw.length<8192||!raw.startsWith('{'))return JSON.parse(raw);
  const found=[],pieces=[];let cursor=0;
  // If party XP changes, prove that the packed tail and its decoding
  // dictionaries are identical. Parse only the prefix and retain row identity.
  const chunk=fragments174.get('mz');
  let tail,plain;
  for(const [key,x] of fragments174){
    // The dex often follows a 200 KB box. A positional hint avoids scanning
    // that box again. Root ownership and the exact value are checked below.
    let at=x.at;
    if(!(at>=0&&raw.startsWith(x.prefix,at))){
      at=raw.indexOf(x.prefix);
      // Earlier expedition, candy and daycare lists also use "mons".
      // Battle entry/exit can move all four keys by hundreds of bytes.
      for(let n=x.skip650;n>0&&at>=0;n--)at=raw.indexOf(x.prefix,at+x.prefix.length);
    }
    x.at=at;
    if(at<0)continue;
    const start=at+x.prefix.length;
    if(raw.slice(start,start+x.text.length)===x.text&&',}'.includes(raw[start+x.text.length]))
      found.push({key,start,end:start+x.text.length,value:x.value});
    else if(key==='mons'&&x.head&&raw[start]==='['){
      plain=changedBox547(raw,start,x,true);
      if(plain)found.push(plain);
    }
    else if(key==='mz'&&chunk.head&&raw.startsWith(chunk.head,start)){
      const from=chunk.suffix?raw.indexOf(chunk.suffix.slice(0,80),start+chunk.head.length):-1;
      if(from>start&&raw.slice(from,from+chunk.suffix.length)===chunk.suffix){
        const head=raw.slice(start,from);
        try{
          const test=JSON.parse(head+chunk.close);
          if(test.m?.length===12&&!head.includes('\\u')&&!head.includes('@pc174')){
            test.m=test.m.concat(chunk.value.m.slice(12));
            found.push({key,start,end:from+chunk.suffix.length,value:test,indices:[0,1,2,3,4,5,6,7,8,9,10,11]});
            tail=test;
          }
        }catch{}
      }
      if(!tail){
        const patch=changedBox547(raw,start,chunk);
        if(patch){found.push(patch);tail=patch.value}
      }
    }
  }
  found.sort((a,b)=>a.start-b.start);
  for(const f of found){
    if(f.start<cursor)return JSON.parse(raw);
    const segment=raw.slice(cursor,f.start);
    if(segment.includes('\\u')||segment.includes('@pc174'))return JSON.parse(raw);
    pieces.push(segment,'"@pc174'+f.key+'"');cursor=f.end;
  }
  const end=raw.slice(cursor);
  if(end.includes('\\u')||end.includes('@pc174'))return JSON.parse(raw);
  const o=JSON.parse(cursor?pieces.join('')+end:raw);
  for(const f of found){
    if(o[f.key]!=='@pc174'+f.key)return JSON.parse(raw);
    o[f.key]=f.value;
  }
  for(const key of ['dex','mz','mons','under','pension','candy']){
    const value=o[key],old=fragments174.get(key);
    if((key==='mz'&&tail===value&&tail)||(key==='mons'&&plain&&plain.value===value)){
      // Retain the validated replacement, so the next heartbeat need not
      // decode the same twelve rows and walk the rest of the box again.
      const part=key==='mons'?plain:found.find(x=>x.key==='mz');
      if(key===(o.fmt===2&&o.mz?'mz':'mons'))
        rosterPatch639={prev:old.value,next:value,indices:part.indices};
      old.text=raw.slice(part.start,part.end);old.value=value;
      if(part.groups){old.groups=part.groups;old.suffix=null}
      continue;
    }
    if(!value||typeof value!=='object'||old?.value===value)continue;
    // Avoid re-encoding a frequently changing box on every battle.
    if(old&&old.cooldown>0){old.cooldown--;continue}
    const text=JSON.stringify(value);
    if(text.length>=1000){
      const chunk={text,value,prefix:'"'+key+'":',cooldown:old?8:0};
      if(key==='mons'&&Array.isArray(value)&&value.length>32){
        chunk.head='[';chunk.close=']';
        chunk.at=raw.indexOf(chunk.prefix+text.slice(0,80));
        chunk.skip650=0;
        for(let i=raw.indexOf(chunk.prefix);i>=0&&i<chunk.at;i=raw.indexOf(chunk.prefix,i+chunk.prefix.length))chunk.skip650++;
      }
      if(key==='mz'&&Array.isArray(value.m)&&value.m.length>32){
        const rows=JSON.stringify(value.m),at=text.indexOf('"m":'+rows);
        if(at>=0&&text.indexOf('"m":'+rows,at+1)<0){
          chunk.head=text.slice(0,at+5);
          chunk.close=text.slice(at+4+rows.length-1);
          chunk.suffix=text.slice(at+4+JSON.stringify(value.m.slice(0,12)).length-1);
        }
      }
      fragments174.set(key,chunk);
    }
  }
  return o;
}
function parseSave(raw){
  // P-04: 字符串完全未变时 O(1) 立即复用，零切片、零正则、零 JSON.parse
  if(raw===previousRaw&&previousSave)return previousSave;
  // Validate key depth only when the prefix could be a timestamp-only edit.
  // Most gameplay changes occur earlier; no JS traversal of the whole save.
  if(previousRaw!==null&&updatedSpan===undefined){
    const pos=previousRaw.indexOf('"updatedAt"');
    if(pos>=0&&raw.startsWith(previousRaw.slice(0,pos+11)))updatedSpan=updatedAtSpan(previousRaw);
  }
  if(previousRaw!==null&&updatedSpan){
    const [a,b]=updatedSpan, suffix=previousRaw.slice(b), end=raw.length-suffix.length;
    if(end>=a&&raw.slice(0,a)===previousRaw.slice(0,a)&&raw.slice(end)===suffix&&
       /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(raw.slice(a,end))){
      // Keep object and roster identity. The display stamp is independent.
      saveTime435=PCP.validTime435(+raw.slice(a,end));
      previousRaw=raw;updatedSpan=[a,end];return previousSave;
    }
  }
  const save=parseBlocks174(raw);saveTime435=PCP.validTime435(save?.updatedAt);previousRaw=raw;previousSave=save;updatedSpan=undefined;return save;
}
// Use the page clock even if the worker uses a different timezone. Apart
// from time, reuse the parsed save only after an exact
// byte-for-byte comparison excluding validated root updatedAt.
let slimSource174,rosterHash174,slimHour221,slimEpoch221,slimBlocks639;
const traces488=new WeakMap(),drops499=new WeakMap(),boxFacts547=new WeakMap();
let slimClient736,slimWorld736,slimSave=null,slimDevice=null,slimSnapshot=null,slimSignature=null,slimCalcSig=null;
// 0.4.21 轻量内容指纹 + 0.4.25 P-21 拆分 calcSig（剔除仅影响显示的 XP/钱/场次/节点，避免挂机练级触发重算调度）
const strH=new Map();
function hs(s){let h=strH.get(s);if(h!==undefined)return h;let a=0x811c9dc5,b=0x9e3779b1;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519)}h=[a>>>0,b>>>0];if(strH.size>20000)strH.clear();strH.set(s,h);return h}
// Feed both existing fingerprints in one pass. The calculation fingerprint
// deliberately omits XP and the fractional suffix of numerical values.
// Quiet mode reuses only byte-equivalent scalar fields and nested values.
// Store the two hash streams, never a partial snapshot digest.
let quietBase123=null,hashRows123=[];
let dexJSON175,favRows175,favIds175;
function favorites175(rows){
  if(rows&&rows===favRows175)return favIds175;
  favRows175=rows;
  return favIds175=rows?.filter(m=>m.fav).map(m=>m.uid);
}
// The worker owns immutable dex arrays. Preserve field order and the original
// byte format for both signatures, including the non-worker comparison path.
function signatureJSON175(obj,snap,worker){
  if(!worker||!snap.dexHere||!Array.isArray(snap.dexCaught))return JSON.stringify(obj);
  const {dexShiny,dexCaught,dexLost,dexHere,dexNormal}=snap;
  const d=dexJSON175;
  if(!d||d.dexShiny!==dexShiny||d.dexCaught!==dexCaught||d.dexLost!==dexLost||d.dexHere!==dexHere||d.dexNormal!==dexNormal)
    dexJSON175={dexShiny,dexCaught,dexLost,dexHere,dexNormal,text:JSON.stringify({dexShiny,dexCaught,dexLost,dexHere,dexNormal}).slice(1,-1)};
  const encoded=JSON.stringify(obj),i=encoded.indexOf('"dexShiny":null,');
  if(i<0||i!==encoded.lastIndexOf('"dexShiny":null,')){
    const full={};
    for(const k of Object.keys(obj)){
      if(k==='dexShiny')Object.assign(full,{dexShiny,dexCaught,dexLost,dexHere,dexNormal});
      else full[k]=obj[k];
    }
    return JSON.stringify(full);
  }
  return encoded.slice(0,i)+dexJSON175.text+encoded.slice(i+15);
}
// The same dex appears in the snapshot and both display keys. Reference the
// exact text in the last acknowledged reply. No new player or unacknowledged
// client can receive a reference. Null means the complete key was identical.
function keyDelta639(current,prior,text){
  if(current===prior)return null;
  const start=current.indexOf('"dexShiny":'),base=prior.indexOf('"dexShiny":');
  if(start<0||base<0||!current.startsWith(text,start)||!prior.startsWith(text,base))return current;
  return [base,text.length,current.slice(0,start),current.slice(start+text.length)];
}
function sameMon123(a,b){
  let count=0;
  for(const k in a){
    const x=a[k],y=b[k];
    if(x!==y&&(!x||!y||typeof x!=='object'||typeof y!=='object'||JSON.stringify(x)!==JSON.stringify(y)))return false;
    count++;
  }
  return Object.keys(b).length===count;
}
let restMemo583=null;
function fingerprints110(snap,quiet=false,worker174=false,blocks639=false,patch639=null){
  const {imul,floor}=Math;
  let a=0x12345678,b=0x9abcdef0,c=0x23456789,d=0x89abcdef;
  const full=(x,y)=>{a=imul(a^x,16777619)+y|0;b=imul(b^y,2246822519)+x|0;b^=b>>>15};
  const calc=(x,y)=>{c=imul(c^x,16777619)+y|0;d=imul(d^y,2246822519)+x|0;d^=d>>>15};
  const mons=snap.mons||[];full(mons.length,7);calc(mons.length,11);
  if(!worker174){hashRows123=[];rosterHash174=null;restMemo583=null}
  hashRows123.length=worker174?mons.length:0;
  const prior=worker174&&!!rosterHash174?.blocks===blocks639&&rosterHash174;
  if(prior?.mons===mons){
    ({a,b,c,d}=prior);
  }else{
    // A change near the end of a large roster need not rehash its entire
    // prefix. Only reuse a checkpoint after proving equal length and exactly
    // the same immutable rows, in order. Never compare digests for equality.
    let begin=0,reuseCalc=false;
    const marks=worker174&&!blocks639?[]:null;
    // Live readers opt into ordered 12-row blocks. Older callers keep their
    // exact sequential signature. No checksum is used to skip a comparison:
    // the parser and the slim projection must prove the same unchanged rows.
    const partial=blocks639&&prior&&prior.mons===patch639?.prev&&mons===patch639.next;
    const blocks=blocks639?(partial?prior.blocks.slice():new Array(Math.ceil(mons.length/12))):null;
    const dirty=partial?[]:null;
    if(dirty)for(const i of patch639.indices){
      const n=floor(i/12);
      if(n!==dirty[dirty.length-1])dirty.push(n);
    }
    if(!blocks639&&prior&&prior.mons.length===mons.length){
      let k=0;
      while(k<mons.length&&mons[k]===prior.mons[k])k++;
      begin=k-k%64;
      for(let j=0;j<begin;j+=64)marks.push(prior.marks[j/64]);
      if(begin)({a,b,c,d}=marks[marks.length-1]);
      // VX583: If every modified row only changed XP (.x), calc stream (c,d) is bit-exact unchanged.
      let onlyXp=k<mons.length;
      if(onlyXp){
        for(let i=k;i<mons.length;i++){
          if(mons[i]!==prior.mons[i]&&!PCP.sameMonNoXp583(mons[i],prior.mons[i])){onlyXp=false;break}
        }
      }
      if(onlyXp){reuseCalc=true;c=prior.c;d=prior.d}
    }
    const passes=blocks639?(dirty||blocks).length:1;
    for(let p=0;p<passes;p++){
      const n=dirty?dirty[p]:p;
      const end=blocks639?Math.min(mons.length,(n+1)*12):mons.length;
      if(blocks639){
        begin=n*12;
        a=0x12345678;b=0x9abcdef0;c=0x23456789;d=0x89abcdef;
      }
    for(let i=begin;i<end;i++){
      const m=mons[i],cached=hashRows123[i];
      if(cached&&(cached.m===m||sameMon123(cached.m,m))){
        const t=cached.stream;
        if(reuseCalc){
          for(let j=0,len=t.length;j<len;j+=3){
            const x=t[j],y=t[j+1];
            a=imul(a^x,16777619)+y|0;b=imul(b^y,2246822519)+x|0;b^=b>>>15;
          }
        }else{
          for(let j=0,len=t.length;j<len;j+=3){
            const x=t[j],y=t[j+1];
            a=imul(a^x,16777619)+y|0;b=imul(b^y,2246822519)+x|0;b^=b>>>15;
            if(t[j+2]){c=imul(c^x,16777619)+y|0;d=imul(d^y,2246822519)+x|0;d^=d>>>15}
          }
        }
        mons[i]=cached.m;
      }else{
        const stream=worker174?[]:null;
        for(const k in m){
          const v=m[k],kh=hs(k);let x=kh[0],y=kh[1];
          if(typeof v==='number'){x^=v|0;y^=floor(v/4294967296)|0}
          else if(v==null)y^=v===null?1:2;
          else{const h=hs(typeof v==='string'?v:JSON.stringify(v));x^=h[0];y^=h[1]}
          a=imul(a^x,16777619)+y|0;b=imul(b^y,2246822519)+x|0;b^=b>>>15;
          const isCalc=k!=='x';
          if(!reuseCalc&&isCalc){c=imul(c^x,16777619)+y|0;d=imul(d^y,2246822519)+x|0;d^=d>>>15}
          if(stream)stream.push(x,y,isCalc);
          if(typeof v==='number'&&v!==floor(v)){const h=hs(String(v));const fx=h[0],fy=h[1];a=imul(a^fx,16777619)+fy|0;b=imul(b^fy,2246822519)+fx|0;b^=b>>>15;if(stream)stream.push(fx,fy,false)}
        }
        if(stream)hashRows123[i]={m,stream};
      }
      a=imul(a^0x55,16777619)+0xaa|0;b=imul(b^0xaa,2246822519)+0x55|0;b^=b>>>15;
      if(!reuseCalc){c=imul(c^0x55,16777619)+0xaa|0;d=imul(d^0xaa,2246822519)+0x55|0;d^=d>>>15}
      if(marks&&i%64===63)marks.push({a,b,c:reuseCalc?prior.marks[i>>6].c:c,d:reuseCalc?prior.marks[i>>6].d:d});
    }
      if(blocks639)blocks[n]={a,b,c,d};
    }
    if(blocks639){
      a=0x12345678;b=0x9abcdef0;c=0x23456789;d=0x89abcdef;
      full(mons.length,7);calc(mons.length,11);
      for(let n=0;n<blocks.length;n++){
        const part=blocks[n];full(part.a,part.b);calc(part.c,part.d);
      }
    }
    if(worker174)rosterHash174={mons,a,b,c,d,marks,blocks};
  }
  const all={};for(const k in snap)if(k!=='mons'&&k!=='readAt'&&k!=='savedAt435'&&k!=='src'&&k!=='_sig'&&k!=='_calcSig')all[k]=snap[k];
  const skip=new Set(['mons','readAt','savedAt435','src','_sig','_calcSig','money','battles','lastTick','pace','rst','wildN','bossN','capture505','elite876','items','buffs','eggs','eggLaid','eggProgress','eggTick','legTries','tradeDeadlines214','casino']);
  const rest={};for(const k in snap)if(!skip.has(k))rest[k]=snap[k];
  // Park discoveries repaint the guide but never change a battle or a team.
  if(snap.pen734){
    const {fun,found860,...production}=snap.pen734;
    rest.pen734=production;
  }
  if(snap.story)rest.story={u:snap.story.unlocked,b:(snap.story.badges||[]).length,p:(snap.story.paid||[]).length,g:snap.story.gymLeader,a:snap.story.activity};
  if(worker174&&snap.dexHere&&Array.isArray(snap.dexCaught)){
    for(const v of [all,rest]){
      v.dexShiny=null;
      delete v.dexCaught;delete v.dexLost;delete v.dexHere;delete v.dexNormal;
    }
  }
  let restText;
  if(worker174&&restMemo583){
    const prev=restMemo583,rk=Object.keys(rest);
    let sameRest=rk.length===prev.keys.length&&prev.dexShiny===snap.dexShiny&&prev.dexCaught===snap.dexCaught&&prev.dexLost===snap.dexLost&&prev.dexHere===snap.dexHere&&prev.dexNormal===snap.dexNormal;
    if(sameRest)for(let i=0;i<rk.length;i++){
      const k=rk[i];
      if(k!==prev.keys[i]){sameRest=false;break}
      if(k==='story'){
        const s1=rest.story,s0=prev.story;
        if(!s1||!s0||s1.u!==s0.u||s1.b!==s0.b||s1.p!==s0.p||s1.g!==s0.g||s1.a!==s0.a){sameRest=false;break}
      }else if(!Object.is(rest[k],prev.vals[i])){sameRest=false;break}
    }
    if(sameRest)restText=prev.text;
  }
  if(restText===undefined){
    restText=signatureJSON175(rest,snap,worker174);
    if(worker174){
      const rk=Object.keys(rest);
      restMemo583={keys:rk,vals:rk.map(k=>rest[k]),story:rest.story,dexShiny:snap.dexShiny,dexCaught:snap.dexCaught,dexLost:snap.dexLost,dexHere:snap.dexHere,dexNormal:snap.dexNormal,text:restText};
    }
  }
  return [(a>>>0).toString(36)+'.'+(b>>>0).toString(36)+'|'+signatureJSON175(all,snap,worker174),
    (c>>>0).toString(36)+'.'+(d>>>0).toString(36)+'|'+restText];
}
const snapSig=s=>fingerprints110(s)[0],calcSig=s=>fingerprints110(s)[1];
self.__pcpSnapSig=snapSig;
self.__pcpCalcSig=calcSig;
// The packed format otherwise expands the same roster several times per job.
// Reuse only while parseSave() returns that exact same immutable object.
let decodedSource,decodedValue,decodedReady=false;
function decodedSave(save){
  if(!decodedReady||decodedSource!==save){
    const same=decodedReady&&save.fmt===2&&decodedSource?.fmt===2&&save.mz===decodedSource.mz;
    const share=decodedReady&&save.fmt===2&&decodedSource?.fmt===2&&save.mz&&decodedSource.mz&&
      (same||JSON.stringify(save.mz.r)===JSON.stringify(decodedSource.mz.r)&&JSON.stringify(save.mz.w)===JSON.stringify(decodedSource.mz.w)&&save.mz.dx===decodedSource.mz.dx);
    const patch=rosterPatch639;
    const packedIndices=share&&!same&&patch?.prev===decodedSource.mz&&patch.next===save.mz&&
      decodedValue.mons?.length===save.mz.m?.length?patch.indices:null;
    const reuse=share?{mons:same?decodedValue.mons:null,old:decodedSource.mz.m,decoded:decodedValue.mons,changed639:packedIndices,dex:save.dex===decodedSource.dex?decodedValue.dex:null}:null;
    const prev=decodedValue?.mons;
    decodedPatch639=null;
    decodedValue=PCP.unpack?PCP.unpack(save,reuse):save;decodedSource=save;decodedReady=true;
    const next=decodedValue?.mons;
    if(packedIndices||(patch&&patch.prev===prev&&patch.next===next)){
      const indices=patch.indices;
      decodedPatch639={prev,next,indices};
      carryParty639(prev,next,indices);
      const facts=boxFacts547.get(prev);
      if(facts&&indices.every(i=>prev[i]?.uid===next[i]?.uid&&prev[i]?.reg===next[i]?.reg))boxFacts547.set(next,facts);
      if(prev===favRows175&&indices.every(i=>!!prev[i]?.fav===!!next[i]?.fav&&(!next[i]?.fav||prev[i]?.uid===next[i]?.uid)))favRows175=next;
    }
  }
  return decodedValue;
}
let lvKey=null,lvCached=null,lvCachedObservation=null,lvCachedPace=null,lvCachedPaceSig='';
// P-12: 按真实依赖子集缓存 wildPredict（非野生战/仅涨 XP 时 O(1) 命中，不重跑 wildPredict）
let done174;
let wildDepKey=null,wildHour=null,wildBuff=null,wildCached=null,wildReady=false;
function wildSubKey(unpacked,hour,buff,done,needUp=true){
  const A=unpacked.adv||{},tr=unpacked.trainer||{},b=unpacked.buffs||{};
  const now=Date.now();
  const rareK=b.rare&&+b.rare.until>now?b.rare.key:'';
  const dexK=b.dex&&+b.dex.until>now?b.dex.key:'';
  const ch=+A.chapter||0;
  const roamW=PCP.wildRoamWeather?PCP.wildRoamWeather(unpacked.roam,ch):'';
  const nodes=Array.isArray(A.nodes)?A.nodes:[];
  const nd=+A.node||0;
  const region=WILD?.ch?.find(chapter=>chapter.i===ch)?.reg;
  const dex=unpacked.dex||{};
  const caughtHere=dexK&&region?caught466(dex,region):'';
  let routeKey='';
  for(let i=nd;i<nodes.length;i++){const node=nodes[i];if(node?.type==='wild'&&!node.roamer)routeKey+=(routeKey?',':'')+node.name}
  return [needUp?1:0,routeKey,caughtHere,A.unlocked,A.badges?.includes?.('Maître Kalos'),PCP.patternZone508?.(unpacked),JSON.stringify(PCP.wildGifts(A.gifts)),tr.since??'',tr.id??'',ch,nd,A.battle?1:0,nodes.length,nodes[nd]&&nodes[nd].name||'',wildNOf(unpacked),hour,buff,rareK,dexK,unpacked.link&&unpacked.link.side||'',roamW||'',done,b.dex?.side,b.rare?.side].join('|');
}
function cachedWild(save,needUp=true){
  const unpacked=decodedSave(save),hour=Math.floor(Date.now()/3600000),buff=shinyBuff(unpacked);
  const region=WILD?.ch?.find(chapter=>chapter.i===(+unpacked.adv?.chapter||0))?.reg;
  const done=done174&&done174.dex===unpacked.dex&&done174.region===region&&done174.sp===self.__pcpSP?done174.done:regionCaughtDone(unpacked,region);
  done174={dex:unpacked.dex,region,sp:self.__pcpSP,done};
  const dk=wildSubKey(unpacked,hour,buff,done,needUp);
  if(wildReady&&wildDepKey===dk&&wildHour===hour&&wildBuff===buff)return wildCached;
  const result=wildPredict(unpacked,done,needUp);
  wildDepKey=dk;wildHour=hour;wildBuff=buff;wildCached=result;
  // Do not reuse a result computed across a weather/phase or buff boundary.
  wildReady=hour===Math.floor(Date.now()/3600000)&&buff===shinyBuff(unpacked);
  return result;
}
// Keep one acknowledged base. A skipped reply, worker restart or mode
// change always sends a complete base again. Compare actual values, not hashes.
const emptyOrSame=(a,b)=>a===b||Array.isArray(a)&&!a.length&&Array.isArray(b)&&!b.length;
let lockBase=null,lastLockSource=null,lastLockSnapshot=null,lastOwner702=null;
// Small subtrees fall below the fragment threshold. Compare parsed JSON
// exactly, including key order and signed zero. Fall back on large/deep inputs.
function sameSmall466(a,b){
  let left=256;
  function equal(x,y,depth){
    if(Object.is(x,y))return true;
    if(!depth||!x||!y||typeof x!=='object'||typeof y!=='object'||Array.isArray(x)!==Array.isArray(y))return false;
    if(Array.isArray(x)&&(x.length!==y.length||x.length>left))return false;
    const keys=Object.keys(x);
    if((left-=keys.length)<0)return false;
    const other=Object.keys(y);
    return keys.length===other.length&&keys.every((k,i)=>k===other[i]&&equal(x[k],y[k],depth-1));
  }
  return equal(a,b,8);
}
function sameIds(a,b){
  if(a===b)return true;
  if(!a||!b||a.length!==b.length)return false;
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
  return true;
}
function sameCollection(s,b){
  if(!b||s.mons.length!==b.mons.length||!sameIds(s.dexCaught,b.dexCaught)||!sameIds(s.dexLost,b.dexLost)||!sameIds(s.dexNormal,b.dexNormal))return false;
  for(let i=0;i<s.mons.length;i++){
    const a=s.mons[i],m=b.mons[i];
    if(a.i!==m.i||a.s!==m.s||a.wk!==m.wk||a.normalWk!==m.normalWk||a.o!==m.o)return false;
  }
  const keys=Object.keys(s.dexHere);
  if(keys.length!==Object.keys(b.dexHere).length)return false;
  for(const k of keys)if(!Array.isArray(b.dexHere[k])||!sameIds(s.dexHere[k],b.dexHere[k]))return false;
  return true;
}
// Keep the simulation clock and active capture counter in the HUD projection
// only. They must not invalidate a roster or be written to the shared cache.
function bossCounters441(state){
  const {battle:b,event:ev,zone:z}=state.adv||{};
  if(!z&&!b?.megaRaid&&!b?.raid&&!b?.roam)return;
  const out={lastTick:state.lastTick};
  if(z||b?.raid)out.team=state.team?.slice(0,6);
  if(z?.mcap){
    const mc=state.elite?.[z.id]?.mc;
    out.mcTries={[z.id]:{tries:mc?.tries??0,caught:!!mc?.caught}};
  }
  if(!b?.raid||!ev?.reg)return out;
  const field=ev.date==='fete15'?'fete15':'raids';
  if(state[field])out[field]={pity:{[ev.reg]:state[field].pity?.[ev.reg]}};
  return out;
}
function bossChroma445(state,foe){
  const v=state.elite?.[state.adv?.zone?.id];
  return v?.cxf?v.cxf[foe]:v?.cx;
}
function bossTarget736(state){
  const {zone:z,battle:b}=state.adv||{},enemy=b?.enemies?.[0]?.id;
  if(!z)return enemy;
  if(+z.id===493)return 493;
  // Wild encounters on the way to a boss never use the boss pity counter.
  return (b?.zone!=null&&String(b.zone)===String(z.id)?enemy:null)??z.foe??z.id;
}
// Native postMessage clones its payload. The local fallback hands objects to
// the page directly, so it must build a fresh counter map on every message.
let eliteMemo588=null;
function eliteCounters588(state,epoch,device,version){
  const elite=state.elite;
  if(!elite){eliteMemo588=null;return {}}
  const id=state.trainer?.id,since=state.trainer?.since;
  const cacheable=typeof importScripts==='function'&&id!=null&&since!=null;
  const memo=eliteMemo588;
  // Paris midnight (including DST) always falls on a UTC hour boundary.
  if(cacheable&&memo?.elite===elite&&memo.epoch===epoch&&memo.device===device&&
     memo.id===id&&memo.since===since&&memo.version===version)return memo.rows;
  const rows={};
  for(const [z,v] of Object.entries(elite)){
    if(v?.cx&&typeof v.cx==='object')rows[z]={tries:Math.max(0,Math.floor(+v.cx.tries||0)),caught:!!v.cx.caught,won:!!v.cx.won};
  }
  eliteMemo588=cacheable?{elite,epoch,device,id,since,version,rows}:null;
  return rows;
}
// The hatch counter guards this scan even when the party gains XP every tick.
// No raw transaction IDs, accounts, exchange partners or errors in these rows.
let hatchProof520=null;
function outcomeProof520(S,owner){
  if(!owner)return {};
  const n=S.stats?.hatched;
  if(!hatchProof520||hatchProof520.owner!==owner||hatchProof520.n!==n){
    const rows=[];
    if(Number.isSafeInteger(n)&&n>0&&Array.isArray(S.mons)){
      for(const m of S.mons){
        if(!m?.egg||m.ot||m.lent||!Number.isSafeInteger(m.ek)||m.ek<0||!Number.isInteger(m.id))continue;
        rows.push({k:m.ek,id:m.id,value:!!m.shiny,boost:!!m.ebx,parent:m.esp?(+m.esp===2?2:1):0});
      }
      rows.sort((a,b)=>b.k-a.k);
    }
    hatchProof520={owner,n,rows:rows.slice(0,12)};
  }
  const out={};
  if(hatchProof520.rows.length)out.hatched520=hatchProof520.rows;
  if(Array.isArray(S.tradeLog)){
    const orders=S.tradeLog.slice(-8).filter(o=>o&&typeof o.step==='string'&&
      /^world-(?:done|fail|cap|none|withdraw|back)$/.test(o.step)&&o.tid!=null&&
      Number.isInteger(o.id)&&o.id>0&&Number.isSafeInteger(o.at)&&o.at>0);
    if(orders.length)out.orders520=orders.map(o=>({ref:PCP.inputHash(String(o.tid)),id:o.id,
      shiny:!!o.shiny,step:o.step.slice(6),at:o.at}));
  }
  return out;
}
let readId721=0;
self.onmessage=async event=>{
  const m=event.data||{};
  // The expanded tower card is the only reader. Never attach a live lineup
  // to a stored/synced snapshot, or unpack a second copy of the whole box.
  if(m.type==='tower721'){
    let result=null;
    try{
      if(m.id===readId721&&decodedReady&&decodedSource===previousSave&&slimSave===previousSave&&
         decodedValue?.tower?.run&&PCP.sameSaveOwner702(slimSnapshot?.seed,decodedValue.trainer)&&typeof importScripts==='function'){
        if(!self.createTowerEngine)importScripts((self.__PCP_BASE||'')+'tower-engine.js');
        if(!self.PCT)importScripts((self.__PCP_BASE||'')+'tower.js');
        if(m.week===self.PCT.weekKey())result=self.PCT.lineup721(slimSnapshot,decodedValue.tower.run,m.week);
      }
    }catch(_){result=null}
    self.postMessage({type:'tower721',id:m.id,token:m.token,result});return;
  }
  // P-04: 轻量时间心跳（存档原串未变时只检查天气/树果整点变化，免传 411KB 与 structuredClone 整包快照）
  if(m.type==='timeTick'){
    if(!previousSave){self.postMessage({type:'timeTickResult',id:m.id,unchanged:true});return}
    try{
      await dataReady();
      const prevWild=wildCached;
      const wild=m.active?cachedWild(previousSave,m.needWildUp!==false):null;
      if(wild===prevWild){self.postMessage({type:'timeTickResult',id:m.id,unchanged:true});return}
      self.postMessage({type:'timeTickResult',id:m.id,unchanged:false,wild});
    }catch(error){self.postMessage({type:'error',id:m.id,message:String(error&&error.message||error)})}
    return;
  }
  if(m.type==='quote428'){
    // Use the already decoded save. Only the requested species and their
    // IV averages are needed; no second unpack or full roster transfer.
    const items=[];
    if(decodedReady&&decodedSource===previousSave&&Array.isArray(m.ids)){
      const ids=new Set(m.ids);
      for(const mon of decodedValue.mons||[]){
        if(!mon||!ids.has(mon.id))continue;
        const iv=Object.values(mon.ivs||{});
        items.push([mon.id,mon.level,!!mon.shiny,iv.length?iv.reduce((a,b)=>a+b,0)/(31*iv.length):.5]);
      }
    }
    self.postMessage({type:'quote428',id:m.id,token:m.token,items});return;
  }
  if(m.type!=='save')return;
  try{
    readId721=0;
    const save=parseSave(m.raw),blocks639=m.blocks639===true;
    let snapshot,signature,calcSignature,patch639=null;
    if(!m.quiet110&&!m.delta174||m.lockOnly)quietBase123=null;
    if(m.lockOnly)hashRows123=[];
    if(m.lockOnly){
      eliteMemo588=null;
      decodedReady=wildReady=false;
      decodedSource=decodedValue=slimSnapshot=slimSave=slimSignature=slimCalcSig=null;
      wildCached=smartPlan=candyPlan=lastOwner702=null;lastLvAck566=0;lastLvVal566=null;lastWildAck566=0;lastWildVal566=null;
      const state=save,identical=lastLockSource===state;
      // parseSave compares every byte except the top-level updatedAt number.
      const prev=lastLockSource;
      const stable=prev&&prev.fmt===state.fmt&&prev.mz===state.mz&&prev.mons===state.mons&&prev.dex===state.dex&&
        emptyOrSame(prev.under?.slots,state.under?.slots)&&emptyOrSame(prev.pension?.mons,state.pension?.mons)&&prev.trainer?.id===state.trainer?.id&&prev.trainer?.since===state.trainer?.since;
      const snapshot=identical?{...lastLockSnapshot,readAt:Date.now()}:PCP.lockSnapshot(state,stable?lastLockSnapshot:null);
      const modern=m.client640??!!(state.megaRaid?.pick||state.wb?.fight?.types||Number.isFinite(state.bossN));
      if(modern)snapshot.client640=true;else delete snapshot.client640;
      if(modern&&m.client641)snapshot.client641=true;else delete snapshot.client641;
      if(m.clientVersion)snapshot.clientVersion=m.clientVersion;else delete snapshot.clientVersion;
      lastLockSource=state;lastLockSnapshot=snapshot;slimSource174=rosterHash174=null;
      rosterPatch639=decodedPatch639=null;
      const {mons,dexCaught,dexLost,dexHere,dexNormal,...live}=snapshot;
      const reuse=lockBase&&m.lockAck===lockBase.id&&PCP.sameSaveOwner702(snapshot.seed,lockBase.seed)&&
        (identical||stable&&lockBase.mons===snapshot.mons||sameCollection(snapshot,lockBase));
      if(!reuse)lockBase=m.id>0?{id:m.id,seed:snapshot.seed,mons,dexCaught,dexLost,dexHere,dexNormal}:null;
      // Boss counters only. Lock-only mode never unpacks the box or plans a team.
      const z=state.adv?.zone,b=state.adv?.battle;
      let counters;
      if(z||b?.megaRaid||b?.raid||b?.zone!=null||b?.roam){
        const foe=bossTarget736(state),cx=bossChroma445(state,foe);
        const edition=state.wb?.fight?.n;
        const key=b?.megaRaid||z?.mch,mega=state.mega;
        const zid=z?.id??b?.zone,etKey=zid!=null?'zone:'+zid:null;
        const et=etKey&&Array.isArray(state.eventTeams?.[etKey])?{[etKey]:state.eventTeams[etKey].slice(0,6)}:
          +zid===493&&Array.isArray(state.eventTeams?.wb)?{wb:state.eventTeams.wb.slice(0,6)}:null;
        counters={...bossCounters441(state),...(modern?{client640:true,bossN:state.bossN??0}:{}),team:state.team?.slice(0,6),road:state.road?.slice(0,6),
          ...(et?{eventTeams:et}:{}),...(z?{linkSide308:state.link?.side}:{}),
          ...(b?.roam?{bag166:{'master-ball':state.items?.['master-ball']}}:{}),
          legTries:{[foe]:modern&&+foe===493&&edition!=null&&state.wb.tryEd!==edition?0:state.legTries?.[foe]},mega:key&&mega&&typeof mega==='object'?{
            r:{[key]:mega.r?.[key]},g:{[key]:mega.g?.[key]},s:{[key]:mega.s?.[key]},dry:{[key]:mega.dry?.[key]}
          }:mega!=null&&typeof mega!=='object'?mega:{r:mega?.r},
          cxTries:cx?{[z.id]:{tries:cx.tries,caught:cx.caught}}:{}};
      }
      self.postMessage({type:'result',id:m.id,why:m.why,identical,...(reuse?{lockRef:lockBase.id,snapshot:live}:{snapshot}),
        save:{adv:state.adv,trainer:state.trainer,stats:state.stats,buffs:state.buffs,...(snapshot.clientVersion?{clientVersion:snapshot.clientVersion}:{}),...(snapshot.client641?{client641:true}:{}),...counters}});
      return;
    }
    lastLockSource=lastLockSnapshot=lockBase=null;
    const epoch221=Math.floor(Date.now()/3600000);
    const clientKey736=m.clientVersion||(m.client641?'41':m.noMegaSupport?'401':m.client640);
    const worldKey736=m.worldCache736?JSON.stringify(m.worldCache736):'';
    if(worldKey736===slimWorld736&&clientKey736===slimClient736&&save===slimSave&&m.device===slimDevice&&slimSnapshot&&slimHour221===m.pageHour221&&slimEpoch221===epoch221&&blocks639===slimBlocks639){
      snapshot={...slimSnapshot,readAt:Date.now(),savedAt435:saveTime435};signature=slimSignature;calcSignature=slimCalcSig;
    }else{
      const now=decodedSave(save),old=slimSource174;
      const match=old&&clientKey736===slimClient736&&slimSnapshot&&old.trainer?.id===now.trainer?.id&&old.trainer?.since===now.trainer?.since;

      // Arceus mastery belongs to the current rules. Never carry those
      // per-member bonuses into an older client via the unchanged-box path.
      const sameRun=match&&old.link?.to===now.link?.to&&sameSmall466(old.candy?.run,now.candy?.run);
      const sameStorage=sameRun&&sameSmall466(old.pension?.mons,now.pension?.mons)&&sameSmall466(old.under?.slots,now.under?.slots);
      const sameBox=sameStorage&&old.mons===now.mons;
      // slim() may skip malformed rows and append daycare/underground members.
      // Patch only a known one-to-one prefix with an unchanged appended tail.
      const changed639=!sameBox&&sameStorage&&decodedPatch639&&decodedPatch639.prev===old.mons&&decodedPatch639.next===now.mons&&
        aligned639.has(slimSnapshot.mons)&&decodedPatch639.indices.every(i=>now.mons[i]?.uid&&now.mons[i].id)?decodedPatch639.indices:null;
      snapshot=PCP.slim(now,{device:m.device,pageHour221:m.pageHour221,client640:m.client640,client641:m.client641,clientVersion:m.clientVersion,noMegaSupport:m.noMegaSupport,worldCache736:m.worldCache736},{drops499,boxFacts547,mons:sameBox?slimSnapshot.mons:null,
        old:sameRun?old.mons:null,rows:slimSnapshot?.mons,aligned639,changed639,dex:match&&now.dex===old.dex?slimSnapshot:null});
      // One new five-star form changes every owned Arceus, including the
      // immutable daycare/underground tail. Let the ordinary delta path
      // compare changed references on that rare transition.
      if(changed639&&PCP.godStamp422(snapshot.god736)===PCP.godStamp422(slimSnapshot.god736))
        patch639={prev:slimSnapshot.mons,next:snapshot.mons,indices:changed639};
      snapshot.savedAt435=saveTime435;
      slimSource174=now;
      [signature,calcSignature]=fingerprints110(snapshot,!!m.quiet110,true,blocks639,patch639);
      if(patch639)carryParty639(patch639.prev,patch639.next,changed639);
      slimBlocks639=blocks639;
      slimWorld736=worldKey736;slimClient736=clientKey736;slimHour221=m.pageHour221;slimEpoch221=epoch221;slimSave=save;slimDevice=m.device;slimSnapshot=snapshot;slimSignature=signature;slimCalcSig=calcSignature;
    }
    const sameOwner702=PCP.sameSaveOwner702(snapshot.seed,lastOwner702);
    if(!sameOwner702){wildReady=false;lvKey=null;smartPlan=null}
    lastOwner702=snapshot.seed;
    let wild=null,lv=null,observation=null,pace=null,party=null,tradeParty718;
    if(m.active){await dataReady();lvObservation=null;lvPace=null;try{wild=cachedWild(save,m.needWildUp!==false)}catch(_){}if(!m.quiet110)try{
      smartPlan??=self.PCC.smartCandyCache();
      const own=m.candy429?.owner&&m.candy429.owner===PCP.ugOwner(snapshot),reserve=own?m.candy429.n:0;
      candyPlan=smartPlan(self.PCC.partyView429({...snapshot,mons:Array.from(roster441(snapshot.mons,snapshot.team||[],PCP.ugOwner(snapshot),'u').values())}),candyData,reserve);
      const unpacked=decodedSave(save)||{},ids=Array.isArray(unpacked.team)?unpacked.team:[];
      const members=roster441(unpacked.mons,ids,PCP.ugOwner(snapshot),'uid');
      tradeParty718=members;
      party=Array.from(members.values(),m=>({uid:m.uid,id:m.id}));
      const key=JSON.stringify([candyPlan.rules,candyPlan.lines,candyPlan.reserve,candyPlan.rows.filter(row=>ids.includes(row.uid)),unpacked.buddy&&unpacked.buddy.uid,ids.map(u=>{const m=members.get(u);return m?[u,m.uid,m.id,m.shiny,m.level,m.xp,m.rank]:[u]})]);
      // P-04: lvKey 未变时 pace 返回 null，避免每分钟重复写 pcpLvPace 触发全扩展 storage.onChanged 广播
      if(key===lvKey){lv=lvCached;observation=lvCachedObservation?{b:save.stats&&save.stats.battles,team:lvCachedObservation.team}:null;pace=null}
      else{lv=teamLv(unpacked,members);observation=lvObservation;const paceSig=lvPace?JSON.stringify(lvPace.r):'';pace=paceSig&&paceSig!==lvCachedPaceSig?(lvCachedPaceSig=paceSig,lvPace):null;lvKey=key;lvCached=lv;lvCachedObservation=observation;lvCachedPace=lvPace}
    }catch(_){}}
    let D0=save;try{D0=decodedSave(save)||save}catch(_){}
    const cxTries=eliteCounters588(D0,epoch221,m.device,m.version);
    // 0.4.20：悬浮条传说统计要读捕捉次数、树果和活动队伍；异色精英捕捉战的次数记在 elite[区域].cx.tries
    const pageSave={candyRare:D0.candyRare,adv:save.adv,road:save.adv?.zone?D0.road?.slice(0,6):null,mega:save.mega??{},trainer:save.trainer,stats:save.stats,legTries:D0.legTries||save.legTries||{},buffs:D0.buffs||save.buffs||null,eventTeams:D0.eventTeams||save.eventTeams||null,cxTries};
    const z445=save.adv?.zone;
    if(snapshot.client640){
      pageSave.client640=true;pageSave.bossN=D0.bossN??0;
      if(snapshot.client641)pageSave.client641=true;
      if(snapshot.clientVersion)pageSave.clientVersion=snapshot.clientVersion;
      const edition=snapshot.world736?.n||D0.wb?.fight?.n;
      if(+z445?.id===493&&edition!=null&&D0.wb?.tryEd!==edition)
        pageSave.legTries={...pageSave.legTries,493:0};
    }
    if(z445&&D0.elite?.[z445.id]?.cxf){
      const cx=bossChroma445(D0,bossTarget736(D0));
      pageSave.cxTries={...cxTries,[z445.id]:{tries:cx?.tries??0,caught:!!cx?.caught,won:!!cx?.won}};
    }
    if(z445||save.adv?.battle)Object.assign(pageSave,bossCounters441(D0));
    // Only the numeric trace needed for first-difference checks, never raw slots.
    const audit=m.trace499;
    const owner499=audit?.length&&PCP.ugOwner(snapshot);
    if(owner499)for(const [i,slot] of (D0.under?.slots||[]).entries()){
      const r=slot?.res,from=slot?.from??1;
      if(slot?.recalled!=null||!Array.isArray(r?.at)||!r.hp||(!Array.isArray(slot.mons)||slot.mons.length!==3)||
         !Number.isInteger(from)||from<1||from>1000)continue;
      const bay=snapshot?.under?.slots?.[i]?.bay??slot.bay;
      if(!audit.some(([owner,b,at])=>owner===owner499&&b===bay&&slot.start>=at&&slot.start-at<900000))continue;
      const cached=traces488.get(slot);
      if(cached){(pageSave.ugTrace488??=[]).push(cached.bay===bay?cached:{bay,start:cached.start,rows:cached.rows});continue}
      const rows=[];
      for(let k=from-1;k<Math.min(1000,r.at.length);k++){
        const hp=slot.mons.map(m=>r.hp[m?.uid]?.[k]);
        if(!Number.isFinite(r.at[k])||!hp.every(Number.isFinite))break;
        rows.push([r.at[k],...hp.map(v=>Math.round(v*100))]);
      }
      if(rows.length){
        const trace={bay,start:slot.start,rows};
        traces488.set(slot,trace);(pageSave.ugTrace488??=[]).push(trace);
      }
    }
    if(D0.fl)pageSave.ugLend440=PCP.ugLendSave440(D0.fl);
    Object.assign(pageSave,outcomeProof520(D0,PCP.ugOwner(snapshot)));
    if(D0.worldOuts?.length||D0.tradeOut?.world){
      const rows=pageSave.npc409=PCP.npcOrders409(D0,snapshot,self.__pcpSP);
      for(const row of rows){
        const id=row.key||D0.tradeOut?.id;
        if(id!=null)row.ref520=PCP.inputHash(String(id));
      }
      // Only the projected outcome is needed in planner/reminder snapshots.
      if(snapshot.trade107?.offers?.length){
        // Match each native order at most once, even for identical species
        // and timestamps. Neither the order ID nor the trainer leaves this worker.
        const remaining=rows.filter(r=>r.shiny);
        const offers=snapshot.trade107.offers.map(o=>{
          const i=remaining.findIndex(r=>r.id===o.id&&r.expires===o.expires&&(r.sourceAt||0)===o.at);
          const row=i<0?null:remaining.splice(i,1)[0];
          return row&&row.state!=='unknown'?{...o,npc409:{state:row.state,at:row.at,expires:row.expires}}:o;
        });
        snapshot={...snapshot,trade107:{...snapshot.trade107,offers}};
      }
    }
    // The NPC board excludes the sole standing party member. Include only
    // that exception, not individual hit points, in its local cache key.
    tradeParty718??=roster441(D0.mons,Array.isArray(D0.team)?D0.team:[],PCP.ugOwner(snapshot),'uid');
    let sole;
    for(const m of tradeParty718.values())if(m.hp!==0){
      if(sole){sole=null;break}
      sole=m;
    }
    const tradeKey=[D0.travel?.to,D0.worldDay,D0.tradeWish,D0.worldTaken?.length,D0.worldTaken?.at(-1)?.id,
      D0.tradeOut?.id,Array.isArray(D0.worldOuts)?D0.worldOuts.map(x=>x?.id):undefined,D0.link?.side,favorites175(D0.mons)];
    if(sole)tradeKey.push(sole.uid);
    if(snapshot.client640||D0.shinyNew?.length)tradeKey.push(snapshot.clientVersion||!!snapshot.client641,D0.shinyNew,snapshot.wildGifts,
      D0.pension?.mons?.map(x=>[x.mon?.id,!!x.mon?.shiny,!!x.mon?.fav,PCP.penUntil836(x,snapshot.client641,snapshot.readAt)>snapshot.readAt]));
    pageSave.tradeKey72=JSON.stringify(tradeKey);
    if(save.adv?.zone?.id)pageSave.zoneAvailability220=[
      D0.mons?.length,D0.candy?.run?.mons?.map(m=>m?.src),D0.pension?.mons?.map(m=>m?.mon?.uid)
    ];
    if(save.adv?.zone){pageSave.autoSwitch=D0.autoSwitch!==false;pageSave.linkSide308=D0.link?.side}
    pageSave.team=snapshot.team||[];
    if(Array.isArray(D0.road)&&D0.road.length&&
       (D0.road.length!==pageSave.team.length||D0.road.some((uid,i)=>uid!==pageSave.team[i])))
      pageSave.questRoad672=D0.road.slice(0,6);
    pageSave.stoneParty=party||[];
    if(!party&&pageSave.team.length)pageSave.stoneParty=tradeParty718.size===pageSave.team.length?
      Array.from(tradeParty718.values(),m=>({uid:m.uid,id:m.id})):
      Array.from(roster441(snapshot.mons,pageSave.team,PCP.ugOwner(snapshot),'u').values(),m=>({uid:m.u,id:m.i}));
    pageSave.bag166=D0.items||null;
    pageSave.prizes224=D0.casino?.sess?.pachi?.items||null;
    const push426=D0.casino?.sess?.push;
    if(push426)pageSave.push426={at:push426.at,balls:push426.balls,paid:push426.paid,won:push426.won,items:push426.items};
    // The game appends monotonically numbered shots and removes landed ones.
    // No paid queue left iff every outstanding paid ball has a shot record.
    const shots218=D0.casino?.fly,stash486=D0.link?.stash?.balls;
    const hand486=key=>Math.max(0,(D0.casino?.[key]||0)-Math.max(0,Math.round(+stash486?.[key]||0)));
    const paid486=hand486('balls'),free486=hand486('free');
    if(Array.isArray(shots218)&&shots218.length>0&&
       paid486===shots218.length&&!free486&&!snapshot.casino?.invalidFly&&
       shots218.every(x=>!x.f))
      pageSave.airborne218=shots218.length;
    pageSave.flying166=!!(paid486||free486||shots218?.length||snapshot.casino?.invalidFly);
    if(pageSave.flying166&&!snapshot.casino?.invalidFly&&Number.isSafeInteger(paid486)&&Number.isSafeInteger(free486))
      pageSave.hand486=paid486+free486;
    pageSave.casinoCount=D0.casino?.push?.mc||0;
    // Keep actual loot in the worker. Extract all cleared-floor fossils per bay (including recalled slots)
    // using the same cleared-floor cap and free-bay assignment as slim().
    const trips=[];
    if(m.rewards174)for(const [i,slot] of (D0.under?.slots||[]).entries()){
      if(!Array.isArray(slot?.res?.loot))continue;
      const {list}=PCP.ugDrops499(slot,drops499);
      if(list.length)trips.push([snapshot?.under?.slots?.[i]?.bay??slot.bay??i,list]);
    }
    pageSave.reward174={loaded:!!m.rewards174,trips,opened:D0.under?.opened||[],fossil:D0.fossilN??0,
      eggs:(D0.tower?.eggs||[]).map(({w,f})=>({w,f})),paid:snapshot.tower?.paid,best:D0.tower?.best?{week:D0.tower.best.week,floor:D0.tower.best.floor}:null,
      trades:[D0.tradeOut,...(Array.isArray(D0.worldOuts)?D0.worldOuts:[]),D0.tradeIn,...D0.mktOut||[]].filter(x=>x?.mon?.shiny).map(x=>[x.mon.id,x.mon.reg])};
    pageSave.towerRecord=Math.max(D0.tower?.top||0,D0.tower?.best?.floor||0);
    let delta;
    if((m.quiet110||m.delta174)&&m.patch123){
      const last=quietBase123,mons=snapshot.mons;
      const owner=snapshot.seed;
      quietBase123={id:m.id,owner,mons,...(blocks639?{dex:dexJSON175,signature,calcSignature}:{})};
      if(last&&m.ack123===last.id&&PCP.sameSaveOwner702(owner,last.owner)&&mons.length===last.mons.length){
        const changes=[];
        if(last.mons!==mons){
          if(patch639?.prev===last.mons&&patch639.next===mons){
            for(const i of patch639.indices)if(mons[i]!==last.mons[i])changes.push([i,mons[i]]);
          }else for(let i=0;i<mons.length;i++)if(mons[i]!==last.mons[i])changes.push([i,mons[i]]);
        }
        if(changes.length<mons.length/2){
          delta={ref:last.id,changes};snapshot={...snapshot,mons:undefined};
          const d=dexJSON175;
          if(blocks639&&d&&d===last.dex&&d.text.length>=512&&snapshot.dexShiny===d.dexShiny&&
             snapshot.dexCaught===d.dexCaught&&snapshot.dexLost===d.dexLost&&
             snapshot.dexHere===d.dexHere&&snapshot.dexNormal===d.dexNormal){
            delta.dex639=true;
            delete snapshot.dexShiny;delete snapshot.dexCaught;delete snapshot.dexLost;
            delete snapshot.dexHere;delete snapshot.dexNormal;
            signature=keyDelta639(signature,last.signature,d.text);
            calcSignature=keyDelta639(calcSignature,last.calcSignature,d.text);
          }
        }
      }
    }
    const canRefer=m.ref566&&m.ack123&&sameOwner702&&m.patch123!==false;
    const lvReuse=!!(canRefer&&lv&&m.ack123===lastLvAck566&&lv===lastLvVal566);
    const wildReuse=!!(canRefer&&wild&&m.ack123===lastWildAck566&&wild===lastWildVal566);
    readId721=m.id;
    lastLvAck566=lv?m.id:0;lastLvVal566=lv||null;
    lastWildAck566=wild?m.id:0;lastWildVal566=wild||null;
    self.postMessage({type:'result',id:m.id,why:m.why,save:pageSave,snapshot,...(delta?{delta}:{}),signature,calcSignature,...(wildReuse?{wildRef:m.ack123}:{wild}),...(lvReuse?{lvRef:m.ack123}:{lv}),observation,pace,...(m.quiet110?{quiet110:true}:{})});
  }catch(error){self.postMessage({type:'error',id:m.id,message:String(error&&error.message||error)})}
};

return self.onmessage;
}
if(typeof importScripts==='function')pcpCreateSaveProcessor(self);
else self.__pcpCreateSaveProcessor=pcpCreateSaveProcessor;
