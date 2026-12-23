# Video Multi-View MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a static webpage where a visitor pastes 2–3 YouTube links and watches them side by side, with one "primary" stream enlarged, outlined, and audible, auto-labeled with its YouTube title, switchable by clicking any other stream.

**Architecture:** Plain HTML/CSS/JS, no build tools, no backend. Three pure/testable logic modules (YouTube URL parsing, primary-selection state, label fetching with fallback) are unit-tested with Node's built-in test runner. DOM-facing modules (YouTube IFrame API loader, player controller, app wiring) are implemented directly and verified manually in a browser, per the spec's own testing approach.

**Tech Stack:** Vanilla JavaScript (native ES modules), HTML, CSS, YouTube IFrame Player API, YouTube oEmbed endpoint, Node.js built-in test runner (`node:test`) for unit tests, GitHub Pages for hosting.

**Spec:** `docs/superpowers/specs/2026-12-21-video-multiview-design.md`

## Global Constraints

- 100% static site: no server-side code, no backend, must work unmodified when served by GitHub Pages.
- No build tools, bundlers, or frameworks. No npm runtime dependencies — Node is used only to run unit tests locally (`node:test`), never shipped to the browser.
- Browser code uses native ES modules (`<script type="module">`, `import`/`export`) — no transpilation.
- Requires Node.js 20+ for running the test suite locally (built-in `node --test`).
- Embeds use the YouTube IFrame Player API (`https://www.youtube.com/iframe_api`); labels use the YouTube oEmbed endpoint (`https://www.youtube.com/oembed?url=<video_url>&format=json`) — both confirmed CORS-enabled for direct browser calls.
- Exactly 2 or 3 simultaneous streams are supported (not fewer, not more).
- Exactly one stream is "primary" at any time; switching primary happens only via manual click — no automatic/forced switching of any kind.
- No goal/penalty alerts and no game-data feed of any kind — fully out of scope per the spec.

---

### Task 1: Project scaffold and static HTML shell

**Files:**
- Create: `package.json`
- Create: `index.html`
- Create: `css/styles.css`
- Create: `.gitignore`

**Interfaces:**
- Consumes: nothing (first task)
- Produces: the DOM structure every later task relies on — element IDs `setup-form`, `url-1`, `url-2`, `url-3`, `setup-screen`, `stream-grid`, `stream-wrapper-0`/`1`/`2`, `player-0`/`1`/`2`, `label-0`/`1`/`2`. Script entry point `js/app.js` loaded as `type="module"` (created in Task 8).

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "video-multiview",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test"
  }
}
```

- [ ] **Step 2: Create `.gitignore`**

```
node_modules/
.DS_Store
```

- [ ] **Step 3: Create `index.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Video Multi-View</title>
  <link rel="stylesheet" href="css/styles.css" />
</head>
<body>
  <main id="app">
    <section id="setup-screen">
      <h1>Video Multi-View</h1>
      <form id="setup-form">
        <label>
          Stream 1 YouTube URL
          <input type="url" id="url-1" required />
        </label>
        <label>
          Stream 2 YouTube URL
          <input type="url" id="url-2" required />
        </label>
        <label>
          Stream 3 YouTube URL (optional)
          <input type="url" id="url-3" />
        </label>
        <button type="submit">Start Watching</button>
      </form>
    </section>

    <section id="stream-grid" class="stream-grid" hidden>
      <div class="stream-wrapper" id="stream-wrapper-0" data-index="0">
        <div class="player-mount" id="player-0"></div>
        <div class="stream-label" id="label-0"></div>
      </div>
      <div class="stream-wrapper" id="stream-wrapper-1" data-index="1">
        <div class="player-mount" id="player-1"></div>
        <div class="stream-label" id="label-1"></div>
      </div>
      <div class="stream-wrapper" id="stream-wrapper-2" data-index="2">
        <div class="player-mount" id="player-2"></div>
        <div class="stream-label" id="label-2"></div>
      </div>
    </section>
  </main>

  <script type="module" src="js/app.js"></script>
</body>
</html>
```

- [ ] **Step 4: Create a minimal `css/styles.css`**

```css
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: system-ui, sans-serif;
  background: #111;
  color: #eee;
}

#setup-screen {
  max-width: 480px;
  margin: 48px auto;
  padding: 0 16px;
}

#setup-form label {
  display: block;
  margin-bottom: 12px;
}

#setup-form input {
  display: block;
  width: 100%;
  padding: 8px;
  margin-top: 4px;
}

#setup-form button {
  padding: 10px 16px;
  font-size: 1rem;
}
```

- [ ] **Step 5: Verify the test runner works with zero tests**

Run: `node --test`
Expected: output reporting `0` test files found (or "pass 0"), exit code `0`. This is a sanity check that the Node test runner is wired up correctly before any tests exist.

- [ ] **Step 6: Commit**

```bash
git add package.json .gitignore index.html css/styles.css
git commit -m "Add project scaffold and static HTML shell"
```

---

### Task 2: YouTube URL parsing (pure, tested)

**Files:**
- Create: `js/youtube-url.js`
- Test: `tests/youtube-url.test.js`

**Interfaces:**
- Consumes: nothing
- Produces: `extractVideoId(url: string): string | null` — exported from `js/youtube-url.js`. Used by Task 8 (`app.js`) to turn a pasted URL into a video ID for the player controller.

- [ ] **Step 1: Write the failing tests**

Create `tests/youtube-url.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractVideoId } from '../js/youtube-url.js';

test('extracts video id from a standard watch URL', () => {
  assert.equal(extractVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
});

test('extracts video id from a watch URL with extra query params', () => {
  assert.equal(
    extractVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s'),
    'dQw4w9WgXcQ'
  );
});

test('extracts video id from a youtu.be short URL', () => {
  assert.equal(extractVideoId('https://youtu.be/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
});

test('extracts video id from a /live/ URL', () => {
  assert.equal(extractVideoId('https://www.youtube.com/live/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
});

test('extracts video id from an /embed/ URL', () => {
  assert.equal(extractVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
});

test('returns null for a non-YouTube URL', () => {
  assert.equal(extractVideoId('https://example.com/watch?v=dQw4w9WgXcQ'), null);
});

test('returns null for a malformed URL', () => {
  assert.equal(extractVideoId('not a url'), null);
});

test('returns null for a YouTube URL missing the video id', () => {
  assert.equal(extractVideoId('https://www.youtube.com/watch'), null);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test tests/youtube-url.test.js`
Expected: FAIL — `js/youtube-url.js` does not exist yet (module not found error).

- [ ] **Step 3: Write the implementation**

Create `js/youtube-url.js`:

```js
export function extractVideoId(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch (error) {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, '');

  if (host === 'youtu.be') {
    const id = parsed.pathname.slice(1);
    return id.length > 0 ? id : null;
  }

  if (host === 'youtube.com' || host === 'm.youtube.com') {
    if (parsed.pathname === '/watch') {
      return parsed.searchParams.get('v');
    }

    const liveMatch = parsed.pathname.match(/^\/live\/([^/]+)/);
    if (liveMatch) {
      return liveMatch[1];
    }

    const embedMatch = parsed.pathname.match(/^\/embed\/([^/]+)/);
    if (embedMatch) {
      return embedMatch[1];
    }
  }

  return null;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test tests/youtube-url.test.js`
Expected: PASS — all 8 tests green.

- [ ] **Step 5: Commit**

```bash
git add js/youtube-url.js tests/youtube-url.test.js
git commit -m "Add YouTube URL parsing with tests"
```

---

### Task 3: Primary-selection state (pure, tested)

**Files:**
- Create: `js/stream-state.js`
- Test: `tests/stream-state.test.js`

**Interfaces:**
- Consumes: nothing
- Produces: `createInitialState(count: number): { count: number, primaryIndex: number }` and `selectPrimary(state, index: number): { count: number, primaryIndex: number }` — both exported from `js/stream-state.js`. Used by Task 8 (`app.js`) to track which stream is primary and update it on click.

- [ ] **Step 1: Write the failing tests**

Create `tests/stream-state.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState, selectPrimary } from '../js/stream-state.js';

test('createInitialState defaults primaryIndex to 0', () => {
  const state = createInitialState(3);
  assert.deepEqual(state, { count: 3, primaryIndex: 0 });
});

test('selectPrimary updates primaryIndex to a valid index', () => {
  const state = createInitialState(3);
  const next = selectPrimary(state, 2);
  assert.equal(next.primaryIndex, 2);
});

test('selectPrimary ignores an out-of-range index', () => {
  const state = createInitialState(2);
  const next = selectPrimary(state, 5);
  assert.deepEqual(next, state);
});

test('selectPrimary ignores a negative index', () => {
  const state = createInitialState(2);
  const next = selectPrimary(state, -1);
  assert.deepEqual(next, state);
});

test('selectPrimary does not mutate the original state object', () => {
  const state = createInitialState(3);
  selectPrimary(state, 1);
  assert.equal(state.primaryIndex, 0);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test tests/stream-state.test.js`
Expected: FAIL — `js/stream-state.js` does not exist yet.

- [ ] **Step 3: Write the implementation**

Create `js/stream-state.js`:

```js
export function createInitialState(count) {
  return { count, primaryIndex: 0 };
}

export function selectPrimary(state, index) {
  if (index < 0 || index >= state.count) {
    return state;
  }
  return { ...state, primaryIndex: index };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test tests/stream-state.test.js`
Expected: PASS — all 5 tests green.

- [ ] **Step 5: Commit**

```bash
git add js/stream-state.js tests/stream-state.test.js
git commit -m "Add primary-selection state with tests"
```

---

### Task 4: Label fetching with fallback (pure/async, tested)

**Files:**
- Create: `js/label-fetcher.js`
- Test: `tests/label-fetcher.test.js`

**Interfaces:**
- Consumes: nothing (accepts an injectable `fetchImpl`, defaulting to the global `fetch`)
- Produces: `fetchLabel(videoUrl: string, fallbackLabel: string, fetchImpl = fetch): Promise<string>` — exported from `js/label-fetcher.js`. Used by Task 8 (`app.js`) to populate each stream's label overlay.

- [ ] **Step 1: Write the failing tests**

Create `tests/label-fetcher.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchLabel } from '../js/label-fetcher.js';

test('fetchLabel returns the title from a successful oEmbed response', async () => {
  const mockFetch = async () => ({
    ok: true,
    json: async () => ({ title: 'MTL @ NY - Game 1' }),
  });

  const label = await fetchLabel('https://www.youtube.com/watch?v=abc123', 'Stream 1', mockFetch);
  assert.equal(label, 'MTL @ NY - Game 1');
});

test('fetchLabel falls back when the response is not ok', async () => {
  const mockFetch = async () => ({ ok: false, json: async () => ({}) });

  const label = await fetchLabel('https://www.youtube.com/watch?v=abc123', 'Stream 1', mockFetch);
  assert.equal(label, 'Stream 1');
});

test('fetchLabel falls back when fetch throws', async () => {
  const mockFetch = async () => {
    throw new Error('network down');
  };

  const label = await fetchLabel('https://www.youtube.com/watch?v=abc123', 'Stream 1', mockFetch);
  assert.equal(label, 'Stream 1');
});

test('fetchLabel falls back when the title field is missing', async () => {
  const mockFetch = async () => ({ ok: true, json: async () => ({}) });

  const label = await fetchLabel('https://www.youtube.com/watch?v=abc123', 'Stream 1', mockFetch);
  assert.equal(label, 'Stream 1');
});

test('fetchLabel requests the oEmbed endpoint with the encoded video URL', async () => {
  let requestedUrl = null;
  const mockFetch = async (url) => {
    requestedUrl = url;
    return { ok: true, json: async () => ({ title: 'Test Title' }) };
  };

  await fetchLabel('https://www.youtube.com/watch?v=abc123', 'Stream 1', mockFetch);
  assert.equal(
    requestedUrl,
    'https://www.youtube.com/oembed?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3Dabc123&format=json'
  );
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test tests/label-fetcher.test.js`
Expected: FAIL — `js/label-fetcher.js` does not exist yet.

- [ ] **Step 3: Write the implementation**

Create `js/label-fetcher.js`:

```js
export async function fetchLabel(videoUrl, fallbackLabel, fetchImpl = fetch) {
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(videoUrl)}&format=json`;
    const response = await fetchImpl(oembedUrl);

    if (!response.ok) {
      return fallbackLabel;
    }

    const data = await response.json();

    if (typeof data.title !== 'string' || data.title.length === 0) {
      return fallbackLabel;
    }

    return data.title;
  } catch (error) {
    return fallbackLabel;
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test tests/label-fetcher.test.js`
Expected: PASS — all 5 tests green.

- [ ] **Step 5: Commit**

```bash
git add js/label-fetcher.js tests/label-fetcher.test.js
git commit -m "Add label fetching with fallback, tested"
```

---

### Task 5: YouTube IFrame API loader

**Files:**
- Create: `js/youtube-loader.js`

**Interfaces:**
- Consumes: nothing
- Produces: `loadYouTubeIframeAPI(): Promise<typeof window.YT>` — exported from `js/youtube-loader.js`. Used by Task 8 (`app.js`) before creating any player.

- [ ] **Step 1: Write the implementation**

Create `js/youtube-loader.js`:

```js
let apiReadyPromise = null;

export function loadYouTubeIframeAPI() {
  if (apiReadyPromise) {
    return apiReadyPromise;
  }

  apiReadyPromise = new Promise((resolve) => {
    if (window.YT && window.YT.Player) {
      resolve(window.YT);
      return;
    }

    window.onYouTubeIframeAPIReady = () => {
      resolve(window.YT);
    };

    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(script);
  });

  return apiReadyPromise;
}
```

This is browser-only code (uses `window`/`document`) with no meaningful way to unit-test outside a real browser, per the spec's testing approach — it's verified manually in Task 8's end-to-end check.

- [ ] **Step 2: Commit**

```bash
git add js/youtube-loader.js
git commit -m "Add YouTube IFrame API loader"
```

---

### Task 6: Player controller

**Files:**
- Create: `js/player-controller.js`

**Interfaces:**
- Consumes: `window.YT.Player` (available only after `loadYouTubeIframeAPI()` from Task 5 resolves)
- Produces: `createPlayer(containerId: string, videoId: string): YT.Player` and `setStreamVisualState(wrapperEl: HTMLElement, isPrimary: boolean): void` — both exported from `js/player-controller.js`. Used by Task 8 (`app.js`).

- [ ] **Step 1: Write the implementation**

Create `js/player-controller.js`:

```js
export function createPlayer(containerId, videoId) {
  return new YT.Player(containerId, {
    videoId,
    playerVars: {
      autoplay: 1,
      mute: 1,
      playsinline: 1,
    },
  });
}

export function setStreamVisualState(wrapperEl, isPrimary) {
  wrapperEl.classList.toggle('primary', isPrimary);
  wrapperEl.classList.toggle('secondary', !isPrimary);
}
```

This is browser/DOM-only code (depends on the global `YT` object and real DOM elements), verified manually in Task 8's end-to-end check, per the spec's testing approach.

- [ ] **Step 2: Commit**

```bash
git add js/player-controller.js
git commit -m "Add player controller for creation and visual state"
```

---

### Task 7: Stream grid layout CSS

**Files:**
- Modify: `css/styles.css`

**Interfaces:**
- Consumes: the class names toggled by `setStreamVisualState` from Task 6 (`primary`, `secondary`) and the layout classes set by Task 8 (`layout-2`, `layout-3` on `#stream-grid`)
- Produces: nothing consumed by later tasks (visual-only)

- [ ] **Step 1: Append layout rules to `css/styles.css`**

Add to the end of `css/styles.css`:

```css
.stream-grid {
  display: grid;
  gap: 8px;
  padding: 8px;
}

.stream-grid.layout-3 {
  grid-template-columns: repeat(2, 1fr);
}

.stream-grid.layout-3 .stream-wrapper.primary {
  grid-column: 1 / span 2;
}

.stream-grid.layout-2 {
  grid-template-columns: 3fr 1fr;
}

.stream-grid.layout-2 .stream-wrapper.primary {
  grid-column: 1;
}

.stream-grid.layout-2 .stream-wrapper.secondary {
  grid-column: 2;
}

.stream-wrapper {
  position: relative;
  cursor: pointer;
}

.player-mount {
  width: 100%;
  aspect-ratio: 16 / 9;
}

.stream-wrapper.primary .player-mount {
  outline: 4px solid #2d7dd2;
}

.stream-label {
  position: absolute;
  bottom: 4px;
  left: 4px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 0.75rem;
  padding: 2px 6px;
  border-radius: 3px;
  max-width: 90%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
```

- [ ] **Step 2: Commit**

```bash
git add css/styles.css
git commit -m "Add stream grid layout styles"
```

---

### Task 8: App wiring (full integration)

**Files:**
- Create: `js/app.js`

**Interfaces:**
- Consumes: `extractVideoId` (Task 2), `createInitialState`/`selectPrimary` (Task 3), `fetchLabel` (Task 4), `loadYouTubeIframeAPI` (Task 5), `createPlayer`/`setStreamVisualState` (Task 6), and the DOM structure from Task 1.
- Produces: the fully working application — no later task depends on this one.

- [ ] **Step 1: Write the implementation**

Create `js/app.js`:

```js
import { extractVideoId } from './youtube-url.js';
import { createInitialState, selectPrimary } from './stream-state.js';
import { fetchLabel } from './label-fetcher.js';
import { loadYouTubeIframeAPI } from './youtube-loader.js';
import { createPlayer, setStreamVisualState } from './player-controller.js';

const form = document.getElementById('setup-form');
const setupScreen = document.getElementById('setup-screen');
const streamGrid = document.getElementById('stream-grid');

let state = null;
let players = [];
let wrappers = [];

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const urls = [
    document.getElementById('url-1').value.trim(),
    document.getElementById('url-2').value.trim(),
    document.getElementById('url-3').value.trim(),
  ].filter((url) => url.length > 0);

  if (urls.length < 2) {
    alert('Please enter at least 2 YouTube URLs.');
    return;
  }

  const videoIds = urls.map(extractVideoId);
  if (videoIds.some((id) => id === null)) {
    alert('One or more URLs could not be recognized as YouTube video links.');
    return;
  }

  setupScreen.hidden = true;
  streamGrid.hidden = false;
  streamGrid.classList.add(urls.length === 3 ? 'layout-3' : 'layout-2');

  wrappers = urls.map((_, index) => document.getElementById(`stream-wrapper-${index}`));
  wrappers.forEach((wrapper, index) => {
    wrapper.hidden = index >= urls.length;
  });

  state = createInitialState(urls.length);

  await loadYouTubeIframeAPI();

  players = videoIds.map((videoId, index) => createPlayer(`player-${index}`, videoId));

  applyVisualState();

  urls.forEach((url, index) => {
    fetchLabel(url, `Stream ${index + 1}`).then((label) => {
      document.getElementById(`label-${index}`).textContent = label;
    });
  });

  wrappers.forEach((wrapper, index) => {
    wrapper.addEventListener('click', () => {
      state = selectPrimary(state, index);
      applyVisualState();
    });
  });
});

function applyVisualState() {
  players.forEach((player, index) => {
    const isPrimary = index === state.primaryIndex;
    setStreamVisualState(wrappers[index], isPrimary);
    if (isPrimary) {
      player.unMute();
    } else {
      player.mute();
    }
  });
}
```

- [ ] **Step 2: Manual verification — 2-stream setup**

Start a local static server from the project root: `npx --yes serve .`

Open the printed local URL in a browser. Paste any two public YouTube video URLs (e.g. two different public live streams, or any two public videos if no live stream is available) into Stream 1 and Stream 2, leave Stream 3 blank, and click "Start Watching."

Expected:
- Both videos load and play (video 1 unmuted/primary, larger with a blue outline; video 2 muted/secondary, smaller).
- Each stream shows a small text label in the bottom-left corner matching that video's real YouTube title.
- Clicking the secondary stream makes it primary (grows, gains the outline, becomes audible) and the first stream shrinks and mutes.
- Seeking/rewinding on either stream's native YouTube controls works without affecting the other stream or losing the primary/secondary state.

- [ ] **Step 3: Manual verification — 3-stream setup**

Reload the page, fill in all three URL fields with three different public YouTube videos, and click "Start Watching."

Expected:
- Primary stream renders large across the top; the other two render smaller in a row below.
- Clicking either smaller stream promotes it to primary (moves to the top position, gains the outline, becomes audible) and demotes the previous primary.

- [ ] **Step 4: Manual verification — embedding-disabled case**

If you have access to a real YouTube stream link, test it specifically to confirm embedding is allowed (the player should load and play normally). If a video has embedding disabled, the IFrame API will show an in-player error instead of video — this is expected per the spec's noted constraint, not a bug to fix here.

- [ ] **Step 5: Commit**

```bash
git add js/app.js
git commit -m "Wire up full app: setup form, players, labels, primary switching"
```

---

### Task 9: GitHub Pages deployment readiness

**Files:**
- Create: `README.md`

**Interfaces:**
- Consumes: nothing
- Produces: nothing (documentation only)

- [ ] **Step 1: Write `README.md`**

```markdown
# Video Multi-View

Watch 2–3 YouTube streams side by side in one page. Click any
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
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "Add README with local run and deployment instructions"
```
