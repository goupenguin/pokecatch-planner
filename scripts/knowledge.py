"""Local project search. No extension dependencies or network access."""
import sys
import argparse
import json
import re
import sqlite3
import subprocess
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = {"HANDOVER.md": "进度", "REQUESTS.md": "需求", "REQUIREMENTS.md": "机制",
        "AFK-GUIDE.md": "机制", "AFK-REFERENCE.md": "机制", "GUIDE-SOURCES.md": "机制",
        "docs/memory/randomness.md": "机制", "docs/memory/parallel.md": "进度"}
FILTERS = {"故障": "失败|错误|卡死|误操作|丢闪|修复|异常|冲突|复发",
           "性能": "耗时|性能|减算|缓存|负载|毫秒|benchmark|CPU"}
KINDS = sorted(set(DOCS.values()) | set(FILTERS) | {"测试","源码","验收"})
REQUEST_IDS = tuple(f"{i:02d}" for i in range(1, 95))
BASELINE = "QA-UX440-status.md"
INDEX = "docs/memory/index.md"


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT).decode().strip()


def category(path):
    if path in DOCS:
        return DOCS[path]
    if re.fullmatch(r"QA-[\w.-]+\.md|docs/(?:audit/)?[\w.-]+\.md", path):
        return "验收"
    if re.fullmatch(r"(tests|benchmarks)/[\w./-]+\.(py|js|cjs|mjs)|scripts/(test|bench)[\w.-]+\.(py|js|cjs|mjs)", path):
        return "测试"
    if path in {"scripts/knowledge.py","scripts/release-window.py","scripts/classic-pack.py","scripts/project-db.py"} or re.fullmatch(r"(?:src|chrome)/[\w./-]+\.js|scripts/(build|precompute-static|classic-build|deflate765|privacy-guard|precompute403|combat-table432|game-diff|qa-parallel|qa-core441|qa-scope848|qa-domain569|qa-ui443|qa-release443|qa-regressions519|qa-diff448|data445|project-preflight)\.cjs", path):
        return "源码"


def modules(files):
    result = {}
    for row in (ROOT/INDEX).read_text(encoding="utf-8-sig").splitlines():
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


def ledger_files(tracked):
    # Numeric lookups need only the tracked tables and existence of the release QA.
    names = {"REQUESTS.md", BASELINE, INDEX}
    files = {p for p in tracked if (p in names or re.fullmatch(r"QA-(?:VX\d+-status|\d+\.\d+\.\d+)\.md", p))
             and (ROOT/p).is_file() and not (ROOT/p).is_symlink()}
    return {p: (ROOT/p).read_text(encoding="utf-8-sig") for p in files
            if p in names or p.endswith("-status.md")}, files


def numbers(field):
    """Only parse dedicated ID columns, never version, floor or timing text."""
    ids = set()
    for span in re.split(r"[、/,，]", field):
        match = re.fullmatch(r"\s*([0-9]{2})(?:\s*[–—~～-]\s*([0-9]{2}))?\s*", span)
        if not match:
            return set()
        first, last = match.groups()
        if last and last < first:
            return set()
        ids.update(f"{n:02d}" for n in range(int(first), int(last or first)+1))
    return ids.intersection(REQUEST_IDS)


def ledger(docs, files):
    rows = {key: defaultdict(list) for key in REQUEST_IDS}
    release_ids = {}
    section = current = False
    for i, line in enumerate(docs.get("REQUESTS.md", "").splitlines(), 1):
        if line.startswith("## "):
            section = line.strip() == "## 2026 年 12 月 23 日开发清单"
            current = line.strip() == "## 当前验收清单"
        ref = f"REQUESTS.md:{i}"
        if current and re.match(r"^\|\d", line):
            parts = line.strip("|").split("|")
            if len(parts) != 4 or parts[0] not in rows or not all(parts):
                raise ValueError(f"{ref} 编号或栏目有误")
            key, state, note, evidence = parts
            link = re.fullmatch(r"\[[^\]]+\]\((QA-[\w.-]+\.md)\)", evidence)
            if state not in STATES or not link:
                raise ValueError(f"{ref} 状态或核验记录有误")
            rows[key]["当前"].append((state, note, link[1], ref))
        item = re.match(r"^- \*\*([0-9]{2})\*\*\s+\S", line)
        if section and item and item[1] in rows:
            rows[item[1]]["需求"].append(f"{ref} {line}")
        release = re.match(r"^\*\*(\d+\.\d+\.\d+)\s*·\s*([\w-]+)\s*·\s*([^*]+)\*\*", line)
        if release:
            version, module, field = release.groups()
            qa = f"QA-{version}.md"
            ids = numbers(field)
            release_ids.setdefault(module, set()).update(ids)
            if qa in files and f"]({qa})" in line:
                for key in ids:
                    rows[key]["版本"].append((tuple(map(int, version.split("."))), f"{ref} {module} → {qa}"))
    for i, line in enumerate(docs.get(BASELINE, "").splitlines(), 1):
        parts = line.strip("|").split("|")
        if line.startswith("|") and len(parts) == 4 and parts[0] in rows and all(parts[1:]):
            rows[parts[0]]["旧核对"].append(f"{BASELINE}:{i} 4.0.39 {parts[1]} · {parts[3]}")
    # Do not treat planned tests in other tables as evidence.
    status = [p for p in docs if re.fullmatch(r"QA-VX\d+-status\.md", p)]
    for path in sorted(status, key=lambda p: int(re.search(r"\d+", p)[0])):
        text = docs[path]
        cutoff = re.search(r"截至\s*(\d+\.\d+\.\d+)", text.split("\n", 1)[0])
        label = f"截至 {cutoff[1]} " if cutoff else ""
        updates = defaultdict(list)
        table = False
        for i, line in enumerate(text.splitlines(), 1):
            if line.strip() == "|编号|已能核对|仍缺什么|":
                table = True
            elif not line.startswith("|") or line.startswith("|编号|"):
                table = False
            elif table:
                parts = line.strip("|").split("|")
                if len(parts) == 3 and parts[1] and parts[2]:
                    for key in numbers(parts[0]):
                        updates[key].append(f"{path}:{i} {label}[{parts[0]}] {parts[1]} 缺口 · {parts[2]}")
        for key, entries in updates.items():
            rows[key]["分组核对"] = entries
    for i, line in enumerate(docs.get(INDEX, "").splitlines(), 1):
        parts = line.strip("|").split("|")
        if line.startswith("|") and len(parts) == 4:
            # For release modules, the ledger outranks loose aliases such as CF415's floor 88.
            ids = release_ids.get(parts[0], set(parts[1].split()).intersection(rows))
            for key in ids:
                rows[key]["模块"].append(f"{parts[0]} ({INDEX}:{i})")
    return dict(sorted(rows.items(), key=lambda pair: int(pair[1]["当前"][0][-1].split(":")[-1]) if pair[1]["当前"] else 10**9))


STATES = ("复发", "部分实现", "待实测", "离线通过")


def progress(rows, tracked, show_open=False):
    grouped = {state: [] for state in STATES}
    for key, row in rows.items():
        if len(row["当前"]) != 1 or len(row["需求"]) != 1:
            raise ValueError(f"{key} 当前状态或原始需求缺失、重复")
        state, note, path, ref = row["当前"][0]
        if path not in tracked or not (ROOT / path).is_file() or (ROOT / path).is_symlink():
            raise ValueError(f"{ref} 缺核验记录 {path}")
        grouped[state].append(f"{key} {state} · {note} · {path}")
    total = len(rows)
    remaining = total - len(grouped["离线通过"])
    lines = [f"需求 {total} 项，尚待核对 {remaining} 项。离线通过不等于实机通过。",
             "　".join(f"{k} {len(v)}" for k, v in grouped.items())]
    if show_open:
        for k, items in grouped.items():
            if k != "离线通过":
                lines.extend(items)
    return "\n".join(lines)


def ticket(rows, key, kind=None):
    row = rows[key]
    out = []
    if row.get("当前"):
        for state, note, path, ref in row["当前"]:
            out.append(f"{key} 当前 · {state} · {note} · {path} · {ref}")
    sources = {"需求": ("需求",), "验收": ("旧核对", "分组核对")}
    for source in sources.get(kind, ("需求", "旧核对", "分组核对")):
        entries = row[source]
        data = entries[0] if len(entries) == 1 else ("重复，需复核" if entries else "缺记录")
        out.append(f"{key} {source} · {data}")
    if kind != "需求":
        out.append("版本线索 · " + (max(row["版本"])[1] if row["版本"] else "缺带 QA 的编号记录"))
    if not kind and row["模块"]:
        out.append("模块入口 · " + row["模块"][0])
    return "\n".join(out)


def coverage(rows):
    out = ["按编号计来源覆盖，不能据此判定完成"]
    for source in ("需求", "旧核对", "分组核对", "版本", "模块"):
        missing = [key for key, row in rows.items() if not row[source]]
        duplicate = [key for key, row in rows.items() if len(row[source]) > 1] if source not in ("版本", "模块") else []
        line = f"{source} {len(rows)-len(missing)-len(duplicate)}/{len(rows)}"
        if missing:
            line += " 缺 " + ("全部" if len(missing) == len(rows) else "、".join(missing))
        if duplicate:
            line += " 重复 " + "、".join(duplicate)
        out.append(line)
    return "\n".join(out)


def tokens(s):
    return " ".join(re.findall(r"[a-z0-9]+|[\u3400-\u9fff]", s.lower()))


def init_stats(db):
    db.executescript("""
    CREATE TABLE IF NOT EXISTS stats(n INTEGER, bytes INTEGER);
    INSERT INTO stats SELECT 0,0 WHERE NOT EXISTS (SELECT 1 FROM stats);
    """)


def refresh(db, files, rebuild=False):
    init_stats(db)
    db.executescript("""
    CREATE TABLE IF NOT EXISTS files(path TEXT PRIMARY KEY, stamp TEXT);
    CREATE VIRTUAL TABLE IF NOT EXISTS lines USING fts5(words, path UNINDEXED,
      num UNINDEXED, body UNINDEXED, kind UNINDEXED, tokenize='unicode61');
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
    return record(db, "\n".join(out))


def record(db, body):
    size = len(body.encode())
    with db:
        db.execute("UPDATE stats SET n=n+1,bytes=bytes+?", (size,))
    return body, size


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    p = argparse.ArgumentParser()
    p.add_argument("terms", nargs="*", help="单独输入需求编号，如 09 87，或全文检索关键词")
    p.add_argument("--coverage", action="store_true", help="列出 01–94 缺少或重复的记录")
    p.add_argument("--progress", action="store_true", help="按当前验收清单汇总状态")
    p.add_argument("--open", action="store_true", help="列出复发、部分实现和待实测项")
    p.add_argument("--kind", choices=KINDS)
    p.add_argument("--limit", type=int, choices=range(1,21), default=6)
    for opt in ("stats","rebuild","check","show"):
        p.add_argument("--"+opt, action="store_true")
    a = p.parse_args()
    exact = a.terms and a.kind in (None, "需求", "验收") and all(re.fullmatch("[0-9]{1,2}", t) for t in a.terms)
    if exact:
        keys = list(dict.fromkeys(t.zfill(2) for t in a.terms))
        if not set(keys).issubset(REQUEST_IDS):
            p.error("清单编号为 01–94")
    folder = Path(git("rev-parse","--absolute-git-dir"))/"planner-knowledge"
    folder.mkdir(exist_ok=True)
    tracked = set(git("ls-files","-z").split("\0"))
    db = sqlite3.connect(folder/"v2.sqlite", timeout=60)
    if exact or a.coverage or a.progress or a.open or a.check:
        rows = ledger(*ledger_files(tracked))
        if a.progress or a.open or a.check:
            print(progress(rows, tracked, a.open))
        if a.coverage:
            print(coverage(rows))
        if exact:
            init_stats(db)
            body, size = record(db, "\n\n".join(ticket(rows, key, a.kind) for key in keys))
            print(body, f"返回 {size} B", sep="\n")
    if a.show or a.check or a.rebuild or (a.terms and not exact):
        files = {x for x in tracked if category(x) and (ROOT/x).is_file() and not (ROOT/x).is_symlink()}
        mapping = modules(files)
        db.create_function("regexp",2,lambda pattern,s: bool(re.search(pattern,s,re.I)))
        count = refresh(db, files, a.rebuild)
    elif a.stats:
        init_stats(db)
    if a.check:
        db.execute("INSERT INTO lines(lines) VALUES('integrity-check')")
        db.commit()
        print(f"PASS {len(mapping)} 模块 · {len(files)} 文件 · {count} 更新")
    if a.terms and not exact:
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
    if not any((a.terms,a.check,a.show,a.stats,a.rebuild,a.coverage,a.progress,a.open)):
        p.print_help()


if __name__ == "__main__":
    main()


