"""Run offline consistency checks with the standard library and optionally Node.js."""
import gzip
import json
import re
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'docs'


def check():
    html = (SITE / 'index.html').read_text(encoding='utf-8')
    assert len(re.findall('class="loc(?: chosen)?"', html)) == 8
    scripts = re.findall(r'<script src="([^"]+)"></script>', html)
    assert scripts[-1] == 'src/start.js'
    assert {SITE / p for p in scripts} == set(SITE.glob('**/*.js'))
    for rel in re.findall(r'(?:src|href)="([^"]+)"', html):
        if not rel.startswith(('#', 'https://')):
            assert (SITE / rel).is_file(), rel
    thumbs = set(re.findall(r"url\('((?:assets/thumbs|images)/[a-z-]+\.jpg)'\)", html))
    assert len(thumbs) == 6 and all((SITE/p).read_bytes().startswith(b'\xff\xd8') for p in thumbs)
    for path in SITE.rglob('*'):
        assert not path.is_symlink()
        if path.is_file():
            assert path.stat().st_size < 25 * 1024 * 1024, path
    assets = SITE / 'assets'
    for name in ('city', 'region', 'relief', 'shore', 'kazachka', 'stone'):
        assert (assets / (name+'.webp')).read_bytes()[8:12] == b'WEBP'
    assert (assets / 'software.wasm').read_bytes()[:4] == b'\x00asm'
    assert len(gzip.decompress((assets / 'terrain.bin.gz').read_bytes())) == 2561*2561*2
    assert len(gzip.decompress((assets / 'trees.bin.gz').read_bytes())) % 4 == 0
    assert 'function* mappedStreams()' in (SITE / 'src/water.js').read_text()
    values = iter(gzip.decompress((assets / 'vectors.bin.gz').read_bytes()))

    def count():
        value = shift = 0
        for b in values:
            value |= (b & 127) << shift
            if b < 128:
                return (value >> 1) ^ -(value & 1)
            shift += 7
        raise ValueError('Incomplete vector header')

    assert [count(), count(), count()] == [118625, 59088, 2175]
    streets = json.loads(gzip.decompress((assets / 'streets.json.gz').read_bytes()))
    assert len(streets['ids']) == 59088
    assert sum(i != 0 for i in streets['ids']) == 9021
    assert set(streets['ids']) == set(range(1 + len(streets['names'])))
    assert all(len(row) == 4 and any(row) for row in streets['names'])
    assert streets['stats']['unmatched'] == streets['stats']['conflicting'] == 0
    for doc in ['README.md', 'DATA.md', 'PUBLISH.md']:
        for rel in re.findall(r'\]\(([^)]+)\)', (ROOT/doc).read_text(encoding='utf-8')):
            if not rel.startswith(('http://','https://','#')):
                assert (ROOT/rel).exists(), rel
    if shutil.which('node'):
        for script in scripts:
            subprocess.run(['node', '--check', str(SITE/script)], check=True)
    print('Verified scene assets, counts, local links and script order.')


if __name__ == '__main__':
    check()
