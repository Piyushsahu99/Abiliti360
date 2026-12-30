import json
import unittest
from datetime import date
from unittest.mock import patch
from urllib.error import HTTPError
import inclusive
import jobs

SOURCE = inclusive.INCLUSIVE_SOURCES["APD events"]
DAY = date(2026, 12, 29)


def html(*nodes):
    return '<script type="application/ld+json">' + json.dumps({"@graph": nodes}) + "</script>"


class InclusiveTests(unittest.TestCase):
    def event(self, **fields):
        return dict({"@type": "Event", "name": "Accessible workshop",
                     "url": SOURCE + "workshop/", "startDate": "2027-01-02"}, **fields)

    def test_event_dedup_and_category(self):
        rows = inclusive.parse_inclusive(SOURCE, html(self.event(), self.event()), DAY)
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["category"], "Workshops")
        self.assertEqual(rows[0]["end"], "2027-01-02")

    def test_past_missing_cancelled_or_bad_dates(self):
        nodes = [self.event(startDate="2026-12-28"), self.event(startDate="Jan 2"),
                 self.event(eventStatus="https://schema.org/EventCancelled"),
                 self.event(startDate="2027-02-30"), self.event(endDate="2027-01-01")]
        self.assertEqual(inclusive.parse_inclusive(SOURCE, html(*nodes), DAY), [])

    def test_no_external_or_credential_urls(self):
        nodes = [self.event(url=u) for u in ["https://evil.example/events/",
                 "https://yestoaccess.in.evil.example/a", "https://user@yestoaccess.in/a",
                 "http://yestoaccess.in/a", "https://yestoaccess.in:443/a"]]
        self.assertEqual(inclusive.parse_inclusive(SOURCE, html(*nodes), DAY), [])

    def test_jobs_require_valid_through(self):
        job = {"@type":"JobPosting", "title":"Accessibility specialist", "url":SOURCE+"jobs/"}
        self.assertEqual(inclusive.parse_inclusive(SOURCE, html(job), DAY), [])
        job["validThrough"] = "2027-01-04T12:00:00+05:30"
        self.assertEqual(inclusive.parse_inclusive(SOURCE, html(job), DAY)[0]["category"], "Jobs")

    def test_robots_disallowed(self):
        with patch.object(inclusive, "fetch", return_value="User-agent: *\nDisallow: /") as fetch:
            with self.assertRaises(ValueError):
                inclusive.inclusive_rows("APD events")
            self.assertEqual(fetch.call_count, 1)

    def test_robots_and_bounded_fetch(self):
        with patch.object(inclusive, "fetch", side_effect=["User-agent: *\nAllow: /", html(self.event(startDate="2099-01-01"))]) as fetch, patch.object(inclusive.time, "sleep"):
            self.assertEqual(inclusive.inclusive_rows("APD events"), [])
            self.assertEqual(fetch.call_count, 2)

    def test_missing_robots_only_404(self):
        for code in (404, 403, 429, 503):
            error = HTTPError(SOURCE, code, "fixture", {}, None)
            with patch.object(inclusive, "fetch", side_effect=[error, html()]) as fetch, patch.object(inclusive.time, "sleep"):
                if code == 404:
                    self.assertEqual(inclusive.inclusive_rows("APD events"), [])
                    self.assertEqual(fetch.call_count, 2)
                else:
                    with self.assertRaises(HTTPError):
                        inclusive.inclusive_rows("APD events")
                    self.assertEqual(fetch.call_count, 1)

    def test_malformed_structured_source_is_not_empty_success(self):
        for broken in ('<script type="application/ld+json">{', '<script type="application/ld+json">{</script>', '<script type="application/ld+json">{' + html(self.event())):
            with self.assertRaises(ValueError):
                inclusive.parse_inclusive(SOURCE, broken, DAY)

    def test_unstructured_data_not_guessed(self):
        self.assertEqual(inclusive.parse_inclusive(SOURCE, "<h2>Next workshop</h2><p>Tomorrow</p>", DAY), [])

    def test_ist_day(self):
        self.assertEqual(inclusive.explicit_day("2026-12-28T23:30:00Z"), DAY)


# Minimal synthetic fixtures model the public page labels; not live fetch
# evidence. Data facts were independently checked on the organiser pages.
FIXTURES = {
    "GiftAbled job fair": "<h2>Date</h2><p>26th Feb 2027</p><h2>Time</h2><p>10 AM</p><h2>Location</h2><p>Delhi</p><h1>Delhi Job Fair</h1>",
    "Abilities India Expo": "<h1>Job Fair — Job Seeker</h1><p>Event dates: 12 – 14 April 2027</p><p>Location: KTPO, Bengaluru</p><p>There is no fee to register or to take part in the Job Fair.</p>",
    "IAAP India conference": "<h1>Digital Inclusive Tech India Conference 2027</h1><p>Date: Saturday, 23 January 2027</p><p>Time: 8 AM</p><p>Chinchwad, Pune</p>",
    "NPTEL accessibility": "<h1>Digital Accessibility</h1><h2>Course timeline</h2><span>Enrolment window</span><span>14 Dec 2026 – 25 Jan 2027</span><span>Exam window</span><span>24 Apr 2027</span><a>Enrol for free</a>",
}


class OrganiserTests(unittest.TestCase):
    def test_all_four_source_adapters(self):
        expected = [
            ("GiftAbled job fair", "2027-02-26", "2027-02-26", "Delhi", "unknown", "event"),
            ("Abilities India Expo", "2027-04-12", "2027-04-14", "Bengaluru", "free", "event"),
            ("IAAP India conference", "2027-01-23", "2027-01-23", "Pune, Maharashtra", "unknown", "event"),
            ("NPTEL accessibility", "2026-12-14", "2027-01-25", "Online", "free learning", "enrolment"),
        ]
        for name, start, end, area, fee, kind in expected:
            with self.subTest(name=name):
                row, = inclusive.parse_organiser(name, FIXTURES[name], DAY)
                self.assertEqual((row["start"], row["end"], row["area"], row["fee"], row["dateKind"]),
                                 (start, end, area, fee, kind))
                self.assertEqual(row["url"], inclusive.INCLUSIVE_SOURCES[name])

    def test_nptel_without_timeline_heading(self):
        name = "NPTEL accessibility"
        body = FIXTURES[name].replace("Course timeline", "Course duration 12 weeks")
        row, = inclusive.parse_organiser(name, body, DAY)
        self.assertEqual(row["end"], "2027-01-25")
        for bad in (body.replace("25 Jan", "25 Feb"), body.replace("Digital Accessibility", "Other"),
                    body + body.replace("25 Jan", "26 Jan")):
            with self.assertRaises(ValueError):
                inclusive.parse_organiser(name, bad, DAY)

    def test_board_url_normalisation(self):
        url = "https://job-boards.greenhouse.io/cloudflare/jobs/123"
        def rows(link):
            job = dict(id=123, location=dict(name="Mumbai"), title="Example", absolute_url=link)
            return list(jobs.board_rows("cloudflare", {"jobs": [None, {}, job]}))
        for link in (url, url.replace("job-boards", "boards"), url + "?gh_src=ref_123"):
            self.assertEqual(rows(link), [("Example", "Mumbai", url)])
        for link in (url + "4", url + "?next=evil", url.replace(".io/", ".io.invalid/"),
                     url.replace("cloudflare", "other"), url.replace("https:", "http:")):
            self.assertEqual(rows(link), [])

    def test_expired_and_cancelled(self):
        for name, body in FIXTURES.items():
            self.assertEqual(inclusive.parse_organiser(name, body, date(2027, 5, 1)), [])
            self.assertEqual(inclusive.parse_organiser(name, body + "<p>Registration closed</p>", DAY), [])

    def test_missing_or_hidden_dates_fail(self):
        for name, body in FIXTURES.items():
            with self.assertRaises(ValueError):
                inclusive.parse_organiser(name, "<script>" + body + "</script>", DAY)
            with self.assertRaises(ValueError):
                inclusive.parse_organiser(name, body.replace("2027", "next year"), DAY)

    def test_conflicting_dates_fail(self):
        name = "GiftAbled job fair"
        with self.assertRaises(ValueError):
            inclusive.parse_organiser(name, FIXTURES[name] + "<p>Date 27 Feb 2027 Time</p>", DAY)

    def test_background_copy_does_not_cancel_event(self):
        name = "GiftAbled job fair"
        for extra in ("<footer>Registration closed</footer>", "<p>Early-bird registration closed yesterday</p>", "<p>Was registration closed last year?</p>"):
            self.assertEqual(len(inclusive.parse_organiser(name, FIXTURES[name] + extra, DAY)), 1)

    def test_month_and_year_boundaries(self):
        name = "Abilities India Expo"
        for dates, expected in [("1 Feb – 5 Mar 2027", "2027-02-01"), ("31 Dec 2026 – 2 Jan 2027", "2026-12-31")]:
            body = FIXTURES[name].replace("12 – 14 April 2027", dates)
            self.assertEqual(inclusive.parse_organiser(name, body, DAY)[0]["start"], expected)

    def test_fee_not_inferred(self):
        name = "Abilities India Expo"
        body = FIXTURES[name].replace("There is no fee to register or to take part in the Job Fair.", "Ask us about prices")
        row, = inclusive.parse_organiser(name, body, DAY)
        self.assertEqual(row["fee"], "unknown")

    def test_adapter_respects_robots(self):
        name = "GiftAbled job fair"
        with patch.object(inclusive, "fetch", return_value="User-agent: *\nDisallow: /") as fetch:
            with self.assertRaises(ValueError):
                inclusive.inclusive_rows(name)
            self.assertEqual(fetch.call_count, 1)


if __name__ == "__main__":
    unittest.main()
