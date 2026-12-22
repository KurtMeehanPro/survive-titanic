# Survive Titanic

## Overview

An interactive machine-learning demo based on records from the RMS Titanic. Enter an age, sex, and fare to see how a decision tree estimates survival. The site also includes a passenger memorial and an illustrated guide to the ship.

[Play Survive Titanic](https://kurtmeehanpro.github.io/survive-titanic/)

## Results Summary

| Model | Held-out accuracy |
| --- | ---: |
| Depth-4 decision tree | 72.0% (154 of 214) |
| Always predict the majority class | 57.9% (124 of 214) |

The tree was fitted on 831 records from [Titanic3](https://hbiostat.org/data/repo/titanic). Passengers sharing a ticket were kept together when splitting the data, and only records with known age and fare were used for fitting or evaluation. This is a project holdout, not a Kaggle test score. The estimates illustrate patterns in the data; they cannot determine what would have happened to an individual.

## Layout

- `index.html`, `memorial.html`, `titanic.html`, and `demo.html` are the game, passenger memorial, ship guide, and model notes.
- `style.css`, `north-atlantic.svg`, and `ticket-paper.jpg` define the visual design.
- `app.js` powers prediction, passenger search, and ship exploration.
- `data.js` contains the fitted tree and the 1,309-record Titanic3 passenger roll. The roll is not a complete historical manifest.

## Run Locally

Serve the repository root with `python3 -m http.server 8000` and open `http://localhost:8000`. Prediction runs in the browser; no account or API key is needed.

### Anonymous analytics

The public home page counts a page view and at most one prediction-use event per
loaded page instance (a valid user-driven dial change, not the initial automatic
estimate). The sender does not transmit model inputs, estimated probabilities,
passenger selections, IDs, cookies, or referrers, and is disabled on local
previews. Requests are nonblocking; failed analytics do not affect the demo.
On macOS, run the offline JavaScriptCore harness from the repository root:
`/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc tests/analytics-jsc.js`.
