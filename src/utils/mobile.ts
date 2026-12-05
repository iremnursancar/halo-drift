import { sfx } from '../audio/Sfx';

/**
 * Browser-level guards so the page behaves like a native game:
 * no scroll/bounce, no pinch/double-tap zoom, no long-press menu / selection.
 */
export function installMobileGuards(): void {
  const prevent = (e: Event) => {
    if (e.cancelable) e.preventDefault();
  };

  document.addEventListener('contextmenu', prevent);
  document.addEventListener('selectstart', prevent);
  document.addEventListener('dragstart', prevent);
  document.addEventListener('dblclick', prevent);
  // iOS Safari pinch gestures
  document.addEventListener('gesturestart', prevent as EventListener);
  document.addEventListener('gesturechange', prevent as EventListener);
  // Block scroll / rubber-band / pinch zoom
  document.addEventListener('touchmove', prevent, { passive: false });
  document.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length > 1) prevent(e);
    },
    { passive: false },
  );

  // Audio can only start from a user gesture.
  const unlock = () => sfx.unlock();
  document.addEventListener('pointerdown', unlock, { capture: true });
  document.addEventListener('touchend', unlock, { capture: true });
  document.addEventListener('keydown', unlock, { capture: true });
}
