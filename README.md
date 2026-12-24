# Banter League

A static site for a ten-team Fantasy Premier League mini-league: table, line-ups, head to head, transfers, awards, title odds and a weekly report.
Plain HTML, CSS and JavaScript, with no framework and nothing to compile. The one library is three.js, for the 3D trophies.

## Weekly update (Windows)

First time only:

1. Install [Git](https://git-scm.com/download/win) and [Python 3](https://www.python.org/downloads/). For Python you can also run `winget install Python.Python.3.13`.
2. Clone this repository and open a terminal in its folder.

After each gameweek has finished and FPL has checked the scores:

```
.\update.cmd
```

It fetches the latest data from the public FPL API (no login), rebuilds the site data, checks it and commits it. It takes several minutes, because it pauses between requests. The first run asks for the league ID, which is the number in the league's page address on the FPL site, and remembers it on your computer only.

If the fetch is incomplete or a check fails, it stops and keeps the old data. When you are happy, publish with:

```
git push
```

### Scores during a gameweek

GitHub does this by itself (`.github/workflows/scores.yml`): at 22:07 and 23:07 UTC each night it runs `scripts/live.py`, and publishes `data/live.json` if the scores have changed. Between gameweeks it does nothing. It needs one repository secret, `FPL_LEAGUE_ID`. To run it at another time, open the Actions tab, choose "Scores so far" and press "Run workflow".

GitHub switches timed jobs off after 60 days without a commit, so turn it back on in the Actions tab at the start of a new season.

## Privacy

This repository is public. It shows team names and managers' initials, and nothing else about them.

- Source data lives in `private/`, which git ignores. Real names, entry IDs and the league ID stay there.
- `scripts/build_site.py` drops those fields when it writes `data/`.
- `scripts/check.py` searches every file, and every new commit's author details, for names, IDs and email addresses. The update turns on a pre-push hook that runs it and stops the push if it finds any.
- The update sets this folder's commit address to a GitHub no-reply address.

## Files

| Path | What it does |
|---|---|
| `index.html`, `css/`, `js/`, `fonts/` | The site |
| `share.jpg` | The picture shown when a link to the site is sent in a chat |
| `press/` | Portraits for the back page. Minty and his paper are made up. The intern's picture is cut from an old football sticker of a real former player; his column is made up |
| `crests/` | One crest per team, named after its page address. A team without one gets a plain shield |
| `trophies/`, `js/trophies.js` | Trophy pictures, and the 3D models they were made from |
| `vendor/` | The parts of three.js the 3D trophies need, loaded only when one is tapped |
| `data/` | JSON the site reads, written by the update |
| `scripts/update.py` | Runs the steps below in order |
| `scripts/fetch_fpl.py` | Downloads the league |
| `scripts/check_structure.py` | Checks the download's key names; prints no values |
| `scripts/build_csvs.py` | Turns the download into CSVs |
| `scripts/build_site.py` | Turns the CSVs into `data/` |
| `.github/workflows/scores.yml` | Publishes the scores so far each night |
| `scripts/live.py` | Scores so far in a gameweek that is still being played |
| `scripts/extras.py` | What-if tables, luck, title odds and transfer habits |
| `scripts/check.py` | Data and privacy checks |

To look at the site locally, run `py -m http.server` in this folder and open http://localhost:8000.

Fonts are League Gothic and Archivo, under the SIL Open Font Licence. three.js is under the MIT Licence. Not connected to the Premier League or FPL.
