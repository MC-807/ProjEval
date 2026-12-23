"""Pack the offline GitHub Pages entry point without remote resources."""
from pathlib import Path
import re
root=Path(__file__).resolve().parent
site=root/'site'
def read(path):
    return (site/path).read_text(encoding='utf-8').strip()
def script(match):
    name=match[1]
    return '<script>\n'+re.sub(r'</script',lambda m:r'<\/script',read(name),flags=re.I)+'\n</script>'
html=read('index.html').replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css')+'</style>')
html=html.replace('<body>','<body><script id="seedData"></script>')
html=re.sub(r'<script src="([^"]+)"></script>',script,html)
licenses='\n\n'.join(p.read_text(encoding="utf-8") for p in sorted((site/'vendor').glob('*LICENSE*')))
(root/'index.html').write_text(html.replace('</body>','<!--\n'+licenses.replace('--','—')+'\n-->\n</body>'),encoding='utf-8',newline='\n')
