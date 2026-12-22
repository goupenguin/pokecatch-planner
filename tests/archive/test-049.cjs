const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const js=fs.readFileSync(__dirname+'/app.js','utf8'),mega=require('./data/mega.json');
const env={D:{mega}};
vm.runInNewContext(js.slice(js.indexOf('const stoneSegments='),js.indexOf('// 超级石刷取进度',js.indexOf('const stoneSegments='))),env);
const t=x=>Date.parse(x.replace(' ','T')+':00+08:00');
let checked=0;
for(const w of mega.windows)for(const name of w.st){
  const found=env.stoneForecast(name).find(x=>x.ch===w.ch&&x.s<=t(w.s)&&x.e>=t(w.e));
  assert(found,w.s+' '+name+' '+w.note);
  if(w.note.includes('开着超级'))assert.match(found.wx,/团体战/);
  checked++;
}
const row={s:'2026-12-14 23:00',e:'2026-12-15 02:00',ch:'测试',st:['A','B','C'],note:'23:00-00:00 夜间·雨：A；B；00:00-02:00 夜间·雪：C。'};
env.D.mega={windows:[row]};
assert.equal(env.stoneForecast('A')[0].e,t('2026-12-15 00:00'));
assert.equal(env.stoneForecast('B')[0].e,t('2026-12-15 00:00'));
assert.equal(env.stoneForecast('C')[0].s,t('2026-12-15 00:00'));
assert.equal(env.stoneForecast('C')[0].e,t(row.e));
console.log('PASS',checked,'stone slots and midnight splits');
