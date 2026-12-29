import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, MapPin, Plus, Search } from 'lucide-react';
import { Modal, Spinner } from '../ui';
import { cn } from '../../lib/api';

function todayPlus(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function TripFormModal({ open, onClose, initial = null, onSubmit, title }) {
  const [form, setForm] = useState({ name: '', startDate: todayPlus(7), endDate: todayPlus(10), notes: '' });
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setFields({}); setError('');
    setForm(initial ? { name: initial.name, startDate: initial.startDate, endDate: initial.endDate, notes: initial.notes || '' } : { name: '', startDate: todayPlus(7), endDate: todayPlus(10), notes: '' });
  }, [open, initial]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setError(''); setFields({});
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Give your trip a name.';
    if (!form.startDate) errs.startDate = 'Choose a start date.';
    if (!form.endDate) errs.endDate = 'Choose an end date.';
    if (form.startDate && form.endDate && form.endDate < form.startDate) errs.endDate = 'End date must be on or after the start date.';
    if (Object.keys(errs).length) { setFields(errs); return; }
    setBusy(true);
    try { await onSubmit(form); onClose(); }
    catch (err) { setError(err.message || 'Could not save the trip.'); setFields(err.fields || {}); }
    finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title={title || (initial ? 'Edit trip details' : 'Create a new trip')} size="md">
      <form onSubmit={submit} className="space-y-4">
        {error && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-300" role="alert">{error}</div>}
        <label className="block"><span className="label">Trip name</span><input value={form.name} onChange={set('name')} maxLength={80} placeholder="e.g. Sri Lanka Hill Country Adventure" className="input" aria-invalid={!!fields.name} />{fields.name && <span className="mt-1.5 block text-xs font-semibold text-red-600 dark:text-red-300">{fields.name}</span>}</label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="label">Start date</span><input type="date" value={form.startDate} onChange={set('startDate')} className="input" aria-invalid={!!fields.startDate} />{fields.startDate && <span className="mt-1.5 block text-xs font-semibold text-red-600 dark:text-red-300">{fields.startDate}</span>}</label>
          <label className="block"><span className="label">End date</span><input type="date" value={form.endDate} min={form.startDate || undefined} onChange={set('endDate')} className="input" aria-invalid={!!fields.endDate} />{fields.endDate && <span className="mt-1.5 block text-xs font-semibold text-red-600 dark:text-red-300">{fields.endDate}</span>}</label>
        </div>
        <p className="flex items-center gap-1.5 text-[11px] text-charcoal/45 dark:text-ivory/45"><CalendarDays size={13} /> Trips can be from 1 to 30 days long.</p>
        <label className="block"><span className="label">Notes <span className="normal-case tracking-normal opacity-60">(optional)</span></span><textarea value={form.notes} onChange={set('notes')} rows={3} maxLength={1500} placeholder="Travel style, budget notes, who is coming…" className="input resize-y" /></label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button type="submit" disabled={busy} className="btn-primary">{busy ? <Spinner className="h-4 w-4" /> : null}{initial ? 'Save changes' : 'Create trip'}</button>
        </div>
      </form>
    </Modal>
  );
}

export function AddPlaceModal({ open, onClose, dayNumber, destinations, onAdd }) {
  const [q, setQ] = useState('');
  const [addingId, setAddingId] = useState(null);
  useEffect(() => { if (open) { setQ(''); setAddingId(null); } }, [open]);
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return destinations;
    return destinations.filter((d) => [d.name, d.district?.name, d.category?.name].some((v) => String(v).toLowerCase().includes(term)));
  }, [q, destinations]);
  const add = async (d) => {
    setAddingId(d.id);
    try { await onAdd(d); } finally { setAddingId(null); }
  };
  return (
    <Modal open={open} onClose={onClose} title={`Add a place to day ${dayNumber}`} size="lg">
      <label className="relative block">
        <Search size={16} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-emerald dark:text-gold" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search destinations, districts or categories…" className="input pl-11" autoFocus />
      </label>
      <div className="mt-4 max-h-[55vh] space-y-2 overflow-y-auto pr-1">
        {filtered.length === 0 ? <p className="py-8 text-center text-sm text-charcoal/55 dark:text-ivory/55">No destinations match “{q}”. Try another search.</p> : filtered.map((d) => (
          <div key={d.id} className="flex items-center gap-3.5 rounded-2xl border border-forest/7 bg-white p-3 dark:border-white/8 dark:bg-white/[0.03]">
            <img src={d.imageUrl} alt="" loading="lazy" className="h-16 w-20 shrink-0 rounded-xl object-cover" />
            <div className="min-w-0 flex-1">
              <h3 className="truncate font-display text-[16px] font-extrabold">{d.name}</h3>
              <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-semibold text-charcoal/50 dark:text-ivory/50"><MapPin size={11} /> {d.district.name} · {d.category.name}</p>
            </div>
            <button onClick={() => add(d)} disabled={addingId !== null} className={cn('btn-primary btn-sm shrink-0', addingId === d.id && 'opacity-70')}>{addingId === d.id ? <Spinner className="h-4 w-4" /> : <Plus size={14} />} Add</button>
          </div>
        ))}
      </div>
    </Modal>
  );
}
