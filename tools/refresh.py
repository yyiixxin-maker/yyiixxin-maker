"""Refresh the public, year-to-date GitHub cards with Python 3.10+ and gh."""

import argparse
import json
import re
import subprocess
from time import sleep
from datetime import datetime, timezone
from pathlib import Path

OWNER = "yyiixxin-maker"
ROOT = Path(__file__).resolve().parents[1]
PROFILE = f"{OWNER}/{OWNER}"
CDN = f"https://cdn.jsdelivr.net/gh/{PROFILE}"
CARDS = ("assets/activity.svg", "assets/pulls.svg")
START = "<!-- snapshot -->"
STOP = "<!-- /snapshot -->"
QUERY = """
query($login: String!, $start: DateTime!, $end: DateTime!, $cursor: String) {
  user(login: $login) {
    contributionsCollection(from: $start, to: $end) {
      commitContributionsByRepository(maxRepositories: 100) {
        repository { nameWithOwner isPrivate }
        contributions { totalCount }
      }
      pullRequestContributions(first: 100, after: $cursor) {
        pageInfo { hasNextPage endCursor }
        nodes { pullRequest { merged repository { nameWithOwner isPrivate } } }
      }
    }
  }
}
"""


def fetch_page(start, end, cursor):
    command = [
        "gh", "api", "graphql", "--hostname", "github.com",
        "-f", "query=" + QUERY, "-f", "login=" + OWNER,
        "-f", "start=" + start.isoformat(), "-f", "end=" + end.isoformat(),
    ]
    if cursor:
        command += ["-f", "cursor=" + cursor]
    for attempt in range(3):
        try:
            response = json.loads(subprocess.check_output(command, timeout=50))
            break
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired, json.JSONDecodeError):
            if attempt == 2:
                raise
            sleep(2 ** (attempt + 1))
    if response.get("errors"):
        raise RuntimeError("Incomplete response from GitHub")
    return response["data"]["user"]["contributionsCollection"]


def collect(start, end):
    collection = fetch_page(start, end, None)
    requests = collection["pullRequestContributions"]
    seen = set()
    while requests["pageInfo"]["hasNextPage"]:
        cursor = requests["pageInfo"]["endCursor"]
        if not cursor or cursor in seen:
            raise ValueError("Incomplete pull request pagination")
        seen.add(cursor)
        page = fetch_page(start, end, cursor)["pullRequestContributions"]
        requests["nodes"].extend(page["nodes"])
        requests["pageInfo"] = page["pageInfo"]
    return collection


def totals(collection):
    def include(repo):
        return not repo["isPrivate"] and repo["nameWithOwner"].lower() != PROFILE

    commits = collection["commitContributionsByRepository"]
    requests = collection["pullRequestContributions"]
    if len(commits) >= 100 or requests["pageInfo"]["hasNextPage"]:
        raise ValueError("Contribution limits reached. Refusing to publish partial data.")
    projects = set()
    count = opened = merged = 0
    for entry in commits:
        repo = entry["repository"]
        if include(repo):
            projects.add(repo["nameWithOwner"])
            count += entry["contributions"]["totalCount"]
    for entry in requests["nodes"]:
        pr = entry["pullRequest"]
        if include(pr["repository"]):
            projects.add(pr["repository"]["nameWithOwner"])
            opened += 1
            merged += int(pr["merged"])
    return len(projects), count, opened, merged


def graphic(numbers, year, pair):
    # These line icons are drawn on a 24 × 24 grid.
    series = [
        ("参与仓库", "#79bdff", "M6 3H20V18H6Q3 18 3 21V6Q3 3 6 3ZM3 21Q3 22 6 22H20V18M8 7H15"),
        ("代码提交", "#44dfcc", "M1 12H7M17 12H23M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0"),
        ("发起 PR", "#ffc16d", "M5 8V16M5 2a3 3 0 1 0 .01 0M5 16a3 3 0 1 0 .01 0M19 16a3 3 0 1 0 .01 0M19 16V9Q19 5 15 5H12M15 2L12 5L15 8"),
        ("已合并 PR", "#b5a3ff", "M5 8V16M5 2a3 3 0 1 0 .01 0M5 16a3 3 0 1 0 .01 0M19 15a3 3 0 1 0 .01 0M7 7Q9 16 16 17"),
    ]
    series = series[2 * pair:2 * pair + 2]
    numbers = numbers[2 * pair:2 * pair + 2]
    detail = "，".join(f"{label} {n}" for (label, _, _), n in zip(series, numbers))
    svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="126" viewBox="0 0 500 126" role="img">',
        f'<title>{year} · {detail}</title>',
        '<rect width="500" height="126" rx="16" fill="#0d2139"/>',
        '<path d="M250 30v66" stroke="#334961" stroke-width="1.4"/>',
        '<g text-anchor="middle" font-family="Segoe UI,Arial,PingFang SC,Microsoft YaHei,sans-serif">',
    ]
    for i, ((label, color, shape), n) in enumerate(zip(series, numbers)):
        center = 125 + i * 250
        shift = 15 * len(str(n))
        svg += [
            f'  <g transform="translate({center},0)">',
            f'    <path transform="translate({-shift-40},29) scale(1.48)" d="{shape}" fill="none" stroke="{color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
            f'    <text x="24" y="64" font-size="50" font-weight="700" fill="#f2f8ff">{n}</text>',
            f'    <text y="102" font-size="24" font-weight="500" fill="#c9ddf2">{label}</text>',
            '  </g>',
        ]
    return detail, "\n".join(svg + ["</g>", "</svg>", ""])


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()


def commit_changed(message, paths):
    if git("status", "--porcelain", "--", *paths):
        git("add", "--", *paths)
        git("commit", "--only", "-m", message, "--", *paths)


def publish(values, start, end, commit=False):
    """Write a complete snapshot. In CI, pin both images before updating the text."""
    if commit and git("status", "--porcelain", "--", "README.md", *CARDS):
        raise RuntimeError("Refusing to commit over local profile edits")

    readme = ROOT / "README.md"
    content = readme.read_text(encoding="utf-8")
    if content.count(START) != 1 or content.count(STOP) != 1:
        raise ValueError("Expected one marked snapshot in README.md")
    before, remainder = content.split(START)
    previous, after = remainder.split(STOP)
    cards = [graphic(values, start.year, i) for i in range(len(CARDS))]
    changed = False
    for name, (_, svg) in zip(CARDS, cards):
        target = ROOT / name
        if not target.exists() or target.read_text(encoding="utf-8") != svg:
            target.write_text(svg, encoding="utf-8", newline="\n")
            changed = True

    # A commit-specific URL avoids both a stale branch cache and stale GitHub
    # image proxies. Push the image revision and README together in one update.
    revision = "main"
    if commit:
        commit_changed("Update public contribution graphics", CARDS)
        revision = git("log", "-1", "--format=%H", "--", *CARDS)
        if not re.fullmatch("[0-9a-f]{40}", revision):
            raise RuntimeError("Could not identify the artwork revision")
    elif not changed:
        pinned = re.search(re.escape(CDN) + r"@([0-9a-f]{40})/assets/", previous)
        if pinned:
            revision = pinned[1]

    live = f"https://github.com/{OWNER}#js-contribution-activity-description"
    history = f"https://github.com/{PROFILE}/actions/workflows/contributions.yml"
    period = f"{start:%Y.%m.%d} – {end:%Y.%m.%d}"
    markup = ['<p align="center">']
    for name, (alt, _) in zip(CARDS, cards):
        source = f"{CDN}@{revision}/{name}"
        markup.append(f'  <a href="{live}"><img src="{source}" width="410" alt="{alt}"></a>')
    markup += [
        '</p>', '',
        f'<sub>{period} · 不含主页维护 · [更新记录]({history}) · [实时贡献]({live})</sub>',
    ]
    snippet = "\n".join(markup)
    updated = f"{before}{START}\n\n{snippet}\n\n{STOP}{after}"
    if content != updated:
        readme.write_text(updated, encoding="utf-8", newline="\n")
    if commit:
        commit_changed(f"Refresh public contribution summary for {end:%Y-%m-%d}", ("README.md",))
    print(period, "repos, commits, PRs, merged PRs", *values)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--commit", action="store_true", help="Commit the cards and README locally")
    end = datetime.now(timezone.utc).replace(microsecond=0)
    start = datetime(end.year, 1, 1, tzinfo=timezone.utc)
    args = parser.parse_args()
    publish(totals(collect(start, end)), start, end, commit=args.commit)


if __name__ == "__main__":
    main()
