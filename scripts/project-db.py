#!/usr/bin/env python3
"""Local project fact store. SQLite is the source of truth for work state."""
from __future__ import annotations
import argparse, sqlite3, re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DB = ROOT / "data" / "pokecatch-planner.sqlite"
SCHEMA = """
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS requirements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  priority TEXT NOT NULL,
  acceptance TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS requirement_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  requirement_id TEXT NOT NULL REFERENCES requirements(id),
  status TEXT NOT NULL,
  note TEXT NOT NULL,
  at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  requirement_id TEXT REFERENCES requirements(id),
  owner TEXT NOT NULL,
  scope TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  branch TEXT,
  started_at TEXT,
  finished_at TEXT,
  note TEXT
);
CREATE TABLE IF NOT EXISTS decisions (
  id TEXT PRIMARY KEY,
  requirement_id TEXT REFERENCES requirements(id),
  decision TEXT NOT NULL,
  rationale TEXT NOT NULL,
  decided_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS test_evidence (
  id TEXT PRIMARY KEY,
  requirement_id TEXT REFERENCES requirements(id),
  command TEXT NOT NULL,
  result TEXT NOT NULL,
  evidence_path TEXT,
  recorded_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS releases (
  id TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  commit_sha TEXT NOT NULL,
  status TEXT NOT NULL,
  evidence_path TEXT,
  recorded_at TEXT NOT NULL
);
CREATE VIRTUAL TABLE IF NOT EXISTS notes_fts USING fts5(id UNINDEXED, kind, body);
"""

def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")

def connect():
    DB.parent.mkdir(parents=True, exist_ok=True)
    c = sqlite3.connect(DB)
    c.executescript(SCHEMA)
    return c

def add_requirement(c, ident, title, priority, acceptance, status="open"):
    t = now()
    c.execute("INSERT INTO requirements VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,priority=excluded.priority,acceptance=excluded.acceptance,status=excluded.status,updated_at=excluded.updated_at", (ident,title,priority,acceptance,status,t,t))
    c.execute("INSERT INTO requirement_history(requirement_id,status,note,at) VALUES (?,?,?,?)", (ident,status,"upsert",t))

def main():
    p=argparse.ArgumentParser()
    p.add_argument("command", choices=["init","seed","list","requirement","task","decision","evidence","release","audit","import-requests"])
    p.add_argument("args", nargs="*")
    ns=p.parse_args()
    c=connect()
    if ns.command == "init":
        c.commit(); print(DB); return
    if ns.command == "seed":
        add_requirement(c,"UG909","地下首轮好友合排与换主题提示","P0","好友卡进入首次规划输入，缓存按好友变化失效，换主题成本只读显示，四洞位与部分派遣回归通过","verified")
        add_requirement(c,"ARCH-AUDIT-20270102","全项目拼接式计算审计","P1","记录重复 worker、好友读取和缓存权威，后续逐模块收敛","open")
        c.execute("INSERT OR REPLACE INTO decisions VALUES (?,?,?,?,?)",("UG909-RANDOM","UG909", "换主题只按概率比较", "浏览器随机池无法从当前页面可靠倒推，避免把猜测显示成确定结果", now()))
        c.execute("INSERT OR REPLACE INTO decisions VALUES (?,?,?,?,?)",("UG909-FRIENDS","UG909", "好友卡从首次规划输入进入", "避免自有队和好友队串行两次计算，好友只在实际收益字段生效", now()))
        c.execute("INSERT OR REPLACE INTO tasks VALUES (?,?,?,?,?,?,?,?,?)",("UG909-IMPLEMENT","UG909","main","chrome/game.js chrome/app.js chrome/cache.js chrome/compute.js","done","side/UG909-themes","2027-01-02T04:00:00+00:00",now(),"6508610c and 0cb2066e"))
        c.execute("INSERT OR REPLACE INTO test_evidence VALUES (?,?,?,?,?,?)",("UG909-UNIT","UG909","node --test tests/qa-scope848.test.cjs tests/ug909-friends.test.cjs tests/ug895.test.cjs tests/ug888.test.cjs tests/ug472.test.cjs tests/ug535-output.test.cjs","10/10 passed","QA-UG909.md",now()))
        c.execute("INSERT OR REPLACE INTO test_evidence VALUES (?,?,?,?,?,?)",("UG909-UI","UG909","ug-unify568.ui.cjs, ug745-theme.ui.cjs, ug762-pairs.ui.cjs on Chromium/Firefox","Chromium all three sizes passed, Firefox covered three sizes for first two suites and 390px pair suite","QA-UG909.md",now()))
        c.execute("INSERT OR REPLACE INTO releases VALUES (?,?,?,?,?,?)",("REL107-UG909","6.5.107","6508610c","candidate","QA-UG909.md",now()))
        c.execute("INSERT OR REPLACE INTO notes_fts VALUES (?,?,?)",("UG909","requirement","地下首轮好友合排 换主题 碎片 worker 缓存"))
        c.commit(); print("seeded",DB); return
    if ns.command == "import-requests":
        source = ROOT / "REQUESTS.md"
        text = source.read_text(encoding="utf-8-sig", errors="replace")
        imported = 0
        # Historical rows use several separators and some old exports contain
        # mojibake. Stable IDs have an uppercase prefix and at least one digit.
        token_re = re.compile(r"(?<![A-Z0-9])([A-Z]{2,}[A-Z0-9-]*\d[A-Z0-9-]*)(?![A-Z0-9])")
        for line in text.splitlines():
            for match in token_re.finditer(line):
                ident = match.group(1)
                if ident in {"PASS", "FAIL", "PLAYWRIGHT", "P0", "P1", "P2", "P3"}: continue
                rest = line[match.end():].strip(" *???|/:")
                if len(rest) < 3: rest = line[:180]
                priority = "P0" if re.search(r"\bP0(?:/P1)?\b", line) else "P1" if re.search(r"\bP1\b", line) else "P2" if re.search(r"\bP2\b", line) else "P3"
                title = re.split(r"(?:\s+P[0-3](?:/P[0-3])?\b|\s+?|\s+?|\s+?)", rest, maxsplit=1)[0].strip(" ???|/")[:180] or ident
                row = c.execute("SELECT status,title FROM requirements WHERE id=?", (ident,)).fetchone()
                if row:
                    status = row[0]
                    if row[1] and row[1] != "P1": title = row[1]
                else: status = "imported"
                add_requirement(c, ident, title, priority, "?? REQUESTS.md?????????????", status)
                imported += 1
        c.commit(); print(f"imported\t{imported}"); return
    if ns.command == "list":
        for row in c.execute("SELECT id,priority,status,title FROM requirements ORDER BY priority,id"): print("\t".join(map(str,row)))
        return
    if ns.command == "requirement":
        if len(ns.args)<4: raise SystemExit("requirement ID TITLE PRIORITY ACCEPTANCE [STATUS]")
        add_requirement(c,*ns.args[:4],*(ns.args[4:5] or ["open"])); c.commit(); print(ns.args[0]); return
    if ns.command == "task":
        if len(ns.args)<5: raise SystemExit("task ID REQUIREMENT OWNER SCOPE STATUS [BRANCH] [NOTE]")
        t=now(); c.execute("INSERT OR REPLACE INTO tasks VALUES (?,?,?,?,?,?,?,?,?)",(
            ns.args[0],ns.args[1],ns.args[2],ns.args[3],ns.args[4],
            ns.args[5] if len(ns.args)>5 else None,None,None,ns.args[6] if len(ns.args)>6 else None))
        c.commit(); print(ns.args[0]); return
    if ns.command == "decision":
        if len(ns.args)<4: raise SystemExit("decision ID REQUIREMENT DECISION RATIONALE")
        c.execute("INSERT OR REPLACE INTO decisions VALUES (?,?,?,?,?)",(ns.args[0],ns.args[1],ns.args[2],ns.args[3],now()))
        c.commit(); print(ns.args[0]); return
    if ns.command == "evidence":
        if len(ns.args)<4: raise SystemExit("evidence ID REQUIREMENT COMMAND RESULT [PATH]")
        c.execute("INSERT OR REPLACE INTO test_evidence VALUES (?,?,?,?,?,?)",(ns.args[0],ns.args[1],ns.args[2],ns.args[3],ns.args[4] if len(ns.args)>4 else None,now())); c.commit(); print(ns.args[0]); return
    if ns.command == "release":
        if len(ns.args)<3: raise SystemExit("release ID VERSION COMMIT [STATUS] [PATH]")
        c.execute("INSERT OR REPLACE INTO releases VALUES (?,?,?,?,?,?)",(ns.args[0],ns.args[1],ns.args[2],ns.args[3] if len(ns.args)>3 else "candidate",ns.args[4] if len(ns.args)>4 else None,now())); c.commit(); print(ns.args[0]); return
    if ns.command == "audit":
        for table in ("requirements","tasks","decisions","test_evidence","releases"):
            print(f"{table}\t{c.execute('SELECT count(*) FROM '+table).fetchone()[0]}")
        print("open_requirements")
        for row in c.execute("SELECT id,priority,title FROM requirements WHERE status NOT IN ('verified','closed') ORDER BY priority,id"):
            print("\t".join(row))
        return

if __name__ == "__main__": main()

