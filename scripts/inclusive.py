"""Read only explicitly dated public structured notices on fixed organiser pages."""
import json
import re
import time
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
from urllib.parse import urlsplit, urljoin
from urllib.error import HTTPError
from urllib.robotparser import RobotFileParser
from jobs import AGENT, fetch

INCLUSIVE_SOURCES = {
    "APD events": "https://yestoaccess.in/events/",
    "Vision-Aid events": "https://visionaidindia.org/events/",
    "EnAble India vacancies": "https://www.enableindia.org/get-involved/",
    "DEPwD notices": "https://depwd.gov.in/en/whats-new-2/",
    "ATF opportunities": "https://atflabs.org/acceleration-program/",
}
IST = timezone(timedelta(hours=5, minutes=30))


class StructuredNotices(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.value = None
        self.invalid = False

    def handle_starttag(self, tag, attrs):
        if tag == "script" and dict(attrs).get("type") == "application/ld+json":
            if self.value is not None:
                self.invalid = True
            self.value = ""

    def handle_data(self, data):
        if self.value is not None:
            self.value += data

    def handle_endtag(self, tag):
        if tag == "script" and self.value is not None:
            try:
                self.parts.append(json.loads(self.value))
            except (ValueError, RecursionError):
                self.invalid = True
            self.value = None


def notice_nodes(value, depth=0):
    if depth > 12:
        return
    if isinstance(value, list):
        for child in value:
            yield from notice_nodes(child, depth + 1)
    elif isinstance(value, dict):
        yield value
        for key in ("@graph", "mainEntity", "itemListElement", "item", "subEvent"):
            if key in value:
                yield from notice_nodes(value[key], depth + 1)


def explicit_day(value):
    # No guessing from yearless dates, publication dates, or relative wording.
    if not isinstance(value, str) or not re.fullmatch(
            r"\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?", value):
        return None
    try:
        date = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return (date.astimezone(IST) if date.tzinfo else date).date()
    except ValueError:
        return None


def same_origin_url(source, value):
    if not isinstance(value, str) or re.search(r"[\s\\]", value):
        return None
    try:
        url = urljoin(source, value)
        parsed = urlsplit(url)
        if (parsed.scheme != "https" or parsed.netloc != urlsplit(source).netloc
                or parsed.fragment or len(url) > 300):
            return None
        return url
    except ValueError:
        return None


def category_for(title):
    checks = [
        ("Hackathons", r"hackathon|makeathon|competition|challenge"),
        ("Equipment camps", r"camp\b|shivir"),
        ("Job fairs", r"job fair|rozgar|placement drive|recruitment fair"),
        ("Startup & entrepreneurship", r"startup|start-up|entrepreneur|accelerator"),
        ("Book & education fairs", r"book fair|education fair|exhibition"),
        ("Certification", r"certificat"),
        ("Free learning", r"free.*(?:course|bootcamp|training)|(?:course|bootcamp|training).*free"),
        ("Workshops", r"workshop|webinar|training|bootcamp"),
    ]
    return next((category for category, pattern in checks
                 if re.search(pattern, title, re.I)), "Events")


def parse_inclusive(source, body, today):
    page = StructuredNotices()
    page.feed(body)
    page.close()
    if page.invalid or page.value is not None:
        raise ValueError("Malformed structured source; retain previous snapshot")
    rows = {}
    for part in page.parts:
        for node in notice_nodes(part):
            types = node.get("@type", [])
            types = [types] if isinstance(types, str) else types
            if not isinstance(types, list):
                continue
            is_job = "JobPosting" in types
            is_event = any(t in ("Event", "EducationEvent", "BusinessEvent", "ExhibitionEvent",
                                  "Festival", "SocialEvent") for t in types)
            if not is_job and not is_event:
                continue
            title = node.get("title" if is_job else "name")
            if not isinstance(title, str):
                continue
            title = " ".join(title.split())
            if not title or len(title) > 180 or re.search(r"[<>\x00-\x1f\u202a-\u202e]", title):
                continue
            url = same_origin_url(source, node.get("url"))
            if not url:
                continue
            if is_job:
                end = explicit_day(node.get("validThrough"))
                start = None
            else:
                status = node.get("eventStatus", "")
                if status and status not in ("https://schema.org/EventScheduled", "http://schema.org/EventScheduled", "EventScheduled"):
                    continue
                start = explicit_day(node.get("startDate"))
                end = explicit_day(node.get("endDate")) if node.get("endDate") else start
                if not start or not end or end < start:
                    continue
            if not end or end < today or end > today + timedelta(days=366):
                continue
            rows[url] = dict(title=title, url=url, category="Jobs" if is_job else category_for(title),
                             end=end.isoformat(), start=start.isoformat() if start else "")
    return list(rows.values())


def inclusive_rows(name):
    source = INCLUSIVE_SOURCES[name]
    root = "https://" + urlsplit(source).netloc
    robots = RobotFileParser()
    try:
        robots.parse(fetch(root + "/robots.txt").splitlines())
    except HTTPError as error:
        # Only a definite 404 means there is no robots policy. Do not crawl
        # on a timeout, 403, 429, or server error.
        if error.code != 404:
            raise
        robots.parse([])
    delay = max(2, robots.crawl_delay(AGENT) or 0)
    if not robots.can_fetch(AGENT, source) or delay > 10:
        raise ValueError("Source does not permit bounded crawling")
    time.sleep(delay)
    return parse_inclusive(source, fetch(source), datetime.now(IST).date())
