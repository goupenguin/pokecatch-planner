/* 4.0.3 培养指南 + 空闲预计算调度：接入 3.0.15 原界面，不换壳。
   五玩法（能量方块、糖果工厂、对战塔、下一个团体战首领六档、每日活动/闪光团体战）。
   只列严格正收益；普通与异色分开排；前 1/2/3 合练用真实联合阵容；空缓存绝不冒充已算过。 */
(function (G) {
  'use strict';
  const STAGES = ['精英 I', '精英 II', '精英 III', '精英 IV', '精英 V', '异色捕获'];
  const MEGA_IDS = [71501, 73801, 73821, 77191, 71502, 73841, 73811, 73831];
  const MEGA_NAMES = {
    71501: '超级超梦X', 73801: '超级拉帝亚斯', 73821: '原始盖欧卡', 77191: '超级蒂安希',
    71502: '超级超梦Y', 73841: '超级烈空坐', 73811: '超级拉帝欧斯', 73831: '原始固拉多'
  };
  const TASTE_ZH = { atk: '辣味（红）', def: '涩味（黄）', spa: '酸味（粉）', spd: '苦味（绿）', spe: '甜味（蓝）' };
  const TYPE_ZH = {
    normal: '一般', fire: '火', water: '水', grass: '草', electric: '电', ice: '冰', fighting: '格斗',
    poison: '毒', ground: '地面', flying: '飞行', psychic: '超能力', bug: '虫', rock: '岩石',
    ghost: '幽灵', dragon: '龙', dark: '恶', steel: '钢', fairy: '妖精'
  };
  const REGION_ZH = { kanto: '关都', johto: '城都', hoenn: '丰缘', sinnoh: '神奥', unova: '合众', kalos: '卡洛斯' };
  const CACHE_KEY = 'pcp-guide403-cache-v1';

  const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pct = (w) => (!w && w !== 0) ? '—' : (w <= 0 ? '0%' : w < 0.01 ? '不到 1%' : Math.round(w * 100) + '%');
  const spr = (id, shiny) => 'https://pokecatch-online.app/assets/pokemon/' + (shiny ? 'shiny/' : '') + id + '.png';
  const fmt2 = (n) => String(Math.round((+n || 0) * 100) / 100);

  function friendMons(snap) {
    const offers = (snap && snap.friendLend && snap.friendLend.offers) || (G.__pcpFriends403 && G.__pcpFriends403.offers) || [];
    return offers.filter((m) => m && !m.lock).map((m) => ({
      u: m.u, i: m.i, l: m.l, r: m.r, s: m.s, taste: m.taste, w: 'box',
      lent: m.lent, fm: m.fm || 1, fb: m.fb || 0, fl: m.fl || 0, friend: 1
    }));
  }

  function poolOwn(snap) {
    return (snap && snap.mons || []).filter((m) => !m.w || m.w === 'box');
  }

  function labelOf(m, sp) {
    const n = (sp && sp[m.i] && sp[m.i].n) || ('#' + m.i);
    return (m.s ? '✨' : '') + n + (m.friend ? '（借）' : '');
  }

  function parisDay(d = new Date()) {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); }
    catch (_) { return d.toISOString().slice(0, 10); }
  }

  function weekMonday(dayStr) {
    const d = dayStr || parisDay();
    const t = Date.parse(d + 'T12:00:00Z');
    const dow = new Date(t).getUTCDay();
    const back = (dow + 6) % 7;
    return new Date(t - back * 864e5).toISOString().slice(0, 10);
  }

  function cacheKeyOf(snap, day) {
    const mons = (snap && snap.mons) || [];
    const friends = friendMons(snap);
    let h = 2166136261;
    const mix = (str) => { for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); };
    mix(String(day || '') + '|' + mons.length + '|');
    for (let i = 0; i < mons.length; i += Math.max(1, Math.floor(mons.length / 40))) {
      const m = mons[i];
      mix(m.u + ':' + m.l + ':' + (m.r || 0) + ':' + (m.s ? 1 : 0) + ';');
    }
    mix('|f:' + friends.map((f) => f.u).join(','));
    return (day || '') + ':' + (h >>> 0).toString(36);
  }

  function readPersistCache(sig) {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.sig !== sig) return {};
      return parsed.data || {};
    } catch (_) { return {}; }
  }

  function writePersistCache(sig, kind, val) {
    try {
      let cur = { sig, data: {} };
      try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (raw) {
          const p = JSON.parse(raw);
          if (p && p.sig === sig && p.data) cur = p;
        }
      } catch (_) {}
      cur.data[kind] = val;
      cur.at = Date.now();
      localStorage.setItem(CACHE_KEY, JSON.stringify(cur));
    } catch (_) {}
  }

  function nextMega(snap) {
    const bridge = (snap && snap.friendLend && snap.friendLend.mega) || (G.__pcpFriends403 && G.__pcpFriends403.mega) || null;
    const df = G.__pcpDayFile403 || null;
    const day = (df && df.day) || (G.PCP && G.PCP.ugDate ? G.PCP.ugDate() : parisDay());
    const prog = snap && snap.program8;

    function cleared(bid) {
      const elite = snap && snap.elite && (snap.elite[bid] || snap.elite[String(bid)]);
      if (!elite) return false;
      const caught = !!(elite.mc && elite.mc.caught) || (elite.got && elite.got[1] === 'capture');
      const shiny = !!(elite.cx && (elite.cx.caught || elite.cx.won));
      return caught && shiny;
    }

    if (bridge && bridge.id && MEGA_IDS.includes(+bridge.id)) {
      const bid = +bridge.id;
      const megaNext = (snap && snap.friendLend && snap.friendLend.megaNext) || (G.__pcpFriends403 && G.__pcpFriends403.megaNext) || (df && df.megaNext) || null;
      if (!bridge.next && cleared(bid) && megaNext && MEGA_IDS.includes(+megaNext.boss)) {
        return { bid: +megaNext.boss, source: 'dayfile-megaNext', week: megaNext.week, step: null, closed: false, why: '本周首领异色已捕获，改看下周', name: MEGA_NAMES[+megaNext.boss] };
      }
      return {
        bid,
        source: bridge.next ? 'megaRaid.next' : (bridge.closed ? 'megaRaid.closed-week' : 'megaRaid.this-week'),
        week: bridge.week,
        step: bridge.step,
        closed: !!bridge.closed,
        why: bridge.next ? '游戏 MegaRaid.next（来自 DayFile.megaNext）' : '游戏本周首领',
        name: MEGA_NAMES[bid]
      };
    }

    if (df && df.megaNext && MEGA_IDS.includes(+df.megaNext.boss) && df.mega && cleared(+df.mega.boss)) {
      return { bid: +df.megaNext.boss, source: 'dayfile-megaNext', week: df.megaNext.week, step: null, closed: false, why: '本周 DayFile 首领已打完，改看下周', name: MEGA_NAMES[+df.megaNext.boss] };
    }
    if (df && df.mega && MEGA_IDS.includes(+df.mega.boss)) {
      const bid = +df.mega.boss;
      const dow = day ? new Date(day + 'T12:00:00Z').getUTCDay() : -1;
      if (dow !== 2 && df.megaNext && MEGA_IDS.includes(+df.megaNext.boss)) {
        return { bid: +df.megaNext.boss, source: 'dayfile-megaNext', week: df.megaNext.week, step: null, closed: true, why: '今天不是巴黎周二开放日，下一场用 DayFile.megaNext', name: MEGA_NAMES[+df.megaNext.boss] };
      }
      return { bid, source: 'dayfile-mega', week: df.mega.week, step: null, closed: false, why: 'DayFile.mega 本周首领', name: MEGA_NAMES[bid] };
    }

    if (prog && day && prog.day === day && MEGA_IDS.includes(+prog.mega)) {
      return { bid: +prog.mega, source: 'program8-today', week: day, step: null, closed: false, name: MEGA_NAMES[+prog.mega] };
    }

    if (day) {
      const t = Date.parse(day + 'T12:00:00Z');
      const dow = new Date(t).getUTCDay();
      const back = (dow - 2 + 7) % 7;
      const tue = new Date(t - back * 864e5).toISOString().slice(0, 10);
      const ae = Math.round((Date.parse(tue) - Date.parse('2026-12-01')) / (7 * 864e5));
      const bid = MEGA_IDS[((ae % 8) + 8) % 8];
      return { bid, source: 'local-rotation-fallback', week: tue, step: null, closed: true, why: '未读到 DayFile/页面桥，本地轮换可能与线上不一致', name: MEGA_NAMES[bid] };
    }
    return null;
  }

  function* stageReports(bid, snap, team, alt) {
    const C = G.PCC;
    if (!C || !C.trials304) return;
    const sh = C.shinyCtx(snap);
    const rules = C.candyRules ? C.candyRules(snap, G.D || {}) : { cap: 100, amount: { big: 30000 } };
    for (const x of C.trials304(bid, snap, sh, team, alt || [], rules)) yield x;
  }

  async function ensureBattleData403() {
    const C = G.PCC;
    const base = (G.PCP_DATA_BASE || 'data/');
    const need = ['species', 'moves', 'bloc', 'boss', 'guides', 'taste', 'evo', 'live', 'mega'];
    const payload = {};
    await Promise.all(need.map(async (n) => {
      try {
        if (G.D && G.D[n]) { payload[n] = G.D[n]; return; }
        const r = await fetch(base + n + '.json');
        if (r.ok) payload[n] = await r.json();
      } catch (_) {}
    }));
    if (!G.__pcpDayFile403) {
      try {
        const r = await fetch(base + 'dayfile-snapshot.json');
        if (r.ok) G.__pcpDayFile403 = Object.assign({ at: Date.now() }, await r.json());
      } catch (_) {}
    }
    try {
      if (C && C.setData) C.setData(payload);
      if (G.D) Object.assign(G.D, payload); else G.D = payload;
      if (G.PCB && payload.bloc) { G.PCB.set(payload.bloc); if (payload.moves) G.PCB.setMoves(payload.moves); }
      if (G.PCF && payload.bloc && payload.moves && payload.species && payload.evo) G.PCF.set(payload.bloc, payload.moves, payload.species, payload.evo);
    } catch (_) {}
  }

  async function runMegaStages(root, snap, sp) {
    await ensureBattleData403();
    sp = (sp && Object.keys(sp).length ? sp : null) || (G.D && G.D.species && G.D.species.sp) || {};
    const next = nextMega(snap);
    const box = root.querySelector('[data-guide-mega]');
    if (!box) return;
    if (!next) {
      box.innerHTML = '<p class="sub">还没读到下一个团体战首领。</p>';
      return;
    }
    const name = (sp && sp[next.bid] && sp[next.bid].n) || next.name || ('#' + next.bid);
    const zh = ((G.D && G.D.guides && G.D.guides.megaRaids) || []).find((x) => +x.foe === next.bid);
    const title = (zh && zh.zh) || name;
    const own = poolOwn(snap);
    const friends = friendMons(snap);
    const C = G.PCC;
    let team = [];
    let alt = [];
    try {
      if (C && C.bossTeam) {
        const sh = C.shinyCtx(snap);
        const pool = [...own, ...friends];
        const pick = (rec, poolX) => (rec && rec.team || []).map((x) => x && x.m ? x.m : (typeof x === 'object' && x.u != null ? x : poolX.find((m) => String(m.u) === String(x)))).filter(Boolean);
        const rec = C.bossTeam(next.bid, pool, sh, 6, [], C.BOSSRULE.mega || C.BOSSRULE.elite);
        team = pick(rec, pool);
        const ownOnly = C.bossTeam(next.bid, own, sh, 6, [], C.BOSSRULE.mega || C.BOSSRULE.elite);
        alt = pick(ownOnly, own);
      }
    } catch (_) {}
    const zone = C && C.bossZone ? C.bossZone(next.bid) : next.bid;
    const elite = snap.elite && (snap.elite[zone] || snap.elite[next.bid]);
    const caught = !!(elite && elite.mc && elite.mc.caught) || !!(elite && elite.got && elite.got[1] === 'capture');
    const shinyDone = !!(elite && elite.cx && (elite.cx.caught || elite.cx.won));
    const curLab = !elite
      ? '存档无此首领进度（未打过）'
      : (shinyDone ? '异色已捕获（六档打完）' : (caught ? (elite.t >= 5 ? '异色捕获中' : ('精英 ' + (['I', 'II', 'III', 'IV', 'V'][Math.min(4, elite.t || 0)]))) : '尚未通关普通捕获'));

    let html = '<div class="card" style="margin:0"><h3>🐉 下一个团体战首领 · ' + esc(title) + '</h3>';
    html += '<p class="sub">来源：' + esc(next.source) + (next.week ? ' · 周次 ' + esc(next.week) : '') + ' · 存档进度「' + esc(curLab) + '」' + (next.why ? '<br>' + esc(next.why) : '') + '</p>';
    html += '<p class="sub">六档按线上规则：精英 I → 精英 II → 精英 III → 精英 IV → 精英 V → 异色捕获。胜率含好友借出与友谊加成（若有）。</p>';
    if (team.length !== 6) {
      html += '<p>⚠️ 目前凑不齐 6 人推荐队（含好友借出）。请先同步好友借出或培养克制队员。</p></div>';
      box.innerHTML = html;
      return;
    }
    html += '<p>当前推荐队：' + team.map((m) => {
      const id = m.i || m.id;
      return (id ? ('<img src="' + spr(id, !!m.s) + '" alt="" width="28" height="28" style="vertical-align:middle;border-radius:6px"> ') : '') + esc(labelOf({ ...m, i: id }, sp));
    }).join(' · ') + '</p>';
    html += '<div data-mega-stages><p>正在按六档试算…</p></div></div>';
    box.innerHTML = html;
    const host = box.querySelector('[data-mega-stages]');
    const rows = [];
    try {
      let t0 = performance.now();
      for (const x of stageReports(next.bid, snap, team, alt)) {
        if (!x) {
          if (performance.now() - t0 > 12) {
            await new Promise((r) => setTimeout(r, 0));
            t0 = performance.now();
          }
          continue;
        }
        const cur = x.base || x.current;
        const curW = (cur && cur.win) || 0;
        const cands = (x.list || []).filter((e) => e && e.q && e.q.win > curW + 1e-6);
        cands.sort((a, b) => (b.q.win - a.q.win) || ((a.gems || 0) - (b.gems || 0)) || ((a.big || 0) - (b.big || 0)));
        const best = cands[0] || null;
        rows.push({
          stage: x.stage,
          curWin: cur && cur.win,
          newWin: best && best.q && best.q.win,
          gems: best ? best.gems : 0,
          big: best ? best.big : 0,
          who: best ? best.edits.map((e) => labelOf(e.m, sp) + '→' + e.m.r + '阶' + e.m.l + '级').join('、') : '—'
        });
        host.innerHTML = rows.map((r, i) => {
          const gain = (r.newWin != null && r.curWin != null) ? (r.newWin - r.curWin) : null;
          const pos = gain != null && gain > 1e-9;
          return '<div style="padding:8px 0;border-top:1px solid #234">'
            + '<b>' + (i + 1) + '️⃣ ' + esc(r.stage) + '</b><br>'
            + '当前胜率 ' + pct(r.curWin)
            + (r.newWin != null ? ' → 练完 ' + pct(r.newWin) + (pos ? '（+' + Math.round(gain * 100) + '%）' : '（无提升）') : (r.curWin >= 0.999 ? ' → 已满胜，无需再练' : ' → 暂无有效提升方案'))
            + '<br><small>练谁：' + esc(r.who) + (r.gems || r.big ? ' · 成本：升阶宝石 ' + r.gems + ' · 特大糖约 ' + r.big : '') + '</small></div>';
        }).join('');
      }
      if (!rows.length) host.innerHTML = '<p>六档试算没有产出（可能缺战斗资料）。</p>';
    } catch (e) {
      host.innerHTML = '<p>六档试算中止 · ' + esc(e.message || e) + '</p>';
    }
  }

  function positiveOnly(rows) {
    return (rows || []).filter((r) => {
      const d = r.delta || r.gain || {};
      const score = r.scoreDelta != null ? r.scoreDelta : r.score;
      if (typeof score === 'number' && score > 1e-9) return true;
      if (typeof r.gain === 'number' && r.gain > 1e-9) return true;
      if (d && typeof d === 'object') return Object.values(d).some((v) => +v > 1e-9);
      return false;
    });
  }

  function deltaSummary(kind, d) {
    if (!d) return '';
    const out = [];
    if (kind === 'bloc') {
      if (d.got > 1e-6) out.push('+' + fmt2(d.got) + ' 当日方块');
      if (d.rb > 1e-6) out.push('+' + fmt2(d.rb) + ' 彩虹方块');
    } else if (kind === 'candy') {
      if (d['rare-candy'] > 1e-6) out.push('+' + fmt2(d['rare-candy']) + ' 神奇糖果');
      if (d['exp-candy-xl'] > 1e-6) out.push('+' + fmt2(d['exp-candy-xl']) + ' XL糖');
      if (d['exp-candy-big'] > 1e-6) out.push('+' + fmt2(d['exp-candy-big']) + ' 特大糖');
    } else if (kind === 'tower') {
      const bp = (d.bp || 0) + (d.stepBP || 0);
      if (bp > 1e-6) out.push('+' + fmt2(bp) + ' BP');
      if (d.eggs > 1e-6) out.push('+' + fmt2(d.eggs) + ' 蛋');
    }
    return out.join(' · ');
  }

  function jointTextOf(kind, res) {
    if (!res) return '';
    if (Array.isArray(res.jointTop3) && res.jointTop3.length) {
      const unit = kind === 'bloc' ? ' 档' : ' 层';
      return res.jointTop3.map((j) => {
        const tag = j.k === 1 ? '练第 1 名' : (j.k === 2 ? '第 1+2 合练' : '第 1+2+3 合练');
        const reach = j.reachesNextTier ? ('✅ 能到下一档（' + j.target + unit + '，' + j.hits + '/' + j.n + ' 趟达标）') : ('未跨下一档（目标 ' + j.target + unit + '，均 ' + fmt2(j.mean) + unit + '）');
        const d = deltaSummary(kind, j.delta);
        return tag + ' → ' + reach + (d ? ' · ' + d : '');
      }).join('；');
    }
    if (kind === 'candy' && res.extra && res.extra.joint) {
      const j = res.extra.joint;
      return '前两名合练可到约 ' + fmt2(j.mean) + ' 层' + (j.delta && j.delta['rare-candy'] ? '，多拿约 ' + fmt2(j.delta['rare-candy']) + ' 颗神奇糖果' : '');
    }
    if (res.path174 && res.path174.length) {
      const last = res.path174[res.path174.length - 1];
      return '按序合练 ' + res.path174.length + ' 只后，达标 ' + (last.hits != null ? last.hits + '/' + (res.base && res.base.values ? res.base.values.length : '?') : '见上');
    }
    return '';
  }

  function renderModeBody(kind, res, sp, byUid, crossMap) {
    if (!res) {
      return '<p class="sub">⏳ 正在按当天存档做深算（未算完前绝不显示无收益）…</p>';
    }
    if (res.error) {
      return '<p class="sub">⚠️ 深算未完成：' + esc(res.error) + '</p>';
    }
    const baseMean = res.base && res.base.mean != null ? fmt2(res.base.mean) : '?';
    const nextF = res.next && res.next.f != null ? res.next.f : null;
    const unit = kind === 'bloc' ? ' 档' : ' 层';
    const rows = positiveOnly(res.rows || []).slice(0, 10);

    if (!rows.length) {
      const checked = res.checked || 0;
      return '<p>已完成深算（检验 ' + checked + ' 只候选；当前均 ' + baseMean + unit + (nextF ? '，下一档 ' + nextF + unit : '') + '）：今天没有严格正收益的单练培养对象，建议先留材料。</p>';
    }

    let h = '<p class="sub">当前均 ' + baseMean + unit + (nextF ? ' → 下一档 ' + nextF + unit : '') + ' · 共 ' + rows.length + ' 只严格正收益（普通与异色分开排）</p>';
    h += '<ol style="padding-left:1.2em;margin:4px 0">';
    rows.forEach((r, i) => {
      const m = byUid.get(String(r.u)) || r.m;
      const name = m ? labelOf(m, sp) : ('#' + r.u);
      const img = m ? '<img src="' + spr(m.i, !!m.s) + '" width="26" height="26" alt="" style="vertical-align:middle;border-radius:6px;margin-right:4px">' : '';
      const dStr = deltaSummary(kind, r.delta);
      const meanStr = '均 ' + baseMean + ' → ' + fmt2(r.mean) + unit;
      const costStr = r.need != null ? ('升阶宝石 ' + r.need + (r.lack ? '（缺 ' + r.lack + '）' : '')) : '';
      const modes = crossMap && crossMap.get(String(r.u));
      const crossStr = modes && modes.length > 1 ? modes.join(' + ') : '';
      h += '<li style="margin:6px 0">' + img + '<b>' + (i + 1) + '️⃣ ' + esc(name) + '</b> · ' + esc(meanStr)
        + (dStr ? '（<b>' + esc(dStr) + '</b>）' : '')
        + (costStr ? '<br><small>成本：' + esc(costStr) + '</small>' : '')
        + (crossStr ? '<br><small>⭐ 多玩法：' + esc(crossStr) + '</small>' : '')
        + '</li>';
    });
    h += '</ol>';
    const jt = jointTextOf(kind, res);
    if (jt) h += '<p class="sub"><b>前 1 / 2 / 3 名一起练（真实联合模拟）：</b>' + esc(jt) + '</p>';
    return h;
  }

  function runWorkerInvest(job, timeoutMs = 26000) {
    return new Promise((resolve, reject) => {
      if (typeof Worker !== 'function') {
        reject(new Error('no-worker'));
        return;
      }
      let w;
      try { w = new Worker('evtworker.js'); } catch (e) { reject(e); return; }
      let done = false;
      const timer = setTimeout(() => {
        if (done) return;
        done = true;
        try { w.terminate(); } catch (_) {}
        reject(new Error('timeout'));
      }, timeoutMs);
      w.onmessage = (e) => {
        if (done) return;
        const d = e.data;
        if (d && (d.progress || d.t === 'progress')) return;
        done = true;
        clearTimeout(timer);
        try { w.terminate(); } catch (_) {}
        if (d && (d.error || d.t === 'fail')) reject(new Error(d.error || d.err || 'worker-fail'));
        else resolve(d && d.res ? d.res : d);
      };
      w.onerror = (err) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { w.terminate(); } catch (_) {}
        reject(new Error((err && err.message) || 'worker-error'));
      };
      w.postMessage({ t: 'run', invest: true, base: G.PCP_DATA_BASE || 'data/', deadline: Date.now() + timeoutMs - 1000, ...job });
    });
  }

  async function computeMode(kind, snap, day) {
    const df = G.__pcpDayFile403 || {};
    const arg = kind === 'bloc'
      ? String((df.bloc && df.bloc.boss) || (snap.bloc && snap.bloc.last && snap.bloc.last.boss) || 217)
      : kind === 'candy'
        ? String((df.candy && df.candy.type) || (snap.candy && snap.candy.last && snap.candy.last.type) || 'dragon')
        : weekMonday(day);
    const taste = kind === 'bloc' ? ((df.bloc && df.bloc.taste) || (snap.bloc && snap.bloc.last && snap.bloc.last.taste) || 'atk') : null;
    const job = { kind, snap, day, arg, taste, used: 0, left: 2, goalFirst215: true };
    try {
      const res = await runWorkerInvest(job, kind === 'tower' ? 25000 : 18000);
      if (res && res.base) return res;
    } catch (_) {}
    if (G.PCInvest && G.PCInvest.calculate) {
      return G.PCInvest.calculate(job, Date.now() + (kind === 'tower' ? 22000 : 15000));
    }
    throw new Error('深算引擎未就绪');
  }

  async function runModeSolvers(root, snap, sp) {
    await ensureBattleData403();
    sp = (sp && Object.keys(sp).length ? sp : null) || (G.D && G.D.species && G.D.species.sp) || {};
    const df = G.__pcpDayFile403 || {};
    const day = df.day || (G.PCP && G.PCP.ugDate ? G.PCP.ugDate() : parisDay());
    const sig = cacheKeyOf(snap, day);
    const persisted = readPersistCache(sig);
    G.__pcpInvest403 = Object.assign({}, persisted, G.__pcpInvest403 || {});

    const byUid = new Map((snap.mons || []).map((m) => [String(m.u), m]));
    for (const m of friendMons(snap)) byUid.set(String(m.u), m);

    const modes = [
      { k: 'bloc', label: '能量方块' },
      { k: 'candy', label: '糖果工厂' },
      { k: 'tower', label: '对战塔' }
    ];

    function paintAll() {
      const crossMap = new Map();
      for (const m of modes) {
        const res = G.__pcpInvest403[m.k];
        if (!res || !res.rows) continue;
        for (const r of positiveOnly(res.rows).slice(0, 10)) {
          const k = String(r.u);
          if (!crossMap.has(k)) crossMap.set(k, []);
          crossMap.get(k).push(m.label);
        }
      }
      for (const m of modes) {
        const slot = root.querySelector('[data-guide-mode="' + m.k + '"]');
        if (slot) slot.innerHTML = renderModeBody(m.k, G.__pcpInvest403[m.k], sp, byUid, crossMap);
      }
    }

    paintAll();

    for (const m of modes) {
      if (G.__pcpInvest403[m.k] && G.__pcpInvest403[m.k].base) continue;
      if (!root.isConnected) return;
      try {
        const res = await computeMode(m.k, snap, day);
        G.__pcpInvest403[m.k] = res;
        writePersistCache(sig, m.k, res);
      } catch (e) {
        G.__pcpInvest403[m.k] = { error: String((e && e.message) || e) };
      }
      if (!root.isConnected) return;
      paintAll();
    }
  }

  function renderDailyEventsCard(sp) {
    const df = G.__pcpDayFile403 || {};
    const raids = df.raidsToday || null;
    let h = '<section class="card"><h3>✨ 每日活动 / 闪光团体战</h3>';
    if (raids && typeof raids === 'object') {
      const items = Object.entries(raids).map(([reg, id]) => {
        const n = (sp && sp[id] && sp[id].n) || ('#' + id);
        return '<span style="display:inline-flex;align-items:center;gap:4px;margin:2px 6px 2px 0;padding:3px 7px;border-radius:8px;background:#1a2940">'
          + '<img src="' + spr(id, true) + '" width="22" height="22" alt="">'
          + esc(REGION_ZH[reg] || reg) + ' · ✨' + esc(n) + '</span>';
      }).join('');
      h += '<div style="display:flex;flex-wrap:wrap;margin:4px 0">' + items + '</div>';
    }
    h += '<p class="sub">自动配队已计入好友借出与友谊加成（每位好友每天最多 3 只）。打开团体战编队即可一键换上推荐队。</p></section>';
    return h;
  }

  async function buildGuide(snap) {
    await ensureBattleData403();
    const sp = (G.D && G.D.species && G.D.species.sp) || (G.PCC && G.PCC._sp) || {};
    const df = G.__pcpDayFile403 || {};
    const blocSub = df.bloc ? ('今日首领 ' + ((sp[df.bloc.boss] && sp[df.bloc.boss].n) || ('#' + df.bloc.boss)) + ' · ' + (TASTE_ZH[df.bloc.taste] || df.bloc.taste)) : '红/蓝方块与神秘糖果';
    const candySub = df.candy ? ('今日属性：' + (TYPE_ZH[df.candy.type] || df.candy.type) + '系 · 神奇糖果与经验糖') : '神奇糖果与经验糖';

    let html = '<div class="guide403">';
    html += '<section class="card"><h3>📈 今日培养指南</h3>';
    html += '<p class="sub">按当天推荐；只列严格正收益前 10；普通与异色分开排；前 1/2/3 合练用真实联合阵容模拟跨档。</p>';
    html += '<div data-guide-mega><p class="sub">⏳ 正在读取下一场团体战首领…</p></div></section>';

    html += '<section class="card"><h3>🍬 能量方块 · 今晚冲击</h3><p class="sub">' + esc(blocSub) + '</p><div data-guide-mode="bloc"><p class="sub">⏳ 正在深算…</p></div></section>';
    html += '<section class="card"><h3>🏭 糖果工厂 · 今晚冲击</h3><p class="sub">' + esc(candySub) + '</p><div data-guide-mode="candy"><p class="sub">⏳ 正在深算…</p></div></section>';
    html += '<section class="card"><h3>🗼 对战塔</h3><p class="sub">冲下一奖励层 · 普通与异色分列</p><div data-guide-mode="tower"><p class="sub">⏳ 正在深算…</p></div></section>';
    html += renderDailyEventsCard(sp);
    html += '</div>';
    return html;
  }

  // ---- 4.0.3 空闲预计算调度（有用户输入立即让出；尊重电量与后台状态） ----
  const IDLE = {
    lastInputAt: Date.now(),
    running: false,
    paused: false,
    doneKeys: new Set(),
    activeWorker: null,
    timer: null,
    idleMs: 25000
  };
  function onUserInput() {
    IDLE.lastInputAt = Date.now();
    if (IDLE.activeWorker) {
      try { IDLE.activeWorker.terminate(); } catch (_) {}
      IDLE.activeWorker = null;
      IDLE.running = false;
    }
  }
  if (typeof window !== 'undefined' && window.addEventListener) {
    for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'input']) {
      window.addEventListener(ev, onUserInput, { passive: true, capture: true });
    }
  }
  async function batteryOk() {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.getBattery === 'function') {
        const b = await navigator.getBattery();
        if (b && !b.charging && b.level < 0.25) return false;
      }
    } catch (_) {}
    return true;
  }
  async function idleStep() {
    if (IDLE.paused || IDLE.running) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (Date.now() - IDLE.lastInputAt < IDLE.idleMs) return;
    const snap = G.SNAP;
    if (!snap || !Array.isArray(snap.mons) || !snap.mons.length) return;
    if (!(await batteryOk())) return;
    await ensureBattleData403();
    const df = G.__pcpDayFile403 || {};
    const day = df.day || (G.PCP && G.PCP.ugDate ? G.PCP.ugDate() : parisDay());
    const sig = cacheKeyOf(snap, day);
    const persisted = readPersistCache(sig);
    G.__pcpInvest403 = Object.assign({}, persisted, G.__pcpInvest403 || {});
    const todo = ['bloc', 'candy', 'tower'].find((k) => !(G.__pcpInvest403[k] && G.__pcpInvest403[k].base) && !IDLE.doneKeys.has(sig + ':' + k));
    if (!todo) return;
    IDLE.running = true;
    try {
      const res = await computeMode(todo, snap, day);
      if (Date.now() - IDLE.lastInputAt < IDLE.idleMs) return; // yielded mid-run
      G.__pcpInvest403[todo] = res;
      writePersistCache(sig, todo, res);
      IDLE.doneKeys.add(sig + ':' + todo);
    } catch (_) {
      IDLE.doneKeys.add(sig + ':' + todo);
    } finally {
      IDLE.running = false;
    }
  }
  if (typeof setInterval === 'function' && typeof window !== 'undefined') {
    IDLE.timer = setInterval(() => { idleStep().catch(() => {}); }, 15000);
  }
  G.PCP_IDLE403 = {
    status: () => ({ running: IDLE.running, paused: IDLE.paused, idleForMs: Date.now() - IDLE.lastInputAt, done: IDLE.doneKeys.size }),
    pause: (v = true) => { IDLE.paused = !!v; if (v) onUserInput(); },
    triggerNow: () => { IDLE.lastInputAt = 0; return idleStep(); }
  };

  G.PCP_GUIDE403 = {
    STAGES,
    nextMega,
    friendMons,
    buildGuide,
    runMegaStages,
    runModeSolvers,
    positiveOnly,
    ensureBattleData403
  };
})(typeof window !== 'undefined' ? window : globalThis);
