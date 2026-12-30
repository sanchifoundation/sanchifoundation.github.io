"""Add a page for every YouTube upload that is not in the library yet.

    python3 scripts/new_videos.py

Reads the channel's public feed. The titles, years and art forms it writes are
guesses from the video's own text, so check them; a page is never overwritten.
shortcut: the feed holds the 15 newest videos, run it more often if you upload more than that in a week.
"""
import html, json, pathlib, re, urllib.request
import xml.etree.ElementTree as ET

CHANNEL = 'UCwdowbdWIRSSR5jJ9mRAWtQ'
OUT = pathlib.Path(__file__).resolve().parent.parent / '_recordings'
FORMS = [  # first match wins; tested on the title, then on the description
    ('Talamaddale', 'ತಾಳಮದ್ದ|talamadd'),
    ('Yakshagana', 'ಯಕ್ಷಗಾನ|yakshagana'),
    ('Theatre songs', 'ರಂಗ ?ಸಂಗೀತ|ರಂಗಗೀತೆ|ranga ?sangeetha|theatre song'),
    ('Music', 'carnatic|hindustani|krishna \\||\\| tm krishna|kriti|ಸಂಗೀತ ಕಛೇರಿ'),
    ('Talks', 'lecture|ಉಪನ್ಯಾಸ|ಮಾತುಕತೆ|maatukate|hejje|ಸಂವಾದ|discussion|conversation'),
    ('Folk and other arts', 'jogerata|ಜೋಗೇರಾಟ|kolata|ಕೋಲಾಟ|gamaka|ಗಮಕ|ಬೊಂಬೆಯಾಟ'),
    ('Films', 'short film|ಕಿರುಚಿತ್ರ'),
    ('Theatre', 'ನಾಟಕ|ರಂಗಪ್ರಯೋಗ|a play|ninasam play'),
]
SERIES = [
    ('Ninasam Theatre Institute', 'theatre institute|ರಂಗಶಿಕ್ಷಣ'),
    ('Ninasam Tirugata', 'tirugata|ತಿರುಗಾಟ'),
    ('Conversations with the arts', 'ಕಲೆಗಳ ಸಂಗಡ|sangada maatukate'),
    ('Ninasam Samskruti Shibira', 'ಸಂಸ್ಕೃತಿ ಶಿಬಿರ|samskruti shibira'),
    ('Sanchi Knowledge Series', 'knowledge series|ಜ್ಞಾನಸರಣಿ'),
    ('Sanchaya Hejje', 'hejje'),
    ('GTN Centenary Confluence', 'gtn'),
]
KN_DIGITS = str.maketrans('೦೧೨೩೪೫೬೭೮೯', '0123456789')


def find(rules, *texts):
    for text in texts:
        for name, pattern in rules:
            if re.search(pattern, text, re.I):
                return name


def page(video, title, description, uploaded):
    """Return the recording page for one video. `uploaded` is YYYY-MM-DD."""
    description = re.sub(r'(Hashtags:\s*)?(#\S+\s*)+$', '', description or '', flags=re.M).strip()
    parts = [p.strip() for p in title.split('|') if p.strip()]
    english = [p for p in parts if re.search('[A-Za-z]{3}', p)]
    kannada = [p for p in parts if p not in english]
    text = title + '\n' + description
    year = re.search(r'(?<!\d)(19[5-9]\d|20\d\d)(?!\d)', text.translate(KN_DIGITS))
    series = find(SERIES, title, description)
    front = {
        'title': ' | '.join(english) or title,
        'title_kn': ' | '.join(kannada) if english else None,
        'youtube': video,
        'form': 'Talks' if series == 'Conversations with the arts' else find(FORMS, title, description),
        'series': series,
        'year': int(year[1]) if year else None,
        'date': uploaded,
        'uploaded': uploaded,
        'permalink': f'/recordings/{video}/',
        'description': re.sub(r'\s+', ' ', description)[:160] or None,
    }
    lines = [f'{k}: {json.dumps(v, ensure_ascii=False)}' for k, v in front.items() if v]
    # YouTube text is shown as text: escape HTML, and Liquid so it cannot break the build.
    safe = html.escape(description).replace('{', '&#123;').replace('}', '&#125;')
    body = ''.join('<p>' + p.strip().replace('\n', '<br>\n') + '</p>\n' for p in re.split(r'\n\s*\n', safe) if p.strip())
    return '---\n' + '\n'.join(lines) + '\n---\n' + body


def known():
    return {m[1] for f in OUT.iterdir() if (m := re.search(r'^youtube: "([^"]+)"', f.read_text('utf8'), re.M))}


def add(video, title, description, uploaded):
    if not re.fullmatch(r'[\w-]{11}', video):
        raise ValueError(f'bad video id {video!r}')
    # Ids differ by case only at times, and some disks ignore case: keep the date in the name.
    path = OUT / f'{uploaded}-{video}.html'
    path.write_text(page(video, title, description, uploaded), 'utf8')
    print('added', path.name, title)


def main():
    ns = {'a': 'http://www.w3.org/2005/Atom', 'y': 'http://www.youtube.com/xml/schemas/2015', 'm': 'http://search.yahoo.com/mrss/'}
    with urllib.request.urlopen(f'https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL}', timeout=30) as r:
        feed = ET.fromstring(r.read())
    have = known()
    for e in feed.findall('a:entry', ns):
        video = e.findtext('y:videoId', '', ns)
        if video not in have:
            add(video, e.findtext('a:title', '', ns), e.findtext('m:group/m:description', '', ns), e.findtext('a:published', '', ns)[:10])


if __name__ == '__main__':
    main()
