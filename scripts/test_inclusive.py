import json
import unittest
from datetime import date
from unittest.mock import patch
from urllib.error import HTTPError
import inclusive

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


if __name__ == "__main__":
    unittest.main()
