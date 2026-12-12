import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile


def check(valid, message):
    if not valid:
        raise ValueError(message)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read(path):
    return json.loads(path.read_bytes())


def write(path, data, indent=2):
    path.write_bytes((json.dumps(data, ensure_ascii=False, indent=indent) + '\n').encode())


def build(folder, target, names, version):
    with ZipFile(target, 'w', ZIP_DEFLATED) as archive:
        for name in names:
            path = folder / name
            check(path.resolve().is_relative_to(folder.resolve()), name)
            if path.suffix == '.js':
                subprocess.run(['node', '--check', str(path)], check=True)
            archive.write(path, name)
    with ZipFile(target) as archive:
        check(archive.testzip() is None and archive.namelist() == names, 'CRC or inventory')
        for name in names:
            data = archive.read(name)
            check(data == (folder / name).read_bytes(), name)
            if name.endswith('.png'):
                continue
            text = data.decode('utf-8-sig')
            check(not re.search(r'extends\s+(?:window\s*\.\s*)?MutationObserver\b', text), name)
            check(not re.search(r'\?{4}|\ufffd|锟斤拷|烫烫烫|屯屯屯|瑙勫垝|瀛樻。|鍥鹃壌|Ã©|â€™', text), name)
            if name.endswith('.json'):
                json.loads(text)
        manifest = json.loads(archive.read('manifest.json'))
        check(manifest['version'] == version, 'Package version mismatch')
        return manifest


def main(version):
    base = 'https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/'
    chrome = Path('pcplanner-chrome.zip')
    nightly = Path('pcplanner-firefox-android-nightly.xpi')
    with ZipFile(chrome) as prior:
        names = prior.namelist()
    for script in ('giant-engine.js', 'giant-worker.js'):
        if script not in names:
            names.insert(names.index('giant.js') + 1, script)
    inventory = {path.relative_to('chrome').as_posix() for path in Path('chrome').rglob('*')
                 if path.is_file() and path.suffix in {'.js', '.json', '.html', '.css', '.png'}}
    check(len(names) == len(inventory) and set(names) == inventory, 'Review changed package inventory')
    for name in names:
        if name != 'manifest.json':
            check((Path('src') / name).read_bytes() == (Path('chrome') / name).read_bytes(), 'Source mismatch: ' + name)
    metadata = read(Path('version.json'))
    updates = read(Path('updates.json'))
    feed = updates['addons']['{b527ddfa-b202-4855-9cf2-3094e3c1ab10}']['updates']
    check(metadata['zip'] == base + chrome.name, 'Chrome URL')
    check(tuple(map(int, version.split('.'))) >= max(tuple(map(int, entry['version'].split('.'))) for entry in feed), 'Downgrade')
    with TemporaryDirectory(dir='.') as temp:
        stage = Path(temp)
        mv3 = build(Path('chrome'), stage / chrome, names, version)
        mv2 = build(Path('src'), stage / nightly, names, version)
        check(mv3['manifest_version'] == 3 and mv2['manifest_version'] == 2, 'Manifest types')
        check(mv3['content_scripts'] == mv2['content_scripts'], 'Content scripts')
        gecko = mv2['browser_specific_settings']['gecko']
        check(gecko['id'] == '{b527ddfa-b202-4855-9cf2-3094e3c1ab10}' and gecko['update_url'] == base + 'updates.json', 'Nightly update URL')
        metadata.update(version=version, sha256=digest(stage / chrome))
        feed[:] = [entry for entry in feed if entry['version'] != version]
        feed.append(dict(version=version, update_link=base + nightly.name, update_hash='sha256:' + digest(stage / nightly)))
        write(stage / 'version.json', metadata, 4)
        write(stage / 'firefox-version.json', {'version': version}, None)
        write(stage / 'updates.json', updates)
        for path in list(stage.iterdir()):
            path.replace(path.name)
    current = read(Path('updates.json'))['addons'][gecko['id']]['updates'][-1]
    published = read(Path('version.json'))
    check(published['version'] == current['version'] == read(Path('firefox-version.json'))['version'] == version, 'Version metadata')
    check(published['sha256'] == digest(chrome) and current['update_hash'] == 'sha256:' + digest(nightly), 'Release hashes')
    check(current['update_link'] == base + nightly.name, 'Nightly URL')
    print(version, len(names), 'files per package; CRC, UTF-8, observer and manifests OK')
    for package in (chrome, nightly):
        print(package, digest(package))


if __name__ == '__main__':
    main(sys.argv[1])
