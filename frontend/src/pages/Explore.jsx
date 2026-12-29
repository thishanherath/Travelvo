import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ChevronDown, Compass, LocateFixed, Search, SlidersHorizontal, Sun, X } from 'lucide-react';
import DestinationCard from '../components/DestinationCard';
import { EmptyState, ErrorState, Pagination, SkeletonCard } from '../components/ui';
import { api, cn } from '../lib/api';
import { usePageMeta } from '../lib/seo';
import { useToast } from '../context/AppProviders';

const MONTHS = [
  { num: 1, name: 'January' }, { num: 2, name: 'February' }, { num: 3, name: 'March' },
  { num: 4, name: 'April' }, { num: 5, name: 'May' }, { num: 6, name: 'June' },
  { num: 7, name: 'July' }, { num: 8, name: 'August' }, { num: 9, name: 'September' },
  { num: 10, name: 'October' }, { num: 11, name: 'November' }, { num: 12, name: 'December' }
];

const SORTS = [
  { value: 'popular', label: 'Most popular' },
  { value: 'nearest', label: 'Nearest to me' },
  { value: 'season', label: 'Best for season' },
  { value: 'alpha', label: 'Alphabetical (A–Z)' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'newest', label: 'Newest first' }
];

function Select({ label, value, onChange, children }) {
  return (
    <label className="relative block">
      <span className="label">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="input cursor-pointer appearance-none py-2.5 pr-9 text-[13px] font-semibold">
        {children}
      </select>
      <ChevronDown size={15} className="pointer-events-none absolute right-3.5 bottom-3.5 text-charcoal/40 dark:text-ivory/40" />
    </label>
  );
}

export default function Explore() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const [meta, setMeta] = useState({ categories: [], provinces: [], experiences: [] });
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1, seasonContext: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchInput, setSearchInput] = useState(params.get('q') || '');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const { toast } = useToast();
  const resultsRef = useRef(null);
  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const province = params.get('province') || '';
  const district = params.get('district') || '';
  const experience = params.get('experience') || '';
  const month = params.get('month') || '';
  const lat = params.get('lat') || '';
  const lng = params.get('lng') || '';
  const nearMeActive = Boolean(lat && lng);
  const sort = params.get('sort') || (nearMeActive ? 'nearest' : month ? 'season' : 'popular');
  const page = Math.max(parseInt(params.get('page') || '1', 10) || 1, 1);
  const hidden = params.get('hidden') === '1';
  const queryString = params.toString();

  usePageMeta('Explore Places', 'Search and filter Sri Lankan destinations by category, province, district, season and travel experience.');

  useEffect(() => { api('/meta').then(setMeta).catch(() => {}); }, []);
  useEffect(() => { setSearchInput(q); }, [q]);

  const setFilter = useCallback((key, value, replace = false) => {
    const next = new URLSearchParams(params);
    if (value === '' || value == null) next.delete(key); else next.set(key, value);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace });
  }, [params, setParams]);

  // Debounced search-as-you-type.
  useEffect(() => {
    if (searchInput.trim() === q) return;
    const t = setTimeout(() => setFilter('q', searchInput.trim(), true), 380);
    return () => clearTimeout(t);
  }, [searchInput, q, setFilter]);

  const load = useCallback(async (signal) => {
    setLoading(true); setError(null);
    const p = new URLSearchParams(queryString);
    p.set('limit', '12');
    if (!p.get('sort')) p.set('sort', 'popular');
    try {
      const res = await api(`/destinations?${p.toString()}`, { signal });
      setData(res);
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message || 'Could not load destinations.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [queryString]);

  useEffect(() => {
    const ctrl = new AbortController();
    load(ctrl.signal);
    return () => ctrl.abort();
  }, [load]);

  const toggleNearMe = () => {
    if (nearMeActive) {
      const next = new URLSearchParams(params);
      next.delete('lat'); next.delete('lng');
      if (next.get('sort') === 'nearest') next.delete('sort');
      next.delete('page');
      setParams(next);
      return;
    }
    if (!navigator.geolocation) {
      toast('Location services are not supported by your browser.', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = new URLSearchParams(params);
        next.set('lat', pos.coords.latitude.toFixed(5));
        next.set('lng', pos.coords.longitude.toFixed(5));
        next.set('sort', 'nearest');
        next.delete('page');
        setParams(next);
        setLocating(false);
        toast('Showing destinations nearest to you with estimated drive times.');
      },
      () => {
        setLocating(false);
        toast('Could not access your location. Allow location permission to use Near Me.', 'error');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const selectedProvince = useMemo(() => meta.provinces.find((p) => p.slug === province), [meta.provinces, province]);
  const districtOptions = selectedProvince ? selectedProvince.districts : meta.provinces.flatMap((p) => p.districts.map((d) => ({ ...d, province: p.name })));
  const active = [
    ['category', category, meta.categories.find((c) => c.slug === category)?.name],
    ['province', province, selectedProvince?.name],
    ['district', district, districtOptions.find((d) => d.slug === district)?.name],
    ['experience', experience, experience],
    ['month', month, month ? `Best in ${MONTHS[Number(month) - 1]?.name || ''}` : ''],
    ['near', nearMeActive ? '1' : '', nearMeActive ? 'Near me' : ''],
    ['q', q, q ? `“${q}”` : ''],
    ['hidden', hidden ? '1' : '', hidden ? 'Hidden gems only' : '']
  ].filter(([, v]) => v);
  const clearAll = () => { setParams(new URLSearchParams()); setSearchInput(''); };
  const goPage = (n) => {
    setFilter('page', String(n));
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  return (
    <>
      <section className="relative overflow-hidden bg-sand/70 pt-28 pb-14 sm:pt-36 sm:pb-20 dark:bg-white/[0.025]">
        <div className="pointer-events-none absolute -top-24 right-[6%] h-80 w-80 rounded-full bg-gold/20 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-32 left-[12%] h-72 w-72 rounded-full bg-emerald/15 blur-[90px]" />
        <div className="page-x relative">
          <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-xs font-semibold text-charcoal/45 dark:text-ivory/45">
            <Link to="/" className="transition hover:text-emerald dark:hover:text-gold">Home</Link><span>/</span><span className="text-charcoal/75 dark:text-ivory/75">Explore Places</span>
          </nav>
          <p className="eyebrow">Explore Sri Lanka</p>
          <h1 className="mt-4 max-w-3xl font-display text-[clamp(2.4rem,5.5vw,4.6rem)] leading-[0.98] font-extrabold tracking-[-0.045em]">
            Find your next <span className="text-emerald dark:text-gold">extraordinary</span> place.
          </h1>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-charcoal/62 dark:text-ivory/62">Search the island by name, district or mood. Filter by province, category and the kind of traveller you are right now.</p>
        </div>
      </section>

      <section className="bg-ivory pb-20 sm:pb-28 dark:bg-night">
        <div className="page-x">
          <div className="-mt-1 rounded-[1.8rem] border border-forest/8 bg-white p-4 shadow-soft sm:p-5 dark:border-white/8 dark:bg-night-soft">
            <form onSubmit={(e) => { e.preventDefault(); setFilter('q', searchInput.trim()); }} className="flex flex-col gap-3 lg:flex-row lg:items-end">
              <label className="relative block flex-1">
                <span className="label">Search</span>
                <Search size={17} className="pointer-events-none absolute bottom-3 left-3.5 text-emerald dark:text-gold" />
                <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Destination, district, province or category…" aria-label="Search destinations" className="input py-2.5 pl-10 text-[13px] font-semibold" />
              </label>
              <div className="hidden items-end gap-3 lg:flex">
                <div className="w-48"><Select label="Category" value={category} onChange={(v) => setFilter('category', v)}><option value="">All categories</option>{meta.categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Select></div>
                <div className="w-40"><Select label="Sort by" value={sort} onChange={(v) => setFilter('sort', v === 'popular' ? '' : v)}>{SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select></div>
              </div>
              <button type="button" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen} className="btn-ghost px-5 py-3 text-[13px] lg:hidden"><SlidersHorizontal size={16} /> Filters {active.length > 0 && <span className="grid h-5 w-5 place-items-center rounded-full bg-gold text-[10px] font-bold text-forest">{active.length}</span>}</button>
            </form>

            <div className={cn('mt-4 space-y-4 border-t border-forest/7 pt-4 dark:border-white/8', filtersOpen ? 'block' : 'hidden lg:block')}>
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                <button onClick={() => setFilter('category', '')} className={cn('chip shrink-0', !category && 'chip-active')}>All places</button>
                {meta.categories.map((c) => <button key={c.slug} onClick={() => setFilter('category', category === c.slug ? '' : c.slug)} className={cn('chip shrink-0', category === c.slug && 'chip-active')}>{c.name}</button>)}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <Select label="Province" value={province} onChange={(v) => { const next = new URLSearchParams(params); if (v) next.set('province', v); else next.delete('province'); const prov = meta.provinces.find((p) => p.slug === v); if (district && prov && !prov.districts.some((d) => d.slug === district)) next.delete('district'); if (!v) next.delete('district'); next.delete('page'); setParams(next); }}>
                  <option value="">All provinces</option>{meta.provinces.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
                </Select>
                <Select label="District" value={district} onChange={(v) => setFilter('district', v)}>
                  <option value="">All districts</option>{districtOptions.map((d) => <option key={d.slug} value={d.slug}>{d.name}{!selectedProvince && d.province ? ` (${d.province})` : ''}</option>)}
                </Select>
                <Select label="Travel experience" value={experience} onChange={(v) => setFilter('experience', v)}>
                  <option value="">Any experience</option>{(meta.experiences || []).map((e) => <option key={e} value={e}>{e}</option>)}
                </Select>
                <Select label="Best in month" value={month} onChange={(v) => setFilter('month', v)}>
                  <option value="">Any month</option>
                  {MONTHS.map((m) => <option key={m.num} value={String(m.num)}>{m.name}</option>)}
                </Select>
                <div className="flex items-end gap-2">
                  <button type="button" onClick={toggleNearMe} disabled={locating} className={cn('btn-ghost flex-1 px-3 py-2.5 text-[12px]', nearMeActive && '!border-emerald !bg-emerald !text-white dark:!border-gold dark:!bg-gold dark:!text-forest')}>
                    <LocateFixed size={14} /> {locating ? 'Locating…' : 'Near me'}
                  </button>
                  <button type="button" onClick={() => setFilter('hidden', hidden ? '' : '1')} className={cn('btn-ghost flex-1 px-3 py-2.5 text-[12px]', hidden && '!border-forest !bg-forest !text-ivory dark:!border-gold dark:!bg-gold dark:!text-forest')}>
                    <Compass size={14} /> Gems
                  </button>
                </div>
              </div>
            </div>
          </div>

          {data.seasonContext && (
            <div className="mt-6 flex flex-col gap-3 rounded-[1.5rem] border border-emerald/15 bg-emerald/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:border-gold/20 dark:bg-gold/[0.06]">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald/15 text-emerald dark:bg-gold/15 dark:text-gold"><Sun size={18} /></span>
                <div>
                  <p className="text-[11px] font-bold tracking-[0.16em] text-emerald uppercase dark:text-gold-light">{data.seasonContext.name} · {data.seasonContext.season}</p>
                  <p className="mt-0.5 text-sm font-bold">{data.seasonContext.headline}</p>
                  <p className="mt-0.5 text-xs text-charcoal/65 dark:text-ivory/65">{data.seasonContext.summary}</p>
                </div>
              </div>
              <Link to="/trails" className="btn-ghost btn-sm shrink-0">View seasonal trails</Link>
            </div>
          )}

          <div ref={resultsRef} className="mt-8 flex scroll-mt-28 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-semibold text-charcoal/60 dark:text-ivory/60" aria-live="polite">
              {loading ? 'Finding places…' : <><span className="font-display text-lg font-extrabold text-charcoal dark:text-ivory">{data.total}</span> {data.total === 1 ? 'place' : 'places'} found{data.pages > 1 && <span className="font-medium text-charcoal/45 dark:text-ivory/45"> · page {data.page} of {data.pages}</span>}</>}
            </p>
            {active.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {active.map(([key, value, label]) => (
                  <button key={key} onClick={() => { if (key === 'q') { setSearchInput(''); setFilter('q', '', true); } else if (key === 'near') { toggleNearMe(); } else setFilter(key, ''); }} className="inline-flex items-center gap-1.5 rounded-full bg-emerald/10 px-3 py-1.5 text-[11px] font-bold text-emerald transition hover:bg-emerald/20 dark:bg-gold/10 dark:text-gold-light dark:hover:bg-gold/20" aria-label={`Remove filter ${label}`}>
                    {label}<X size={12} />
                  </button>
                ))}
                <button onClick={clearAll} className="text-[11px] font-bold text-charcoal/50 underline underline-offset-4 hover:text-charcoal dark:text-ivory/50 dark:hover:text-ivory">Clear all</button>
              </div>
            )}
          </div>

          <div className="mt-6">
            {error ? (
              <ErrorState title="Destinations could not be loaded" message={error} onRetry={() => load()} />
            ) : loading ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}</div>
            ) : data.items.length === 0 ? (
              <EmptyState icon={Compass} title="No places match those filters" description="Try a broader search, remove a filter, or let us show you every destination on the island." action={<button onClick={clearAll} className="btn-primary btn-sm">Clear all filters</button>} />
            ) : (
              <>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {data.items.map((d) => <DestinationCard key={d.id} destination={d} />)}
                </div>
                <Pagination page={data.page} pages={data.pages} onChange={goPage} />
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
