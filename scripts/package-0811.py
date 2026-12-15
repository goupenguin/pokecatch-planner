"""Build 0.8.11 locally without changing any published update feeds."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile
import json

root = Path(__file__).resolve().parents[1]
output = root / 'dist' / '0.8.11'
output.mkdir(parents=True, exist_ok=True)
app = (root / 'src/app.js').read_bytes()
if sha256(app).hexdigest() != '86b2f15a9dace7bbe6500a7a88c1cab153ffaf8d41b38c735c077940acc07507':
    raise ValueError('Expected 0.8.11 app source')
for name, expected in [
    ('pcplanner-chrome.zip', '3e2d81ea784455c05170d3cced90b3388a76f45e2deceb5c0817459bc4e32fb7'),
    ('pcplanner-firefox-android-nightly.xpi', '2d73d7829119a46ff5a3207a2a5cc5fda043329f03ccf2ae28f6eeda9ecaa208'),
]:
    if sha256((root/name).read_bytes()).hexdigest() != expected:
        raise ValueError('Expected 0.8.10 base archive')
    with ZipFile(root/name) as old, ZipFile(output/name,'w') as new:
        for info in old.infolist():
            data = old.read(info.filename)
            if info.filename == 'manifest.json':
                data = data.replace(b'0.8.10', b'0.8.11')
            if info.filename == 'app.js':
                data = app
            new.writestr(info, data, compresslevel=9)
    with ZipFile(output/name) as z:
        assert z.testzip() is None
        assert z.read('app.js') == app
        assert json.loads(z.read('manifest.json'))['version'] == '0.8.11'
    print(name, sha256((output/name).read_bytes()).hexdigest())
