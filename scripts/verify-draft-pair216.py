"""Local audit only. Keep published bytes and update feeds untouched."""
from pathlib import Path
import hashlib,json,zipfile,io
import argparse,os,shutil,subprocess,tempfile
if not __debug__:
 raise RuntimeError('Assertions must be enabled')
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--firefox',action='store_true',
                    help='also install the unsigned draft in temporary offline Firefox profiles')
args=parser.parse_args()
p=Path(__file__).resolve().parents[1]
candidate=p
meta=json.loads((p/'version.json').read_bytes())
up=json.loads((p/'updates.json').read_bytes())['addons']['{b527ddfa-b202-4855-9cf2-3094e3c1ab10}']['updates']
ff,=[m for m in up if m['version']==meta['version']]
sha=lambda data:hashlib.sha256(data).hexdigest()
out={}
for archive,manifest,digest,link in [
 ('pcplanner-chrome.zip','chrome',meta['sha256'],meta['zip']),
 ('pcplanner-firefox-android-nightly.xpi','firefox',ff['update_hash'].split(':')[1],ff['update_link'])]:
 path=p/archive
 assert sha(path.read_bytes())==digest
 assert link.endswith('/'+archive)
 buf=io.BytesIO()
 changed=[]
 with zipfile.ZipFile(path) as old,zipfile.ZipFile(buf,'w',compression=zipfile.ZIP_DEFLATED) as draft:
  names=old.namelist()
  assert len(set(names))==len(names) and old.testzip() is None
  assert not any(n.upper().startswith('META-INF/') for n in names), 'Review signing workflow before using a signed archive as a template'
  assert set(names)=={str(f.relative_to(candidate/'chrome')) for f in (candidate/'chrome').rglob('*') if f.is_file() and f.suffix!='.md'}
  assert json.loads(old.read('manifest.json'))['version']==meta['version']
  for n in names:
   if n=='manifest.json':
    data=(p/manifest/n).read_bytes()
    assert data==old.read(n)
   else:
    data=(candidate/'chrome'/n).read_bytes()
    if n.endswith(('.js','.css','.html')):assert data==(candidate/'src'/n).read_bytes(),n
   if data!=old.read(n):changed.append(n)
   draft.writestr(zipfile.ZipInfo(n,(2026,12,20,0,0,0)),data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
 with zipfile.ZipFile(buf) as z:
  assert z.testzip() is None and z.namelist()==names
  if manifest=='firefox':draft_xpi=buf.getvalue()
  out[manifest]={n:sha(z.read(n)) for n in names if n!='manifest.json'}
  assert all(z.read(n)==(candidate/'chrome'/n).read_bytes() for n in out[manifest])
  print('PASS official integrity',manifest,digest,'offline unsigned dry run',len(names),sha(buf.getvalue()),changed)
assert out['chrome']==out['firefox']
with zipfile.ZipFile(p/'pcplanner-firefox-android.xpi') as old:
 print('Older XPI',json.loads(old.read('manifest.json'))['version'],'META-INF artifacts',sum(n.startswith('META-INF/') for n in old.namelist()))


if args.firefox:
 # Only the verified in-memory candidate goes into this private directory.
 # Leave both published packages, versions and update channels untouched.
 with tempfile.TemporaryDirectory(prefix='pcp-draft-') as scratch:
  root=Path(scratch)
  (root/'pcplanner-firefox-android-nightly.xpi').write_bytes(draft_xpi)
  src=root/'src'
  src.mkdir()
  for filename in ['verify-firefox201.cjs','test-goal201.cjs','verify-ug204.cjs','verify-native216.cjs','test-hatch216.cjs']:
   shutil.copyfile(p/'src'/filename,src/filename)
  env=dict(os.environ)
  modules=[str(p/'src'/'node_modules'),str(p/'node_modules'),env.get('NODE_PATH')]
  env['NODE_PATH']=os.pathsep.join(x for x in modules if x)
  print('Temporary Firefox install, offline synthetic hosts, unsigned',sha(draft_xpi),flush=True)
  subprocess.run(['node',str(src/'verify-firefox201.cjs')],cwd=root,env=env,check=True,timeout=150)
  for scenario in ('duplicate','dispatch','interrupt','mixed216'):
   subprocess.run(['node',str(src/'verify-ug204.cjs'),scenario],cwd=root,env=env,check=True,timeout=150)
  print('PASS temporary Firefox HUD, team, boss, dispatch, duplicate and interrupt')
