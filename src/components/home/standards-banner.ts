// Two parts make one continuous row without duplicating links or focus
// targets. Without scripts this remains a native horizontal scroll area.
function enhanceBanner(banner: HTMLElement) {
  const strip = banner.querySelector<HTMLElement>('.logos')!;
  const control = banner.querySelector<HTMLButtonElement>('[data-motion]')!;
  const pauseLabel = control.getAttribute('aria-label')!;
  const resumeLabel = control.dataset.resume!;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let visible = false;
  let hovering = false;
  let touch: Touch | undefined;
  let frame = 0;

  function update() {
    cancelAnimationFrame(frame);
    if (control.hidden || !visible || control.hasAttribute('data-paused') ||
        hovering || touch || strip.matches(':focus-within')) return;

    let position = strip.scrollLeft;
    let previous = performance.now();
    let first = strip.firstElementChild as HTMLElement;
    let width = first.getBoundingClientRect().width;
    function advance(now: number) {
      // Keep subpixels and cap the step after the tab has been in the background.
      position += Math.max(0, Math.min(64, now - previous)) * 0.028;
      previous = now;
      if (position >= width) {
        // The entire first half has left the viewport. Put it back at the
        // far end without disturbing the visible links or their relative order.
        strip.append(first);
        position -= width;
        first = strip.firstElementChild as HTMLElement;
        width = first.getBoundingClientRect().width;
      }
      strip.scrollLeft = position;
      frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
  }

  function setPaused(paused: boolean) {
    control.toggleAttribute('data-paused', paused);
    control.setAttribute('aria-label', paused ? resumeLabel : pauseLabel);
    update();
  }
  control.addEventListener('click', () => setPaused(!control.hasAttribute('data-paused')));
  strip.addEventListener('mouseenter', () => { hovering = true; update(); });
  strip.addEventListener('mouseleave', () => { hovering = false; update(); });
  strip.addEventListener('focusin', update);
  strip.addEventListener('focusout', () => queueMicrotask(update));

  // Only a deliberate horizontal gesture keeps the row paused. A vertical
  // swipe across it should still scroll the page normally.
  strip.addEventListener('touchstart', event => {
    touch = event.touches[0];
    update();
  }, { passive: true });
  strip.addEventListener('touchmove', event => {
    if (!touch || control.hidden || event.touches.length !== 1) return;
    const current = event.touches[0];
    const dx = Math.abs(current.clientX - touch.clientX);
    const dy = Math.abs(current.clientY - touch.clientY);
    if (dx > 8 && dx > dy) setPaused(true);
  }, { passive: true });
  const release = () => { touch = undefined; update(); };
  strip.addEventListener('touchend', release);
  strip.addEventListener('touchcancel', release);

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(strip);
  new ResizeObserver(update).observe(strip);
  function syncMotion() {
    control.hidden = !motion.matches;
    update();
  }
  motion.addEventListener('change', syncMotion);
  syncMotion();
}

for (const banner of document.querySelectorAll<HTMLElement>('[data-banner]')) enhanceBanner(banner);

export {};
