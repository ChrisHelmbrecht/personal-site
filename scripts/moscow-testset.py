#!/usr/bin/env python3
"""A made-up set of pictures for trying out "After hours" (the Moscow photo wall), in a COPY of the site.

    mkdir /tmp/site-test && tar --exclude=.git -cf - . | tar -xf - -C /tmp/site-test
    python3 scripts/moscow-testset.py /tmp/site-test            # about 500 pictures, 2004 to 2022, half of them on the wall
    python3 scripts/moscow-testset.py /tmp/site-test thousand   # 1000 pictures, nobody has chosen: all of them hang
    python3 scripts/moscow-testset.py /tmp/site-test single     # one year, twelve pictures
    python3 scripts/moscow-testset.py /tmp/site-test show       # the first set with no picture file missing: the one that may be shown
    (cd /tmp/site-test && python3 -m http.server 8123)          # then open http://localhost:8123/moscow.html

It paints numbered colour fields (upright, wide, a few panoramas), takes them in with the real scripts
(timeline-pictures.py, timeline-renumber.py, build-timeline.py, all with --collection moscow) and fills the
documents the way real ones will look: most photographs checked, some not (they must not appear), a few drafts,
some on the wall, captions short, long and missing, one year with a single photograph, one with thirty, one with
120, and one evening as a chapter. One picture file is deleted afterwards, to see what a failed fetch looks like.

It never writes into the repository: the folder it is given must not hold a .git. Nothing of this is real.
(From 29 November 2026 the "show" set stood on the site itself for a while, unlinked, on Chris's word, so the
wall could be tried on real phones before the photographs were chosen: its documents, pictures and pages were
copied over from such a copy by hand.)
"""
import sys, os, re, subprocess, tempfile, colorsys
from PIL import Image, ImageDraw, ImageFont

site = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else ''
kind = sys.argv[2] if len(sys.argv) > 2 else 'mixed'
assert site and os.path.isdir(site) and os.path.exists(f'{site}/scripts/build-timeline.py'), __doc__
assert not os.path.exists(f'{site}/.git'), 'this is the repository itself: test pictures only go into a copy of the site'
assert kind in ('mixed', 'thousand', 'single', 'show'), __doc__

if kind == 'single': plan = {2011: 12}
elif kind == 'thousand': plan = {y: n for y, n in zip(range(2004, 2023), [40, 55, 70, 120, 60, 45, 58, 30, 64, 52, 38, 66, 49, 41, 57, 35, 44, 36, 40])}
else: plan = {y: n for y, n in zip(range(2004, 2023), [9, 14, 22, 120, 30, 26, 1, 18, 34, 12, 38, 21, 16, 27, 40, 8, 19, 11, 24])}
SHAPES = [(900, 600), (600, 900), (900, 600), (800, 800), (900, 675), (675, 900), (1200, 500), (900, 600)]
LONG = ('A caption that goes on and on, because some nights do not fit into six words and the page has to carry that too without falling apart, ' * 2).strip(' ,') + '.'


def paint(path, year, k):
    w, h = SHAPES[(year * 3 + k * 5) % len(SHAPES)]
    hue = ((year - 2000) * 37 + k * 11) % 360 / 360
    a = tuple(round(c * 255) for c in colorsys.hsv_to_rgb(hue, .55, .85)); b = tuple(round(c * 255) for c in colorsys.hsv_to_rgb((hue + .12) % 1, .7, .45))
    im = Image.linear_gradient('L').resize((w, h)); im = Image.composite(Image.new('RGB', (w, h), a), Image.new('RGB', (w, h), b), im)
    d = ImageDraw.Draw(im)
    d.text((w / 2, h / 2), f'{k + 1}', fill='white', anchor='mm', font=ImageFont.load_default(size=min(w, h) // 3))
    d.text((w / 2, h * .82), f'TEST {year}', fill='white', anchor='mm', font=ImageFont.load_default(size=min(w, h) // 12))
    d.rectangle((0, 0, w - 1, h - 1), outline='white', width=6)
    im.save(path, quality=82)


run = lambda *a: subprocess.run([sys.executable, *a], cwd=site, check=True, stdout=subprocess.DEVNULL)
with tempfile.TemporaryDirectory() as src:
    for year, n in plan.items():
        os.makedirs(f'{src}/{year}')
        for k in range(n): paint(f'{src}/{year}/party_{k + 1:03d}.jpg', year, k)
    for f in os.listdir(f'{site}/content/moscow') if os.path.isdir(f'{site}/content/moscow') else []: os.remove(f'{site}/content/moscow/{f}')
    run('scripts/timeline-pictures.py', src, '--collection', 'moscow')          # entered, unchecked: nothing public yet
    for year, n in plan.items():
        doc = f'{site}/content/moscow/{year}.txt'; parts = open(doc, encoding='utf-8').read().split('\n\n'); k = 0
        for i, b in enumerate(parts):
            if not b.lstrip().startswith('photo:'): continue
            k += 1
            if kind != 'single' and k % 17 == 0: continue                        # never looked at: stays out
            b = re.sub(r'(?m)^checked:.*$', 'checked: yes', b)
            if kind in ('mixed', 'show') and k % 2: b = re.sub(r'(?m)^wall:.*$', 'wall: yes', b)
            if k % 23 == 0: b = re.sub(r'(?m)^draft:.*$', 'draft: yes', b)       # looked at, and taken out again
            if k % 4 == 0: b = re.sub(r'(?m)^caption_en:.*$', 'caption_en: ' + (LONG if k % 8 == 0 else 'Short one.'), b)
            if k % 3: b = re.sub(r'(?m)^alt_en:.*$', f'alt_en: Test picture {k} of {year}, a colour field with a number.', b)
            if k % 3: b = re.sub(r'(?m)^alt_de:.*$', f'alt_de: Testbild {k} aus {year}, eine Farbfläche mit einer Zahl.', b)
            if k % 9 == 0: b = re.sub(r'(?m)^credit:.*$', 'credit: A. Tester', b)
            parts[i] = b
        if n == 30:                                                              # one evening, as a chapter, from the eleventh photograph on
            at = [i for i, b in enumerate(parts) if b.lstrip().startswith('photo:')][10]
            parts.insert(at, 'chapter: test-evening\ntitle_en: A made-up evening\ntitle_de: Ein erfundener Abend\nplace: Testville\nwhen: some Saturday')
        open(doc, 'w', encoding='utf-8').write('\n\n'.join(parts))
    run('scripts/timeline-pictures.py', src, '--collection', 'moscow')          # now the checked ones get their web sizes
run('scripts/timeline-renumber.py', '--collection', 'moscow')
out = subprocess.run([sys.executable, 'scripts/build-timeline.py', '--collection', 'moscow'], cwd=site, check=True, capture_output=True, text=True).stdout.strip().splitlines()[-1]
if kind == 'mixed':                                                              # one file gone, to see a failed fetch
    gone = f'{site}/assets/moscow/2008/2008-03-s.webp'
    if os.path.exists(gone): os.remove(gone); os.remove(gone.replace('-s.', '-m.')); os.remove(gone.replace('-s.', '-l.'))
print(out, '| test set:', kind, '| in', site)
