from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import unittest

from app import app


class SiteMarkup(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.anchor_targets = []
        self.tariffs = Counter()
        self.booking_links = Counter()
        self.options = Counter()

    def handle_starttag(self, tag, attrs):
        self._record(tag, dict(attrs))

    def handle_startendtag(self, tag, attrs):
        self._record(tag, dict(attrs))

    def _record(self, tag, attrs):
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag == "a" and attrs.get("href", "").startswith("#"):
            self.anchor_targets.append(attrs["href"][1:])
        key = attrs.get("data-tariff")
        if not key:
            return
        if tag == "article":
            self.tariffs[key] += 1
        elif tag == "a" and "data-open-booking" in attrs:
            self.booking_links[key] += 1
        elif tag == "option":
            self.options[key] += 1


class SiteTests(unittest.TestCase):
    def test_fragment_links_are_unique_and_resolve(self):
        page = SiteMarkup()
        page.feed((Path(app.root_path) / "index.html").read_text(encoding="utf-8"))
        self.assertEqual(len(page.ids), len(set(page.ids)))
        self.assertEqual(set(page.anchor_targets) - set(page.ids), set())

    def test_each_tariff_connects_to_one_booking_option(self):
        page = SiteMarkup()
        page.feed((Path(app.root_path) / "index.html").read_text(encoding="utf-8"))
        self.assertTrue(page.tariffs)
        self.assertTrue(all(count == 1 for count in page.tariffs.values()))
        self.assertEqual(page.tariffs, page.booking_links)
        self.assertEqual(page.tariffs, page.options)

    def test_flask_serves_the_site_and_assets(self):
        with app.test_client() as client:
            for path in ("/", "/index.html", "/style.css", "/site-theme-v3.css",
                         "/experience.css", "/site-theme-v3.js", "/assets/profile-photo.jpg"):
                with self.subTest(path=path):
                    response = client.get(path)
                    self.assertEqual(response.status_code, 200)
                    response.close()
            for path in ("/app.py", "/.git/config", "/assets/../app.py"):
                with self.subTest(path=path):
                    response = client.get(path)
                    self.assertEqual(response.status_code, 404)
                    response.close()


if __name__ == "__main__":
    unittest.main()
