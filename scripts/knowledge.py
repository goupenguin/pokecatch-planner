"""Local project search. No extension dependencies or network access."""
import sys
import argparse
import json
import re
import sqlite3
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = {"HANDOVER.md": "进度", "REQUESTS.md": "需求", "REQUIREMENTS.md": "机制",
        "AFK-GUIDE.md": "机制", "AFK-REFERENCE.md": "机制", "GUIDE-SOURCES.md": "机制",
        "docs/memory/randomness.md": "机制", "docs/memory/parallel.md": "进度"}
FILTERS = {"故障": "失败|错误|卡死|误操作|丢闪|修复|异常|冲突|复发",
           "性能": "耗时|性能|减算|缓存|负载|毫秒|benchmark|CPU"}
KINDS = sorted(set(DOCS.values()) | set(FILTERS) | {"测试","源码","验收"})


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT).decode().strip()


def category(path):
    if path in DOCS:
        return DOCS[path]
    if re.fullmatch(r"QA-[\w.-]+\.md|docs/[^/]+\.md", path):
        return "验收"
    if re.fullmatch(r"(tests|benchmarks)/[\w./-]+\.(py|js|cjs|mjs)|scripts/(test|bench)[\w.-]+\.(py|js|cjs|mjs)", path):
        return "测试"
    if re.fullmatch(r"(?:src|chrome)/[\w./-]+\.js|scripts/(build|precompute-static|classic-build|precompute403|combat-table432|game-diff|qa-parallel|qa-core441|qa-ui443|qa-release443)\.cjs", path):
        return "源码"


def modules(files):
    result = {}
    for row in (ROOT/"docs/memory/index.md").read_text(encoding="utf-8-sig").splitlines():
        if not row.startswith("|") or row.startswith(("|模块","|---")):
            continue
        name, terms, src, test = row.strip("|").split("|")
        paths = (src+" "+test).split()
        if name in result or not src or not test or not set(paths) <= files:
            raise ValueError("重复模块或失效入口 "+row)
        result[name] = [terms.split(), paths]
    if not result:
        raise ValueError("缺少模块表")
    return result


def tokens(s):
    return " ".join(re.findall(r"[a-z0-9]+|[\u3400-\u9fff]", s.lower()))


def refresh(db, files, rebuild=False):
    db.executescript("""
    CREATE TABLE IF NOT EXISTS files(path TEXT PRIMARY KEY, stamp TEXT);
    CREATE VIRTUAL TABLE IF NOT EXISTS lines USING fts5(words, path UNINDEXED,
      num UNINDEXED, body UNINDEXED, kind UNINDEXED, tokenize='unicode61');
    CREATE TABLE IF NOT EXISTS stats(n INTEGER, bytes INTEGER);
    INSERT INTO stats SELECT 0,0 WHERE NOT EXISTS (SELECT 1 FROM stats);
    """)
    changed = 0
    with db:
        db.execute("BEGIN IMMEDIATE")
        old = dict(db.execute("SELECT * FROM files"))
        for path in sorted(files | old.keys()):
            file = ROOT/path
            stamp = None
            if path in files:
                stat = file.stat()
                stamp = f"{stat.st_mtime_ns}/{stat.st_size}"
            if not rebuild and stamp == old.get(path):
                continue
            if path in old:
                db.execute("DELETE FROM lines WHERE path=?", (path,))
                db.execute("DELETE FROM files WHERE path=?", (path,))
            if stamp:
                kind = category(path)
                rows = file.read_text(encoding="utf-8-sig").splitlines()
                db.executemany("INSERT INTO lines VALUES(?,?,?,?,?)",
                    ((tokens(line), path, i, line, kind)
                     for i,line in enumerate(rows,1) if line.strip()))
                db.execute("INSERT INTO files VALUES(?,?)",(path,stamp))
            changed += 1
    return changed


def search(db, mapping, terms, kind=None, limit=6):
    groups, entries = [], []
    for word in terms:
        if not tokens(word):
            raise ValueError("请使用中文、英文或编号")
        aliases, paths = mapping.get(word, ([], []))
        entries.extend(paths)
        groups.append("("+" OR ".join('"'+tokens(x)+'"' for x in {word,*aliases})+")")
    sql = "SELECT path,num,body FROM lines WHERE lines MATCH ?"
    args = [" AND ".join(groups)]
    if kind in FILTERS:
        sql += " AND body REGEXP ?"
        args.append(FILTERS[kind])
    elif kind:
        sql += " AND kind=?"
        args.append(kind)
    issue = bool(re.fullmatch("[a-zA-Z]+[0-9]+", terms[0]))
    sql += """ ORDER BY CASE WHEN path='REQUESTS.md' THEN 0 WHEN path='HANDOVER.md'
        THEN 1 ELSE 2 END, CASE WHEN path='REQUESTS.md' THEN -num END, rank, path,num LIMIT ?"""
    args.append(limit*8)
    out, seen = [], set()
    if entries and kind in (None,"测试","源码"):
        entries = [x for x in entries if not kind or category(x)==kind]
        out.append("模块入口 "+" ".join(dict.fromkeys(entries)))
    for path,num,line in db.execute(sql,args):
        if path in seen and not (issue and path=="REQUESTS.md"):
            continue
        seen.add(path)
        pos = max(0,line.lower().find(terms[-1].lower())-55)
        out.append(f"{path}:{num} "+("…" if pos else "")+line[pos:pos+180].strip()
                   +("…" if len(line)>pos+180 else ""))
        if len(out) >= limit + bool(entries and kind in (None,"测试","源码")):
            break
    if not seen:
        out.append("未命中，请拆词或换别名")
    body = "\n".join(out)
    size = len(body.encode())
    with db:
        db.execute("UPDATE stats SET n=n+1,bytes=bytes+?", (size,))
    return body, size


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    p = argparse.ArgumentParser()
    p.add_argument("terms", nargs="*")
    p.add_argument("--kind", choices=KINDS)
    p.add_argument("--limit", type=int, choices=range(1,21), default=6)
    for opt in ("stats","rebuild","check","show"):
        p.add_argument("--"+opt, action="store_true")
    a = p.parse_args()
    folder = Path(git("rev-parse","--absolute-git-dir"))/"planner-knowledge"
    folder.mkdir(exist_ok=True)
    files = {x for x in git("ls-files","-z").split("\0") if category(x)
             and (ROOT/x).is_file() and not (ROOT/x).is_symlink()}
    mapping = modules(files)
    db = sqlite3.connect(folder/"v2.sqlite", timeout=60)
    db.create_function("regexp",2,lambda pattern,s: bool(re.search(pattern,s,re.I)))
    count = refresh(db, files, a.rebuild)
    if a.check:
        db.execute("INSERT INTO lines(lines) VALUES('integrity-check')")
        db.commit()
        print(f"PASS {len(mapping)} 模块 · {len(files)} 文件 · {count} 更新")
    if a.terms:
        body,size = search(db,mapping,a.terms,a.kind,a.limit)
        print(body, f"返回 {size} B · 更新 {count} 文件", sep="\n")
    if a.stats:
        print("累计查询 %d 次 · 返回 %d B" % db.execute("SELECT * FROM stats").fetchone())
    if a.show:
        page = (ROOT/"docs/memory/show.html").read_text(encoding="utf8")
        data = dict(modules=mapping, total=len(files), qa=sum(x.startswith("QA-") for x in files),
                    version=json.loads((ROOT/"version.json").read_text(encoding="utf8"))["version"])
        target = folder/"show.html"
        target.write_text(page.replace("/*DATA*/null",json.dumps(data).replace("<","\\u003c")),encoding="utf8")
        print(target)
    db.close()
    if not any((a.terms,a.check,a.show,a.stats,a.rebuild)):
        p.print_help()


if __name__ == "__main__":
    main()


