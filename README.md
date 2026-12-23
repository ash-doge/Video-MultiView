# Video Multi-View

Watch 2–3 YouTube live streams side by side in one page. Click any
stream to make it the "primary" one — it gets bigger, gets a blue
outline, and becomes the only one with audio. Every stream is labeled
with its real YouTube title automatically.

This is a static site: no backend, no build step, no server-side code.

## Running locally

Requires [Node.js](https://nodejs.org/) 20 or later (used only to run
tests and serve the static files locally — nothing is installed for the
page itself).

```bash
npx --yes serve .
```

Open the printed local URL in a browser.

## Running the tests

```bash
node --test
```

## Deploying to GitHub Pages

1. Push this repository to GitHub.
2. In the repository's Settings → Pages, set the source to the `main`
   branch, root folder (`/`).
3. GitHub will publish `index.html` at the provided `github.io` URL —
   no further build step is required since this is a static site.
