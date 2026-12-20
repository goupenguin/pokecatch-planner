"""Check all historical on/off rows and derive the third table from local replay logs.

Run scripts/replay-switch216.cjs with arguments i 3 all, for i=0,1,2,
then pass the three JSONL files here. Only --write updates farm150.js.
"""
import argparse
import collections
import json
from pathlib import Path

if not __debug__:
    raise RuntimeError('Assertions must be enabled')
parser = argparse.ArgumentParser()
parser.add_argument('shards', nargs='+', type=Path)
parser.add_argument('--write', action='store_true')
args = parser.parse_args()
src = Path(__file__).resolve().parents[1] / 'src/farm150.js'
text = src.read_text(encoding='utf-8')
original = json.loads(text.split("switchCache215??=JSON.parse('")[1].split("');")[0])
assert len(original) == 56
def read_table(name):
    return json.loads(text.split('const ' + name + '=')[1].split(';', 1)[0])
maps = read_table('fixed') + read_table('daily')
leaders = {r[4]: r[3] for r in read_table('trials163')}
assert len(maps) == 56 and len(leaders) == len(set(leaders.values())) == 13
logs = {}
for path in args.shards:
    for line in path.read_text(encoding='utf-8').splitlines():
        r = json.loads(line)
        key = r['i'], r['sw'], r['name']
        assert key not in logs, ('duplicate', key)
        logs[key] = r
assert len(logs) == 56 * 13 * 3
packed = []
totals = collections.Counter()
for i, (label, ch, hour, day, _, previous) in enumerate(original):
    names = [r[0] for r in previous if r[1] == 0]
    assert len(previous) == 26 and len(set(names)) == len(names) == 13
    assert set(names) == leaders.keys()
    m = maps[i]
    assert (ch, hour, day) == (m['ch'], m['h'], m.get('day', -1))
    group = []
    for name in names:
        modes = []
        for mode in range(3):
            row = logs[i, mode, name]
            assert (row['ch'], row['h'], row['day'], row['trials']) == (ch, hour, max(0, day), 32)
            assert row['type'] == logs[i, 0, name]['type'] and row['id'] == logs[i, 0, name]['id']
            assert row['id'] == leaders[name] and (day < 0 or row['type'] == m['type'])
            assert 0 <= row['wins'] <= 32 and row['down'] >= 0 and row['sec'] > 0
            reward = round(row['xp'] + 202500 * row['xl'] + 810000 * row['big'])
            result = [reward, row['cash'] + row['sales'], row['wins'], row['down']]
            if mode < 2:
                assert [name, mode, *result] in previous, (label, name, mode, result)
            modes.append(result)
        hits = row['switched']
        assert 0 <= hits <= 32
        # Taking no switching action must reproduce all disabled-mode metrics.
        if not hits:
            assert modes[2] == modes[0]
        group.append([*modes[2], hits])
        totals.update(trips=96, switched=hits, differs=int(modes[2] != modes[0]),
                      stable=int(modes[2][2:] == [32, 0]))
    packed.append(group)
print('Historical on/off rows matched:', 56 * 26, 'late rows:', 56 * 13, dict(totals))
tag = "lateCache216??=JSON.parse('"
before, suffix = text.split(tag)
old, rest = suffix.split("');", 1)
candidate = json.dumps(packed, separators=(',', ':'))
if args.write:
    output = before + tag + candidate + "');" + rest
    for path in (src, src.parent.parent / 'chrome/farm150.js'):
        path.write_text(output, encoding='utf-8')
elif old != candidate:
    raise ValueError('generated table differs')
