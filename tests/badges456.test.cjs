'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../chrome/game.js'),'utf8');
const a=source.indexOf('function factoryStory456('),b=source.indexOf("loadDataOnce('species')",a);
assert.ok(a>=0&&b>a);
const chapters=require('../chrome/data/story.json').chapters;
const read=gyms456=>vm.runInNewContext(source.slice(a,b)+'\nfactoryStory456',{gyms456});
const check=read(chapters);
const badges=['Maître','Maître Johto','Maître Hoenn','Maître Sinnoh','Maître Unys','Maître Kalos'];
const op={unlocked:94,badges};
const added=chapters.filter(c=>c.i<94).flatMap(c=>c.gyms.map(g=>g.badge)).filter(b=>b&&!badges.includes(b));
const saved={unlocked:94,badges:[...badges,...added],chapter:83};
test('VX456 only the exact cleared-gym backfill preserves the active team plan',()=>{
  assert.equal(added.length,48);
  const out=check(saved,op);
  assert.equal(out.badges,badges);
  assert.equal(out.chapter,83);
  assert.equal(saved.badges.length,54);
  assert.equal(read(undefined)(saved,op),saved);
});
test('VX456 champion, progress, missing, extra, reordered or duplicate badges invalidate',()=>{
  for(const story of [{...saved,unlocked:95},...[saved.badges.slice(0,-1),saved.badges.concat('Iceberg'),
    [...badges,...added.slice().reverse()],saved.badges.slice(1),saved.badges.concat('Roche')].map(badges=>({...saved,badges}))]){
    assert.equal(check(story,op),story);
  }
  const earned={unlocked:14,badges:chapters.slice(0,14).flatMap(c=>c.gyms.map(g=>g.badge)).filter(Boolean)};
  assert.ok(earned.badges.includes('Maître'));
  assert.equal(check(earned,{unlocked:14,badges:[]}),earned);
});
