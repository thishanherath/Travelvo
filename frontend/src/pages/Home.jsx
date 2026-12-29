import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Route, Sun } from 'lucide-react';
import Hero from '../components/home/Hero';
import { FeaturedSection, ExperiencesSection, MapPreviewSection } from '../components/home/HomeSections';
import { HiddenGemsSection, InspirationSection } from '../components/home/HomeSections2';
import { api } from '../lib/api';
import { usePageMeta } from '../lib/seo';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function Home() {
  const [meta, setMeta] = useState({ categories: [], stats: null });
  const [featured, setFeatured] = useState([]);
  const [gems, setGems] = useState([]);
  const [mapPoints, setMapPoints] = useState([]);
  const [articles, setArticles] = useState([]);
  const [trails, setTrails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const currentMonth = new Date().getMonth() + 1;

  usePageMeta(null, 'Discover Sri Lanka beyond the ordinary. Explore curated destinations, seasonal recommendations, curated trails and an interactive island map.');

  const load = useCallback(async () => {
    setLoading(true); setError(false);
    const [m, f, h, all, a, tr] = await Promise.allSettled([
      api('/meta'),
      api('/destinations?featured=1&limit=6&sort=popular'),
      api('/destinations?hidden=1&limit=8&sort=popular'),
      api('/destinations?limit=48&sort=popular'),
      api('/articles'),
      api('/trails')
    ]);
    if (m.status === 'fulfilled') setMeta({ categories: m.value.categories, stats: m.value.stats });
    if (f.status === 'fulfilled') setFeatured(f.value.items); else setError(true);
    if (h.status === 'fulfilled') setGems(h.value.items);
    if (all.status === 'fulfilled') setMapPoints(all.value.items);
    if (a.status === 'fulfilled') setArticles(a.value.items);
    if (tr.status === 'fulfilled') setTrails(tr.value.items || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <Hero featured={featured} stats={meta.stats} />
      <FeaturedSection featured={featured} loading={loading} error={error} onRetry={load} />
      <ExperiencesSection categories={meta.categories} />
      <MapPreviewSection destinations={mapPoints} loading={loading} categories={meta.categories} />
      {trails.length > 0 && (
        <section className="bg-sand/60 py-16 sm:py-24 dark:bg-white/[0.025]">
          <div className="page-x">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="eyebrow">Smarter discovery</p>
                <h2 className="mt-3 font-display text-[clamp(1.9rem,3.8vw,3.1rem)] leading-tight font-extrabold tracking-[-0.04em]">
                  Curated trails & <span className="text-emerald dark:text-gold">seasonal picks</span>
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to={`/explore?month=${currentMonth}`} className="btn-ghost btn-sm"><Sun size={14} /> Best in {MONTH_NAMES[currentMonth - 1]}</Link>
                <Link to="/trails" className="btn-primary btn-sm">All trails <ArrowRight size={14} /></Link>
              </div>
            </div>
            <div className="mt-9 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {trails.slice(0, 4).map((t) => (
                <Link key={t.slug} to={`/trails/${t.slug}`} className="group flex flex-col overflow-hidden rounded-[1.75rem] border border-forest/8 bg-white shadow-soft transition-all duration-500 hover:-translate-y-1 hover:shadow-lift dark:border-white/8 dark:bg-night-soft">
                  <div className="relative aspect-[4/3] overflow-hidden bg-forest">
                    <img src={t.coverImage} alt={t.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                    <span className="absolute inset-0 bg-gradient-to-t from-forest-deep/80 via-transparent to-transparent" />
                    <span className="absolute top-3 left-3 rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold text-forest uppercase">{t.durationDays} Days</span>
                    <span className="absolute right-3 bottom-3 left-3 text-[11px] font-bold text-gold-light">{t.seasonTag}</span>
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="font-display text-lg leading-snug font-extrabold group-hover:text-emerald dark:group-hover:text-gold">{t.title}</h3>
                    <p className="mt-1.5 line-clamp-2 text-xs text-charcoal/62 dark:text-ivory/62">{t.subtitle}</p>
                    <div className="mt-auto flex items-center gap-3 pt-4 text-[11px] font-bold text-charcoal/55 dark:text-ivory/55">
                      <span className="inline-flex items-center gap-1"><Route size={12} className="text-emerald dark:text-gold" /> ~{t.totalRoadKm} km</span>
                      <span className="inline-flex items-center gap-1"><Clock size={12} className="text-emerald dark:text-gold" /> ~{t.totalDriveLabel}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
      <HiddenGemsSection gems={gems} loading={loading} />
      <InspirationSection articles={articles} loading={loading} />
    </>
  );
}
