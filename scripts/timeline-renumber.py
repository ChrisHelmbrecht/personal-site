#!/usr/bin/env python3
"""Give every photograph the number it carries on the page.

A year's page numbers its photographs 01, 02, 03 … in the order they stand,
counting only the ones on show. The ids in the document used to be handed out
in the order the pictures arrived, so once a picture was held back the two
drifted apart: the sixth picture on the 2026 page was 2026-07. Anyone reading
a number off the page and naming it meant something else.

This makes them agree. In each year's document, in the order the blocks stand:
the photographs on show become 01 … nn, and the ones held back follow after
them. The web sizes in assets/timeline/<year>/ are renamed with their
photograph (through temporary names, so a swap cannot overwrite anything).

    python3 scripts/timeline-renumber.py            # every year
    python3 scripts/timeline-renumber.py 2001 2018  # only these
    python3 scripts/timeline-renumber.py --dry      # only say what would change
    python3 scripts/timeline-renumber.py --collection moscow    # "After hours" instead of the timeline

Run it after taking photographs out, putting them back, reordering them, or
adding new ones with timeline-pictures.py; then build-timeline.py. An id is
what ?photo=… in the address and #p-… on the page are made of, so a link to a
single photograph made before a renumbering points at its neighbour afterwards.
Nothing inside the site links to a single photograph, and the timeline went up
on 29 November 2026, so there is little to point anywhere.
"""
import re
import sys
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
WHICH = sys.argv[sys.argv.index('--collection') + 1] if '--collection' in sys.argv else 'timeline'
assert WHICH in ('timeline', 'moscow'), __doc__
DOCS = ROOT / 'content' / WHICH
PICS = ROOT / 'assets' / WHICH
SIZES = ('s', 'm', 'l')


def ident(block):
    m = re.match(r'\s*photo:\s*(\S+)', block)
    return m.group(1) if m else None


def held(block):
    """Not on show: a draft, and in Moscow also whatever has not been checked yet."""
    return bool(re.search(r'(?m)^draft:\s*yes', block)) or (WHICH == 'moscow' and not re.search(r'(?m)^checked:\s*yes', block))


def plan(year):
    """[(old id, new id)] in the order the blocks stand; on show first."""
    blocks = (DOCS / f'{year}.txt').read_text(encoding='utf-8').split('\n\n')
    photos = [b for b in blocks if ident(b)]
    order = [b for b in photos if not held(b)] + [b for b in photos if held(b)]
    return blocks, [(ident(b), f'{year}-{n:02d}') for n, b in enumerate(order, 1)]


def rename(year, moves):
    """Rename the web sizes. Two passes, so no file lands on a living one."""
    folder, done = PICS / str(year), 0
    if not folder.is_dir():
        return 0
    for old, new in moves:
        for s in SIZES:
            f = folder / f'{old}-{s}.webp'
            if f.exists():
                f.rename(folder / f'~{new}-{s}.webp')
    for p in folder.glob('~*.webp'):
        p.rename(folder / p.name[1:])
        done += 1
    return done


def once(year, dry=False):
    blocks, moves = plan(year)
    moves = [(o, n) for o, n in moves if o != n]
    if not moves:
        return 0, 0
    if dry:
        return len(moves), 0
    files = rename(year, moves)
    out, by = [], dict(moves)
    for b in blocks:
        i = ident(b)
        out.append(re.sub(r'(?m)^(\s*photo:\s*)\S+', rf'\g<1>{by[i]}', b, count=1) if i in by else b)
    (DOCS / f'{year}.txt').write_text('\n\n'.join(out), encoding='utf-8')
    return len(moves), files


def main(argv):
    dry = '--dry' in argv
    years = [a for a in argv if a.isdigit()] or sorted(p.stem for p in DOCS.glob('*.txt'))      # the collection's name is not a year, so it passes by here
    changed = pics = 0
    for y in years:
        n, f = once(y, dry)
        if n:
            print(f'{y}: {n} renumbered' + (f', {f} files renamed' if f else ''))
            changed += n
            pics += f
    print(f'{changed} photographs renumbered' + (f', {pics} files renamed' if pics else '')
          if changed else 'every number already agrees with the page')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
