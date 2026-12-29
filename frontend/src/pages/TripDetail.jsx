import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowUp, CalendarDays, Check, MapPin, Pencil, Plus, Trash2, Wallet, X } from 'lucide-react';
import { ErrorState, PageLoader, Spinner } from '../components/ui';
import { AddPlaceModal, TripFormModal } from '../components/planner/TripModals';
import { api, cn, formatDate, formatLKR, formatTripRange } from '../lib/api';
import { usePageMeta } from '../lib/seo';
import { useAuth, useToast } from '../context/AppProviders';

const TIERS = [{ key: 'low', label: 'Budget' }, { key: 'mid', label: 'Comfort' }, { key: 'high', label: 'Premium' }];
const BASE = { low: 6500, mid: 15000, high: 32000 };

export default function TripDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { refresh } = useAuth();
  const [trip, setTrip] = useState(null);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [addDay, setAddDay] = useState(null);
  const [tier, setTier] = useState('mid');
  const [noteEdit, setNoteEdit] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [busyItem, setBusyItem] = useState(null);

  usePageMeta(trip ? trip.name : 'Trip itinerary', trip ? `Day-by-day itinerary for ${trip.name}: ${formatTripRange(trip.startDate, trip.endDate)}.` : 'Your LankaExplore itinerary.');

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [t, d] = await Promise.all([api(`/trips/${id}`), api('/destinations?limit=48&sort=alpha')]);
      setTrip(t.trip); setDestinations(d.items);
    } catch (e) { setError(e); }
    finally { setLoading(false); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const estimate = useMemo(() => {
    if (!trip) return { total: 0, rows: [] };
    const rows = trip.days.map((day) => {
      const costs = day.items.map((it) => it.destination?.budget?.[tier]).filter((n) => Number.isFinite(Number(n)) && Number(n) > 0);
      return { dayNumber: day.dayNumber, date: day.date, cost: costs.length ? Math.max(...costs) : BASE[tier], hasPlans: costs.length > 0 };
    });
    return { total: rows.reduce((s, r) => s + r.cost, 0), rows };
  }, [trip, tier]);

  const saveEdit = async (form) => {
    const res = await api(`/trips/${id}`, { method: 'PUT', body: form });
    setTrip(res.trip); toast('Trip details updated.');
  };
  const deleteTrip = async () => {
    if (!window.confirm(`Delete “${trip.name}” and its itinerary? This cannot be undone.`)) return;
    try { await api(`/trips/${id}`, { method: 'DELETE' }); toast('Trip deleted.'); refresh(); navigate('/planner'); }
    catch (e) { toast(e.message || 'Could not delete the trip.', 'error'); }
  };
  const reorder = async (day, index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= day.items.length) return;
    const ids = day.items.map((it) => it.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setBusyItem(`reorder-${day.id}`);
    try { const res = await api(`/trips/${id}/reorder`, { method: 'POST', body: { dayNumber: day.dayNumber, itemIds: ids } }); setTrip(res.trip); }
    catch (e) { toast(e.message || 'Could not reorder stops.', 'error'); }
    finally { setBusyItem(null); }
  };
  const removeItem = async (item) => {
    setBusyItem(`item-${item.id}`);
    try { const res = await api(`/trips/${id}/items/${item.id}`, { method: 'DELETE' }); setTrip(res.trip); toast('Stop removed from this day.'); }
    catch (e) { toast(e.message || 'Could not remove the stop.', 'error'); }
    finally { setBusyItem(null); }
  };
  const moveDay = async (item, dayNumber) => {
    if (dayNumber === item.currentDay) return;
    setBusyItem(`item-${item.id}`);
    try { const res = await api(`/trips/${id}/items/${item.id}`, { method: 'PATCH', body: { dayNumber } }); setTrip(res.trip); toast(`Moved to day ${dayNumber}.`); }
    catch (e) { toast(e.message || 'Could not move the stop.', 'error'); }
    finally { setBusyItem(null); }
  };
  const saveNote = async (item) => {
    setBusyItem(`item-${item.id}`);
    try { const res = await api(`/trips/${id}/items/${item.id}`, { method: 'PATCH', body: { notes: noteDraft } }); setTrip(res.trip); setNoteEdit(null); toast('Note saved.'); }
    catch (e) { toast(e.message || 'Could not save the note.', 'error'); }
    finally { setBusyItem(null); }
  };
  const addPlace = async (d) => {
    try {
      const res = await api(`/trips/${id}/days/${addDay}/items`, { method: 'POST', body: { destinationId: d.id } });
      setTrip(res.trip); toast(`${d.name} added to day ${addDay}.`); setAddDay(null); refresh();
    } catch (e) { toast(e.message || 'Could not add this place.', 'error'); }
  };

  if (loading) return <div className="pt-24"><PageLoader label="Opening your itinerary…" /></div>;
  if (error || !trip) return <div className="page-x pt-36 pb-24"><ErrorState title={error?.status === 404 ? 'Trip not found' : 'This trip could not be loaded'} message={error?.status === 404 ? 'It may have been deleted, or it belongs to another account.' : (error?.message || 'Try again.')} onRetry={load} /><div className="mt-6 text-center"><Link to="/planner" className="btn-primary"><ArrowLeft size={16} /> Back to my trips</Link></div></div>;

  return (
    <>
      <section className="relative overflow-hidden bg-sand/70 pt-28 pb-10 sm:pt-36 sm:pb-12 dark:bg-white/[0.025]">
        <div className="pointer-events-none absolute -top-24 right-[10%] h-72 w-72 rounded-full bg-gold/20 blur-[100px]" />
        <div className="page-x relative">
          <Link to="/planner" className="inline-flex items-center gap-1.5 text-xs font-bold text-charcoal/55 transition hover:text-emerald dark:text-ivory/55 dark:hover:text-gold"><ArrowLeft size={14} /> All trips</Link>
          <div className="mt-5 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="min-w-0">
              <p className="eyebrow">Itinerary · {trip.dayCount} {trip.dayCount === 1 ? 'day' : 'days'}</p>
              <h1 className="mt-4 max-w-3xl font-display text-[clamp(2.2rem,4.8vw,4rem)] leading-[0.98] font-extrabold tracking-[-0.045em]">{trip.name}</h1>
              <p className="mt-3 flex flex-wrap items-center gap-2 text-sm font-bold text-emerald dark:text-gold-light"><CalendarDays size={16} /> {formatTripRange(trip.startDate, trip.endDate)}</p>
              {trip.notes && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal/62 dark:text-ivory/62">{trip.notes}</p>}
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button onClick={() => setEditOpen(true)} className="btn-ghost px-5 py-2.5"><Pencil size={15} /> Edit trip</button>
              <button onClick={deleteTrip} className="btn-danger px-5 py-2.5"><Trash2 size={15} /> Delete</button>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-ivory pb-20 sm:pb-28 dark:bg-night">
        <div className="page-x grid items-start gap-8 pt-8 lg:grid-cols-[minmax(0,1fr)_330px]">
          <div className="order-2 space-y-5 lg:order-1">
            {trip.days.map((day) => (
              <article key={day.id} className="overflow-hidden rounded-[1.75rem] border border-forest/8 bg-white shadow-[0_18px_50px_-34px_rgba(18,55,42,0.4)] dark:border-white/8 dark:bg-night-soft">
                <header className="flex flex-wrap items-center justify-between gap-2 border-b border-forest/7 bg-sand/45 px-5 py-4 sm:px-6 dark:border-white/8 dark:bg-white/[0.03]">
                  <div className="flex items-center gap-3.5">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-forest font-display text-base font-extrabold text-gold-light dark:bg-gold dark:text-forest">{String(day.dayNumber).padStart(2, '0')}</span>
                    <div><h2 className="font-display text-lg leading-tight font-extrabold">Day {day.dayNumber}</h2><p className="text-xs font-semibold text-charcoal/50 dark:text-ivory/50">{formatDate(day.date, { weekday: 'long', day: 'numeric', month: 'long' })}</p></div>
                  </div>
                  <button onClick={() => setAddDay(day.dayNumber)} className="btn-primary btn-sm"><Plus size={14} /> Add place</button>
                </header>
                <div className="space-y-3 p-4 sm:p-5">
                  {day.items.length === 0 ? (
                    <button onClick={() => setAddDay(day.dayNumber)} className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-forest/12 px-4 py-8 text-center text-charcoal/45 transition hover:border-emerald hover:text-emerald dark:border-white/10 dark:text-ivory/45 dark:hover:border-gold dark:hover:text-gold">
                      <MapPin size={20} /><span className="text-sm font-bold">Nothing planned for this day yet</span><span className="text-xs">Open a free morning or pack the day — your choice.</span>
                    </button>
                  ) : day.items.map((item, index) => {
                    const currentDay = day.dayNumber;
                    const disabled = busyItem === `item-${item.id}` || busyItem === `reorder-${day.id}`;
                    const dest = item.destination;
                    return (
                      <div key={item.id} className={cn('rounded-2xl border border-forest/7 bg-ivory/60 p-3 transition sm:p-4 dark:border-white/8 dark:bg-white/[0.025]', disabled && 'opacity-60')}>
                        <div className="flex gap-3 sm:gap-4">
                          {dest ? <Link to={`/destinations/${dest.slug}`} className="block h-20 w-20 shrink-0 overflow-hidden rounded-2xl sm:h-24 sm:w-28"><img src={dest.imageUrl} alt={dest.name} loading="lazy" className="h-full w-full object-cover transition duration-500 hover:scale-105" /></Link> : <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-forest/8 text-charcoal/40 sm:h-24 sm:w-28 dark:bg-white/8"><MapPin size={22} /></div>}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                {dest ? <Link to={`/destinations/${dest.slug}`} className="font-display text-[17px] leading-tight font-extrabold transition hover:text-emerald dark:hover:text-gold sm:text-[19px]">{dest.name}</Link> : <p className="font-display text-[17px] font-extrabold line-through opacity-60">{item.customTitle}</p>}
                                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-charcoal/50 dark:text-ivory/50">{dest && <><span>{dest.district} District</span><span className="opacity-40">·</span><span>{dest.category.name}</span></>}</p>
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <button onClick={() => reorder(day, index, -1)} disabled={index === 0 || disabled} aria-label={`Move ${dest?.name || item.customTitle} up`} className="grid h-8 w-8 place-items-center rounded-full border border-forest/10 bg-white text-forest transition hover:border-forest/30 disabled:opacity-30 dark:border-white/10 dark:bg-white/5 dark:text-ivory"><ArrowUp size={14} /></button>
                                <button onClick={() => reorder(day, index, 1)} disabled={index === day.items.length - 1 || disabled} aria-label={`Move ${dest?.name || item.customTitle} down`} className="grid h-8 w-8 place-items-center rounded-full border border-forest/10 bg-white text-forest transition hover:border-forest/30 disabled:opacity-30 dark:border-white/10 dark:bg-white/5 dark:text-ivory"><ArrowDown size={14} /></button>
                                <button onClick={() => removeItem(item)} disabled={disabled} aria-label={`Remove ${dest?.name || item.customTitle}`} className="grid h-8 w-8 place-items-center rounded-full border border-forest/10 bg-white text-charcoal/50 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-30 dark:border-white/10 dark:bg-white/5 dark:text-ivory/50 dark:hover:border-red-500/30 dark:hover:bg-red-500/10 dark:hover:text-red-300"><Trash2 size={14} /></button>
                              </div>
                            </div>
                            {noteEdit === item.id ? (
                              <div className="mt-2.5">
                                <textarea value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} rows={2} maxLength={500} className="input !py-2 text-xs" placeholder="Add a note for this stop…" autoFocus />
                                <div className="mt-2 flex gap-2"><button onClick={() => saveNote(item)} disabled={disabled} className="btn-primary !px-3.5 !py-1.5 !text-[11px]">{disabled ? <Spinner className="h-3.5 w-3.5" /> : <Check size={13} />} Save note</button><button onClick={() => setNoteEdit(null)} className="btn-ghost !px-3.5 !py-1.5 !text-[11px]"><X size={13} /> Cancel</button></div>
                              </div>
                            ) : (
                              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                                {item.notes ? <p className="text-xs leading-relaxed text-charcoal/65 dark:text-ivory/65">{item.notes}</p> : <span className="text-[11px] text-charcoal/35 italic dark:text-ivory/35">No note for this stop</span>}
                                <button onClick={() => { setNoteEdit(item.id); setNoteDraft(item.notes || ''); }} className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald hover:underline dark:text-gold"><Pencil size={11} /> {item.notes ? 'Edit note' : 'Add note'}</button>
                              </div>
                            )}
                          </div>
                        </div>
                        {day.items.length > 1 && (
                          <div className="mt-3 flex items-center justify-end gap-2 border-t border-forest/6 pt-3 dark:border-white/6">
                            <label className="flex items-center gap-2 text-[11px] font-bold text-charcoal/45 dark:text-ivory/45" htmlFor={`move-${item.id}`}>Move to</label>
                            <select id={`move-${item.id}`} value={currentDay} disabled={disabled} onChange={(e) => moveDay({ ...item, currentDay }, Number(e.target.value))} className="cursor-pointer rounded-xl border border-forest/10 bg-white px-2.5 py-1.5 text-[11px] font-bold text-forest dark:border-white/10 dark:bg-white/5 dark:text-ivory">
                              {trip.days.map((dd) => <option key={dd.id} value={dd.dayNumber}>Day {dd.dayNumber}{dd.dayNumber === currentDay ? ' (this day)' : ''}</option>)}
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </article>
            ))}
            <p className="px-1 text-xs leading-relaxed text-charcoal/45 dark:text-ivory/45">Stops appear in the order you set. We do not calculate travel times, driving routes or claim this is an optimised itinerary.</p>
          </div>

          <aside className="order-1 space-y-5 lg:order-2 lg:sticky lg:top-24">
            <div className="card overflow-hidden">
              <div className="border-b border-forest/7 bg-sand/50 px-5 py-4 dark:border-white/8 dark:bg-white/[0.03]">
                <h2 className="flex items-center gap-2 font-display text-lg font-extrabold"><Wallet size={18} className="text-emerald dark:text-gold" /> Expense estimate</h2>
              </div>
              <div className="p-5">
                <div className="grid grid-cols-3 gap-1 rounded-2xl bg-forest/5 p-1 dark:bg-white/6" role="tablist" aria-label="Budget tier">
                  {TIERS.map((t) => <button key={t.key} role="tab" aria-selected={tier === t.key} onClick={() => setTier(t.key)} className={cn('rounded-xl px-2 py-2 text-xs font-bold transition', tier === t.key ? 'bg-forest text-ivory shadow dark:bg-gold dark:text-forest' : 'text-charcoal/55 hover:text-charcoal dark:text-ivory/55 dark:hover:text-ivory')}>{t.label}</button>)}
                </div>
                <div className="mt-5">
                  <p className="text-[10px] font-bold tracking-wider text-charcoal/45 uppercase dark:text-ivory/45">Estimated total</p>
                  <p className="mt-1 font-display text-[34px] leading-none font-extrabold tracking-tight">{formatLKR(estimate.total)}</p>
                  <p className="mt-1.5 text-[11px] font-semibold text-charcoal/50 dark:text-ivory/50">for {trip.dayCount} {trip.dayCount === 1 ? 'day' : 'days'}, per person</p>
                </div>
                <div className="mt-5 space-y-2 border-t border-forest/7 pt-4 dark:border-white/8">
                  {estimate.rows.map((r) => (
                    <div key={r.dayNumber} className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-charcoal/60 dark:text-ivory/60">Day {r.dayNumber} <span className="font-medium opacity-55">· {formatDate(r.date, { day: 'numeric', month: 'short' })}</span></span>
                      <span className="font-display font-extrabold">{formatLKR(r.cost)}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-4 rounded-2xl bg-forest/[0.04] p-3 text-[10px] leading-relaxed text-charcoal/50 dark:bg-white/5 dark:text-ivory/50">Planning estimate only — not a price quote. Each planned day uses the highest “{TIERS.find((t) => t.key === tier)?.label}” daily estimate among its stops; empty days use {formatLKR(BASE[tier])}. Covers stay, food and local transport, and excludes travel between destinations, safaris, tickets and flights.</p>
              </div>
            </div>
            <div className="card p-5">
              <h2 className="font-display text-base font-extrabold">Trip at a glance</h2>
              <dl className="mt-3 space-y-2.5 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-charcoal/50 dark:text-ivory/50">Dates</dt><dd className="text-right font-bold">{formatTripRange(trip.startDate, trip.endDate)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-charcoal/50 dark:text-ivory/50">Days</dt><dd className="font-bold">{trip.dayCount}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-charcoal/50 dark:text-ivory/50">Places planned</dt><dd className="font-bold">{trip.itemCount}</dd></div>
              </dl>
              <Link to="/destinations" className="btn-ghost btn-sm mt-5 w-full">Browse more places</Link>
            </div>
          </aside>
        </div>
      </section>

      <TripFormModal open={editOpen} onClose={() => setEditOpen(false)} initial={trip} onSubmit={saveEdit} title="Edit trip details" />
      <AddPlaceModal open={addDay !== null} onClose={() => setAddDay(null)} dayNumber={addDay} destinations={destinations} onAdd={addPlace} />
    </>
  );
}
