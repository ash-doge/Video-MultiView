export function createInitialState(count) {
  return { count, primaryIndex: 0 };
}

export function selectPrimary(state, index) {
  if (index < 0 || index >= state.count) {
    return state;
  }
  return { ...state, primaryIndex: index };
}
