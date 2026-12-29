import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { api, formatDate } from '../../lib/api';
import { usePageMeta } from '../../lib/seo';
import { useToast } from '../../context/AppProviders';
import { AdminEmpty, AdminError, AdminHead, AdminTableWrap, StatusPill } from './AdminUI';
import { Spinner } from '../../components/ui';

export default function AdminDestinations() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { toast } = useToast();
  usePageMeta('Manage Destinations', 'Create, edit and delete LankaExplore destinations.');

  const load = useCallback(async (term = '') => {
    setLoading(true); setError(null);
    try { const res = await api(`/admin/destinations?q=${encodeURIComponent(term)}`); setItems(res.items); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setTimeout(() => load(q.trim()), 350); return () => clearTimeout(t); }, [q, load]);

  const remove = async (d) => {
    if (!window.confirm(`Delete “${d.name}”? Its reviews and wishlist saves will also be removed. Trips that include it will keep the name as a custom stop. This cannot be undone.`)) return;
    try { await api(`/admin/destinations/${d.id}`, { method: 'DELETE' }); setItems((list) => list.filter((x) => x.id !== d.id)); toast(`${d.name} deleted.`); }
    catch (e) { toast(e.message || 'Could not delete the destination.', 'error'); }
  };

  return (
    <>
      <AdminHead eyebrow="Content" title="Destinations" description="Create, edit and publish destination guides. Changes appear on the public site immediately." action={<Link to="/admin/destinations/new" className="btn-primary"><Plus size={17} /> Add destination</Link>} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-xs">
          <Search size={16} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-emerald dark:text-gold" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, district or category…" aria-label="Search destinations" className="input py-2.5 pl-11 text-[13px] font-semibold" />
        </label>
        <p className="text-xs font-semibold text-charcoal/50 dark:text-ivory/50">{items.length} {items.length === 1 ? 'destination' : 'destinations'}</p>
      </div>
      {loading ? <div className="flex justify-center py-16"><Spinner className="h-6 w-6 text-emerald" /></div> : error ? <AdminError message={error} onRetry={() => load(q)} /> : items.length === 0 ? (
        <AdminEmpty title="No destinations found" description={q ? 'Try another search term.' : 'Add your first destination to get started.'} action={<Link to="/admin/destinations/new" className="btn-primary btn-sm"><Plus size={15} /> Add destination</Link>} />
      ) : (
        <AdminTableWrap>
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead><tr className="border-b border-forest/8 bg-forest/[0.025] text-[10px] font-bold tracking-wider text-charcoal/45 uppercase dark:border-white/8 dark:bg-white/[0.03] dark:text-ivory/45"><th className="px-4 py-3">Destination</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Reviews</th><th className="px-4 py-3">Flags</th><th className="px-4 py-3">Updated</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
            <tbody>
              {items.map((d) => (
                <tr key={d.id} className="border-b border-forest/6 transition last:border-0 hover:bg-forest/[0.015] dark:border-white/6 dark:hover:bg-white/[0.02]">
                  <td className="px-4 py-3"><div className="flex items-center gap-3"><img src={d.imageUrl} alt="" className="h-12 w-16 shrink-0 rounded-xl object-cover" /><div className="min-w-0"><Link to={`/destinations/${d.slug}`} className="block max-w-[200px] truncate font-bold hover:text-emerald dark:hover:text-gold">{d.name}</Link><p className="max-w-[200px] truncate text-[11px] text-charcoal/45 dark:text-ivory/45">/{d.slug}</p></div></div></td>
                  <td className="px-4 py-3 text-xs font-semibold">{d.category.name}</td>
                  <td className="px-4 py-3 text-xs"><p className="font-semibold">{d.district.name}</p><p className="text-[11px] text-charcoal/45 dark:text-ivory/45">{d.province.name}</p></td>
                  <td className="px-4 py-3"><span className="inline-flex items-center gap-1 text-xs font-bold"><Star size={12} className="fill-gold text-gold" /> {d.reviewCount ? `${d.avgRating} (${d.reviewCount})` : '—'}</span></td>
                  <td className="px-4 py-3"><div className="flex flex-wrap gap-1.5">{d.isPublished ? <StatusPill status="published" /> : <StatusPill status="draft" />}{d.featured && <span className="rounded-full bg-gold/25 px-2 py-0.5 text-[10px] font-bold text-forest dark:text-gold-light">Featured</span>}{d.hiddenGem && <span className="rounded-full bg-emerald/10 px-2 py-0.5 text-[10px] font-bold text-emerald dark:text-emerald-200">Hidden gem</span>}</div></td>
                  <td className="px-4 py-3 text-[11px] text-charcoal/50 dark:text-ivory/50">{formatDate(d.updatedAt || d.createdAt)}</td>
                  <td className="px-4 py-3"><div className="flex justify-end gap-1.5">
                    <Link to={`/destinations/${d.slug}`} className="grid h-8 w-8 place-items-center rounded-full border border-forest/10 text-charcoal/50 transition hover:border-forest/30 hover:text-forest dark:border-white/10 dark:text-ivory/50" aria-label={`View ${d.name}`} title="View public page"><Eye size={14} /></Link>
                    <Link to={`/admin/destinations/${d.id}/edit`} className="grid h-8 w-8 place-items-center rounded-full border border-forest/10 text-forest transition hover:border-emerald hover:bg-emerald hover:text-white dark:border-white/10 dark:text-gold" aria-label={`Edit ${d.name}`} title="Edit"><Pencil size={14} /></Link>
                    <button onClick={() => remove(d)} className="grid h-8 w-8 place-items-center rounded-full border border-forest/10 text-charcoal/50 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-white/10 dark:text-ivory/50 dark:hover:border-red-500/30 dark:hover:bg-red-500/10 dark:hover:text-red-300" aria-label={`Delete ${d.name}`} title="Delete"><Trash2 size={14} /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </AdminTableWrap>
      )}
    </>
  );
}
