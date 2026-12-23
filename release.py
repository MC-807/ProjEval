"""Package an immutable local tag, without pushing or publishing."""
from pathlib import Path
from subprocess import check_output
import sys,re,zipfile,io
root=Path(__file__).resolve().parent
tag=sys.argv[1] if len(sys.argv)>1 else ''
if not re.fullmatch(r'v\d+\.\d+\.\d+',tag):
    raise SystemExit('例如 python release.py v0.1.0')
out=root.parent/'ProjEval发布'/tag
out.mkdir(parents=True,exist_ok=True)
archive=check_output(['git','archive','--format=zip','refs/tags/'+tag],cwd=root)
with zipfile.ZipFile(io.BytesIO(archive)) as z:
    assert z.testzip() is None
    page=z.read('index.html')
    log=z.read('CHANGELOG.md').decode('utf-8')
    latest=re.search(r'^## (v\d+\.\d+\.\d+)\s*$',log,re.M)
    if not latest or latest[1]!=tag:
        raise SystemExit('标签与 CHANGELOG.md 最新版本不一致，请先填写本次更新。')
    if 'site/updates.js' in z.namelist() or tuple(map(int,tag[1:].split('.'))) >= (0,4,1):
        from build import updates_script
        if updates_script(log).strip().encode('utf-8') not in page:
            raise SystemExit('网页更新记录与 CHANGELOG.md 不一致，请重新运行 python build.py。')
    elif tag.encode() not in page:
        raise SystemExit('旧版首页缺少当前标签。')
    for name,data in [('index.html',page),('ProjEval-'+tag+'.zip',archive),('CHANGELOG.md',z.read('CHANGELOG.md'))]:
        dest=out/name
        if dest.exists() and dest.read_bytes()!=data:
            raise SystemExit('已有不同内容的发布包，请使用新版本号。')
        dest.write_bytes(data)
print(out)
