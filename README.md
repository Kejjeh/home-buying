# Home buying

Source of the "Home buying" page: house fund and countdown, listing checker, city comparison,
landlord checker (rental with friends, live-in duplex, purchase-year history since 2000, buy signal),
buyer programs and a report. It is a single self-contained HTML page published as a Claude artifact.

## Layout

| Path | What it is |
|---|---|
| `places.py` | The places compared, market rates, the Philadelphia listing sample and buyer programs, each with its source |
| `build.py` | Reads the retirement model and the dashboard's latest line, runs the test, writes `index.html` and `summary.json` |
| `src/calc.js` | The sums: `run` (year loop, same as the retirement model with housing added), `rental`, `backtest` |
| `src/app.js` | The page: tabs, saved state, the Landlord tab (built in JS; data in `LL`, `HIST`, `BEST`, `CARE`) |
| `src/body.html`, `src/head.html`, `src/style.css` | Markup and style |
| `src/test_calc.js` | Holds `calc.js` to the retirement model's plan age and target |
| `share/` | The one-page PDF for a co-buyer (no personal figures) |

## Build

`build.py` expects two neighbours that are not in this repository: `../retire-at-42/model/retire_model.py`
and `../home/live.json` (the newest line of the dashboard's retirement history).

```
python3 build.py              # empty saved state
python3 build.py state.json   # carry the live page's saved state (see below)
python3 build.py --keep       # also keep src/_ref.json, for running calc.js under node
```

The build stops if `node src/test_calc.js` fails.

## Republish without losing saved data

The live page saves what is typed into it (fund readings, saved listings, program notes, landlord inputs)
inside its own HTML, in `<script id="state">`. A plain rebuild publishes an empty state over it.

1. Read the live page and copy the JSON in `<script id="state">` to `state.json`.
2. `python3 build.py state.json`
3. Publish `index.html` over the existing artifact, never as a new one.

For a small wording change, edit the live page in place instead of rebuilding, and make the same edit in `src/`.

## Yearly upkeep

- `HIST` in `src/app.js`: append the year's FHFA price index (FRED `ATNHPIUS37964Q`), BLS rent index
  (`CUURA102SEHA`), Freddie Mac average 30-year rate and S&P 500 total return.
- `places.py`: refresh prices, rents, the mortgage rate and program limits; keep the source and date on each.

## What stays out of git

`index.html`, `summary.json` and `src/_ref.json` embed real personal figures and are ignored.
