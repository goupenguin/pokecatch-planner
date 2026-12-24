"""Run from the checkout with python -B tests/ledger445.py."""
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import knowledge as k


def check():
    tracked = set(k.git("ls-files", "-z").split("\0"))
    docs, files = k.ledger_files(tracked)
    rows = k.ledger(docs, files)
    requests = docs["REQUESTS.md"].splitlines()
    baseline = docs["QA-UX440-status.md"].splitlines()
    for number in range(1, 90):
        key = f"{number:02d}"
        text = k.ticket(rows, key)
        original, = [(i, line) for i, line in enumerate(requests, 1) if line.startswith(f"- **{key}**")]
        qa, = [(i, line) for i, line in enumerate(baseline, 1) if line.startswith(f"|{key}|")]
        assert f"REQUESTS.md:{original[0]} " in text and original[1] in text, (key, text)
        assert f"QA-UX440-status.md:{qa[0]} " in text and qa[1].split("|")[-2] in text, key
    assert "7.87 秒" not in k.ticket(rows, "87")
    for key in ("49", "57"):  # 48–51 and 55–59
        assert any("QA-4.0.41.md" in line for _, line in rows[key]["版本"])
    assert all("CF415" not in line for line in rows["88"]["模块"])
    if "QA-VX444-status.md" in docs:
        assert all(len(row["分组核对"]) == 1 for row in rows.values())
    print(k.coverage(rows))
    return docs, files


def cases():
    docs = {"REQUESTS.md": """**4.0.9 · OLD · 09、87** [QA](QA-4.0.9.md)
**4.0.10 · NEW · 08–10** 7.87 秒 [QA](QA-4.0.10.md)
**4.0.11 · BAD · 09**  结果待验
## 2026 年 12 月 23 日开发清单
- **09**　核对预测
- **87**　工程资料
- **87**　错误重复
## 版本和测试记录
- **09**　不在清单内
""", "QA-VX444-status.md": """# 89 项清单增量核对 · 截至 4.0.42
|编号|已能核对|仍缺什么|
|---|---|---|
|09、83、85|已有测试|缺现场证据|
## 可并行的小任务
|09、85|待开发|计划不能算证据|
"""}
    files = set(docs) | {"QA-4.0.9.md", "QA-4.0.10.md"}
    rows = k.ledger(docs, files)
    text = k.ticket(rows, "09")
    assert "QA-4.0.10.md" in text and "QA-4.0.11.md" not in text, text
    assert "缺现场证据" in text and "09、83、85" in text and "计划不能算证据" not in text
    assert "缺" in text and "不在清单内" not in text
    assert "重复" in k.ticket(rows, "87") and "重复" in k.coverage(rows)
    assert "缺" in k.ticket(rows, "01") and "已验" not in k.ticket(rows, "01")
    assert "QA-4.0.10.md" not in k.ticket(rows, "87")
    assert "QA-4.0.9.md" in k.ticket(k.ledger(docs, files - {"QA-4.0.10.md"}), "09")
    docs["QA-VX445-status.md"] = "|编号|已能核对|仍缺什么|\n|09|新记录|未验|\n"
    rows = k.ledger(docs, files)
    assert "新记录" in k.ticket(rows, "09") and "缺现场证据" in k.ticket(rows, "83")


def cli():
    def run(*args):
        return subprocess.check_output([sys.executable, "-B", "scripts/knowledge.py", *args],
                                       cwd=k.ROOT, encoding="utf-8")
    found = run("9", "09", "87", "--coverage")
    assert found.count("- **09**") == 1 and "- **87**" in found and "需求 89/89" in found
    assert "- **87**" in run("87", "--kind", "需求")
    assert "QA-UX440-status.md" in run("87", "--kind", "验收")
    assert "模块入口" in run("DEV440")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    check()
    cases()
    cli()
    print("PASS 01–89")
