// Native pointer transactions. The game alone owns the roster and its save.
(()=>{
  'use strict';
  const busy='.evt-lock,.ug-out,[data-out],.evt-gone,.away';
  let pointer=200;
  const ready=(el,uid)=>!!uid&&el?.isConnected&&el.dataset.uid===uid&&!el.matches(busy);
  const center=r=>[r.left+r.width/2,r.top+r.height/2];
  function gesture(el,start,end,check,valid){
    const pointerId=++pointer;
    const send=(target,type,[clientX,clientY],buttons)=>target.dispatchEvent(new PointerEvent(type,{
      bubbles:true,cancelable:true,pointerId,pointerType:'mouse',isPrimary:true,button:0,buttons,clientX,clientY
    }));
    check?.();
    if(!valid())return false;
    let pending=true;
    try{
      send(el,'pointerdown',start,1);
      if(end)send(document,'pointermove',end,1);
      check?.();
      if(!valid())return false;
      pending=false;
      send(document,'pointerup',end||start,0);
      return true;
    }finally{
      // Native cancel is a drop, even if no movement has occurred yet.
      if(pending){
        send(document,'pointermove',[-10000,-10000],1);
        send(document,'pointercancel',[-10000,-10000],0);
      }
    }
  }
  function tapEl(el,check){
    const uid=el?.dataset.uid;
    if(!ready(el,uid))return false;
    let r=el.getBoundingClientRect();
    if((!r.width||!r.height||r.top<0||r.bottom>innerHeight)&&typeof el.scrollIntoView==='function'){
      el.scrollIntoView({block:'nearest'});
      r=el.getBoundingClientRect();
    }
    if(!r.width||!r.height)return false;
    return ready(el,uid)&&gesture(el,center(r),null,check,()=>ready(el,uid));
  }
  function waitSlots(root,read,ms=260){
    const now=read();
    if(now)return Promise.resolve(now);
    return new Promise((resolve,reject)=>{
      const observer=new MutationObserver(()=>probe(false));
      const timer=setTimeout(()=>probe(true),ms);
      function probe(last){
        try{
          const result=read();
          if(!last&&!result)return;
          resolve(result);
        }catch(err){reject(err)}
        clearTimeout(timer);observer.disconnect();
      }
      observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['class','data-uid','data-out','hidden']});
      probe(false);
    });
  }
  async function dragEl(src,dst,{check,receipt,root,swallow}={}){
    const uid=src?.dataset.uid;
    const valid=()=>ready(src,uid)&&dst?.isConnected;
    if(!valid())return false;
    const i=dst.closest('#team-slots')?[...document.querySelectorAll('#team-slots > .slot')].indexOf(dst):-1;
    const rect=()=>{
      const mini=i>=0?document.querySelector('#team-mini.show')?.children[i]?.getBoundingClientRect():null;
      return mini?.width&&mini.height?mini:dst.getBoundingClientRect();
    };
    let a=src.getBoundingClientRect(),b=rect();
    if(!a.width||!a.height||!b.width||!b.height){
      try{src.scrollIntoView({block:'nearest'});dst.scrollIntoView({block:'nearest'})}catch(err){swallow?.(err)}
      await new Promise(r=>setTimeout(r,0));
      a=src.getBoundingClientRect();b=rect();
      if(!a.width||!a.height||!b.width||!b.height)return false;
    }
    const start=center(a),end=center(b);
    // Ae compares release with pointerdown, not the longest intermediate move.
    if(Math.hypot(start[0]-end[0],start[1]-end[1])<32)start[0]=end[0]-32;
    if(!gesture(src,start,end,check,valid))return false;
    if(!receipt)return true;
    const accepted=await waitSlots(root||dst.parentElement||document,receipt);
    check?.();
    return !!accepted;
  }

  async function findCell({host,grid,input,uid,id,name,base,check,large=false}){
    if(!grid?.isConnected||grid.hidden)return null;
    const selector='.pc-cell[data-uid="'+CSS.escape(String(uid))+'"]';
    const find=()=>{
      check?.();
      const tile=grid.querySelector(selector);
      if(tile?.matches(busy))throw Error('队员已被占用或锁定，请重新配队');
      return tile?.isConnected&&tile.getClientRects().length?tile:null;
    };
    let hit=find();
    if(hit)return hit;
    const prefix=grid.id==='pc-grid'?'#pc':'#evt';
    const active=prefix+'-active:not([hidden]) ';
    const all=host.querySelector(active+'[data-clear="all"]');
    let cleared=false;
    if(all){all.click();cleared=true}
    else for(const chip of host.querySelectorAll(active+'[data-clear]:not([data-clear="q"])')){
      check?.();if(chip.isConnected){chip.click();cleared=true}
    }
    check?.();const shinyBtn=host.querySelector(prefix+'-shiny.on');
    if(shinyBtn){shinyBtn.click();cleared=true}
    if(prefix==='#pc'){check?.();const favBtn=host.querySelector('#pc-fav.on');if(favBtn){favBtn.click();cleared=true}}
    if(cleared){hit=find();if(hit)return hit}
    const dialog=host.querySelector('.evt-pick');
    const scroller=()=>{
      if(grid.scrollHeight>grid.clientHeight+2)return grid;
      if(dialog&&dialog.scrollHeight>dialog.clientHeight+2)return dialog;
      if(host&&host!==grid&&host.scrollHeight>host.clientHeight+2)return host;
      const root=document.scrollingElement;
      if(prefix==='#pc'&&root&&root.scrollHeight>innerHeight+2)return root;
      return grid;
    };
    const scroll=(box,y)=>{
      check?.();
      const root=box===document.scrollingElement;
      const cur=root?scrollY:box.scrollTop;
      if(cur!==y){
        if(root){scrollTo(0,y);dispatchEvent(new Event('scroll'))}
        else{box.scrollTop=y;box.dispatchEvent(new Event('scroll'))}
      }
      return find();
    };
    const scan=async limit=>{
      const box=scroller();
      if(dialog&&box!==dialog&&dialog.scrollTop)dialog.scrollTop=0;
      const root=box===document.scrollingElement;
      const moved=(root?scrollY:box.scrollTop)!==0;
      let tile=scroll(box,0)||(moved&&await waitSlots(grid,find,70));
      if(tile)return tile;
      const height=(root?innerHeight:box.clientHeight)||160,step=Math.max(1,Math.floor(height*.8));
      const max=box.scrollHeight-height;
      for(let n=1;max>0&&n<=limit&&grid.isConnected;n++){
        const y=Math.min(max,n*step);
        tile=scroll(box,y)||await waitSlots(grid,find,70);
        if(tile||y===max)return tile;
      }
      return scroll(box,0);
    };
    // Native friend grids render every offer. A missing guest cannot be
    // found by paging through the player's box. Allow one delayed redraw.
    if(grid.id==='evt-lend'&&grid.querySelector('.evt-lend-grid,.pg-empty')&&!input?.value)
      return waitSlots(grid,find,120);
    // Prefer the native indexed filter for a large event PC, including later
    // steps where a previous search already narrowed grid.scrollHeight.
    const canFilter=grid.id==='evt-pc'&&+id>0&&input?.isConnected;
    const largePc=canFilter&&(large||grid.scrollHeight>2*grid.clientHeight&&grid.clientHeight>0);
    if(!largePc&&!(canFilter&&input.value)){
      hit=await scan(3);
      if(hit)return hit;
    }
    const number=+id>999&&base?await base(id)||id:id;
    // An empty query after a failed exact search used to walk the entire
    // virtual grid. A visible sibling of the same species is not this UID.
    const byDex=largePc&&Number.isInteger(+number)&&+number>0&&+number<=999;
    for(const value of new Set((byDex?[number,name]:[number,name,'']).filter(x=>x!=null&&(!byDex||x!=='')).map(String))){
      check?.();
      if(!grid.isConnected||!input?.isConnected)return null;
      if(input.value!==value){
        input.value=value;
        input.dispatchEvent(new Event('input',{bubbles:true}));
        hit=find()||scroll(scroller(),0)||await waitSlots(grid,find,prefix==='#pc'?900:220);
        if(hit)return hit;
      }else{
        hit=find();
        if(hit)return hit;
      }
      if(!input.isConnected||input.value!==value)return null;
      if(byDex&&grid.scrollHeight<=grid.clientHeight+2)continue;
      hit=await scan(128);
      if(hit)return hit;
    }
    return null;
  }

  function synced(saved,slots,members,picker,source,compare){
    if(compare(saved,slots,members))return true;
    if(!Array.isArray(saved)||!picker)return false;
    const away=new Set();
    const mark=m=>{if(m!=null)away.add(String(m.uid??m.u??m))};
    for(const row of source?.under?.slots||[])for(const m of row?.mons||[])mark(m);
    for(const row of source?.pension?.mons||[])mark(row?.mon);
    mark(source?.tradeOut?.mon??source?.tradeOut);
    for(const row of source?.worldOuts||[])mark(row?.mon);
    let gaps=picker.querySelectorAll('#evt-team > .slot.empty.evt-gone').length;
    const ids=saved.map(String);
    gaps=Math.max(0,gaps-ids.filter(u=>!slots.includes(u)&&away.has(u)).length);
    const remaining=ids.filter(u=>{
      if(slots.includes(u)||u.startsWith('f:'))return true;
      if(away.has(u))return false;
      if(members.has(u)&&gaps){gaps--;return false}
      return true;
    });
    return compare(remaining,slots,members);
  }

  // One native drag removes and inserts a slot. A longest increasing
  // subsequence of target positions can stay put. With at most ten slots we
  // can check each single insertion without searching whole team histories.
  function insertion677(current,target){
    const n=current.length,order=current.map(u=>target.indexOf(u));
    const length=seq=>{
      const tails=[];
      for(const i of seq){
        let j=0;
        while(j<tails.length&&tails[j]<i)j++;
        tails[j]=i;
      }
      return tails.length;
    };
    const kept=length(order);
    if(kept===n)return [];
    for(let pass=0;pass<2;pass++)for(let k=0;k<n;k++){
      const from=order.indexOf(k);
      if(!pass&&from===k)continue;
      for(let to=pass?0:k;to<(pass?n:k+1);to++){
        if(to===from||pass&&to===k)continue;
        const trial=order.slice();
        trial.splice(from,1);trial.splice(to,0,k);
        if(length(trial)>kept){
          return [{type:'move',uid:current[from],to,expected:trial.map(i=>target[i])}];
        }
      }
    }
    throw Error('出战顺序无法核对，请重新选队');
  }
  // An outgoing card (or an empty slot) may become any missing member.
  // Match those slots and the retained cards together, in order. This avoids
  // placing a new member where it would immediately need another drag.
  function alignReplacements(current,target,present,wanted){
    const n=target.length;
    const match=(i,j)=>current[i]===target[j]||!wanted.has(current[i])&&!present.has(target[j]);
    const length=Array.from({length:n+1},()=>new Uint8Array(n+1));
    for(let i=n-1;i>=0;i--)for(let j=n-1;j>=0;j--)
      length[i][j]=match(i,j)?1+length[i+1][j+1]:Math.max(length[i+1][j],length[i][j+1]);
    const plan=new Map(),free=[],extra=[];
    for(let i=0,j=0;i<n||j<n;){
      if(i<n&&j<n&&match(i,j)){
        if(!wanted.has(current[i]))plan.set(i,target[j]);
        i++;j++;
      }else if(j===n||i<n&&length[i+1][j]>=length[i][j+1]){
        if(!wanted.has(current[i]))free.push(i);
        i++;
      }else{
        if(!present.has(target[j]))extra.push(target[j]);
        j++;
      }
    }
    free.forEach((i,k)=>plan.set(i,extra[k]));
    return plan;
  }

  // The adventure party swaps two slots. EventTeam instead shifts all the
  // intervening cards by one. Both use the same ownership and replacement checks.
  // Only the first proven step is dispatched. The next one uses actual slots.
  function planEventOps(current,target,members,rule,{daily=false,legalTeam,swap=false}={}){
    if(target.length>current.length||new Set(target).size!==target.length)throw Error('队伍格数或成员重复异常');
    if(current.every((u,i)=>u===(target[i]||'')))return [];
    const borrowed=u=>u.startsWith('f:')||members?.get(u)?.borrowed;
    const active=current.filter(Boolean),present=new Set(active),wanted=new Set(target);
    const canUse=ids=>ids.every(u=>members.has(u))&&(daily||ids.filter(borrowed).length<=1)&&legalTeam(ids.map(u=>members.get(u)));
    if(active.length!==present.size||!target.every(Boolean)||legalTeam&&!canUse(target))throw Error('队员或上场条件已变化');
    const missing=target.filter(u=>!present.has(u));
    const gap=current.indexOf(''),free=current.map((_,i)=>i).filter(i=>current[i]&&!wanted.has(current[i]));
    if(!missing.length&&!free.length){
      if(swap){
        const to=target.findIndex((uid,i)=>current[i]!==uid);
        if(to<0)return [];
        const uid=target[to],from=current.indexOf(uid),expected=current.slice();
        [expected[from],expected[to]]=[expected[to],expected[from]];
        return [{type:'move',uid,to,expected}];
      }
      const ops=insertion677(active,target);
      if(ops.length)while(ops[0].expected.length<current.length)ops[0].expected.push('');
      return ops;
    }
    if(legalTeam&&missing.length){
      const replace=(uid,to)=>{
        if(daily){
          // Native split raids reserve the last card on a full side at
          // pointermove, regardless of which card the pointer is over.
          const loan=!!borrowed(uid);
          const side=active.filter(u=>!!borrowed(u)===loan);
          if(!!borrowed(current[to])!==loan||
             side.length>=(loan?4:2)&&current[to]!==side.at(-1))return;
        }
        const expected=current.slice();expected[to]=uid;
        if(canUse(expected.filter(Boolean)))return [{type:'replace',uid,to,expected}];
      };
      // A verified guest is already visible. Use it first if it can go
      // straight to its final slot, avoiding a round trip through the PC.
      if(gap<0&&missing.length>1){
        const guest=missing.find(borrowed),to=target.indexOf(guest);
        if(guest){
          const direct=free.includes(to)&&replace(guest,to);
          if(direct)return direct;
          const outLoan=free.find(i=>borrowed(current[i]));
          const swap=outLoan!=null&&replace(guest,outLoan);
          if(swap)return swap;
        }
      }
      if(!daily&&current.length===target.length){
        const aligned=swap||missing.length===1||!active.some(u=>wanted.has(u))
          ?null:alignReplacements(current,target,present,wanted);
        const pick=i=>{
          if(missing.length===1)return missing[0];
          if(aligned)return aligned.get(i);
          // Close the current chain of swaps without joining unrelated cycles.
          if(swap)while(present.has(target[i]))i=current.indexOf(target[i]);
          return target[i];
        };
        const append=uid=>{
          const next={type:'add',uid,to:gap};
          if(gap===active.length){next.expected=current.slice();next.expected[gap]=uid}
          return [next];
        };
        // Native taps append at the first gap. Never drag onto an away placeholder.
        if(gap>=0){
          const uid=pick(gap);
          if(uid&&canUse([...active,uid]))return append(uid);
        }
        for(const i of free){
          const op=replace(pick(i),i);
          if(op)return op;
        }
        if(gap>=0)for(const uid of missing)if(canUse([...active,uid]))return append(uid);
      }
      // Form restrictions can prevent an otherwise optimal assignment.
      for(const direct of [true,false])for(const uid of missing)for(const i of free){
        if((uid===target[i])!==direct)continue;
        const op=replace(uid,i);
        if(op)return op;
      }
      // Two outgoing forms can both block the same newcomer. Clear only
      // the blocker, never a retained member. Split raids own two sublists.
      if(!daily&&current.length===target.length){
        const i=free.find(i=>missing.some(uid=>!canUse([current[i],uid])));
        if(i==null)throw Error('没有可安全替换的位置，请核对队伍');
        return [{type:'remove',uid:current[i],to:i}];
      }
    }
    // A split raid may request fewer than six allies. Only remove surplus
    // members. Keep all wanted cards, even when their order still differs.
    if(!legalTeam&&current.length===target.length&&current.every(Boolean)&&free.length===1){
      const to=free[0],uid=target[to];
      if(!borrowed(current[to])&&!borrowed(uid)&&target.every((u,i)=>i===to||current[i]===u))
        return [{type:'replace',uid,to}];
    }
    if(free.length){
      const to=free.at(-1);
      return [{type:'remove',uid:current[to],to}];
    }
    const uid=missing[0];
    if(gap<0||!uid)throw Error('没有可安全替换的位置，请核对队伍');
    return [{type:'add',uid,to:daily?target.indexOf(uid):gap}];
  }

  async function runEvent({picker,read,slots,target,members,rule,daily,legalTeam,check,locate,drag,settle,progress}){
    const size=read().length,seen=new Map();
    let dragOnly=false,since=performance.now();
    for(let step=0;step<5*size+2;step++){
      check();
      const before=read(),sig=JSON.stringify(before);
      if(before.length!==size)throw Error('编队窗口已变化');
      const [op]=planEventOps(before,target,members,rule,{daily,legalTeam});
      if(!op)return;
      if((seen.get(sig)||0)>=2)throw Error('第 '+(op.to+1)+' 格未能调整，请检查筛选和占用');
      seen.set(sig,(seen.get(sig)||0)+1);
      const {type,uid,to}=op;
      progress(op);
      const cell=type==='add'||type==='replace'?await locate(uid):slots()[before.indexOf(uid)];
      check();
      const different=row=>row.length!==size||row.some((uid,i)=>uid!==before[i]);
      const changed=()=>different(read());
      if(changed())throw Error('队伍发生变化，请重新配队');
      if(!ready(cell,uid))throw Error('找不到可上场的队员，请检查筛选、占用和组队限制');
      // A bare legacy grid has no native append control for an empty
      // placeholder. Seat directly there, then use its drag protocol.
      if(type==='add'&&slots()[to]?.matches('.evt-gone')&&!picker.querySelector('#evt-foot')&&
         !before.some(Boolean)&&cell.closest('#evt-pc'))dragOnly=true;
      let tapped=false;
      if(type!=='move'&&type!=='replace'&&!dragOnly){
        if(!tapEl(cell,check))throw Error('队员状态已变化，请点继续换队');
        check();
        tapped=changed()||await waitSlots(picker,changed,60)||changed();
        if(!tapped)dragOnly=true;
      }
      if(!tapped){
        check();
        if(!ready(cell,uid))continue;
        await drag(cell,to,step,changed,type);
      }
      if(settle)await settle();
      // Give inputs, cancellation, paint and save receipts a turn on slow
      // devices. Check the entire expected lineup again after yielding.
      let after=read();
      const matchesTarget=row=>row.length===size&&row.every((uid,i)=>uid===(target[i]||''));
      if(legalTeam&&performance.now()-since>=14&&different(after)&&!matchesTarget(after)){
        if(globalThis.scheduler?.yield)await globalThis.scheduler.yield();
        else await new Promise(r=>setTimeout(r,0));
        since=performance.now();
        after=read();
      }
      check();
      // Never continue after an unrelated external edit; allow legitimate
      // native in-place replacement (occupied drag target or species/Mega cap).
      if(different(after)){
        if(type==='replace'||op.expected){
          const expected=op.expected||target;
          if(after.length!==expected.length||after.some((id,i)=>id!==expected[i]))
            throw Error('队伍在换队途中变了，请点继续换队');
          if(matchesTarget(after))return;
          continue;
        }
        const beforeList=before.filter(Boolean);
        const actual=after.filter(Boolean);
        // Removal compacts slots. An append may be placed before the
        // guests in a split raid. Neither permits reordering retained cards.
        const kept=type==='remove'?beforeList.filter(u=>u!==uid):beforeList;
        const rest=type==='remove'?actual:actual.filter(u=>u!==uid);
        if(type==='add'&&actual.length!==rest.length+1||rest.length!==kept.length||
            rest.some((u,i)=>u!==kept[i]))
          throw Error('队伍在换队途中变了，请点继续换队');
      }
    }
    throw Error('编队仍有变化，请继续换队');
  }
  // Adventure has its own gesture targets and save receipt. Trailing vacancies are null.
  async function runMainParty({wanted,by,PCC,ids,names,sayProg,check,slots,signature,same,setTeamReadSlots,
    readFullSaveForTeam,offerSave,sleep,setTeamFindCell,setTeamDrag,onChange}){
      const seen=new Map();
      for(let step=0;step<30;step++){
        check();
        const current=setTeamReadSlots(),sig=JSON.stringify(current);
        if(!current.length||current.length<wanted.length&&current.every(Boolean)){await sleep(25);continue}
        if(same(current.filter(Boolean))){
          if(same(readFullSaveForTeam()?.team||[]))return {ok:true,msg:'已核对 '+wanted.length+' 只主线队员及出战顺序'};
          offerSave('set-team',true);
          for(let k=0;k<=80;k++){
            if(k)await sleep(25);check();
            if(signature()!==sig)break;
            if(same(readFullSaveForTeam()?.team||[]))return {ok:true,msg:'已核对 '+wanted.length+' 只主线队员及出战顺序'};
          }
          if(signature()===sig)return {ok:false,msg:'界面顺序正确，游戏存档尚未确认'};
          continue;
        }
        if(current.some(u=>u&&!by.has(u)))throw Error('队伍成员已变化，请重新计算');
        const rule=PCC.BOSSRULE.plain;
        const [move]=planEventOps(current.map(u=>u||''),wanted,by,rule,{swap:true,legalTeam:list=>PCC.teamLegal(list,rule)});
        if(!move)break;
        if((seen.get(sig)||0)>=3)throw Error('队伍没有响应，请检查筛选及上场限制');
        seen.set(sig,(seen.get(sig)||0)+1);
        const {uid,to}=move,remove=move.type==='remove',from=current.indexOf(uid),i=wanted.indexOf(uid);
        const label=names?.[i]||'#'+by.get(uid).i;
        sayProg(remove?'正在移出冲突成员':'正在安排 '+label+' 到第 '+(to+1)+' 位');
        const cell=from>=0?slots()[from]:await setTeamFindCell(uid,ids[i],label,null,check);
        check();
        if(signature()!==sig)continue;
        if(!cell||cell.classList.contains('away')||cell.classList.contains('ug-out'))throw Error('无法选入 '+label+'，请检查占用或地区限制');
        if(!cell.isConnected||cell.dataset.uid!==uid)continue;
        // Native reorder animations keep the old coordinates for the next
        // pointer event. Finish only the moving party slots before measuring.
        for(const slot of slots())for(const motion of slot.getAnimations?.()||[]){
          if(motion.playState!=='running'||!motion.effect?.getKeyframes().some(k=>k.transform))continue;
          if(Number.isFinite(motion.effect.getComputedTiming().endTime))motion.finish();
        }
        const dst=remove?document.querySelector('#screen-team.active #pc-grid'):slots()[to];
        if(!dst)throw Error('目标位置已变化');
        onChange();
        await setTeamDrag(cell,dst,check,undefined,()=>signature()!==sig);
        check();
        if(move.expected&&signature()!==sig){
          const actual=setTeamReadSlots();
          if(actual.length!==move.expected.length||actual.some((u,i)=>(u||'')!==move.expected[i]))
            throw Error('主队在换队途中变了，请核对顺序');
        }
      }
      throw Error('未能确认最终顺序，请核对队伍');
  }
  // Summarize only slots covered by the plan. A two-member offline proposal
  // must not suggest dropping the four guest slots from a daily raid.
  function describe640(current,target,name,detail=false){
    if(!Array.isArray(current)||!Array.isArray(target)||!target.length||current.length<target.length)return '';
    const before=current.slice(0,target.length).map(u=>u==null?'':String(u));
    const after=target.map(u=>u==null?'':String(u));
    const held=before.filter(Boolean),owned=new Set(held);
    if(owned.size!==held.length||after.some(u=>!u)||new Set(after).size!==after.length)return '';
    const changed=[];
    after.forEach((u,i)=>{if(u!==before[i])changed.push(i)});
    if(!changed.length)return '';
    const slot=i=>'第 '+(i+1)+' 位';
    const change=i=>slot(i)+' · '+(before[i]?name(before[i])+' → ':'补上 ')+name(after[i]);
    if(changed.length===1)return (before[changed[0]]?'只换':'')+change(changed[0]);
    const order=after.every(u=>owned.has(u));
    const summary=order?'只调顺序 · 第 '+changed.map(i=>i+1).join('、')+' 位':
      changed.every(i=>!before[i])?'补齐 '+changed.length+' 位':'调整 '+changed.length+' 个位置';
    return detail?summary+'\n'+changed.map(change).join('\n'):summary;
  }
  globalThis.PCTeamSwitch630=Object.freeze({describe640,tapEl,dragEl,waitSlots,findCell,synced,planEventOps,runEvent,runMainParty});
})();
