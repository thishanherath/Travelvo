import { useCallback, useEffect, useState } from 'react';
import { Search, ShieldCheck, UserRound } from 'lucide-react';
import { api, cn, formatDate } from '../../lib/api';
import { usePageMeta } from '../../lib/seo';
import { useAuth, useToast } from '../../context/AppProviders';
import { AdminEmpty, AdminError, AdminHead, AdminTableWrap, StatusPill } from './AdminUI';
import { Avatar, Spinner } from '../../components/ui';

export default function AdminUsers() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const { user: me } = useAuth();
  const { toast } = useToast();
  usePageMeta('Manage Users', 'View members and manage roles and account status.');
  const load = useCallback(async (term = '') => {
    setLoading(true); setError(null);
    try { const res = await api(`/admin/users?q=${encodeURIComponent(term)}`); setItems(res.items); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setTimeout(() => load(q.trim()), 350); return () => clearTimeout(t); }, [q, load]);

  const update = async (u, patch) => {
    setBusyId(u.id);
    try {
      const res = await api(`/admin/users/${u.id}`, { method: 'PATCH', body: patch });
      setItems((list) => list.map((x) => (x.id === u.id ? { ...x, role: res.user.role, status: res.user.status } : x)));
      toast(`${u.name} updated.`);
    } catch (e) { toast(e.message || 'Could not update the user.', 'error'); }
    finally { setBusyId(null); }
  };

  return (
    <>
      <AdminHead eyebrow="People" title="User management" description="Promote trusted members to administrators or suspend accounts that break the rules. You cannot demote or suspend yourself, and at least one active administrator is always kept." />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-xs"><Search size={16} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-emerald dark:text-gold" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email…" aria-label="Search users" className="input py-2.5 pl-11 text-[13px] font-semibold" /></label>
        <p className="text-xs font-semibold text-charcoal/50 dark:text-ivory/50">{items.length} {items.length === 1 ? 'user' : 'users'}</p>
      </div>
      {loading ? <div className="flex justify-center py-16"><Spinner className="h-6 w-6 text-emerald" /></div> : error ? <AdminError message={error} onRetry={() => load(q)} /> : items.length === 0 ? <AdminEmpty title="No users found" description="Try a different search term." /> : (
        <AdminTableWrap>
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead><tr className="border-b border-forest/8 bg-forest/[0.025] text-[10px] font-bold tracking-wider text-charcoal/45 uppercase dark:border-white/8 dark:bg-white/[0.03] dark:text-ivory/45"><th className="px-4 py-3">Member</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3">Activity</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Account</th></tr></thead>
            <tbody>
              {items.map((u) => {
                const self = u.id === me?.id;
                return (
                  <tr key={u.id} className={cn('border-b border-forest/6 last:border-0 dark:border-white/6', busyId === u.id && 'opacity-50')}>
                    <td className="px-4 py-3"><div className="flex items-center gap-3"><Avatar user={{ name: u.name, avatarUrl: u.avatarUrl }} size={38} /><div><p className="font-bold">{u.name} {self && <span className="ml-1 rounded-full bg-gold/25 px-2 py-0.5 text-[10px] font-bold text-forest dark:text-gold-light">You</span>}</p><p className="text-[11px] text-charcoal/45 dark:text-ivory/45">{u.email}</p></div></div></td>
                    <td className="px-4 py-3 text-xs text-charcoal/55 dark:text-ivory/55">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3"><div className="flex flex-wrap gap-1.5 text-[10px] font-bold text-charcoal/55 dark:text-ivory/55"><span className="rounded-full bg-forest/5 px-2 py-1 dark:bg-white/6">{u.reviewCount} reviews</span><span className="rounded-full bg-forest/5 px-2 py-1 dark:bg-white/6">{u.tripCount} trips</span><span className="rounded-full bg-forest/5 px-2 py-1 dark:bg-white/6">{u.wishlistCount} saved</span></div></td>
                    <td className="px-4 py-3">
                      <select value={u.role} disabled={self || busyId === u.id} onChange={(e) => update(u, { role: e.target.value })} className="cursor-pointer rounded-xl border border-forest/12 bg-white px-2.5 py-1.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/12 dark:bg-white/5" aria-label={`Role for ${u.name}`}>
                        <option value="user">User</option><option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3"><StatusPill status={u.status} /></td>
                    <td className="px-4 py-3 text-right">
                      {self ? <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-charcoal/35 dark:text-ivory/35"><ShieldCheck size={13} /> Protected</span> : u.status === 'active'
                        ? <button onClick={() => { if (window.confirm(`Suspend ${u.name}? They will be signed out and cannot sign in until reactivated.`)) update(u, { status: 'suspended' }); }} disabled={busyId === u.id} className="btn-danger btn-sm">Suspend</button>
                        : <button onClick={() => update(u, { status: 'active' })} disabled={busyId === u.id} className="btn-primary btn-sm"><UserRound size={13} /> Reactivate</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </AdminTableWrap>
      )}
    </>
  );
}
