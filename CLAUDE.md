# Portfolio website

A personal portfolio in plain HTML, CSS and JavaScript. There is no build step.
The live website is published from the `release` branch: https://sasangaathuraliya.github.io/Portfolio/

## Files
- `index.html`: the page
- `assets/css/styles.css`: main styles
- `assets/css/effects.css`, `assets/js/effects.js`: animations and the 3D car side pop-up
- `assets/js/script.js`: loading screen, menu, typing, projects
- `assets/css/theme.css`, `assets/js/theme.js`: light and dark themes
- `car.html`, `car/`: 3D car viewer

## Releases
`feature/...` from `develop`, merge to `develop`, merge to `release` (and `main`), then tag `vX.Y.Z` and publish a GitHub Release.

Version numbers, counted from the date of the last release (Claude decides):
- Big changes, 30 days or more: add 0.1.0.
- Small changes, 7 days or more: add 0.0.1. Big changes after 7 to 29 days also get 0.0.1.
- Less than 7 days: publish without a new number, tag or GitHub Release.
- A new number covers everything changed since the last release.

## View it
Run "Open website.bat", then press Ctrl+F5 in the browser.

## How to work
- Reply in simple English with short steps.
- Keep the current look, colours and fonts.
- Commit and push only when asked.
- For small changes: no agents or extra plugins, and check only what changed.
