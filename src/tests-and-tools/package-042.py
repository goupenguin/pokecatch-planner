from pathlib import Path
import json
import zipfile

root = Path(__file__).resolve().parent
work = root / 'work-042'
out = root / 'out'
out.mkdir(exist_ok=True)
firefox = json.loads((work / 'manifest.json').read_text(encoding='utf-8'))
assert isinstance(firefox.get('version'), str) and firefox['version'].startswith('0.')
assert firefox['browser_specific_settings']['gecko']['id'] == '{b527ddfa-b202-4855-9cf2-3094e3c1ab10}'
assert 'gecko_android' in firefox['browser_specific_settings']
# 继承已有 Chrome 包的 MV3 格式，避免把 Firefox MV2 清单直接放进 Chrome 包。
with zipfile.ZipFile(out / 'pcplanner-chrome.zip') as old:
    chrome = json.loads(old.read('manifest.json'))
assert chrome['manifest_version'] == 3 and chrome['background']['service_worker'] == 'bg.js'
chrome['version'] = firefox['version']
# 保持两个浏览器的内容脚本及加载顺序一致（Chrome 仍使用自己的 MV3 清单）。
chrome['content_scripts'] = firefox['content_scripts']
# Keep MV3 resource declarations while exposing worker scripts to the game origin.
_war = {
    'resources': ['save-worker.js', 'farm-worker.js', 'core.js', 'data/*'],
    'matches': ['https://pokecatch-online.app/*']
}
_lst = chrome.setdefault('web_accessible_resources', [])
if _war not in _lst:
    _lst.append(_war)
_seen=[]
for _e in _lst:
    if _e not in _seen:
        _seen.append(_e)
_lst[:]=_seen
if 'scripting' not in chrome['permissions']:
    chrome['permissions'].append('scripting')  # bg.js 更新后向现有页面重新注入脚本
files = sorted(p for p in work.rglob('*') if p.is_file() and p.suffix != '.cjs' and p.name != 'manifest.json')
for name, manifest in [('pcplanner-firefox-android-nightly.xpi', firefox), ('pcplanner-chrome.zip', chrome)]:
    target = out / name
    with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED) as z:
        for p in files:
            z.write(p, p.relative_to(work).as_posix())
        z.writestr('manifest.json', json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    with zipfile.ZipFile(target) as z:
        assert z.testzip() is None
        assert set(z.namelist()) == {p.relative_to(work).as_posix() for p in files} | {'manifest.json'}
    print(f'{target.name}: {len(files)+1} entries, {target.stat().st_size} bytes, CRC OK')

