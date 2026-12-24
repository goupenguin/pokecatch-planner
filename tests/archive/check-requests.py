"""Validate append-only issue history, independent of game runtime."""
import argparse, re
from pathlib import Path

root = Path(__file__).resolve().parents[2]
def rows(body):
    records = [line.strip() for line in body.splitlines() if re.match(r'^\|\s*[A-Z]', line.strip())]
    for line in records:
        fields = [x.strip() for x in line.split('|')[1:-1]]
        if len(fields)!=3 or not re.fullmatch(r'[A-Z]+[0-9]+(?: / [A-Z]+[0-9]+)*', fields[0]) or not all(fields):
            raise ValueError('反馈缺少编号、状态或证据 '+line)
    return records

def check(new, old=''):
    now, before = rows(new), rows(old)
    if now[:len(before)] != before:
        raise ValueError('历史反馈被删除或覆盖，请保留原行，追加状态')
    latest = {}
    for row in now:
        _, key, state, evidence, _ = [x.strip() for x in row.split('|')]
        latest[key] = (state,evidence)
    required=set('C05 C08 W02 E01 U02 F03 QA01 QA02 M03 UI24 M24 P24 ULOOP01 S24'.split())
    if required-latest.keys():
        raise ValueError('缺少 '+str(required-latest.keys()))
    for key,(state,ev) in latest.items():
        if state in ('处理中','重开'):
            raise ValueError('发布前补充结果或待办原因 '+key)
        if state in ('关闭','已完成') and not re.search('实机通过|用户确认取消',ev):
            raise ValueError('关闭需要实机或取消证据 '+key)
    return latest

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--previous',type=Path)
    a=ap.parse_args()
    body=(root/'REQUESTS.md').read_text(encoding='utf8')
    prior=''
    if a.previous:
        p=a.previous/'REQUESTS.md'
        if p.exists(): prior=p.read_text(encoding='utf8')
        elif '1.6.24' not in (a.previous/'version.json').read_text():
            raise ValueError('找不到上版反馈清单')
    latest=check(body,prior)
    example=rows(body)[0]
    for bad in [body.replace(example,'',1),body.replace(example,example+'改写',1),body+'\n| P24 | 关闭 |   |']:
        try:check(bad,body)
        except ValueError:continue
        raise AssertionError('未拦截登记丢失')
    print('PASS',len(latest),'items', ' '.join(k+'='+v[0] for k,v in latest.items()))
