/* Poke'Catch Planner 5.0 · Single-Source Combat Kernel (0.6.332 parity + TypedArray fast path)
 * Shared by calc.js, tower-engine.js, candy-engine.js, giant-engine.js, workers and audit tools.
 * Pure, read-only, zero DOM dependencies. */
(function (G) {
  'use strict';

  const TYPES = Object.freeze([
    'normal', 'fire', 'water', 'electric', 'grass', 'ice',
    'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
    'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'
  ]);

  const TYPE_ID = Object.create(null);
  for (let i = 0; i < TYPES.length; i++) TYPE_ID[TYPES[i]] = i;

  // Canonical 0.6.332 Gen 6+ type chart (row = attacking type, col = defending type).
  const DEFAULT_EFF = (() => {
    const m = new Float32Array(324);
    m.fill(1);
    const set = (a, list, v) => {
      const r = TYPE_ID[a] * 18;
      for (let i = 0; i < list.length; i++) m[r + TYPE_ID[list[i]]] = v;
    };
    set('normal', ['rock', 'steel'], 0.5); set('normal', ['ghost'], 0);
    set('fire', ['fire', 'water', 'rock', 'dragon'], 0.5); set('fire', ['grass', 'ice', 'bug', 'steel'], 2);
    set('water', ['water', 'grass', 'dragon'], 0.5); set('water', ['fire', 'ground', 'rock'], 2);
    set('electric', ['electric', 'grass', 'dragon'], 0.5); set('electric', ['water', 'flying'], 2); set('electric', ['ground'], 0);
    set('grass', ['fire', 'grass', 'poison', 'flying', 'bug', 'dragon', 'steel'], 0.5); set('grass', ['water', 'ground', 'rock'], 2);
    set('ice', ['fire', 'water', 'ice', 'steel'], 0.5); set('ice', ['grass', 'ground', 'flying', 'dragon'], 2);
    set('fighting', ['poison', 'flying', 'psychic', 'bug', 'fairy'], 0.5); set('fighting', ['normal', 'ice', 'rock', 'dark', 'steel'], 2); set('fighting', ['ghost'], 0);
    set('poison', ['poison', 'ground', 'rock', 'ghost'], 0.5); set('poison', ['grass', 'fairy'], 2); set('poison', ['steel'], 0);
    set('ground', ['grass', 'bug'], 0.5); set('ground', ['fire', 'electric', 'poison', 'rock', 'steel'], 2); set('ground', ['flying'], 0);
    set('flying', ['electric', 'rock', 'steel'], 0.5); set('flying', ['grass', 'fighting', 'bug'], 2);
    set('psychic', ['psychic', 'steel'], 0.5); set('psychic', ['fighting', 'poison'], 2); set('psychic', ['dark'], 0);
    set('bug', ['fire', 'fighting', 'poison', 'flying', 'ghost', 'steel', 'fairy'], 0.5); set('bug', ['grass', 'psychic', 'dark'], 2);
    set('rock', ['fighting', 'ground', 'steel'], 0.5); set('rock', ['fire', 'ice', 'flying', 'bug'], 2);
    set('ghost', ['dark'], 0.5); set('ghost', ['psychic', 'ghost'], 2); set('ghost', ['normal'], 0);
    set('dragon', ['steel'], 0.5); set('dragon', ['dragon'], 2); set('dragon', ['fairy'], 0);
    set('dark', ['fighting', 'dark', 'fairy'], 0.5); set('dark', ['psychic', 'ghost'], 2);
    set('steel', ['fire', 'water', 'electric', 'steel'], 0.5); set('steel', ['ice', 'rock', 'fairy'], 2);
    set('fairy', ['fire', 'poison', 'steel'], 0.5); set('fairy', ['fighting', 'dragon', 'dark'], 2);
    return m;
  })();

  // Precomputed 1.06^(aLv - dLv) LUT for delta in [-100, +100].
  const LEVEL_GAP = Float64Array.from({ length: 201 }, (_, i) => Math.pow(1.06, i - 100));

  function levelGap(aLv, dLv) {
    const d = aLv - dLv;
    return d >= -100 && d <= 100 ? LEVEL_GAP[100 + d] : Math.pow(1.06, d);
  }

  function buildEffMatrix(tc) {
    if (!tc) return DEFAULT_EFF;
    const m = new Float32Array(324);
    m.fill(1);
    for (let a = 0; a < 18; a++) {
      const row = tc[TYPES[a]];
      if (!row) continue;
      const base = a * 18;
      for (let d = 0; d < 18; d++) {
        const v = row[TYPES[d]];
        if (v !== undefined) m[base + d] = v;
      }
    }
    return m;
  }

  // Fast 18x18 flat lookup using Float32Array; exact match to nested tc[atk][def].
  function rawEffMatrix(matrix, atkType, defTypes) {
    const ai = TYPE_ID[atkType];
    if (ai === undefined) return 1;
    const base = ai * 18;
    const n = defTypes.length;
    if (n === 1) {
      const d0 = TYPE_ID[defTypes[0]];
      return d0 === undefined ? 1 : matrix[base + d0];
    }
    if (n === 2) {
      const d0 = TYPE_ID[defTypes[0]], d1 = TYPE_ID[defTypes[1]];
      const m0 = d0 === undefined ? 1 : matrix[base + d0];
      const m1 = d1 === undefined ? 1 : matrix[base + d1];
      return m0 * m1;
    }
    let e = 1;
    for (let i = 0; i < n; i++) {
      const di = TYPE_ID[defTypes[i]];
      if (di !== undefined) e *= matrix[base + di];
    }
    return e;
  }

  // Pre-encoded pair lookup (integer type IDs: 0..17, or -1 for single-type second slot).
  function effByIds(matrix, atkId, defId0, defId1) {
    if (atkId < 0) return 1;
    const base = atkId * 18;
    const m0 = defId0 >= 0 ? matrix[base + defId0] : 1;
    return defId1 >= 0 ? m0 * matrix[base + defId1] : m0;
  }

  function clampEff(v) {
    return v > 4 ? 4 : v < 0 ? 0 : v;
  }

  // Official 0.6.332 Battle Tower & Candy Factory double-battle harmonic switch score:
  // score = log2(max(1/out) / sum(1/in)) - weaknessPenalty(maxInWeak: 4x -> 1.5, 2x -> 0.5)
  const DOUBLE_WEAK_PENALTY = Object.freeze({ 4: 1.5, 2: 0.5 });
  function doubleSwitchScore(outTicks, inTicks, maxWeak) {
    let maxOutInv = 0;
    for (let i = 0; i < outTicks.length; i++) {
      const inv = 1 / Math.max(0.001, outTicks[i]);
      if (inv > maxOutInv) maxOutInv = inv;
    }
    let sumInInv = 0;
    for (let i = 0; i < inTicks.length; i++) {
      sumInInv += 1 / Math.max(0.001, inTicks[i]);
    }
    const pen = maxWeak >= 4 ? 1.5 : maxWeak >= 2 ? 0.5 : 0;
    return Math.log2(Math.max(1e-9, maxOutInv) / Math.max(1e-9, sumInInv)) - pen;
  }

  // Official 0.6.332 STALL_ROUNDS / MAX_ROUNDS tiebreaker scaled by TEAM_SIZE.
  function stallTiebreak(allyHpRatioSum, foeHpRatioSum, teamSize) {
    const scale = Math.max(1, teamSize | 0);
    return (allyHpRatioSum / scale) >= (foeHpRatioSum / scale);
  }

  // VX581: Single-source shared constants & primitives (deduplicated from bloc.js / cf.js / calc.js / core.js).
  const TYPE_ZH = Object.freeze({
    normal: '一般', fire: '火', water: '水', grass: '草', electric: '电', ice: '冰',
    fighting: '格斗', poison: '毒', ground: '地面', flying: '飞行', psychic: '超能力', bug: '虫',
    rock: '岩石', ghost: '幽灵', dragon: '龙', dark: '恶', steel: '钢', fairy: '妖精'
  });

  const TASTE_ITEM = Object.freeze({
    atk: '红色宝可方块', def: '黄色宝可方块', spa: '蓝色宝可方块',
    spd: '绿色宝可方块', spe: '粉红色宝可方块', all: '所有颜色宝可方块', rb: '彩虹宝可方块'
  });

  // Event-team legality (Candy Factory & Pokébloc Boss): 1 Mega, 1 per FORMS.single group, Reshiram/Zekrom/Kyurem pair locks.
  const EV_SB = new Set([386, 479, 487, 492, 493, 641, 642, 645, 646, 648, 649, 720]);
  const EV_MEGA = new Set([70031, 70061, 70062, 70091, 70151, 70181, 70651, 70801, 70941, 71151, 71271, 71301, 71421, 71501, 71502, 71811, 72081, 72121, 72141, 72291, 72481, 72541, 72571, 72601, 72821, 73021, 73031, 73061, 73081, 73101, 73191, 73231, 73341, 73541, 73591, 73621, 73731, 73761, 73801, 73811, 73821, 73831, 73841, 74281, 74451, 74481, 74601, 74751, 75311, 77191]);
  const EV_KBUF = new Int32Array(12);

  function evSingle(id) {
    const b = id >= 1000 ? (id / 100) | 0 : id;
    return EV_SB.has(b) ? b : 0;
  }

  function evKey(m) {
    if (EV_MEGA.has(m.i)) return 'mega';
    const sg = evSingle(m.i);
    return sg ? 'single:' + sg : (m.s ? 'shiny:' : 'mon:') + m.i;
  }

  function evKeyNum(m) {
    const id = m.i;
    if (EV_MEGA.has(id)) return -1;
    const b = id >= 1000 ? (id / 100) | 0 : id;
    if (EV_SB.has(b)) return -10 - b;
    return (id << 1) | (m.s ? 1 : 0);
  }

  function evLegal(team) {
    const n = team.length;
    const ks = n <= 12 ? EV_KBUF : new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const m = team[i], k = evKeyNum(m);
      for (let j = 0; j < i; j++) if (ks[j] === k) return false;
      ks[i] = k;
      const id = m.i;
      if (k === -1) {
        const base = ((id - 70000) / 10) | 0;
        for (let j = 0; j < n; j++) if (team[j].i === base) return false;
      } else if (id === 643) {
        for (let j = 0; j < n; j++) if (team[j].i === 64602) return false;
      } else if (id === 644) {
        for (let j = 0; j < n; j++) if (team[j].i === 64601) return false;
      }
    }
    return true;
  }

  // A Mega and its own base can occupy different positions in the old
  // roster. Change the blocked slots together, never an intermediate team.
  function megaSwaps846(team, candidate, reserves, legal, visit) {
    if (!EV_MEGA.has(candidate.i) || team.includes(candidate)) return;
    const slots = [];
    for (let j = 0; j < team.length; j++) if (!legal([candidate, team[j]])) slots.push(j);
    if (!slots.length) {
      for (let j = 0; j < team.length; j++) {
        const t = team.slice(); t[j] = candidate;
        if (legal(t)) visit(t);
      }
      return;
    }
    const kept = team.filter((m, i) => !slots.includes(i));
    kept.push(candidate);
    const fill = [];
    for (const m of reserves) {
      if (kept.length === team.length) break;
      if (!kept.includes(m) && legal([...kept, m])) { kept.push(m); fill.push(m) }
    }
    if (kept.length !== team.length) return;
    for (const slot of slots) {
      const t = team.slice();
      let n = 0;
      for (const j of slots) t[j] = j === slot ? candidate : fill[n++];
      if (legal(t)) visit(t);
    }
  }

  function fnv1a(s) {
    let h = 2166136261;
    for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  }

  function pmRng(seed) {
    let r = seed % 2147483647 || 1;
    return () => (r = r * 16807 % 2147483647) / 2147483647;
  }

  // Official TASTES.eff continuous curve (MAX=25, CAP=0.2, LIN=0.4).
  function tasteCurve(n) {
    const o = Math.min(Math.max(+n || 0, 0), 25) / 25;
    return 0.2 * ((1 - 0.4) * (1 - (1 - o) ** 2) + 0.4 * o);
  }

  function tasteMult(ta, k, dis) {
    if (!ta || k === 'hp') return 1;
    const d = dis === undefined ? 0.2 : dis;
    return 1 + tasteCurve((ta.up && ta.up[k]) || 0) - (k === ta.h ? d : 0);
  }

  const RULES = Object.freeze({
    gameVersion: '0.6.332',
    auditedBuilds: Object.freeze(['109dfe8b29', 'c66a5bfb29', '6c8ff59690', 'e2057e16bb']),
    darkraiOverride: Object.freeze({ id: 491, add: Object.freeze([28, 'dark-void']), remove: Object.freeze(['hypnosis']) }),
    poisonGasAcc: 75,
    psycheWeather: Object.freeze({ psychic: 1.1 }),
    nightGhostDarkScopes: Object.freeze(['adventure', 'night-legend-zones']),
    legendPityStart: 250,
    legendPityStep: 0.001,
    shinyOffersMax: 3,
    tradeHighDemandMins: 120,
    gemShards: Object.freeze([5, 10, 20, 50]),
    towerAbove: 10,
    cfLeagueChapters: Object.freeze([96, 77, 60, 43, 25]),
    doubleWeakPenalty: DOUBLE_WEAK_PENALTY
  });

  // Integer ranks are common. Elite over-cap scaling can give a fractional rank.
  const rankPowers590 = Float64Array.from({length: 6}, (_, r) => 1.15 ** r);
  function rankScale590(base, rank) {
    return base === 1.15 && rank >= 0 && rank <= 5 && Number.isInteger(rank)
      ? rankPowers590[rank] : base ** rank;
  }

  function chapterIndex590(chapters) {
    const gyms = [], eggs = [];
    chapters.forEach((chapter, i) => {
      for (const step of chapter.steps || []) {
        if (step.kind === 'gym' && step.badge) gyms.push([i, step.badge]);
        for (const [key, item] of Object.entries(step.loot || {}))
          if (item?.eggs && item.badge) eggs.push([key, item.badge]);
      }
    });
    let unlocked, checked = [];
    function ensureBadges(state) {
      const badges = state.badges;
      if (unlocked === state.unlocked && badges.length === checked.length) {
        let i = 0;
        while (i < badges.length && badges[i] === checked[i]) i++;
        if (i === badges.length) return;
      }
      for (const [idx, badge] of gyms) {
        if (idx >= (state.unlocked || 0)) break;
        if (!badges.includes(badge)) badges.push(badge);
      }
      checked = badges.slice();
      unlocked = state.unlocked;
    }
    return {gyms, eggs, ensureBadges};
  }

  // Chapter definitions are static in a worker. Unlocking a region and changing
  // badges (even a same-length replacement) both affect the next gym.
  function levelCap590(story, cfg) {
    const original = story.levelCap;
    const open = [];
    let unlocked, badges, value;
    return function levelCap(adv) {
      const regions = story.REGIONS, list = adv?.badges;
      if (!Array.isArray(list)) return original.call(story, adv);
      if (badges && unlocked === adv.unlocked && open.length === regions.length && badges.length === list.length &&
          open.max === cfg.MAX_LEVEL && open.done === cfg.LEAGUE_DONE_CAP &&
          open.margin === cfg.LEVEL_CAP_MARGIN && open.league === cfg.LEAGUE_CAP_MARGIN) {
        let i = 0, j = 0;
        while (i < list.length && badges[i] === list[i]) i++;
        while (j < open.length && open[j] === regions[j].open) j++;
        if (i === list.length && j === open.length) return value;
      }
      value = original.call(story, adv);
      badges = list.slice();
      unlocked = adv.unlocked;
      open.length = regions.length;
      for (let i = 0; i < open.length; i++) open[i] = regions[i].open;
      open.max = cfg.MAX_LEVEL;
      open.done = cfg.LEAGUE_DONE_CAP;
      open.margin = cfg.LEVEL_CAP_MARGIN;
      open.league = cfg.LEAGUE_CAP_MARGIN;
      return value;
    };
  }

  // 0.6.40: status/HP may change the winning move between two hits. The
  // numbered statuses use calc.js ordering; the replay engines pass names.
  const dynamicKeys736 = Object.freeze(Object.assign(Object.create(null), {
    hex:1, venoshock:2, facade:3, brine:4, 'wake-up-slap':5, 'smelling-salts':6,
    eruption:7, 'water-spout':7, 'crush-grip':8, flail:9, reversal:9
  }));
  function dynamic736(key) { return dynamicKeys736[key] || 0; }
  function mean736(key) {
    return key === 'eruption' || key === 'water-spout' || key === 'crush-grip' ? .6 : 1;
  }
  function cure736(key, target) {
    return key === 'wake-up-slap' && (target === 'sleep' || target === 3) ||
      key === 'smelling-salts' && (target === 'paralysis' || target === 5);
  }
  function ratio736(hp, max) {
    return hp == null ? 1 : Math.min(1, Math.max(0, hp / Math.max(1, max)));
  }
  function power736(key, src, dst, hp, max, foeHp, foeMax, power, select=false) {
    switch (typeof key === 'number' ? key : dynamic736(key)) {
      case 1: return (dst >= 1 && dst <= 5) || dst === 'burn' || dst === 'poison' ||
        dst === 'paralysis' || dst === 'sleep' || dst === 'freeze' ? 2 : 1;
      case 2: return dst === 2 || dst === 'poison' ? 2 : 1;
      case 3:
        if (src === 1 || src === 'burn') return 2 / .75;
        return src === 2 || src === 'poison' || src === 5 || src === 'paralysis' ? 2 : 1;
      case 4: return foeHp != null && foeHp * 2 <= foeMax ? 2 : 1;
      // A cure attack's bonus counts for guaranteed KOs and damage, not for
      // ordinary move selection. Never remove the status until the hit lands.
      case 5: return !select && (dst === 3 || dst === 'sleep') ? 2 : 1;
      case 6: return !select && (dst === 5 || dst === 'paralysis') ? 2 : 1;
      case 7: return Math.max(1 / power, ratio736(hp,max));
      case 8: return Math.max(1 / power, ratio736(foeHp,foeMax));
      case 9: {
        const t = Math.floor(48 * ratio736(hp,max));
        return (t <= 1 ? 200 : t <= 4 ? 150 : t <= 9 ? 100 : t <= 16 ? 80 : t <= 32 ? 40 : 20) / power;
      }
      default: return 1;
    }
  }

  // Only the changed learn levels are stored. The same deltas update full
  // replay learnsets (including status moves) and compact damage tables.
  // Each tuple is [level, move, optional source species, optional tie order].
  const learn736 = {
    6:[[44,'dragon-claw'],[55,'shadow-claw']],168:[[85,'megahorn']],181:[[92,'fire-punch']],
    184:[[1,'water-gun',183,1],[6,'rollout',183],[10,'tackle',183],[37,'alluring-voice',298],
      [42,'play-rough'],[65,'double-edge'],[85,'superpower']],
    208:[[89,'thunder-fang'],[93,'ice-fang'],[97,'fire-fang']],229:[[56,'thunder-fang']],
    248:[[94,'thunder-fang'],[97,'ice-fang'],[100,'fire-fang']],254:[[70,'night-slash']],
    257:[[88,'flare-blitz'],[92,'brave-bird'],[96,'close-combat',256],[100,'high-jump-kick']],
    306:[[90,'head-smash']],
    308:[[1,'confusion',307],[6,'pound',307],[45,'fire-punch'],[50,'ice-punch'],
      [55,'thunder-punch'],[59,'axe-kick'],[79,'high-jump-kick']],
    310:[[46,'fire-fang']],373:[[65,'thunder-fang']],445:[[77,'fire-fang']],
    448:[[43,'dark-pulse']],475:[[68,'night-slash']],
    498:[[34,'heat-crash'],[38,'fire-punch'],[42,'assurance']],
    499:[[53,'heat-crash'],[57,'assurance'],[61,'head-smash']],
    500:[[57,'heat-crash'],[61,'assurance'],[65,'head-smash']],
    505:[[85,'double-edge']],516:[[65,'hydro-pump']],655:[[70,'shadow-ball']],
    660:[[19,'hidden-power',659],[23,'flail'],[28,'cut',659]],676:[[85,'double-edge']],
    716:[[65,'geomancy'],[89,'megahorn'],[93,'close-combat'],[98,'outrage']],
    70061:[[55,'shadow-claw']],70062:[[55,'shadow-claw']],73081:[[45,'fire-punch'],[50,'ice-punch'],[55,'thunder-punch']],
    73831:[[66,'heat-crash']],74751:[[85,'night-slash']]
  };
  for (const id of [181,208,229,248,254,257,306,310,373,445,448]) learn736[70001 + 10 * id] = learn736[id];
  // STAT735's changed physical/special ratios also change the level ordering
  // generated by the replay engines, even before explicit 0.6.40 move changes.
  const legacyLearn736 = {
    184:[[1,'rollout',183,2],[6,'tackle',183],[10,'water-gun',183],[37,'play-rough'],[42,'alluring-voice',298],
      [65,'hydro-pump'],[85,'double-edge'],[89,'superpower']],
    308:[[1,'pound',307,2],[6,'confusion',307],[45,'psychic',307],[65,'axe-kick'],[85,'high-jump-kick']],
    660:[[19,'flail'],[23,'cut',659],[28,'hidden-power',659]]
  };
  function revisedLearn736(id, rows, modern=true) {
    const changes = (modern?learn736:legacyLearn736)[id], remove = new Set(changes.map(x=>x[1]));
    if (id === 184 && modern) remove.add('hydro-pump');
    if (id === 308) for(const k of modern?['psychic']:['fire-punch','ice-punch','thunder-punch'])remove.add(k);
    const out = rows.filter(row=>!remove.has(row[1]));
    for (const [level,key,source=id,tie=0] of changes) {
      let i=0;
      while (i < out.length && out[i][0] < level) i++;
      for(let j=0;j<tie&&out[i]?.[0]===level;j++)i++;
      out.splice(i,0,[level,key,source]);
    }
    return out;
  }

  // One version delta for both isolated clients and the compact planner table.
  const baseStats736=[
    [184,'atk',1,50,90], [289,'atk',1,160,100], [289,'spa',3,95,60],
    [289,'spe',5,100,60], [308,'atk',1,60,100], [660,'atk',1,56,95]
  ];
  function species736(dex,modern){
    for(const [id,key,,old,next] of baseStats736){
      const stats=dex[id]?.stats;
      if(stats)stats[key]=modern?next:old;
    }
    return dex;
  }
  // These assets load independently of the battle tables. Keep one view per
  // client and input, even when callers pass a derived view back to us.
  function statViews735(convert){
    const cache=new WeakMap();
    return (table,modern)=>{
      if(!table)return table;
      let pair=cache.get(table);
      if(!pair){
        if(!modern)return table;
        const next=convert(table);
        pair=[table,next];
        cache.set(table,pair);
        cache.set(next,pair);
      }
      return pair[modern?1:0];
    };
  }
  const wbStats735=statViews735(table=>{
    const out={...table};
    for(const [id,key,,,next] of baseStats736){
      if(!table[id]||(key!=='atk'&&key!=='spa'))continue;
      if(out[id]===table[id])out[id]=table[id].slice();
      out[id][key==='atk'?0:1]=next;
    }
    return out;
  });
  const statTotal735=statViews735(table=>{
    const out={...table};
    for(const [id,,,old,next] of baseStats736){
      if(Number.isFinite(out[id]))out[id]+=next-old;
    }
    return out;
  });
  const tables736=new WeakMap();
  function bloc736(table,modern){
    if(!table?.sp)return table;
    let pair=tables736.get(table);
    if(!pair){
      const convert=on=>{
        let out=table;
        for(const [id,,index,old,next] of baseStats736){
          const row=out.sp[id], value=on?next:old;
          if(!row||row[0][index]===value)continue;
          if(out===table)out={...table,sp:{...table.sp}};
          if(row===table.sp[id]){out.sp[id]=row.slice();out.sp[id][0]=row[0].slice()}
          out.sp[id][0][index]=value;
        }
        return out;
      };
      pair=[convert(false),convert(true)];
      for(const obj of [table,...pair])tables736.set(obj,pair);
    }
    return pair[modern?1:0];
  }
  const replayVersions736 = new WeakMap(), compactVersions736 = new WeakMap(), skillVersions736 = new WeakMap();
  const changedMoves736=[['heat-crash','fire','phys',80,'高温重压'],['geomancy','fairy','spec',130,'大地掌控'],['crush-grip','normal','phys',120,'捏碎']];
  // The guide includes status moves and uses a separate dictionary. Preserve
  // its original indices so build-specific recommendations keep their keys.
  function skillData736(table,modern=true){
    if(!modern||!table?.dict||!table.rows)return table;
    const hit=skillVersions736.get(table);
    if(hit)return hit;
    const dict=table.dict.slice(),rows={...table.rows},index=new Map(dict.map(([key],i)=>[key,i]));
    for(const [key,,,,name] of changedMoves736)if(!index.has(key)){
      index.set(key,dict.length);dict.push([key,name]);
    }
    for(const id of Object.keys(learn736)){
      if(!rows[id])continue;
      const [name,flat,off]=rows[id],before=[];
      for(let i=0;i<flat.length;i+=2)before.push([flat[i],dict[flat[i+1]][0]]);
      const after=revisedLearn736(+id,before);
      if(after.every(([,key])=>index.has(key)))rows[id]=[name,after.flatMap(([lv,key])=>[lv,index.get(key)]),off];
    }
    const out={...table,dict,rows,client640:true};
    skillVersions736.set(table,out);
    return out;
  }
  function applyMoves736(a) {
    const modern=a.client640===true;
    species736(a.Game.DEX,modern);
    let pair=replayVersions736.get(a);
    if (!pair) {
      const cfg=a.CONFIG, dex=a.Game.DEX, changes=[];
      for (const id of Object.keys(learn736)) {
        const row=dex[id];
        if (!row?.learnAll) continue;
        const old=legacyLearn736[id]?revisedLearn736(+id,row.learnAll,false):row.learnAll;
        changes.push([row,old,revisedLearn736(+id,old)]);
      }
      const base=[cfg.MOVE_POWER_OVERRIDES,cfg.SIGNATURE_POWER,a.MOVES.geomancy];
      pair={changes,base,modern:[{...base[0],'heat-crash':80},{...base[1],'crush-grip':120,geomancy:130},
        {...base[2],power:100,cat:'spec'}],active:null};
      replayVersions736.set(a,pair);
    }
    if (pair.active===modern) return false;
    const values=modern?pair.modern:pair.base;
    a.CONFIG.MOVE_POWER_OVERRIDES=values[0];
    a.CONFIG.SIGNATURE_POWER=values[1];
    a.MOVES.geomancy=values[2];
    for (const [row,old,next] of pair.changes) row.learnAll=modern?next:old;
    pair.active=modern;
    return true;
  }
  function moveData736(moves, modern=true) {
    if (!moves?.mv || !moves.learn) return moves;
    const cached=compactVersions736.get(moves);
    if (cached) return modern?cached.next:cached.old;
    if (!modern) return moves;
    const mv=moves.mv.slice(), learn={...moves.learn}, index=new Map(mv.map((r,i)=>[r[0],i]));
    for (const [key,type,cat,pow,zh] of changedMoves736) {
      const i=index.get(key)??mv.length;
      index.set(key,i);
      mv[i]=[key,type,cat,pow,100-20*((pow-40)/110),0,zh];
    }
    for (const id of Object.keys(learn736)) {
      const flat=learn[id];
      if (!flat) continue;
      const rows=[];
      for (let i=0;i<flat.length;i+=2) rows.push([flat[i],mv[flat[i+1]][0]]);
      const next=revisedLearn736(+id,rows);
      if (next.every(r=>index.has(r[1]))) learn[id]=next.flatMap(([lv,k])=>[lv,index.get(k)]);
    }
    const pair={old:moves,next:{...moves,ver:'0.6.40',client640:true,mv,learn}};
    compactVersions736.set(moves,pair);compactVersions736.set(pair.next,pair);
    return pair.next;
  }

  // Per engine, never per player. Only immutable move metadata goes in this table.
  // learnOf(m, true) returns the DEX array by identity only for unrestricted units.
  // Read the live level, status, HP, battle multiplier and weather on each call.
  function battleMoves590(a, stat, ratioFirst) {
    const game = a.Game, cfg = a.CONFIG, matrix = buildEffMatrix(a.TYPE_CHART);
    const lists = new Map();
    let modern=false;
    function moves(m) {
      if (modern!==(a.client640===true)) {modern=!modern;lists.clear();}
      if (m.learn || !Number.isInteger(m.level) || m.level < 0 || m.level > 100) return null;
      const dex = game.DEX[m.id], rows = game.learnOf(m, true);
      if (rows !== dex.learnAll) return null;
      const code = m.id * 128 + m.level;
      let list = lists.get(code);
      if (list && list.rows === rows) return list;
      list = [];
      list.rows = rows;
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i], key = row[1];
        if (row[0] > m.level || cfg.MOVE_BLACKLIST.includes(key)) continue;
        const move = a.MOVES[key], power = move ? game.movePower(key, m) : 0;
        if (power <= 0) continue;
        const {type, cat, name} = move;
        const acc = game.moveAcc(key, m), stab = dex.types.includes(type) ? 1.5 : 1;
        const dyn=modern?dynamic736(key):0;
        if (dyn) list.dynamic=true;
        list.push({obj:{key,name,type,cat,power,acc}, dyn, phys:cat === 'phys', min:game.minPower(key),
          ti:TYPE_ID[type] ?? -1, stab, accStab:acc / 100 * stab});
      }
      if (lists.size >= 4096) lists.clear();
      lists.set(code, list);
      return list;
    }
    // Status-only moves never need a max-HP calculation. The other attacks
    // depend on one side only, even when both fighters have lost HP.
    function livePower(v,m,target,select){
      const d=v.dyn,own=d===7||d===9,other=d===4||d===8;
      return power736(d,m.status,target.status,
        own?game.curHp(m):null,own?game.maxHp(m):null,
        other?game.curHp(target):null,other?game.maxHp(target):null,v.obj.power,select);
    }
    // A null result here requests the original path, including struggle and custom moves.
    function best(m, target, node) {
      if (Array.isArray(target)) return null;
      const list = moves(m);
      if (!list || a.WEATHER?.current?.(node) ||
          (!ratioFirst && (node?.weatherDamage || a.WEATHER?.nightHere?.(node)))) return null;
      const types = game.DEX[target.id].types;
      const d0 = TYPE_ID[types[0]] ?? -1, d1 = TYPE_ID[types[1]] ?? -1;
      const x = game.statsOf(m), y = game.statsOf(target), level = 2 * game.lvl(m) / 5 + 2;
      const atk = x.atk * stat(m,'atk'), spa = x.spa * stat(m,'spa');
      const def = Math.max(1, y.def * stat(target,'def')), spd = Math.max(1, y.spd * stat(target,'spd'));
      const ra = atk / def, rs = spa / spd;
      let score = 0, winner = null;
      for (let i = 0; i < list.length; i++) {
        const v = list[i], p = level * v.obj.power * (v.dyn?livePower(v,m,target,true):1);
        // The giant engine divides after multiplying. Changing the order can break ties.
        const hit = ratioFirst&&!modern ? p * (v.phys ? ra : rs) : p * (v.phys ? atk : spa) / (v.phys ? def : spd);
        const value = (hit / 50 + 2) * v.accStab * clampEff(effByIds(matrix, v.ti, d0, d1));
        if (value > score) { score = value; winner = v.obj; }
      }
      return winner && {...winner};
    }
    // undefined means unsupported, null means no guaranteed KO. In replay mode
    // keep the ordered thresholds instead of choosing against the current HP.
    function finish(m, target, node, ally, scale, hp, thresholds) {
      const list = moves(m);
      if (!list || thresholds && list.dynamic) return undefined;
      // Sort once per learnset. Stable ties keep the original learn order.
      const order = list.priority ??= list.slice().sort((x, y) =>
        y.obj.acc - x.obj.acc || y.obj.power - x.obj.power);
      const types = game.DEX[target.id].types;
      const d0 = TYPE_ID[types[0]] ?? -1, d1 = TYPE_ID[types[1]] ?? -1;
      const x = game.statsOf(m), y = game.statsOf(target), lv = game.lvl(m), dl = game.lvl(target);
      const level = 2 * lv / 5 + 2, gap = cfg.LEVEL_GAP === 1.06 && Number.isInteger(lv - dl)
        ? levelGap(lv, dl) : cfg.LEVEL_GAP ** (lv - dl);
      const atk = x.atk * stat(m,'atk'), spa = x.spa * stat(m,'spa');
      const def = y.def * stat(target,'def'), spd = y.spd * stat(target,'spd');
      const weather = node?.weatherDamage || a.WEATHER?.nightHere?.(node) || a.WEATHER?.current?.(node);
      let high = -Infinity;
      for (let i = 0; i < order.length; i++) {
        const v = order[i], mv = v.obj;
        const eff = clampEff(effByIds(matrix, v.ti, d0, d1));
        if (eff === 0) continue;
        const stab = weather ? v.stab * (a.WEATHER.damageMult(node, mv.type) ?? 1) : v.stab;
        const power=v.dyn?v.min*livePower(v,m,target,false):v.min;
        const base = level * power * (v.phys ? atk : spa) / (v.phys ? def : spd) / 50 + 2;
        const raw = Math.max(1, Math.floor(base * stab * eff * gap * .85));
        const min = ally ? raw : Math.max(1, Math.round(raw * scale));
        if (thresholds) {
          // Lower-priority moves with no additional reach cannot be selected.
          if (min > high) { thresholds.push({mv:{...mv}, min}); high = min; }
        } else if (min >= hp) return {att:m, mv:{...mv}};
      }
      return null;
    }
    return {best, finish};
  }

  const api = Object.freeze({
    wbStats735, statTotal735,
    dynamic736, power736, cure736, mean736, applyMoves736, moveData736, skillData736, species736, bloc736,
    rankScale590,
    chapterIndex590,
    levelCap590,
    battleMoves590,
    VERSION: '5.5.0-core581',
    TYPES,
    TYPE_ID,
    TYPE_ZH,
    TASTE_ITEM,
    DEFAULT_EFF,
    LEVEL_GAP,
    EV_SB,
    EV_MEGA,
    RULES,
    levelGap,
    buildEffMatrix,
    rawEffMatrix,
    effByIds,
    clampEff,
    doubleSwitchScore,
    stallTiebreak,
    evSingle,
    evKey,
    evKeyNum,
    evLegal,
    megaSwaps846,
    fnv1a,
    pmRng,
    tasteCurve,
    tasteMult
  });

  G.PCPCombatCore569 = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : self);
