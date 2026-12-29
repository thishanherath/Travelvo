import { useEffect } from 'react';

function setMeta(selector, attr, value) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    const m = selector.match(/\[(name|property)="([^"]+)"\]/);
    if (m) el.setAttribute(m[1], m[2]);
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

export function usePageMeta(title, description, image = '/images/hero.webp') {
  useEffect(() => {
    const full = title ? `${title} — Travelvo Sri Lanka` : 'Travelvo Sri Lanka — Discover Sri Lanka Beyond the Ordinary';
    document.title = full;
    if (description) {
      setMeta('meta[name="description"]', 'content', description);
      setMeta('meta[property="og:description"]', 'content', description);
    }
    setMeta('meta[property="og:title"]', 'content', full);
    setMeta('meta[property="og:image"]', 'content', image?.startsWith('http') ? image : `${window.location.origin}${image}`);
    setMeta('meta[name="twitter:title"]', 'content', full);
  }, [title, description, image]);
}
