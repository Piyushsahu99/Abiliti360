"""Index programme links from the public DEPwD scheme directory."""
import json
import re
import time
from html.parser import HTMLParser
from pathlib import Path
from urllib.robotparser import RobotFileParser
from jobs import AGENT, NOW, fetch

ROOT = 'https://depwd.gov.in'
URL = ROOT + '/en/schemes-and-services/'
OUTPUT = Path(__file__).resolve().parents[1] / 'src/hub/programmes.json'


class Directory(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows = {}
        self.heading = False
        self.title = ''

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        classes = (attrs.get('class') or '').split()
        if tag == 'h2' and 'heading-text' in classes:
            self.title = ''
            self.heading = True
        if tag == 'a' and 'golink' in classes and self.title:
            url = attrs.get('href') or ''
            if re.fullmatch(r'https://depwd[.]gov[.]in/en/[a-z0-9-]+/', url):
                self.rows[url] = ' '.join(self.title.split())
            self.title = ''

    def handle_endtag(self, tag):
        if tag == 'h2':
            self.heading = False

    def handle_data(self, data):
        if self.heading:
            self.title += data


def programme_rows():
    rules = RobotFileParser()
    rules.parse(fetch(ROOT + '/robots.txt').splitlines())
    delay = max(2, rules.crawl_delay(AGENT) or 0)
    if delay > 10:
        raise ValueError("Source does not permit bounded crawling")
    items = {}
    for url in [URL, URL + 'page/2/']:
        if not rules.can_fetch(AGENT, url):
            raise ValueError('Crawling disallowed')
        time.sleep(delay)
        page = Directory()
        page.feed(fetch(url))
        if not page.rows or not page.rows.keys() - items.keys():
            raise ValueError('Empty or repeated page. Review the directory layout.')
        items.update(page.rows)
    rows = [dict(title=name, url=url) for url, name in items.items()
            if 'data-strategy-unit' not in url]
    if not rows:
        raise ValueError('No programmes found')
    return rows


def refresh():
    rows = programme_rows()
    tmp = OUTPUT.with_suffix('.tmp')
    tmp.write_text(json.dumps(dict(date=NOW.date().isoformat(), items=rows),
                              indent=2, ensure_ascii=False) + '\n', encoding='utf8')
    tmp.replace(OUTPUT)
    print(len(rows), 'programme links indexed')


if __name__ == '__main__':
    refresh()
