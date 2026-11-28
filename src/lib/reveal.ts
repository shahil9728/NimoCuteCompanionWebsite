/**
 * One quiet fade-in for content below the fold, driven by a single IntersectionObserver.
 * Content is visible without JS; with reduced motion nothing is hidden at all.
 * Uses the `translate` property so it never fights an element's own `transform`.
 */
export function initReveal(selector: string, exclude?: string) {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target as HTMLElement;
      io.unobserve(el);
      el.addEventListener('transitionend', () => el.classList.remove('will-reveal', 'is-in'), { once: true });
      el.classList.add('is-in');
    });
  }, { rootMargin: '0px 0px -8% 0px' });

  // Already on screen at load: leave it alone so nothing above the fold flickers. A one-shot
  // observer answers "on screen?" for every element in its first callback, computed with the
  // first paint, instead of a getBoundingClientRect per element that would force a full-page
  // layout in the middle of startup.
  const first = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      first.unobserve(entry.target);
      if (entry.isIntersecting) return;
      entry.target.classList.add('will-reveal');
      io.observe(entry.target);
    });
  });
  document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
    if (exclude && el.closest(exclude)) return;
    first.observe(el);
  });
}
