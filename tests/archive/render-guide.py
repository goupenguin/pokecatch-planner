"""Render the two reviewed Markdown files into a local phone guide. No network or third-party modules."""
from pathlib import Path
import html,re,sys
base=Path(__file__).resolve().parents[2]
target=Path(sys.argv[1] if len(sys.argv)>1 else 'PokeCatch-挂机机制与报告解读.html')
escape=html.escape
doc=(base/'AFK-GUIDE.md').read_text(encoding='utf8').splitlines()
ref=(base/'AFK-REFERENCE.md').read_text(encoding='utf8').splitlines()
prefix='https://github.com/goupenguin/pokecatch-planner/blob/main/'
def inline(t):
    t=escape(t)
    def repl(m):
        href=m[2]
        if href=='AFK-GUIDE.md':href='#top'
        elif href=='AFK-REFERENCE.md':href='#lookup'
        elif re.fullmatch(r'[A-Za-z0-9.-]+[.]md',href):href=prefix+href
        elif not href.startswith('https://'):return m[1]
        return f'<a href="{href}" target="_self">{m[1]}</a>'
    t=re.sub(r'\[([^\]]+)\]\(([^)]+)\)',repl,t)
    t=re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',t)
    return re.sub(r'`([^`]+)`',r'<code>\1</code>',t)
out=[];nav=[];tables=0
def emit(lines,data=False):
    global tables
    group='';i=0
    while i<len(lines):
        t=lines[i].strip();i+=1
        if not t:continue
        if t.startswith('## '):
            if group:out.append('</section>')
            group='s'+str(len(nav)+1)
            title=t[3:];nav.append((group,title))
            out.append(f'<section id="{group}"><h2>{inline(title)}</h2>')
        elif t.startswith('### '):out.append('<h3>'+inline(t[4:])+'</h3>')
        elif t.startswith('|'):
            def cells(x):return [y.strip() for y in x.strip().strip('|').split('|')]
            head=cells(t);rows=[];i+=1;tables+=1
            while i<len(lines) and lines[i].startswith('|'):
                row=cells(lines[i]);assert len(row)==len(head)
                rows.append(row);i+=1
            if data and len(rows)>=18:
                hint='输入地图、车头或昼夜' if head[0]=='地图' else '输入属性、车头或昼夜'
                out.append(f'<label class="find">在本表查找<input type="search" placeholder="{hint}" aria-controls="t{tables}"></label><small aria-live="polite">共 {len(rows)} 行</small>')
            out.append(f'<div class="scroll"><table id="t{tables}"><thead><tr>'+''.join('<th>'+inline(x)+'</th>' for x in head)+'</tr></thead><tbody>')
            for r in rows:out.append('<tr>'+''.join('<td data-key="'+escape(k)+'">'+inline(v)+'</td>' for k,v in zip(head,r))+'</tr>')
            out.append('</tbody></table></div>')
        elif t.startswith('- ') or re.match(r'^\d+\. ',t):
            bullet=t.startswith('- ');tag='ul' if bullet else 'ol'
            out.append('<'+tag+'>')
            while True:
                out.append('<li>'+inline(re.sub(r'^(?:-|\d+\.) ','',t))+'</li>')
                if i>=len(lines) or not (lines[i].startswith('- ') if bullet else re.match(r'^\d+\. ',lines[i])):break
                t=lines[i];i+=1
            out.append('</'+tag+'>')
        elif not t.startswith('# '):out.append('<p>'+inline(t)+'</p>')
    if group:out.append('</section>')
emit(doc[4:])
out.append('<h2 id="lookup">数据附录　/　按属性查车头</h2>')
emit(ref[1:],True)
page="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>PokeCatch · 挂机机制与报告解读</title>
<style>
*{box-sizing:border-box}html{scroll-padding-top:72px}body{margin:0;background:#f1f4f3;color:#1e3440;font:16px/1.78 system-ui,sans-serif;overflow-wrap:anywhere}main{max-width:950px;margin:auto;padding:16px 14px 90px}
header,section,details{background:white;border-radius:18px;margin:12px 0 22px;padding:clamp(15px,3.5vw,32px);border:1px solid #dbe5e4}header{background:#123c44;color:#effffa;border:0}header small{color:#a3e3d6}h1{font-size:clamp(23px,5vw,36px);margin:6px 0}h2,h3{line-height:1.45;color:#104e50}h2{font-size:22px;margin:0 0 14px}h3{font-size:18px;margin:24px 0 9px}a,strong{color:#076b64}a{font-weight:600;text-underline-offset:3px}
nav{position:sticky;top:0;z-index:2;display:flex;gap:6px;padding:10px 0;background:#f1f4f3;overflow:auto}nav a{white-space:nowrap;background:#d7e9e5;padding:8px 13px;border-radius:12px;text-decoration:none;font-size:14px}
summary{font-weight:650;cursor:pointer;color:#125f62}details a{display:block;margin-top:8px}p{margin:10px 0}li{margin:8px 0}ul,ol{padding-left:23px}code{font-size:14px}
.scroll{overflow:auto}table{border-collapse:collapse;width:100%;font-size:14px;font-variant-numeric:tabular-nums}tr:nth-child(even){background:#f4f8f7}th,td{text-align:left;padding:10px;border-bottom:1px solid #e3edec;vertical-align:top}th{white-space:nowrap;background:#e5f0ee;color:#115c58}.find{display:block;color:#256963;font-size:14px}.find input{display:block;min-height:44px;font-size:16px;padding:8px;width:100%;border-radius:10px;border:1px solid #9fbeb8;background:#fff}small{color:#4a706f}#lookup{margin:35px 4px 0}
@media(max-width:700px){main{padding:8px 9px 70px}section{padding:16px 14px}h2{font-size:19px}nav a{padding:7px 10px;font-size:13px}table,tbody,tr,td{display:block}thead{display:none}tr{margin:10px 0 14px;border:1px solid #d9e8e5;border-radius:12px;padding:5px 10px}td{display:grid;grid-template-columns:minmax(70px,32%) 1fr;gap:10px;padding:6px 0}td:before{content:attr(data-key);font-weight:600;color:#4c7773}td:last-child{border:0}td:first-child{font-weight:650;color:#075653}}
[hidden]{display:none!important}
@media print{nav,details,.find{display:none}section{border:0;padding:0}tr{break-inside:avoid}}
</style><main id="top"><header><small>POKE’CATCH　 /　 训练家手册</small><h1>挂机机制与报告解读</h1><small>"""+escape(doc[2].replace('**',''))+"""</small><p>先看下一只缺经验还是缺糖，再决定地图。离线阅读，不读取存档。代玩和预读有清档风险。</p></header>
<nav><a href="#toc">目录</a><a href="#s2">选模式</a><a href="#s6">算收益</a><a href="#s8">看奖励</a><a href="#s10">排故障</a><a href="#lookup">查车头</a></nav>
<details id="toc" open><summary>正文与附表</summary>"""+''.join(f'<a href="#{k}">{escape(t)}</a>' for k,t in nav)+"""</details>"""+'\n'.join(out)+"""
<p><a href="#top">返回顶部</a></p></main>
<script>
for(const q of document.querySelectorAll('input'))q.addEventListener('input',()=>{
 const keys=q.value.trim().toLowerCase().split(/\\s+/), table=document.getElementById(q.getAttribute('aria-controls'));
 let n=0;for(const row of table.tBodies[0].rows){const value=Array.from(row.cells,c=>c.textContent).join(' ').toLowerCase();row.hidden=!keys.every(k=>value.includes(k));if(!row.hidden)n++}
 q.parentElement.nextElementSibling.textContent=n?'匹配 '+n+' 行':'没有匹配，可清空后重试';
});
document.querySelector('[href="#toc"]').onclick=()=>document.querySelector('#toc').open=true;
</script></html>"""
for label, number in [('选模式','02'),('算收益','06'),('看奖励','08'),('排故障','10')]:
    key=next(k for k,title in nav if title.startswith(number+'　'))
    page=re.sub(r'href="#s[0-9]+">'+label, f'href="#{key}">'+label, page)
target.write_text(page,encoding='utf8',newline='\n')
print(target,len(nav),'sections',tables,'tables')
