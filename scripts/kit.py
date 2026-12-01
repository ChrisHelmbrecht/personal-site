"""Shared helper: the "What I bought" / recommendations box (aside.kit, styled in css/blog.css) for an article's HTML."""
NOTE = dict(de='Affiliate-Links: Als Amazon-Partner verdiene ich an qualifizierten Verkäufen. Für dich ändert sich am Preis nichts.',
            en='Affiliate links: as an Amazon Associate I earn from qualifying purchases. The price stays the same for you.')
CTA = dict(de='Bei Amazon ansehen', en='View on Amazon')
def kit(lang, label, heading, items, kid):
    li = ''.join(f'<li><a href="{u}" target="_blank" rel="sponsored nofollow noopener"><span class="kit-name">{n}</span>'
                 f'<span class="kit-what">{w}</span><span class="kit-go">{CTA[lang]} ↗</span></a></li>' for n, w, u in items)
    return (f'<aside class="kit" aria-labelledby="{kid}"><p class="kit-label">{label}</p><h2 id="{kid}">{heading}</h2>'
            f'<ul class="kit-list">{li}</ul><p class="kit-note">{NOTE[lang]}</p></aside>\n')
