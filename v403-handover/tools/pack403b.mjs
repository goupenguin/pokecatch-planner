import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execSync } from 'child_process';

const base = process.env.PACK_BASE; // folder containing work-chrome/, work-firefox/, base-firefox/, out/
const w = path.join(base, 'work-chrome');
const wf = path.join(base, 'work-firefox');
const bf = path.join(base, 'base-firefox');
const out = path.join(base, 'out');
fs.mkdirSync(out, { recursive: true });

// 1) Re-embed latest page-bridge.js into game.js cleanly using exact marker /* 4.0.3 page bridge */
{
  let s = fs.readFileSync(path.join(w, 'game.js'), 'utf8');
  const bridge = fs.readFileSync(path.join(w, 'page-bridge.js'), 'utf8');
  const start = s.indexOf('/* 4.0.3 page bridge */');
  const end = s.indexOf('let FRIENDS403=null;', start);
  if (start < 0 || end < 0) throw new Error('page-bridge inject markers missing: ' + start + ' ' + end);
  const embedded = JSON.stringify(bridge);
  const neu = `/* 4.0.3 page bridge */
(function injectPageBridge403(){
  try{
    if(document.documentElement.dataset.pcpBridge403)return;
    document.documentElement.dataset.pcpBridge403='1';
    const B=globalThis.browser||globalThis.chrome;
    const runInline=()=>{try{(0,eval)(${embedded})}catch(_){}};
    try{
      const url=B&&B.runtime&&B.runtime.getURL?B.runtime.getURL('page-bridge.js'):'';
      if(!url||url==='page-bridge.js'||String(B.runtime.id||'').includes('userscript')){runInline();return}
      const sc=document.createElement('script');
      sc.src=url;sc.async=false;
      sc.onload=()=>{try{sc.remove()}catch(_){}};
      sc.onerror=()=>runInline();
      (document.documentElement||document.head).appendChild(sc);
    }catch(_){runInline()}
  }catch(_){}
})();
`;
  s = s.slice(0, start) + neu + s.slice(end);
  fs.writeFileSync(path.join(w, 'game.js'), s);
  console.log('page-bridge embedded into game.js OK');
}

// 2) Mirror all modified files to work-firefox
const mirror = [
  'game.js','calc.js','core.js','app.js','guide403.js','page-bridge.js','planner.html','sync.js',
  'training140.js','view140.js','coin-pusher-engine.js','push-solver.js','data/dayfile-snapshot.json'
];
for (const f of mirror) {
  const src = path.join(w, f), dst = path.join(wf, f);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

// 3) Restore Firefox MV2 manifest from base-firefox & bump to 4.0.3
{
  const manF = JSON.parse(fs.readFileSync(path.join(bf, 'manifest.json'), 'utf8'));
  const manC = JSON.parse(fs.readFileSync(path.join(w, 'manifest.json'), 'utf8'));
  manF.version = '4.0.3';
  manF.description = manC.description;
  const war = manF.web_accessible_resources;
  const res = Array.isArray(war) ? (war[0]?.resources || war) : null;
  if (Array.isArray(res)) {
    for (const x of ['page-bridge.js','guide403.js','coin-pusher-engine.js','push-solver.js']) {
      if (!res.includes(x)) res.push(x);
    }
  }
  fs.writeFileSync(path.join(wf, 'manifest.json'), JSON.stringify(manF, null, 2) + '\n');
  console.log('Firefox MV2 manifest restored, manifest_version=', manF.manifest_version);
}

// 4) Pack Chrome zip
const chromeZip = path.join(out, 'pcplanner-chrome.zip');
execSync('cd "' + w + '" && rm -f "' + chromeZip + '" && zip -qr "' + chromeZip + '" . -x "*.md" -x "RESULT*" -x "FAST_*" -x "NEXT_*"');
const chromeSha = crypto.createHash('sha256').update(fs.readFileSync(chromeZip)).digest('hex');
console.log('chrome', chromeSha, fs.statSync(chromeZip).size);

// 5) Pack Firefox xpi
const xpi = path.join(out, 'pcplanner-firefox-android-nightly.xpi');
execSync('cd "' + wf + '" && rm -f "' + xpi + '" && zip -qr "' + xpi + '" . -x "*.md" -x "RESULT*" -x "FAST_*" -x "NEXT_*"');
const xpiSha = crypto.createHash('sha256').update(fs.readFileSync(xpi)).digest('hex');
console.log('xpi', xpiSha, fs.statSync(xpi).size);

// 6) Pack Tampermonkey userscript
const sections = [
  'reminders.js','core.js','pichu.js','calc.js','giant.js','bloc.js','save-worker.js','tower.js',
  'view140.js','farm150.js','hud-style.js','coin-pusher-engine.js','push-solver.js','guide403.js','game.js','hud-health.js','wake-lock.js','hud-perf.js'
];
const polyfillSrc = fs.existsSync('/tmp/live402/repo/pcplanner.user.js')
  ? '/tmp/live402/repo/pcplanner.user.js'
  : path.join(out, 'pcplanner.user.js');
const polyfill = fs.readFileSync(polyfillSrc, 'utf8');
const polyEnd = polyfill.indexOf('/* --- reminders.js --- */');
if (polyEnd < 0) throw new Error('userscript polyfill header missing');
let head = polyfill.slice(0, polyEnd)
  .replaceAll('4.0.2', '4.0.3')
  .replaceAll('__PCP_USERSCRIPT_3015_STABLE__', '__PCP_USERSCRIPT_403__')
  .replace("id:'pcp-userscript-402'", "id:'pcp-userscript-403'");
head = head.replace(/\/\/ @description.*/, "// @description  4.0.3：3.0.15原界面；推币机最优倒推；培养指南五玩法+原始固拉多六档；好友借出；云同步默认30分钟。");
let body = '';
for (const f of sections) body += '\n/* --- ' + f + ' --- */\n' + fs.readFileSync(path.join(w, f), 'utf8') + '\n';
const us = head + body + '\n';
fs.writeFileSync(path.join(out, 'pcplanner.user.js'), us);
const usSha = crypto.createHash('sha256').update(us).digest('hex');
console.log('userscript', usSha, us.length);

// 7) Write version.json (LOCAL ONLY), firefox-version.json, updates.json
const version = {
  version: '4.0.3',
  sha256: chromeSha,
  firefoxSha256: xpiSha,
  userscriptSha256: usSha,
  zip: 'https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-chrome.zip',
  xpi: 'https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner-firefox-android-nightly.xpi',
  userscript: 'https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner.user.js',
  note: 'LOCAL ONLY — not pushed to GitHub',
  builtAt: new Date().toISOString()
};
fs.writeFileSync(path.join(out, 'version.json'), JSON.stringify(version, null, 2) + '\n');
fs.writeFileSync(path.join(out, 'firefox-version.json'), JSON.stringify({ version: '4.0.3' }, null, 2) + '\n');

const updatesBase = fs.existsSync('/tmp/live402/repo/updates.json')
  ? '/tmp/live402/repo/updates.json'
  : path.join(out, 'updates.json');
const updates = JSON.parse(fs.readFileSync(updatesBase, 'utf8'));
const list = updates.addons['{b527ddfa-b202-4855-9cf2-3094e3c1ab10}'].updates.filter(x => x.version !== '4.0.3');
list.push({
  version: '4.0.3',
  update_link: version.xpi,
  update_hash: 'sha256:' + xpiSha
});
updates.addons['{b527ddfa-b202-4855-9cf2-3094e3c1ab10}'].updates = list;
fs.writeFileSync(path.join(out, 'updates.json'), JSON.stringify(updates, null, 2) + '\n');
console.log('ALL ARTIFACTS PACKED OK');
