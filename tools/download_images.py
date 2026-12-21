#!/usr/bin/env python3
"""
Download every image the site uses into images/.

What it does
  1. Scans index.html, door-styles.html, book-service.html, css/*.css and js/*.js
     for remote image URLs (<img src>, srcset, <link rel="icon">,
     CSS url(...), JS strings ending in an image extension, plus any URLs in
     images.txt or passed with --url).
  2. Downloads each one into images/ (skipping files that already exist unless
     --force is given). <meta> tags (og:image etc.) are ignored: social-preview
     URLs must stay absolute.
  3. Rewrites the reference in the source file to the local images/ path
     (css/ files get ../images/...), so the site no longer depends on the remote host.
  4. Checks that every local image the site references exists in images/.

Usage
  python3 tools/download_images.py              # scan, download, rewrite
  python3 tools/download_images.py --dry-run    # show what would happen
  python3 tools/download_images.py --force      # re-download files that already exist
  python3 tools/download_images.py --url https://example.com/photo.jpg   # extra image(s)

Only the Python standard library is needed.
"""

import argparse
import hashlib
import mimetypes
import re
import sys
import urllib.request
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parent.parent
IMAGES = ROOT / 'images'
EXTS = ('png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'svg', 'ico')
SOURCES = ['*.html', 'css/*.css', 'js/*.js']

EXT_PATTERN = '|'.join(EXTS)
# http(s) URL that ends in an image extension (optionally followed by ?query)
URL_WITH_EXT = re.compile(r'https?://[^\s"\'()<>\\]+?\.(?:%s)(?:\?[^\s"\'()<>\\]*)?' % EXT_PATTERN, re.I)
# http(s) URL used in an image context even without an extension (e.g. images.unsplash.com/photo-...)
URL_IN_CONTEXT = re.compile(
    r'(?:<img[^>]+src=|<source[^>]+srcset=|rel=["\'](?:icon|apple-touch-icon)["\'][^>]*href=|url\()\s*["\']?(https?://[^\s"\'()<>]+)',
    re.I)
# local image references
LOCAL_REF = re.compile(r'(?:\.\./)?images/[A-Za-z0-9._\-]+\.(?:%s)' % EXT_PATTERN, re.I)


def find_remote_urls(text):
    urls = set(m.group(0) for m in URL_WITH_EXT.finditer(text))
    urls.update(m.group(1) for m in URL_IN_CONTEXT.finditer(text))
    # ignore the Google Fonts stylesheet and schema.org / w3.org namespaces
    return {u.rstrip('.,;') for u in urls if not re.search(r'fonts\.(googleapis|gstatic)\.com|schema\.org|w3\.org', u)}


def pick_filename(url, content_type, taken):
    parsed = urlparse(url)
    name = Path(unquote(parsed.path)).name or 'image'
    stem, ext = Path(name).stem, Path(name).suffix.lower().lstrip('.')
    if ext not in EXTS:
        guessed = mimetypes.guess_extension((content_type or '').split(';')[0].strip()) or '.jpg'
        ext = 'jpg' if guessed in ('.jpe', '.jpeg') else guessed.lstrip('.')
    stem = re.sub(r'[^A-Za-z0-9._-]+', '-', stem).strip('-') or 'image'
    filename = f'{stem}.{ext}'
    # two different URLs with the same file name: disambiguate with a short hash
    if filename in taken and taken[filename] != url:
        filename = f'{stem}-{hashlib.md5(url.encode()).hexdigest()[:8]}.{ext}'
    taken[filename] = url
    return filename


def download(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (image downloader)'})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read(), resp.headers.get('Content-Type', '')


def main():
    ap = argparse.ArgumentParser(description='Download all remote images the site uses into images/.')
    ap.add_argument('--dry-run', action='store_true', help='show what would be done without writing anything')
    ap.add_argument('--force', action='store_true', help='re-download files that already exist')
    ap.add_argument('--url', action='append', default=[], help='extra image URL to download (can repeat)')
    args = ap.parse_args()

    files = sorted({p for pattern in SOURCES for p in ROOT.glob(pattern)})
    texts = {p: p.read_text(encoding='utf-8') for p in files}

    # remote URL -> files that mention it
    remote = {}
    for p, text in texts.items():
        for u in find_remote_urls(re.sub(r'<meta[^>]*>', '', text)):
            remote.setdefault(u, set()).add(p)
    manifest = ROOT / 'images.txt'
    extra = list(args.url)
    if manifest.exists():
        extra += [l.strip() for l in manifest.read_text().splitlines() if l.strip() and not l.startswith('#')]
    for u in extra:
        remote.setdefault(u, set())

    IMAGES.mkdir(exist_ok=True)
    failures = 0

    if remote:
        print(f'Found {len(remote)} remote image URL(s).\n')
    else:
        print('No remote image URLs found in the HTML/CSS/JS - nothing to download.')

    taken = {p.name: None for p in IMAGES.iterdir() if p.is_file()}
    mapping = {}
    for url in sorted(remote):
        try:
            existing = next((n for n, u in taken.items() if u == url), None)
            if existing and not args.force:
                mapping[url] = existing
                print(f'  skip     {url}  (already saved as images/{existing})')
                continue
            if args.dry_run:
                print(f'  would get {url}')
                continue
            data, ctype = download(url)
            filename = pick_filename(url, ctype, taken)
            (IMAGES / filename).write_bytes(data)
            mapping[url] = filename
            print(f'  saved    images/{filename}  ({len(data):,} bytes)  <-  {url}')
        except Exception as exc:  # noqa: BLE001 - report and carry on with the rest
            failures += 1
            print(f'  FAILED   {url}  ({exc})', file=sys.stderr)

    # rewrite references to the local copies
    if mapping and not args.dry_run:
        for p, text in texts.items():
            new = text
            prefix = '../images/' if p.parent.name == 'css' else 'images/'
            for url, filename in mapping.items():
                new = new.replace(url, prefix + filename)
            if new != text:
                p.write_text(new, encoding='utf-8')
                print(f'  updated  {p.relative_to(ROOT)}')

    # verify every local reference exists
    missing = set()
    for p, text in texts.items():
        for ref in LOCAL_REF.findall(text):
            if not (IMAGES / Path(ref).name).exists():
                missing.add((p.relative_to(ROOT), ref))
    on_disk = sorted(x.name for x in IMAGES.iterdir() if x.is_file())
    print(f'\nimages/ now contains {len(on_disk)} file(s): ' + ', '.join(on_disk))
    if missing:
        print('\nReferenced but missing from images/:')
        for src, ref in sorted(missing, key=str):
            print(f'  {src}: {ref}')
    elif not failures:
        print('All images referenced by the site are present.')

    return 1 if failures or missing else 0


if __name__ == '__main__':
    sys.exit(main())
