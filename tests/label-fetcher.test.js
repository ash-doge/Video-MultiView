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
