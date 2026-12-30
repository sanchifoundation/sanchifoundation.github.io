"""Check the built site: python3 scripts/check.py  (run `jekyll build` first)"""
import pathlib, re, sys
from html import unescape
from urllib.parse import unquote, urlsplit

root = pathlib.Path('_site')
bad = []
for f in root.rglob('*.html'):
    text = f.read_text('utf8')
    for link in re.findall(r'(?:href|src)="([^"]+)"', text):
        u = urlsplit(unescape(link))
        if u.scheme or u.netloc or not u.path:
            continue
        t = root / unquote(u.path).lstrip('/') if u.path.startswith('/') else f.parent / unquote(u.path)
        if not (t.is_file() or (t / 'index.html').is_file()):
            bad.append(f'{f.relative_to(root)}: {link}')
    if re.search(r'\{\{|\{%', text):
        bad.append(f'{f.relative_to(root)}: unrendered template')
ids = re.findall(r'^youtube: "?([\w-]+)"?$', '\n'.join(p.read_text('utf8') for p in pathlib.Path('_recordings').iterdir()), re.M)
bad += [f'bad YouTube id: {i}' for i in ids if len(i) != 11]
if len(ids) != len(list(pathlib.Path('_recordings').iterdir())):
    bad.append('a recording has no youtube id')
print(*sorted(set(bad)), sep='\n')
print(len(ids), 'recordings,', len(bad), 'problems')
sys.exit(bool(bad))
