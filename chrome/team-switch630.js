// Native pointer transactions. The game alone owns the roster and its save.
(()=>{
  'use strict';
  const busy='.evt-lock,.ug-out,[data-out],.evt-gone,.away';
  let pointer=200;
  // The native client delegates clicks. A team icon inside a battle control
  // starts a fight too, even if the icon itself has an editor attribute.
  const battle='#evt-go,[data-bb-go],[data-wb-atk],[data-mr-go],[data-mr-hb-go],[data-zone],[data-league],[data-cr-go],[data-raid-go],[data-f15-go]';
  const editors='[data-bb-team],[data-wb-pick],[data-lz-team],[data-mr-team],[data-lg-team],[data-cr-team],[data-raid-edit],[data-f15-edit]';
  function safeControl(el){
    return !!el?.isConnected&&!el.disabled&&!el.closest('[inert],[aria-disabled=true],'+battle)&&
      (!el.closest('.mp-go')||el.matches('.mp-go')&&el.matches(editors));
  }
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
  function waitSlots(root,read,ms=260,signal){
    if(signal?.aborted)return Promise.reject(Error('已停止自动换队'));
    const now=read();
    if(now)return Promise.resolve(now);
    return new Promise((resolve,reject)=>{
      const observer=new MutationObserver(()=>probe(false));
      const timer=setTimeout(()=>probe(true),ms);
      function done(){
        clearTimeout(timer);observer.disconnect();
        signal?.removeEventListener('abort',cancel);
      }
      function cancel(){done();reject(Error('已停止自动换队'))}
      signal?.addEventListener('abort',cancel,{once:true});
      function probe(last){
        try{
          const result=read();
          if(!last&&!result)return;
          resolve(result);
        }catch(err){reject(err)}
        done();
      }
      observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['class','data-uid','data-out','hidden']});
      probe(false);
    });
  }
  // EventTeam uses Web Animations after a drop, even when CSS transitions
  // are disabled. A moving slot can otherwise be measured at its old seat.
  function settleSlotMotion(slots){
    for(const slot of slots)for(const motion of slot?.getAnimations?.()||[]){
      if(motion.playState!=='running'||!motion.effect?.getKeyframes().some(k=>k.transform))continue;
      if(Number.isFinite(motion.effect.getComputedTiming().endTime))motion.finish();
    }
  }
  async function dragEl(src,dst,{check,receipt,root,swallow,signal}={}){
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
    const accepted=await waitSlots(root||dst.parentElement||document,receipt,undefined,signal);
    check?.();
    // false is reserved for a gesture we never sent. Once released, a
    // delayed or missing receipt cannot authorize another drop.
    if(!accepted)throw Error('游戏尚未确认换队，请核对队伍');
    return true;
  }

  async function findCell({host,grid,input,uid,id,name,base,check,large=false,signal}){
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
    const waitTile=ms=>waitSlots(grid,find,ms,signal);
    const scan=async limit=>{
      const box=scroller();
      if(dialog&&box!==dialog&&dialog.scrollTop)dialog.scrollTop=0;
      const root=box===document.scrollingElement;
      const moved=(root?scrollY:box.scrollTop)!==0;
      let tile=scroll(box,0)||(moved&&await waitTile(70));
      if(tile)return tile;
      const height=(root?innerHeight:box.clientHeight)||160,step=Math.max(1,Math.floor(height*.8));
      const max=box.scrollHeight-height;
      for(let n=1;max>0&&n<=limit&&grid.isConnected;n++){
        const y=Math.min(max,n*step);
        tile=scroll(box,y)||await waitTile(70);
        if(tile||y===max)return tile;
      }
      return scroll(box,0);
    };
    // Native friend grids render every offer. A missing guest cannot be
    // found by paging through the player's box. Allow one delayed redraw.
    if(grid.id==='evt-lend'&&grid.querySelector('.evt-lend-grid,.pg-empty')&&!input?.value)
      return waitTile(120);
    // Prefer the native indexed filter for a large event PC, including later
    // steps where a previous search already narrowed grid.scrollHeight.
    const party=grid.id==='pc-grid';
    const canFilter=(grid.id==='evt-pc'||party&&large)&&+id>0&&input?.isConnected;
    const largePc=canFilter&&(large||grid.scrollHeight>2*grid.clientHeight&&grid.clientHeight>0);
    if(!largePc&&!(canFilter&&input.value)){
      hit=await scan(3);
      if(hit)return hit;
    }
    // The party's own filter accepts a form's exact ID. Event pickers
    // compare the base dex number instead.
    const number=!party&&+id>999&&base?await base(id)||id:id;
    // An empty query after a failed exact search used to walk the entire
    // virtual grid. A visible sibling of the same species is not this UID.
    const byDex=largePc&&Number.isInteger(+number)&&+number>0&&(party||+number<=999);
    for(const value of new Set((byDex?[number,name]:[number,name,'']).filter(x=>x!=null&&(!byDex||x!=='')).map(String))){
      check?.();
      if(!grid.isConnected||!input?.isConnected)return null;
      if(input.value!==value){
        // One native search takes 150 ms to redraw. On the first deep
        // lookup only, a reversible display filter can flush the new query.
        // Skip it when input was intercepted, or the card is already here.
        const start=party&&largePc&&!input.value&&value===String(id);
        let delivered=false;
        const seen=()=>{delivered=true};
        if(start)input.addEventListener('input',seen,{once:true});
        input.value=value;
        try{input.dispatchEvent(new Event('input',{bubbles:true}))}
        finally{if(start)input.removeEventListener('input',seen)}
        if(delivered&&input.value===value&&!find()){
          const mode=input.closest('.pc-filters')?.querySelector('button#pc-shiny:not(.on):not(:disabled)');
          if(mode?.isConnected&&mode.querySelector('.shiny-ico')&&host.contains(mode)){
            // Both clicks must finish in the same task, before any gesture.
            try{mode.click()}
            finally{if(mode.isConnected&&mode.classList.contains('on'))mode.click()}
            if(!mode.isConnected||mode.classList.contains('on'))throw Error('请核对箱子筛选');
          }
        }
        hit=find()||scroll(scroller(),0)||await waitTile(party?900:220);
        if(hit)return hit;
      }else{
        hit=find()||party&&largePc&&await waitTile(240);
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

  // Keep one longest increasing subsequence. Insert every other member
  // immediately before its already placed successor, from right to left.
  // A split picker keeps both sides in their original order relative to
  // each other, so none of these gestures crosses the own/loan boundary.
  function insertion677(current,target,size,all){
    const n=current.length,order=current.map(u=>target.indexOf(u));
    const tails=[],prev=[];
    for(let i=0;i<n;i++){
      let j=0;
      while(j<tails.length&&order[tails[j]]<order[i])j++;
      prev[i]=j?tails[j-1]:-1;
      tails[j]=i;
    }
    const keep=[],row=current.slice(),ops=[];
    for(let i=tails.at(-1);i>=0;i=prev[i])keep[order[i]]=true;
    for(let k=n-1;k>=0;k--){
      const uid=target[k];
      if(keep[k])continue;
      const from=row.indexOf(uid);
      row.splice(from,1);
      const to=k===n-1?row.length:row.indexOf(target[k+1]);
      row.splice(to,0,uid);
      ops.push({type:'move',uid,to,expected:n===size?row.slice():row.concat(Array(size-n).fill(''))});
      if(!all)break;
    }
    return ops;
  }
  // Treat a departing member as one wildcard, and a vacant tail slot as
  // another. A match keeps that slot's relative order. With no restrictions
  // every unmatched target costs one insertion in addition to the roster edits.
  function alignReplacements(active,target,wanted,present){
    const n=target.length,m=Math.max(n,active.length);
    // Encode the two wildcard classes once. All incoming cards share
    // the same marker as outgoing seats. Real target indices start at 1.
    const stride=n+1,table=new Uint8Array((m+1)*stride),left=[],right=[];
    for(let i=0;i<m;i++)left.push(target.indexOf(active[i])+1);
    for(let j=0;j<n;j++)right.push(present.has(target[j])?j+1:0);
    for(let i=m-1;i>=0;i--){
      const r=i*stride,x=left[i];
      for(let j=n-1;j>=0;j--){
        const p=r+j;
        table[p]=x===right[j]?1+table[p+stride+1]:Math.max(table[p+stride],table[p+1]);
      }
    }
    const plan=[],free=[],extra=[];
    for(let i=0,j=0;i<m||j<n;){
      if(i<m&&j<n&&left[i]===right[j]){
        if(!wanted.has(active[i]))plan[i]=target[j];
        i++;j++;
      }else if(j===n||i<m&&table[(i+1)*stride+j]>=table[i*stride+j+1]){
        if(!wanted.has(active[i]))free.push(i);
        i++;
      }else{
        if(!present.has(target[j]))extra.push(target[j]);
        j++;
      }
    }
    extra.forEach((uid,k)=>{plan[free[k]]=uid});
    return {plan,moves:n-table[0]};
  }

  // Main-party deletion compacts the list. Try only the sets of slots that
  // could disappear (at most 64 for six slots). In the remaining slots each
  // retained member points at its destination. An open chain costs one swap
  // per edge, a cycle costs one less. Ignoring blockers gives a lower bound.
  function partyOrder(row,target,missing,out){
    const n=row.length,rank=row.map(u=>target.indexOf(u));
    let min=Infinity,straight=Infinity,plan=[];
    const slots=[],seen=[],dest=[];
    function visit(i,removed){
      if(removed>out.length||missing+removed>=min)return;
      if(i<n){
        slots[i]=true;visit(i+1,removed);
        slots[i]=false;visit(i+1,removed+1);
        return;
      }
      if(n-removed>target.length)return;
      let j=0,cost=missing+removed;
      for(let k=0;k<target.length+removed;k++)if(k>=n||slots[k])dest[j++]=k;
      seen.fill(false);
      for(let k=0;k<n;k++)if(rank[k]>=0&&!seen[k]){
        let x=k;
        while(x<n&&rank[x]>=0&&!seen[x]){
          seen[x]=k+1;cost++;x=dest[rank[x]];
        }
        if(seen[x]===k+1)cost--;
      }
      if(!removed)straight=cost;
      min=Math.min(min,cost);
    }
    visit(0,0);
    if(n<=target.length)for(let i=0;i<target.length;i++)if(!(rank[i]>=0)){
      let j=i;
      while(rank.includes(j))j=rank.indexOf(j);
      plan[i]=target[j];
    }
    return {plan,min,straight};
  }

  // A plan is computed only over visible slots and the proposed members.
  // A returned path belongs to one immutable proposal. Each actual receipt
  // must match the previous predicted lineup before its next step can run.
  function planEventOps(current,target,members,rule,{daily=false,legalTeam,swap=false,tapKey,path=false,loanFirst=false}={}){
    const size=current.length;
    // The two-seat event needs at most one intermediate lineup. Validate
    // the two real pairs, without allocating an edit search or a union.
    if(size===2&&target.length===2&&legalTeam&&!daily&&!swap&&!tapKey){
      const a=target[0],b=target[1],x=current[0],y=current[1];
      if(a===b)throw Error('队伍格数或成员重复异常');
      if(a===x&&b===y)return [];
      if(!a||!b||x&&x===y)throw Error('队员或上场条件已变化');
      const first=members.get(a),second=members.get(b);
      if(!first||!second)throw Error('队员或上场条件已变化');
      if(!first.borrowed&&!second.borrowed&&!a.startsWith('f:')&&!b.startsWith('f:')){
        if(!legalTeam([first,second]))throw Error('队员或上场条件已变化');
        if(x===b&&y===a)return [{type:'move',uid:b,to:1,expected:[a,b]}];
        if(x===a)return [{type:y?'replace':'add',uid:b,to:1,expected:[a,b]}];
        if(x!==b&&y!==a&&(x||!y)){
          if(y===b)return [{type:'replace',uid:a,to:0,expected:[a,b]}];
          const kept=y&&members.get(y);
          if(!y||kept&&legalTeam([first,kept])){
            const op={type:x?'replace':'add',uid:a,to:0,expected:[a,y]};
            return path?[op,{type:y?'replace':'add',uid:b,to:1,expected:[a,b]}]:[op];
          }
        }
        // Shifted members and mutually exclusive forms use the full solver.
      }
    }
    if(target.length>size)throw Error('队伍格数或成员重复异常');
    let first=0;
    for(let i=0;i<target.length;i++){
      if(target.indexOf(target[i])!==i)throw Error('队伍格数或成员重复异常');
      if(i===first&&current[i]===(target[i]||''))first++;
    }
    if(first===target.length){
      let i=first;
      while(i<size&&current[i]==='')i++;
      if(i===size)return [];
    }
    const borrowed=u=>!!(u.startsWith('f:')||members?.get(u)?.borrowed);
    const gap=current.indexOf(''),active=gap<0?current:current.filter(Boolean);
    const canUse=ids=>{
      let guests=0;
      const team=[];
      for(const uid of ids){
        const m=members.get(uid);
        if(!m||!daily&&(uid.startsWith('f:')||m.borrowed)&&++guests>1)return false;
        team.push(m);
      }
      return legalTeam(team);
    };
    for(let i=0;i<active.length;i++)if(active.indexOf(active[i])!==i)throw Error('队员或上场条件已变化');
    if(!target.every(Boolean))throw Error('队员或上场条件已变化');
    // For two disjoint full rows, a legal union proves the target and all
    // intermediate teams. All picker constraints here are upper bounds or
    // pair exclusions. Retain the individual checks when the union fails.
    const disjoint=legalTeam&&!daily&&active.length===size&&target.length===size&&
      !active.some(u=>target.includes(u));
    const union=disjoint?canUse(active.concat(target)):null;
    if(legalTeam&&!union&&!canUse(target))throw Error('队员或上场条件已变化');
    const padded=row=>row.length===size?row:row.concat(Array(size-row.length).fill(''));
    // A valid target also proves every prefix valid. Append directly to
    // compact rows and avoid constructing two difference lists for one edit.
    if(legalTeam&&!daily&&target.length===size){
      // Disjoint legal full rows also need only a forward pass when
      // there is no earlier loan to place on the already open tab.
      if(first===active.length||union&&!loanFirst){
        const type=union?'replace':'add',ops=[],row=current.slice();
        for(let i=first;i<size;i++){
          const uid=row[i]=target[i];
          ops.push({type,uid,to:i,expected:row.slice()});
          if(!path)break;
        }
        return ops;
      }
      if(active.length===size){
        let next=first+1;
        while(next<size&&current[next]===target[next])next++;
        if(next===size){
          const old=current[first],uid=target[first],op={type:'replace',uid,to:first,expected:target.slice()};
          if(!swap&&(borrowed(uid)&&borrowed(old)||tapKey&&members.has(old)&&
            tapKey(members.get(old))===tapKey(members.get(uid))&&!canUse([old,uid])))op.tap=true;
          return [op];
        }
      }
    }
    const free=[],missing=[];
    for(let i=0;i<active.length;i++)if(!target.includes(active[i]))free.push(i);
    for(const u of target)if(!active.includes(u))missing.push(u);
    const order=row=>{
      if(!swap)return insertion677(row,target,size,path);
      const expected=padded(row.slice()),ops=[];
      for(let to=0;to<target.length;to++){
        const uid=target[to];
        if(expected[to]===uid)continue;
        const from=expected.indexOf(uid);
        [expected[from],expected[to]]=[expected[to],expected[from]];
        ops.push({type:'move',uid,to,expected:expected.slice()});
        if(!path)break;
      }
      return ops;
    };
    if(!missing.length&&!free.length)return order(active);

    if(legalTeam){
      // When retained cards already have their final seats, each missing
      // member costs one native gesture. Check the legal union once or
      // prove the intervening lineups individually if the union conflicts.
      // The target itself was verified above. Never reorder a split side.
      if(!daily&&active.length<=target.length&&missing.length&&active.every((u,i)=>u===target[i]||!target.includes(u))){
        const ops=[],row=active.slice();
        const compatible=!free.length||missing.length>1&&(union??canUse([...active,...missing]));
        const put=to=>{
          const uid=target[to],old=row[to];
          row[to]=uid;
          if(!compatible&&ops.length+1<missing.length&&!canUse(row))return false;
          const op={type:old?'replace':'add',uid,to,expected:padded(row.slice())};
          if(old&&!swap&&!compatible&&(borrowed(uid)&&borrowed(old)||tapKey&&members.has(old)&&
             tapKey(members.get(old))===tapKey(members.get(uid))&&!canUse([old,uid])))op.tap=true;
          ops.push(op);
          return true;
        };
        // Displace an old loan before trying to seat another one elsewhere.
        // A verified, already-open loan card can go into its final seat
        // before the PC replacements, saving a return visit to each tab.
        // Restrict reordering to full rows with a proven legal union.
        const first=!compatible&&free.length>1?free.find(i=>borrowed(active[i])):
          loanFirst&&compatible&&free.length>1&&active.length===target.length?free.find(i=>borrowed(target[i])):undefined;
        let ok=first==null||put(first);
        for(const pos of free)if(ok&&pos!==first)ok=put(pos);
        for(let i=active.length;ok&&i<target.length;i++)ok=put(i);
        if(ok)return path?ops:[ops[0]];
      }
      const wanted=new Set(target),present=new Set(active);
      const own=u=>!borrowed(u);
      const sides=daily?[own,borrowed]:[()=>true];
      const goals=daily?sides.map(side=>target.filter(side)):[target];
      const cap=side=>daily?(side===own?2:4):size;
      // The native split picker stores own members first, even if the own
      // side is short. Never count a vacant own slot as an extra loan seat.
      if(daily&&[active,target].some(row=>row.filter(own).length>2||row.filter(borrowed).length>4||
          row.some((u,i)=>i&&own(u)&&borrowed(row[i-1]))))throw Error('借用名额或队伍顺序已变化');

      // Each outgoing member either leaves or is overwritten once. A new
      // member may be blocked by a form, a loan or a capped legendary.
      const unrestricted=!free.length||(union??canUse([...active,...missing]));
      // A factory twin still in the lineup forces its own seat. Resolve
      // that once per proposal, and keep checking each surviving lineup.
      const blocker=new Map();
      if(!unrestricted&&tapKey&&!daily&&!swap){
        const byForm=new Map();
        for(const u of active){
          if(!wanted.has(u)&&members.has(u))byForm.set(tapKey(members.get(u)),u);
        }
        for(const u of missing){
          const old=byForm.get(tapKey(members.get(u)));
          if(old&&!canUse([old,u]))blocker.set(u,old);
        }
      }
      const changed=(row,i,u,type)=>{
        const next=row.slice();
        if(type==='remove')next.splice(i,1);
        else if(type==='replace')next[i]=u;
        else next.splice(i,0,u);
        return {type,uid:u,to:i,expected:next};
      };
      if(daily&&!free.length&&missing.length&&active.every((u,i)=>u===target[i])){
        const ops=[],row=active.slice();
        for(let pos=active.length;pos<target.length;pos++){
          const uid=target[pos];
          row.push(uid);
          ops.push({type:'add',uid,to:pos,expected:padded(row.slice())});
          if(!path)break;
        }
        return ops;
      }
      const info=row=>{
        const have=new Set(row),parts=[];
        let min=0,straight=0;
        for(let k=0,offset=0;k<sides.length;k++){
          const side=sides[k],a=daily?row.filter(side):row,b=goals[k];
          const need=b.filter(u=>!have.has(u)),out=[];
          a.forEach((u,i)=>{if(!wanted.has(u))out.push(i)});
          const base=Math.max(need.length,out.length);
          const edit=swap?partyOrder(a,b,need.length,out):alignReplacements(a,b,wanted,have);
          // A full raid side can overwrite only its last seat. Changing
          // any earlier seat needs one removal or reorder beyond the
          // membership bound. Alignment may already include that cost.
          const unseat=daily&&a.length===cap(side)&&b.length===a.length&&out.some(i=>i<a.length-1);
          min+=swap?edit.min:base+Math.max(edit.moves,+!!unseat);
          straight+=swap?edit.straight:base+edit.moves;
          parts.push({offset,a,b,side,need,out,plan:edit.plan});
          offset+=a.length;
        }
        return {parts,min,straight};
      };
      // Explore only legal edits that fit the current gesture budget. In a
      // normal picker, a reorder commutes with a replacement or removal and
      // can wait until the end. Split caps and PC compaction are different.
      function* edits(row,state,left){
        const {parts}=state;
        for(const {offset,a,side,need,out,plan} of parts){
          const full=a.length===cap(side);
          // Removing an outgoing member creates one vacancy. Replace any
          // remaining non-tail cards before filling it to avoid another
          // forced last-seat edit. This changes search order only.
          if(daily&&full&&out.some(i=>i<a.length-1))
            for(const i of out)yield changed(row,offset+i,a[i],'remove');
          const places=full?out.slice():daily?[...out,a.length]:[a.length,...out];
          const picks=[];
          for(const i of places){
            if(daily&&full&&i!==a.length-1)continue;
            const uid=plan[i];
            if(uid)picks.push([i,uid]);
          }
          // Prefer a visible loan only among equal-cost assignments.
          if(!daily&&!swap&&need.length>1&&need.some(borrowed))picks.sort((x,y)=>borrowed(y[1])-borrowed(x[1]));
          const pick=(i,u)=>{
            // With exactly one gesture per newcomer left, no later
            // removal or reorder can repair a misplaced substitution.
            if(!daily&&left===need.length&&target[i]!==u)return;
            const old=blocker.get(u);
            if(old&&a[i]!==old&&a.includes(old))return;
            const op=changed(row,offset+i,u,i<a.length?'replace':'add');
            if(unrestricted||canUse(op.expected))return op;
          };
          for(const [i,u] of picks){
            const op=pick(i,u);
            if(op)yield op;
          }
          if(!unrestricted||daily)for(const i of places){
            if(daily&&full&&i!==a.length-1)continue;
            for(const u of need)if(plan[i]!==u){
              const op=pick(i,u);
              if(op)yield op;
            }
          }
        }
        if(!daily&&left===parts[0].need.length)return;
        for(const {offset,a,b,out,side} of parts){
          if(!out.length)continue;
          const removedFirst=daily&&a.length===cap(side)&&out.some(i=>i<a.length-1);
          if(!removedFirst&&(a.length>b.length||swap||!unrestricted||daily))
            for(const i of out)yield changed(row,offset+i,a[i],'remove');
          // Only a same-side move can expose a different last card on a
          // full raid side. Adventure can also swap before compacting.
          if(!swap&&(!daily||a.length!==cap(side)))continue;
          for(let i=0;i<a.length;i++)for(let j=0;j<a.length;j++){
            if(i===j||swap&&(i>j||wanted.has(a[i])===wanted.has(a[j]))||!swap&&j!==a.length-1&&i!==a.length-1)continue;
            const expected=row.slice(),from=offset+i,to=offset+j;
            if(swap)[expected[from],expected[to]]=[expected[to],expected[from]];
            else expected.splice(to,0,expected.splice(from,1)[0]);
            yield {type:'move',uid:a[i],to,expected};
          }
        }
      }
      const start=info(active),failed=new Map();
      // On native factory screens two taps can replace two drags at equal
      // save count. Only take that route with a retained card, a verified
      // newcomer at the tail and a proof the first tap still hits the bound.
      if(tapKey&&unrestricted&&!daily&&!swap&&active.length===target.length&&
         free.length&&free.length<active.length&&start.min>missing.length&&!present.has(target.at(-1))){
        for(const i of free){
          const op=changed(active,i,active[i],'remove');
          if(1+info(op.expected).min!==start.min)continue;
          op.expected=padded(op.expected);op.preflight=target.at(-1);
          return [op];
        }
      }
      const solved=[];
      const solve=(row,state,left)=>{
        if(left<state.min)return false;
        if(!state.parts.some(p=>p.need.length||p.out.length))return true;
        const key=JSON.stringify(row);
        if(failed.get(key)>=left)return false;
        failed.set(key,left);
        for(const op of edits(row,state,left)){
          if(unrestricted&&!daily&&(!swap||left>=state.straight)||solve(op.expected,info(op.expected),left-1)){
            if(op.type==='replace'&&!swap){
              const prev=row[op.to],guest=borrowed(op.uid);
              // Only tap when the game itself has a unique forced seat.
              const forced=daily?row.filter(u=>borrowed(u)===guest).length===(guest?4:2):
                guest&&borrowed(prev)||blocker.get(op.uid)===prev;
              if(forced)op.tap=true;
            }
            op.expected=padded(op.expected);
            solved.push(op);
            return true;
          }
        }
        return false;
      };
      for(let budget=start.min;budget<=size*3;budget++){
        if(solve(active,start,budget)){
          if(!path)return [solved.at(-1)];
          solved.reverse();
          // A constrained search stops as soon as membership is correct.
          // Append the remaining native reorders now, only for that same
          // verified set. Unrestricted one-step searches may still lack cards.
          const last=solved.at(-1)?.expected;
          if(last&&last.length===target.length&&last.every(u=>wanted.has(u))&&last.some((u,i)=>u!==target[i]))
            solved.push(...order(last));
          return solved;
        }
      }
      throw Error('没有可安全替换的位置，请核对队伍');
    }
    // Older callers without a legality predicate cannot authorize a mixed
    // replacement. Keep the conservative single-card contract for them.
    if(size===target.length&&current.every(Boolean)&&free.length===1){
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
  function nextMove689(target,members,rule,options){
    let ops=[],step=0;
    const next=row=>{
      if(step<ops.length){
        const expected=ops[step-1].expected;
        if(row.length===expected.length&&row.every((u,i)=>u===expected[i]))return ops[step++];
        throw Error('队伍在换队途中变了，请点继续换队');
      }
      ops=planEventOps(row,target,members,rule,{...options,path:true});
      step=1;
      return ops[0];
    };
    if(options.swap)next.peek=()=>ops[step];
    return next;
  }
  async function runEvent({picker,read,slots,target,members,rule,daily,legalTeam,tapKey,check,locate,drag,settle,progress,loanFirst,signal}){
    const size=read().length,seen=new Map(),next=nextMove689(target,members,rule,{daily,legalTeam,tapKey,loanFirst});
    let dragOnly=false,since=performance.now(),lastDrop=-1;
    for(let step=0;step<5*size+2;step++){
      check();
      const before=read(),sig=JSON.stringify(before);
      if(before.length!==size)throw Error('编队窗口已变化');
      const op=next(before);
      if(!op)return;
      if((seen.get(sig)||0)>=2)throw Error('第 '+(op.to+1)+' 格未能调整，请检查筛选和占用');
      seen.set(sig,(seen.get(sig)||0)+1);
      const {type,uid,to}=op;
      progress(op);
      if(op.preflight&&!ready(await locate(op.preflight),op.preflight))throw Error('找不到可上场的队员，请检查筛选、占用和组队限制');
      let cell=type==='add'||type==='replace'?await locate(uid):slots()[before.indexOf(uid)];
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
      if(type!=='move'&&(type!=='replace'||op.tap)&&!dragOnly){
        if(!tapEl(cell,check))throw Error('队员状态已变化，请点继续换队');
        check();
        if(changed())tapped=true;
        else{
          // Modern EventTeam mounts #evt-go even outside battle. Only
          // older drag-only grids need a tap-to-drag compatibility probe.
          const native=!!picker.querySelector('#evt-go');
          tapped=await waitSlots(picker,changed,native?260:60,signal)||changed();
          check();
          if(!tapped&&native)throw Error('游戏尚未确认换队，请核对队伍');
          if(!tapped)dragOnly=true;
        }
      }
      if(!tapped){
        check();
        // The drag-only grid may recycle every cell while probing a tap.
        // Reacquire the same member, never advance to the next planned move.
        if(!ready(cell,uid)){
          if(!dragOnly||picker.querySelector('#evt-go')||changed())throw Error('队伍发生变化，请重新配队');
          cell=type==='add'||type==='replace'?await locate(uid):slots()[before.indexOf(uid)];
          check();
          if(changed()||!ready(cell,uid))throw Error('队员状态已变化，请点继续换队');
        }
        // EventTeam rebuilds the entire row and animates just the last
        // dropped member. Do not inspect every slot on each replacement.
        if(lastDrop>=0)settleSlotMotion([slots()[lastDrop]]);
        await drag(cell,to,step,changed,type);
      }
      lastDrop=tapped||type==='remove'?-1:to;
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
    readFullSaveForTeam,offerSave,sleep,setTeamFindCell,setTeamDrag,onChange,large=false,search,signal}){
      const seen=new Map();
      let next;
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
        if(!next){
          const rule=PCC.BOSSRULE.plain;
          next=nextMove689(wanted,by,rule,{swap:true,legalTeam:list=>PCC.teamLegal(list,rule)});
        }
        const move=next(current.map(u=>u||''));
        if(!move)break;
        if((seen.get(sig)||0)>=3)throw Error('队伍没有响应，请检查筛选及上场限制');
        seen.set(sig,(seen.get(sig)||0)+1);
        const {uid,to}=move,remove=move.type==='remove',from=current.indexOf(uid),i=wanted.indexOf(uid);
        const label=names?.[i]||'#'+by.get(uid).i;
        sayProg(remove?'正在移出冲突成员':'正在安排 '+label+' 到第 '+(to+1)+' 位');
        let cell=from>=0?slots()[from]:await setTeamFindCell(uid,ids[i],label,null,check,false,large,signal);
        check();
        if(signature()!==sig)continue;
        if(!cell||cell.classList.contains('away')||cell.classList.contains('ug-out'))throw Error('无法选入 '+label+'，请检查占用或地区限制');
        if(!cell.isConnected||cell.dataset.uid!==uid)continue;
        // When the PC is already filtered, the next native refresh can load
        // the following card during the current drop's save. This is only a
        // search hint. Every gesture still needs its own exact UID and receipt.
        if(large&&from<0&&search?.isConnected&&search.value){
          const following=next.peek(),id=following&&by.get(following.uid)?.i;
          if((following?.type==='add'||following?.type==='replace')&&Number.isInteger(id)&&id>0&&search.value!==String(id)){
            search.value=String(id);
            search.dispatchEvent(new Event('input',{bubbles:true}));
            check();
            // A client that redraws synchronously may have removed this tile.
            if(!ready(cell,uid)){
              cell=await setTeamFindCell(uid,ids[i],label,null,check,false,true,signal);
              check();
            }
            if(!ready(cell,uid)||signature()!==sig)throw Error('主队或箱子已变化，请核对后重试');
          }
        }
        settleSlotMotion(slots());
        const dst=remove?document.querySelector('#screen-team.active #pc-grid'):slots()[to];
        if(!dst)throw Error('目标位置已变化');
        onChange();
        await setTeamDrag(cell,dst,check,undefined,()=>signature()!==sig,signal);
        check();
        if(move.expected){
          const actual=setTeamReadSlots();
          if(JSON.stringify(actual)!==sig&&(actual.length!==move.expected.length||actual.some((u,i)=>(u||'')!==move.expected[i])))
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
  globalThis.PCTeamSwitch630=Object.freeze({safeControl,describe640,tapEl,dragEl,waitSlots,findCell,synced,planEventOps,runEvent,runMainParty});
})();
