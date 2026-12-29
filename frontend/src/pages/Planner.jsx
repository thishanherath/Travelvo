import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, CalendarDays, Map, MapPin, Plus, Route, Sparkles, Trash2, Wallet } from 'lucide-react';
import { EmptyState, ErrorState, PageLoader } from '../components/ui';
import { TripFormModal } from '../components/planner/TripModals';
import { api, formatTripRange } from '../lib/api';
import { usePageMeta } from '../lib/seo';
import { useAuth, useToast } from '../context/AppProviders';

export default function Planner() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [params, setParams] = useSearchParams();
  const { user, refresh } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  usePageMeta('Travel Planner', 'Build your own Sri Lankan itinerary day by day, add destinations and estimate trip expenses.');

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try { const res = await api('/trips'); setTrips(res.items); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (params.get('new') === '1') { setModalOpen(true); const next = new URLSearchParams(params); next.delete('new'); setParams(next, { replace: true }); } }, [params, setParams]);

  const create = async (form) => {
    const res = await api('/trips', { method: 'POST', body: form });
    toast('Trip created. Start adding places to each day.');
    refresh();
    navigate(`/trips/${res.trip.id}`);
  };
  const remove = async (trip) => {
    if (!window.confirm(`Delete “${trip.name}” and its itinerary? This cannot be undone.`)) return;
    try { await api(`/trips/${trip.id}`, { method: 'DELETE' }); setTrips((t) => t.filter((x) => x.id !== trip.id)); toast('Trip deleted.'); refresh(); }
    catch (e) { toast(e.message || 'Could not delete the trip.', 'error'); }
  };

  return (
    <>
      <section className="relative overflow-hidden bg-sand/70 pt-28 pb-12 sm:pt-36 sm:pb-16 dark:bg-white/[0.025]">
        <div className="pointer-events-none absolute -top-24 right-[8%] h-80 w-80 rounded-full bg-gold/20 blur-[100px]" />
        <div className="page-x relative flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
          <div>
            <p className="eyebrow">Travel planner</p>
            <h1 className="mt-4 max-w-3xl font-display text-[clamp(2.4rem,5.2vw,4.4rem)] leading-[0.98] font-extrabold tracking-[-0.045em]">Your journeys, <span className="text-emerald dark:text-gold">beautifully planned.</span></h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-charcoal/62 dark:text-ivory/62">Hello {user?.name?.split(' ')[0]}. Create a trip, add places to each day, reorder them freely and keep a clear estimate of what it may cost.</p>
          </div>
          <button onClick={() => setModalOpen(true)} className="btn-primary group shrink-0 px-7 py-3.5"><Plus size={18} /> Plan a new trip</button>
        </div>
      </section>

      <section className="bg-ivory pb-20 sm:pb-28 dark:bg-night">
        <div className="page-x">
          <div className="grid gap-3 sm:grid-cols-3">
            {[[Route, 'Organise by day', 'Every date in your trip gets its own timeline.'], [MapPin, 'Add real places', 'Pick from 25 curated destinations across the island.'], [Wallet, 'Estimate costs', 'A transparent planning estimate, never a price quote.']].map(([Icon, title, text]) => (
              <div key={title} className="flex items-start gap-3 rounded-2xl border border-forest/7 bg-white p-4 dark:border-white/8 dark:bg-night-soft">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald/10 text-emerald dark:bg-gold/10 dark:text-gold"><Icon size={18} /></span>
                <div><p className="text-sm font-bold">{title}</p><p className="mt-0.5 text-xs leading-relaxed text-charcoal/55 dark:text-ivory/55">{text}</p></div>
              </div>
            ))}
          </div>

          <div className="mt-10 flex items-center justify-between">
            <h2 className="font-display text-2xl font-extrabold tracking-tight">My trips {trips.length > 0 && <span className="ml-1 text-base font-semibold text-charcoal/40 dark:text-ivory/40">({trips.length})</span>}</h2>
          </div>

          <div className="mt-5">
            {loading ? <PageLoader label="Gathering your trips…" /> : error ? <ErrorState title="Trips could not be loaded" message={error} onRetry={load} /> : trips.length === 0 ? (
              <EmptyState icon={Map} title="No trips yet — the island is waiting" description="Start with a name and two dates. You can add destinations, reorder days and edit everything later." action={<button onClick={() => setModalOpen(true)} className="btn-primary"><Plus size={17} /> Plan my first trip</button>} />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {trips.map((t) => (
                  <article key={t.id} className="group flex flex-col overflow-hidden rounded-[1.75rem] border border-forest/7 bg-white shadow-soft transition-all duration-500 hover:-translate-y-1 hover:shadow-lift dark:border-white/8 dark:bg-night-soft">
                    <div className="relative aspect-[16/9] overflow-hidden bg-forest">
                      {t.coverImage ? <img src={t.coverImage} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-[1.1s] group-hover:scale-105" /> : <div className="grid h-full w-full place-items-center bg-gradient-to-br from-forest to-emerald"><Map size={44} className="text-gold/70" /></div>}
                      <span className="absolute inset-0 bg-gradient-to-t from-forest-deep/70 via-transparent to-transparent" />
                      <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-bold text-forest backdrop-blur"><CalendarDays size={12} /> {t.dayCount} {t.dayCount === 1 ? 'day' : 'days'}</span>
                      <span className="absolute bottom-4 left-4 right-4 font-display text-[22px] leading-tight font-extrabold text-white">{t.name}</span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-sm font-bold text-emerald dark:text-gold-light">{formatTripRange(t.startDate, t.endDate)}</p>
                      <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-[13px] leading-relaxed text-charcoal/58 dark:text-ivory/58">{t.notes || `${t.itemCount} ${t.itemCount === 1 ? 'place' : 'places'} planned so far. Add a note to remember the mood of this trip.`}</p>
                      <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-bold text-charcoal/55 dark:text-ivory/55">
                        <span className="rounded-full bg-forest/5 px-3 py-1.5 dark:bg-white/6">{t.itemCount} {t.itemCount === 1 ? 'place' : 'places'}</span>
                        <span className="rounded-full bg-forest/5 px-3 py-1.5 dark:bg-white/6">{t.coverName ? `Starts at ${t.coverName}` : 'No places yet'}</span>
                      </div>
                      <div className="mt-5 flex items-center gap-2 border-t border-forest/7 pt-4 dark:border-white/8">
                        <Link to={`/trips/${t.id}`} className="btn-primary btn-sm flex-1">Open itinerary <ArrowRight size={14} /></Link>
                        <button onClick={() => remove(t)} className="grid h-9 w-9 place-items-center rounded-full border border-forest/10 text-charcoal/50 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-white/10 dark:text-ivory/50 dark:hover:border-red-500/30 dark:hover:bg-red-500/10 dark:hover:text-red-300" aria-label={`Delete trip ${t.name}`}><Trash2 size={15} /></button>
                      </div>
                    </div>
                  </article>
                ))}
                <button onClick={() => setModalOpen(true)} className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-[1.75rem] border-2 border-dashed border-forest/15 p-8 text-center text-charcoal/50 transition hover:border-emerald hover:bg-emerald/[0.03] hover:text-emerald dark:border-white/12 dark:text-ivory/50 dark:hover:border-gold dark:hover:text-gold">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald/10 text-emerald dark:bg-gold/10 dark:text-gold"><Plus size={22} /></span>
                  <span className="font-display text-lg font-bold">Start another journey</span>
                  <span className="max-w-[220px] text-xs leading-relaxed">A weekend escape, a cultural loop or a slow coastal reset.</span>
                </button>
              </div>
            )}
          </div>
          <p className="mt-8 flex items-start gap-2 text-xs leading-relaxed text-charcoal/45 dark:text-ivory/45"><Sparkles size={14} className="mt-0.5 shrink-0 text-gold" /> Itineraries show stops in the order you arrange them. We do not calculate driving times or claim an optimised route.</p>
        </div>
      </section>

      <TripFormModal open={modalOpen} onClose={() => setModalOpen(false)} onSubmit={create} title="Create a new trip" />
    </>
  );
}
