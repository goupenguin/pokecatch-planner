"""Focused cross-feature regression. Does not replace the full release checks."""
import argparse
from pathlib import Path
import subprocess
from concurrent.futures import ThreadPoolExecutor

ROOT = Path(__file__).resolve().parents[1]
GROUPS = {
    "手动选择和实际显示": "goal201 races201 panel201 hud201 yield201 stats92 0413-legend mhud01 mhud29 pages185 pages130 reset160",
    "读档和控制": "core20 restore200 recovery20 save-local20 lifecycle200 background200 background-pause performance-lifecycle 033 034 w7-hud wake-lock",
    "游戏城和省电": "s169 night29 economy110 tail164 casino-focus164 slots164 sync169 slots182 faults164 cycle166 mobile110",
    "首领和地下": "bq35 bq36 bq36-bg ug35 picker161 picker97 raid84 eight ug-dispatch ug-daily-route",
    "挂机与闪光": "loops186 sr34 w31 w31-mobile pilot7 pilot106 pilot108 reset185 mhud30 rare-hunt navigation105 idle164",
    "队伍和图鉴": "team34 fd34 eta33 coverage107 passenger165 passengers163",
}

def run(name):
    file = ROOT / 'src' / ('test-' + name + '.cjs')
    try:
        res = subprocess.run(['node', str(file)], cwd=ROOT, timeout=180,
                             capture_output=True, text=True)
        if res.returncode:
            print('FAIL', name, (res.stdout + res.stderr)[-1800:], flush=True)
            return False
    except (OSError, subprocess.TimeoutExpired) as err:
        print('FAIL', name, err, flush=True)
        return False
    print('PASS', name, flush=True)
    return True

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Use CHROMIUM_PATH for the browser executable.')
    parser.add_argument('--serial', action='store_true')
    args = parser.parse_args()
    cases = ' '.join(GROUPS.values()).split()
    if len(set(cases)) != len(cases) or not cases:
        raise SystemExit('Empty or duplicate case')
    with ThreadPoolExecutor(1 if args.serial else 2) as pool:
        results = list(pool.map(run, cases))
    print(sum(results), '/', len(cases))
    raise SystemExit(0 if all(results) else 1)
