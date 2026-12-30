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
    "GiftAbled job fair": "https://jobs.giftabled.org/job-fair/",
    "Abilities India Expo": "https://abilitiesindiaexpo.com/programs/job-seeker/",
    "IAAP India conference": "https://iaapchapters.org/india/events/digital-inclusive-tech-india-conference-2027/",
    "NPTEL accessibility": "https://nptel.ac.in/courses/107106858?semester=jan2027",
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


# Narrow adapters for individual organiser pages whose dates are published in
# visible text, not JSON-LD. Never infer dates from the rest of a website.
class VisibleText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.skip = []

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "template", "noscript", "head", "footer", "nav", "aside"):
            self.skip.append(tag)

    def handle_endtag(self, tag):
        if self.skip and tag == self.skip[-1]:
            self.skip.pop()

    def handle_data(self, data):
        if not self.skip:
            self.parts.append(data)


MONTH = r"Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?"
DAY = rf"\d{{1,2}}(?:st|nd|rd|th)?\s+(?:{MONTH})\s+20\d{{2}}"
SEP = r"\s*[–—-]\s*"


def written_day(value):
    value = re.sub(r"(\d)(?:st|nd|rd|th)\b", r"\1", value, flags=re.I)
    for fmt in ("%d %B %Y", "%d %b %Y"):
        try:
            return datetime.strptime(value, fmt).date()
        except ValueError:
            pass
    return None


def unique_match(pattern, text):
    # Repeated identical information is fine; conflicting announcements are not.
    values = set(re.findall(pattern, text, re.I))
    return next(iter(values)) if len(values) == 1 else None


def parse_organiser(name, body, today):
    page = VisibleText()
    page.feed(body)
    page.close()
    text = " ".join(" ".join(page.parts).split())
    # Require a standalone status, not historical or early-bird copy.
    status = r"(?:this |current )?(?:event|job fair|conference|course|enrolment|registration)\s+(?:is\s+|has been\s+)?(?:cancelled|canceled|postponed|closed)[.!]?"
    if any(re.fullmatch(status, " ".join(part.split()), re.I) for part in page.parts):
        return []
    start = end = None
    kind = "event"
    if name == "GiftAbled job fair":
        if not re.search(r"Delhi Job Fair", text, re.I) or not re.search(r"Location\s*Delhi\b", text, re.I):
            raise ValueError("Organiser layout changed")
        value = unique_match(rf"\bDate\s*({DAY})\s*Time\b", text)
        start = end = written_day(value) if value else None
        title, category, area = "GiftAbled Delhi Job Fair", "Job fairs", "Delhi"
    elif name == "Abilities India Expo":
        if not re.search(r"Job Fair\s*[–—-]\s*Job Seeker", text, re.I) or not re.search(r"Location:\s*KTPO, Bengaluru", text, re.I):
            raise ValueError("Organiser layout changed")
        value = unique_match(rf"Event dates:\s*(\d{{1,2}}(?:\s+(?:{MONTH})(?:\s+20\d{{2}})?)?){SEP}({DAY})\s*Location:", text)
        if value:
            first, last = value
            missing = last.split()[len(first.split()):]
            start = written_day(" ".join([first, *missing]))
            end = written_day(last)
        title, category, area = "Abilities India Expo · Job Fair", "Job fairs", "Bengaluru"
    elif name == "IAAP India conference":
        if "Digital Inclusive Tech India Conference 2027" not in text or "Chinchwad, Pune" not in text:
            raise ValueError("Organiser layout changed")
        value = unique_match(rf"Date:\s*(?:[A-Za-z]+,\s*)?({DAY})\s*Time:", text)
        start = end = written_day(value) if value else None
        title, category, area = "Digital Inclusive Tech India Conference 2027", "Events", "Pune, Maharashtra"
    elif name == "NPTEL accessibility":
        if "Digital Accessibility" not in text or not re.search(r"\b(?:Jan(?:uary)? 2027|Course timeline)\b", text, re.I):
            raise ValueError("Organiser layout changed")
        value = unique_match(rf"Enrolment window\s*({DAY}){SEP}({DAY})\s*Exam window", text)
        if value:
            start, end = map(written_day, value)
        if end and (end.year, end.month) != (2027, 1):
            raise ValueError("Unexpected course session")
        title, category, area = "Digital Accessibility · January 2027", "Certification", "Online"
        kind = "enrolment"
    else:
        raise ValueError("Unknown organiser adapter")
    if not start or not end or end < start:
        raise ValueError("Missing or ambiguous date; retain previous snapshot")
    if end < today or end > today + timedelta(days=366):
        return []
    fee = "unknown"
    if name == "Abilities India Expo" and re.search(r"no fee to register or to take part in the Job Fair", text, re.I):
        fee = "free"
    if name == "NPTEL accessibility" and re.search(r"Enrol for free", text, re.I):
        fee = "free learning"
    return [dict(title=title, category=category, area=area, fee=fee, dateKind=kind,
                 url=INCLUSIVE_SOURCES[name], start=start.isoformat(), end=end.isoformat())]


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
    body = fetch(source)
    today = datetime.now(IST).date()
    if name in ("GiftAbled job fair", "Abilities India Expo", "IAAP India conference", "NPTEL accessibility"):
        return parse_organiser(name, body, today)
    return parse_inclusive(source, body, today)
