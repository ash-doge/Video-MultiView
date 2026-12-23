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

