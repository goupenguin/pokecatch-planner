'use strict';
// Offline inspection only. Acorn parses snapshots as data. Never load the game as a module.
// node --expose-internals scripts/game-diff.cjs old.js new.js --boot old.js new.js --css old.css new.css --zh old.js new.js
const fs = require('node:fs');
const crypto = require('node:crypto');
let acorn;
try { acorn = require('acorn'); }
catch { acorn = require('internal/deps/acorn/acorn/dist/acorn'); }
const parse = text => acorn.parse(text, {ecmaVersion: 'latest'});
const hash = s => crypto.createHash('sha256').update(s).digest('hex');
const key = p => p.key?.name ?? p.key?.value;
const id = name => /^[A-Za-z_$][\w$]*$/.test(name);
const ignored = new Set(['start','end','shorthand']);
function children(node, visit) {
  for (const [k,v] of Object.entries(node)) {
    if (ignored.has(k) || (node.type === 'Literal' && k === 'raw')) continue;
    visit(k,v);
  }
}

// Two passes so even hoisted references use the same binding. Keep property names,
// unbound globals, operators, values and reference order. {x} and {x:x} are equivalent.
function shape(node, outer) {
  const scopes = new WeakMap();
  let index = 0;
  function declare(p, scope) {
    if (!p) return;
    switch (p.type) {
      case 'Identifier': if (!Object.hasOwn(scope,p.name)) scope[p.name] = ++index; break;
      case 'AssignmentPattern': declare(p.left,scope); break;
      case 'RestElement': declare(p.argument,scope); break;
      case 'ObjectPattern': for (const x of p.properties) declare(x.value || x.argument,scope); break;
      case 'ArrayPattern': for (const x of p.elements) declare(x,scope); break;
    }
  }
  function bind(n, scope, fn) {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { for (const x of n) bind(x,scope,fn); return; }
    if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') declare(n.id,scope);
    if (/Function/.test(n.type)) {
      fn = scope = Object.create(scope);
      scopes.set(n,scope);
      if (n.type === 'FunctionExpression') declare(n.id,scope);
      for (const p of n.params) declare(p,scope);
    } else if (/^(BlockStatement|For(Of|In)?Statement|CatchClause|SwitchStatement)$/.test(n.type)) {
      scope = Object.create(scope);
      scopes.set(n,scope);
      if (n.param) declare(n.param,scope);
    }
    if (n.type === 'VariableDeclaration')
      for (const d of n.declarations) declare(d.id,n.kind === 'var' ? fn : scope);
    children(n,(_,v)=>bind(v,scope,fn));
  }
  const tokens = [];
  function emit(n, scope, literalName = false) {
    if (n == null || typeof n !== 'object') { tokens.push(n); return; }
    if (Array.isArray(n)) {
      tokens.push('['); for (const x of n) emit(x,scope); tokens.push(']'); return;
    }
    scope = scopes.get(n) || scope;
    if (n.type === 'Identifier') {
      tokens.push('id', literalName ? n.name : (scope[n.name] ?? n.name)); return;
    }
    tokens.push('{');
    children(n,(k,v)=>{
      tokens.push(k);
      emit(v,scope,(k === 'property' || k === 'key') && !n.computed);
    });
    tokens.push('}');
  }
  const root = Object.create(outer);
  bind(node,root,root);
  emit(node,root);
  return hash(JSON.stringify(tokens,(_,v)=>typeof v === 'bigint' ? String(v) : v));
}

function moduleName(n, text) {
  const l = n.left;
  if (l?.type === 'MemberExpression' && !l.computed) return l.property.name;
  const assign = /^Object\.assign\(\w+\.(\w+)/.exec(text);
  if (assign) return assign[1];
  const screens = /\b\w+\.Screens\.(\w+)=(?!=)/.exec(text);
  if (screens) return 'Screens.' + screens[1];
  const names = [...text.matchAll(/\b\w+\.([A-Z]\w*)=(?!=)/g)];
  return names.at(-1)?.[1] || n.type;
}
function config(obj, text, out, path='') {
  for (const p of obj.properties) {
    const name = key(p);
    if (!name || !id(name) || p.computed) continue;
    const k = path + name;
    if (p.value.type === 'ObjectExpression') config(p.value,text,out,k+'.');
    else {
      const raw = text.slice(p.value.start,p.value.end);
      // Only short lists of numeric tuning constants can be printed, never strings.
      const sensitive = /seed|secret|token|auth|password|key|salt|uuid|_id\b/i.test(k);
      out.set(k,!sensitive && /^[\d.,eE+\- \[\]\n\r]{1,140}$/.test(raw) ? raw : hash(raw));
    }
  }
}
function game(text) {
  const ast = parse(text), wrap = ast.body.length === 1 && ast.body[0].expression?.callee;
  const body = wrap?.body?.body || ast.body;
  const units = body.flatMap(n=>n.expression?.type==='SequenceExpression' ? n.expression.expressions : [n.expression || n]);
  const outer = Object.create(null), modules = new Map(), fields = new Map();
  let seq = 0;
  for (const p of wrap?.params || []) if (p.name) outer[p.name] = 'outer.'+ ++seq;
  for (const n of body) for (const d of n.declarations || [])
    if (d.id.name) outer[d.id.name] = 'outer.'+ ++seq;
  for (const n of units) {
    const source = text.slice(n.start,n.end), label = moduleName(n,source);
    let name=label, i=1;
    while (modules.has(name)) name = label+'#'+ ++i;
    if (label === 'CONFIG' && n.right?.type === 'ObjectExpression') config(n.right,text,fields);
    const raw = hash(source);
    // Fully literal catalogs have no local bindings to rename.
    const normalized = n.right && /^(Array|Object)Expression$/.test(n.right.type)
      && !/\bfunction\b|=>/.test(source) ? raw : shape(n,outer);
    modules.set(name,{raw,normalized,offset:n.start});
  }
  const match = /\.CHANGELOG\s*=\s*\[\s*\{\s*date:\s*["']([\d-]+)["'],\s*title:\s*["'][^"']*?\bv?(\d+\.\d+\.\d+)/.exec(text);
  const version = match?.[2] || /\b(?:VERSION|version)\s*[:=]\s*["']v?(\d+\.\d+\.\d+)/.exec(text)?.[1] || null;
  const selectors = new Set([...text.matchAll(/\b(getElementById|querySelector(?:All)?|closest|matches)\(\s*(["'])([^"'\n\r]{1,140})\2\s*\)/g)]
    .map(m=>m[1]==='getElementById' ? '#'+m[3] : m[3]));
  return {modules, fields, selectors, version, date:match?.[1] || null,
    attrs:new Set(text.match(/\bdata-[\w-]+/g) || [])};
}
function delta(a,b) {
  const added=[...b.keys()].filter(k=>!a.has(k)).sort(), removed=[...a.keys()].filter(k=>!b.has(k)).sort();
  const changed=a instanceof Map ? [...a.keys()].filter(k=>b.has(k) && a.get(k)!==b.get(k)).sort() : [];
  return {added,removed,changed};
}
function numeric(a,b) {
  const d = delta(a,b);
  const safe = v=>v === undefined ? null : /^[a-f0-9]{64}$/.test(v) ? '[hidden]' : v;
  return Object.fromEntries([...d.added,...d.removed,...d.changed].map(k=>[k,[safe(a.get(k)),safe(b.get(k))]]));
}
function boot(text) {
  const build=/\bBUILD\s*=\s*["']([0-9a-f]{6,64})["']/.exec(text)?.[1] || null;
  const assets=new Map([...text.matchAll(/\/([\w-]+)\.([0-9a-f]{6,64})\.(js|css)\b/g)].map(m=>[m[1]+'.'+m[3],m[2]]));
  const flags=new Map([...text.matchAll(/\bwindow\.([A-Z_]+)\s*=\s*(\d+(?:\.\d+)?)\b/g)].map(m=>[m[1],m[2]]));
  const rest=text.replace(/\bBUILD\s*=\s*["'][0-9a-f]{6,64}["']/g,'BUILD="#"')
    .replace(/\.[0-9a-f]{6,64}\.(js|css)\b/g,'.#.$1')
    .replace(/(\bwindow\.[A-Z_]+\s*=\s*)\d+(?:\.\d+)?\b/g,'$1#');
  return {build,assets,flags,rest:hash(rest)};
}
function styles(text) {
  const rules = new Map();
  for (const m of text.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const k = m[1].trim();
    if (k.length < 256) rules.set(k,(rules.get(k)||'')+hash(m[2].trim()));
  }
  return rules;
}
function zh(text) {
  const pairs = new Map();
  function walk(n) {
    if (!n || typeof n!=='object') return;
    if (n.type==='Property' && n.key.type==='Literal' && typeof n.key.value==='string') {
      pairs.set(hash(n.key.value),hash(text.slice(n.value.start,n.value.end)));
    }
    for (const v of Object.values(n)) walk(v);
  }
  walk(parse(text)); return pairs;
}
function compare(opts) {
  const files={}, result={files};
  function scan(name, read) {
    files[name]=[];
    return opts[name].map(path=>{
      const bytes=fs.readFileSync(path);
      files[name].push(hash(bytes));
      return read(bytes.toString('utf8'));
    });
  }
  const [a,b]=scan('js',game);
  result.version=[a.version,b.version];
  result.date=[a.date,b.date];
  const signatures=m=>new Map([...m].map(([k,v])=>[k,v.normalized]));
  const d=delta(signatures(a.modules),signatures(b.modules)), changed=d.changed;
  const sameShape=[...b.modules.keys()].filter(k=>a.modules.has(k) && a.modules.get(k).raw!==b.modules.get(k).raw && !changed.includes(k));
  result.modules={before:a.modules.size,after:b.modules.size,added:d.added,removed:d.removed,changed,sameShape,
    oldAndNewOffsets:Object.fromEntries(changed.map(k=>[k,[a.modules.get(k).offset,b.modules.get(k).offset]]))};
  result.config=numeric(a.fields,b.fields);
  const catalog=/^(POKEDEX|EVOLUTIONS|MOVES|ENCOUNTERS|BASE_EXP|KALOS|FORMS|TYPE_CHART|HABITATS|MEGA_GEMS|LEAGUE_TEAMS|WORLD_POP)(#\d+)?$/;
  result.staticTables=Object.fromEntries([...new Set([...a.modules.keys(),...b.modules.keys()])]
    .filter(k=>catalog.test(k)).map(k=>[k,!a.modules.has(k)?'added':!b.modules.has(k)?'removed':changed.includes(k)?'changed':'same']));
  result.dataAttributes=delta(a.attrs,b.attrs);
  result.literalSelectors=delta(a.selectors,b.selectors);
  if (opts.css) result.css=delta(...scan('css',styles));
  if (opts.zh) {
    const d=delta(...scan('zh',zh));
    result.zh=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,v.length]));
  }
  if (opts.boot) {
    const [x,y]=scan('boot',boot);
    const matches={};
    for (const [kind,file] of Object.entries({js:'app.js',css:'app.css',zh:'lang-zh-Hans.js'})) {
      if (files[kind]) matches[kind]=[x,y].map((boot,i)=>boot.assets.has(file) ? files[kind][i].startsWith(boot.assets.get(file)) : null);
    }
    result.boot={build:[x.build,y.build],flags:numeric(x.flags,y.flags),assets:delta(x.assets,y.assets),
      matches,otherChanged:x.rest!==y.rest};
  }
  return result;
}
if (require.main === module) {
  const args=process.argv.slice(2), opts={js:args.splice(0,2)};
  const usage='node --expose-internals scripts/game-diff.cjs old.js new.js [--boot old.js new.js] [--css old.css new.css] [--zh old.js new.js]';
  if (opts.js.length!==2) throw Error(usage);
  while(args.length) {
    const arg=args.shift(), flag=arg.startsWith('--') ? arg.slice(2) : '';
    if (!['boot','css','zh'].includes(flag) || opts[flag] || args.length<2) throw Error(usage);
    opts[flag]=args.splice(0,2);
  }
  console.log(JSON.stringify(compare(opts),null,2));
}
module.exports={compare};
