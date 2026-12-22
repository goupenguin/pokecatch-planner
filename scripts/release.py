import argparse
import hashlib
import io
import json
import re
import subprocess
import tempfile
import zipfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SAVE_HASH = '0000000000000000000000000000000000000000000000000000000000000000'
BASE = 'https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/'
ADDON = '{b527ddfa-b202-4855-9cf2-3094e3c1ab10}'
ZIP = 'pcplanner-chrome.zip'
XPI = 'pcplanner-firefox-android-nightly.xpi'
MANIFEST = 'manifest.json'
FILES = set('''app.js backup.html vault.js bg.js bloc.js blocworker.js cache.js calc.js cf.js compute.js config.js
core.js evtworker.js farm-worker.js fonts.css game.js giant-engine.js giant-worker.js giant.js glue.js hud-perf.js icon-128.png
icon-48.png icon-96.png pichu.js planner.html reminders.js save-worker.js style.css sync.js
tower-engine.js tower.js wake-lock.js worker.js'''.split())
FILES.update('data/' + name + '.json' for name in '''bloc boss breed candy-best capture dex evo farm guides
special atlas legplaces live mega meta moves obtainable route species story taste ug-ult ug wbstats wild wx xp'''.split())


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def check_save(save):
    require(digest(save.read_bytes()) == SAVE_HASH, 'Save SHA256 mismatch')


def encode(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode()


def number(version):
    require(re.fullmatch(r'(?:0|[1-9][0-9]{0,4})(?:\.(?:0|[1-9][0-9]{0,4})){2,3}', version),
            'Expected a numeric three- or four-part version')
    parts = tuple(map(int, version.split('.')))
    require(max(parts) <= 65535, 'Version component too large')
    return parts + (0,) * (4 - len(parts))


def runtime():
    for folder in ('src', 'chrome'):
        directory = ROOT / folder
        names = {item.name for item in directory.iterdir() if item.suffix in {'.js', '.css', '.html', '.png'}}
        names.update(item.relative_to(directory).as_posix() for item in (directory / 'data').rglob('*') if item.is_file())
        require(names == FILES, f'{folder}: review package allowlist: {sorted(names ^ FILES)}')
    payload = {}
    for name in sorted(FILES):
        source = ROOT / 'src' / name
        data = source.read_bytes()
        require(data == (ROOT / 'chrome' / name).read_bytes(), f'Source mismatch: {name}; merge manually')
        require(digest(data) != SAVE_HASH, f'Save in payload: {name}')
        if name == 'game.js':
            require(not re.search(rb'extends\s+(?:window\s*\.\s*)?MutationObserver\b', data), 'Firefox observer inheritance')
        if name.endswith('.js'):
            subprocess.run(['node', '--check', source], check=True)
        if name.endswith('.json'):
            json.loads(data)
        payload[name] = data
    return payload


def pack(entries):
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, 'w') as archive:
        for name, data in entries.items():
            archive.writestr(zipfile.ZipInfo(name), data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    return buffer.getvalue()


def verify_package(name, data, expected):
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        require(sorted(archive.namelist()) == sorted(expected), f'{name}: missing, extra or duplicate entries')
        for path, content in expected.items():
            require(archive.getinfo(path).file_size == len(content) and archive.read(path) == content,
                    f'{name}: different content: {path}')


def release(payload, target=None):
    paths = ['src/manifest.json', 'firefox/manifest.json', 'chrome/manifest.json',
             'version.json', 'firefox-version.json', 'updates.json']
    original = {name: (ROOT / name).read_bytes() for name in paths}
    source, firefox, chrome, metadata, nightly, feed = map(json.loads, original.values())
    version = metadata['version']
    require(number(version) >= number('0.4.37'), 'Unexpected baseline')
    require(source == firefox and all(item['version'] == version for item in (firefox, chrome, nightly)),
            'Manifest or version mismatch')
    gecko = firefox['browser_specific_settings']['gecko']
    require(firefox['manifest_version'] == 2 and gecko['id'] == ADDON and
            gecko['update_url'] == BASE + 'updates.json' and 'gecko_android' in firefox['browser_specific_settings'],
            'Firefox identity or update_url mismatch')
    require(chrome['manifest_version'] == 3 and chrome['background']['service_worker'] in ('sw.js','bg.js') and
            chrome['content_scripts'] == firefox['content_scripts'], 'Chrome manifest mismatch')
    for name in firefox['background']['scripts'] + [name for group in firefox['content_scripts'] for name in group['js']]:
        require(name in payload, f'Missing script: {name}')
    require(metadata['zip'] == BASE + ZIP, 'Chrome URL mismatch')
    updates = feed['addons'][ADDON]['updates']
    versions = [number(entry['version']) for entry in updates]
    require(updates[-1]['version'] == version and max(versions) == number(version) and
            versions.count(number(version)) == 1 and updates[-1]['update_link'] == BASE + XPI,
            'Incorrect Firefox update head')
    if target:
        require(number(target) > max(versions), 'Version must increase')
        for item in (source, firefox, chrome, metadata, nightly):
            item['version'] = target
        updates.append({'version': target, 'update_link': BASE + XPI})
    result = {}
    for package, folder, manifest in [(ZIP, 'chrome', chrome), (XPI, 'firefox', firefox)]:
        path = folder + '/' + MANIFEST
        result[path] = encode(manifest) if target else original[path]
        entries = {MANIFEST: result[path], **payload}
        result[package] = pack(entries) if target else (ROOT / package).read_bytes()
        verify_package(package, result[package], entries)
    if target:
        metadata['sha256'] = digest(result[ZIP])
        updates[-1]['update_hash'] = 'sha256:' + digest(result[XPI])
        result.update({'src/manifest.json': encode(source), 'version.json': encode(metadata),
                       'firefox-version.json': encode(nightly), 'updates.json': encode(feed)})
    require(metadata['sha256'] == digest(result[ZIP]), 'Chrome SHA256 mismatch')
    if 'update_hash' in updates[-1] or (target or version) != '0.4.37':
        require(updates[-1]['update_hash'] == 'sha256:' + digest(result[XPI]), 'Firefox SHA256 mismatch')
    return target or version, result


def install(result, save, payload):
    with tempfile.TemporaryDirectory(dir=ROOT) as temporary:
        stage = Path(temporary)
        previous = {}
        for name, data in result.items():
            path = ROOT / name
            require(not path.samefile(save) and not path.is_symlink(), f'Unsafe output: {name}')
            previous[name] = path.read_bytes()
            (stage / name).parent.mkdir(exist_ok=True, parents=True)
            (stage / name).write_bytes(data)
        changed = []
        try:
            check_save(save)
            for name in result:
                (stage / name).replace(ROOT / name)
                changed.append(name)
            release(payload)
            check_save(save)
        except BaseException:
            for name in reversed(changed):
                (stage / name).write_bytes(previous[name])
                (stage / name).replace(ROOT / name)
            raise


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT, text=True).strip()


def verify_commit(commit, payload, result):
    expected = dict(result)
    for folder in ('src', 'chrome'):
        expected.update({folder + '/' + name: data for name, data in payload.items()})
    for name in ('src/manifest.json', 'version.json', 'firefox-version.json', 'updates.json'):
        expected[name] = (ROOT / name).read_bytes()
    objects = git('ls-tree', '-r', '--format=%(objectname) %(path)', commit, '--', *expected)
    hashes = {name: oid for oid, name in (line.split(' ', 1) for line in objects.splitlines())}
    algorithm = git('rev-parse', '--show-object-format')
    for name, data in expected.items():
        variants = [data]
        if name.endswith(('.json', '.js', '.css', '.html')):
            variants.append(data.replace(b'\r\n', b'\n'))
        ids = {hashlib.new(algorithm, f'blob {len(value)}\0'.encode() + value).hexdigest() for value in variants}
        require(hashes.get(name) in ids, f'Committed content differs: {name}')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--save', required=True, type=Path)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument('--version')
    modes.add_argument('--push', action='store_true')
    args = parser.parse_args()
    check_save(args.save)
    if args.push:
        require((ROOT / '.git').exists() and Path(git('rev-parse', '--show-toplevel')) == ROOT and
                git('branch', '--show-current') == 'main' and not git('status', '--porcelain'),
                'Push requires a clean, committed main checkout')
        remote = git('remote', 'get-url', '--push', '--all', 'origin')
        require(remote.removesuffix('.git') in ('https://github.com/goupenguin/pokecatch-planner',
                'git@github.com:goupenguin/pokecatch-planner'), 'Unexpected push destination')
        commit = git('rev-parse', 'HEAD')
    payload = runtime()
    version, result = release(payload, args.version)
    if args.version:
        install(result, args.save, payload)
    check_save(args.save)
    print(f'{version}: save, JavaScript, manifests, feed and both packages OK')
    for name in (ZIP, XPI):
        print(name, digest(result[name]))
    if args.push:
        verify_commit(commit, payload, result)
        require(not git('status', '--porcelain') and git('rev-parse', 'HEAD') == commit, 'Checkout changed')
        git('push', 'origin', commit + ':refs/heads/main')
    else:
        print('Local build only; review and commit separately.' if args.version else 'Read-only check; no push.')


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, KeyError, IndexError, TypeError, zipfile.BadZipFile, subprocess.CalledProcessError) as error:
        raise SystemExit(f'Release failed: {error}')
