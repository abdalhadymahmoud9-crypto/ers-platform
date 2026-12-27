#!/usr/bin/env bash
# Build dist/ from the site sources with cache-busted asset URLs.
set -e
cd "$(dirname "$0")"
VER=$(date +%Y%m%d%H%M%S)
rm -rf dist && mkdir -p dist
cp -r index.html staff assets functions robots.txt sitemap.xml _redirects \
      google19d5d602168f1cc5.html dist/
python3 - "$VER" <<'PY'
import re, sys, pathlib
ver = sys.argv[1]
for f in ['dist/index.html', 'dist/staff/index.html']:
    p = pathlib.Path(f)
    s = p.read_text(encoding='utf-8')
    s = re.sub(r'(/assets/[A-Za-z0-9._\-]+\.(?:js|css))(\?v=[0-9A-Za-z]*)', r'\1?v=' + ver, s)
    s = re.sub(r'(/assets/[A-Za-z0-9._\-]+\.(?:js|css))(?!\?v=)', r'\1?v=' + ver, s)
    p.write_text(s, encoding='utf-8')
print('assets versioned', ver)
PY
