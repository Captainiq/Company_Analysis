"""Build static study summaries only from the validated public copy in the Pages staging directory."""
from collections import Counter
from html import escape
import json
from pathlib import Path
import re
import sys
from urllib.parse import quote

SITE = 'https://captainiq.github.io/Company_Analysis/'
STAGES = ['Screening', 'Why it fell', 'Valuation', 'KPI trends', 'Event log',
          'Catalyst timeline', 'Recovery Assessment']


def page(path, title, description, content):
    url = SITE + path
    title = escape(title + ' | Panapetty')
    description = escape(description)
    root = '../' * path.count('/')
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>{title}</title><meta name="description" content="{description}">
<link rel="canonical" href="{url}"><meta property="og:url" content="{url}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{description}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Panapetty">
<meta name="twitter:card" content="summary"><link rel="stylesheet" href="{root}assets/directory.css">
</head><body><header><nav><a href="{root}">Panapetty</a>
<a href="{root}research/">Research</a><a href="{root}#watchlist">Watchlist</a></nav></header>
<main>{content}</main>
<footer>VFTC Research · Indian equities<br>Published research for information only. Estimates are uncertain. This is not investment advice.</footer>
</body></html>
"""


def build(dest):
    # Ship only named static assets. Never copy data or backups from the project root.
    from shutil import copyfile
    assets = Path(__file__).resolve().parents[1] / 'assets'
    (dest / 'assets').mkdir(exist_ok=True)
    for filename in ('swing-core.js', 'swing-data.js', 'swing.js', 'swing.css', 'v7.css', 'v7.js', 'snapshot.js', 'stages7.js', 'stages7.css', 'tracking7.js', 'monitoring7.js', 'monitoring7.css', 'reviews7.js', 'values7.js', 'calendar7.js', 'final7.css'):
        if (assets / filename).resolve() != (dest / 'assets' / filename).resolve():
            copyfile(assets / filename, dest / 'assets' / filename)
    source = dest / 'public-data.json'
    data = json.loads(source.read_text(encoding='utf-8')) if source.exists() else {}
    entries = []
    urls = [SITE, SITE + 'research/']
    directory = dest / 'research'
    directory.mkdir(exist_ok=True)
    rows = data.get('watchlist', [])
    keys = [(r['ticker'] or r['company']).strip() for r in rows]
    slugs = [re.sub('[^a-z0-9]+', '-', key.lower()).strip('-') for key in keys]
    counts = Counter(slugs)
    for i, d in enumerate(data.get('details', [])):
        r = rows[i]
        slug = slugs[i]
        # Index only complete, unambiguous studies cleared for publication.
        if not slug or counts[slug] > 1 or r['progress'] != len(STAGES) or d.get('coverage', 'Published') != 'Published':
            continue
        name = r['company'] or r['ticker']
        sector = r['sector'] or 'Indian equities'
        path = f'research/{slug}/'
        url = '../../#research/' + quote(keys[i], safe="!'()*-._~")
        title = name + ' stock research' + (' (' + r['ticker'] + ')' if r['ticker'] else '')
        description = f'Explore {name} in {sector}. Review the reasons for the decline, business KPIs, valuation method and reported catalysts in this Indian equity study.'
        content = f'<p class="kicker">{escape(sector)} · {escape(r["ticker"])}</p><h1>{escape(name)}</h1>'
        content += f'<p>Research date · {escape(r["researchDate"] or "Pending")} &nbsp; {r["progress"]}/7 stages complete</p>'
        content += f'<a class="primary" href="{url}">Open the full study →</a>'
        for label, key in [('Recovery status', 'finalRecovery'), ('Recovery assessment', 'recoveryAssessment'), ('Rerating thesis', 'reratingCatalyst'),
                           ('Valuation method', 'method'), ('Research team', 'analystName'),
                           ('Disclosures', 'disclosure')]:
            if d.get(key, '').strip():
                content += f'<h2>{label}</h2><p>{escape(d[key])}</p>'
        content += '<h2>Explore the research</h2><ol>' + ''.join(
            f'<li><a href="{url}/{j}">{stage}</a></li>' for j, stage in enumerate(STAGES, 1)) + '</ol>'
        dest_path = dest / path
        dest_path.mkdir(exist_ok=True)
        (dest_path / 'index.html').write_text(page(path, title, description, content), encoding='utf-8')
        urls.append(SITE + path)
        entries.append((sector, name, slug))
    content = '<p class="kicker">VFTC Research</p><h1>Indian equity research</h1>'
    content += '<p>Browse completed studies by sector or explore the <a href="../#watchlist">watchlist</a>.</p>'
    for sector, name, slug in sorted(entries):
        content += f'<a class="row" href="{slug}/"><span>{escape(sector)}</span><strong>{escape(name)} →</strong></a>'
    (directory / 'index.html').write_text(page('research/', 'Indian equity research by sector',
        'Read Panapetty company studies, valuation methods, operating evidence and catalysts by sector.', content),
        encoding='utf-8')
    sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    sitemap += ''.join(f'<url><loc>{escape(url)}</loc></url>\n' for url in urls) + '</urlset>\n'
    (dest / 'sitemap.xml').write_text(sitemap, encoding='utf-8')
    print(f'Generated {len(entries)} company pages and the research directory')


if __name__ == '__main__':
    build(Path(sys.argv[1]))

