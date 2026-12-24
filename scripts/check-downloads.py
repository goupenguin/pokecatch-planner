"""Compare every public pinned download with the local tested package."""
import concurrent.futures
import hashlib
import json
import re
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
manifest = json.loads((ROOT / 'version.json').read_text(encoding='utf8'))
revision = manifest['revision']
if not re.fullmatch('[0-9a-f]{40}', revision):
    raise ValueError('invalid revision')
base = f'https://raw.githubusercontent.com/goupenguin/pokecatch-planner/{revision}/'
targets = [
    ('zip', 'pcplanner-chrome.zip', 'sha256'),
    ('xpi', 'pcplanner-firefox-android-nightly.xpi', 'firefoxSha256'),
    ('userscript', 'pcplanner.user.js', 'userscriptSha256'),
]


def check(target):
    key, name, sha_key = target
    url = base + name
    if manifest[key] != url:
        raise ValueError('unexpected URL for ' + name)
    local = (ROOT / name).read_bytes()
    with urllib.request.urlopen(url, timeout=30) as response:
        if response.geturl() != url:
            raise ValueError('unexpected redirect for ' + name)
        data = response.read(len(local) + 1)
    digest = hashlib.sha256(data).hexdigest()
    if local != data or digest != manifest[sha_key]:
        raise ValueError('download mismatch for ' + name)
    print(name, len(data), digest[:14], 'verified', flush=True)


if __name__ == '__main__':
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(check, targets))
    print('verified', manifest['version'], revision)
