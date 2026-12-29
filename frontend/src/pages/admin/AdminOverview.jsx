import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowUpRight, Heart, MapPin, MessageSquare, Route, Star, Users } from 'lucide-react';
import { api, formatDate } from '../../lib/api';
import { usePageMeta } from '../../lib/seo';
import { AdminEmpty, AdminError, AdminHead, AdminTableWrap, StatusPill } from './AdminUI';
import { Spinner } from '../../components/ui';

const BAR_COLORS = ['#1F6B50', '#2C6485', '#23808F', '#A36A22', '#8F563C', '#B08A45', '#3C7650', '#6A4B88', '#C7A76C'];
const monthLabel = (m) => new Date(m + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'short' });
const tooltipStyle = { borderRadius: 14, border: '1px solid rgba(18,55,42,0.1)', fontSize: 12, fontWeight: 600, background: '#fff', color: '#171c19' };

export default function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  usePageMeta('Admin Overview', 'LankaExplore administration overview.');
  const load = useCallback(() => { setLoading(true); setError(null); api('/admin/stats').then(setStats).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);
  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="flex min-h-[50vh] items-center justify-center"><Spinner className="h-7 w-7 text-emerald" /></div>;
  if (error) return <AdminError message={error} onRetry={load} />;
  const t = stats.totals;
  const cards = [
    { label: 'Total users', value: t.users, icon: Users, note: `${t.admins} administrator${t.admins === 1 ? '' : 's'}`, tone: 'bg-emerald/10 text-emerald' },
    { label: 'Destinations', value: t.destinations, icon: MapPin, note: 'Published and draft guides', tone: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-200' },
    { label: 'Reviews', value: t.reviews, icon: MessageSquare, note: `${t.pendingReviews} waiting for moderation`, tone: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200' },
    { label: 'Average rating', value: t.avgRating || '—', icon: Star, note: t.reviews ? 'Across all reviews' : 'No reviews yet', tone: 'bg-gold/20 text-forest dark:text-gold-light' }
  ];
  const reviewsData = stats.reviewsByMonth.map((r) => ({ ...r, label: monthLabel(r.month) }));
  const usersData = stats.usersByMonth.map((r) => ({ ...r, label: monthLabel(r.month) }));
  const hasReviewData = reviewsData.some((r) => r.count > 0);
  const hasUserData = usersData.some((r) => r.count > 0);

  return (
    <>
      <AdminHead title="Dashboard overview" description="Live numbers from your database — no placeholder statistics. Charts cover the last six months." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, note, tone }) => (
          <div key={label} className="rounded-3xl border border-forest/8 bg-white p-5 shadow-[0_18px_50px_-38px_rgba(18,55,42,0.4)] dark:border-white/8 dark:bg-night-soft">
            <div className="flex items-start justify-between"><p className="text-xs font-bold tracking-wide text-charcoal/50 uppercase dark:text-ivory/50">{label}</p><span className={`grid h-10 w-10 place-items-center rounded-2xl ${tone}`}><Icon size={19} /></span></div>
            <p className="mt-4 font-display text-[36px] leading-none font-extrabold">{value}</p>
            <p className="mt-2 text-[11px] font-semibold text-charcoal/45 dark:text-ivory/45">{note}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {[[Route, 'Trips created', t.trips], [Heart, 'Wishlist saves', t.wishlists], [MessageSquare, 'Pending reviews', t.pendingReviews]].map(([Icon, label, val]) => (
          <div key={label} className="flex items-center gap-3 rounded-2xl border border-forest/8 bg-white px-4 py-3.5 dark:border-white/8 dark:bg-night-soft"><span className="grid h-9 w-9 place-items-center rounded-xl bg-forest/5 text-emerald dark:bg-white/6 dark:text-gold"><Icon size={16} /></span><div><p className="font-display text-lg leading-none font-extrabold">{val}</p><p className="mt-1 text-[11px] font-semibold text-charcoal/45 dark:text-ivory/45">{label}</p></div></div>
        ))}
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-3">
        <div className="rounded-3xl border border-forest/8 bg-white p-5 xl:col-span-2 dark:border-white/8 dark:bg-night-soft">
          <div className="mb-4 flex items-center justify-between"><div><h2 className="font-display text-lg font-extrabold">Reviews over time</h2><p className="text-xs text-charcoal/50 dark:text-ivory/50">New reviews per month</p></div><Link to="/admin/reviews" className="text-xs font-bold text-emerald hover:underline dark:text-gold">Moderate <ArrowUpRight size={12} className="inline" /></Link></div>
          {hasReviewData ? (
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={reviewsData} margin={{ top: 6, right: 8, left: -22, bottom: 0 }}>
                <defs><linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1F6B50" stopOpacity={0.35} /><stop offset="100%" stopColor="#1F6B50" stopOpacity={0.02} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="4 6" stroke="rgba(18,55,42,0.08)" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#6b756f', fontWeight: 600 }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#6b756f' }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => [v, 'Reviews']} />
                <Area type="monotone" dataKey="count" stroke="#1F6B50" strokeWidth={2.5} fill="url(#revFill)" dot={{ r: 3, fill: '#1F6B50' }} activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : <div className="flex h-[250px] flex-col items-center justify-center rounded-2xl bg-forest/[0.025] text-center dark:bg-white/[0.03]"><p className="text-sm font-bold">No reviews in the last six months</p><p className="mt-1 max-w-xs text-xs text-charcoal/50 dark:text-ivory/50">The chart will fill in as members review destinations. We never seed fake reviews.</p></div>}
        </div>

        <div className="rounded-3xl border border-forest/8 bg-white p-5 dark:border-white/8 dark:bg-night-soft">
          <h2 className="font-display text-lg font-extrabold">Rating distribution</h2>
          <p className="text-xs text-charcoal/50 dark:text-ivory/50">All reviews, all destinations</p>
          {t.reviews === 0 ? <div className="flex h-[250px] items-center justify-center text-center text-xs text-charcoal/50 dark:text-ivory/50">No ratings to summarise yet.</div> : (
            <div className="mt-6 space-y-3.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = stats.ratingDistribution.find((r) => r.rating === star)?.count || 0;
                const pct = t.reviews ? Math.round((count / t.reviews) * 100) : 0;
                return <div key={star} className="flex items-center gap-3"><span className="inline-flex w-9 items-center gap-1 text-xs font-bold">{star}<Star size={11} className="fill-gold text-gold" /></span><div className="h-2.5 flex-1 overflow-hidden rounded-full bg-forest/8 dark:bg-white/8"><div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} /></div><span className="w-12 text-right text-[11px] font-semibold text-charcoal/50 dark:text-ivory/50">{count} · {pct}%</span></div>;
              })}
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <div className="rounded-3xl border border-forest/8 bg-white p-5 dark:border-white/8 dark:bg-night-soft">
          <h2 className="font-display text-lg font-extrabold">Destinations by category</h2>
          <p className="mb-3 text-xs text-charcoal/50 dark:text-ivory/50">All guides, published or draft</p>
          <ResponsiveContainer width="100%" height={Math.max(240, stats.destinationsByCategory.length * 36)}>
            <BarChart data={stats.destinationsByCategory} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="4 6" stroke="rgba(18,55,42,0.08)" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#6b756f' }} />
              <YAxis type="category" dataKey="name" width={104} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#4b5650', fontWeight: 600 }} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [v, 'Destinations']} />
              <Bar dataKey="count" radius={[0, 8, 8, 0]} barSize={16}>{stats.destinationsByCategory.map((_, i) => <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />)}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-3xl border border-forest/8 bg-white p-5 dark:border-white/8 dark:bg-night-soft">
          <h2 className="font-display text-lg font-extrabold">New members</h2>
          <p className="mb-3 text-xs text-charcoal/50 dark:text-ivory/50">Registrations per month</p>
          {hasUserData ? (
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={usersData} margin={{ top: 6, right: 8, left: -26, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 6" stroke="rgba(18,55,42,0.08)" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#6b756f', fontWeight: 600 }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#6b756f' }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => [v, 'New users']} />
                <Bar dataKey="count" fill="#C7A76C" radius={[7, 7, 0, 0]} barSize={26} />
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="flex h-[230px] flex-col items-center justify-center rounded-2xl bg-forest/[0.025] text-center dark:bg-white/[0.03]"><p className="text-sm font-bold">No new members yet</p><p className="mt-1 text-xs text-charcoal/50 dark:text-ivory/50">Registrations will appear here.</p></div>}
        </div>

        <div className="rounded-3xl border border-forest/8 bg-white p-5 dark:border-white/8 dark:bg-night-soft">
          <h2 className="font-display text-lg font-extrabold">Most reviewed places</h2>
          <p className="mb-3 text-xs text-charcoal/50 dark:text-ivory/50">Ranked by approved reviews</p>
          {stats.topDestinations.every((d) => d.reviewCount === 0) ? <AdminEmpty title="No reviews yet" description="Once travellers start reviewing, your top places will appear here." /> : (
            <ul className="space-y-2.5">{stats.topDestinations.filter((d) => d.reviewCount > 0).map((d) => (
              <li key={d.id} className="flex items-center gap-3 rounded-2xl p-2"><img src={d.imageUrl} alt="" className="h-11 w-12 rounded-xl object-cover" /><div className="min-w-0 flex-1"><Link to={`/destinations/${d.slug}`} className="block truncate text-sm font-bold hover:text-emerald">{d.name}</Link><p className="text-[11px] text-charcoal/50 dark:text-ivory/50">{d.reviewCount} reviews · {d.avgRating} avg</p></div><Link to={`/admin/destinations/${d.id}/edit`} className="text-[11px] font-bold text-emerald hover:underline dark:text-gold">Edit</Link></li>
            ))}</ul>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_0.6fr]">
        <div>
          <div className="mb-3 flex items-center justify-between"><h2 className="font-display text-lg font-extrabold">Latest reviews</h2><Link to="/admin/reviews" className="text-xs font-bold text-emerald hover:underline dark:text-gold">View all</Link></div>
          {stats.recentReviews.length === 0 ? <AdminEmpty title="No reviews yet" description="Member reviews will show up here for moderation." /> : (
            <AdminTableWrap>
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead><tr className="border-b border-forest/8 bg-forest/[0.025] text-[10px] font-bold tracking-wider text-charcoal/45 uppercase dark:border-white/8 dark:bg-white/[0.03] dark:text-ivory/45"><th className="px-4 py-3">Reviewer</th><th className="px-4 py-3">Destination</th><th className="px-4 py-3">Review</th><th className="px-4 py-3">Status</th></tr></thead>
                <tbody>{stats.recentReviews.map((r) => (
                  <tr key={r.id} className="border-b border-forest/6 last:border-0 dark:border-white/6"><td className="px-4 py-3"><p className="font-bold">{r.userName}</p><p className="text-[11px] text-charcoal/45 dark:text-ivory/45">{formatDate(r.createdAt)}</p></td><td className="px-4 py-3 text-xs font-semibold">{r.destinationName}</td><td className="max-w-[240px] px-4 py-3"><p className="truncate text-xs font-bold">{r.rating}★ {r.title}</p><p className="truncate text-[11px] text-charcoal/50 dark:text-ivory/50">{r.body}</p></td><td className="px-4 py-3"><StatusPill status={r.status} /></td></tr>
                ))}</tbody>
              </table>
            </AdminTableWrap>
          )}
        </div>
        <div>
          <h2 className="mb-3 font-display text-lg font-extrabold">Newest members</h2>
          <div className="rounded-3xl border border-forest/8 bg-white p-3 dark:border-white/8 dark:bg-night-soft">
            {stats.recentUsers.length === 0 ? <p className="p-4 text-center text-xs text-charcoal/50 dark:text-ivory/50">No members yet.</p> : stats.recentUsers.map((u) => (
              <div key={u.id} className="flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5"><div className="min-w-0"><p className="truncate text-sm font-bold">{u.name}</p><p className="truncate text-[11px] text-charcoal/45 dark:text-ivory/45">{u.email}</p></div><span className="shrink-0 text-[10px] font-bold tracking-wide text-charcoal/40 uppercase dark:text-ivory/40">{u.role}</span></div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
