import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CalendarDays, Car, Clock, Compass, MapPin, Route, Sparkles, Star } from 'lucide-react';
import InteractiveMap from '../components/InteractiveMap';
import { Badge, EmptyState, ErrorState, PageLoader, SmartImage } from '../components/ui';
import { api, cn } from '../lib/api';
import { usePageMeta } from '../lib/seo';

const MONTHS = [
  { num: 1, short: 'Jan' }, { num: 2, short: 'Feb' }, { num: 3, short: 'Mar' },
  { num: 4, short: 'Apr' }, { num: 5, short: 'May' }, { num: 6, short: 'Jun' },
  { num: 7, short: 'Jul' }, { num: 8, short: 'Aug' }, { num: 9, short: 'Sep' },
  { num: 10, short: 'Oct' }, { num: 11, short: 'Nov' }, { num: 12, short: 'Dec' }
];

export default function Trails() {
  const [trails, setTrails] = useState([]);
  const [month, setMonth] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  usePageMeta('Curated Trails', 'Hand-crafted multi-stop Sri Lanka routes with realistic road distances, drive times, and monsoon-aware timing.');

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const q = month ? `?month=${month}` : '';
      const res = await api(`/trails${q}`);
      setTrails(res.items || []);
    } catch (e) {
      setError(e.message || 'Could not load curated trails.');
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => { load(); }, [load]);

  const currentMonth = new Date().getMonth() + 1;

  return (
    <>
      <section className="relative overflow-hidden bg-sand/70 pt-28 pb-14 sm:pt-36 sm:pb-20 dark:bg-white/[0.025]">
        <div className="pointer-events-none absolute -top-24 right-[8%] h-80 w-80 rounded-full bg-gold/20 blur-[100px]" />
        <div className="page-x relative">
          <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-xs font-semibold text-charcoal/45 dark:text-ivory/45">
            <Link to="/" className="hover:text-emerald dark:hover:text-gold">Home</Link><span>/</span><span className="text-charcoal/75 dark:text-ivory/75">Curated Trails</span>
          </nav>
          <p className="eyebrow">Curated collections & routes</p>
          <h1 className="mt-4 max-w-3xl font-display text-[clamp(2.4rem,5.5vw,4.6rem)] leading-[0.98] font-extrabold tracking-[-0.045em]">
            Follow Sri Lanka’s <span className="text-emerald dark:text-gold">iconic trails.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-charcoal/62 dark:text-ivory/62">
            Hand-picked multi-stop routes designed around Sri Lanka’s dual-monsoon seasons, complete with realistic road distances and estimated travel times.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-2">
            <button onClick={() => setMonth('')} className={cn('chip', !month && 'chip-active')}>All seasons</button>
            <button onClick={() => setMonth(String(currentMonth))} className={cn('chip', month === String(currentMonth) && 'chip-active')}>
              <Sparkles size={12} /> Best this month ({MONTHS[currentMonth - 1].short})
            </button>
            {MONTHS.map((m) => (
              <button key={m.num} onClick={() => setMonth(month === String(m.num) ? '' : String(m.num))} className={cn('chip', month === String(m.num) && 'chip-active')}>
                {m.short}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-ivory py-14 sm:py-20 dark:bg-night">
        <div className="page-x">
          {loading ? (
            <PageLoader label="Loading curated trails…" />
          ) : error ? (
            <ErrorState title="Could not load trails" message={error} onRetry={load} />
          ) : trails.length === 0 ? (
            <EmptyState icon={Compass} title="No trails match that month" description="Try another month or view all curated trails across the island." action={<button onClick={() => setMonth('')} className="btn-primary btn-sm">Show all trails</button>} />
          ) : (
            <div className="grid gap-7 lg:grid-cols-2">
              {trails.map((t) => (
                <article key={t.slug} className="group flex flex-col overflow-hidden rounded-[2rem] border border-forest/8 bg-white shadow-soft transition-all duration-500 hover:-translate-y-1 hover:shadow-lift dark:border-white/8 dark:bg-night-soft">
                  <Link to={`/trails/${t.slug}`} className="relative block aspect-[16/9] overflow-hidden">
                    <SmartImage src={t.coverImage} alt={t.title} className="h-full w-full" imgClassName="group-hover:scale-105" />
                    <span className="absolute inset-0 bg-gradient-to-t from-forest-deep/80 via-forest-deep/20 to-transparent" />
                    <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                      <Badge tone="gold">{t.durationDays} Days</Badge>
                      <Badge tone="light">{t.seasonTag}</Badge>
                    </div>
                    <div className="absolute right-5 bottom-4 left-5 text-white">
                      <p className="text-[11px] font-bold tracking-[0.16em] text-gold-light uppercase">{t.transport}</p>
                      <h2 className="mt-1 font-display text-2xl leading-tight font-extrabold sm:text-3xl">{t.title}</h2>
                    </div>
                  </Link>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-sm leading-relaxed text-charcoal/68 dark:text-ivory/68">{t.description}</p>
                    <div className="mt-4 flex flex-wrap gap-3 text-xs font-bold text-charcoal/65 dark:text-ivory/65">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-forest/5 px-3 py-1.5 dark:bg-white/6"><MapPin size={13} className="text-emerald dark:text-gold" /> {t.stopCount} stops</span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-forest/5 px-3 py-1.5 dark:bg-white/6"><Route size={13} className="text-emerald dark:text-gold" /> ~{t.totalRoadKm} km road</span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-forest/5 px-3 py-1.5 dark:bg-white/6"><Clock size={13} className="text-emerald dark:text-gold" /> ~{t.totalDriveLabel} driving</span>
                    </div>
                    <div className="mt-5 flex flex-wrap items-center gap-1.5 border-t border-forest/7 pt-4 text-[11px] font-semibold text-charcoal/55 dark:border-white/8 dark:text-ivory/55">
                      {t.stops.map((s, idx) => (
                        <span key={s.slug} className="inline-flex items-center gap-1.5">
                          <span className="font-bold text-charcoal dark:text-ivory">{s.name}</span>
                          {idx < t.stops.length - 1 && <ArrowRight size={11} className="text-emerald dark:text-gold" />}
                        </span>
                      ))}
                    </div>
                    <div className="mt-5 pt-1">
                      <Link to={`/trails/${t.slug}`} className="btn-primary btn-sm">Explore trail & route map <ArrowRight size={14} /></Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export function TrailDetail() {
  const { slug } = useParams();
  const [trail, setTrail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  usePageMeta(trail ? trail.title : 'Curated Trail', trail?.description || 'Curated Sri Lanka travel route.');

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const res = await api(`/trails/${encodeURIComponent(slug)}`);
      setTrail(res.trail);
    } catch (e) {
      setError(e.message || 'Trail not found.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="pt-24"><PageLoader label="Mapping the route…" /></div>;
  if (error || !trail) {
    return (
      <div className="page-x pt-36 pb-24">
        <ErrorState title="Trail not found" message={error || 'This curated trail could not be loaded.'} onRetry={load} />
        <div className="mt-6 text-center"><Link to="/trails" className="btn-primary"><ArrowLeft size={16} /> All trails</Link></div>
      </div>
    );
  }

  return (
    <>
      <section className="relative isolate flex min-h-[65svh] flex-col justify-end overflow-hidden bg-forest-deep text-white">
        <img src={trail.coverImage} alt={trail.title} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-deep via-forest-deep/55 to-forest-deep/35" />
        <div className="page-x relative pt-32 pb-12 sm:pb-16">
          <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-xs font-semibold text-white/65">
            <Link to="/" className="hover:text-white">Home</Link><span>/</span><Link to="/trails" className="hover:text-white">Curated Trails</Link><span>/</span><span className="text-white">{trail.title}</span>
          </nav>
          <div className="flex flex-wrap gap-2">
            <Badge tone="gold">{trail.durationDays} Days</Badge>
            <Badge tone="light">{trail.seasonTag}</Badge>
            <Badge tone="light">{trail.transport}</Badge>
          </div>
          <h1 className="mt-4 max-w-4xl font-display text-[clamp(2.4rem,5.8vw,4.8rem)] leading-[0.96] font-extrabold tracking-[-0.045em]">{trail.title}</h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/78 sm:text-base">{trail.description}</p>
          <div className="mt-6 flex flex-wrap gap-4 text-xs font-bold text-white/85">
            <span className="inline-flex items-center gap-1.5"><MapPin size={14} className="text-gold-light" /> {trail.stopCount} destinations</span>
            <span className="inline-flex items-center gap-1.5"><Route size={14} className="text-gold-light" /> ~{trail.totalRoadKm} km total road distance</span>
            <span className="inline-flex items-center gap-1.5"><Clock size={14} className="text-gold-light" /> ~{trail.totalDriveLabel} total driving</span>
            <span className="inline-flex items-center gap-1.5"><CalendarDays size={14} className="text-gold-light" /> Difficulty: {trail.difficulty}</span>
          </div>
        </div>
      </section>

      <section className="bg-ivory py-12 sm:py-16 dark:bg-night">
        <div className="page-x space-y-12">
          <div>
            <p className="eyebrow">Route map</p>
            <h2 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">Follow the trail across Sri Lanka</h2>
            <div className="mt-5">
              <InteractiveMap destinations={trail.stops} showRoute heightClass="h-[380px] sm:h-[460px]" scrollZoom={false} />
            </div>
          </div>

          <div>
            <p className="eyebrow">Stop-by-stop itinerary</p>
            <h2 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">Destinations & travel times</h2>
            <div className="mt-6 space-y-4">
              {trail.stops.map((stop) => (
                <div key={stop.id}>
                  {stop.legFromPrev && (
                    <div className="ml-6 flex items-center gap-3 border-l-2 border-dashed border-emerald/30 py-3 pl-5 text-xs font-bold text-emerald dark:border-gold/30 dark:text-gold-light">
                      <Car size={14} />
                      <span>~{stop.legFromPrev.roadKm} km road · ~{stop.legFromPrev.driveLabel} drive from previous stop</span>
                    </div>
                  )}
                  <article className="card flex flex-col gap-5 p-4 sm:flex-row sm:items-center sm:p-5">
                    <Link to={`/destinations/${stop.slug}`} className="relative block h-44 w-full shrink-0 overflow-hidden rounded-2xl sm:h-32 sm:w-48">
                      <SmartImage src={stop.imageUrl} alt={stop.name} className="h-full w-full" />
                      <span className="absolute top-3 left-3 grid h-8 w-8 place-items-center rounded-full bg-forest font-display text-xs font-extrabold text-gold-light shadow">
                        {stop.stopNumber}
                      </span>
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold tracking-[0.16em] text-emerald uppercase dark:text-gold-light">
                        Stop {stop.stopNumber} · {stop.district.name}, {stop.province.name}
                      </p>
                      <h3 className="mt-1 font-display text-xl font-extrabold">
                        <Link to={`/destinations/${stop.slug}`} className="hover:text-emerald dark:hover:text-gold">{stop.name}</Link>
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm text-charcoal/65 dark:text-ivory/65">{stop.shortDescription}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-semibold text-charcoal/55 dark:text-ivory/55">
                        <span className="rounded-full bg-forest/5 px-2.5 py-1 dark:bg-white/6">{stop.category.name}</span>
                        {stop.reviewCount > 0 && <span className="inline-flex items-center gap-1 font-bold text-charcoal dark:text-ivory"><Star size={12} className="fill-gold text-gold" /> {stop.avgRating}</span>}
                        <Link to={`/destinations/${stop.slug}`} className="ml-auto inline-flex items-center gap-1 font-bold text-emerald hover:underline dark:text-gold-light">Open guide <ArrowRight size={13} /></Link>
                      </div>
                    </div>
                  </article>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-between border-t border-forest/8 pt-8 dark:border-white/8">
            <Link to="/trails" className="btn-ghost"><ArrowLeft size={15} /> Back to all trails</Link>
            <Link to="/explore" className="btn-primary">Explore more destinations <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
