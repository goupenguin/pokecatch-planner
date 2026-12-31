/* Poke'Catch Planner 5.0 · Unified PlannerStore & Cross-Activity Global Resource Optimizer
 * Projects one canonical view-model across Home, Training, Underground & Raids,
 * optimizes immediate stock spend (XP candies, rare candies, elemental gems, pokéblocs,
 * and daily 3-per-friend loan quota) and reads config-driven event rules (event-rules569.json). */
(function (G) {
  'use strict';

  const TASTE_ITEM = Object.freeze({
    atk: { item: 'taste-spicy', zh: '红·辣' },
    spa: { item: 'taste-dry', zh: '蓝·涩' },
    def: { item: 'taste-sour', zh: '黄·酸' },
    spd: { item: 'taste-bitter', zh: '绿·苦' },
    spe: { item: 'taste-sweet', zh: '粉·甜' }
  });

  const memoCache = new WeakMap();

  function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function itemQty(items, key) {
    const v = items?.[key];
    return Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0;
  }

  function monTasteVal(m, stat) {
    return Number(m?.taste?.up?.[stat]) || 0;
  }

  function hasProtectedOtherTaste(m, targetStat) {
    const up = m?.taste?.up;
    if (!up) return null;
    for (const k of ['atk', 'spa']) {
      if (k === targetStat) continue;
      const v = Number(up[k]) || 0;
      if (v >= 20) return { stat: k, value: v, full: v >= 24.99 };
    }
    return null;
  }

  function gemTierOf(id, D, snap) {
    if (G.PCC?.gemTier) return G.PCC.gemTier(id, snap);
    const sp = D?.species?.sp?.[id];
    if (!sp) return null;
    if (sp.leg || sp.myth) return 2;
    return 0;
  }

  function gemNeedForNextRank(m, D, gems, snap) {
    const r = m.r || 0;
    if (r >= 5) return { needed: 0, have: 0, tier: null, ready: true };
    const need = r + 1;
    const tier = gemTierOf(m.i, D, snap);
    if (tier == null) return { needed: need, have: 0, tier: null, ready: false };
    const types = D?.bloc?.sp?.[m.i]?.[1] || D?.species?.sp?.[m.i]?.t || [];
    const keys = G.PCC?.gemKeys ? G.PCC.gemKeys(m.i, D, snap) : [...new Set(types.map(ty => String(ty).toLowerCase() + ':' + tier))];
    let have = 0;
    for (const k of keys) have += itemQty(gems, k);
    return { needed: need, have, tier, ready: have >= need && (m.l || 1) >= 100 };
  }

  // Global cross-activity resource optimizer:
  // Ranks actionable upgrades achievable with current inventory + daily friend loan allocation.
  function globalPlan(snap, D, ctx = {}, activity) {
    if (!snap || !D) return { actions: [], loanPlan: null, upcoming: [], summary: '' };
    const items = snap.items || {};
    const gems = snap.under?.gems || {};
    const endgame = D.endgame565 || null;
    const todayCandy = snap.program8?.candy || null;
    const todayBloc = snap.program8?.bloc?.boss || null;
    const outlook=loanOutlook699(snap,D,ctx,activity);

    // 1. Index player's best owned copy per (speciesId, shiny)
    const bestOwned = new Map();
    for (const m of (snap.mons || [])) {
      if (!m || m.u == null || String(m.u).startsWith('f:')) continue;
      const k = m.i + ':' + (m.s ? 1 : 0);
      const prev = bestOwned.get(k);
      if (!prev || (m.r || 0) > (prev.r || 0) || ((m.r || 0) === (prev.r || 0) && (m.l || 0) > (prev.l || 0))) {
        bestOwned.set(k, m);
      }
    }

    // 2. Score immediately actionable endgame core upgrades (respecting otherTaste564 no-rewash guard!)
    const cores = Array.isArray(endgame?.cores) ? endgame.cores : [];
    const tasteMap = endgame?.tastes || endgame?.taste || {};
    const actions = [];
    const rainbowStock = itemQty(items, 'mystery-candy');
    const rareStock = itemQty(items, 'rare-candy');
    const expStock = itemQty(items, 'exp-candy-big') + itemQty(items, 'exp-candy-xl');

    for (const rawC of cores) {
      const isTuple = Array.isArray(rawC);
      const cid = isTuple ? rawC[0] : rawC.i;
      const cShiny = isTuple ? !!rawC[1] : !!rawC.s;
      const cKey = isTuple ? cid + ':' + (cShiny ? 1 : 0) : rawC.key;
      const m = bestOwned.get(cKey);
      if (!m) continue;
      const targetTaste = (isTuple ? rawC[2] : rawC.taste) || tasteMap[cid] || null;
      const cCandy = isTuple ? (rawC[4] || []) : (rawC.candy || []);
      const cBloc = isTuple ? (rawC[5] || []) : (rawC.bloc || []);
      const cUg = isTuple ? (rawC[6] || []) : (rawC.ug || []);
      const curTaste = targetTaste ? monTasteVal(m, targetTaste) : 25;
      const tasteGap = targetTaste ? Math.max(0, Math.ceil(25 - curTaste)) : 0;
      const protectedOther = targetTaste && tasteGap > 0 ? hasProtectedOtherTaste(m, targetTaste) : null;
      const rankGap = Math.max(0, 5 - (m.r || 0));
      const lvGap = Math.max(0, 100 - (m.l || 1));
      if (rankGap === 0 && lvGap === 0 && (tasteGap === 0 || protectedOther)) continue;

      const spName = D.species?.sp?.[cid]?.n || ('#' + cid);
      const hitsToday = (todayCandy && cCandy.includes(todayCandy) ? 1 : 0) +
        (todayBloc && cBloc.includes(todayBloc) ? 1 : 0);
      const coverage = Math.max(1, (!isTuple && Number(rawC.total)) || (cCandy.length + cBloc.length + cUg.length));

      // Check immediate executability with current stock
      const steps = [];
      let canDoNow = false;
      let costScore = 0;

      if (rankGap > 0) {
        const gInfo = gemNeedForNextRank(m, D, gems, snap);
        if (m.pickType735) {
          steps.push('先选属性，再核对升阶宝石');
        } else if (gInfo.ready) {
          steps.push('立即可升 ' + ((m.r || 0) + 1) + ' 阶（宝石够 ' + gInfo.have + '/' + gInfo.needed + '）');
          canDoNow = true;
          costScore += gInfo.needed * 2;
        } else if (lvGap > 0 && (rareStock > 0 || expStock > 0)) {
          steps.push('先练至 100 级（当前 ' + m.l + ' 级）准备升阶');
          canDoNow = true;
          costScore += 3;
        } else {
          steps.push('待攒升阶宝石（' + gInfo.have + '/' + gInfo.needed + '）');
          costScore += 8;
        }
      } else if (lvGap > 0) {
        if (rareStock > 0 || expStock > 0) {
          steps.push('喂糖补满 100 级（差 ' + lvGap + ' 级）');
          canDoNow = true;
          costScore += Math.min(5, Math.ceil(lvGap / 10));
        } else {
          steps.push('挂机练满 100 级（差 ' + lvGap + ' 级）');
          costScore += 4;
        }
      }

      if (tasteGap > 0 && !protectedOther && targetTaste) {
        const tMeta = TASTE_ITEM[targetTaste];
        const tHave = tMeta ? itemQty(items, tMeta.item) : 0;
        const needRainbow = m.taste?.h === targetTaste;
        if (needRainbow) {
          if (rainbowStock > 0) {
            steps.push('先洗负面性格（彩虹库存 ' + rainbowStock + '）再喂' + (tMeta?.zh || targetTaste) + '×' + tasteGap);
            canDoNow = true;
            costScore += 4;
          } else {
            steps.push('缺彩虹方块洗负面后再喂' + (tMeta?.zh || targetTaste) + '×' + tasteGap);
            costScore += 9;
          }
        } else if (tHave >= tasteGap) {
          steps.push('立刻喂满 ' + (tMeta?.zh || targetTaste) + '×' + tasteGap + '（库存 ' + tHave + '）');
          canDoNow = true;
          costScore += 1.5;
        } else if (tHave > 0) {
          steps.push('先喂 ' + (tMeta?.zh || targetTaste) + '×' + tHave + '（共缺 ' + tasteGap + '）');
          canDoNow = true;
          costScore += 3;
        } else {
          steps.push('缺 ' + (tMeta?.zh || targetTaste) + '×' + tasteGap);
          costScore += 6;
        }
      }

      const roi = ((coverage * 1.4 + hitsToday * 4.5 + (canDoNow ? 3 : 0)) / Math.max(1, costScore));
      actions.push({
        key: cKey,
        id: cid,
        shiny: cShiny,
        name: (cShiny ? '✨' : '') + spName,
        coverage,
        hitsToday,
        canDoNow,
        roi: +roi.toFixed(2),
        steps,
        protectedOther: !!protectedOther
      });
    }

    actions.sort((a, b) => (b.canDoNow - a.canDoNow) || (b.hitsToday - a.hitsToday) || (b.roi - a.roi) || (b.coverage - a.coverage));

    const top = actions.slice(0, 5);
    const readyCount = actions.filter(a => a.canDoNow).length;
    const summary = top.length
      ? '当前库存立即可兑现 ' + readyCount + ' 项终极核心升级，首选 ' + top[0].name + '（覆盖 ' + top[0].coverage + ' 场）'
      : '手里已有终极核心均已接近毕业或暂无可立即投入库存';

    return { actions: top, totalPending: actions.length, readyCount, ...outlook, summary };
  }

  // Use the same Paris day boundary as the battle engine, even when the
  // snapshot predates a rollover. A scheduled opening is not live progress.
  function activity569(snap, rules, now) {
    const modern = !!snap.client640, w = snap.world736, rowap = rules?.chapterMegaRowap;
    const chapterMegaRowap = rowap && {extendHours:rowap.extendHours, totalHours:rowap.totalHours,
      minGapHours:modern ? rowap.minGapHours : rowap.legacyMinGapHours};
    const upcoming = (Array.isArray(rules?.upcomingEvents) ? rules.upcomingEvents : []).map(ev => {
      if (ev?.id !== 'world-boss-arceus-rotating-2027') return ev;
      if (!modern) return {...ev, status:'announced_unreleased', statusLabel:'旧客户端 · 未开放预告',
        effectiveFrom:'', effectiveAt:null, note:ev.legacyNote};
      const announced = Date.parse(ev.effectiveAt);
      const first = Number.isSafeInteger(w?.first) && w.first >= announced && w.first < 864e13 ? w.first : announced;
      const stamp = t => new Date(t+8*36e5).toISOString().slice(0,16).replace('T',' ')+'（北京时间）';
      if (!Number.isFinite(first) || !Number.isSafeInteger(now) || now<0 || now>=864e13) return {...ev, statusLabel:'开放时间待同步', effectiveFrom:''};
      if (now < first) return {...ev, statusLabel:'首次开放', effectiveFrom:stamp(first),
        detail:'每周六开放，冬令时 01:00，夏令时 00:00（北京时间）。'};
      const cal = G.PCP?.worldState736?.({}, {first}, now);
      const start = cal && G.PCR?.nextParis?.(5,18,0,(G.PCP.wbDay736(now)-cal.day)*864e5);
      const effectiveFrom = start && start <= now ? stamp(start) : '';
      const synced = cal && w?.n===cal.n && !w.stale;
      const shield = w?.stage==='shield' || w?.two;
      const valid = synced && (!shield || w.day===cal.day) &&
        (w.stage!=='shield' || cal.day<3) && (w.stage!=='capture' || w.captureEnd>now);
      let stage = '进度待同步', detail = '';
      if (valid) {
        if (w.stage==='shield') stage='第一面护盾';
        else if (w.stage==='capture') stage=w.two?'第二面护盾':w.second?'精英与异色挑战':'普通捕获';
        else if (w.stage==='gone'||w.stage==='over') stage='本期已结束';
        if (shield && Number.isInteger(w.left)) detail='今天还可挑战 '+w.left+' 次。';
        if (w.stage==='capture') {
          const types = w.live || w.types;
          if (Array.isArray(types)&&types.length===3) detail+='当期属性 '+types.map(t=>TYPE_ZH600[t]||'未知').join(' / ')+'。';
          detail+='捕获截止 '+stamp(w.captureEnd)+'。';
        }
      }
      return {...ev,status:'active',effectiveFrom,statusLabel:(cal?'第 '+cal.n+' 期 · ':'')+stage,detail};
    });
    return {upcoming,chapterMegaRowap};
  }

  function project(snap, D, cache) {
    if (!snap) return null;
    const key = [
      snap.seed?.id, snap.seed?.since, snap.updatedAt, !!snap.client640, JSON.stringify(snap.under?.gems),
      snap.under?.sent, cache?.ugRuns, cache?.ugCurrent, snap.program8?.day, snap.program8?.candy, snap.program8?.bloc?.boss,
      snap.items?.['rare-candy'], snap.items?.['mystery-candy']
    ].join('|');
    const prev = memoCache.get(snap);
    const events = D?.eventRules569 || null;
    const activity = activity569(snap, events, cache?.now ?? Date.now());
    const eventKey = JSON.stringify(activity);
    // A clock-only change never warrants a second inventory ranking.
    const reuse = prev && prev.key===key && prev.D===D && prev.val.events===events;
    if (reuse && prev.eventKey===eventKey) return prev.val;
    const global = reuse ? {...prev.val.global,...activity} : globalPlan(snap,D,cache,activity);
    const val = {key,global,events};
    memoCache.set(snap,{key,D,eventKey,val});
    return val;
  }

  function loanOutlook699(snap,D,ctx={},activity){
    const rules=D.eventRules569;
    const perFriend=rules?.loanQuota?.perFriendPerDay||3;
    const known=ctx.ugCurrent!==false&&(ctx.ugRuns!=null||!!snap.under);
    const ugRuns=Number(ctx.ugRuns??ugRunsLeft600(snap));
    const raidCount=Object.keys(snap.program8?.bosses||{}).length;
    const ugShare=ugRuns>0?Math.min(2,perFriend):0;
    const raidShare=Math.max(0,perFriend-ugShare);
    const note=!known?'还没同步今日地下记录，先去地下确认剩余次数。':
      ugRuns>0&&raidCount>0?'地下还剩 '+ugRuns+' 趟，团战 '+raidCount+' 场。建议同一位好友留 '+ugShare+' 次给地下，'+raidShare+' 次给团战或传说。':
      ugRuns>0?'今日地下还剩 '+ugRuns+' 趟。借用前先核对这位好友的剩余次数。':
      '今日地下已派完，可把剩余借用次数留给团战、传说或联盟。';
    return {loanPlan:{perFriend,ugShare,raidShare,ugRuns,raidCount,note},...(activity||activity569(snap,rules,ctx.now??Date.now()))};
  }

  function renderGlobalCard(snap,D,cache){
    if(!snap||!D)return '';
    // The queue above already checks this inventory. No second roster ranking.
    const g=loanOutlook699(snap,D,cache);
    const upcomingHtml = g.upcoming.map(ev => {
      const label=[ev.title,ev.statusLabel].filter(Boolean).join(' · ');
      const clock=[ev.effectiveFrom,ev.detail].filter(Boolean).join(' ');
      return '<div class="gs569-up"><b>'+escHtml(label)+'</b>'+
        (clock?'<p>'+escHtml(clock)+'</p>':'')+'<span>'+escHtml(ev.note)+'</span></div>';
    }).join('');
    const q=g.chapterMegaRowap;
    const berry=q?'<p class="sub">雾莲果让章节超级团战多开 '+escHtml(q.extendHours)+' 小时，共 '+escHtml(q.totalHours)+
      ' 小时。'+(q.minGapHours?'延长结束后至少间隔 '+escHtml(q.minGapHours)+' 小时。':'旧版可接续下一场。')+'</p>':'';
    return '<details class="card gs569-card" data-global569="1" data-fold="loans699">' +
      '<summary>好友借用与活动预告</summary><p class="sub">'+escHtml(g.loanPlan.note)+'</p>'+upcomingHtml+berry+'</details>';
  }

  // ===== VX600: Cross-Mode "Today's Top ROI" Priority Engine =====
  // Pure & read-only. `ctx` may be the precomputed mode summaries directly
  // (`{ ug, raid, cf, bloc, tower, push }`) or wrapped as `{ modes: {...} }`.
  // Each mode value is either:
  //   * an array of candidate envelopes [{ title, delta, priority?, id? }]
  //   * a single envelope { title, delta, priority?, id? }
  //   * an object with a `.candidates` array of the same envelopes
  //   * a structured summary the concrete parser below understands.
  // Missing / malformed summaries are silently skipped (graceful). The result
  // is a deterministic Top-3 with concrete reward-delta text, never an abstract
  // score, never an auto-perform action, and `snap` is never mutated.
  const MODE_WEIGHT600 = Object.freeze({ ug: 50, raid: 48, cf: 46, bloc: 45, tower: 44, push: 40 });
  const MODE_ORDER600 = Object.freeze({ ug: 0, raid: 1, cf: 2, bloc: 3, tower: 4, push: 5 });
  const TYPE_ZH600 = Object.freeze({
    normal: '一般', fire: '火', water: '水', electric: '电', grass: '草', ice: '冰',
    fighting: '格斗', poison: '毒', ground: '地面', flying: '飞行', psychic: '超能力', bug: '虫',
    rock: '岩石', ghost: '幽灵', dragon: '龙', dark: '恶', steel: '钢', fairy: '妖精'
  });

  function num600(v) { const n = +v; return Number.isFinite(n) ? n : 0; }

  function modeSummaries600(ctx) {
    if (!ctx || typeof ctx !== 'object') return {};
    if (ctx.modes && typeof ctx.modes === 'object') return ctx.modes;
    if (ctx.summaries && typeof ctx.summaries === 'object') return ctx.summaries;
    return ctx;
  }

  function pushCand600(list, mode, weight, title, delta, priority, id) {
    const t = String(title ?? '').trim();
    const d = String(delta ?? '').trim();
    if (!t || !d) return;
    const p = +priority;
    list.push({
      mode,
      id: id != null ? String(id) : t,
      title: t,
      delta: d,
      score: Number.isFinite(p) ? p : weight
    });
  }

  function envelopes600(s) {
    if (Array.isArray(s)) return s;
    if (s && typeof s === 'object' && Array.isArray(s.candidates)) return s.candidates;
    if (s && typeof s === 'object' && typeof s.title === 'string' && typeof s.delta === 'string') return [s];
    return null;
  }

  // Underground runs remaining (mirrors dailyCockpit's per-day model).
  function ugRunsLeft600(snap) {
    const u = snap && snap.under;
    if (!u) return 0;
    const extra = Math.max(0, Math.min(3, Math.floor(num600(u.extra))));
    const perDay = 8 + Math.min(2, extra);
    const day = snap && snap.program8 ? snap.program8.day : null;
    const sent = (day != null && day !== '' && u.day === day) ? Math.max(0, Math.floor(num600(u.sent))) : 0;
    return Math.max(0, perDay - sent);
  }

  function candyRunsLeft600(snap) {
    const c = snap && snap.candy;
    if (c && c.left != null) return Math.max(0, Math.floor(num600(c.left)));
    return c && c.run ? 0 : 1;
  }

  function blocRunsLeft600(snap) {
    const b = snap && snap.bloc;
    if (b && b.left != null) return Math.max(0, Math.floor(num600(b.left)));
    return b && b.run ? 0 : 1;
  }

  const concreteParsers600 = {
    ug(cands, snap, s, weight) {
      const o = (s && typeof s === 'object') ? s : {};
      const runsLeft = o.runsLeft != null ? num600(o.runsLeft) : ugRunsLeft600(snap);
      if (runsLeft <= 0) return;
      const ev = o.salvageLegendEv != null ? num600(o.salvageLegendEv) : null;
      const money = o.salvageMoney != null ? num600(o.salvageMoney) : null;
      let delta;
      if (ev != null && ev > 0) delta = '预计打捞传说 EV ≈ +' + ev + ' 颗';
      else if (money != null && money > 0) delta = '预计卖钱 ≈ ' + money + ' 金币';
      else delta = '把今日 ' + runsLeft + ' 趟全部派满';
      pushCand600(cands, 'ug', weight, '地下通道还剩 ' + runsLeft + ' 趟未派', delta, weight + Math.min(runsLeft, 10), 'ug-runs');
    },
    cf(cands, snap, s, weight) {
      const o = (s && typeof s === 'object') ? s : {};
      const type = o.today || (snap && snap.program8 && snap.program8.day ? snap.program8.candy : null) || null;
      if (o.floorNext != null && o.floorNow != null) {
        const floorNow = Math.floor(num600(o.floorNow));
        const floorNext = Math.floor(num600(o.floorNext));
        const gap = Math.max(1, floorNext - floorNow);
        const reward = o.reward != null ? String(o.reward).trim() : '';
        const delta = reward
          ? '从 ' + floorNow + ' 层再冲 ' + gap + ' 层到 ' + floorNext + ' 层 → ' + reward
          : '再冲 ' + gap + ' 层到 ' + floorNext + ' 层';
        pushCand600(cands, 'cf', weight, '今日糖厂冲下一档奖励', delta, weight + Math.min(gap, 10), 'cf-tier');
        return;
      }
      const runsLeft = o.runsLeft != null ? num600(o.runsLeft) : candyRunsLeft600(snap);
      if (runsLeft <= 0) return;
      const label = type ? '（' + (TYPE_ZH600[type] || type) + '）' : '';
      const reward = o.reward != null ? String(o.reward).trim() : '';
      const delta = reward ? '冲档奖励：' + reward : '把今日 ' + runsLeft + ' 次糖厂打完';
      pushCand600(cands, 'cf', weight, '糖厂今日剩 ' + runsLeft + ' 次' + label, delta, weight + Math.min(runsLeft, 10), 'cf-runs');
    },
    bloc(cands, snap, s, weight) {
      const o = (s && typeof s === 'object') ? s : {};
      if (o.tierGap != null && num600(o.tierGap) > 0) {
        const gap = Math.floor(num600(o.tierGap));
        const reward = o.reward != null ? String(o.reward).trim() : '';
        const delta = reward ? '再拿 ' + gap + ' 档到 ' + reward : '再冲 ' + gap + ' 档奖励';
        pushCand600(cands, 'bloc', weight, '今日宝可方块奖励跳档', delta, weight + gap, 'bloc-tier');
        return;
      }
      const runsLeft = o.runsLeft != null ? num600(o.runsLeft) : blocRunsLeft600(snap);
      if (runsLeft <= 0) return;
      const bossName = o.bossName != null ? String(o.bossName).trim() : '';
      const label = bossName ? '（' + bossName + '）' : '';
      const reward = o.reward != null ? String(o.reward).trim() : '';
      const delta = reward ? '冲档奖励：' + reward : '把今日 ' + runsLeft + ' 次方块打完';
      pushCand600(cands, 'bloc', weight, '方块今日剩 ' + runsLeft + ' 次' + label, delta, weight + Math.min(runsLeft, 10), 'bloc-runs');
    },
    tower(cands, snap, s, weight) {
      const o = (s && typeof s === 'object') ? s : {};
      const winsNeeded = o.winsNeeded != null ? num600(o.winsNeeded) : null;
      if (winsNeeded != null && winsNeeded > 0) {
        const w = Math.floor(winsNeeded);
        const tier = o.nextTier != null ? String(o.nextTier).trim() : '';
        const reward = o.reward != null ? String(o.reward).trim() : '';
        const delta = (tier ? '再赢 ' + w + ' 场到 ' + tier + ' 档' : '再赢 ' + w + ' 场') + (reward ? ' → ' + reward : '');
        pushCand600(cands, 'tower', weight, '对战塔本周冲下一档', delta, weight + Math.min(w, 10), 'tower-tier');
      }
    },
    raid(cands, snap, s, weight) {
      const o = (s && typeof s === 'object') ? s : {};
      const unplayed = Array.isArray(o.unplayed) ? o.unplayed.filter(x => x != null && String(x).trim()) : [];
      if (unplayed.length) {
        pushCand600(cands, 'raid', weight, '今日团战/传说还没打：' + unplayed.join('、'), '打完拿到今日限定奖励', weight + Math.min(unplayed.length, 10), 'raid-unplayed');
      }
      const mega = o.mega;
      if (mega && typeof mega === 'object') {
        const name = mega.name != null ? String(mega.name).trim() : (mega.gem != null ? String(mega.gem).trim() : '');
        if (name) {
          const delta = mega.proximity ? '临近双连点 · 今天可多收一次' : '今日超级团战窗口，别错过';
          pushCand600(cands, 'raid', weight, '超级团战「' + name + '」' + (mega.proximity ? '临近' : '可打'), delta, weight + (mega.proximity ? 6 : 2), 'raid-mega');
        }
      }
    },
    push(cands, snap, s, weight) {
      const o = (s && typeof s === 'object') ? s : {};
      if (o.prize != null && o.gap != null && num600(o.gap) > 0) {
        const gap = Math.floor(num600(o.gap));
        pushCand600(cands, 'push', weight, '推币机再推 ' + gap + ' 币', '拿下奖品「' + String(o.prize).trim() + '」', weight + Math.min(gap, 10), 'push-prize');
      }
    }
  };

  function dailyPriority600(snap, ctx = {}) {
    const M = modeSummaries600(ctx);
    const cands = [];
    for (const mode of ['ug', 'raid', 'cf', 'bloc', 'tower', 'push']) {
      const s = M[mode];
      if (s == null) continue;
      const weight = MODE_WEIGHT600[mode] || 40;
      const env = envelopes600(s);
      if (env) {
        for (const e of env) {
          if (!e || typeof e !== 'object') continue;
          pushCand600(cands, mode, weight, e.title, e.delta, e.priority, e.id);
        }
        continue;
      }
      const parser = concreteParsers600[mode];
      if (parser) parser(cands, snap, s, weight);
    }
    cands.sort((a, b) =>
      (b.score - a.score) ||
      (((MODE_ORDER600[a.mode] ?? 9) - (MODE_ORDER600[b.mode] ?? 9))) ||
      (a.title < b.title ? -1 : a.title > b.title ? 1 : 0)
    );
    const items = cands.slice(0, 3);
    const summary = items.map(it => it.title + '：' + it.delta).join('\n');
    return { items, count: items.length, summary };
  }

  // ===== VX600: Multi-Team Disjoint Roster Planner =====
  // Pure & read-only. Assigns owned mons (uid `m.u`) across an arbitrary number
  // of squads so no UID is duplicated, respecting per-squad legality, then runs
  // a 1-swap improvement pass. Never fabricates boss stats — squads are defined
  // purely by the caller's `specs`.
  function megaBase600(id) {
    const n = +id;
    if (n >= 70000 && n < 80000) {
      const base = Math.floor((n - 70000) / 10);
      return base > 0 && base < 1000 ? base : null;
    }
    return null;
  }

  function defaultScore600(m) {
    return (m.l || 0) + (m.r || 0) * 10 + (m.s ? 5 : 0);
  }

  function squadInternallyLegal600(squad, opts) {
    const species = opts.species !== false;
    const mega = opts.mega !== false;
    const megaBase = opts.megaBasePair !== false;
    if (species) {
      const seen = new Map();
      for (const m of squad) {
        const key = m.i;
        const shiny = !!m.s;
        const rec = seen.get(key);
        if (rec) {
          if (shiny) { if (rec.shiny) return false; rec.shiny = true; }
          else { if (rec.normal) return false; rec.normal = true; }
        } else {
          seen.set(key, shiny ? { normal: false, shiny: true } : { normal: true, shiny: false });
        }
      }
    }
    if (mega || megaBase) {
      let megaCount = 0;
      const bases = new Set();
      const megas = [];
      for (const m of squad) {
        const b = megaBase600(m.i);
        if (b != null) { megaCount++; megas.push(b); }
        else bases.add(m.i);
      }
      if (mega && megaCount > 1) return false;
      if (megaBase) for (const b of megas) if (bases.has(b)) return false;
    }
    return true;
  }

  function buildRule600(rule) {
    const strict = (rest, m) => squadInternallyLegal600([...rest, m], { species: true, mega: true, megaBasePair: true });
    if (typeof rule === 'function') return (rest, m) => !!rule(m, rest);
    if (rule == null) return strict;
    if (typeof rule === 'string') {
      switch (rule) {
        case 'basic':
        case 'none': return () => true;
        case 'species': return (rest, m) => squadInternallyLegal600([...rest, m], { species: true, mega: false, megaBasePair: false });
        case 'mega': return (rest, m) => squadInternallyLegal600([...rest, m], { species: false, mega: true, megaBasePair: true });
        default: return strict;
      }
    }
    if (typeof rule === 'object') {
      const opts = {
        species: rule.species !== false,
        mega: rule.mega !== false,
        megaBasePair: rule.megaBasePair !== false
      };
      return (rest, m) => squadInternallyLegal600([...rest, m], opts);
    }
    return strict;
  }

  function uidKey600(u) { return String(u); }

  function planDisjointTeams600(mons, specs, opts = {}) {
    const owned = (Array.isArray(mons) ? mons : []).filter(m => m && m.u != null && !String(m.u).startsWith('f:'));
    if (!Array.isArray(specs) || !specs.length) {
      return { squads: [], unassignedCount: owned.length, totalScore: 0, gaps: [] };
    }
    const squads = specs.map((sp, idx) => {
      const id = sp && sp.id != null ? String(sp.id) : ('squad' + idx);
      const label = sp && sp.label != null ? String(sp.label) : id;
      const size = Math.max(0, Math.floor(num600(sp && sp.size)));
      const scoreFn = sp && typeof sp.scoreFn === 'function' ? sp.scoreFn : defaultScore600;
      const targetScore = sp && (sp.targetScore != null || sp.minScore != null)
        ? num600(sp.targetScore != null ? sp.targetScore : sp.minScore) : null;
      return { id, label, size, scoreFn, targetScore, legal: buildRule600(sp && sp.rule), members: [] };
    });
    const used = new Set();
    // Fast greedy pass (squads in spec order, best-fit legal mon first).
    for (const squad of squads) {
      const pool = owned
        .filter(m => !used.has(m.u))
        .sort((a, b) => (squad.scoreFn(b, squad) - squad.scoreFn(a, squad)) ||
          (uidKey600(a.u) < uidKey600(b.u) ? -1 : uidKey600(a.u) > uidKey600(b.u) ? 1 : 0));
      for (const m of pool) {
        if (squad.members.length >= squad.size) break;
        if (squad.legal(squad.members, m)) {
          squad.members.push(m);
          used.add(m.u);
        }
      }
    }
    // 1-swap improvement pass (mon ↔ unassigned and mon ↔ other-squad).
    let improved = true;
    while (improved) {
      improved = false;
      for (let si = 0; si < squads.length && !improved; si++) {
        const squad = squads[si];
        for (let mi = 0; mi < squad.members.length && !improved; mi++) {
          const cur = squad.members[mi];
          const curScore = squad.scoreFn(cur, squad);
          for (const cand of owned) {
            if (used.has(cand.u)) continue;
            const candScore = squad.scoreFn(cand, squad);
            if (candScore <= curScore) continue;
            const rest = squad.members.slice(0, mi).concat(squad.members.slice(mi + 1));
            if (!squad.legal(rest, cand)) continue;
            squad.members[mi] = cand;
            used.delete(cur.u); used.add(cand.u);
            improved = true; break;
          }
          if (improved) break;
          for (let tj = 0; tj < squads.length && !improved; tj++) {
            if (tj === si) continue;
            const other = squads[tj];
            for (let mj = 0; mj < other.members.length && !improved; mj++) {
              const cand = other.members[mj];
              const gain = (squad.scoreFn(cand, squad) - curScore) +
                (other.scoreFn(cur, other) - other.scoreFn(cand, other));
              if (gain <= 0) continue;
              const restS = squad.members.slice(0, mi).concat(squad.members.slice(mi + 1));
              const restO = other.members.slice(0, mj).concat(other.members.slice(mj + 1));
              if (!squad.legal(restS, cand)) continue;
              if (!other.legal(restO, cur)) continue;
              squad.members[mi] = cand;
              other.members[mj] = cur;
              improved = true; break;
            }
          }
        }
      }
    }
    // Compose results + exact gap reporting.
    const results = squads.map(squad => {
      const members = squad.members;
      const score = members.reduce((sum, m) => sum + squad.scoreFn(m, squad), 0);
      const filled = members.length;
      const missing = Math.max(0, squad.size - filled);
      const target = squad.targetScore;
      return {
        id: squad.id,
        label: squad.label,
        size: squad.size,
        members,
        score: Math.round(score * 100) / 100,
        filled,
        missing,
        targetScore: target,
        metTarget: target == null ? true : score >= target
      };
    });
    const totalScore = results.reduce((sum, r) => sum + r.score, 0);
    const unassignedCount = owned.filter(m => !used.has(m.u)).length;
    const gaps = results
      .filter(r => r.missing > 0 || (r.targetScore != null && r.score < r.targetScore))
      .map(r => {
        const short = Math.round((r.targetScore - r.score) * 100) / 100;
        const reason = r.missing > 0 && r.targetScore != null && r.score < r.targetScore
          ? '缺 ' + r.missing + ' 只未填满 · 且低于目标分 ' + short
          : r.missing > 0
            ? '缺 ' + r.missing + ' 只未填满'
            : '低于目标分 ' + short;
        return { id: r.id, label: r.label, size: r.size, filled: r.filled, missing: r.missing, score: r.score, targetScore: r.targetScore, reason };
      });
    return { squads: results, unassignedCount, totalScore: Math.round(totalScore * 100) / 100, gaps };
  }

  const api = Object.freeze({
    VERSION: '5.5.0-store581',
    globalPlan,
    project,
    renderGlobalCard,
    dailyPriority600,
    planDisjointTeams600
  });

  G.PCPStore569 = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : self);
