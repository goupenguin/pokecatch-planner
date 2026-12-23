/**
 * Poke'Catch Planner v4.0.1 — Boss fight HUD remaining-count & win-rate summary
 * Shows at the bottom of boss/raid screens: remaining attempts + win/catch probability.
 */
(function (root) {
  'use strict';

  function parseFromDom(doc) {
    if (!doc) return {};
    const text = ((doc.body && doc.body.innerText) || '').replace(/\s+/g, ' ').slice(0, 8000);
    const out = {};
    const left =
      /(?:还[能可]?打|剩余|还剩|left)\s*([0-9]{1,3})\s*(?:次|场)/i.exec(text) ||
      /([0-9]{1,3})\s*(?:次|场)\s*(?:剩余|还剩)/i.exec(text);
    if (left) out.remaining = +left[1];
    const win =
      /胜率\s*([0-9]+(?:\.[0-9]+)?)\s*%/i.exec(text) ||
      /win(?:\s*rate)?\s*([0-9]+(?:\.[0-9]+)?)\s*%/i.exec(text);
    if (win) out.winRate = +win[1] / 100;
    const catchP =
      /(?:捕捉|捕获|抓到).*?([0-9]+(?:\.[0-9]+)?)\s*%/i.exec(text) ||
      /([0-9]+(?:\.[0-9]+)?)\s*%\s*(?:捕捉|捕获)/i.exec(text);
    if (catchP) out.catches = +catchP[1] / 100;
    const nameM = /(裂空座|固拉多|盖欧卡|雷吉奇卡斯|原始固拉多|原始盖欧卡|Rayquaza|Groudon|Kyogre|Regigigas)/.exec(text);
    if (nameM) out.name = nameM[1];
    return out;
  }

  function summarize(snap) {
    try {
      const doc = root.document;
      const ev = (snap && (snap.ev || snap.event)) || null;
      const target = (snap && (snap.boss || snap.raid)) || (ev && (ev.boss || ev.raid)) || null;
      const bossScreen = doc && doc.querySelector && doc.querySelector('#screen-boss.active, #screen-raid.active, #modal-root.open .boss, #screen-adventure.active .boss-hp');
      const fromDom = parseFromDom(doc);
      const named = !!(fromDom.name || (doc && /裂空座|固拉多|首领|团体战|Rayquaza|Groudon/i.test((doc.body && doc.body.innerText) || '')));
      if (!target && !bossScreen && !named && fromDom.remaining == null) return { active: false };

      const solver = root.PCP_SOLVER_RAID_BOSS;
      let winRate = fromDom.winRate;
      if (winRate == null && target && solver?.estimateWinRate) {
        try { winRate = solver.estimateWinRate(snap, target); } catch (_) {}
      }
      if (winRate == null) {
        winRate = (target && (target.winRate != null ? target.winRate : target.p)) || (snap && snap.bossWinRate) || null;
      }
      const remaining =
        fromDom.remaining != null
          ? fromDom.remaining
          : (target && (target.left != null ? target.left : target.remaining)) || (snap && snap.bossLeft) || null;
      const catches =
        fromDom.catches != null
          ? fromDom.catches
          : (target && (target.catchProb != null ? target.catchProb : target.catchP)) || null;
      const name = fromDom.name || (target && (target.name || target.n)) || (snap && snap.bossName) || 'BOSS';
      const remainingText = remaining != null ? ('还打 ' + remaining + ' 次') : '';
      const probText = winRate != null
        ? ('胜率 ' + (Math.round(+winRate * 1000) / 10) + '%')
        : (catches != null ? ('捕捉 ' + (Math.round(+catches * 1000) / 10) + '%') : '');

      // Ensure a sticky bottom strip exists on boss screens
      if (doc && bossScreen && (remainingText || probText)) {
        let strip = doc.getElementById('pcp-boss-hud-strip');
        if (!strip) {
          strip = doc.createElement('div');
          strip.id = 'pcp-boss-hud-strip';
          strip.setAttribute('data-pcp-owner', 'boss-hud');
          strip.style.cssText =
            'position:fixed;left:0;right:0;bottom:58px;z-index:2147483000;padding:8px 12px;' +
            'background:linear-gradient(180deg,rgba(20,10,28,.92),rgba(12,8,20,.96));' +
            'color:#fff;font:700 14px/1.4 sans-serif;border-top:2px solid #ff4fd8;' +
            'display:flex;gap:12px;justify-content:center;pointer-events:none';
          (doc.body || doc.documentElement).appendChild(strip);
        }
        strip.textContent = [name, remainingText, probText].filter(Boolean).join(' · ');
        strip.style.display = 'flex';
      } else if (doc) {
        const strip = doc.getElementById('pcp-boss-hud-strip');
        if (strip) strip.style.display = 'none';
      }

      return {
        active: !!(remainingText || probText || target || bossScreen || named),
        name: name,
        remaining: remaining,
        winRate: winRate,
        catches: catches,
        remainingText: remainingText,
        probText: probText,
        level: 'red'
      };
    } catch (_) {
      return { active: false };
    }
  }

  function initBossHud() {
    const doc = root.document;
    if (!doc || doc.documentElement?.dataset?.pcpBossHud) return;
    doc.documentElement.dataset.pcpBossHud = '1';
    const kick = () => {
      try {
        const snap = root.PCP_V4?.getSnapshot?.() || null;
        summarize(snap);
      } catch (_) {}
    };
    doc.addEventListener('click', () => setTimeout(kick, 80), true);
    try {
      new MutationObserver(() => setTimeout(kick, 120)).observe(doc.documentElement, { childList: true, subtree: true });
    } catch (_) {}
    setInterval(kick, 2000);
    setTimeout(kick, 800);
  }

  root.PCP_BOSS_HUD = Object.freeze({ summarize: summarize, initBossHud: initBossHud, version: '4.0.1' });
})(typeof globalThis !== 'undefined' ? globalThis : this);
