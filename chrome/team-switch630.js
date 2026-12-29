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
  // subsequence of target positions can stay put. With only six slots we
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
    for(let pass=0;pass<2;pass++)for(let from=0;from<n;from++){
      const k=order[from];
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
  // Retain a subsequence equal to the longest target prefix. A selected
  // friend may have disappeared from the offers, so never release it to sort.
  function planEventOps(current,target,members,rule,{daily=false,legalCandy,legalZone}={}){
    if(target.length>current.length||new Set(target).size!==target.length)throw Error('队伍格数或成员重复异常');
    const borrowed=u=>u.startsWith('f:')||members?.get(u)?.borrowed;
    // Zone editors insert a moved card. Keep every wanted member (including
    // a loan between owned slots), replace outgoing cards in place and then
    // fix order. Clearing the tail can otherwise loop around a retained loan.
    if(legalZone&&!daily&&current.length===6&&target.length===6){
      const active=current.filter(Boolean),present=new Set(active);
      const canUse=ids=>ids.every(u=>members.has(u))&&ids.filter(borrowed).length<=1&&legalZone(ids.map(u=>members.get(u)));
      if(active.length===present.size&&canUse(target)){
        const missing=target.filter(u=>!present.has(u));
        if(!missing.length)return insertion677(current,target);
        // The incoming guest was just verified in the native lending tab.
        // Replace at its final slot when legal, or directly swap out an
        // outgoing loan so we never flip back and forth across tabs.
        if(active.length===target.length&&missing.length>1){
          const guest=missing.find(borrowed),index=target.indexOf(guest);
          if(guest){
            const trySlot=i=>{
              if(i<0||target.includes(current[i]))return null;
              const expected=current.slice();expected[i]=guest;
              return canUse(expected)?[{type:'replace',uid:guest,to:i,expected}]:null;
            };
            const direct=trySlot(index);
            if(direct)return direct;
            const outLoan=current.findIndex(u=>u&&borrowed(u)&&!target.includes(u));
            const swapLoan=trySlot(outLoan);
            if(swapLoan)return swapLoan;
          }
        }
        const free=current.map((_,i)=>i).filter(i=>current[i]&&!target.includes(current[i]));
        // If the roster is short, append before replacing anyone. An empty
        // slot in the middle can be an away placeholder, not a movable card.
        const to=current.findIndex(u=>!u);
        if(to>=0){
          for(const uid of missing)if(canUse([...active,uid]))return [{type:'add',uid,to}];
        }
        // Pairing missing members (already in target order) to free slots in
        // slot order keeps all incoming members strictly ordered, minimizing
        // follow-up moves when a retained member is shifted (e.g. a loan).
        if(free.length===missing.length){
          for(let k=0;k<missing.length;k++){
            const uid=missing[k],i=free[k];
            const expected=current.slice();expected[i]=uid;
            if(canUse(expected.filter(Boolean)))return [{type:'replace',uid,to:i,expected}];
          }
        }
        for(const direct of [true,false])for(const uid of missing)for(const i of free){
          if((uid===target[i])!==direct)continue;
          const expected=current.slice();expected[i]=uid;
          if(canUse(expected.filter(Boolean)))return [{type:'replace',uid,to:i,expected}];
        }
      }
    }
    // A full picker accepts a direct drag onto an occupied slot. Leave
    // the other five members in place, and never release a loan to do it.
    if(current.length===target.length&&current.every(Boolean)&&new Set(current).size===current.length){
      const to=target.findIndex((uid,i)=>uid!==current[i]);
      if(to>=0&&target[to]&&!borrowed(current[to])&&!borrowed(target[to])&&
         target.every((uid,i)=>i===to||current[i]===uid))
        return [{type:'replace',uid:target[to],to}];
      // A candy lineup is ordered. With a full owned six, seat missing
      // members in legal slots before moving anyone already in the winner.
      if(legalCandy&&to>=0&&current.length===6&&
         [...current,...target].every(u=>u&&members?.has(u)&&!borrowed(u))){
        const missing=target.filter(u=>!current.includes(u));
        if(!missing.length){
          // The native editor inserts a dragged member, shifting the rest.
          const expected=current.slice(),uid=target[to];
          expected.splice(current.indexOf(uid),1);expected.splice(to,0,uid);
          return [{type:'move',uid,to,expected}];
        }
        const free=current.map((_,i)=>i).filter(i=>!target.includes(current[i]));
        for(const direct of [true,false])for(const uid of missing)for(const i of free){
          if((uid===target[i])!==direct)continue;
          const expected=current.slice();expected[i]=uid;
          if(legalCandy(expected.map(u=>members.get(u))))return [{type:'replace',uid,to:i,expected}];
        }
      }
    }
    const keep=new Set();
    for(const uid of current){
      if(uid&&uid===target[keep.size])keep.add(uid);
    }
    const ops=[];
    for(let i=current.length-1;i>=0;i--){
      const uid=current[i];
      if(uid&&!keep.has(uid)&&!(borrowed(uid)&&target.includes(uid)))ops.push({type:'remove',uid,to:i});
    }
    if(ops.length)return ops;
    for(const [i,uid] of target.entries()){
      if(!current.includes(uid)){
        const to=daily?i:current.findIndex(u=>!u);
        return [{type:'add',uid,to}];
      }
    }
    const to=target.findIndex((u,i)=>u!==current[i]);
    return to<0?[]:[{type:'move',uid:target[to],to}];
  }

  async function runEvent({picker,read,slots,target,members,rule,daily,legalCandy,legalZone,check,locate,drag,settle,progress}){
    const size=read().length,seen=new Map();
    let dragOnly=false,since=performance.now();
    for(let step=0;step<5*size+2;step++){
      check();
      const before=read(),sig=JSON.stringify(before);
      if(before.length!==size)throw Error('编队窗口已变化');
      const [op]=planEventOps(before,target,members,rule,{daily,legalCandy,legalZone});
      if(!op)return;
      if((seen.get(sig)||0)>=2)throw Error('第 '+(op.to+1)+' 格未能调整，请检查筛选和占用');
      seen.set(sig,(seen.get(sig)||0)+1);
      const {type,uid,to}=op;
      progress(op);
      const cell=type==='add'||type==='replace'?await locate(uid):slots()[before.indexOf(uid)];
      check();
      const changed=()=>JSON.stringify(read())!==sig;
      if(changed())throw Error('队伍发生变化，请重新配队');
      if(!ready(cell,uid))throw Error('找不到可上场的队员，请检查筛选、占用和组队限制');
      // A bare legacy grid has no native append control for an empty
      // placeholder. Seat directly there, then use its drag protocol.
      if(type==='add'&&slots()[to]?.matches('.evt-gone')&&!picker.querySelector('#evt-foot')&&
         !before.some(Boolean)&&cell.closest('#evt-pc'))dragOnly=true;
      if(type!=='move'&&type!=='replace'&&!dragOnly){
        if(!tapEl(cell,check))throw Error('队员状态已变化，请点继续换队');
        check();
        if(!changed()&&!await waitSlots(picker,changed,60))dragOnly=true;
      }
      if(!changed()){
        check();
        if(!ready(cell,uid))continue;
        await drag(cell,to,step,changed,type);
      }
      if(settle)await settle();
      // Give inputs, cancellation, paint and save receipts a turn on slow
      // devices. Check the entire expected lineup again after yielding.
      if(legalZone&&performance.now()-since>=14&&changed()&&
         read().some((uid,i)=>uid!==target[i])){
        await new Promise(r=>setTimeout(r,0));
        since=performance.now();
      }
      check();
      // Never continue after an unrelated external edit; allow legitimate
      // native in-place replacement (occupied drag target or species/Mega cap).
      if(changed()){
        const after=read();
        if(type==='replace'||op.expected){
          const expected=op.expected||target;
          if(after.length!==expected.length||after.some((id,i)=>id!==expected[i]))
            throw Error('队伍在换队途中变了，请点继续换队');
          if(!op.expected)return;
          continue;
        }
        const beforeList=before.filter(Boolean),beforeSet=new Set(beforeList);
        const actual=after.filter(Boolean);
        const bad=type==='remove'
          ?(actual.includes(uid)||actual.length!==beforeList.length-1||actual.some(u=>!beforeSet.has(u)))
          :type==='add'
            ?(!actual.includes(uid)||actual.some(u=>u!==uid&&!beforeSet.has(u))||actual.length<beforeList.length||actual.length>beforeList.length+1)
            :(actual.length!==beforeList.length||actual.some(u=>!beforeSet.has(u)));
        if(bad)throw Error('队伍在换队途中变了，请点继续换队');
      }
    }
    throw Error('编队仍有变化，请继续换队');
  }
  // Each main-party drag is planned against the freshly rendered slots.
  // Prefer replacing the conflicting outgoing form directly. Only remove
  // a member first if no single legal swap can resolve a multi-form conflict.
  function storyMove(current,wanted,by,PCC){
    const present=current.filter(Boolean),keep=new Set(wanted);
    const legal=list=>PCC.teamLegal(list.filter(Boolean).map(uid=>by.get(uid)),PCC.BOSSRULE.plain);
    if(present.some(u=>!by.has(u)))throw Error('队伍成员已变化，请重新计算');
    const missing=wanted.filter(u=>!present.includes(u));
    const outgoing=current.map((u,i)=>u&&!keep.has(u)?i:-1).filter(i=>i>=0);
    for(const uid of missing){
      const at=wanted.indexOf(uid),empty=current.indexOf(null);
      const choices=[...outgoing];
      if(empty>=0)choices.push(empty);
      if(choices.includes(at))choices.unshift(at);
      for(const to of choices){
        const next=current.slice();next[to]=uid;
        if(legal(next))return {uid,to};
      }
    }
    if(outgoing.length&&present.length>1){
      const i=outgoing.find(i=>missing.some(u=>!legal([current[i],u])))??outgoing.at(-1);
      return {uid:current[i],remove:true};
    }
    if(missing.length)throw Error('没有可用位置，请核对队伍限制');
    const to=wanted.findIndex((u,i)=>current[i]!==u);
    return to<0?null:{uid:wanted[to],to};
  }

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
        const move=storyMove(current,wanted,by,PCC);
        if(!move)break;
        if((seen.get(sig)||0)>=3)throw Error('队伍没有响应，请检查筛选及上场限制');
        seen.set(sig,(seen.get(sig)||0)+1);
        const {uid,to,remove}=move,from=current.indexOf(uid),i=wanted.indexOf(uid);
        const label=names?.[i]||'#'+by.get(uid).i;
        sayProg(remove?'正在移出冲突成员':'正在安排 '+label+' 到第 '+(to+1)+' 位');
        const cell=from>=0?slots()[from]:await setTeamFindCell(uid,ids[i],label,null,check);
        check();
        if(signature()!==sig)continue;
        if(!cell||cell.classList.contains('away')||cell.classList.contains('ug-out'))throw Error('无法选入 '+label+'，请检查占用或地区限制');
        if(!cell.isConnected||cell.dataset.uid!==uid)continue;
        const dst=remove?document.querySelector('#screen-team.active #pc-grid'):slots()[to];
        if(!dst)throw Error('目标位置已变化');
        onChange();
        await setTeamDrag(cell,dst,check,undefined,()=>signature()!==sig);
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
