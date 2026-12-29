import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Layers, MapPin, Search } from 'lucide-react';
import InteractiveMap from '../components/InteractiveMap';
import { ErrorState, PageLoader } from '../components/ui';
import { api, cn } from '../lib/api';
import { usePageMeta } from '../lib/seo';

const LEGEND = [
  ['beaches-coastal', 'Beaches', '#1F6B50'], ['mountains-hiking', 'Mountains', '#2C6485'], ['waterfalls', 'Waterfalls', '#23808F'],
  ['wildlife-safari', 'Wildlife', '#A36A22'], ['historical-cultural', 'Heritage', '#8F563C'], ['adventure-outdoor', 'Adventure', '#B08A45'],
  ['lakes-nature', 'Nature', '#3C7650'], ['hidden-gems', 'Hidden gems', '#6A4B88']
];

export default function MapPage() {
  const [destinations, setDestinations] = useState([]);
  const [meta, setMeta] = useState({ categories: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  usePageMeta('Interactive Sri Lanka Map', 'Explore every LankaExplore destination on an interactive map of Sri Lanka. Search, filter and preview places before you go.');

  const load = () => {
    setLoading(true); setError(null);
    Promise.all([api('/destinations?limit=48&sort=alpha'), api('/meta')])
      .then(([d, m]) => { setDestinations(d.items); setMeta(m); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return destinations.filter((d) => {
      if (category && d.category.slug !== category) return false;
      if (!term) return true;
      return [d.name, d.district.name, d.province.name, d.category.name, d.tagline].some((v) => String(v).toLowerCase().includes(term));
    });
  }, [destinations, q, category]);

  return (
    <>
      <section className="relative overflow-hidden bg-sand/70 pt-28 pb-9 sm:pt-36 sm:pb-11 dark:bg-white/[0.025]">
        <div className="pointer-events-none absolute -top-20 right-[10%] h-72 w-72 rounded-full bg-gold/20 blur-[100px]" />
        <div className="page-x relative">
          <p className="eyebrow">The whole island, one view</p>
          <div className="mt-4 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div>
              <h1 className="font-display text-[clamp(2.4rem,5.2vw,4.4rem)] leading-[0.98] font-extrabold tracking-[-0.045em]">Explore Sri Lanka <span className="text-emerald dark:text-gold">on the map.</span></h1>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-charcoal/62 dark:text-ivory/62">Click any marker to preview a place, see its photograph and open the full guide. Zoom, pan and filter the island by what you feel like exploring.</p>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-charcoal/55 dark:text-ivory/55">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-forest/10 bg-white/70 px-3 py-2 dark:border-white/10 dark:bg-white/5"><MapPin size={13} className="text-emerald dark:text-gold" /> {destinations.length} places mapped</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-forest/10 bg-white/70 px-3 py-2 dark:border-white/10 dark:bg-white/5"><Layers size={13} className="text-emerald dark:text-gold" /> 8 experience markers</span>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-ivory pb-20 dark:bg-night">
        <div className="page-x">
          {error ? <ErrorState title="The map could not be loaded" message={error} onRetry={load} /> : loading ? <PageLoader label="Placing the pins…" /> : (
            <div className="grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
              <aside className="order-2 flex max-h-[720px] flex-col overflow-hidden rounded-[1.8rem] border border-forest/8 bg-white shadow-soft lg:order-1 dark:border-white/8 dark:bg-night-soft">
                <div className="space-y-3 border-b border-forest/7 p-4 dark:border-white/8">
                  <label className="relative block">
                    <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-emerald dark:text-gold" />
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search places, districts…" aria-label="Search mapped destinations" className="input py-2.5 pl-10 text-[13px] font-semibold" />
                  </label>
                  <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                    <button onClick={() => setCategory('')} className={cn('chip shrink-0 !px-3 !py-1.5', !category && 'chip-active')}>All</button>
                    {meta.categories.map((c) => <button key={c.slug} onClick={() => setCategory(category === c.slug ? '' : c.slug)} className={cn('chip shrink-0 !px-3 !py-1.5', category === c.slug && 'chip-active')}>{c.name.split(' ')[0]}</button>)}
                  </div>
                </div>
                <div className="no-scrollbar flex-1 overflow-y-auto p-2.5">
                  {filtered.length === 0 ? <p className="px-3 py-8 text-center text-sm text-charcoal/55 dark:text-ivory/55">No mapped places match. Try another search or filter.</p> : (
                    <ul className="space-y-1">
                      {filtered.map((d) => (
                        <li key={d.id}>
                          <Link to={`/destinations/${d.slug}`} className="group flex items-center gap-3 rounded-2xl p-2 transition hover:bg-forest/5 dark:hover:bg-white/5">
                            <img src={d.imageUrl} alt="" loading="lazy" className="h-14 w-16 shrink-0 rounded-xl object-cover" />
                            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{d.name}</span><span className="mt-0.5 block truncate text-[11px] text-charcoal/50 dark:text-ivory/50">{d.category.name} · {d.district.name}</span></span>
                            <ArrowUpRight size={15} className="mr-1 shrink-0 text-charcoal/30 transition group-hover:text-emerald dark:text-ivory/30 dark:group-hover:text-gold" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="border-t border-forest/7 px-4 py-3 text-[11px] font-semibold text-charcoal/50 dark:border-white/8 dark:text-ivory/50">Showing {filtered.length} of {destinations.length} mapped places</div>
              </aside>

              <div className="order-1 lg:order-2">
                <div className="overflow-hidden rounded-[1.8rem] border border-forest/8 shadow-soft dark:border-white/8">
                  <InteractiveMap destinations={filtered} heightClass="h-[62svh] min-h-[440px] lg:h-[720px]" />
                </div>
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 rounded-2xl border border-forest/7 bg-white px-4 py-3 dark:border-white/8 dark:bg-night-soft">
                  {LEGEND.map(([slug, label, color]) => (
                    <button key={slug} onClick={() => setCategory(category === slug ? '' : slug)} className={cn('inline-flex items-center gap-1.5 text-[11px] font-bold transition', category === slug ? 'text-emerald dark:text-gold' : 'text-charcoal/55 hover:text-charcoal dark:text-ivory/55 dark:hover:text-ivory')}>
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} /> {label}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-charcoal/45 dark:text-ivory/45">Map tiles and data © OpenStreetMap contributors. Map markers use straight-line positions; always check local road access and travel advice before setting off.</p>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
