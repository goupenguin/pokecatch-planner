"""Local audit only. Keep published bytes and update feeds untouched."""
from pathlib import Path
import hashlib,json,zipfile,io
if not __debug__:
 raise RuntimeError('Assertions must be enabled')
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
  out[manifest]={n:sha(z.read(n)) for n in names if n!='manifest.json'}
  assert all(z.read(n)==(candidate/'chrome'/n).read_bytes() for n in out[manifest])
  print('PASS official integrity',manifest,digest,'offline unsigned dry run',len(names),sha(buf.getvalue()),changed)
assert out['chrome']==out['firefox']
with zipfile.ZipFile(p/'pcplanner-firefox-android.xpi') as old:
 print('Older XPI',json.loads(old.read('manifest.json'))['version'],'META-INF artifacts',sum(n.startswith('META-INF/') for n in old.namelist()))
