# Video Multi-View — Design Spec

Date: 2026-12-21

## Summary

A single static webpage, hosted free on GitHub Pages, that lets a viewer
watch 2–3 YouTube live streams (or archived VODs) side by side, with
one "primary" stream enlarged and audible at a time, and a small discreet
label on each stream (auto-derived from the YouTube video's title) so
it's clear which game is which. There is no backend, no OBS, no
rebroadcast to a new YouTube channel — each visitor's browser renders
and controls its own session independently.

## Background / Why This Shape

The original idea was a "knockoff RedZone" broadcast — a single produced
stream switching between multiple live games, published to a YouTube
channel for an audience to watch. That approach was rejected for two
reasons:

1. **Legal risk**: capturing/restreaming full broadcasts you don't hold
   rights to is copyright infringement, not a gray area. This project
   only uses YouTube's standard public embed mechanism on streams the
   source channel has made publicly embeddable — not a captured
   restream. Separately confirming with the content owner that this use
   is welcome is still recommended.
2. **Complexity**: a produced broadcast requires OBS, a restream
   pipeline, and either an automated director (state machine, dwell
   timers, auto-return logic) or a continuously-staffed human operator.

Switching to a personal multi-stream webpage (in the spirit of existing
tools like multistre.am/multitwitch for Twitch) removes all of that:
every visitor is their own "operator," YouTube's own player does the
heavy lifting, and the page itself can be 100% static.

## Goals

- Watch 2–3 YouTube streams (live or VOD) at once, each with full
  native YouTube playback controls (play/pause/seek/rewind-into-DVR).
- Exactly one stream is "primary": visually larger, bold-outlined, and
  the only one with audible sound.
- Clicking any non-primary stream makes it primary immediately; it stays
  primary until a different stream is clicked.
- Each stream shows a small, unobtrusive label (its YouTube video title,
  fetched automatically) so it's easy to tell which game is which at a
  glance.
- Zero backend, zero hosting cost: a static page on GitHub Pages.

## Non-Goals (out of scope for this spec)

- Automatic/forced switching of the primary stream (switching is manual
  click only, per explicit decision during brainstorming).
- Goal/penalty alerts or any live-game-event detection (explicitly
  dropped — may be revisited later as a separate feature, but is fully
  out of scope for this spec; no external data feed is used at all).
- Auto-matching a YouTube link to a game or game ID (no longer
  needed, since no game-event feed is consumed).
- Any production/broadcast pipeline (OBS, restreaming, a dedicated
  YouTube channel).

## Architecture

Three pieces, all running client-side in the visitor's browser:

1. **Stream Grid** — renders 2–3 embedded players via the YouTube IFrame
   Player API from user-pasted links. Layout: with 3 streams, primary is
   large across the top with two secondaries smaller in a row below;
   with 2 streams, primary is large with one smaller secondary alongside.
2. **Primary/Audio Controller** — holds the single source of truth for
   "which stream is primary." On click of any secondary stream: resize
   it to primary size, apply the bold outline, unmute it, and mute/shrink
   the previous primary. No automated logic changes this state — manual
   click only.
3. **Label Fetcher** — for each pasted YouTube link, calls YouTube's
   public oEmbed endpoint directly from the browser (confirmed
   CORS-enabled, no proxy or API key required):
   `https://www.youtube.com/oembed?url=<video_url>&format=json`. Takes
   the returned `title` field and renders it as a small, unobtrusive
   label overlay in a corner of that stream's embed — present
   regardless of primary/secondary state. If the request fails (e.g.
   network issue), fall back to a generic label like "Stream 1".

## Setup Flow (per visitor session)

1. Visitor pastes a YouTube URL for each stream (2 or 3 total).
2. The Label Fetcher resolves and displays each stream's title
   automatically — no manual labeling needed.
3. First-entered stream defaults to primary; audio is muted on all
   streams until the visitor interacts with the page once (browser
   autoplay-with-sound restrictions require a user gesture — a single
   "Start Watching" click satisfies this for all embeds).

## Playback Behavior

Because each embed is YouTube's real player (via the IFrame Player API),
standard controls work independently per stream with no extra code:
play/pause, seek, rewinding into the live DVR buffer (if the broadcast
allows it, true for virtually all public live streams), fullscreen,
playback speed. Rewinding one stream has no effect on any other stream
or on the app's own primary/audio state. The same mechanism applies
unchanged to finished VODs.

## View Counting

Because streams are embedded (not captured/proxied), all view counts,
watch time, concurrent-live-viewer counts, and ad serving are tracked
entirely by YouTube, exactly as if watched directly on youtube.com — the
page only tells the browser which iframe to load. The source channel
gets full credit for all viewing done through this page.

## Technical Notes / Verified Constraints

- **oEmbed CORS**: YouTube's public oEmbed endpoint
  (`https://www.youtube.com/oembed`) sends
  `Access-Control-Allow-Origin` reflecting the request's `Origin` —
  confirmed by direct testing — so it can be called from browser JS on
  GitHub Pages with no proxy or API key.
- **Embedding must be allowed**: a video's uploader can disable
  embedding; if so, the IFrame Player API will fail to play that video.
  Worth a quick manual check against a real stream link before
  building this out.

## Hosting

Static `index.html` + JS/CSS, committed to a GitHub repo and served via
GitHub Pages. No server, no database, no recurring cost.

## Testing Approach

Since there's no backend, testing is primarily manual/browser-based:

- Unit-test the pure logic that can be isolated from the DOM: the
  primary/switch state transitions, and label fallback behavior when
  the oEmbed request fails.
- Manual verification of 2-stream and 3-stream layouts, click-to-switch
  primary, label display, and native YouTube controls (seek/rewind) not
  interfering with app state.
