"""Rebuild the year-to-date public project snapshot. Run with Python 3.10+ and gh."""

import json
import subprocess
from datetime import datetime, timezone
from pathlib import Path

OWNER = "yyiixxin-maker"
ROOT = Path(__file__).resolve().parents[1]
PROFILE = f"{OWNER}/{OWNER}"
ASSETS = f"https://cdn.jsdelivr.net/gh/{PROFILE}@main/assets"
QUERY = """
query($login: String!, $start: DateTime!, $end: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $start, to: $end) {
      commitContributionsByRepository(maxRepositories: 100) {
        repository { nameWithOwner isPrivate }
        contributions { totalCount }
      }
      pullRequestContributions(first: 100) {
        pageInfo { hasNextPage }
        nodes { pullRequest { merged repository { nameWithOwner isPrivate } } }
      }
    }
  }
}
"""


def collect(start, end):
    command = [
        "gh", "api", "graphql", "--hostname", "github.com",
        "-f", "query=" + QUERY, "-f", "login=" + OWNER,
        "-f", "start=" + start.isoformat(), "-f", "end=" + end.isoformat(),
    ]
    response = json.loads(subprocess.check_output(command))
    if response.get("errors"):
        raise RuntimeError("Incomplete response from GitHub")
    return response["data"]["user"]["contributionsCollection"]


def totals(collection):
    def include(repo):
        return not repo["isPrivate"] and repo["nameWithOwner"].lower() != PROFILE

    commits = collection["commitContributionsByRepository"]
    requests = collection["pullRequestContributions"]
    if len(commits) >= 100 or requests["pageInfo"]["hasNextPage"]:
        raise ValueError("Extend pagination before publishing more project data.")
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


def graphic(numbers, period, pair):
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
        f'<title>{period} · {detail}</title>',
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


def main():
    end = datetime.now(timezone.utc).replace(microsecond=0)
    start = datetime(end.year, 1, 1, tzinfo=timezone.utc)
    values = totals(collect(start, end))
    period = f"{start:%Y.%m.%d} – {end:%Y.%m.%d}"
    page = ROOT / "README.md"
    content = page.read_text(encoding="utf-8")
    before, after = content.split("<!-- snapshot -->")
    _, rest = after.split("<!-- /snapshot -->")
    live = f"https://github.com/{OWNER}#js-contribution-activity-description"
    markup = ['<p align="center">']
    for pair, filename in enumerate(["activity.svg", "pulls.svg"]):
        alt, svg = graphic(values, period, pair)
        markup.append(f'  <a href="{live}"><img src="{ASSETS}/{filename}" width="410" alt="{alt}"></a>')
        (ROOT / "assets" / filename).write_text(svg, encoding="utf-8", newline="\n")
    markup += ['</p>', '', f'<sub>{period} · 不含主页维护 · [实时贡献]({live})</sub>']
    snippet = "\n".join(markup)
    updated = f"{before}<!-- snapshot -->\n\n{snippet}\n\n<!-- /snapshot -->{rest}"
    page.write_text(updated, encoding="utf-8", newline="\n")
    print(period, "repos, commits, PRs, merged PRs", *values)


if __name__ == "__main__":
    main()
