"""Offline checks for the public contribution cards."""

import contextlib
import io
import subprocess
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch
from xml.etree import ElementTree

from tools import refresh


def repo(name, private=False):
    return {"isPrivate": private, "nameWithOwner": name}


def page(prs, next_cursor=None):
    return {
        "commitContributionsByRepository": [],
        "pullRequestContributions": {
            "nodes": [{"pullRequest": {"merged": m, "repository": r}} for r, m in prs],
            "pageInfo": {"hasNextPage": bool(next_cursor), "endCursor": next_cursor},
        },
    }


class Statistics(unittest.TestCase):
    def test_privacy_and_distinct_public_projects(self):
        public, private, profile = repo("org/sample"), repo("secret/repo", True), repo(refresh.PROFILE)
        data = page([(public, True), (repo("org/pr-only"), False), (private, True), (profile, True)])
        data["commitContributionsByRepository"] = [
            {"repository": r, "contributions": {"totalCount": n}}
            for r, n in [(public, 5), (profile, 4), (private, 12)]
        ]
        self.assertEqual(refresh.totals(data), (2, 5, 2, 1))
        self.assertEqual(refresh.totals(page([])), (0, 0, 0, 0))

    def test_request_pagination(self):
        data = [page([(repo("o/x"), True)], "next"), page([(repo("o/y"), False)])]
        with patch.object(refresh, "fetch_page", side_effect=data) as fetch:
            self.assertEqual(refresh.totals(refresh.collect(1, 2)), (2, 0, 2, 1))
            fetch.assert_called_with(1, 2, "next")

    def test_incomplete_data_is_rejected(self):
        with patch.object(refresh, "fetch_page", side_effect=[page([], "a"), page([], "a")]):
            with self.assertRaises(ValueError):
                refresh.collect(1, 2)
        with patch.object(subprocess, "check_output", return_value=b'{"errors":[{}]}'):
            with self.assertRaises(RuntimeError):
                refresh.fetch_page(datetime.now(), datetime.now(), None)
        data = page([])
        data["commitContributionsByRepository"] = [{}] * 100
        with self.assertRaises(ValueError):
            refresh.totals(data)


class Snapshot(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.enter_patch = patch.object(refresh, "ROOT", self.root)
        self.enter_patch.start()
        self.addCleanup(self.enter_patch.stop)
        self.readme = self.root / "README.md"
        self.readme.write_text(
            f"Intro\n{refresh.START}\nold stats\n{refresh.STOP}\nFooter\n", encoding="utf-8"
        )
        (self.root / "assets").mkdir()
        self.start = datetime(2026, 1, 1, tzinfo=timezone.utc)
        self.end = self.start + timedelta(days=7)
        refresh.git("init", "-q", "-b", "main")
        refresh.git("config", "user.name", "Test")
        refresh.git("config", "user.email", "test@example.invalid")
        refresh.git("config", "commit.gpgsign", "false")
        refresh.git("add", "README.md")
        refresh.git("commit", "-qm", "Test fixture")

    def write(self, when, values=(6, 12, 7, 3)):
        with contextlib.redirect_stdout(io.StringIO()):
            refresh.publish(values, self.start, when, commit=True)
        return self.readme.read_text(encoding="utf-8")

    def test_noop_and_versioned_images(self):
        first = self.write(self.end)
        self.assertTrue(first.startswith("Intro\n"))
        self.assertTrue(first.endswith("Footer\n"))
        self.assertIn("代码提交 12", first)
        head = refresh.git("rev-parse", "HEAD")
        images = refresh.git("rev-parse", "HEAD^")
        for path in refresh.CARDS:
            self.assertIn(f"@{images}/{path}", first)
            ElementTree.parse(self.root / path)
        self.assertEqual(first, self.write(self.end + timedelta(minutes=1)))
        self.assertEqual(refresh.git("rev-parse", "HEAD"), head)
        next_day = self.write(self.end + timedelta(days=1))
        self.assertIn("2026.01.09", next_day)
        self.assertIn(images, next_day)
        self.assertEqual(refresh.git("diff", "--name-only", head, "HEAD"), "README.md")
        changed = self.write(self.end + timedelta(days=1), (6, 13, 7, 3))
        self.assertNotIn(images, changed)
        self.assertIn("代码提交 13", changed)
        self.assertEqual(refresh.git("status", "--porcelain"), "")

    def test_invalid_markers_and_local_edits_are_not_published(self):
        self.readme.write_text("Unrelated edit", encoding="utf-8")
        with self.assertRaises(RuntimeError):
            self.write(self.end)
        with self.assertRaises(ValueError):
            refresh.publish((0, 0, 0, 0), self.start, self.end)
        self.assertEqual(self.readme.read_text(encoding="utf-8"), "Unrelated edit")
        self.assertEqual(list((self.root / "assets").iterdir()), [])


if __name__ == "__main__":
    unittest.main()
