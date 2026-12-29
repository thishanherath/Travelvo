import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Check, MapPin } from 'lucide-react';
import { Modal, Spinner, ErrorState } from '../ui';
import { api, cn, formatTripRange } from '../../lib/api';
import { useToast } from '../../context/AppProviders';

export default function AddToTripModal({ open, onClose, destination }) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tripId, setTripId] = useState('');
  const [trip, setTrip] = useState(null);
  const [tripLoading, setTripLoading] = useState(false);
  const [dayNumber, setDayNumber] = useState(1);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!open) return;
    setLoading(true); setError(null); setTrip(null); setTripId(''); setNotes(''); setDayNumber(1);
    api('/trips').then((d) => { setTrips(d.items); if (d.items[0]) setTripId(String(d.items[0].id)); }).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [open]);

  useEffect(() => {
    if (!tripId) { setTrip(null); return; }
    setTripLoading(true);
    api(`/trips/${tripId}`).then((d) => { setTrip(d.trip); setDayNumber(d.trip.days[0]?.dayNumber || 1); }).catch((e) => { setError(e.message); setTrip(null); }).finally(() => setTripLoading(false));
  }, [tripId]);

  const add = async (e) => {
    e.preventDefault();
    if (!tripId || !trip) return;
    setSaving(true);
    try {
      await api(`/trips/${tripId}/days/${dayNumber}/items`, { method: 'POST', body: { destinationId: destination.id, notes } });
      toast(`${destination.name} added to ${trip.name}.`);
      onClose();
    } catch (err) { toast(err.message || 'Could not add this place to your trip.', 'error'); }
    finally { setSaving(false); }
  };

  const alreadyOnDay = trip?.days.find((d) => d.dayNumber === dayNumber)?.items.some((it) => it.destination?.id === destination.id);

  return (
    <Modal open={open} onClose={onClose} title="Add to my trip" size="md">
      {loading ? <div className="flex justify-center py-10"><Spinner className="h-6 w-6 text-emerald" /></div>
        : error ? <ErrorState title="Trips could not be loaded" message={error} onRetry={() => { setError(null); setLoading(true); api('/trips').then((d) => { setTrips(d.items); if (d.items[0]) setTripId(String(d.items[0].id)); }).catch((e) => setError(e.message)).finally(() => setLoading(false)); }} />
        : trips.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-forest/15 p-6 text-center dark:border-white/12">
            <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-emerald/10 text-emerald dark:bg-gold/10 dark:text-gold"><CalendarPlus size={22} /></span>
            <h3 className="font-display text-lg font-bold">No trips yet</h3>
            <p className="mx-auto mt-1.5 max-w-xs text-sm text-charcoal/60 dark:text-ivory/60">Create your first trip in the planner, then come back to add {destination.name}.</p>
            <Link to="/planner?new=1" onClick={onClose} className="btn-primary btn-sm mt-4">Open travel planner</Link>
          </div>
        ) : (
          <form onSubmit={add} className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl bg-white p-3 dark:bg-white/5">
              <img src={destination.imageUrl} alt="" className="h-14 w-16 rounded-xl object-cover" />
              <div><p className="text-sm font-bold">{destination.name}</p><p className="flex items-center gap-1 text-xs text-charcoal/50 dark:text-ivory/50"><MapPin size={11} /> {destination.district?.name} District</p></div>
            </div>
            <label className="block"><span className="label">Choose a trip</span>
              <select value={tripId} onChange={(e) => setTripId(e.target.value)} className="input cursor-pointer">
                {trips.map((t) => <option key={t.id} value={t.id}>{t.name} · {formatTripRange(t.startDate, t.endDate)}</option>)}
              </select>
            </label>
            {tripLoading ? <div className="flex items-center gap-2 text-sm text-charcoal/55"><Spinner className="h-4 w-4" /> Loading days…</div> : trip && (
              <>
                <div><span className="label">Which day?</span>
                  <div className="grid max-h-48 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                    {trip.days.map((d) => (
                      <button key={d.id} type="button" onClick={() => setDayNumber(d.dayNumber)} className={cn('rounded-xl border px-3 py-2.5 text-left text-xs transition', dayNumber === d.dayNumber ? 'border-forest bg-forest text-ivory dark:border-gold dark:bg-gold dark:text-forest' : 'border-forest/12 bg-white hover:border-forest/30 dark:border-white/10 dark:bg-white/5')}>
                        <span className="block font-bold">Day {d.dayNumber}</span><span className="block text-[10px] opacity-65">{new Date(d.date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                      </button>
                    ))}
                  </div>
                </div>
                {alreadyOnDay && <p className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 dark:bg-amber-500/10 dark:text-amber-200"><Check size={14} /> {destination.name} is already planned for day {dayNumber}. Pick another day or manage it in the planner.</p>}
                <label className="block"><span className="label">Note for this stop <span className="normal-case tracking-normal opacity-60">(optional)</span></span><input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} placeholder="e.g. Go early for sunrise" className="input" /></label>
                <div className="flex justify-end gap-2 pt-1">
                  <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
                  <button type="submit" disabled={saving || alreadyOnDay} className="btn-primary">{saving ? <Spinner className="h-4 w-4" /> : <CalendarPlus size={16} />} Add to day {dayNumber}</button>
                </div>
              </>
            )}
          </form>
        )}
    </Modal>
  );
}
