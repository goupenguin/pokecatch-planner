/* page-world bridge: read FriendLend + MegaRaid from live game, never write save */
(function () {
  'use strict';
  if (window.__pcpPageBridge403) return;
  window.__pcpPageBridge403 = true;
  const BONUS = [1.03, 1.06, 1.1, 1.15];
  const LOOT = [0.03, 0.06, 0.1, 0.15];
  function levels() {
    try {
      return (window.CONFIG && window.CONFIG.FRIENDS && window.CONFIG.FRIENDS.LEVELS) || [1, 15, 40, 80];
    } catch (_) {
      return [1, 15, 40, 80];
    }
  }
  function levelOf(pts) {
    const L = levels();
    let n = 0;
    for (const x of L) if ((+pts || 0) >= x) n++;
    return n;
  }
  function snapshot() {
    const a = window;
    const FL = a.FriendLend || (a.App && a.App.FriendLend) || null;
    const FG = a.FriendGifts || (a.App && a.App.FriendGifts) || null;
    const MR = a.MegaRaid || (a.App && a.App.MegaRaid) || null;
    const Cloud = a.Cloud || (a.App && a.App.Cloud) || null;
    const out = { at: Date.now(), offers: [], mega: null, caps: { maxPerFriend: 3 } };
    try {
      if (FL && typeof FL.offers === 'function') {
        const used = (FL.st && FL.st().used) || {};
        const list = FL.offers() || [];
        for (const m of list) {
          if (!m || !m.uid || !m.lent) continue;
          const friend = FL.friendOf ? FL.friendOf(m.lent.from) : null;
          const pts = FG && friend ? (FG.ptsOf ? FG.ptsOf(friend) : FL.total ? FL.total(friend) : 0) : (FL.total && friend ? FL.total(friend) : 0);
          const lv = FG && FG.level ? FG.level(pts) : levelOf(pts);
          const locked = !!(FL.lock && FL.lock(m));
          const usedToday = !!used[m.uid] || Object.keys(used).filter(k => String(k).startsWith('f:' + m.lent.from + ':')).length >= (FL.MAX || 3);
          out.offers.push({
            u: String(m.uid),
            i: +m.id,
            l: +m.level || 1,
            s: m.shiny ? 1 : 0,
            r: Math.max(0, Math.min(5, Math.floor(+m.rank || 0))),
            taste: m.taste || null,
            lent: { from: String(m.lent.from), name: String(m.lent.name || ''), u: m.lent.u },
            fp: +pts || 0,
            fl: +lv || 0,
            fm: lv ? BONUS[lv - 1] || 1 : 1,
            fb: lv ? LOOT[lv - 1] || 0 : 0,
            lock: locked || usedToday,
            why: locked ? String(FL.lock(m) || '') : usedToday ? '今日已借过' : null
          });
        }
      } else if (Cloud && Cloud.friends && Array.isArray(Cloud.friends.list)) {
        for (const fr of Cloud.friends.list) {
          if (fr.status !== 'accepted' || !Array.isArray(fr.lend)) continue;
          const pts = +(fr.pts || 0) + (Array.isArray(fr.fpIn) ? +fr.fpIn[0] || 0 : 0);
          const lv = levelOf(pts);
          for (const k of fr.lend) {
            if (!k || !k.id) continue;
            out.offers.push({
              u: 'f:' + fr.uid + ':' + k.u,
              i: +k.id,
              l: +k.level || 1,
              s: k.shiny ? 1 : 0,
              r: Math.max(0, Math.min(5, Math.floor(+k.rank || 0))),
              taste: k.taste || null,
              lent: { from: String(fr.uid), name: String(fr.name || ''), u: k.u },
              fp: pts,
              fl: lv,
              fm: lv ? BONUS[lv - 1] || 1 : 1,
              fb: lv ? LOOT[lv - 1] || 0 : 0,
              lock: false,
              why: null
            });
          }
        }
      }
    } catch (e) {
      out.err = String(e && e.message || e).slice(0, 120);
    }
    try {
      if (MR) {
        const next = typeof MR.next === 'function' ? MR.next() : null;
        const boss = typeof MR.boss === 'function' ? MR.boss() : null;
        const week = typeof MR.week === 'function' ? MR.week() : null;
        const closed = typeof MR.closed === 'function' ? MR.closed() : null;
        const id = next && next.boss ? +next.boss : boss ? +boss : week && week.boss ? +week.boss : null;
        const step = id && typeof MR.nextStep === 'function' ? MR.nextStep(id) : null;
        try {
        const df = a.DayFile && a.DayFile.file;
        if (df) {
          out.dayfile = { mega: df.mega || null, megaNext: df.megaNext || null, day: df.day || null };
          out.megaNext = df.megaNext || null;
        }
      } catch (_) {}
      out.mega = {
          id,
          week: (next && next.week) || (week && week.week) || null,
          closed: !!closed,
          next: !!(next && next.boss),
          stage: next && next.stage != null ? next.stage : null,
          step: step,
          label: id ? null : null
        };
      }
    } catch (e) {
      out.megaErr = String(e && e.message || e).slice(0, 120);
    }
    try {
      const cas = a.Screens && a.Screens.casino;
      if (cas && typeof cas.pushT === 'function') {
        const Zo = cas.pushT();
        if (Zo) {
          const CP = a.CoinPusher;
          out.push = {
            seed: Zo.seed,
            t: Zo.t,
            gauge: Zo.gauge,
            coins: (Zo.coins && Zo.coins.length) || 0,
            tb: CP && CP.pack ? CP.pack(Zo) : null,
            le: Zo.rand && Zo.rand._le ? Zo.rand._le() : null
          };
        }
      }
    } catch (e) { out.pushErr = String(e && e.message || e).slice(0, 80); }
    return out;
  }
  function publish() {
    const data = snapshot();
    try {
      sessionStorage.setItem('pcp-page-bridge', JSON.stringify(data));
    } catch (_) {}
    try {
      window.dispatchEvent(new CustomEvent('pcp-page-bridge', { detail: data }));
    } catch (_) {}
  }
  publish();
  setInterval(publish, 15000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) publish();
  });
  window.addEventListener('pcp-page-bridge-req', publish);
})();
