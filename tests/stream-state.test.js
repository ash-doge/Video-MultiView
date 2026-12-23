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
