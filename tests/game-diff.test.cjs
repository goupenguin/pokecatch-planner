'use strict';
// node tests/game-diff.test.cjs — synthetic bundles only, no network or game data.
const assert=require('node:assert/strict');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const {spawnSync}=require('node:child_process');
const hash=s=>require('node:crypto').createHash('sha256').update(s).digest('hex').slice(0,10);
const tool=path.resolve(__dirname,'../scripts/game-diff.cjs');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'game-diff-'));
function put(name,text) {
  const f=path.join(temp,name);
  fs.writeFileSync(f,text);
  return f;
}
function run(...inputs) {
  return spawnSync(process.execPath,['--expose-internals',tool,...inputs],{encoding:'utf8',cwd:temp});
}
try {
  const before='(function(){var x=window;x.VERSION="1.2.3",x.CoinPusher=function(a){const b=a+1;return {k:b}},'+
    'x.Battle=function(a,b){return a-b},x.Lend=function(a){return a.map(b=>b.id)},x.Fn=function(t){return Math.floor(t)},'+
    'x.MOVES={jab:2},x.CONFIG={RATE:[1,.8],SECRET:123456789},x.Drop=1,x.ScreensUI=document.getElementById("ready"),'+
    'x.Dom="<i data-old>",x.Sentinel=(()=>{throw Error("must not execute")})()})()';
  const after=before.replaceAll('x.','w.').replace('var x','var w').replace('1.2.3','1.2.4')
    .replace('(a){const b=a+1;return {k:b}','(q){const k=q+1;return {k}')
    .replace('a-b','b-a').replace('b=>b.id','z=>z.uid').replace('Math.floor','Math.ceil')
    .replace('jab:2','jab:3').replace('[1,.8]','[1,.7]').replace('123456789','987654321')
    .replace('Drop=1','Add=1').replace('ready','active').replace('data-old','data-new');
  const boot=(js,rate)=>'window.BUILD="'+hash(js)+'",window.SPREAD='+rate+
    ',window.app="/bundle/app.'+hash(js)+'.js"';
  const js=[put('old.js',before),put('new.js',after)];
  const res=run(...js,'--boot',put('boot1.js',boot(before,60)),put('boot2.js',boot(before,15)),
    '--css',put('a.css','.a{color:red}.b{}'),put('b.css','.a{color:blue}.c{}'),
    '--zh',put('a.js','x={"hello":"你好","old":"旧"}'),put('b.js','x={"hello":"您好","new":"新"}'));
  assert.equal(res.status,0,res.stderr);
  const r=JSON.parse(res.stdout);
  assert.deepEqual(r.version,['1.2.3','1.2.4']);
  assert.ok(r.modules.sameShape.includes('CoinPusher'));
  for (const name of ['Battle','Lend','Fn','MOVES','CONFIG']) assert.ok(r.modules.changed.includes(name),name);
  assert.deepEqual(r.modules.added,['Add']);assert.deepEqual(r.modules.removed,['Drop']);
  assert.deepEqual(r.config.RATE,['[1,.8]','[1,.7]']);
  assert.ok(!/123456789|987654321|must not execute/.test(res.stdout));
  assert.equal(r.staticTables.MOVES,'changed');
  assert.deepEqual(r.dataAttributes.added,['data-new']);
  assert.deepEqual(r.dataAttributes.removed,['data-old']);
  assert.deepEqual(r.literalSelectors.added,['#active']);
  assert.deepEqual(r.css,{added:['.c'],removed:['.b'],changed:['.a']});
  assert.deepEqual(r.zh,{added:1,removed:1,changed:1});
  assert.deepEqual(r.boot.flags.SPREAD,['60','15']);
  assert.deepEqual(r.boot.matches.js,[true,false]);
  assert.deepEqual(r.boot.matches.zh,[null,null]);
  const repeat=JSON.parse(run(js[0],js[0]).stdout);
  assert.deepEqual(repeat.modules.changed,[]);assert.deepEqual(repeat.modules.sameShape,[]);
  assert.notEqual(run(...js,'--boot',js[0]).status,0);
  assert.notEqual(run(js[0],put('broken.js','window.Game={')).status,0);
  console.log('PASS game diff — rename / behavior / selectors / numeric config / catalogs / boot mismatch / invalid input');
} finally {
  for (const name of fs.readdirSync(temp)) fs.unlinkSync(path.join(temp,name));
  fs.rmdirSync(temp);
}
