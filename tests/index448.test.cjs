'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const root = require('node:path').resolve(__dirname, '..');
function load(old) {
  const read = file => old
    ? require('node:child_process').execFileSync('git', ['show', (file==='core.js'?'991c19b6':'7f20820')+':chrome/' + file],
        {cwd: root, encoding:'utf8', windowsHide:true, maxBuffer: 16 << 20})
    : require('node:fs').readFileSync(root + '/chrome/' + file, 'utf8');
  const game = read('game.js');
  const start = game.indexOf(old ? 'const monOf=u=>' : 'const pickerRows448=');
  const end = game.indexOf('const nameOf=', start);
  assert.ok(start >= 0 && end > start);
  const busy = old ? game.match(/SNAP\.mons\.filter\(m=>m\.w&&m\.w!=='box'\)\.map\(m=>m\.u\)\.join\(','\)/)[0]
                   : 'occupied448(SNAP)';
  const ctx = vm.createContext({});
  vm.runInContext('globalThis.self=globalThis; Date.now=()=>1798113600000;', ctx);
  vm.runInContext(read('core.js'), ctx);
  // TEAM846 retires old lineup decisions. Only the version tags change,
  // all other bytes must match the uncached 6.5.24 computation.
  const sig=old?'(s,k)=>PCP.eventSignature(s&&{...s},k).replace("|replay412.cf654|","|replay412.cf846|")':'(s,k)=>PCP.eventSignature(s,k).replace("|bloc846|","|")';
  return vm.runInContext('let SNAP;'+game.slice(start,end)+
    ';({use:s=>SNAP=s,monOf,busy:()=>'+busy+',sig:'+sig+'})', ctx);
}
const base = load(true), current = load(false);
const scans = {monOf:[0,0], occupied448:[0,0], eventSignature:[0,0]};
let counter, side;
function compare(name, call, note) {
  counter = scans[name];
  side = 0;
  const expected = call(base);
  side = 1;
  assert.strictEqual(call(current), expected, note+' '+name);
  return expected;
}
// Count indexed reads of the original roster only, excluding derived arrays.
function snapshot(n, owner) {
  const length = n%41 === 0 ? 0 : 8 + (n*37)%93;
  const mons = Array.from({length}, (_,i)=>{
    const j = n+i+owner;
    return Object.freeze({
      u: i<2 ? (j%2 ? '0' : 0) : i===2 ? undefined : i===3 ? null :
         i===4 ? '01' : j%2 ? String(i) : i,
      i:j+1, s:j%3===0, c:j, o:owner, l:i+1, r:j%6,
      taste:{h:i,up:{atk:j%12}}, link89:n%7===0 ? false : j%4===0,
      w:n%11===0 ? 'box' : [undefined,'box','under1','candy','pension','', 'away'][j%7]
    });
  });
  return {seed:{id:owner,since:n}, bloc:{runs:n%5}, candy:{runs:n%3},
    mons:new Proxy(Object.freeze(mons), {get(a,k) {
      if(typeof k==='string' && /^\d+$/.test(k)) counter[side]++;
      return a[k];
    }})};
}
for(const s of [null, undefined, {}, {mons:null}]) {
  base.use(s); current.use(s);
  compare('monOf', api=>api.monOf(0), 'missing');
  compare('eventSignature', api=>api.sig(s,'candy'), 'missing');
}
let rows=0;
for(let n=0;n<1000;n++) {
  const a=snapshot(n,0), b=snapshot(n,1);
  rows+=a.mons.length+b.mons.length;
  for(const s of [a,b,a]) {
    const note='case '+n+' owner '+s.seed.id;
    base.use(s); current.use(s);
    const before=scans.monOf[1];
    const first=compare('monOf', api=>api.monOf('0'), note);
    assert.ok(scans.monOf[1]-before<=1, note+' lazy prefix');
    for(const uid of [5, '01', s.mons.length-1, 'missing', null, undefined, 'undefined', '5', 0, 'missing']) {
      const result=compare('monOf', api=>api.monOf(uid), note+' uid '+uid);
      if(uid===0) assert.strictEqual(result,first,note+' first match');
    }
    for(let r=0;r<2;r++) compare('occupied448', api=>api.busy(), note);
    for(const kind of n%2 ? ['bloc','candy','bloc'] : ['candy','bloc','candy']) {
      assert.ok(compare('eventSignature', api=>api.sig(s,kind), note+' '+kind));
    }
  }
}
for(const [key,[old,now]] of Object.entries(scans)) {
  assert.equal(now,rows,key+' one pass per snapshot');
  assert.ok(now<=old*0.8,key);
}
console.log('1000 A/B/A cases passed. Roster reads [uncached,current]',scans);
