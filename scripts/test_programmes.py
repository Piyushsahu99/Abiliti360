"""Offline tests for the two-page programme directory."""
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import programmes as p


def page(slug):
    return f'<h2 class="heading-text">Help &amp; support</h2><a class="golink" href="{p.ROOT}/en/{slug}/">More</a>'


class DirectoryTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / 'data.json'
        self.path.write_text('previous')
        for change in (patch.object(p, 'OUTPUT', self.path), patch.object(p.time, 'sleep')):
            change.start()
            self.addCleanup(change.stop)

    def test_combines_pages(self):
        with patch.object(p, 'fetch', side_effect=['User-agent: *', page('first'),
                         page('first') + page('second') + page('unsafe').replace(p.ROOT, 'https://example.org')]):
            p.refresh()
        items = json.loads(self.path.read_text())['items']
        self.assertEqual(len(items), 2)
        self.assertEqual(items[1]['title'], 'Help & support')

    def test_repeated_or_empty_page_preserves_previous(self):
        for bad in ['', page('first')]:
            with patch.object(p, 'fetch', side_effect=['User-agent: *', page('first'), bad]):
                with self.assertRaises(ValueError):
                    p.refresh()
            self.assertEqual(self.path.read_text(), 'previous')

    def test_blocked_directory(self):
        with patch.object(p, 'fetch', return_value='User-agent: *\nDisallow: /en/') as get:
            with self.assertRaises(ValueError):
                p.refresh()
            self.assertEqual(get.call_count, 1)


if __name__ == '__main__':
    unittest.main()
