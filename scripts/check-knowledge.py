import sqlite3
import tempfile
from pathlib import Path
import knowledge as k

db = sqlite3.connect(":memory:")
original = k.ROOT
with tempfile.TemporaryDirectory() as tmp:
    k.ROOT = Path(tmp)
    f = k.ROOT/"REQUESTS.md"
    f.write_text("CF314 糖厂\nCF314 新进展",encoding="utf8")
    assert k.refresh(db,{f.name}) == 1
    assert k.refresh(db,{f.name}) == 0
    assert "新进展" in k.search(db,{},["CF314"],limit=1)[0]
    f.write_text("存档 风险",encoding="utf8")
    assert k.refresh(db,{f.name}) == 1
    assert "未命中" in k.search(db,{},["CF314"])[0]
    assert "风险" in k.search(db,{},["存档","风险"])[0]
    f.unlink()
    assert k.refresh(db,set()) == 1
    assert "未命中" in k.search(db,{},["存档"])[0]
    assert db.execute("select n from stats").fetchone()[0]==4
k.ROOT = original
files = {x for x in k.git("ls-files","-z").split("\0") if k.category(x)}
mapping = k.modules(files)
k.refresh(db,files)
before = after = 0
for name,(words,paths) in mapping.items():
    output,size = k.search(db,mapping,[name])
    assert all(x in output for x in paths) and "未命中" not in output,name
    before += sum(len(row.encode()) for row, in db.execute(
        "select body from lines where path in ('REQUESTS.md','HANDOVER.md','REQUIREMENTS.md')") if any(w in row for w in [name,*words]))
    after += size
print("PASS",len(mapping),before,after)
