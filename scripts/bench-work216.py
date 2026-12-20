"""Offline CPU diagnostic for extracted, reviewed Chrome trees.

Run from the repository with python scripts/bench-work216.py OLD_DIR chrome.
No worker deadlines, job lists, test assertions or clocks are replaced. This
compares computation only. UI, background loads and full release gates are
separate. An invalid run is never replaced or averaged into a valid result.
"""
import hashlib
import json
import os
from pathlib import Path
import re
import resource
import shutil
import statistics
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
phone = root / 'src/test-phone-064.cjs'
wide = root / 'src/benchmark-wide176.cjs'
expected = [name + str(i) for i in range(2)
            for name in ('ug', 'raid', 'candy', 'tower', 'story')]


def emit(**data):
    print(json.dumps(data, ensure_ascii=False), flush=True)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def sample(script, *args):
    # Include parsing, compilation, worker startup, GC and process shutdown.
    before = resource.getrusage(resource.RUSAGE_CHILDREN)
    run = subprocess.run(['node', str(script), *map(str, args)], cwd=root,
                         capture_output=True, text=True, timeout=180)
    after = resource.getrusage(resource.RUSAGE_CHILDREN)
    cpu = after.ru_utime + after.ru_stime - before.ru_utime - before.ru_stime
    if run.returncode:
        print(run.stderr, file=sys.stderr, flush=True)
    return run.returncode, run.stdout, round(cpu * 1000, 3)


def measure(tree, name, iteration, reference):
    a, raw, cold_cpu = sample(wide, tree)
    rows = [json.loads(line) for line in raw.splitlines() if line.startswith('{')]
    signature = [(r['k'], r['digest']) for r in rows]
    verified = not a and [k for k, _ in signature] == expected and (
        reference is None or signature == reference[0])
    b, results, batch_cpu = sample(tree / phone.name)
    batch = re.search(r'Phone batch only, wall ms ([0-9.]+) CPU us (\d+)', results)
    count = re.search(r'^} (\d+) (\d+)$', results, re.M)
    logged = re.findall(r'^Phone inputs ([0-9a-f]{64}) readAt ([0-9]+)$', results, re.M)
    # A completed tag alone cannot distinguish the old six-slot fallback
    # from actual ten-member results. Preserve both counts even on failure.
    tiers = re.findall(r'^Bloc tiers (\d+) of (\d+)$', results, re.M)
    scored, received = map(int, tiers[0]) if len(tiers) == 1 else (None, None)
    inputs, read_at = logged[0] if len(logged) == 1 else (None, None)
    same = inputs is not None and (reference is None or inputs == reference[1])
    ok = bool(verified and same and scored == received == 16 and not b and count and int(count[1]) == 125 and
              batch and float(batch[1]) < 30000 and int(count[2]) < 30000)
    total = round(cold_cpu + batch_cpu, 3)
    emit(run=iteration, tree=name, ok=ok, wide_match=verified,
         phone_inputs=inputs, read_at=read_at, phone_match=same,
         wide_cpu_ms=cold_cpu, phone_cpu_ms=batch_cpu, combined_cpu_ms=total,
         phone_wall_ms=float(batch[1]) if batch else None,
         phone_receipts=int(count[1]) if count else None,
         bloc_scored=scored, bloc_receipts=received, phone_exit=b, wide_exit=a,
         phases={r['k']:round(r['ms'], 3) for r in rows})
    return (signature, inputs), total, ok


def compare(paths=None, before_round=None):
    if paths is None:
        paths = sys.argv[1:]
    if len(paths) != 2:
        raise SystemExit('Specify the extracted prior release and the candidate directory')
    trees = {}
    with tempfile.TemporaryDirectory(prefix='work216-') as tmp:
        for name, path in zip(('old', 'new'), paths):
            tree = Path(tmp) / name
            shutil.copytree(Path(path).resolve(), tree)
            shutil.copyfile(phone, tree / phone.name)
            trees[name] = tree
            files = ('manifest.json', 'core.js', 'calc.js', 'compute.js', 'worker.js',
                     'game.js', 'bloc.js', phone.name)
            emit(tree=name, version=json.loads((tree/'manifest.json').read_text())['version'],
                 sha256={k:digest(tree/k) for k in files})
        data = {name:{str(f.relative_to(tree)):digest(f) for f in sorted((tree/'data').rglob('*'))
                      if f.is_file()} for name, tree in trees.items()}
        if not data['old'] or data['old'] != data['new']:
            emit(valid=False, reason='missing or unequal data files')
            return 1
        emit(data_files=len(data['old']), data_sha256=hashlib.sha256(
            json.dumps(data['old'], sort_keys=True).encode()).hexdigest())
        emit(node=subprocess.check_output(['node', '-v'], text=True).strip(),
             wide_sha256=digest(wide), timezone=os.environ['TZ'])
        reference, valid = None, True
        for name in ('old','new'):
            signature, _, ok = measure(trees[name], name, 'warmup', reference)
            if reference is None:
                reference = signature
            valid &= ok
        for round_id in (1, 2):
            if before_round is not None:
                before_round(round_id)
            samples = {'old':[], 'new':[]}
            for i in range(3):
                order = ('new','old') if (i+round_id)%2 else ('old','new')
                for name in order:
                    _, cpu, ok = measure(trees[name], name, f'{round_id}.{i+1}', reference)
                    valid &= ok
                    samples[name].append(cpu)
            if not valid:
                emit(round=round_id, valid=False, reason='invalid or incomplete work')
                return 1
            old, new = (statistics.median(samples[name]) for name in ('old', 'new'))
            emit(round=round_id, valid=True, old_cpu_ms=old, new_cpu_ms=new,
                 reduction_pct=round(100*(1-new/old), 3))
            if new > old*.8:
                return 1
    return 0


if __name__ == '__main__':
    os.environ['TZ'] = 'Asia/Shanghai'
    sys.exit(compare())
