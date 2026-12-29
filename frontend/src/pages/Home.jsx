import { useCallback, useEffect, useState } from 'react';
import Hero from '../components/home/Hero';
import { FeaturedSection, ExperiencesSection, MapPreviewSection } from '../components/home/HomeSections';
import { HiddenGemsSection, InspirationSection, PlannerCTA } from '../components/home/HomeSections2';
import { api } from '../lib/api';
import { usePageMeta } from '../lib/seo';

export default function Home() {
  const [meta, setMeta] = useState({ categories: [], stats: null });
  const [featured, setFeatured] = useState([]);
  const [gems, setGems] = useState([]);
  const [mapPoints, setMapPoints] = useState([]);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  usePageMeta(null, 'Discover Sri Lanka beyond the ordinary. Explore curated destinations, hidden gems, an interactive island map and a personal trip planner.');

  const load = useCallback(async () => {
    setLoading(true); setError(false);
    const [m, f, h, all, a] = await Promise.allSettled([
      api('/meta'),
      api('/destinations?featured=1&limit=6&sort=popular'),
      api('/destinations?hidden=1&limit=8&sort=popular'),
      api('/destinations?limit=48&sort=popular'),
      api('/articles')
    ]);
    if (m.status === 'fulfilled') setMeta({ categories: m.value.categories, stats: m.value.stats });
    if (f.status === 'fulfilled') setFeatured(f.value.items); else setError(true);
    if (h.status === 'fulfilled') setGems(h.value.items);
    if (all.status === 'fulfilled') setMapPoints(all.value.items);
    if (a.status === 'fulfilled') setArticles(a.value.items);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <Hero featured={featured} stats={meta.stats} />
      <FeaturedSection featured={featured} loading={loading} error={error} onRetry={load} />
      <ExperiencesSection categories={meta.categories} />
      <MapPreviewSection destinations={mapPoints} loading={loading} categories={meta.categories} />
      <HiddenGemsSection gems={gems} loading={loading} />
      <InspirationSection articles={articles} loading={loading} />
      <PlannerCTA />
    </>
  );
}
