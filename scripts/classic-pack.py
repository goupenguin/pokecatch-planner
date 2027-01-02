"""Deterministic classic extensions. The Firefox package differs only by manifest."""
from pathlib import Path
import os,sys,zipfile,json,subprocess
root=Path(__file__).resolve().parents[1]
base=root/'chrome'
verify='--check' in sys.argv
node=os.environ.get('PCP_NODE') or 'node'
no_win=getattr(subprocess,'CREATE_NO_WINDOW',0)
# Recompute from the repository on every invocation, including standalone
# --check. Never accept pre-packed data from stdin or a previous build.
encoded=json.loads(subprocess.check_output(
    [node,'--expose-internals','scripts/classic-build.cjs','--assets-only'],cwd=root,creationflags=no_win))
scripts={f.relative_to(base).as_posix() for f in base.rglob('*.js') if f.is_file()}
scripts.discard('action-guard569.js')
assert set(encoded)==scripts|{'data/ug.json','data/boss.json','data/bloc.json'}
packed={n:s.encode('utf-8') for n,s in encoded.items()}
def payload(rel,f):
    return packed[rel] if rel in packed else f.read_bytes()
targets=[('pcplanner-chrome.zip',base/'manifest.json'),('pcplanner-firefox-android-nightly.xpi',root/'manifests/firefox-classic.json')]
prepared=[]
for name,manifest in targets:
    path=root/name
    entries={f.relative_to(base).as_posix():f for f in sorted(base.rglob('*')) if f.is_file() and f.suffix in {'.json','.css','.js','.html','.png','.woff2'}}
    entries['manifest.json']=manifest
    # Legacy test helper. Neither manifest, panel nor worker loads it.
    entries.pop('action-guard569.js',None)
    conf=json.loads(manifest.read_text('utf-8'))
    assert conf['manifest_version']==(3 if name.endswith('zip') else 2)
    for f in conf['content_scripts'][0]['js']+conf['background'].get('scripts',[]):
        assert f in entries,f
    prepared.append((name,path,entries,conf))
if not verify:
    spec={'overrides':encoded,'archives':[
        {'out':str(path),'entries':[{'rel':rel,'src':str(f)} for rel,f in entries.items()]}
        for _,path,entries,_ in prepared
    ]}
    subprocess.run([node,'scripts/deflate765.cjs','--pack-zips'],cwd=root,
        input=json.dumps(spec,ensure_ascii=False).encode('utf-8'),check=True,creationflags=no_win)
for name,path,entries,conf in prepared:
    with zipfile.ZipFile(path,'r') as archive:
        assert archive.testzip() is None,name
        assert sorted(archive.namelist())==sorted(entries)
        for rel,f in entries.items():
            assert archive.read(rel)==payload(rel,f),rel
    print(name,conf['version'],len(entries),'files',path.stat().st_size)
