import { track } from './analytics';
import { hasJoined } from './joined';

// Extra GA4 signals for "how do people see Nimo", shared by the home page and the content
// pages: which sections people actually reach, where they click next (nav, footer, guide
// cards, links in the text, social icons), which menus they open, and whether this
// browser already joined the waitlist (user property, so GA4 can split joined vs not).
export function initInsights() {
  if (hasJoined()) track.markJoined();

  // Sections and article headings: one section_view each, when its top passes 60% of the
  // screen. A scroll check rather than IntersectionObserver, because a fast flick can carry a
  // short heading past the line between two frames and the observer would never report it.
  let pending = Array.from(document.querySelectorAll<HTMLElement>('main section[aria-label], article.prose > h2'));
  let queued = false;
  const check = () => {
    queued = false;
    const line = window.innerHeight * 0.6;
    pending = pending.filter((el) => {
      if (el.getBoundingClientRect().top > line) return true;
      track.sectionView(el.tagName === 'H2' ? 'h2: ' + el.textContent : el.id || el.getAttribute('aria-label') || 'section');
      return false;
    });
    if (!pending.length) window.removeEventListener('scroll', onScroll);
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  // First check just after the first paint. Reading positions while the page is still being
  // set up forces an extra full-page layout in the middle of startup (hundreds of ms on a
  // slow phone).
  requestAnimationFrame(() => setTimeout(check, 0));

  // Link clicks, tagged by where on the page they happened.
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest('a') as HTMLAnchorElement | null;
    if (!a) return;
    const href = a.getAttribute('href') || '';
    const area = a.closest('.nav-drop-panel') ? 'nav_menu'
      : a.closest('#mobileMenu') ? 'mobile_menu'
      : a.closest('#nav') ? 'nav'
      : a.closest('footer') ? 'footer'
      : a.closest('.guides') ? 'guide_card'
      : a.closest('article') ? 'article'
      : a.closest('#surveyModal') ? 'survey'
      : 'page';
    const social = /x\.com|twitter\.com/.test(href) ? 'x' : /instagram\.com/.test(href) ? 'instagram'
      : /tiktok\.com/.test(href) ? 'tiktok' : '';
    if (social) { track.socialClick(social, area); return; }
    if (!href.startsWith('/')) return;
    if (area === 'nav' || area === 'nav_menu' || area === 'mobile_menu' || area === 'footer') {
      // dropdown items hold a title <b> plus a description; report the title only
      track.navClick(area, (a.querySelector('b') || a).textContent || '', href);
    } else {
      track.contentClick(area, href);
    }
  }, { capture: true });

  // Opening the Guides / Compare dropdowns: counted when a menu really opens (navMenu.ts sets aria-expanded).
  document.querySelectorAll('.nav-drop').forEach((d) => {
    const btn = d.querySelector('.nav-drop-btn');
    if (!btn) return;
    let open = false;
    new MutationObserver(() => {
      const now = btn.getAttribute('aria-expanded') === 'true';
      if (now && !open) track.navMenuOpen((btn.textContent || '').trim());
      open = now;
    }).observe(btn, { attributes: true, attributeFilter: ['aria-expanded'] });
  });
}
