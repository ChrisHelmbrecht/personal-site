#!/usr/bin/env python3
"""Build the timeline from content/timeline/: the overview (timeline.html) and one album page per year
(timeline/1997.html), a contact sheet of every published photograph of that year.

  build-timeline.py                  build into the site (run from the repository's root)
  build-timeline.py --out DIR        build somewhere else (a copy of the site), for trying things out
  build-timeline.py --only 3         take just the newest three years
  build-timeline.py --synthetic      add made-up test years (one photo, five, thirty, 120, long captions, many
                                     years). Never into the site: needs --out

One document per year: content/timeline/1997.txt. Blocks of "key: value" lines, a blank line between blocks.
Lines beginning with # are notes. The order of the blocks is the order on the page; to change the order of the
photographs, move their blocks. Nothing else lists photographs by hand.

The first block is the year:
  year          1997
  title_en/_de  optional short title
  text_en/_de   optional short memory, shown above the contact sheet
  places        optional, separated by semicolons
  lead          id of the photograph that stands for the year on the overview. Empty: the first one
  previews      ids of two to four more for the overview, separated by commas. Empty: the next ones in order
  draft         yes: the whole year stays out

A block beginning with "photo:" is one photograph (scripts/timeline-pictures.py writes these):
  photo         its id, e.g. 1997-03. Stable: links to a photograph use it, so it is never changed
  file          the original's name, so the picture script knows it has been taken in
  size          width x height of the large web size
  caption_en/_de  optional. If only one language is there, that one is shown. Nothing is translated by machine
  alt_en/_de    what the picture shows, for people who cannot see it. Empty: "Photo 3 of 9, 1997"
  place, when   optional; "when" may be as vague as it is known ("summer", "March 1997")
  credit        who took it or holds the rights, if known; "Name | https://address" links the name
  focus         where the subject sits, for the cropped previews on the overview ("50% 30%" = centre, upper third)
  draft         yes: not shown, and its web sizes are removed from assets/timeline, so nothing of it is in the site
  note          for ourselves, never shown

A block beginning with "chapter:" starts a chapter; the photographs after it belong to it until the next one:
  chapter       a short key (tenerife)
  title_en/_de, text_en/_de   its heading and optional short text

To add photographs: put the originals into their year's folder, run scripts/timeline-pictures.py <folder>,
then this script, and commit. A new year needs nothing more than its folder.

Two collections are built this way, each from its own documents and pictures and never mixed:
  build-timeline.py                         the timeline: content/timeline -> timeline.html, timeline/<year>.html
  build-timeline.py --collection moscow     "After hours", the party photographs behind Saint Basil's in the bio:
                                            content/moscow -> moscow.html (the photo wall) and moscow/<year>.html
The Moscow collection is stricter, because its pictures show guests:
  checked       yes: someone has looked at this photograph and decided it may be shown. Without it a photograph
                stays out, whatever "draft" says, and none of its web sizes lie in the site
  wall          yes: it hangs on the photo wall. The wall is a choice from the years, not all of them. While no
                photograph says so, every published one hangs there
A chapter is an evening there (title, optional text; "place" and "when" are welcome). Its pages carry noindex,
are in no sitemap and no llms file, name no photograph in their link preview, and nothing but the cathedral in
the bio leads to them. With no published photograph the collection has no pages at all.
"""
import sys, os, re, json, html, glob, argparse

ap = argparse.ArgumentParser(); ap.add_argument('--out', default='.'); ap.add_argument('--only', type=int); ap.add_argument('--synthetic', action='store_true'); ap.add_argument('--collection', default='timeline', choices=('timeline', 'moscow'))
A = ap.parse_args()
OUT = A.out
assert not (A.synthetic and os.path.abspath(OUT) == os.path.abspath('.')), 'test years never go into the site: use --out'

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from siteconf import SITE, NAME, ME, OG, de, alternates, noscript, person, crumbs, ld      # the site's address and name live in scripts/siteconf.py
LANGS = ('en', 'de')                          # every page in both languages; the header's switch leads from one to the other
NEWEST_FIRST = True                           # the order of the years on the overview. False: oldest first. The documents stay as they are
PREVIEWS = 4                                  # photographs beside the lead photograph on the overview, at most
EAGER = 8                                     # photographs of an album fetched at once; the rest when they come near
PLACEHOLDERS = None                           # years in this span that have no photographs yet are shown as empty frames
                                              # ("Photos to come"). None: only years with photographs appear, as it is meant in the end
WHICH = A.collection                          # timeline, or moscow: the same documents, the same pictures script, pages of their own
MOSCOW = WHICH == 'moscow'
DOCS, PICS = f'content/{WHICH}', f'assets/{WHICH}'
WALL = dict(rows=5, h=200, gap=14, block=700)   # the photo wall: rows of one height, cut into blocks of this width; the page only ever holds the blocks in sight

T = {
 'en': dict(nav='Timeline', h1='A life in frames.', lead='Munich, New York, Tenerife, Moscow and back. The <a href="bio.html">bio</a> tells the story. Here are the pictures.',
            sum_='{n} photographs · {y} years', n1='1 photo', nn='{n} photos', open='Open year', open_aria='Open {y}: {c}', soon='Photos to come',
            choose='Choose year', years='Years', decade='{d}s', back='Back to timeline', prev_year='Earlier year', next_year='Later year',
            photo='Photo {a} of {n}, {y}', large='Photo {a} of {n}, open large', desc='Timeline: {n} photographs from {y} years. Chris Helmbrecht, DJ, author of Fucking Moskau and brand consultant in Munich.',
            desc_year='{y}: {c}. From the timeline of Chris Helmbrecht.', dialog='Photo, large', close='Close', prev='Previous photo', next='Next photo',
            full='Full size', full_hint='Full size, opens in a new tab', count='{a} / {n}', end='That was {y}.', again='View again', onward='On to {y}', album='Back to the album',
            notice='Are you in one of these pictures and would rather not be? <a href="mailto:chris@chrishelmbrecht.com">Write to me</a>, best with a copy of the photograph, and I will take you out.',
            failed='This photo did not load.', retry='Try again', by='Photo: {c}', skull='Back to the skull'),
 'de': dict(nav='Timeline', h1='Ein Leben in Bildern.', lead='München, New York, Teneriffa, Moskau und zurück. Die <a href="de/bio.html">Bio</a> erzählt den Weg. Hier sind die Bilder.',
            sum_='{n} Fotos · {y} Jahre', n1='1 Foto', nn='{n} Fotos', open='Jahr öffnen', open_aria='{y} öffnen: {c}', soon='Fotos folgen',
            choose='Jahr wählen', years='Jahre', decade='{d}er', back='Zur Timeline', prev_year='Früheres Jahr', next_year='Späteres Jahr',
            photo='Foto {a} von {n}, {y}', large='Foto {a} von {n}, groß öffnen', desc='Timeline: {n} Fotos aus {y} Jahren. Chris Helmbrecht, DJ, Autor von Fucking Moskau und Markenberater in München.',
            desc_year='{y}: {c}. Aus der Timeline von Chris Helmbrecht.', dialog='Foto, groß', close='Schließen', prev='Vorheriges Foto', next='Nächstes Foto',
            full='Volle Größe', full_hint='Volle Größe, öffnet in einem neuen Tab', count='{a} / {n}', end='Das war {y}.', again='Noch einmal ansehen', onward='Weiter zu {y}', album='Zurück zum Album',
            notice='Du bist auf einem der Fotos und möchtest das nicht? <a href="mailto:chris@chrishelmbrecht.com">Schreib mir kurz</a>, am besten mit einer Kopie des Fotos, dann nehme ich dich heraus.',
            failed='Dieses Foto konnte nicht geladen werden.', retry='Noch einmal versuchen', by='Foto: {c}', skull='Zurück zum Schädel'),
}
JS_LABELS = ('close', 'prev', 'next', 'full', 'full_hint', 'count', 'end', 'again', 'onward', 'album', 'failed', 'retry', 'by', 'choose')
if MOSCOW:                                    # the same pages in another room: what they say there
    T['en'].update(nav='Moscow', h1='After hours.', lead='Party photographs from nineteen years in Moscow. Move the wall, point the flash at it and open what it finds. Or take the line below, year by year.',
                   back='Back to Moscow', bio='Back to the bio', years='Years', desc='After hours: {n} party photographs from {y} years in Moscow. From the archive of Chris Helmbrecht.',
                   desc_year='{y}: {c}. Party photographs from Moscow, from the archive of Chris Helmbrecht.',
                   wall='Photo wall. Drag it or use the arrow keys to move about; a photograph in the light opens large.', station='{y}, {c}', open_year='Open {y}',
                   light_on='Lights on', light_hint='Lights on: the whole wall bright, without the flash', calm='Quiet version', calm_hint='Quiet version: the years as a list, without the wall',
                   to_wall='Photo wall', tile='Photograph from {y}, open large', touch='Tap lights a spot. Tap a lit photograph to open it.', now='{y} · {c}')
    T['de'].update(nav='Moskau', h1='Nach Feierabend.', lead='Partyfotos aus 19 Jahren Moskau. Schieb die Wand, leuchte hin und öffne, was der Blitz findet. Oder nimm die Linie unten, Jahr für Jahr.',
                   back='Zurück nach Moskau', bio='Zurück zur Bio', years='Jahre', desc='Nach Feierabend: {n} Partyfotos aus {y} Jahren Moskau. Aus dem Archiv von Chris Helmbrecht.',
                   desc_year='{y}: {c}. Partyfotos aus Moskau, aus dem Archiv von Chris Helmbrecht.',
                   wall='Fotowand. Zum Verschieben ziehen oder die Pfeiltasten nehmen; ein Foto im Licht öffnet sich groß.', station='{y}, {c}', open_year='{y} öffnen',
                   light_on='Licht an', light_hint='Licht an: die ganze Wand hell, ohne Blitz', calm='Ruhige Fassung', calm_hint='Ruhige Fassung: die Jahre als Liste, ohne Wand',
                   to_wall='Fotowand', tile='Foto aus {y}, groß öffnen', touch='Tippen leuchtet eine Stelle aus. Ein Foto im Licht öffnet sich beim Antippen.', now='{y} · {c}')
WALL_LABELS = ('station', 'open_year', 'light_on', 'light_hint', 'calm', 'calm_hint', 'to_wall', 'tile', 'touch', 'now', 'n1', 'nn')

esc = lambda s: html.escape(str(s), quote=True)
yes = lambda v: str(v or '').strip().lower() in ('yes', 'true', '1', 'ja')


# ---------------------------------------------------------------- reading the documents
def blocks(text):
    for raw in re.split(r'\n\s*\n', text):
        d, first = {}, None
        for line in raw.splitlines():
            if not line.strip() or line.lstrip().startswith('#') or ':' not in line: continue
            k, v = line.split(':', 1); k = k.strip().lower(); d[k] = v.strip()
            first = first or k
        if d: yield first, d


def read(path):
    year, items = None, []
    for kind, d in blocks(open(path, encoding='utf-8').read()):
        if kind == 'year': year = d
        elif kind in ('photo', 'chapter'): items.append((kind, d))
    assert year and re.fullmatch(r'\d{4}', year.get('year', '')), f'{path}: the first block has to begin with "year: 1997"'
    y = dict(year=int(year['year']), raw=year, draft=yes(year.get('draft')), photos=[], parts=[], held=[])
    part = dict(chapter=None, photos=[]); y['parts'].append(part); seen = set()
    for kind, d in items:
        if kind == 'chapter':
            part = dict(chapter=d, photos=[]); y['parts'].append(part); continue
        pid = d['photo']
        assert re.fullmatch(r'[a-z0-9][a-z0-9-]*', pid), f'{path}: "{pid}" cannot be an id (small letters, digits, hyphens)'
        assert pid not in seen, f'{path}: the id {pid} is there twice'; seen.add(pid)
        if yes(d.get('draft')) or (MOSCOW and not yes(d.get('checked'))): y['held'].append(pid); continue      # Moscow: only what has been looked at and passed
        m = re.fullmatch(r'(\d+)\s*x\s*(\d+)', d.get('size', ''))
        assert m, f'{path}: {pid} has no size (width x height)'
        p = dict(id=pid, d=d, w=int(m.group(1)), h=int(m.group(2)), base=f'{PICS}/{y["year"]}/{pid}', focus=d.get('focus') or '50% 50%', wall=yes(d.get('wall')), year=y['year'])
        p['r'] = p['w'] / p['h']
        part['photos'].append(p); y['photos'].append(p)
    y['parts'] = [pt for pt in y['parts'] if pt['photos']]
    for n, p in enumerate(y['photos'], 1): p['n'] = n
    return y


years = [read(f) for f in sorted(glob.glob(f'{DOCS}/*.txt'))]

if A.synthetic:                                   # made-up years out of real pictures, to see how the pages carry 1, 5, 30 and 120 photographs
    pool = [p for y in years for p in y['photos']]
    assert pool, 'made-up years borrow the pictures of real ones: there are none in this collection yet (scripts/moscow-testset.py makes a set of test pictures)'
    def fake(year, n, cap=None, chapters=False):
        ps = []
        for k in range(n):
            src = pool[(year * 7 + k * 13) % len(pool)]
            d = {'caption_en': cap(k) if cap else '', 'place': 'Testville' if k % 5 == 0 else '', 'when': 'some summer' if k % 7 == 0 else '', 'credit': 'A. Tester' if k % 9 == 0 else ''}
            ps.append(dict(src, id=f'{year}-{k + 1:02d}', d=d, n=k + 1))
        parts = [dict(chapter=None, photos=ps)] if not chapters else [dict(chapter=dict(chapter=f'c{i}', title_en=f'Test chapter {i + 1}', text_en='A made-up chapter, to see how chapters sit on the sheet.' if i else ''), photos=ps[i * 6:(i + 1) * 6 if i < 3 else None]) for i in range(4)]
        return dict(year=year, raw=dict(title_en='Made-up test year' if n > 1 else '', places='Here; There' if n > 4 else '', text_en='A short made-up memory that says what this year was about, so the space above the sheet can be judged.' if n == 30 else ''), draft=False, photos=ps, parts=[pt for pt in parts if pt['photos']], held=[])
    long = lambda k: ('A caption that goes on and on, because some memories do not fit into six words and the sheet has to carry that too without falling apart, ' * 2).strip(' ,') + '.' if k % 4 == 0 else 'Short one.' if k % 3 == 0 else ''
    years += [fake(1901, 1), fake(1902, 5, long), fake(1903, 30, long, chapters=True), fake(1904, 120)] + [fake(y, 3 + y % 5) for y in range(1905, 1960)]

years = [y for y in years if not y['draft'] and y['photos']]
years.sort(key=lambda y: y['year'])
if A.only: years = years[-A.only:]
have = {y['year'] for y in years}
gaps = [n for n in range(PLACEHOLDERS[0], PLACEHOLDERS[1] + 1) if n not in have] if PLACEHOLDERS and not A.only else []
for i, y in enumerate(years):
    y['before'] = years[i - 1]['year'] if i else None
    y['after'] = years[i + 1]['year'] if i + 1 < len(years) else None


def said(d, key, lang):                           # the text in this language, else in the other one, with the language it is in
    other = 'de' if lang == 'en' else 'en'
    if d.get(f'{key}_{lang}'): return d[f'{key}_{lang}'], lang
    if d.get(f'{key}_{other}'): return d[f'{key}_{other}'], other
    return '', lang


def span(text, l, lang, tag='span', cls=''):
    return f'<{tag}{f" class=\"{cls}\"" if cls else ""}{f" lang=\"{l}\"" if l != lang else ""}>{esc(text)}</{tag}>' if text else ''


def count(n, lang): return T[lang]['n1'] if n == 1 else T[lang]['nn'].format(n=n)
def album(year, lang): return f"{WHICH}/{'de/' if lang == 'de' else ''}{year}.html"
def home(lang): return f'{WHICH}.html' if lang == 'en' else f'{WHICH}/de/index.html'
def skull(lang): return de('index.html') if lang == 'de' else 'index.html'
def up(path): return '../' * path.count('/')
def alt(p, y, lang): return said(p['d'], 'alt', lang)[0] or T[lang]['photo'].format(a=p['n'], n=len(y['photos']), y=y['year'])


def img(p, y, lang, tall, eager=False, cls=''):
    """A picture by its row height: the small size for ordinary screens, the middle one for sharp ones."""
    ws, wm = round(320 * p['r']), round(640 * p['r'])
    return (f'<img{f" class=\"{cls}\"" if cls else ""} src="{p["base"]}-s.webp" srcset="{p["base"]}-s.webp {ws}w, {p["base"]}-m.webp {wm}w" sizes="{round(tall * p["r"])}px" '
            f'width="{ws}" height="320" alt="{esc(alt(p, y, lang))}" {"fetchpriority=\"high\"" if eager else "loading=\"lazy\""} decoding="async" style="object-position:{esc(p["focus"])}">')


def picker(lang, here=None, to_album=False):
    """The years by decade: a rail beside the overview on a wide screen, a "Choose year" list everywhere else."""
    t, every = T[lang], sorted(have | set(gaps), reverse=NEWEST_FIRST)
    decades = []
    for n in every:
        if not decades or decades[-1][0] != n // 10 * 10: decades.append((n // 10 * 10, []))
        decades[-1][1].append(n)
    link = (lambda n: album(n, lang)) if to_album else (lambda n: f'{home(lang)}#{n}' if here is not None else f'#{n}')
    out = []
    for dec, ns in decades:
        real = [n for n in ns if n in have] if to_album else ns
        if not real: continue
        lis = ''.join(f'<li><a href="{link(n)}"{" class=\"soon\"" if n not in have else ""}{" aria-current=\"page\"" if n == here else ""} data-year="{n}">{n}</a></li>' for n in real)
        out.append(f'<li class="dec" data-decade="{dec}"><a class="dec-a" href="{link(real[0])}">{t["decade"].format(d=dec)}</a><ol>{lis}</ol></li>')
    return f'<details class="tl-pick" id="tl-pick"><summary>{t["choose"]}</summary><nav aria-label="{t["years"]}"><ol class="decades">{"".join(out)}</ol></nav></details>'


def page(path, lang, title, desc, body, head='', pair=None, wall=False):
    """pair: this page's address in English and in German."""
    b = up(path)
    langs = alternates(*pair) if pair else ''
    twin = pair and pair[lang == 'en']
    doc = f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'none'">
<meta name="referrer" content="strict-origin-when-cross-origin">
{'<meta name="robots" content="noindex">' if MOSCOW else ''}
{f'<base href="{b}">' if b else ''}
{langs}<meta name="description" content="{esc(desc)}">
<meta name="author" content="{NAME}">
<link rel="canonical" href="{SITE}/{path}">
<meta property="og:site_name" content="{NAME}">
<meta property="og:type" content="website">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{SITE}/{path}">
<meta name="twitter:card" content="summary_large_image">
{head}<link rel="icon" href="favicon.ico" sizes="48x48">
<link rel="icon" href="assets/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/icon-180.png">
<!--page-->
<title>{esc(title)}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="theme-color" content="#d6d9d6">
<link rel="stylesheet" href="css/site.css">
<link rel="stylesheet" href="css/timeline.css">
{'<link rel="stylesheet" href="css/moscow.css">' if MOSCOW else ''}
{noscript(lang, twin)}
{body}
<script src="js/site.js"></script>
{'' if wall else '<script src="js/timeline.js"></script>'}
<!--/page-->
</body>
</html>
'''
    doc = re.sub(r'\n{2,}', '\n', doc)
    full = os.path.join(OUT, path); os.makedirs(os.path.dirname(full) or '.', exist_ok=True)
    open(full, 'w', encoding='utf-8').write(doc)


# ---------------------------------------------------------------- the overview
def group(y, lang, first):
    t, raw, ps = T[lang], y['raw'], y['photos']
    by_id = {p['id']: p for p in ps}
    lead = by_id.get(raw.get('lead', '').strip()) or ps[0]
    chosen = [by_id[i.strip()] for i in raw.get('previews', '').split(',') if i.strip() in by_id and by_id[i.strip()] is not lead]
    rest = chosen or [p for p in ps if p is not lead]
    more = rest[:PREVIEWS if len(rest) != 3 else 2] if len(rest) > 1 else rest[:1]        # one, two or four beside the lead: three would leave a hole in the stack
    title, tl = said(raw, 'title', lang)
    places = [s.strip() for s in raw.get('places', '').split(';') if s.strip()]
    c, href = count(len(ps), lang), album(y['year'], lang)
    pics = f'<a class="yr-lead" href="{href}#p-{lead["id"]}" style="--r:{lead["r"]:.4f}">{img(lead, y, lang, 300, first)}</a>'
    if more: pics += f'<span class="yr-more n{len(more)}">' + ''.join(f'<a class="yr-pre" href="{href}#p-{p["id"]}">{img(p, y, lang, 150)}</a>' for p in more) + '</span>'
    return (f'<li class="yr" id="{y["year"]}" data-year="{y["year"]}"><div class="yr-facts"><h2 class="yr-no"><a href="{href}" aria-label="{esc(t["open_aria"].format(y=y["year"], c=c))}">{y["year"]}</a></h2>'
            f'{span(title, tl, lang, "p", "yr-title")}{f"<p class=\"tag yr-places\">{esc(" · ".join(places))}</p>" if places else ""}'
            f'<p class="tag yr-count">{c}</p><a class="yr-open" href="{href}">{t["open"]}<span class="sr"> {y["year"]}</span></a></div><div class="yr-pics">{pics}</div></li>')


def overview(lang):
    t = T[lang]
    rows = {y['year']: y for y in years}
    order = sorted(have | set(gaps), reverse=NEWEST_FIRST)
    first = next((n for n in order if n in have), None)
    lis = ''.join(group(rows[n], lang, n == first) if n in rows else f'<li class="yr empty" id="{n}" data-year="{n}"><div class="yr-facts"><h2 class="yr-no">{n}</h2></div><div class="yr-pics"><span class="yr-soon tag">{t["soon"]}</span></div></li>' for n in order)
    total = sum(len(y['photos']) for y in years)
    body = f'''<main class="page tl" id="tl" data-lang="{lang}">
  <a class="back" href="{skull(lang)}" aria-label="{t['skull']}"><img src="assets/skull-thumb.webp" alt="" width="252" height="252"></a>
  <article class="room tl-room">
    <header class="tl-head"><span class="tag">{t["nav"]}</span>
      <h1>{t["h1"]}</h1>
      <p class="tl-lead">{t["lead"]}</p>
      <p class="tag tl-sum">{t["sum_"].format(n=total, y=len(years))}</p>
    </header>
    <div class="tl-body">
      {picker(lang)}
      <ol class="tl-years">{lis}</ol>
    </div>
    <p class="tag tl-notice">{t["notice"]}</p>
  </article>
</main>'''
    path = home(lang)
    head = f'<meta property="og:image" content="{OG}">\n' + ld({'@type': 'CollectionPage', '@id': f'{SITE}/{path}', 'url': f'{SITE}/{path}', 'name': f'{t["nav"]}: {t["h1"]}', 'description': t['desc'].format(n=total, y=len(years)), 'inLanguage': lang, 'about': {'@id': ME},
                'hasPart': [{'@type': 'ImageGallery', 'name': str(y['year']), 'url': f'{SITE}/{album(y["year"], lang)}'} for y in sorted(years, key=lambda y: -y['year'])]}, person(), crumbs((t['nav'], path), lang=lang)) + '\n'
    page(path, lang, f'{t["nav"]} · Chris Helmbrecht', t['desc'].format(n=total, y=len(years)), body, head, (home('en'), home('de')))


# ---------------------------------------------------------------- Moscow's overview: the photo wall
def hang():
    """Where every photograph of the wall hangs: (x, y, width, photograph) in the wall's own units, its width, its
    height, and from where to where each year reaches. Rows of one height; in the order of the years and of their
    documents each photograph goes to the row that is shortest so far. Nothing is thrown: the same documents
    always give the same wall, and a photograph keeps its place until the documents before it change."""
    R, H, G = WALL['rows'], WALL['h'], WALL['gap']
    every = [p for y in years for p in y['photos']]
    chosen = [p for p in every if p['wall']] or every            # while nobody has chosen, everything published hangs
    ends, tiles, span = [0] * R, [], {}
    for p in chosen:
        r = min(range(R), key=lambda k: (ends[k], k))
        w = round(H * min(2.4, max(.5, p['r'])))                 # a panorama or a sliver is cut to a shape that still sits in a row
        x = ends[r]; tiles.append((x, r * (H + G), w, p)); ends[r] = x + w + G
        a, b = span.get(p['year'], (x, x + w)); span[p['year']] = (min(a, x), max(b, x + w))
    return tiles, (max(ends) - G if tiles else 0), R * (H + G) - G, span


# The marker on the line: a Moscow metro car of the 1970s, from the side, drawn in the site's own line (ribbed below the windows,
# four double doors, vents on the roof). Like the real ones it carries a four-digit number on its side: here that is the year
# the wall is at. Lines take the text colour, the body the ground it stands on, so it is ink on paper and paper on ink alike.
def car():
    doors = ''.join(f'M{x} 11.5h14v21M{x} 11.5v21M{x + 7} 11.5v21' for x in (19, 46, 90, 117))
    panes = ''.join(f'<rect x="{x + 1.6}" y="13.6" width="3.8" height="7" rx=".8"/><rect x="{x + 8.6}" y="13.6" width="3.8" height="7" rx=".8"/>' for x in (19, 46, 90, 117))
    windows = ''.join(f'<rect x="{x}" y="13.2" width="{w}" height="7.4" rx="1"/>' for x, w in ((9, 6.5), (36.5, 6), (62.5, 11.5), (76, 11.5), (107.5, 6), (134.5, 6.5)))
    spans = ((5.5, 13.5), (33, 13), (104, 13), (131, 13.5))
    ribs = ''.join(f'M{x} {y}h{w}' for y in (26.2, 29.4) for x, w in spans)
    wheels = ''.join(f'<circle class="body" cx="{x}" cy="38.6" r="3.3"/>' for x in (21, 37, 113, 129))
    return ('<span class="mw-car" id="mw-car" aria-hidden="true" hidden><svg viewBox="0 0 150 44" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" focusable="false">'
            '<path d="M23 6.2h9M51 6.2h9M90 6.2h9M118 6.2h9" stroke-width="2.2"/>'
            '<path class="body" d="M11 8.5h128a5.5 5.5 0 0 1 5.5 5.5v18.5h-139V14A5.5 5.5 0 0 1 11 8.5z"/>'
            f'<path d="{"".join(f"M{x} 22.6h{w}" for x, w in spans)}M60 22.6h30" stroke-width="1"/><path d="{ribs}" stroke-width=".7" opacity=".6"/>'
            f'<path d="{doors}" stroke-width="1"/><g stroke-width=".9">{panes}{windows}</g>'
            '<rect class="body" x="5.5" y="32.5" width="139" height="10.4" stroke="none"/>'      # nothing of the line's stations shows between the wheels
            '<path d="M2 30.5h3.5M144.5 30.5H148"/><path d="M60 32.5v3.6h30v-3.6M15 36.2h28M107 36.2h28" stroke-width="1"/>'
            f'{wheels}</svg><b id="mw-car-no"></b></span>')


def wall(lang):
    t = T[lang]
    tiles, W, HH, span = hang()
    total = sum(len(y['photos']) for y in years)
    stations = ''.join(f'<li><a href="{album(y["year"], lang)}" data-year="{y["year"]}" aria-label="{esc(t["station"].format(y=y["year"], c=count(len(y["photos"]), lang)))}"><b>{y["year"]}</b><span>{len(y["photos"])}</span></a></li>' for y in years)
    lis = ''.join(group(y, lang, False) for y in years)        # no picture of the quiet list is fetched ahead: under the wall it may never be seen
    data = dict(h=WALL['h'], block=WALL['block'], w=W, hh=HH, album=album('{y}', lang), pics=PICS,
                years=[[y['year'], *span[y['year']]] for y in years if y['year'] in span],
                tiles=[[x, top, w, p['id'], p['year'], said(p['d'], 'alt', lang)[0]] + ([p['focus']] if p['focus'] != '50% 50%' else []) for x, top, w, p in tiles])
    labels = {key: t[key] for key in WALL_LABELS}
    body = f'''<main class="page tl mw" id="mw" data-lang="{lang}" data-labels="{esc(json.dumps(labels, ensure_ascii=False))}">
  <a class="back" href="{skull(lang)}" aria-label="{t['skull']}"><img src="assets/skull-thumb.webp" alt="" width="252" height="252"></a>
  <article class="room tl-room mw-room">
    <nav class="al-top mw-top" aria-label="{t["nav"]}"><a href="{de('bio.html') if lang == 'de' else 'bio.html'}#tenerife">← {t["bio"]}</a></nav>
    <header class="tl-head mw-head"><span class="tag">{t["nav"]}</span>
      <h1>{t["h1"]}</h1>
      <p class="tl-lead">{t["lead"]}</p>
      <p class="tag tl-sum">{t["sum_"].format(n=total, y=len(years))}</p>
    </header>
    <section class="mw-wall" id="mw-wall" hidden>
      <div class="mw-view" id="mw-view" tabindex="0" role="group" aria-label="{esc(t["wall"])}"><div class="mw-plane" id="mw-plane"></div></div>
      <div class="mw-dark" id="mw-dark" aria-hidden="true"><i class="mw-lamp" id="mw-lamp"></i></div>
    </section>
    <div class="mw-foot" id="mw-foot">
      <p class="mw-tools"><span class="mw-now tag" id="mw-now" aria-live="polite"></span><span class="tag mw-touch" id="mw-touch" hidden>{t["touch"]}</span>
        <button type="button" id="mw-light" aria-pressed="false" aria-label="{esc(t["light_hint"])}" hidden>{t["light_on"]}</button><button type="button" id="mw-mode" aria-label="{esc(t["calm_hint"])}" hidden>{t["calm"]}</button></p>
      <nav class="metro" id="metro" aria-label="{t["years"]}">{car()}<ol>{stations}</ol></nav>
    </div>
    <ol class="tl-years mw-years" id="mw-years">{lis}</ol>
    <p class="tag tl-notice">{t["notice"]}</p>
  </article>
</main>
<script type="application/json" id="mw-data">{json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")}</script>'''
    path = home(lang)
    head = f'<meta property="og:image" content="{OG}">\n<script src="js/moscow.js"></script>\n'      # the site's own picture: no guest in a link preview, and no list of pictures for
                                                                                                     # search engines. The wall's script stands in the head: it has to know before anything is drawn
    page(path, lang, f'{t["h1"].rstrip(".")} · {t["nav"]} · Chris Helmbrecht', t['desc'].format(n=total, y=len(years)), body, head, (home('en'), home('de')), wall=True)


# ---------------------------------------------------------------- one year: the contact sheet
def who(d):
    """credit: either a bare name, or "Name | https://address" — the photographer's own page."""
    name, _, url = d.get('credit', '').partition('|')
    return name.strip(), url.strip()


def frame(p, y, lang, k):
    t, d, n = T[lang], p['d'], len(y['photos'])
    cap, cl = said(d, 'caption', lang)
    data = ''.join(f' data-{key}="{esc(val)}"' for key, val in (('cap', cap), ('cap-lang', cl if cap and cl != lang else ''), ('place', d.get('place', '')), ('when', d.get('when', '')), ('credit', who(d)[0]), ('credit-url', who(d)[1])) if val)
    return (f'<li class="frame" id="p-{p["id"]}" style="--r:{p["r"]:.4f};--i:{min(k, 16)}"><a href="{p["base"]}-l.webp" data-id="{p["id"]}" data-w="{p["w"]}" data-h="{p["h"]}"{data} aria-label="{esc(t["large"].format(a=p["n"], n=n))}">'
            f'{img(p, y, lang, 290, k < EAGER)}</a><p class="frame-note"><b>{p["n"]:02d}</b>{span(cap, cl, lang)}</p></li>')


def year_page(y, lang):
    t, raw, n = T[lang], y['raw'], len(y['photos'])
    title, tl = said(raw, 'title', lang); text, xl = said(raw, 'text', lang)
    places = [s.strip() for s in raw.get('places', '').split(';') if s.strip()]
    k, sheets = 0, ''
    for part in y['parts']:
        ch = part['chapter']
        if ch:
            ct, ctl = said(ch, 'title', lang); cx, cxl = said(ch, 'text', lang)
            facts = " · ".join(v for v in (ch.get("place", ""), ch.get("when", "")) if v)
            sheets += f'<section class="chapter" id="c-{esc(ch["chapter"])}">{span(ct, ctl, lang, "h2")}{f"<p class=\"tag\">{esc(facts)}</p>" if facts else ""}{span(cx, cxl, lang, "p")}'
        sheets += '<ol class="sheet">' + ''.join(frame(p, y, lang, k + i) for i, p in enumerate(part['photos'])) + '</ol>'
        k += len(part['photos'])
        if ch: sheets += '</section>'
    step = ((f'<a rel="prev" href="{album(y["before"], lang)}" aria-label="{t["prev_year"]}: {y["before"]}">← {y["before"]}</a>' if y['before'] else '') +
            (f'<a rel="next" href="{album(y["after"], lang)}" aria-label="{t["next_year"]}: {y["after"]}">{y["after"]} →</a>' if y['after'] else ''))
    labels = {key: T[lang][key] for key in JS_LABELS}
    body = f'''<main class="page tl tl-album{' mw-album' if MOSCOW else ''}" id="tl-album" data-lang="{lang}" data-year="{y["year"]}"{' data-keep="mw"' if MOSCOW else ''} data-home="{home(lang)}#{y["year"]}"{f' data-after="{y["after"]}" data-after-href="{album(y["after"], lang)}"' if y["after"] else ''} data-labels="{esc(json.dumps(labels, ensure_ascii=False))}">
  <a class="back" href="{skull(lang)}" aria-label="{t['skull']}"><img src="assets/skull-thumb.webp" alt="" width="252" height="252"></a>
  <article class="room tl-room">
    <nav class="al-top" aria-label="{t["nav"]}"><a id="tl-home" href="{home(lang)}#{y["year"]}">← {t["back"]}</a>{picker(lang, y["year"], True)}<span class="al-step">{step}</span></nav>
    <header class="al-head"><span class="tag">{t["nav"]}</span>
      <h1 class="al-no">{y["year"]}</h1>
      {span(title, tl, lang, "p", "al-title")}
      <p class="tag al-facts">{esc(" · ".join(places + [count(n, lang)]))}</p>
      {span(text, xl, lang, "p", "al-text")}
    </header>
    {sheets}
    <nav class="al-foot" aria-label="{t["years"]}"><a href="{home(lang)}#{y["year"]}">← {t["back"]}</a><span class="al-step">{step}</span></nav>
    <p class="tag tl-notice">{t["notice"]}</p>
  </article>
</main>
<dialog class="lb" id="lb" aria-label="{t["dialog"]}">
  <div class="lb-top"><strong>{y["year"]}</strong><span id="lb-count" aria-live="polite"></span><span class="lb-tools"><a id="lb-zoom" target="_blank" rel="noopener" aria-label="{t["full_hint"]}" hidden>{t["full"]}</a><button id="lb-close" type="button">{t["close"]}</button></span></div>
  <div class="lb-view" id="lb-view"><img id="lb-img" alt="" hidden><div class="lb-msg" id="lb-msg" hidden></div><div class="lb-end" id="lb-end" hidden></div></div>
  <button class="lb-arrow" id="lb-prev" type="button" aria-label="{t["prev"]}"><span aria-hidden="true">←</span></button>
  <button class="lb-arrow" id="lb-next" type="button" aria-label="{t["next"]}"><span aria-hidden="true">→</span></button>
  <div class="lb-foot"><p id="lb-cap"></p><p class="tag" id="lb-meta"></p></div>
</dialog>'''
    path = album(y['year'], lang); by_id = {p['id']: p for p in y['photos']}; lead = by_id.get(raw.get('lead', '').strip()) or y['photos'][0]
    shot = lambda p: {k: v for k, v in (('@type', 'ImageObject'), ('contentUrl', f'{SITE}/{p["base"]}-l.webp'), ('thumbnailUrl', f'{SITE}/{p["base"]}-s.webp'), ('width', p['w']), ('height', p['h']), ('caption', said(p['d'], 'caption', lang)[0]),
                                          ('contentLocation', p['d'].get('place', '')), ('creditText', who(p['d'])[0])) if v}
    head = f'<meta property="og:image" content="{SITE}/{lead["base"]}-l.webp">\n' + ld({'@type': 'ImageGallery', '@id': f'{SITE}/{path}', 'url': f'{SITE}/{path}', 'name': f'{y["year"]}' + (f': {title}' if title else ''), 'description': t['desc_year'].format(y=y['year'], c=count(n, lang)),
                'inLanguage': lang, 'temporalCoverage': str(y['year']), 'about': {'@id': ME}, 'image': [shot(p) for p in y['photos']]}, person(), crumbs((t['nav'], home(lang)), (str(y['year']), path), lang=lang)) + '\n'
    if MOSCOW: head = f'<meta property="og:image" content="{OG}">\n'      # as on the wall: no guest in a link preview, no list of pictures for search engines
    page(path, lang, f'{y["year"]} · {t["nav"]} · Chris Helmbrecht', t['desc_year'].format(y=y['year'], c=count(n, lang)), body, head, (album(y['year'], 'en'), album(y['year'], 'de')))


for lang in LANGS:
    if years: (wall if MOSCOW else overview)(lang)
    for y in years: year_page(y, lang)

# ---------------------------------------------------------------- tidy: what is not published is not in the site
if os.path.abspath(OUT) == os.path.abspath('.') and not A.only:
    keep_pages = {album(y['year'], lang) for y in years for lang in LANGS} | ({home(lang) for lang in LANGS} if years else set())
    for f in glob.glob(f'{WHICH}/*.html') + glob.glob(f'{WHICH}/de/*.html') + glob.glob(f'{WHICH}.html'):
        if f.replace(os.sep, '/') not in keep_pages: os.remove(f); print('removed', f)
    keep = {f'{p["base"]}-{s}.webp' for y in years for p in y['photos'] for s in 'sml'}
    for f in glob.glob(f'{PICS}/*/*.webp'):
        if f.replace(os.sep, '/') not in keep: os.remove(f); print('removed', f, '(draft, or no longer in its year\'s document)')
    missing = [f for f in sorted(keep) if not os.path.exists(f)]
    if missing: print(f'{len(missing)} picture files are missing, e.g. {missing[0]}: run scripts/timeline-pictures.py with the originals')
held = sum(len(y['held']) for y in years)
print(f'{WHICH}: ' * MOSCOW + f'{len(years)} years, {sum(len(y["photos"]) for y in years)} photographs' + (f', {held} held back as drafts' if held else '') + (f', {len(gaps)} empty years shown as placeholders' if gaps else ''))
