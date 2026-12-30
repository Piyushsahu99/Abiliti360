"""Refresh a small, public, read-only index. No logins or detail-page crawling."""
import hashlib
import json
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.robotparser import RobotFileParser

OUT = Path(__file__).resolve().parents[1] / 'src/opportunities/feed.json'
AGENT = 'Abiliti360Index'
EYE = 'https://www.eyeway.org.in'
BOARDS = {'Cloudflare': 'cloudflare', 'HackerRank': 'hackerrank', 'Twilio': 'twilio', 'Razorpay': 'razorpaysoftwareprivatelimited'}
NOW = datetime.now(timezone.utc)


class DirectOnly(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def fetch(url):
    req = Request(url, headers={'User-Agent': AGENT + '/1.0 (+https://github.com/Piyushsahu99/Abiliti360)'})
    with build_opener(DirectOnly).open(req, timeout=9) as res:
        data = res.read(4_000_001)
        if len(data) > 4_000_000:
            raise ValueError('Response exceeds limit')
        if res.status != 200:
            raise ValueError('Invalid response')
        return data.decode('utf-8')


class Notices(HTMLParser):
    """Only collect listing titles within the ordered job list, never contact data."""
    def __init__(self):
        super().__init__()
        self.rows = []
        self.inside = self.title = self.link = False
        self.row = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = (a.get('class') or '').split()
        if tag == 'ol':
            self.inside = True
        if self.inside and tag == 'li' and 'views-row' in classes:
            self.row = ['', '', '']
        if tag == 'div':
            self.title = 'views-field-title' in classes
        if self.row and tag == 'a' and self.title:
            self.link = True
            self.row[0] = a.get('href') or ''

    def handle_data(self, text):
        if self.row:
            self.row[1 if self.link else 2] += text

    def handle_endtag(self, tag):
        if tag == 'a':
            self.link = False
        if tag == 'div':
            self.title = False
        if tag == 'li' and self.row:
            self.rows.append(self.row)
            self.row = None
        if tag == 'ol':
            self.inside = False


def closing(body):
    end = re.search(r'(?:closing|last) date[^\d]{0,55}(\d{1,2})[./-]+(\d{1,2})[./-]+(\d{4})', body, re.I)
    return datetime(int(end[3]), int(end[2]), int(end[1])).date() if end else None


def notices(html):
    page = Notices()
    page.feed(html)
    if not page.rows:
        raise ValueError('Eyeway listing layout changed')
    for path, title, body in page.rows:
        if not re.fullmatch(r'/\?q=[\w%.-]+', path):
            continue
        posted = re.search(r'Posted:\s*(\d{1,2} [A-Za-z]{3} \d{4})', body)
        if not posted:
            continue
        day = datetime.strptime(posted[1], '%d %b %Y').replace(tzinfo=timezone.utc)
        if not 0 <= (NOW - day).days <= 30:
            continue
        end = closing(body)
        if end and end < NOW.date():
            continue
        yield title, 'India · Posted ' + posted[1], EYE + path


def board_rows(board, payload):
    jobs = payload['jobs']
    if not isinstance(jobs, list):
        raise ValueError('Board layout changed')
    prefix = 'https://job-boards.greenhouse.io/' + board + '/jobs/'
    for job in jobs:
        if not isinstance(job, dict) or not isinstance(job.get('location'), dict):
            continue
        location = job['location'].get('name')
        url = job.get('absolute_url')
        if not all(isinstance(v, str) for v in (location, url, job.get('title'))):
            continue
        if not re.search(r'\b(India|Bengaluru|Bangalore|Mumbai|Hyderabad|Pune|Gurugram|Chennai|Delhi|Noida|Kolkata)\b', location, re.I):
            continue
        match = re.fullmatch(r'https://(?:job-boards|boards)\.greenhouse\.io/' + re.escape(board)
                             + r'/jobs/([0-9]+)(?:\?gh_src=[A-Za-z0-9_-]+)?', url)
        if match and ('id' not in job or str(job['id']) == match[1]):
            yield job['title'], location, prefix + match[1]


def collect(name):
    if name == 'Eyeway':
        robots = RobotFileParser()
        robots.parse(fetch(EYE + '/robots.txt').splitlines())
        url = EYE + '/?q=jobs'
        if not robots.can_fetch(AGENT, url):
            raise ValueError('Access disallowed')
        time.sleep(max(10, robots.crawl_delay(AGENT) or 0))
        rows = notices(fetch(url))
    else:
        board = BOARDS[name]
        payload = json.loads(fetch('https://boards-api.greenhouse.io/v1/boards/' + board + '/jobs'))
        rows = list(board_rows(board, payload))
        if name == 'Cloudflare' and not rows and payload['jobs']:
            raise ValueError('No matching board links or locations')
    records = {}
    for title, location, url in rows:
        title = ' '.join(title.split())
        if not title or len(title) > 180 or len(location) > 120:
            continue
        if name == 'Eyeway':
            if not robots.can_fetch(AGENT, url):
                continue
            time.sleep(max(10, robots.crawl_delay(AGENT) or 0))
            detail = re.sub(r'<[^>]+>', ' ', fetch(url))
            end = closing(' '.join(detail.split()))
            if not end or end < NOW.date():
                continue
            location += ' · Reported closing date ' + end.isoformat()
        key = 'feed-' + hashlib.sha256(url.encode()).hexdigest()[:20]
        records[key] = dict(id=key, title=title, area=location, url=url)
    return dict(date=datetime.now(timezone.utc).date().isoformat(), items=list(records.values()))


def main():
    data = json.loads(OUT.read_text(encoding='utf8')) if OUT.exists() else {}
    failed = False
    with ThreadPoolExecutor(max_workers=2) as pool:
        tasks = {name: pool.submit(collect, name) for name in ['Eyeway', *BOARDS]}
        for name, task in tasks.items():
            try:
                data[name] = task.result()
                print(name, len(data[name]['items']))
            except Exception as exc:
                failed = True
                print(name, 'refresh failed, retaining previous snapshot:', exc, file=sys.stderr)
    if data:
        tmp = OUT.with_suffix('.tmp')
        tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
        tmp.replace(OUT)
    return int(failed)


if __name__ == '__main__':
    sys.exit(main())
