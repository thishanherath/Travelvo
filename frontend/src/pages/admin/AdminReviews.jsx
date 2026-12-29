import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, EyeOff, Star, Trash2 } from 'lucide-react';
import { api, cn, formatDate } from '../../lib/api';
import { usePageMeta } from '../../lib/seo';
import { useToast } from '../../context/AppProviders';
import { AdminEmpty, AdminError, AdminHead, StatusPill } from './AdminUI';
import { Spinner } from '../../components/ui';

const TABS = [['all', 'All'], ['approved', 'Approved'], ['pending', 'Pending'], ['rejected', 'Rejected']];

export default function AdminReviews() {
  const [status, setStatus] = useState('all');
  const [data, setData] = useState({ items: [], counts: { all: 0, approved: 0, pending: 0, rejected: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const { toast } = useToast();
  usePageMeta('Review Moderation', 'Approve, reject or remove member reviews.');
  const load = useCallback(async (s = status) => {
    setLoading(true); setError(null);
    try { setData(await api(`/admin/reviews?status=${s}`)); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [status]);
  useEffect(() => { load(status); }, [status, load]);

  const setReviewStatus = async (r, next) => {
    setBusyId(r.id);
    try { await api(`/admin/reviews/${r.id}`, { method: 'PATCH', body: { status: next } }); toast(next === 'approved' ? 'Review approved and published.' : next === 'rejected' ? 'Review rejected and hidden from the public page.' : 'Review moved back to pending.'); await load(status); }
    catch (e) { toast(e.message || 'Could not update the review.', 'error'); }
    finally { setBusyId(null); }
  };
  const remove = async (r) => {
    if (!window.confirm(`Permanently delete ${r.userName}'s review of ${r.destinationName}? This cannot be undone.`)) return;
    setBusyId(r.id);
    try { await api(`/reviews/${r.id}`, { method: 'DELETE' }); toast('Review deleted.'); await load(status); }
    catch (e) { toast(e.message || 'Could not delete the review.', 'error'); }
    finally { setBusyId(null); }
  };

  return (
    <>
      <AdminHead eyebrow="Community" title="Review moderation" description="Reviews are published instantly by default. Approve, reject or delete anything that breaks the community rules. Rejected reviews are hidden from the public and from rating averages." />
      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map(([key, label]) => (
          <button key={key} onClick={() => setStatus(key)} className={cn('inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold transition', status === key ? 'bg-forest text-ivory dark:bg-gold dark:text-forest' : 'border border-forest/10 bg-white text-charcoal/60 hover:border-forest/25 dark:border-white/10 dark:bg-night-soft dark:text-ivory/60')}>
            {label}<span className={cn('rounded-full px-1.5 py-0.5 text-[10px]', status === key ? 'bg-white/15 dark:bg-forest/15' : 'bg-forest/6 dark:bg-white/8')}>{data.counts[key] ?? 0}</span>
          </button>
        ))}
      </div>
      {loading ? <div className="flex justify-center py-16"><Spinner className="h-6 w-6 text-emerald" /></div> : error ? <AdminError message={error} onRetry={() => load(status)} /> : data.items.length === 0 ? (
        <AdminEmpty title={status === 'all' ? 'No reviews yet' : `No ${status} reviews`} description="When members share their experiences, they will appear here. We never generate fake reviews." />
      ) : (
        <div className="space-y-4">
          {data.items.map((r) => (
            <article key={r.id} className={cn('rounded-3xl border border-forest/8 bg-white p-5 shadow-[0_18px_50px_-40px_rgba(18,55,42,0.4)] dark:border-white/8 dark:bg-night-soft', busyId === r.id && 'opacity-60')}>
              <div className="flex flex-col gap-4 lg:flex-row">
                <Link to={`/destinations/${r.destinationSlug}#reviews`} className="block h-28 w-full shrink-0 overflow-hidden rounded-2xl lg:h-24 lg:w-36"><img src={r.destinationImage} alt="" className="h-full w-full object-cover" /></Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold">{r.userName} <span className="font-medium text-charcoal/45 dark:text-ivory/45">· {r.userEmail}</span></p>
                      <p className="mt-0.5 text-xs text-charcoal/55 dark:text-ivory/55">on <Link to={`/destinations/${r.destinationSlug}`} className="font-bold text-emerald hover:underline dark:text-gold">{r.destinationName}</Link> · {formatDate(r.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-2"><StatusPill status={r.status} /><span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-1 text-xs font-bold"><Star size={12} className="fill-gold text-gold" /> {r.rating}</span></div>
                  </div>
                  <h3 className="mt-3 font-display text-base font-extrabold">{r.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-charcoal/68 dark:text-ivory/68">{r.body}</p>
                  {r.images?.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{r.images.map((src) => <a key={src} href={src} target="_blank" rel="noreferrer"><img src={src} alt="Review attachment" className="h-16 w-20 rounded-xl object-cover" /></a>)}</div>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {r.status !== 'approved' && <button onClick={() => setReviewStatus(r, 'approved')} disabled={busyId === r.id} className="btn-primary btn-sm"><Check size={14} /> Approve</button>}
                    {r.status !== 'rejected' && <button onClick={() => setReviewStatus(r, 'rejected')} disabled={busyId === r.id} className="btn-ghost btn-sm"><EyeOff size={14} /> Reject</button>}
                    {r.status === 'rejected' && <button onClick={() => setReviewStatus(r, 'pending')} disabled={busyId === r.id} className="btn-ghost btn-sm">Move to pending</button>}
                    <button onClick={() => remove(r)} disabled={busyId === r.id} className="btn-danger btn-sm"><Trash2 size={14} /> Delete</button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
