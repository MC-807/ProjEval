"""Pack the offline GitHub Pages entry point without remote resources."""
from pathlib import Path
import re,json
root=Path(__file__).resolve().parent
site=root/'site'
def read(path):
    return (site/path).read_text(encoding='utf-8').strip()
def script(match):
    name=match[1]
    return '<script>\n'+re.sub(r'</script',lambda m:r'<\/script',read(name),flags=re.I)+'\n</script>'
def updates_script(changelog):
    """Use the first bullet as the short home-page announcement."""
    releases=[]
    for part in re.split(r'^## ',changelog,flags=re.M)[1:]:
        version,_,body=part.partition('\n')
        version=version.strip()
        if not re.fullmatch(r'v\d+\.\d+\.\d+',version):
            raise ValueError('版本标题需使用 ## v主版本.次版本.修订号')
        notes=[s[2:].strip() for s in body.splitlines() if s.startswith('- ') and s[2:].strip()]
        if not notes:
            raise ValueError(version+' 缺少更新说明')
        if releases and tuple(map(int,version[1:].split('.'))) >= tuple(map(int,releases[-1]['version'][1:].split('.'))):
            raise ValueError('版本号须从新到旧排列且不能重复')
        releases.append(dict(version=version,notes=notes))
    if not releases:
        raise ValueError('请在 CHANGELOG.md 填写本次更新')
    return '// Generated from CHANGELOG.md by build.py\nconst releases='+json.dumps(releases,ensure_ascii=False).replace('<',r'\u003c')+';\n'

if __name__=='__main__':
    notes=updates_script((root/'CHANGELOG.md').read_text(encoding='utf-8'))
    (site/'updates.js').write_text(notes,encoding='utf-8',newline='\n')
    html=read('index.html').replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css')+'</style>')
    html=html.replace('<body>','<body><script id="seedData"></script>')
    html=re.sub(r'<script src="([^"]+)"></script>',script,html)
    licenses='\n\n'.join(p.read_text(encoding="utf-8") for p in sorted((site/'vendor').glob('*LICENSE*')))
    (root/'index.html').write_text(html.replace('</body>','<!--\n'+licenses.replace('--','—')+'\n-->\n</body>'),encoding='utf-8',newline='\n')
