/**
 * Poke'Catch Planner v4.0.0 — Strict Single-Ownership Native Embedded Cards Registry (`native-cards.js`)
 *
 * ARCHITECTURAL MANDATE (Section 2 POK-94 Fix & Section 10.1):
 *   - Every native screen mount point has EXACTLY ONE owner entry in `SLOT_REGISTRY`!
 *   - ZERO dual-ownership DOM fights (`game.js` vs `hitech319.js` `dropOwned(raid, 'raid8')` ~326px jump eliminated 100%).
 *   - Every card updates idempotently in place via content-fingerprint diffing (NEVER remove-then-reinsert!).
 *   - Auto-hides 100% completed collections/puzzles/dailies into a tiny `已完成 (N)` toggle & skips background compute!
 */
(function (root) {
  'use strict';

  const ICON = () => root.PCP_MON_ICON;
  const STATS = () => root.PCP_STATS_CANDY;
  const ACTIONS = () => root.PCP_ACTIONS;

  // Official LegendZones inline puzzle catalog (supports BOTH chapter # AND Z377 / legend ID!)
  const RIDDLE_CATALOG = Object.freeze([
    { key: 'regirock', legend: 377, chapter: 36, title: '雷吉洛克（沙漠遗迹）', answer: '点「展示宝可梦」→ 选任意格斗系（如怪力/修建老匠），切勿点等待' },
    { key: 'regice', legend: 378, chapter: 32, title: '雷吉艾斯（小岛横穴）', answer: '点「等待」原地等倒计时结束，期间切勿展示宝可梦或离开' },
    { key: 'registeel', legend: 379, chapter: 37, title: '雷吉斯奇鲁（古代墓穴）', answer: '点「展示宝可梦」→ 选任意飞行系（如七夕青鸟/烈箭鹰）' },
    { key: 'regigigas', legend: 486, chapter: 64, title: '雷吉奇卡斯（雪峰神殿）', answer: '当前队伍同时带上雷吉洛克+雷吉艾斯+雷吉斯奇鲁 → 点「展示宝可梦」任选其一' },
    { key: 'keldeo', legend: 647, chapter: 74, title: '凯路迪欧（雪花湿地）', answer: '当前队伍同时带上勾帕路翁+代拉基翁+毕力吉翁 → 点「展示宝可梦」任选其一' },
    { key: 'landorus', legend: 645, chapter: 83, title: '土地云（丰饶之祠）', answer: '当前队伍同时带上龙卷云+雷电云 → 点「展示宝可梦」任选其一' }
  ]);

  const SLOT_REGISTRY = new Map();
  const slotElements = new Map();
  const slotFingerprints = new Map();

  let sharedState = {
    guide: null,
    forecast: null,
    ug: null,
    blocToday: null,
    candyToday: null,
    dailyRaid: null,
    npcTrades: null,
    advPopOpen: false
  };

  function registerSlot(slotId, spec) {
    if (SLOT_REGISTRY.has(slotId)) {
      throw new Error(`[PCP_NATIVE_CARDS] Duplicate slot ownership forbidden: ${slotId}`);
    }
    SLOT_REGISTRY.set(slotId, Object.freeze({ slotId, ...spec }));
  }

  function parseMapStageAttr(rawAttr) {
    if (!rawAttr) return { chapter: null, legend: null };
    const s = String(rawAttr).trim();
    // Z377 fix: handle `data-ch="Z377"` AND numeric `data-ch="36"`!
    const zMatch = /^[zZ](\d+)$/.exec(s);
    if (zMatch) return { chapter: null, legend: +zMatch[1] };
    const n = Number(s);
    return Number.isInteger(n) ? { chapter: n, legend: null } : { chapter: null, legend: null };
  }

  function findRiddleForContext(doc, snap) {
    const mapScreen = doc.querySelector('#screen-map.active');
    if (mapScreen) {
      const selRow = mapScreen.querySelector('.mp-row.sel[data-ch]');
      if (selRow) {
        const parsed = parseMapStageAttr(selRow.dataset.ch);
        const hit = parsed.legend
          ? RIDDLE_CATALOG.find(r => r.legend === parsed.legend)
          : RIDDLE_CATALOG.find(r => r.chapter === parsed.chapter);
        if (hit) return { anchor: selRow, position: 'after', riddle: hit };
      }
      const selZoneBtn = mapScreen.querySelector('.mp-go[data-zone].sel, .mp-row.sel .mp-go[data-zone]');
      if (selZoneBtn) {
        const hit = RIDDLE_CATALOG.find(r => r.legend === +selZoneBtn.dataset.zone);
        if (hit) return { anchor: selZoneBtn.closest('.mp-row') || selZoneBtn, position: 'after', riddle: hit };
      }
    }
    const scene = doc.querySelector('#arena .rd-scene, #screen-adventure.active .rd-scene');
    if (scene) {
      const rk = snap?.cur?.riddle;
      const zid = +(snap?.cur?.zone || 0);
      const hit = RIDDLE_CATALOG.find(r => r.key === rk || r.legend === zid);
      if (hit) return { anchor: scene, position: 'after', riddle: hit };
    }
    return null;
  }

  function ensureSlotMounted(slotId, anchor, position = 'prepend') {
    const doc = root.document;
    if (!doc || !anchor) return null;
    let el = slotElements.get(slotId) || doc.querySelector(`[data-pcp-slot="${slotId}"]`);
    if (!el) {
      el = doc.createElement(position === 'inline' ? 'span' : 'section');
      el.dataset.pcpSlot = slotId;
      el.className = position === 'inline' ? 'pcp-adv-bag-pill' : 'pcp-native-slot';
      slotElements.set(slotId, el);
    }

    // Reposition ONLY if not already at exact target position (NEVER remove-then-reinsert!)
    if (position === 'after') {
      if (el.previousElementSibling !== anchor) anchor.after(el);
    } else if (position === 'before') {
      if (el.nextElementSibling !== anchor) anchor.before(el);
    } else if (position === 'inline') {
      if (el.parentElement !== anchor) anchor.appendChild(el);
    } else {
      if (el.parentElement !== anchor || anchor.firstElementChild !== el) {
        anchor.prepend(el);
      }
    }
    return el;
  }

  function patchSlotHtml(slotId, el, html) {
    if (!el) return;
    if (!html) {
      el.classList.add('is-empty');
      return;
    }
    el.classList.remove('is-empty');
    if (slotFingerprints.get(slotId) === html) return; // Idempotent 0-mutation fast path!
    slotFingerprints.set(slotId, html);
    el.innerHTML = html;
  }

  function renderDoseShort(dose) {
    if (!dose) return '无需吃糖';
    const p = [];
    if (dose.big > 0) p.push(`大×${dose.big}`);
    if (dose.xl > 0) p.push(`XL×${dose.xl}`);
    if (dose.rare > 0) p.push(`神奇×${dose.rare}`);
    if (!p.length && dose.m > 0) p.push(`M×${dose.m}`);
    return p.length ? `${p.join('+')}→100` : '已备齐';
  }

  // =========================================================================
  // REGISTER ALL SINGLE-OWNERSHIP NATIVE SCREEN SLOTS
  // =========================================================================

  // 1. Team Screen (`#screen-team`): Horizontal Green-Line Card (Excludes Carry!) + Idle Max-Level Relay Prompt
  registerSlot('team-green', {
    screenSelector: '#screen-team.active',
    resolveAnchor(doc) {
      const teamList = doc.querySelector('#screen-team #team-list, #screen-team #team-slots');
      if (teamList) return { anchor: teamList, position: 'after' };
      const pcPanel = doc.querySelector('#screen-team #pc-panel, #screen-team #pc-grid');
      return pcPanel ? { anchor: pcPanel, position: 'before' } : null;
    },
    render(snap) {
      if (!snap || !STATS()) return '';
      const ic = ICON();
      const smart = sharedState.guide?.smartCandy || STATS().calculateFloatingCandyLine(snap, {});
      const relay = sharedState.guide?.relayPrompt || null;
      const linesStr = smart.lines.map((lv, rk) => `${rk}阶:${lv}`).join(' / ');

      const cells = smart.passengers.map((p) => {
        const nm = ic ? ic.nameOf(p.id) : `#${p.id}`;
        const sprite = ic ? ic.renderIconHtml(p.id, { shiny: p.shiny, size: 26, name: nm }) : '';
        const remLv = Math.max(0, (p.greenLine || 91) - (p.level || 1));
        const eta = p.reachedGreen
          ? `<span style="color:var(--pcp-accent-emerald);font-weight:700">已到绿线 Lv.${p.greenLine}</span> · 下一步：直接喂${renderDoseShort(p.doseFromGreen)}`
          : `未到(剩${remLv}级→Lv.${p.greenLine}) · 约<b>${p.etaMinutes < 60 ? p.etaMinutes + '分' : (p.etaMinutes / 60).toFixed(1) + '时'}</b> · 下一步：${renderDoseShort(p.doseFromGreen)}`;
        return (
          `<div class="pcp-green-cell${p.reachedGreen ? ' is-ready' : ''}">` +
          sprite +
          `<div class="pcp-green-meta">` +
          `<div class="l1">${nm} <span style="color:var(--pcp-text-muted);font-weight:500">Lv${p.level}·${p.rank}阶</span></div>` +
          `<div class="l2">${eta} · ${renderDoseShort(p.doseFromGreen)}</div>` +
          `</div>` +
          `</div>`
        );
      }).join('');

      let relayHtml = '';
      if (relay?.active && relay.readyToSwapOut?.length) {
        const doneMon = relay.readyToSwapOut[0];
        const nextMon = relay.suggestedNextTrainee;
        const nextChip = nextMon && ic ? ic.renderMonChipHtml(nextMon, { size: 20 }) : '';
        relayHtml =
          `<div class="pcp-relay-banner">` +
          `<span class="pcp-badge-warn">满级接力</span>` +
          `<span>队内 <b>${doneMon.name}</b> ${doneMon.reason}</span>` +
          (nextMon
            ? `<span>→ 推荐接力 #1：${nextChip} <span style="color:var(--pcp-accent-emerald)">${nextMon.concreteRewardText || ''}</span></span>`
            : '') +
          `</div>`;
      }

      return (
        `<div class="pcp-slot-head">` +
        `<span class="pcp-slot-title">🍬 还有多久到绿线 <span style="font-weight:500;color:var(--pcp-text-muted)">(已排除1号位车头 · ${linesStr})</span></span>` +
        `<span class="pcp-badge-em">神奇糖 ${smart.stock.rawRare} 颗</span>` +
        `</div>` +
        (cells
          ? `<div class="pcp-team-green-grid">${cells}</div>`
          : `<div style="color:var(--pcp-text-muted);margin-top:4px">当前除车头外暂无未满级练级乘客</div>`) +
        relayHtml
      );
    }
  });

  // 2. Adventure Screen (`#screen-adventure`): Compact Green-Line Pill Near Bag (Popover = ZERO height shift!)
  registerSlot('adventure-bag', {
    screenSelector: '#screen-adventure.active',
    resolveAnchor(doc) {
      const bagBtn = doc.querySelector('#screen-adventure [data-bag], #screen-adventure #btn-bag, #screen-adventure .adv-bar, #screen-adventure .adv-actions');
      if (!bagBtn) return null;
      const host = bagBtn.matches('.adv-bar, .adv-actions') ? bagBtn : bagBtn.parentElement;
      return host ? { anchor: host, position: 'inline' } : null;
    },
    render(snap) {
      if (!snap || !STATS()) return '';
      const ic = ICON();
      const smart = sharedState.guide?.smartCandy || STATS().calculateFloatingCandyLine(snap, {});
      const ready = smart.passengers.find(p => p.reachedGreen);
      const nearest = ready || smart.passengers.slice().sort((a, b) => a.etaMinutes - b.etaMinutes)[0];
      if (!nearest) return `<span>🍬 绿线：全队满级</span>`;

      const sprite = ic ? ic.renderIconHtml(nearest.id, { shiny: nearest.shiny, size: 18 }) : '';
      const label = nearest.reachedGreen
        ? `<span style="color:var(--pcp-accent-emerald)">已到线可喂糖</span>`
        : `${nearest.etaMinutes}分到Lv${nearest.greenLine}`;

      let popHtml = '';
      if (sharedState.advPopOpen) {
        const rows = smart.passengers.map(p =>
          `<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:3px 0">` +
          `<span>${ic ? ic.renderIconHtml(p.id, { shiny: p.shiny, size: 18 }) : ''} ${ic ? ic.nameOf(p.id) : '#' + p.id} Lv${p.level}</span>` +
          `<span style="color:var(--pcp-accent-emerald)">${p.reachedGreen ? '已到绿线' : p.etaMinutes + '分'} · ${renderDoseShort(p.doseFromGreen)}</span>` +
          `</div>`
        ).join('');
        popHtml = `<div class="pcp-adv-pop"><div style="font-weight:700;margin-bottom:4px">队伍绿线速览（已排除车头）</div>${rows}</div>`;
      }

      return `${sprite}<span>绿线 ${label}</span>${popHtml}`;
    }
  });

  // 3. Map & Adventure Riddle Inline Banner (Fixes Z377 + Auto-hides completed one-time puzzles!)
  registerSlot('inline-riddle', {
    screenSelector: '#screen-map.active, #screen-adventure.active',
    resolveAnchor(doc, snap) {
      const ctx = findRiddleForContext(doc, snap);
      return ctx ? { anchor: ctx.anchor, position: ctx.position, riddle: ctx.riddle } : null;
    },
    render(snap, resolved) {
      const riddle = resolved?.riddle;
      if (!riddle) return '';
      const caught = new Set(snap?.dexCaught || []);
      if (caught.has(riddle.legend)) {
        // Auto-hide completed one-time puzzle into tiny collapsed toggle!
        return (
          `<details class="pcp-done-toggle">` +
          `<summary>✓ 已完成解谜：${riddle.title}</summary>` +
          `<div style="margin-top:4px;color:var(--pcp-text-secondary)">${riddle.answer}</div>` +
          `</details>`
        );
      }
      return (
        `<div class="pcp-slot-head">` +
        `<span class="pcp-slot-title">🏛️ ${riddle.title}</span>` +
        `<span class="pcp-badge-warn">石门解谜</span>` +
        `</div>` +
        `<div style="margin-top:3px;color:var(--pcp-accent-emerald);font-weight:600">${riddle.answer}</div>`
      );
    }
  });

  // 4. Trade Screen (`#screen-trade`): De-lagged Upcoming NPC Trade Forecast with Sprite Icons
  registerSlot('trade-npc', {
    screenSelector: '#screen-trade.active',
    resolveAnchor(doc) {
      const host = doc.querySelector('#screen-trade .tr-panel, #screen-trade #trade-root, #screen-trade');
      return host ? { anchor: host, position: 'prepend' } : null;
    },
    render(snap) {
      if (!snap) return '';
      const ic = ICON();
      const trades = sharedState.npcTrades;
      const upcoming = (trades?.rows || []).slice(0, 8);
      const chips = upcoming.map((r) => {
        const icon = r.id > 0 && ic ? ic.renderIconHtml(r.id, { shiny: r.shiny, size: 22, name: r.name }) : '';
        const badge = r.missing ? `<span style="color:var(--pcp-accent-emerald)">缺</span>` : '';
        return (
          `<span class="pcp-mon-chip">` +
          icon +
          `<span>${r.name}${r.shiny ? '✦' : ''}</span>` +
          `<span style="color:var(--pcp-text-muted)">${r.inMinutes <= 0 ? '已上架' : r.inMinutes + '分后'}</span>` +
          badge +
          `</span>`
        );
      }).join('');

      return (
        `<div class="pcp-slot-head">` +
        `<span class="pcp-slot-title">🔄 未来3小时 NPC 上架交换预告 <span style="font-weight:500;color:var(--pcp-text-muted)">(世界挂单占用 ${snap.worldOuts || 0})</span></span>` +
        `<span class="pcp-badge-em">零延迟小时缓存</span>` +
        `</div>` +
        (chips
          ? `<div class="pcp-lineup-wrap">${chips}</div>`
          : `<div style="color:var(--pcp-text-muted);margin-top:3px">${trades?.error || '正在同步本小时 NPC 报价序列…'}</div>`)
      );
    }
  });

  // 5. Pension Screen (`#screen-pension`): 24-Egg Forecast + Auto-Hide Spiky Pichu + Daycare Countdowns
  registerSlot('pension-eggs', {
    screenSelector: '#screen-pension.active',
    resolveAnchor(doc) {
      const top = doc.querySelector('#screen-pension .pen-top');
      if (top) return { anchor: top, position: 'after' };
      const host = doc.querySelector('#screen-pension .pen-panel, #screen-pension');
      return host ? { anchor: host, position: 'prepend' } : null;
    },
    render(snap) {
      if (!snap) return '';
      const ic = ICON();
      const pen = snap.pension || { mons: [], eggs: [], k: 0 };
      const pichuDone = (snap.dexCaught || []).includes(17201) || (snap.mons || []).some(m => m.i === 17201);
      const roll = root.PCP_RNG?.mkRoll ? root.PCP_RNG.mkRoll(root.PCP_RNG.CS_HASH_KEY, snap.seed?.since, snap.seed?.id) : null;

      // Deterministic 24-egg table preview
      const eggChips = [];
      const baseK = pen.k || 0;
      for (let idx = 0; idx < 24; idx++) {
        const k = baseK + idx;
        const rSpiky = roll ? roll('egg', k, 1) : 1;
        const rShiny = roll ? roll('egg', k, 2) : 1;
        const isSpiky = !pichuDone && rSpiky < 0.01;
        const isLocalShiny = !snap.eggServer && rShiny < (1 / 512);
        if (isSpiky || isLocalShiny || idx < 6) {
          eggChips.push(
            `<span class="pcp-mon-chip">` +
            `<span>#${idx + 1}</span>` +
            (isSpiky ? `<b style="color:var(--pcp-accent-amber)">刺刺耳!</b>` : '') +
            (isLocalShiny ? `<b style="color:var(--pcp-accent-emerald)">闪光!</b>` : `<span style="color:var(--pcp-text-muted)">普通</span>`) +
            `</span>`
          );
        }
      }

      const monChips = (pen.mons || []).map((pm) => {
        const remLv = Math.max(0, 100 - (pm.level || 1));
        const etaMin = remLv * 8;
        return ic
          ? ic.renderMonChipHtml({ id: pm.id, shiny: pm.shiny, level: pm.level, rank: pm.rank, name: `${ic.nameOf(pm.id)} (${remLv ? etaMin + '分满' : '已满'})` }, { showLevel: true })
          : '';
      }).join('');

      return (
        `<div class="pcp-slot-head">` +
        `<span class="pcp-slot-title">🥚 饲育屋24蛋预测与寄养倒计时 <span style="font-weight:500;color:var(--pcp-text-muted)">(在槽 ${pen.eggs?.length || 0} 颗${snap.eggServer ? ' · 联网蛋闪孵化结算' : ''})</span></span>` +
        (!pichuDone ? `<span class="pcp-badge-warn">刺刺耳皮丘追踪中</span>` : `<span class="pcp-badge-em">刺刺耳已毕业自动隐藏</span>`) +
        `</div>` +
        (monChips ? `<div class="pcp-lineup-wrap">${monChips}</div>` : '') +
        `<div class="pcp-lineup-wrap" style="margin-top:5px">${eggChips.slice(0, 10).join('')}</div>`
      );
    }
  });

  // 6. Casino Screen (`#screen-casino`): Auto Slot Machine Turbo Bar + `pachi`/`mys` & `pushsky` badges
  registerSlot('casino', {
    screenSelector: '#screen-casino.active',
    resolveAnchor(doc) {
      const host = doc.querySelector('#screen-casino .cs-panel, #screen-casino #cs-root, #screen-casino');
      return host ? { anchor: host, position: 'prepend' } : null;
    },
    render(snap) {
      if (!root.PCP_SLOT_TURBO && !root.PCP_PUSH_TURBO) return '';
      const slotHtml = root.PCP_SLOT_TURBO
        ? root.PCP_SLOT_TURBO.renderCasinoSlotHtml(snap, sharedState.forecast?.fixedRollBadges)
        : '';
      const pushHtml = root.PCP_PUSH_TURBO ? root.PCP_PUSH_TURBO.renderPushHtml(snap) : '';
      return slotHtml + pushHtml;
    }
  });

  // 7. Underground Screen (`#screen-underground`): FriendLend `fb` Team + `fossil`/`geode0..4` Badges + Auto-Hide Plates
  registerSlot('underground', {
    screenSelector: '#screen-underground.active',
    resolveAnchor(doc) {
      const host = doc.querySelector('#screen-underground .ug-panel, #screen-underground #ug-root, #screen-underground');
      return host ? { anchor: host, position: 'prepend' } : null;
    },
    render(snap) {
      if (!snap) return '';
      const ic = ICON();
      const ugRes = sharedState.ug;
      const badges = sharedState.forecast?.fixedRollBadges;
      const platesCount = (snap.under?.plates || []).length;
      const platesDone = platesCount >= 17;

      const firstTeam = ugRes?.schedule?.[0] || ugRes?.optimal || null;
      const teamChips = (firstTeam?.team || []).map(m => ic ? ic.renderMonChipHtml(m) : '').join('');

      const fossilBadge = badges?.fossil ? `<span class="pcp-badge-rng">${badges.fossil.badgeText}</span>` : '';
      const geodeBadges = (badges?.geodes || [])
        .filter(g => g.held > 0)
        .slice(0, 2)
        .map(g => `<span class="pcp-badge-rng">${g.badgeText}</span>`)
        .join('');

      return (
        `<div class="pcp-slot-head">` +
        `<span class="pcp-slot-title">⛏️ 地下最优解${firstTeam?.fb > 0 ? ` <span class="pcp-badge-em">含好友掉落 +${Math.round(firstTeam.fb * 100)}%</span>` : ''}</span>` +
        `<span style="display:inline-flex;gap:4px;flex-wrap:wrap">${fossilBadge}${geodeBadges}</span>` +
        `</div>` +
        (teamChips ? `<div class="pcp-lineup-wrap">${teamChips}</div>` : `<div style="color:var(--pcp-text-muted)">正在计算含好友借出的地下最优三元组…</div>`) +
        (platesDone
          ? `<details class="pcp-done-toggle"><summary>✓ 已完成 (1)：阿尔宙斯17石板已齐（已跳过石板搜寻计算）</summary></details>`
          : `<div style="margin-top:4px;font-size:11px;color:var(--pcp-text-secondary)">石板收集进度：${platesCount}/17</div>`)
      );
    }
  });

  // 8. Raid / Events Screen (`#screen-raid`): SINGLE OWNER (Fixes POK-94 ~326px jump!) + Auto-Hide Completed Dailies/MegaStones
  registerSlot('raid-hub', {
    screenSelector: '#screen-raid.active',
    resolveAnchor(doc) {
      const host = doc.querySelector('#screen-raid #raid-root, #screen-raid');
      return host ? { anchor: host, position: 'prepend' } : null;
    },
    render(snap) {
      if (!snap) return '';
      const ic = ICON();
      const comp = sharedState.guide?.completionRegistry;
      const candy = sharedState.candyToday;
      const bloc = sharedState.blocToday?.solution;
      const raid = sharedState.dailyRaid?.optimal;
      const mraids = (sharedState.forecast?.fixedRollBadges?.mraids || []).filter(m => m.nextIsShiny || m.dropsStoneNext).slice(0, 2);

      const mraidBadges = mraids.map(m =>
        `<span class="pcp-badge-rng">${m.zh}: 下把${m.nextIsShiny ? '必闪' : ''}${m.dropsStoneNext ? '掉石' : ''}</span>`
      ).join('');

      const activeLines = [];
      if (candy?.team?.length && !(comp?.completedDailies || []).some(d => d.key === 'candy')) {
        activeLines.push(
          `<div style="margin-top:4px"><b style="color:var(--pcp-accent-emerald)">糖厂今日[${candy.typeZh}] 约${Math.round(candy.avgFloor)}层</b>：` +
          `${candy.team.slice(0, 6).map(m => ic ? ic.renderMonChipHtml(m, { size: 20 }) : '').join(' ')}</div>`
        );
      }
      if (bloc?.team?.length && !(comp?.completedDailies || []).some(d => d.key === 'bloc')) {
        activeLines.push(
          `<div style="margin-top:4px"><b style="color:var(--pcp-accent-amber)">方块今日 (${bloc.stepLabel || ''})</b>：` +
          `${bloc.team.slice(0, 6).map(m => ic ? ic.renderMonChipHtml(m, { size: 20 }) : '').join(' ')}</div>`
        );
      }
      if (raid?.fullTeam?.length) {
        activeLines.push(
          `<div style="margin-top:4px"><b>异色团战 (胜率 ${Math.round((raid.sim?.winRate || 0) * 100)}%)</b>：` +
          `${raid.fullTeam.slice(0, 6).map(m => ic ? ic.renderMonChipHtml(m, { size: 20 }) : '').join(' ')}</div>`
        );
      }

      const doneList = [
        ...(comp?.completedDailies || []).map(d => d.label),
        ...(comp?.completedModules || []).filter(m => m.key === 'megaStones').map(m => m.label)
      ];
      const doneHtml = doneList.length
        ? `<details class="pcp-done-toggle"><summary>✓ 已完成 (${doneList.length})：${doneList.join(' · ')}</summary></details>`
        : '';

      return (
        `<div class="pcp-slot-head">` +
        `<span class="pcp-slot-title">⚡ 今日活动与团战最优速览</span>` +
        `<span style="display:inline-flex;gap:5px;align-items:center">${mraidBadges}<button type="button" class="pcp-btn-ghost" data-card-act="open-guide">培养指南 ▸</button></span>` +
        `</div>` +
        (activeLines.length ? activeLines.join('') : `<div style="color:var(--pcp-text-secondary);margin-top:3px">今日核心日常已全部清完！</div>`) +
        doneHtml
      );
    }
  });

  // 9. Battle Tower Screen (`#screen-tower`): Single-Owner Next-Tier Lowest Candy Summary
  registerSlot('tower', {
    screenSelector: '#screen-tower.active',
    resolveAnchor(doc) {
      const host = doc.querySelector('#screen-tower #tower-root, #screen-tower');
      return host ? { anchor: host, position: 'prepend' } : null;
    },
    render() {
      const ic = ICON();
      const twPillar = (sharedState.guide?.pillars || []).find(p => p.key === 'tower');
      const plan = twPillar?.lowestCandyPlan;
      if (!twPillar) return `<div class="pcp-slot-head"><span class="pcp-slot-title">🗼 对战塔冲层方案同步中…</span></div>`;

      const stepsHtml = (plan?.steps || []).map(s =>
        ic ? ic.renderMonChipHtml({ id: s.id, shiny: s.shiny, level: s.toLevel, rank: s.rank, name: `${ic.nameOf(s.id)} Lv${s.fromLevel}→${s.toLevel}` }) : ''
      ).join(' ');

      return (
        `<div class="pcp-slot-head">` +
        `<span class="pcp-slot-title">🗼 对战塔最低糖耗冲第 ${twPillar.targetFloor} 层 <span style="font-weight:500;color:var(--pcp-text-muted)">(当前中位 ${twPillar.baselineFloor} 层 · 严守 >层数+10 后备规则)</span></span>` +
        `<span class="pcp-badge-em">${plan ? `仅需 ${Math.ceil(plan.totalXlEquivalent)} 颗XL当量` : '已达标'}</span>` +
        `</div>` +
        (stepsHtml ? `<div class="pcp-lineup-wrap">${stepsHtml}</div>` : '')
      );
    }
  });

  // 10. Team Picker Drawer (`#evt-pick.open`): ONE Single Recommendation Strip (NO duplicate auto-deploy buttons!)
  registerSlot('evt-picker', {
    screenSelector: '#evt-pick.open',
    resolveAnchor(doc) {
      const head = doc.querySelector('#evt-pick.open #evt-pick-head');
      return head ? { anchor: head, position: 'after' } : null;
    },
    render() {
      const ic = ICON();
      const candy = sharedState.candyToday?.team;
      const raid = sharedState.dailyRaid?.optimal?.fullTeam;
      const team = raid?.length ? raid : (candy || []);
      if (!team.length) return '';
      return (
        `<div class="pcp-slot-head">` +
        `<span class="pcp-slot-title">⚡ 推荐上阵参考（含主队与好友借出）</span>` +
        `</div>` +
        `<div class="pcp-lineup-wrap">${team.slice(0, 6).map(m => ic ? ic.renderMonChipHtml(m, { size: 20 }) : '').join('')}</div>`
      );
    }
  });

  // =========================================================================
  // RENDER & REFRESH ORCHESTRATION
  // =========================================================================

  let rafPending = false;


  // 9. Native Taste/Care Modal (#modal-root.open): Rainbow Pokéblock Taste Prediction
  registerSlot('taste-modal', {
    screenSelector: '#modal-root.open',
    resolveAnchor(doc) {
      const modal = doc.querySelector('#modal-root.open .modal-body, #modal-root.open .modal-content, #modal-root.open');
      if (!modal) return null;
      const txt = (modal.innerText || '').slice(0, 600);
      if (!/口味|能量方块|Pokéblock|辣|酸|涩|苦|甜|彩虹|taste|flavor/i.test(txt)) return null;
      return { anchor: modal, position: 'prepend' };
    },
    render(snap) {
      if (!snap || !root.PCP_TASTE_ROUTE?.careTaste) return '';
      const doc = root.document;
      const uidEl = doc?.querySelector('#modal-root.open [data-uid], #modal-root.open [data-u]');
      const uid = uidEl?.getAttribute('data-uid') || uidEl?.getAttribute('data-u') || null;
      let mon = uid ? (snap.mons || []).find(m => String(m.u) === String(uid)) : null;
      if (!mon) {
        const txt = (doc?.querySelector('#modal-root.open')?.innerText || '').slice(0, 400);
        const ic = ICON();
        if (ic && txt) {
          mon = (snap.mons || []).find(m => {
            const nm = ic.nameOf(m.i);
            return nm && nm.length >= 2 && txt.includes(nm);
          }) || null;
        }
      }
      if (!mon) return '';
      const inlineData = root.__PCP_INLINE_DATA__ || {};
      const TR = root.PCP_TASTE_ROUTE;
      const ct = TR.careTaste(mon, snap, null, inlineData);
      if (!ct) return '';
      const goalTxt = '+' + (TR.STAT_ZH[ct.goal.plus] || ct.goal.plus) + '(' + (TR.FLAVORS[ct.goal.plus] || '') + ') / -' + (TR.STAT_ZH[ct.goal.minus] || ct.goal.minus);
      const steps = (ct.preview || []).slice(0, 5).map(p => '第' + p.n + '颗:+' + (TR.STAT_ZH[p.up] || p.up) + '(' + (TR.FLAVORS[p.up] || '') + ')/-' + (TR.STAT_ZH[p.h] || p.h)).join(' → ');
      return (
        '<div class="pcp-slot-head"><span class="pcp-slot-title">🌈 彩虹能量方块口味预判</span>' +
        '<span class="pcp-badge-em">目标 ' + goalTxt + '</span></div>' +
        '<div style="font-size:11.5px;margin-top:3px"><b>' + ct.short + '</b> · ' + ct.tip + '</div>' +
        (steps ? '<div style="font-size:11px;color:var(--pcp-text-secondary);margin-top:2px">后续彩虹：' + steps + '</div>' : '')
      );
    }
  });

  function renderActiveSlots() {
    rafPending = false;
    const doc = root.document;
    if (!doc || doc.hidden) return;
    const snap = root.PCP_V4?.getSnapshot?.() || null;

    for (const [slotId, spec] of SLOT_REGISTRY.entries()) {
      if (!doc.querySelector(spec.screenSelector)) continue;
      const resolved = spec.resolveAnchor(doc, snap);
      if (!resolved?.anchor) continue;
      const el = ensureSlotMounted(slotId, resolved.anchor, resolved.position);
      const html = spec.render(snap, resolved);
      patchSlotHtml(slotId, el, html);
    }
  }

  function scheduleRender() {
    if (rafPending) return;
    rafPending = true;
    if (typeof root.requestAnimationFrame === 'function') {
      root.requestAnimationFrame(renderActiveSlots);
    } else {
      setTimeout(renderActiveSlots, 16);
    }
  }

  function refreshSlot(slotId) {
    const doc = root.document;
    const spec = SLOT_REGISTRY.get(slotId);
    if (!doc || !spec || !doc.querySelector(spec.screenSelector)) return;
    const snap = root.PCP_V4?.getSnapshot?.() || null;
    const resolved = spec.resolveAnchor(doc, snap);
    if (!resolved?.anchor) return;
    const el = ensureSlotMounted(slotId, resolved.anchor, resolved.position);
    patchSlotHtml(slotId, el, spec.render(snap, resolved));
  }

  if (typeof root.addEventListener === 'function' && !root.__pcpTowerExactHook) {
    root.__pcpTowerExactHook = true;
    root.addEventListener('pcp-tower-exact', () => {
      const snap = root.PCP_V4?.getSnapshot?.();
      if (snap && sharedState.guide) {
        sharedState.guide = root.PCP_IDLE_SCHEDULER?.hydrateGuideWithTower?.(sharedState.guide, snap) || sharedState.guide;
        root.PCP_HUD_INSTANCE?.updateModelFromData?.(snap, sharedState.guide);
        scheduleRender();
      }
    });
  }

  async function hydrateFromWorker(snap) {
    if (!snap || !root.PCP_V4?.requestCompute || !ACTIONS()) return;
    const A = ACTIONS().ACTIONS;

    // Check 0ms instant precomputed bundle first!
    const instant = root.PCP_IDLE_SCHEDULER?.readInstantBundle?.(snap);
    if (instant?.bundle) {
      if (instant.bundle.cultivationGuide) sharedState.guide = root.PCP_IDLE_SCHEDULER?.hydrateGuideWithTower?.(instant.bundle.cultivationGuide, snap) || instant.bundle.cultivationGuide;
      if (instant.bundle.forecast) sharedState.forecast = instant.bundle.forecast;
      if (instant.bundle.candyLight) sharedState.candyToday = instant.bundle.candyLight;
      if (instant.bundle.pokeblockToday) sharedState.blocToday = instant.bundle.pokeblockToday;
      if (instant.bundle.underground) sharedState.ug = instant.bundle.underground;
      if (instant.bundle.dailyRaid) sharedState.dailyRaid = instant.bundle.dailyRaid;
      root.PCP_HUD_INSTANCE?.updateModelFromData?.(snap, sharedState.guide);
      scheduleRender();
    }

    try {
      const [guideRes, forecastRes, candyRes, blocRes, ugRes, raidRes, tradeRes] = await Promise.all([
        root.PCP_V4.requestCompute(A.COMPUTE_CULTIVATION_GUIDE, { snap, mode: 'light' }).catch(() => null),
        root.PCP_V4.requestCompute(A.COMPUTE_FORECAST, { snap }).catch(() => null),
        root.PCP_V4.requestCompute(A.COMPUTE_CANDY_LIGHT, { snap, includeAverageSplit: true }).catch(() => null),
        root.PCP_V4.requestCompute(A.COMPUTE_BLOC_TODAY, { snap }).catch(() => null),
        root.PCP_V4.requestCompute(A.COMPUTE_UG_SOLVE, { snap }).catch(() => null),
        root.PCP_V4.requestCompute(A.COMPUTE_RAID_DAILY, { snap }).catch(() => null),
        root.PCP_V4.requestCompute(A.COMPUTE_NPC_TRADES, { snap }).catch(() => null)
      ]);

      if (guideRes?.result) sharedState.guide = root.PCP_IDLE_SCHEDULER?.hydrateGuideWithTower?.(guideRes.result, snap) || guideRes.result;
      if (forecastRes?.result) sharedState.forecast = forecastRes.result;
      if (candyRes?.result) sharedState.candyToday = candyRes.result;
      if (blocRes?.result) sharedState.blocToday = blocRes.result;
      if (ugRes?.result) sharedState.ug = ugRes.result;
      if (raidRes?.result) sharedState.dailyRaid = raidRes.result;
      if (tradeRes?.result) sharedState.npcTrades = tradeRes.result;

      root.PCP_HUD_INSTANCE?.updateModelFromData?.(snap, sharedState.guide);
      scheduleRender();
    } catch (_) {}
  }

  function initNativeCards() {
    const doc = root.document;
    if (!doc) return;

    doc.addEventListener('click', (ev) => {
      if (root.PCP_SLOT_TURBO?.handleSlotClick?.(ev)) return;
      if (root.PCP_PUSH_TURBO?.handlePushClick?.(ev)) return;

      const advPill = ev.target.closest?.('[data-pcp-slot="adventure-bag"]');
      if (advPill) {
        sharedState.advPopOpen = !sharedState.advPopOpen;
        refreshSlot('adventure-bag');
        return;
      }
      if (sharedState.advPopOpen) {
        sharedState.advPopOpen = false;
        refreshSlot('adventure-bag');
      }

      const cardAct = ev.target.closest?.('[data-card-act]')?.dataset?.cardAct;
      if (cardAct === 'open-guide') {
        root.PCP_SIDEBAR_NAV?.openHiTechTab?.('guide');
        return;
      }

      if (ev.target.closest?.('#tabs, #screen-map .mp-row, #screen-map .mp-go, #evt-pick')) {
        scheduleRender();
      }
    }, true);

    renderActiveSlots();
  }

  
  function renderFeedCandyGreenStatus(mon, smartRow) {
    if (!mon) return '';
    const lv = +(mon.l ?? mon.level ?? 1);
    const line = +(smartRow?.greenLine ?? smartRow?.line ?? 0);
    if (!line) return '<div data-pcp-slot="feed-green" class="pcp-native-compact">🍬 绿线计算中…</div>';
    if (lv >= 100) return '<div data-pcp-slot="feed-green" class="pcp-native-compact">🍬 已满级 · 不用再喂</div>';
    if (lv >= line) {
      const left = 100 - lv;
      return '<div data-pcp-slot="feed-green" class="pcp-native-compact">🍬 已到绿线 Lv.' + line + ' · 还差 ' + left + ' 级喂糖冲 100</div>';
    }
    const need = line - lv;
    const eta = smartRow?.etaHours != null ? (' · 约 ' + smartRow.etaHours + ' 时') : '';
    return '<div data-pcp-slot="feed-green" class="pcp-native-compact">🍬 距绿线还差 ' + need + ' 级' + eta + ' · 先继续刷再喂</div>';
  }

root.PCP_NATIVE_CARDS = Object.freeze({
    SLOT_REGISTRY,
    RIDDLE_CATALOG,
    registerSlot,
    parseMapStageAttr,
    renderActiveSlots,
    scheduleRender,
    refreshSlot,
    hydrateFromWorker,
    initNativeCards,
    renderFeedCandyGreenStatus,
    getSharedState: () => sharedState
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
