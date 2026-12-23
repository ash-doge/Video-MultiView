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
