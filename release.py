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
    assert tag.encode() in page
    for name,data in [('index.html',page),('ProjEval-'+tag+'.zip',archive),('CHANGELOG.md',z.read('CHANGELOG.md'))]:
        dest=out/name
        if dest.exists() and dest.read_bytes()!=data:
            raise SystemExit('已有不同内容的发布包，请使用新版本号。')
        dest.write_bytes(data)
print(out)
