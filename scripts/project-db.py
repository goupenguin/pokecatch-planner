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

METADATA_COLUMNS = {
    "owner": "TEXT NOT NULL DEFAULT 'unassigned'",
    "module": "TEXT NOT NULL DEFAULT 'unclassified'",
    "acceptance_command": "TEXT NOT NULL DEFAULT '未建立'",
    "evidence_path": "TEXT NOT NULL DEFAULT '未建立'",
    "untested": "TEXT NOT NULL DEFAULT '未登记'",
    "source_path": "TEXT",
    "source_line": "INTEGER",
    "source_quality": "TEXT NOT NULL DEFAULT 'unreviewed'",
}

SOURCE_SCHEMA = """
CREATE TABLE IF NOT EXISTS requirement_sources (
  requirement_id TEXT NOT NULL REFERENCES requirements(id),
  source_path TEXT NOT NULL,
  source_line INTEGER NOT NULL,
  raw_line TEXT NOT NULL,
  quality TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(requirement_id, source_path, source_line)
);
"""

# Five rows at the top of the historical ledger were exported with literal
# question marks. Keep their raw lines in requirement_sources, but use the
# matching QA notes as the readable, reviewable requirement text.
REPAIR_OVERRIDES = {
    "UG-BATCH-NEUTRAL-20270102": {
        "title": "地下批处理中性点击不应误取消",
        "priority": "P0",
        "acceptance": "自动批处理持有原生选择器时，中性点击和修饰键不接管或关闭选择器，Stop/Escape 才能取消。",
        "command": "node tests/vx617-joint-watchdog.test.cjs",
        "evidence": "QA-UG-FRIEND-FALLBACK.md",
        "untested": "Playwright UI、真实账号、实体安卓和真实好友数据待测",
    },
    "UG-FRIEND-FALLBACK-20270102": {
        "title": "好友读取失败时保留自有队伍派出",
        "priority": "P0",
        "acceptance": "好友桥拒绝或超时后显示重试状态，已核实的自有队伍仍可继续准备和派出。",
        "command": "node tests/ug-friend-fallback.test.cjs",
        "evidence": "QA-UG-FRIEND-FALLBACK.md",
        "untested": "Playwright UI、真实账号、实体安卓和真实云端好友数据待测",
    },
    "UG-REPLAN-MANUAL-20270102": {
        "title": "手动移除未出发成员后重新比较空位",
        "priority": "P0",
        "acceptance": "手动移除未出发成员后重新计算全部剩余空位，不能静默从四队变成三队。",
        "command": "node tests/ug-pending-replan.test.cjs",
        "evidence": "QA-UG-FRIEND-FALLBACK.md",
        "untested": "Playwright 手动移除场景、真实账号和实体安卓待测",
    },
    "UG-XP-THRESHOLD-20270102": {
        "title": "地下固定路线严格 XP 回执",
        "priority": "P1",
        "acceptance": "参与固定回放的成员必须匹配 UID、等级、种族、阶位、异色和精确 XP；XP 安全区间只用于诊断展示，缺少完整证明时失效并重算。",
        "command": "node tests/ug-xp-threshold-20270102.test.cjs; node tests/plan646-ug-reuse.test.cjs; node tests/plan665-ug-comparison.test.cjs; node tests/plan673-ug-index.test.cjs",
        "evidence": "QA-UG-XP-THRESHOLD-20270102.md",
        "untested": "真实存档、实体 Android、Playwright UI、线上回执、耗电和正式签名待测",
    },
    "PUSH-BATCH-FRAME-20270102": {
        "title": "推币批处理帧时间基线",
        "priority": "P1",
        "acceptance": "记录 1、10、100 和长批次投币的帧时间、长任务、回执正确性，缺少 Playwright 时不得宣称帧性能通过。",
        "command": "node tests/aim510.test.cjs; node tests/edge497.test.cjs; node tests/vx582-push-smart.test.cjs",
        "evidence": "QA-PUSH-BATCH-FRAME.md",
        "untested": "tests/push510.bench.cjs 因缺少 Playwright 未运行，真实帧时间和长任务仍待测",
    },
}

def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")

def connect():
    DB.parent.mkdir(parents=True, exist_ok=True)
    c = sqlite3.connect(DB)
    c.executescript(SCHEMA)
    columns = {row[1] for row in c.execute("PRAGMA table_info(requirements)")}
    for name, ddl in METADATA_COLUMNS.items():
        if name not in columns:
            c.execute(f"ALTER TABLE requirements ADD COLUMN {name} {ddl}")
    c.executescript(SOURCE_SCHEMA)
    c.commit()
    return c

def add_requirement(c, ident, title, priority, acceptance, status="open"):
    t = now()
    c.execute(
        """INSERT INTO requirements (id,title,priority,acceptance,status,created_at,updated_at)
           VALUES (?,?,?,?,?,?,?)
           ON CONFLICT(id) DO UPDATE SET title=excluded.title,priority=excluded.priority,
           acceptance=excluded.acceptance,status=excluded.status,updated_at=excluded.updated_at""",
        (ident,title,priority,acceptance,status,t,t),
    )
    c.execute("INSERT INTO requirement_history(requirement_id,status,note,at) VALUES (?,?,?,?)", (ident,status,"upsert",t))

def infer_module(ident):
    head = ident.split("-", 1)[0].upper()
    if head in {"DB", "ARCH", "DEV", "PROJECT", "REBUILD", "MAIN"}:
        return "governance"
    if head in {"UG", "UGFIX", "UNDERGROUND"} or ident.startswith("UG"):
        return "underground"
    if head in {"REL", "BUILD"}:
        return "release"
    if head in {"PERF", "PUSH", "SOAK", "IDLE", "SIZE"}:
        return "performance"
    if head in {"UI", "UX", "HUD", "NAV", "GRID", "PANEL", "DEX"}:
        return "ui"
    if head in {"PEN", "EGG", "NURSERY"}:
        return "nursery"
    if head in {"BOSS", "ARC", "PAD", "ELITE", "TOWER", "FIGHT"}:
        return "combat"
    if head in {"SAFE", "SYNC", "SAVE", "FIX", "CTRL"}:
        return "reliability"
    if head in {"SHOP", "TRADE", "FEED", "BAG", "GAIN"}:
        return "economy"
    return "unclassified"

def evidence_from_text(text):
    found = re.findall(r"(?:QA[-_][A-Z0-9-]+\.md|QA-[A-Z0-9-]+)", text or "")
    return found[0] if found else "未建立"

def title_from_rest(rest):
    value = re.sub(r"^\s*P[0-3]\s*(?:[｜|·?:]\s*)?", "", rest or "").strip()
    value = value.split("。", 1)[0].split(".", 1)[0].strip()
    return value[:180] or "未命名需求"

def source_quality(line):
    if "\ufffd" in line or "?" in line:
        return "corrupt"
    return "imported"

def parse_request_lines(text):
    """Return stable IDs with their original line and conservative metadata."""
    sep = r"[\uFF5C|\u00B7:?]"
    leading = re.compile(
        rf"^\s*((?:[A-Z][A-Z0-9-]{{2,}})(?:\s*/\s*[A-Z][A-Z0-9-]{{2,}})*)"
        rf"\s*(?:{sep}|\s+-\s+|\?)\s*(.*)$"
    )
    out = {}
    for line_no, line in enumerate(text.splitlines(), 1):
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        match = leading.match(line)
        if not match:
            continue
        ids = [part.strip() for part in match.group(1).split("/") if part.strip() and not part.strip().startswith("QA")]
        rest = match.group(2).strip()
        priority_match = re.match(r"^(P[0-3])\s*(?:[\uFF5C|\u00B7?:]|\?)?\s*(.*)$", rest)
        priority = priority_match.group(1) if priority_match else "P3"
        body = priority_match.group(2) if priority_match else rest
        for ident in ids:
            out[ident] = {
                "title": title_from_rest(body),
                "priority": priority,
                "acceptance": line.strip(),
                "line": line_no,
                "raw": line,
                "quality": source_quality(line),
                "evidence": evidence_from_text(line),
            }
    return out

def record_metadata(c, ident, *, owner="main-control", module=None, command=None,
                    evidence=None, untested=None, source_path=None, source_line=None,
                    quality=None, raw_line=None):
    row = c.execute(
        "SELECT acceptance,status,owner,module,acceptance_command,evidence_path,untested,source_path,source_line,source_quality FROM requirements WHERE id=?",
        (ident,),
    ).fetchone()
    if not row:
        return
    acceptance, status, old_owner, old_module, old_command, old_evidence, old_untested, old_source, old_line, old_quality = row
    latest_command = c.execute(
        "SELECT command FROM test_evidence WHERE requirement_id=? ORDER BY recorded_at DESC LIMIT 1",
        (ident,),
    ).fetchone()
    latest_evidence = c.execute(
        "SELECT evidence_path FROM test_evidence WHERE requirement_id=? AND evidence_path IS NOT NULL ORDER BY recorded_at DESC LIMIT 1",
        (ident,),
    ).fetchone()
    command = command or (latest_command[0] if latest_command else None) or old_command or "未建立（待补验收命令）"
    evidence = evidence or evidence_from_text(acceptance)
    if evidence == "未建立" and latest_evidence:
        evidence = latest_evidence[0]
    if evidence == "未建立" and old_evidence and old_evidence != "未建立":
        evidence = old_evidence
    if evidence == "未建立" and status in {"verified", "closed"}:
        evidence = "未建立（状态需复核）"
    untested = untested or (old_untested if old_untested and old_untested != "未登记" else ("按需求原文和证据文件逐项登记" if status in {"verified", "closed"} else "待补充真实页面、设备或外部回读范围"))
    module = module or (old_module if old_module and old_module != "unclassified" else infer_module(ident))
    source_path = source_path or old_source or "generated:project-db"
    source_line = old_line if source_line is None and old_line is not None else (0 if source_line is None else source_line)
    quality = quality or (old_quality if old_quality and old_quality != "unreviewed" else ("maintained" if status not in {"imported"} else "unreviewed"))
    c.execute(
        """UPDATE requirements
           SET owner=?, module=?, acceptance_command=?, evidence_path=?, untested=?,
               source_path=?, source_line=?, source_quality=? WHERE id=?""",
        (owner, module, command, evidence, untested, source_path, source_line, quality, ident),
    )
    if raw_line is not None:
        now_value = now()
        c.execute(
            """INSERT OR REPLACE INTO requirement_sources
               (requirement_id,source_path,source_line,raw_line,quality,recorded_at)
               VALUES (?,?,?,?,?,?)""",
            (ident, source_path, source_line, raw_line, quality, now_value),
        )

def locate_source_line(ident, text):
    pattern = re.compile(rf"(?<![A-Z0-9-]){re.escape(ident)}(?![A-Z0-9-])")
    for line_no, line in enumerate(text.splitlines(), 1):
        if pattern.search(line):
            return line_no, line
    return None, None

def strict_audit(c):
    required = ["owner", "module", "acceptance_command", "evidence_path", "untested", "source_path", "source_line"]
    cols = {row[1] for row in c.execute("PRAGMA table_info(requirements)")}
    failures = [f"requirements missing column {name}" for name in required if name not in cols]
    if not failures:
        rows = c.execute("SELECT id,owner,module,acceptance,acceptance_command,evidence_path,untested,source_path,source_line FROM requirements").fetchall()
        for ident, owner, module, acceptance, command, evidence, untested, source_path, source_line in rows:
            values = (owner, module, acceptance, command, evidence, untested, source_path)
            if any(not str(value or "").strip() for value in values) or source_line is None:
                failures.append(f"{ident}: incomplete requirement metadata")
    return failures

def main():
    p=argparse.ArgumentParser()
    p.add_argument("command", choices=["init","seed","list","requirement","task","decision","evidence","release","audit","import-requests"])
    p.add_argument("args", nargs="*")
    p.add_argument("--strict", action="store_true")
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
        parsed = parse_request_lines(text)
        c.execute("DELETE FROM requirements WHERE status='imported' AND id LIKE 'QA%'")
        imported = 0
        for ident, item in parsed.items():
            if ident in REPAIR_OVERRIDES:
                item = {**item, **REPAIR_OVERRIDES[ident], "quality": "repaired"}
            title, priority, acceptance, line_no = item["title"], item["priority"], item["acceptance"], item["line"]
            row = c.execute("SELECT status,title FROM requirements WHERE id=?", (ident,)).fetchone()
            status = row[0] if row else "imported"
            add_requirement(c, ident, title, priority, acceptance, status)
            record_metadata(
                c, ident, module=infer_module(ident), command=item.get("command"),
                evidence=item["evidence"], untested=item.get("untested"),
                source_path="REQUESTS.md", source_line=line_no,
                quality=item["quality"], raw_line=item["raw"],
            )
            imported += 1
        # Existing seeded rows may not have a REQUESTS.md line. Keep their
        # source explicit instead of inventing a chat-only origin.
        for (ident,) in c.execute("SELECT id FROM requirements WHERE source_path IS NULL OR source_line IS NULL").fetchall():
            line_no, line = locate_source_line(ident, text)
            record_metadata(
                c, ident, source_path="REQUESTS.md" if line_no else "generated:project-db",
                source_line=line_no if line_no else 0, raw_line=line,
                quality="located" if line_no else "synthetic",
            )
        c.commit(); print(f"imported\t{imported}"); return
    if ns.command == "list":
        for row in c.execute("SELECT id,priority,status,title FROM requirements ORDER BY priority,id"): print("\t".join(map(str,row)))
        return
    if ns.command == "requirement":
        if len(ns.args)<4: raise SystemExit("requirement ID TITLE PRIORITY ACCEPTANCE [STATUS]")
        add_requirement(c,*ns.args[:4],*(ns.args[4:5] or ["open"])); record_metadata(c, ns.args[0]); c.commit(); print(ns.args[0]); return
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
        evidence_path = ns.args[4] if len(ns.args)>4 else None
        c.execute("INSERT OR REPLACE INTO test_evidence VALUES (?,?,?,?,?,?)",(ns.args[0],ns.args[1],ns.args[2],ns.args[3],evidence_path,now()))
        record_metadata(c, ns.args[1], command=ns.args[2], evidence=evidence_path)
        c.commit(); print(ns.args[0]); return
    if ns.command == "release":
        if len(ns.args)<3: raise SystemExit("release ID VERSION COMMIT [STATUS] [PATH]")
        c.execute("INSERT OR REPLACE INTO releases VALUES (?,?,?,?,?,?)",(ns.args[0],ns.args[1],ns.args[2],ns.args[3] if len(ns.args)>3 else "candidate",ns.args[4] if len(ns.args)>4 else None,now())); c.commit(); print(ns.args[0]); return
    if ns.command == "audit":
        for table in ("requirements","tasks","decisions","test_evidence","releases"):
            print(f"{table}\t{c.execute('SELECT count(*) FROM '+table).fetchone()[0]}")
        print("open_requirements")
        for row in c.execute("SELECT id,priority,title FROM requirements WHERE status NOT IN ('verified','closed') ORDER BY priority,id"):
            print("\t".join(row))
        if ns.strict:
            failures = strict_audit(c)
            print(f"strict\t{'pass' if not failures else 'fail'}")
            for failure in failures:
                print(f"FAIL\t{failure}")
            if failures:
                raise SystemExit(1)
        return

if __name__ == "__main__": main()

