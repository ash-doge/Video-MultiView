import { extractVideoId } from './youtube-url.js';
import { createInitialState, selectPrimary } from './stream-state.js';
import { fetchLabel } from './label-fetcher.js';
import { loadYouTubeIframeAPI } from './youtube-loader.js';
import { createPlayer, setStreamVisualState } from './player-controller.js';

const form = document.getElementById('setup-form');
const setupScreen = document.getElementById('setup-screen');
const streamGrid = document.getElementById('stream-grid');
const viewModeSwitcher = document.getElementById('view-mode-switcher');
const viewModeButtons = viewModeSwitcher.querySelectorAll('.mode-btn');

let state = null;
let players = [];
let wrappers = [];
let playerReady = [];

function applyViewMode(mode) {
  streamGrid.classList.remove('mode-spotlight', 'mode-equal', 'mode-theater');
  streamGrid.classList.add(`mode-${mode}`);
  viewModeButtons.forEach((button) => {
    button.classList.toggle('active', button.dataset.mode === mode);
  });
}

// The switcher markup is static (present from page load), so its listeners
// are wired once here rather than inside the submit handler.
viewModeButtons.forEach((button) => {
  button.addEventListener('click', () => applyViewMode(button.dataset.mode));
});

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
  // extractVideoId returns null when it can't parse a video id at all, but it
  // can also return '' (empty string) for a URL like "...watch?v=" where the
  // query param is present but empty. Both are "not a usable id", so guard
  // against any falsy value here rather than only `=== null`.
  if (videoIds.some((id) => !id)) {
    alert('One or more URLs could not be recognized as YouTube video links.');
    return;
  }

  setupScreen.hidden = true;
  streamGrid.hidden = false;
  viewModeSwitcher.hidden = false;
  streamGrid.classList.add(urls.length === 3 ? 'layout-3' : 'layout-2');
  applyViewMode('spotlight');

  // The DOM always has 3 wrapper slots (stream-wrapper-0..2), but `urls`
  // (and thus `wrappers`) only has 2 or 3 entries. Hide/show against all
  // 3 DOM ids directly so the unused slot in a 2-stream session is hidden,
  // independent of the urls.length-sized `wrappers` array used below.
  [0, 1, 2].forEach((i) => {
    document.getElementById(`stream-wrapper-${i}`).hidden = i >= urls.length;
  });
  wrappers = urls.map((_, index) => document.getElementById(`stream-wrapper-${index}`));

  state = createInitialState(urls.length);
  playerReady = urls.map(() => false);

  // Label fetching and click-listener attachment must not be blocked on the
  // YouTube IFrame API or individual players becoming ready, so they run
  // right after the wrappers exist rather than after player creation below.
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

  applyVisualState();

  await loadYouTubeIframeAPI();

  players = videoIds.map((videoId, index) =>
    createPlayer(`player-${index}`, videoId, {
      onReady: () => {
        playerReady[index] = true;
        applyVisualState();
      },
    })
  );
  // Exposed for manual/automated verification (e.g. headless-Chrome scripts)
  // to inspect per-player mute/state without otherwise affecting behavior.
  window.__players = players;
});

function applyVisualState() {
  wrappers.forEach((wrapper, index) => {
    setStreamVisualState(wrapper, index === state.primaryIndex);
  });

  // mute()/unMute() only exist once a given player's onReady has fired, so
  // skip players that aren't ready yet; their onReady callback re-runs this
  // function once they are, applying the correct mute state at that point.
  players.forEach((player, index) => {
    if (!playerReady[index]) {
      return;
    }
    if (index === state.primaryIndex) {
      player.unMute();
    } else {
      player.mute();
    }
  });
}
