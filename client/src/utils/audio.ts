export async function extractAudioDuration(file: File): Promise<number | undefined> {
  if (typeof window === 'undefined') {
    return undefined;
  }
  const url = URL.createObjectURL(file);
  try {
    const duration = await new Promise<number | undefined>((resolve) => {
      const audio = document.createElement('audio');
      audio.preload = 'metadata';
      audio.src = url;
      const cleanup = () => {
        audio.removeAttribute('src');
        audio.load();
      };
      const onLoaded = () => {
        cleanup();
        resolve(Number.isFinite(audio.duration) ? audio.duration : undefined);
      };
      const onError = () => {
        cleanup();
        resolve(undefined);
      };
      audio.addEventListener('loadedmetadata', onLoaded, { once: true });
      audio.addEventListener('error', onError, { once: true });
      setTimeout(() => {
        cleanup();
        resolve(undefined);
      }, 15_000);
    });
    return duration;
  } finally {
    URL.revokeObjectURL(url);
  }
}
