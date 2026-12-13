"""Offline checks for parsing, boundaries and last-good snapshots."""
import json
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch

import jobs


class IndexTests(unittest.TestCase):
    def test_board_locations_links_and_duplicates(self):
        url = 'https://job-boards.greenhouse.io/twilio/jobs/123'
        def row(city, link):
            return dict(location=dict(name=city), title='Analyst', absolute_url=link)
        payload = dict(jobs=[row('Remote - India', url), row('Remote - India', url),
                             row('USA', url + '4'), row('Mumbai', 'https://example.org/')])
        with patch.object(jobs, 'fetch', return_value=json.dumps(payload)):
            records = jobs.collect('Twilio')['items']
        self.assertEqual([r['url'] for r in records], [url])

    def test_notices(self):
        html = """<ol><li class="views-row"><div class="views-field-title">
        <a href="/?q=sample">Sample role</a></div>Posted: 12 Dec 2026</li></ol>"""
        with patch.object(jobs, 'NOW', datetime(2026,12,13,tzinfo=timezone.utc)), \
             patch.object(jobs.time, 'sleep') as sleep:
            for date, count in [('12/12/2026',0), ('13.12.2026',1), ('unknown',0)]:
                with patch.object(jobs, 'fetch', side_effect=[
                        'User-agent: *\nCrawl-delay: 12', html, 'Closing Date of Application: '+date]):
                    self.assertEqual(len(jobs.collect('Eyeway')['items']), count)
                sleep.assert_called_with(12)
            with patch.object(jobs, 'fetch', return_value='User-agent: *\nDisallow: /') as read:
                with self.assertRaises(ValueError):
                    jobs.collect('Eyeway')
                self.assertEqual(read.call_count, 1)

    def test_failure_preserves_previous_records(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(jobs, 'OUT', Path(folder)/'index.json'):
            original = {'Eyeway':dict(date='2026-01-01', items=[])}
            jobs.OUT.write_text(json.dumps(original))
            def fake(name):
                if name == 'Eyeway':
                    raise TimeoutError('simulated')
                return dict(date='2026-02-01', items=[])
            with patch.object(jobs, 'collect', side_effect=fake):
                self.assertEqual(jobs.main(), 1)
            new = json.loads(jobs.OUT.read_text())
            self.assertEqual(new['Eyeway'], original['Eyeway'])
            self.assertIn('Twilio', new)


if __name__ == '__main__':
    unittest.main()
