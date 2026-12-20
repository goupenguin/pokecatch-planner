"""Check the synchronized code, version metadata and packaged bytes. Never publish."""
from pathlib import Path
import hashlib, json, subprocess, sys, tempfile, zipfile

root = Path(__file__).resolve().parents[1]
if '--baseline' in sys.argv:
    subprocess.run([sys.executable, str(root/'src/check-sides.py')], check=True)
def read(name):
    return json.loads((root/name).read_text(encoding='utf-8'))
def verify(condition, message):
    if not condition:
        raise ValueError(message)

chrome = read('version.json')
version = chrome['version']
for f in ('chrome/manifest.json','src/manifest.json','firefox/manifest.json','firefox-version.json'):
    verify(read(f)['version'] == version, f)
# Carry open items across releases even when another feature ships first.
handover=(root/'HANDOVER.md').read_text(encoding='utf-8')
verify('## 当前交接 · '+version+'\n' in handover,'Refresh outstanding items in HANDOVER.md')
verify('QA-'+version+'.md' in (root/'REQUIREMENTS.md').read_text(encoding='utf-8') and
       (root/('QA-'+version+'.md')).is_file(),'Record release acceptance and outstanding checks')
for issue in ['C05','C08','W02','M03','U02','E01','F03','QA01']:
    verify(any(row.startswith('| '+issue+' ') and row.count('|')>=4 and row.split('|')[2].strip() and row.split('|')[3].strip()
               for row in handover.splitlines()),'Keep a status and evidence for '+issue)
requests_cmd=[sys.executable,str(root/'src/check-requests.py')]
if '--baseline' in sys.argv:
    baseline=Path(sys.argv[sys.argv.index('--baseline')+1]).resolve().parent
    if (baseline/'version.json').exists():
        requests_cmd.extend(['--previous',str(baseline)])
subprocess.run(requests_cmd,check=True)
verify((root/'chrome/data/ug-ult.json').read_bytes()==(root/'src/data/ug-ult.json').read_bytes(),'Underground table mismatch')
updates = read('updates.json')['addons']['{b527ddfa-b202-4855-9cf2-3094e3c1ab10}']['updates']
ff = [item for item in updates if item['version']==version]
verify(len(ff)==1,'Firefox update manifest')
names = set()
for archive, folder, url, digest in (
    ('pcplanner-chrome.zip','chrome',chrome['zip'],chrome['sha256']),
    ('pcplanner-firefox-android-nightly.xpi','firefox',ff[0]['update_link'],ff[0]['update_hash'].removeprefix('sha256:'))):
    verify(url.endswith('/'+archive), archive+' update URL')
    verify(hashlib.sha256((root/archive).read_bytes()).hexdigest()==digest, archive+' digest')
    with zipfile.ZipFile(root/archive) as z:
        verify(z.testzip() is None and len(set(z.namelist()))==len(z.namelist()),archive+' integrity')
        files = {n for n in z.namelist() if not n.endswith('/')}
        if names:
            verify(names==files,'Different file lists')
        names = files
        for n in files:
            src = root/(folder if n=='manifest.json' else 'chrome')/n
            verify(z.read(n)==src.read_bytes(), archive+' '+n)
    print('PASS',archive,version,len(names),digest)
for f in (root/'chrome').glob('*.js'):
    verify(f.name in names,'Missing script '+f.name)
    subprocess.run(['node','--check',str(f)],check=True)
for f in ('app.js','core.js','calc.js','cf.js','cache.js','bg.js','game.js','compute.js','pichu.js','worker.js',
          'farm150.js','tower-engine.js','view140.js','training140.js','tower.js','bloc.js','evtworker.js','style.css','planner.html','decisions.js','strategy.js','save-worker.js','hud-perf.js','giant-engine.js','vault.js','drive.js','drive-auto.js','recovery.js','backup.html','wake-lock.js'):
    verify((root/'src'/f).read_bytes()==(root/'chrome'/f).read_bytes(),'Source mismatch '+f)
print('PASS synchronized sources and syntax')
# Gate documentation at release time only. No additional planner or game timers.
guide = (root/'AFK-GUIDE.md').read_text(encoding='utf-8')
verify(any(line.startswith('规划器 '+version+' · 游戏核对至 ') for line in guide.splitlines()[:4]),'Update AFK-GUIDE.md header')
verify(('\n### '+version+' · ') in guide, 'Add a reviewed AFK-GUIDE.md release entry')
verify(('已核对的 Chrome 包 SHA-256 为 `'+chrome['sha256']+'`') in guide,'Review AFK-GUIDE.md for this exact package')
verify('AFK-REFERENCE.md' in guide and 'AFK-GUIDE.md' in (root/'README.md').read_text(encoding='utf-8'),'Missing guide link')
subprocess.run(['node',str(root/'src'/'guide-data.cjs')],cwd=root,check=True,timeout=60)
with tempfile.TemporaryDirectory() as folder:
    subprocess.run([sys.executable,str(root/'src'/'render-guide.py'),str(Path(folder)/'guide.html')],cwd=root,check=True,timeout=30)
print('PASS AFK guide and reference for',version)

if '--tests' in sys.argv or '--firefox' in sys.argv:
    # Run the built extension in its own context. A page shim misses Firefox Xray errors.
    subprocess.run(['node',str(root/'src/verify-firefox201.cjs')],cwd=root,check=True,timeout=150)
    for scenario in ('duplicate','dispatch','interrupt','mixed216'):
        subprocess.run(['node',str(root/'src/verify-ug204.cjs'),scenario],cwd=root,check=True,timeout=150)
    print('PASS underground picker, twelve saved members, offline dispatch receipts and shiny interruption')
    print('PASS installed XPI in desktop Firefox with an offline fixture')

if '--tests' in sys.argv:
    # Parallelism is opt-in. Always isolate the timed phone workload.
    import concurrent.futures, os
    jobs=int(sys.argv[sys.argv.index('--jobs')+1]) if '--jobs' in sys.argv else 1
    verify(jobs>0,'--jobs must be positive')
    # Older browser and slot scenarios also live outside src. Keep their
    # own launchers, assertion precision, fixture paths and failure status.
    scripts=root/'scripts'
    cases=sorted((root/'src').glob('test-*.cjs'))+sorted(scripts.glob('test-*.cjs'))+sorted(root.glob('test-*.cjs'))
    verify({'test-full225.cjs','test-quick225.cjs','test-reinvest229.cjs','test-sequence.cjs'}<=
           {f.name for f in cases if f.parent==root},'Missing casino tests at repository root')
    extras={'boss-picker','cockpit','daily73','instruments','layout','raid8','story-switch','story','vault'}
    legacy={'detail','market72','mini','pair81','queue','seven','trade-layout','ug-batch'}
    verify({f.stem[5:] for f in scripts.glob('test-*.py')}==extras|legacy,'Check scripts/ test inventory')
    verify({'test-switch215.cjs','test-slots216.cjs','test-slots217.cjs'}<={f.name for f in cases if f.parent==scripts},'Missing script tests')
    phone=root/'src/test-phone-064.cjs'
    native={f'test-{name}216.cjs' for name in ('day','map','map-reset','night','finder','dex','world','reminders','reload','ug-night','ug-picker','quick','schedule','training','balance-hud','swap','swap-multi','view','swap-reload','tower','tower-pair','events','book','collection','battle','story-fill','options','casino','gaps','carry','raise','batch-bloc','end','fold','improve','raid-list','league-fill','shortcuts','guides','hatch')}
    verify(native.issubset({f.name for f in cases}),'Missing native browser scenario')
    tasks=[]
    paired={'test-bloc-search219.cjs','test-perf105.cjs','test-perf213-score.cjs','test-perf219-cold-score.cjs'}
    prior=str(Path(sys.argv[sys.argv.index('--baseline')+1]).resolve()) if '--baseline' in sys.argv else None
    for f in cases:
        if f==phone:
            continue
        count=5 if f.stem in ('test-wave4-theory-all','test-wave4-theory-pages','test-wave4-theory-pages-actual') else 2 if f.name=='test-story-all.cjs' else 1
        for i in range(count):
            args=[str(i),str(count)] if count>1 else []
            if prior and f.name in paired:
                args=[prior]
            tasks.append((f,args))
    def run(task):
        f,args=task
        here=f.parent if f.name in ('test-wave10-raid-short.cjs','test-wave10-story.cjs','test-wave7-background-queue.cjs','test-wave9-raid-cycle.cjs') else root
        env=os.environ.copy()
        env["PCP_TEST_PYTHON"]=sys.executable
        source=f.read_text(encoding='utf-8')
        if 'firefox:chromium' in source or 'firefox.launch' in source:
            env.pop('CHROMIUM_PATH',None)
        browsers=('chromium','firefox') if f.name in native or 'native-fixture216.cjs' in source else (None,)
        for browser in browsers:
            if browser:
                env['PCP_NATIVE_BROWSER']=browser
            subprocess.run(['node',str(f),*args],cwd=here,env=env,check=True,timeout=420 if f.name=='test-story-all.cjs' else 180)
            print('PASS case',f.name,*args,browser or '',flush=True)
        return len(browsers)
    if jobs>1:
        tasks.sort(key=lambda t:0 if t[0].name in ('test-story-all.cjs','test-legend82.cjs') else 1)
    with concurrent.futures.ThreadPoolExecutor(max_workers=jobs) as pool:
        total=sum(pool.map(run,tasks))
    for name in sorted(extras):
        subprocess.run([sys.executable,'-u',str(scripts/f'test-{name}.py')],cwd=root,check=True,
                       env=dict(os.environ,PYTHONDONTWRITEBYTECODE='1'))
        print('PASS script',name,flush=True)
    for browser in ('chromium','firefox'):
        subprocess.run([sys.executable,str(root/'scripts/verify-legacy216.py')],cwd=root,check=True,
                       env=dict(os.environ,PCP_LEGACY_BROWSER=browser))
    total+=run((phone,[]))
    print('PASS',len(cases),'Node suites',total,'runs +',len(extras),'Python scenarios + legacy 8 × 2 browsers',flush=True)

# Pass the prior release's extracted Chrome directory for a release comparison.
if '--baseline' in sys.argv:
    old = Path(sys.argv[sys.argv.index('--baseline') + 1]).resolve()
    previous = json.loads((old/'manifest.json').read_text(encoding='utf-8'))['version']
    verify(tuple(map(int,previous.split('.'))) < tuple(map(int,version.split('.'))), 'Need the previous release as baseline')
    print('Performance comparison', previous, 'to', version, flush=True)
    failed=[]
    for bench in ['benchmark-pilot162.cjs','benchmark-views162.cjs']:
        if subprocess.run(['node',str(root/'src'/bench),'chrome',str(old),'--gate'],cwd=root,timeout=240).returncode:
            failed.append(bench)
    verify(not failed,'Performance gates failed '+str(failed))
    print('PASS release performance checks')
