# Artwork and data sources

- The header shows the three optimized routes and 18 delivery stops of the [BridgeRoute morning scenario](https://github.com/yyiixxin-maker/bridge-route/blob/main/scenarios/morning.json). The drawing uses the route geometry returned by the project's WebAssembly solver.
- The wordmark and subtitle use [Space Grotesk](https://github.com/floriankarsten/space-grotesk), copyright 2020 The Space Grotesk Project Authors, under the [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/). They are static outlines. No font files are distributed.
- The two stack strips use the original SVG marks in [Devicon v2.18.0](https://github.com/devicons/devicon/tree/v2.18.0/icons). Logos identify the tools used in these repositories. Trademarks belong to their respective owners.
- Project screenshots link directly to the author's GitHub Pages demos.
- The five SVG files are versioned in [assets](assets) and served via [jsDelivr](https://www.jsdelivr.com/). A cached image can take time to refresh after a new commit.
- Contributions are sourced from [GitHub's contributions collection](https://docs.github.com/en/graphql/reference/objects#contributionscollection). The project snapshot excludes private repositories and maintenance of this profile. GitHub's live graph includes additional types of activity.

## Refreshing the project statistics

[Refresh contribution cards](https://github.com/yyiixxin-maker/yyiixxin-maker/actions/workflows/contributions.yml) runs daily on `main` at 00:17 UTC (08:17 in Beijing). GitHub may queue a scheduled run later than the target time. To retry immediately, choose **Run workflow** on `main`. The job uses the repository's temporary `GITHUB_TOKEN`. It needs no personal access token. It only publishes after the tests and the entire GitHub query succeed.

The action commits new SVGs only when a count or the reporting year changes. The README links to the exact revision containing both images, so a stale branch cache cannot mix an old image with new numbers. The date records the latest successful query. Repeating a run on the same UTC day with identical data produces no commit. The job uses a normal push and cannot force its changes over concurrent edits.

For local development, run `python3 -B -m unittest discover -s tests -v`. Run `python3 tools/refresh.py` with Python 3.10+ and an authenticated [GitHub CLI](https://cli.github.com/) to preview the files. With a clean working tree and full history, `--commit` creates local commits with versioned links. Only the workflow's final step pushes to GitHub.

The interval starts on January 1 UTC and ends at the time of the query. A project is a distinct public repository with at least one attributed commit or authored pull request in that interval, excluding this profile repository. Merged pull requests are a subset of those opened during the interval. These counts do not include issues or code reviews. No private repository names or access tokens are written to the profile.

## Devicon

The MIT License (MIT)

Copyright (c) 2015 konpa

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
