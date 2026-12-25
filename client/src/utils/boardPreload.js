const BOARD_SRC = '/tablero-oca.webp';

let ready = false;
let loadPromise = null;

export function isBoardImageReady() {
  return ready;
}

/**
 * Preloads and decodes the high-res board WebP so it renders instantaneously
 * when transitioning from Home/Lobby into the game screen.
 */
export function preloadBoardImage() {
  if (ready) return Promise.resolve(true);
  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve) => {
    const img = new Image();
    img.src = BOARD_SRC;

    const markReady = () => {
      ready = true;
      resolve(true);
    };

    const handleLoad = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(markReady).catch(markReady);
      } else {
        markReady();
      }
    };

    if (img.complete && img.naturalWidth > 0) {
      handleLoad();
      return;
    }

    img.addEventListener('load', handleLoad, { once: true });
    img.addEventListener('error', () => {
      // Allow gameplay even if offline cache hiccups
      ready = true;
      resolve(false);
    }, { once: true });
  });

  return loadPromise;
}
