export function getCachedRumahBlokTimurSprite(): HTMLCanvasElement | null {
  return cachedRumahBlokTimurSprite;
}

export function preloadRumahBlokTimurSprite(): Promise<HTMLCanvasElement | null> {
  if (cachedRumahBlokTimurSprite) return Promise.resolve(cachedRumahBlokTimurSprite);
  if (rumahBlokTimurLoadingPromise) return rumahBlokTimurLoadingPromise;
  rumahBlokTimurLoadingPromise = loadTransparentCroppedSprite(
    RUMAH_BLOK_TIMUR_IMAGE_URL,
    560
  ).then((clean) => {
    cachedRumahBlokTimurSprite = clean;
    return clean;
  });
  return rumahBlokTimurLoadingPromise;
}