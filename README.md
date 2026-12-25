# EngRankings

An independent, locally runnable engineering research preview with a separate U.S. program earnings view. No CSRankings code or data is used.

The registry is not yet faculty approved. Treat the research table as a preview until venue, document type, affiliation, and duplicate audits are completed.

## Build the site

Python 3.11+; no third party dependencies. Put your OpenAlex key in the `OPENALEX_API_KEY` environment variable or a local `.env` line (`OPENALEX_API_KEY=...`). `.env` is ignored by Git.

```sh
python3 -m engrankings.release fetch
python3 -m engrankings.release build
```

The fetch resumes completed source-year files. It retrieves all 2021–2025 publication-year work metadata for the 43 provisional venues, following keyed cursors and fetching full author lists for truncated results. The build produces `site/data.json`, `site/venues.json`, and per-school paper evidence under `site/works/`. These generated files are ignored because they are large; they are required when deploying the static site.

Download the [October 2026 College Scorecard field-of-study ZIP](https://ed-public-download.scorecard.network/downloads/Most-Recent-Cohorts-Field-of-Study_10152026.zip) to `data/scorecard-field-of-study-10152026.zip`, then:

```sh
python3 -m engrankings.earnings
python3 -m http.server 8765 --directory site
```

Open `http://127.0.0.1:8765/` for research and `/earnings.html` for U.S. program earnings. Static hosting requires the generated JSON and `works/` files alongside the HTML, CSS, and JavaScript. The site does not need the API key at runtime.

Build the compact U.S. research-and-earnings view after the research and earnings files exist:

```sh
python3 -m engrankings.join
```

This creates `site/us-joined.json` from the exact crosswalk plus high-confidence campus-name variants. It retains schools with suppressed earnings and exposes only the matching program rows. Open `/us.html` to view it. The accepted variant worksheet is `data/crosswalk-accepted-v0.2.csv`.

Build the canonical complete-data leaderboard:

```sh
python3 -m engrankings.main_release
```

The default leaderboard uses the 199 schools with positive publication credit, positive industry credit, a published raw `I/P`, and at least one published engineering earnings row. Its overall score is 45% research percentile, 45% industry-credit percentile, and 10% earnings percentile. Open `/` for this list; `/global.html` remains the worldwide research-only explorer.

## Quick source checks

For a small API smoke test:

```sh
python3 -m engrankings.cli resolve-venues --limit 3
python3 -m engrankings.cli fetch --source S93312259 --year 2025 --pages 1 --output sample.json
python3 -m engrankings.cli fetch --source S93312259 --year 2025 --sample 50 --seed engrankings-v0.1 --output sample.json
python3 -m engrankings.cli score --input sample.json --output scores.json
```

`resolve-venues` prints candidates for manual review. `fetch` requires `OPENALEX_API_KEY` for cursor paging beyond page one. `--sample` draws a seeded random sample. A sample or one page is a pipeline check, not a complete ranking. See [methodology](docs/methodology.md) and [plan](docs/plan.md).

Run `python3 -m unittest discover -s tests` for counting tests. The full release needs a frozen source manifest and manual audits before public claims about school performance.

For the current audit and U.S. coverage candidate worksheets, run `python3 -m engrankings.audit papers`, `python3 -m engrankings.audit crosswalk`, and `python3 -m engrankings.audit validate-crosswalk`. The full findings and limitations are in [audit and coverage](docs/audit-and-coverage.md). `expand-crosswalk` adds a review queue of nearby name variants; `join` accepts only the shared-domain, name-similarity >= 0.60 subset and keeps one OpenAlex entity per UNITID.
