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
