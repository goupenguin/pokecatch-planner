"""Run all local suites, including both story shards. No publish or test exclusions."""
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parent.parent
cases = sorted((root / "src").glob("test-*.cjs"))
cache = Path(tempfile.mkdtemp(prefix="planner-core20-"))
print("Test logs", cache, flush=True)
failed = []
if "CHROMIUM_PATH" not in os.environ and shutil.which("chromium"):
    os.environ["CHROMIUM_PATH"] = shutil.which("chromium")

for case in cases:
    cwd = case.parent if case.name in (
        "test-wave10-raid-short.cjs", "test-wave10-story.cjs",
        "test-wave7-background-queue.cjs", "test-wave9-raid-cycle.cjs"
    ) else root
    parts = [["0", "2"], ["1", "2"]] if case.name == "test-story-all.cjs" else [[]]
    passed = True
    with (cache / (case.stem + ".log")).open("wb") as log:
        for part in parts:
            try:
                result = subprocess.run(["node", str(case), *part], cwd=cwd,
                    stdout=log, stderr=subprocess.STDOUT, timeout=420 if part else 180)
                if result.returncode:
                    passed = False
            except subprocess.TimeoutExpired:
                log.write(b"TIMEOUT\n")
                passed = False
    print("PASS" if passed else "FAIL", case.name, flush=True)
    if not passed:
        failed.append(case.name)
print(len(cases), "suites,", len(failed), "failed")
sys.exit(1 if failed or not cases else 0)
