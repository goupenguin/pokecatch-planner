/**
 * Poke'Catch Planner v4.0.1 — Shiny Sniping 2-Mode Solver (v3.0.15/v3.1.3 Exact Wild RNG Parity)
 *
 * Verified against v3.0.15/v3.1.3 core.js & official v0.6.311 wild encounter RNG:
 *   - Shiny stream: R('wild', at, 0) < wildRate(base, regDone, buffShiny), starting at at = wildN (k = 0)
 *   - Species stream: pickWildAt(R, at, pool, myth, mew) using R('wildsp', at, i++) (mythical consumes i=0)
 *   - Pool resolution: wildPoolOf with wildVariantKey (season/safari/daily spots), questPool (rotom/spiritomb/axew/larvesta),
 *     wildBuffPool (rare/dex berries), wildPhaseAt(t), wildSky(ci, name, indoor, t, roam, wxTable)
 *   - Form/stage decoration: wildDecorate (evolution stages [70,25,5], female R('female', at, 0) < 0.5)
 *   - Reachability & catch check: wildEntryWindow (tide + day/night route skip), huntCatch (R('wildcatch', at, 0..3))
 *   - Distinct collectible form ownership dedup (Rotom/Pumpkaboo/Burmy/Unown/Vivillon/Flabébé/Furfrou/Pichu)
 *   - Dual-Mode Priority State Machine:
 *       mode === 'auto'    (全自动模式): auto-picks optimal unowned shiny; OVERRIDES reservation when window arrives
 *       mode === 'default' (默认模式): follows user manual reservation by default
 */
(function (root, factory) {
  const rng = (typeof module === 'object' && module.exports) ? require('../rng.js') : root.PCP_RNG;
  const slim = (typeof module === 'object' && module.exports) ? require('../save-slim.js') : root.PCP_SAVE_SLIM;
  const actions = (typeof module === 'object' && module.exports) ? require('../../bridge/actions.js') : root.PCP_ACTIONS;
  const api = factory(rng, slim, actions);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_SOLVER_SHINY_SNIPE = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (RNG, SLIM, ACTIONS) {
  'use strict';

  const SHINY_LOCKED_IDS = new Set([90125, 90225]); // Christmas & Illustrator Pikachu cannot be shiny

  // Explicit form-specific evolution pairs (ONLY matching size/cloak/color evolves into matching evo!)
  const FORM_EVO_CHILDREN = Object.freeze({
    412: [413, 414], 41201: [41301, 414], 41202: [41302, 414],
    422: [423], 42201: [42301],
    585: [586], 58501: [58601], 58502: [58602], 58503: [58603],
    669: [670, 671], 66901: [67001, 67101], 66902: [67002, 67102], 66903: [67003, 67103], 66904: [67004, 67104],
    710: [711], 71001: [71101], 71002: [71102], 71003: [71103]
  });

  const DISTINCT_FORM_FAMILIES = Object.freeze({
    172: [172, 17201],
    201: [201, ...Array.from({ length: 27 }, (_, i) => 20101 + i)],
    351: [351, 35101, 35102, 35103],
    386: [386, 38601, 38602, 38603],
    412: [412, 41201, 41202],
    413: [413, 41301, 41302],
    421: [421, 42101],
    422: [422, 42201],
    423: [423, 42301],
    479: [479, 47901, 47902, 47903, 47904, 47905],
    487: [487, 48701],
    521: [521, 52101],
    550: [550, 55001],
    585: [585, 58501, 58502, 58503],
    586: [586, 58601, 58602, 58603],
    592: [592, 59201],
    593: [593, 59301],
    641: [641, 64101],
    642: [642, 64201],
    645: [645, 64501],
    646: [646, 64601, 64602],
    666: [666, ...Array.from({ length: 19 }, (_, i) => 66601 + i)],
    668: [668, 66801],
    669: [669, 66901, 66902, 66903, 66904],
    670: [670, 67001, 67002, 67003, 67004],
    671: [671, 67101, 67102, 67103, 67104],
    676: [676, ...Array.from({ length: 9 }, (_, i) => 67601 + i)],
    678: [678, 67801],
    710: [710, 71001, 71002, 71003],
    711: [711, 71101, 71102, 71103]
  });

  // =========================================================================
  // 1. EXACT v3.0.15 / v3.1.3 WILD RNG & POOL ENGINE
  // =========================================================================
  const rotomRoutes = [
    { id: 479, chapter: 49, key: 'rotom-tv', route: 'Vieux Château', phase: 'night' },
    { id: 47901, chapter: 65, key: 'rotom-heat', route: 'Route 227', skies: ['sun', 'ash'], band: [94, 95] },
    { id: 47902, chapter: 52, key: 'rotom-wash', route: 'Route 213', skies: ['rain', 'storm'] },
    { id: 47903, chapter: 55, key: 'rotom-frost', route: 'Route 217', phase: 'night', skies: ['blizzard'], band: [49, 50] },
    { id: 47904, chapter: 49, key: 'rotom-fan', route: 'Les Éoliennes', skies: ['storm'], band: [18, 19] },
    { id: 47905, chapter: 52, key: 'rotom-mow', route: 'Jardin Trophée', phase: 'day' }
  ];
  const questById = new Map(
    rotomRoutes.map(r => [r.id, r.key]).concat([[442, 'spiritomb'], [636, 'egg:636'], [610, 'axew-nest'], [611, 'axew-nest']])
  );
  const evolutionParents = { 41301: 413, 41302: 413, 42301: 423, 58601: 586, 58602: 586, 58603: 586, 59301: 593, 67001: 670, 67002: 670, 67003: 670, 67004: 670, 67801: 678 };
  const WILD_BERRY = {
    'cheri-berry': { fam: 'rare', mult: 1, only: 0 },
    'bluk-berry': { fam: 'rare', mult: 2, tier: 1 },
    'nanab-berry': { fam: 'rare', mult: 2, tier: 2 },
    'enigma-berry': { fam: 'dex', mult: 3 }
  };
  const ROAM_WX = { 243: 'storm', 244: 'sun', 245: 'rain', 380: 'breeze', 381: 'breeze', 641: 'gale', 642: 'storm' };

  function hasUnown164(registered) {
    for (let id = 20101; id <= 20127; id++) if (registered.has(id)) return true;
    return false;
  }

  function wildRegistered(species, snap) {
    const have = new Set((snap?.dexCaught || []).map(Number));
    for (const id of snap?.dexLost || []) have.add(+id);
    for (const [id, base] of species?.forms || []) {
      if (have.has(+id) && (!species.sp?.[id]?.m || base === 710 || base === 711 || base === 720)) have.add(+base);
    }
    return have;
  }

  function wildRegionDone(region, registered) {
    if (!region) return false;
    if (Number.isInteger(region.lo) && Number.isInteger(region.hi) && region.lo <= region.hi) {
      for (let id = region.lo; id <= region.hi; id++) {
        if (!registered.has(id)) {
          if (id === 201 && hasUnown164(registered)) continue;
          return false;
        }
      }
      return true;
    }
    return !!region.ids?.length && region.ids.every(id => registered.has(+id) || (+id === 201 && hasUnown164(registered)));
  }

  function wildShinyBuff(snap, now = Date.now()) {
    const b = snap?.buffs?.shiny;
    return b?.key === 'starf-berry' && +b.until > now && !(b.side === 'from' && (snap.linkSide || snap.link?.side) === 'to') ? 2 : 1;
  }

  function wildRate(base, regDone, buffShiny) {
    return Math.min(1, (+base || 0) * (regDone ? 2 : 1) * (buffShiny || 1));
  }

  function wildPhaseAt(t = Date.now()) {
    const hour = new Date(Number.isFinite(+t) ? +t : Date.now()).getHours();
    return hour < 8 || hour >= 20 ? 'night' : hour < 10 ? 'morning' : 'day';
  }

  function wildLowTide(t = Date.now()) {
    return Math.floor((Number.isFinite(+t) ? +t : Date.now()) / (3 * 3600e3)) % 2 === 0;
  }

  function wildIsNight(t = Date.now()) {
    const h = new Date(Number.isFinite(+t) ? +t : Date.now()).getHours();
    return h >= 20 || h < 8;
  }

  function wildRouteActive(r, t = Date.now()) {
    if (!r) return false;
    if (r.tide && (r.tide === 'low') !== wildLowTide(t)) return false;
    if ((r.night || r.day) && wildIsNight(t) !== !!r.night) return false;
    return true;
  }

  function wildRoamWeather(roam, ch, t = Date.now()) {
    if (!roam || !roam.at) return null;
    const now = Number.isFinite(+t) ? +t : Date.now();
    const caught = new Set((roam.caught || []).map(Number));
    for (const [id, v] of Object.entries(roam.at)) {
      if (v && +v.ch === +ch && +v.until > now && !caught.has(+id)) return ROAM_WX[id] || null;
    }
    return null;
  }

const zoneClimates=[{"rain":7,"storm":1.5},{"rain":7,"snow":1,"storm":2},{"rain":9,"storm":2.5},{"rain":8,"snow":2,"storm":2},{"rain":8,"storm":2},{"rain":7,"storm":1.5},{"rain":6,"storm":2},{"rain":10,"storm":2.5},{"rain":2,"snow":1,"storm":0.5},null,null,null,null,null,{"rain":4,"storm":1},{"rain":6,"storm":1.5},{"rain":7,"storm":1.5},{"rain":7,"storm":1.5},{"rain":7,"storm":2},{"rain":2,"storm":0.5},{"rain":7,"snow":1,"storm":2},{"rain":2,"storm":0.5},{"rain":2},{"rain":7,"snow":2,"storm":2},{"rain":4,"snow":2,"storm":1},null,null,null,null,null,{"rain":4,"storm":1.5,"snow":4},{"rain":8,"sun":8,"storm":2},{"rain":5,"sun":3,"storm":1.5},{"rain":6,"sun":6,"storm":2},{"rain":4,"sun":7,"storm":1.5,"ash":4},{"sun":3,"rain":5,"storm":1.5},{"sand":6,"sun":7,"rain":1,"storm":0.5},{"rain":15,"sun":5,"storm":4.5},{"rain":8,"sun":5,"storm":2,"fog":3,"snow":1},{"rain":6,"sun":5,"storm":1.5},{"rain":3,"sun":1,"storm":1},{"rain":12,"sun":4,"storm":4},{"sun":3,"rain":1,"storm":0.5},null,null,null,null,null,{"rain":9,"sun":3.5,"storm":2.5},{"rain":16,"sun":4.75,"storm":5},{"rain":8,"sun":2.5,"snow":4,"storm":1.5},{"rain":12,"sun":3,"storm":1.5,"fog":1},{"rain":20,"sun":5.5,"storm":3,"fog":2},{"fog":6,"rain":6,"sun":1,"snow":2,"storm":1.5},{"sun":2.5,"rain":7,"storm":2.5},{"snow":16,"blizzard":17},{"rain":2,"sun":0.5},{"snow":8,"blizzard":1,"fog":1,"rain":3,"sun":0.5,"storm":1},{"sun":5,"rain":6,"storm":2.5},{"rain":3,"sun":0.5,"storm":1},null,null,null,null,null,{"rain":5,"sun":2.5,"snow":2,"storm":1.5,"ash":3,"sand":4},{"rain":7,"sun":6,"storm":1,"fog":4},{"rain":6,"sun":5,"storm":1},{"rain":10,"sun":3,"storm":2},{"sand":9,"sun":2},{"sand":4,"sun":6,"rain":6,"storm":1},{"rain":4,"storm":1,"sun":1},{"rain":4,"sun":4,"storm":1},{"snow":6,"rain":6,"blizzard":0.6,"sun":1},{"rain":14,"fog":2,"snow":4,"blizzard":0.3,"sun":1,"storm":0.5},{"rain":6,"sun":5,"storm":1},{"rain":2,"sun":2,"storm":0.5},null,null,null,null,null,null,{"rain":19,"sun":19,"storm":5,"fog":4},{"rain":9,"sun":7,"storm":2},{"rain":8,"sun":5,"storm":0.5},{"rain":11,"sun":8,"storm":2.5},{"sun":6,"rain":7,"storm":2.5,"sand":4},{"rain":7,"sun":5,"storm":2},{"sun":7,"rain":4,"storm":1},{"sand":10,"sun":4,"rain":4},{"rain":7,"fog":2,"storm":2,"sun":1},{"rain":9,"sun":5,"storm":1,"snow":4,"blizzard":1},{"rain":4,"sun":2},{"rain":13,"sun":3,"snow":3,"storm":1.5,"fog":4},{"fog":3,"rain":6,"sun":3,"storm":1},null,null,null,null,null,{"rain":4,"sun":3,"storm":0.5}];
function zoneChance(key){
  let hash=2166136261;
  for(const char of key)hash=Math.imul(hash^char.charCodeAt(0),16777619);
  hash=Math.imul(hash^(hash>>>16),2246822507);
  hash=Math.imul(hash^(hash>>>13),3266489909);
  return ((hash^(hash>>>16))>>>0)/4294967296}
function chapterSky(chapter,slot,night,climate){
  const key='ch'+chapter;
  let streak=0;
  while(streak<64&&zoneChance(key+'|'+(slot-streak))<0.54)streak++;
  if(streak%2===0)return null;
  const choices=Object.entries(climate).filter(([name])=>!night||name!=='sun');
  let roll=zoneChance(slot+'|'+key)*choices.reduce((total,entry)=>total+entry[1],0);
  return choices.find(entry=>(roll-=entry[1])<=0)?.[0]||null}
function raidHour(key,time){let n=0,slot=Math.floor(time/3600000);while(n<16&&zoneChance('mraid:'+key+'|'+(slot-n))<0.075)n++;return n%2===1;}
const routeClimate={"0|Route 1":"rain storm","0|Route 2":"rain storm","0|Forêt de Jade":"rain storm","1|Route 3":"rain snow storm","1|Mont Sélénite":"","1|Route 4":"rain storm","1|Pont Pépite":"rain storm","2|Route 5":"rain storm","2|Route 6":"rain storm","2|Route 11":"rain storm","2|Grotte Taupiqueur":"","3|Route 9":"rain snow storm","3|Route 10":"rain snow storm","3|Grotte":"","3|Route 8":"rain storm","3|Route 7":"rain storm","4|Tour Pokémon":"","4|Route 12-13":"rain storm","4|Route 14-15":"rain storm","4|Parc Safari":"rain storm","5|Piste Cyclable":"rain storm","5|Routes 7-8":"rain storm","6|Routes 19-20":"rain storm","6|Centrale":"","6|Îles Écume":"rain storm","6|Manoir Pokémon":"","7|Route 21":"rain storm","7|Route 1":"rain storm","7|Forêt de Jade":"rain storm","7|Route 22":"rain storm","8|Route 23":"rain snow storm","8|Route Victoire":"","14|Route 29":"rain storm","14|Routes 30-31":"rain storm","14|Tour Chétiflor":"","15|Route 32":"rain storm","15|Ruines d'Alpha":"rain storm","15|Caves Jumelles":"","15|Route 33":"rain storm","15|Puits Ramoloss":"","16|Bois aux Chênes":"rain storm","16|Route 34":"rain storm","16|Route 35":"rain storm","17|Parc Naturel":"rain storm","17|Route 36":"rain storm","17|Route 37":"rain storm","17|Tour Cendrée":"","18|Route 38":"rain storm","18|Route 39":"rain storm","18|Routes 40-41":"rain storm","19|Îles Tourbillon":"","19|Route 39":"rain storm","20|Route 42":"rain snow storm","20|Mont Creuset":"","20|Route 43":"rain storm","20|Lac Colère":"rain storm","21|Route 43":"rain storm","21|Repaire Rocket":"","21|Repaire Rocket B2":"","22|Doublonville":"rain","22|Sous-sol":"","23|Route 44":"rain snow storm","23|Route de Glace":"","23|Routes 45-46":"rain snow storm","23|Antre du Dragon":"rain storm","24|Route 26":"rain snow storm","24|Route 27":"rain snow storm","24|Route Victoire":"","30|Route 22":"rain storm","30|Route 28":"rain snow storm","30|Mont Argenté":"","30|Sommet":"snow storm","32|Tunnel Mérazon":"","32|Grotte Granite":"","33|Épave":"","34|Chemin Ardent":"","34|Route 113":"ash sun","35|Chutes Météore":"rain storm","36|Désert de la Route 111":"sand sun","36|Tour Mirage":"sand sun","36|New Lavandia":"","36|Tunnel Mérazon":"","38|Mont Mémoria":"","38|Sommet du Mont Mémoria":"fog rain snow","38|Planque Aqua":"","39|Grotte Tréfonds":"","39|Salle de glace":"","40|Planque Magma":"","40|Fonds marins":"","40|Caverne Fondmer":"","41|Grotte Origine":"","42|Route Victoire":"","48|Entrée de Charbourg":"","48|Mine de Charbourg":"","49|Vieux Château":"","50|Route 206":"rain sun snow storm","50|Grotte Revêche":"","50|Route 207":"rain sun snow storm","50|Mont Couronné":"","50|Square Paisible":"rain sun","51|Tour Perdue":"","51|Route 215":"rain fog","52|Tunnel du Ruinemaniac":"","52|Grand Marais":"rain fog","52|Route 212 (sud)":"rain fog","53|Route 210 (nord)":"fog rain","53|Route 211":"rain sun snow storm","53|Mont Couronné (Route 211)":"","54|Île de Fer":"","55|Mont Couronné (Route 216)":"","55|Route 216":"snow blizzard","55|Route 217":"blizzard snow","55|Rive du Lac Savoir":"blizzard snow","55|Lac Savoir":"blizzard snow","57|Mont Couronné":"","57|Mont Couronné enneigé":"snow blizzard fog","59|Route Victoire":"","65|Route 225":"rain sun snow storm","65|Route 227":"ash sun","65|Route 228":"sand sun","65|Mont Abrupt":"","66|Vestiges du Rêve":"fog rain sun","67|Veine Souterraine":"","69|Route 4":"sand sun","69|Désert Délassant":"sand sun","69|Château Enfoui":"","70|Route 4 (nord)":"sand sun","71|Pont Yoneuve":"rain storm","71|Hangar Frigorifique":"","72|Grotte Électrolithe":"","72|Grotte Parsemille":"","73|Route 7":"snow rain blizzard","73|Tour des Cieux":"","73|Route 7 (nord)":"snow rain blizzard","73|Mont Foré":"","74|Tourbière Flocombe":"rain fog","74|Route 8":"rain fog","74|Tour Dragospire":"snow rain blizzard","76|Route Victoire":"","83|Pont du Hameau":"rain storm","83|Bois des Illusions":"fog rain","83|Grotte Cyclopéenne":"","86|Cave Connecterre":"","87|Route 9":"sand sun","87|Grotte Étincelante":"","88|Grotte Miroitante":"","90|Route 13":"sand sun","90|Route 13 (nord)":"sand sun","91|Route 14":"rain fog storm","92|Caverne Gelée":"","92|Route 17":"snow blizzard","94|Route 18":"rain sun snow storm","94|Route 19":"rain fog snow","94|Route 19 (ouest)":"rain fog snow","95|Route 20":"fog rain","95|Route Victoire":"","95|Route Victoire (sommet)":"","101|Grotte Coda":"","101|Grotte Coda (fond)":""};
const raidSkies={
 '0|Route 1':['pidgeotite','gale'],'0|Route 2':['pidgeotite','gale'],
 '4|Route 12-13':['slowbronite','rain'],'20|Lac Colère':['gyaradosite','storm'],
 '33|Route 110':['manectite','storm'],'35|Route 114':['altarianite','gale'],
 '37|Route 120':['absolite','storm'],'38|Sommet du Mont Mémoria':['glalitite','snow'],
 '39|Route 124':['sharpedonite','rain'],'55|Route 216':['abomasite','blizzard'],'55|Route 217':['abomasite','blizzard']
};
function wildSky(ci,name,indoor,t,roam,table){
  if(indoor)return null;
  const slot=Math.floor(t/3600000);
  if(ci===40)return slot%2?'sun':'storm';
  const override=wildRoamWeather(roam,ci,t);
  if(override)return override;
  const rec=table?.ch?.[ci]?.nodes?.[name];
  if(rec?.eff&&table.t0){
    const i=slot-Math.floor(Date.parse(table.t0.replace(' ','T')+':00+08:00')/3600000);
    if(i>=0&&i<rec.eff.length)return rec.eff[i]||null;
  }
  const key=ci+'|'+name,raid=raidSkies[key];
  if(raid&&raidHour(raid[0],t))return raid[1];
  const climate=zoneClimates[ci],allowed=routeClimate[key]??'rain sun storm';
  if(!climate||!allowed)return null;
  const raw=chapterSky(ci,slot,wildIsNight(t),climate);
  if(!raw)return null;
  const translated={rain:['snow'],storm:['rain','snow'],snow:['rain','blizzard'],blizzard:['snow','rain']};
  const types=allowed.split(' ');
  return [raw,...(translated[raw]||[])].find(x=>types.includes(x))||null;
}
// Split the shiny stream at the exact expiry. Never infer extra boosted

  const wDayLocal = t => {
    const d = new Date(t);
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  };
  let wParisFmt = null, parisHour = null, parisFields = null;
  function parisParts(time) {
    const hour = Math.floor(+time / 3600000);
    if (hour === parisHour && parisFields) return parisFields;
    wParisFmt = wParisFmt || new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
    const fields = Object.fromEntries(wParisFmt.formatToParts(new Date(time)).map(part => [part.type, part.value]));
    if (Number.isFinite(hour)) { parisHour = hour; parisFields = fields; }
    return fields;
  }
  const wDayParis = t => {
    try { const p = parisParts(t); return Date.UTC(+p.year, +p.month - 1, +p.day) / 864e5; }
    catch (_) { return wDayLocal(t); }
  };

  const wG = r => (r = Math.imul(r ^ r >>> 16, 2146121005), r = Math.imul(r ^ r >>> 15, 2221713035), ((r ^ r >>> 16) >>> 0) / 4294967296);
  const wSpotCache = new Map();
  function wSpotZone(r, h) {
    const Re = r.rare && Math.floor(Date.parse(r.from) / 864e5);
    if (!r.rare || h < Re) return r.zones[(Math.imul(h, 2654435761) >>> 0) % r.zones.length];
    let Je = wSpotCache.get(r);
    if (!Je) {
      const [lo, hi] = r.gap;
      const common = r.zones.filter(z => !r.rare.some(x => x.includes(z)));
      wSpotCache.set(r, Je = { days: [], lo, hi, common, round: [], seen: 0, at: r.rare.map(() => 0), next: r.rare.map((_, i) => Re + 2 + i * 3) });
    }
    while (Je.days.length <= h - Re) {
      const day = Re + Je.days.length;
      const gi = Je.next.indexOf(day);
      if (gi >= 0) {
        const grp = r.rare[gi], k = Je.at[gi]++;
        Je.days.push(grp[k % grp.length]);
        let nx = day + Je.lo + Math.floor(wG(gi * 7919 + k * 104729 + 1) * (Je.hi - Je.lo + 1));
        if (Je.next.includes(nx)) nx += nx - day < Je.hi ? 1 : -1;
        Je.next[gi] = nx;
      } else {
        if (!Je.round.length) {
          const rd = Math.floor(Je.seen / Je.common.length), l = [...Je.common];
          for (let x = l.length - 1; x > 0; x--) {
            const q = Math.floor(wG(rd * 31337 + x * 7 + 2) * (x + 1));
            [l[x], l[q]] = [l[q], l[x]];
          }
          if (l[0] === Je.days[Je.days.length - 1]) [l[0], l[1]] = [l[1], l[0]];
          Je.round = l;
        }
        Je.seen++;
        Je.days.push(Je.round.shift());
      }
    }
    return Je.days[h - Re];
  }

  function wildVariantKey(route, t, W) {
    const d = route && route.dims;
    if (!d) return '';
    W = W || {};
    const now = Number.isFinite(+t) ? +t : Date.now();
    const parts = [];
    if (d.season) {
      const S = W.seasons || ['spring', 'summer', 'autumn', 'winter'];
      parts.push('s:' + S[Math.floor(wDayLocal(now) / 3) % S.length]);
    }
    if (d.safari && W.safari) {
      const ty = W.safari.types, F = wDayParis(now);
      parts.push('t:' + ty[(F % ty.length + ty.length) % ty.length]);
    }
    for (const i of d.spots || []) {
      const sp = W.spots && W.spots[i];
      let on = 0;
      if (sp) {
        const z = wSpotZone(sp, wDayParis(now));
        const mine = route.spz && route.spz[i];
        on = mine != null && z === mine ? 1 : 0;
      }
      parts.push('d' + i + ':' + on);
    }
    return parts.join('|');
  }

  function rotomActive(rule, phase, weather) {
    return (!rule.phase || rule.phase === (phase === 'morning' ? 'day' : phase)) && (!rule.skies || rule.skies.includes(weather));
  }

  function wildGifts(gifts) {
    return Object.fromEntries([...questById.values()].filter(key => gifts?.[key]).map(key => [key, true]));
  }

  function questPool(rows, route, phase, weather, reg, giftsObj) {
    if (!giftsObj || !['sinnoh', 'unova', 'kalos'].includes(reg)) return rows;
    const eligible = rows.filter(([id]) => !questById.has(+id) || giftsObj[questById.get(+id)]);
    const rule = reg === 'sinnoh' && rotomRoutes.find(entry => entry.route === route.nm);
    if (rule?.band && giftsObj[rule.key] && rotomActive(rule, phase, weather) && !eligible.some(([id]) => +id === rule.id)) {
      eligible.push([rule.id, 5, ...rule.band]);
      eligible.sort((a, b) => a[0] - b[0]);
    }
    return eligible;
  }

  function wildStages(W, id, lv, reg) {
    if (!W || !W.evo || lv == null) return [{ id: +id, p: 1 }];
    const hi = (W.dexHi && W.dexHi[reg]) || 151;
    const base = x => W.forms?.[x] || evolutionParents[x] || x;
    const chain = [+id];
    let cur = +id;
    while (chain.length < 3) {
      const nx = (W.evo[cur] || []).find(e => base(e[0]) <= hi && e[1] <= lv);
      if (!nx) break;
      cur = +nx[0];
      chain.push(cur);
    }
    const odds = (W.stageOdds || [70, 25, 5]).slice(0, chain.length);
    const sum = odds.reduce((a, b) => a + b, 0) || 1;
    return chain.map((c, i) => ({ id: c, p: odds[i] / sum }));
  }

  function wildBuffCtx(o) {
    if (!o || !o.buffs) return null;
    const now = +o.now || Date.now();
    const act = fam => {
      const v = o.buffs[fam];
      return v && +v.until > now && WILD_BERRY[v.key] && WILD_BERRY[v.key].fam === fam && !(v.side === 'from' && o.linkSide === 'to') ? v : null;
    };
    const r = act('rare'), d = act('dex');
    const rare = r ? WILD_BERRY[r.key] : null;
    const dexMult = d ? WILD_BERRY[d.key].mult : 1;
    if (!rare && !(dexMult > 1)) return null;
    const here = {};
    for (const [rg, ids] of Object.entries(o.dexHere || {})) here[rg] = new Set((ids || []).map(Number));
    return {
      rare, dexMult, here,
      tierOf: o.W && o.W.tier ? (id => +o.W.tier[id] || 0) : (() => 0),
      W: o.W || null
    };
  }

  function wildBuffM(B, id, reg) {
    const t = B.tierOf(+id);
    const Y = B.rare ? (B.rare.only != null ? (t === B.rare.only ? 1 : 0) : (t === B.rare.tier ? B.rare.mult : 1)) : 1;
    const h = B.here[reg];
    return Y * ((h && h.has(+id)) ? 1 : B.dexMult);
  }

  function wildBuffPool(rows, reg, B) {
    if (!B || !reg || !rows || !rows.length) return rows;
    const out = rows.map(p => {
      const st = wildStages(B.W, p.id, p.max != null ? p.max : p.min, reg);
      const f = st.reduce((s, x) => s + x.p * wildBuffM(B, x.id, reg), 0);
      return f === 1 ? p : { ...p, w: p.w * f };
    });
    return out.some(p => p.w > 0) ? out : rows;
  }

  function wildPoolOf(route, phase, weather, reg, t, buff, gifts, meta) {
    if (!route) return [];
    if (route.pools && route.cb) {
      const ph = route.indoor ? 'day' : (phase || 'day');
      const wx = (route.indoor || !weather) ? 'clear' : weather;
      const vk = route.cbs ? wildVariantKey(route, t, meta) : '';
      const CB = (vk && route.cbs && route.cbs[vk]) || route.cb;
      let k = CB[ph + '|' + wx];
      if (k == null) k = CB[ph + '|clear'];
      if (k == null) k = 0;
      const rows = questPool(route.pools[k] || [], route, ph, wx, reg, gifts);
      return wildBuffPool(rows.map(r => ({ id: +r[0], w: +r[1], min: +r[2], max: +r[3] })), reg, buff);
    }
    return [];
  }

  // Exact official oe(): species + level from sequential R('wildsp', wildN, i++)
  function pickWildAt(R, wildN, pool, myth, mew = 3e-4) {
    if (!R || !pool || !pool.length) return null;
    let i = 0;
    const roll = () => R('wildsp', wildN, i++);
    if (myth && myth.id) {
      if (roll() < mew) return { id: +myth.id, myth: 1, share: mew, lv: null };
    }
    const tot = pool.reduce((s, p) => s + (+p.w || 0), 0) || 1;
    let x = roll() * tot;
    let hit = null;
    for (const p of pool) {
      x -= (+p.w || 0);
      if (x <= 0) { hit = p; break; }
    }
    if (!hit) hit = pool[0];
    const lv = hit.min != null ? hit.min + Math.floor(roll() * ((hit.max ?? hit.min) - hit.min + 1)) : null;
    return { id: +hit.id, myth: 0, share: (+hit.w || 0) / tot, lv };
  }

  function wildForm(R, W, id, at) {
    if (!W) return id;
    if (+id === 666 && W.viv) return id;
    const f = W.female && W.female[id];
    if (f && R('female', at, 0) < 0.5) return +f;
    return id;
  }

  function wildDecorate(R, W, sp, at, reg, buffs) {
    if (!sp || sp.myth) return sp;
    let st = wildStages(W, sp.id, sp.lv, reg);
    if (buffs && reg) {
      const q = st.map(s => ({ id: s.id, p: s.p * wildBuffM(buffs, s.id, reg) }));
      const t = q.reduce((a, b) => a + b.p, 0);
      if (t > 0) st = q.map(s => ({ id: s.id, p: s.p / t }));
    }
    sp.stages = st.map(s => ({ id: wildForm(R, W, s.id, at), p: s.p }));
    sp.base = sp.id;
    return sp;
  }

  function wildEntryWindow(routes, name, left, t, part) {
    if (!Array.isArray(routes) || !Number.isInteger(left) || left < 1) return null;
    const usePart = Number.isInteger(part) && part >= 1 && routes[part - 1] && routes[part - 1].nm === name ? part - 1 : -1;
    let before = 0;
    for (let i = 0; i < routes.length; i++) {
      const r = routes[i];
      if (!wildRouteActive(r, t)) continue;
      const count = Number(r.wild);
      if (!Number.isInteger(count) || count < 0) return null;
      if (usePart >= 0 ? i === usePart : r.nm === name) {
        if (!count) return null;
        const min = before + 1, max = before + count;
        return { min, max, wait: Math.max(0, left - max), missed: left < min };
      }
      before += count;
    }
    return null;
  }

  function huntCatch(R, id, at, mult = 1, known) {
    const rate = known || ([412, 41201, 41202, 415].includes(id) ? 120 : id === 420 ? 190 : id === 446 ? 50 : [265, 349].includes(id) ? 255 : [352, 311, 312].includes(id) ? 200 : [570, 610].includes(id) ? 75 : id === 442 ? 100 : id === 113 ? 30 : [20126, 20127].includes(id) ? 225 : [71001, 71002, 71003].includes(id) ? 120 : 45);
    const threshold = Math.pow(Math.min(0.6 * mult, rate * 0.6 / 255 * mult), 0.25);
    for (let i = 0; i < 4; i++) if (R('wildcatch', at, i) >= threshold) return false;
    return true;
  }

  function predictWildShinies(R, wildN, rate, count = 5, max = 200000) {
    if (!R || !(rate > 0)) return [];
    const limit = Math.max(1, Math.min(20, (+count | 0) || 1));
    const ats = [];
    let cur = Math.max(0, Math.floor(+wildN || 0));
    while (ats.length < limit) {
      let k = 0;
      while (k < max && !(R('wild', cur + k, 0) < rate)) k++;
      if (k >= max) break;
      ats.push(cur + k);
      cur += k + 1;
    }
    return ats.map(at => ({ left: at - wildN + 1, at }));
  }

  function upcomingWild(R, wildN, pool, myth, mew, rate, n = 24, W, reg) {
    const out = [];
    if (!R || !pool) return out;
    for (let k = 0; k < n; k++) {
      const at = wildN + k;
      const sp = pickWildAt(R, at, pool, myth, mew);
      if (!sp) break;
      if (W) wildDecorate(R, W, sp, at, reg);
      out.push({ step: k + 1, at, id: sp.id, myth: !!sp.myth, shiny: R('wild', at, 0) < rate, share: sp.share, lv: sp.lv, stages: sp.stages });
    }
    return out;
  }

  // =========================================================================
  // 2. DISTINCT-FORM OWNED-SHINY DEDUP (Never collapses distinct forms; never counts seenShiny)
  // =========================================================================
  function buildOwnedShinySet(snap) {
    const owned = new Set();
    for (const id of snap?.dexShiny || []) owned.add(+id);
    for (const m of snap?.mons || []) {
      if (m.s) owned.add(+m.i);
    }
    for (const pm of snap?.pension?.mons || []) {
      if (pm.shiny || pm.s) owned.add(+(pm.id || pm.i));
    }
    return owned;
  }

  function isShinyTargetOwned(snap, targetFormId, opts = {}) {
    const id = +targetFormId;
    if (!(id > 0) || SHINY_LOCKED_IDS.has(id)) return true;
    const ownedSet = opts._ownedSet || buildOwnedShinySet(snap);
    return ownedSet.has(id);
  }

  // =========================================================================
  // 3. REAL-GAME-PARITY SHINY WINDOW SCANNER
  // =========================================================================
  function scanUpcomingShinyWindows(snap, data, opts = {}) {
    const wildN = Math.max(0, Math.floor(+(snap?.wildN || 0)));
    const W = data?.wild || null;
    const seed = snap?.seed || { since: '', id: '' };
    const R = RNG.mkRoll(W?.key || RNG.CS_HASH_KEY, seed.since, seed.id);
    const now = Number.isFinite(+opts.now) ? +opts.now : Date.now();
    const secPerWild = +(opts.secPerWild || 4.2);

    if (Array.isArray(opts.windows)) {
      return opts.windows
        .map(w => ({
          n: +w.n,
          at: +w.n,
          battlesLeft: Math.max(0, +w.n - wildN),
          etaSeconds: Math.max(0, Math.round((+w.n - wildN) * secPerWild)),
          candidates: Array.isArray(w.candidates) ? w.candidates : []
        }))
        .filter(w => w.n >= wildN)
        .sort((a, b) => a.n - b.n);
    }

    const baseRate = +(opts.shinyRate || W?.shinyRate || 1 / 2048);
    const registered = wildRegistered(data?.species, snap);
    const regDoneMap = {};
    for (const [reg, regObj] of Object.entries(data?.species?.regions || {})) {
      regDoneMap[reg] = wildRegionDone(regObj, registered);
    }
    const maxRegDone = Object.values(regDoneMap).some(Boolean);
    const buffNow = wildShinyBuff(snap, now);
    const maxRate = wildRate(baseRate, maxRegDone, buffNow);
    const horizon = Math.max(1, Math.min(200000, +(opts.horizon || 20000)));
    const maxWindows = opts.maxWindows || 8;
    const gifts = snap?.wildGifts ? wildGifts(snap.wildGifts) : null;

    const hits = [];
    for (let k = 0; k < horizon; k++) {
      const at = wildN + k;
      const rWild = R('wild', at, 0);
      if (rWild >= maxRate) continue;

      const tAt = now + Math.round(k * secPerWild * 1000);
      const buffAt = wildShinyBuff(snap, tAt);
      const candidates = extractRouteCandidatesForAt(snap, data, R, at, rWild, tAt, regDoneMap, baseRate, buffAt, gifts, opts);
      if (!candidates.length) continue;

      hits.push({
        n: at,
        at,
        left: k + 1,
        battlesLeft: k,
        etaSeconds: Math.round(k * secPerWild),
        arrivalTime: tAt,
        rWild,
        candidates
      });
      if (hits.length >= maxWindows) break;
    }
    return hits;
  }

  function extractRouteCandidatesForAt(snap, data, R, at, rWild, tAt, regDoneMap, baseRate, buffAt, gifts, opts = {}) {
    const W = data?.wild;
    if (!W?.ch) return [];
    const unlocked = Math.max(0, +(snap?.story?.unlocked ?? 100));
    const phase = opts.phase || wildPhaseAt(tAt);
    const buff = wildBuffCtx({ buffs: snap?.buffs, now: tAt, linkSide: snap?.linkSide || snap?.link?.side, dexHere: snap?.dexHere, W });
    const left = Math.max(1, at - Math.max(0, Math.floor(+(snap?.wildN || 0))) + 1);
    const out = [];

    for (const ch of W.ch) {
      if (ch.i > unlocked) continue;
      const regRate = wildRate(baseRate, !!regDoneMap[ch.reg], buffAt);
      if (rWild >= regRate) continue; // This region does NOT shine at this encounter!

      const myth = ch.myth || (W.myth && W.myth[ch.reg]) || null;
      const routes = ch.routes || [];
      for (let ri = 0; ri < routes.length; ri++) {
        const rt = routes[ri];
        if (!wildRouteActive(rt, tAt)) continue;
        const win = wildEntryWindow(routes, rt.nm, left, tAt, ri + 1);
        if (win && win.missed) continue;

        const wx = opts.weather || wildSky(ch.i, rt.nm, rt.indoor, tAt, snap?.roam, data?.wx) || 'clear';
        const pool = wildPoolOf(rt, phase, rt.indoor ? null : wx, ch.reg, tAt, buff, gifts, W);
        if (!pool.length) continue;

        const sp = pickWildAt(R, at, pool, myth, W.mew || 3e-4);
        if (!sp) continue;
        wildDecorate(R, W, sp, at, ch.reg, buff);

        const topStage = (sp.stages && sp.stages[0]) ? sp.stages[0] : { id: sp.id, p: 1 };
        const id = +topStage.id;
        out.push({
          id,
          baseId: +sp.id,
          myth: !!sp.myth,
          lv: sp.lv,
          stages: sp.stages || [{ id, p: 1 }],
          chapter: ch.i,
          region: ch.reg,
          route: rt.zh || rt.nm,
          routeNm: rt.nm,
          part: ri + 1,
          routeKey: ch.i + ':' + rt.nm,
          phase,
          weather: rt.indoor ? 'indoor' : wx,
          entryWindow: win,
          probability: +((sp.share || 0.01) * (topStage.p || 1)).toFixed(4),
          rarityScore: +(1 / Math.max(0.0003, (sp.share || 0.01) * (topStage.p || 1))).toFixed(2)
        });
      }
    }

    if (Array.isArray(opts.specialCandidates)) {
      for (const sc of opts.specialCandidates) {
        if ((sc.chapter ?? 0) <= unlocked) {
          out.push({
            id: +sc.id,
            chapter: sc.chapter ?? 0,
            region: sc.region || 'sinnoh',
            route: sc.route || '特殊事件点',
            routeKey: sc.routeKey || ('special:' + sc.id),
            probability: +(sc.probability ?? 1),
            rarityScore: +(sc.rarityScore ?? 120)
          });
        }
      }
    }
    return out;
  }

  // =========================================================================
  // 4. CANDIDATE PICKER & DUAL-MODE PRIORITY STATE MACHINE
  // =========================================================================
  function pickOptimalUnownedCandidate(candidates, ownedSet, data) {
    const missing = [];
    for (const c of candidates || []) {
      const id = +c.id;
      if (!(id > 0) || SHINY_LOCKED_IDS.has(id)) continue;
      if (ownedSet.has(id)) continue; // STRICT OWNED-SHINY EXCLUSION (exact form ID!)
      const isDistinctForm = !SLIM.isMegaId(id) && id >= 10000 && id < 90000;
      const isMyth = !!c.myth;
      const isStarterOrRare = (c.rarityScore || 1) >= 15;
      const priorityScore =
        (isMyth ? 1000 : 0) +
        (isDistinctForm ? 500 : 0) +
        (isStarterOrRare ? 150 : 0) +
        Math.min(300, +(c.rarityScore || 10));
      missing.push({
        ...c,
        id,
        name: data?.species?.sp?.[id]?.n || String(id),
        isDistinctForm,
        priorityScore: +priorityScore.toFixed(2)
      });
    }
    missing.sort((a, b) => b.priorityScore - a.priorityScore || a.chapter - b.chapter);
    return { bestMissing: missing[0] || null, allMissing: missing };
  }

  function solveShinySnipePlan(snap, data, opts = {}) {
    const mode = opts.mode === 'auto' ? 'auto' : 'default';
    const manualReservation = opts.manualReservation || null;
    const ownedSet = buildOwnedShinySet(snap);
    const arriveThresholdBattles = Math.max(1, +(opts.arriveThresholdBattles ?? 20));
    const preAlertThresholdBattles = Math.max(arriveThresholdBattles, +(opts.preAlertThresholdBattles ?? 80));

    const windows = scanUpcomingShinyWindows(snap, data, opts);
    const evaluatedWindows = windows.map(w => {
      const picked = pickOptimalUnownedCandidate(w.candidates, ownedSet, data);
      return {
        ...w,
        bestMissing: picked.bestMissing,
        missingCount: picked.allMissing.length,
        topMissing: picked.allMissing.slice(0, 6)
      };
    });

    const nextAutoWindow = evaluatedWindows.find(w => w.bestMissing) || null;
    const nextAutoTarget = nextAutoWindow ? { ...nextAutoWindow.bestMissing, n: nextAutoWindow.n, battlesLeft: nextAutoWindow.battlesLeft, etaSeconds: nextAutoWindow.etaSeconds } : null;
    const autoWindowArrived = !!(nextAutoTarget && nextAutoTarget.battlesLeft <= arriveThresholdBattles);

    const reservationValid = !!(manualReservation && manualReservation.id && !isShinyTargetOwned(snap, manualReservation.id, { _ownedSet: ownedSet }));

    let activeSource = 'none';
    let activeTarget = null;
    let overrideNotice = '';
    let suspendedReservation = null;

    if (mode === 'auto') {
      if (autoWindowArrived && nextAutoTarget) {
        activeSource = 'auto_override';
        activeTarget = nextAutoTarget;
        if (reservationValid && +manualReservation.id !== +nextAutoTarget.id) {
          suspendedReservation = manualReservation;
          overrideNotice = '全自动目标 ' + nextAutoTarget.name + ' 窗口已到（剩 ' + nextAutoTarget.battlesLeft + ' 战），已自动优先生效并暂挂原预约';
        }
      } else if (nextAutoTarget) {
        activeSource = 'auto';
        activeTarget = nextAutoTarget;
        if (reservationValid && +manualReservation.id !== +nextAutoTarget.id) suspendedReservation = manualReservation;
      } else if (reservationValid) {
        activeSource = 'reservation';
        activeTarget = manualReservation;
      }
    } else {
      if (reservationValid) {
        activeSource = 'reservation';
        activeTarget = manualReservation;
      } else if (nextAutoTarget) {
        activeSource = 'auto_fallback';
        activeTarget = nextAutoTarget;
      }
    }

    const activeBattlesLeft = activeTarget?.battlesLeft ?? Infinity;
    const preSnipePopup = activeTarget && activeBattlesLeft <= preAlertThresholdBattles
      ? {
          active: true,
          persistent: true,
          targetId: activeTarget.id,
          targetName: activeTarget.name || data?.species?.sp?.[activeTarget.id]?.n || ('#' + activeTarget.id),
          route: activeTarget.route || '',
          chapter: activeTarget.chapter ?? null,
          battlesLeft: activeBattlesLeft,
          etaSeconds: activeTarget.etaSeconds ?? Math.round(activeBattlesLeft * 4.2),
          source: activeSource,
          message: '即将到达异色狙击点：' + (activeTarget.name || '#' + activeTarget.id) + '（' + (activeTarget.route || '目标点') + '，还差 ' + activeBattlesLeft + ' 战）'
        }
      : { active: false, persistent: false };

    const nowMs = Number.isFinite(+opts.now) ? +opts.now : Date.now();
    const hourComparison = [0, 1, 2].map(offsetH => {
      const t = nowMs + offsetH * 3600000;
      return {
        offsetHours: offsetH,
        label: offsetH === 0 ? '现在' : ('+' + offsetH + '小时'),
        phase: wildPhaseAt(t),
        timestamp: t,
        topTarget: nextAutoTarget ? { id: nextAutoTarget.id, name: nextAutoTarget.name, route: nextAutoTarget.route } : null
      };
    });

    return {
      kind: 'shiny_snipe_plan',
      mode,
      activeSource,
      activeTarget,
      autoWindowArrived,
      suspendedReservation,
      overrideNotice,
      preSnipePopup,
      ownedShinyCount: ownedSet.size,
      windows: evaluatedWindows,
      hourComparison
    };
  }

  return Object.freeze({
    SHINY_LOCKED_IDS,
    FORM_EVO_CHILDREN,
    DISTINCT_FORM_FAMILIES,
    // Exact v3.0.15/v3.1.3 wild RNG exports
    wildRegistered,
    wildRegionDone,
    wildShinyBuff,
    wildRate,
    wildPhaseAt,
    wildLowTide,
    wildIsNight,
    wildRouteActive,
    wildRoamWeather,
    wildSky,
    wildVariantKey,
    wildGifts,
    wildStages,
    wildBuffCtx,
    wildPoolOf,
    pickWildAt,
    wildForm,
    wildDecorate,
    wildEntryWindow,
    huntCatch,
    predictWildShinies,
    upcomingWild,
    // v4 solver exports
    buildOwnedShinySet,
    isShinyTargetOwned,
    scanUpcomingShinyWindows,
    pickOptimalUnownedCandidate,
    solveShinySnipePlan
  });
});
