"""Keep canonical, indexable GitHub Pages URLs and verified explicit dates."""
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from xml.sax.saxutils import escape
import subprocess
import xml.etree.ElementTree as ET

BASE = 'https://gyesanbang.com/'
NS = 'http://www.sitemaps.org/schemas/sitemap/0.9'

def git(*args):
    return subprocess.check_output(['git', *args], text=True).strip()

def valid_date(value):
    if not value:
        return None
    try:
        return date.fromisoformat(value).isoformat() if len(value)==10 else None
    except ValueError:
        return None

class Meta(HTMLParser):
    def __init__(self):
        super().__init__()
        self.skip = False
        self.canonical = None
        self.modified = None
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'meta' and (a.get('name') or '').lower() in ('robots', 'googlebot'):
            self.skip |= 'noindex' in (a.get('content') or '').lower()
        if tag == 'link' and 'canonical' in (a.get('rel') or '').lower().split():
            self.canonical = a.get('href')
        if tag == 'meta' and a.get('property') == 'article:modified_time':
            self.modified = valid_date(a.get('content'))

def main():
    p = Path('sitemap.xml')
    old = {}
    for e in ET.parse(p).getroot():
        loc = e.find('{*}loc')
        last = e.find('{*}lastmod')
        if loc is not None and loc.text not in old:
            old[loc.text] = valid_date(last.text if last is not None else None)
    current = {}
    for name in git('ls-files').splitlines():
        if not (name == 'index.html' or name.endswith('/index.html')) or any(x.startswith(('.', '_')) for x in name.split('/')):
            continue
        url = BASE + name[:-len('index.html')]
        m = Meta()
        m.feed(Path(name).read_text(encoding='utf-8'))
        if m.skip or m.canonical != url:
            continue
        # Preserve explicitly assigned lastmod; track a newer explicitly authored
        # article date without manufacturing dates from template or automation runs.
        current[url] = max((d for d in (old.get(url), m.modified) if d), default=None)
    if BASE not in current:
        raise RuntimeError('Missing homepage or empty sitemap')
    ordered = [u for u in old if u in current] + sorted(set(current)-set(old))
    if old != current or list(old) != ordered:
        lines = ['<?xml version="1.0" encoding="UTF-8"?>', f'<urlset xmlns="{NS}">']
        for url in ordered:
            last = f'<lastmod>{current[url]}</lastmod>' if current[url] else ''
            lines.append(f'<url><loc>{escape(url)}</loc>{last}</url>')
        p.write_text('\n'.join(lines+['</urlset>'])+'\n', encoding='utf-8')
    print('Sitemap URLs:',len(current),'added:',len(set(current)-set(old)), 'removed:',len(set(old)-set(current)))

if __name__ == '__main__':
    main()
