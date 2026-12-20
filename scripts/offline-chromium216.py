"""Offline Linux x64 test browser. Print the absolute CHROMIUM_PATH on success.

Reads a pinned @sparticuz/chromium 143.0.4 tarball from npm's local cache.
Does not install packages, run package scripts, or start the browser.
Pass a new private directory, outside the repository.
"""
import base64
import hashlib
import os
from pathlib import Path
import platform
import subprocess
import sys
import tarfile
import tempfile

INTEGRITY = '/6I7uQTRhRDD2/gGPQ1Gkf+Dqk0RYDACPJDZfSzz0OWk4JmUTonNHPXbrn6UIklOHlnDLf8xAAzkOZKB/cJpLA=='
BINARY = '52bfc7e573cc3d0f1647ef4c10e646c47ae7bf5f9a7e8c0f7832abd961fb5c0c'


def prepare(folder, cache):
    if sys.platform != 'linux' or platform.machine() != 'x86_64':
        raise SystemExit('This test browser requires Linux x86_64')
    if folder.is_relative_to(Path(__file__).resolve().parents[1]):
        raise SystemExit('Keep browser binaries outside the repository')
    expected = base64.b64decode(INTEGRITY, validate=True).hex()
    archive = cache / '_cacache/content-v2/sha512' / expected[:2] / expected[2:4] / expected[4:]
    if not archive.is_file():
        raise SystemExit('Pinned @sparticuz/chromium 143.0.4 missing from npm cache')
    with archive.open('rb') as src:
        if hashlib.file_digest(src, 'sha512').hexdigest() != expected:
            raise SystemExit('Unexpected npm archive digest')
        src.seek(0)
        with tarfile.open(fileobj=src, mode='r:gz') as tar:
            member = tar.getmember('package/bin/chromium.br')
            if not member.isfile():
                raise SystemExit('Expected a regular file')
            data = tar.extractfile(member).read()
    folder.mkdir(mode=0o700, exist_ok=False)
    dest = folder / 'chromium'
    with tempfile.NamedTemporaryFile(dir=folder) as f:
        subprocess.run(['node', '-e', "process.stdout.write(require('node:zlib').brotliDecompressSync(require('node:fs').readFileSync(0)))"],
                       input=data, stdout=f, check=True)
        f.seek(0)
        if hashlib.file_digest(f, 'sha256').hexdigest() != BINARY:
            raise SystemExit('Unexpected browser digest')
        os.fchmod(f.fileno(), 0o700)
        os.link(f.name, dest)
    return dest


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Usage: python scripts/offline-chromium216.py NEW_FOLDER')
    npm = subprocess.check_output(['npm', 'config', 'get', 'cache'], text=True).strip()
    print(prepare(Path(sys.argv[1]).resolve(), Path(npm)))
