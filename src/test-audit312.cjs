'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),vm=require('vm');
const ROOT=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');

const game=read('src/game.js');
assert.equal(game.includes('cash!==fresh.money'),false,'prepare169 must not abort solely because money changed');
assert.equal(game.includes('snap.money!==saveSnapshot?.money'),false,'prepare169 must re-read live money');
assert.equal(game.includes('seq!==JSON.stringify(fresh.casino?.sq)'),false,'prepare169 must re-read casino progress instead of aborting');
assert.match(game,/document\.hidden\|\|!document\.hasFocus\(\)\|\|\(AUTO\.who&&AUTO\.until>now\)/);
assert.match(game,/if\(receipt==='pending'\)return;\n\s+a\.lock216\?\.reels\?\.disconnect/);
assert.match(game,/hereRotom=rotomRows\.filter/);
assert.match(game,/if\(plan\.act==='stop'\)\{\n\s+arStop\(plan\.why\);\n\s+mapActions\.home\('天气或时段已结束'/);
assert.match(game,/if\(!p\.detail\?\.giant83\)return/);
assert.equal(game.includes('jitter(30000,45000)'),false);
assert.equal(game.includes('秒后再重置'),false);
assert.match(game,/window\.__pcpLegacy319=1;open\(force\)/);
assert.equal(game.includes('setTimeout(()=>{window.__pcpLegacy319=0}'),false);

const hitech=read('src/hitech319.js');
assert.equal(hitech.includes('[data-pcp=casino-helper] ~ [data-strip166]'),false,'must not hide the slot strip');
assert.equal(hitech.includes('[data-strip166] ~ [data-pcp=casino-helper]'),false,'must not hide the casino helper');
assert.equal(hitech.includes('#screen-pension [data-pcp=eggs171]{display:none'),false,'must not hide breeding eggs');
assert.equal(hitech.includes('[data-pcp=team-eta-fold]{display:none'),false,'must not hide team ETA fold');
assert.equal(hitech.includes('#team-slots > [data-pcp]'),false,'must not hide team slot helpers');
assert.equal(hitech.includes('eggBox.hidden=true'),false,'must not hide eggs171');
assert.equal(hitech.includes("el.hidden=true"),false,'must not hide original helpers');
assert.equal(hitech.includes('s?.money'),false,'snapKey must ignore battle-tick money');
assert.equal(hitech.includes("slots?.querySelectorAll('[data-pcp],[data-pcp-native-score-list]')"),false);
assert.equal(hitech.includes("slots?.querySelectorAll(':scope > [data-pcp-native-score-list]')"),false);
assert.equal(hitech.includes('setTimeout(()=>{window.__pcpLegacy319=0},800)'),false);
assert.match(hitech,/!window\.__pcpLegacy319&&hitechScreen/);
const app=read('src/app.js');
assert.equal(app.includes('const SUB321='),false,'must not keep nested SUB321 rows');
assert.match(app,/switch319\(\[\['breed','培育屋'\],\['trade','交换'\]/);
assert.match(app,/switch319\(\[\['other','设置与原版'\],\['rem','倒计时提醒'\]/);
assert.match(app,/rtify\(main\);\n  pinSwitch319\(main\);\n  watchSwitch319\(main\);\n  main\.dataset\.page=TAB;/);
assert.equal(hitech.includes('paddingTop:pad'),false,'hitech screen must not add HUD blank padding');
assert.match(hitech,/frr\.top\+46/);
assert.equal(hitech.includes('__pcpHiTechShowFriends'),false);
assert.match(read('src/style.css'),/html\[data-native\]\[data-fit\] body #main\[data-page\]\{padding:calc\(12px \+ var\(--pcp-hud-pad,0px\)\) 14px 24px\}/);
assert.equal((read('src/style.css').match(/html\[data-native\] main\{padding:12px 14px 24px\}/)||[]).length,0);
assert.match(game,/b\.onclick=e=>\{\n\s+e\.stopPropagation\(\);\n\s+if\(manual166\)return end166/);
assert.match(game,/a\.sq=\{\.\.\.\(s\.casino\?\.sq\|\|\{\}\)\}/);
assert.match(game,/plan=\{\.\.\.plan,sq:\{\.\.\.liveSq\},picks:\(plan\.picks\|\|\[\]\)\.map/);
assert.match(app,/function resetPlannerScroll/);
assert.match(app,/page==='home'&&key\?document\.querySelector\('\.dashboard'\)/);

const core=read('src/core.js');
assert.match(core,/rareForms105\.has\(n\)\|\|n>=20101&&n<=20127/);

const cf=read('src/cf.js');
assert.match(cf,/m\.w==='team'/);

const bg=read('src/bg.js');
assert.match(bg,/typeof Worker!=='function'/);
assert.match(bg,/completed315\.has\('done\|'/);

global.self=global;
require('./core.js');
require('./cf.js');
assert.equal(PCP.shinyHave({dexShiny:[479],mons:[]},47903),false);
assert.equal(PCF.available141({w:'team'}),true);
assert.equal(PCF.available141({w:'box'}),true);
assert.equal(PCF.available141({w:'under0'}),false);

const bgCtx={console,setTimeout,clearTimeout,Error,JSON,Date,Math,Map,Set,Promise,URL};
bgCtx.globalThis=bgCtx;
vm.createContext(bgCtx);
assert.equal(typeof bgCtx.Worker,'undefined');
console.log('PASS audit 3.1.2 source guards');
