export function createPlayer(containerId, videoId, { onReady } = {}) {
  return new YT.Player(containerId, {
    videoId,
    playerVars: {
      autoplay: 1,
      mute: 1,
      playsinline: 1,
    },
    events: {
      onReady,
    },
  });
}

export function setStreamVisualState(wrapperEl, isPrimary) {
  wrapperEl.classList.toggle('primary', isPrimary);
  wrapperEl.classList.toggle('secondary', !isPrimary);
}
