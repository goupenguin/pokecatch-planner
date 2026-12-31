"""Deterministic classic extensions. The Firefox package differs only by manifest."""
from pathlib import Path
import os,sys,zipfile,json,subprocess
root=Path(__file__).resolve().parents[1]
base=root/'chrome'
verify='--check' in sys.argv
# Recompute from the repository on every invocation, including standalone
# --check. Never accept pre-packed data from stdin or a previous build.
encoded=json.loads(subprocess.check_output(
    [os.environ.get('PCP_NODE') or 'node','scripts/classic-build.cjs','--tables-only'],cwd=root,
    creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0)))
assert set(encoded)=={'data/ug.json','data/boss.json'}
packed={n:s.encode('utf-8') for n,s in encoded.items()}
def payload(rel,f):
    return packed[rel] if rel in packed else f.read_bytes()
for name,manifest in [('pcplanner-chrome.zip',base/'manifest.json'),('pcplanner-firefox-android-nightly.xpi',root/'manifests/firefox-classic.json')]:
    path=root/name
    entries={f.relative_to(base).as_posix():f for f in sorted(base.rglob('*')) if f.is_file() and f.suffix in {'.json','.css','.js','.html','.png','.woff2'}}
    entries['manifest.json']=manifest
    # Legacy test helper. Neither manifest, panel nor worker loads it.
    entries.pop('action-guard569.js',None)
    conf=json.loads(manifest.read_text('utf-8'))
    assert conf['manifest_version']==(3 if name.endswith('zip') else 2)
    for f in conf['content_scripts'][0]['js']+conf['background'].get('scripts',[]):
        assert f in entries,f
    if not verify:
        with zipfile.ZipFile(path,'w') as archive:
            for rel,f in entries.items():
                z=zipfile.ZipInfo(rel,date_time=(2026,12,23,0,0,0))
                z.create_system=3
                z.external_attr=0o100644<<16
                archive.writestr(z,payload(rel,f),compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    with zipfile.ZipFile(path,'r') as archive:
        assert sorted(archive.namelist())==sorted(entries)
        for rel,f in entries.items():
            assert archive.read(rel)==payload(rel,f),rel
    print(name,conf['version'],len(entries),'files',path.stat().st_size)
