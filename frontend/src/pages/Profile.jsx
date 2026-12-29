import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarDays, Camera, Heart, Map, MessageSquare, Pencil, Plus, ShieldCheck, Star, Trash2, UserRound } from 'lucide-react';
import DestinationCard from '../components/DestinationCard';
import { Badge, EmptyState, ErrorState, Modal, PageLoader, SmartImage, Spinner, Stars } from '../components/ui';
import { api, cn, formatDate, formatTripRange } from '../lib/api';
import { usePageMeta } from '../lib/seo';
import { useAuth, useToast } from '../context/AppProviders';

const TABS = [
  { key: 'overview', label: 'Overview', icon: UserRound },
  { key: 'wishlist', label: 'Saved places', icon: Heart },
  { key: 'trips', label: 'My trips', icon: Map },
  { key: 'reviews', label: 'My reviews', icon: MessageSquare }
];

export default function Profile() {
  const { user, stats, refresh, setUser } = useAuth();
  const { toast } = useToast();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'overview';
  const [data, setData] = useState({ wishlist: [], trips: [], reviews: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  usePageMeta('My Profile', 'Manage your LankaExplore profile, saved destinations, trips and reviews.');
  const setTab = (key) => setParams(key === 'overview' ? {} : { tab: key });

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [w, t, r] = await Promise.all([api('/wishlist'), api('/trips'), api('/auth/reviews')]);
      setData({ wishlist: w.items, trips: t.items, reviews: r.items });
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const removeReview = async (r) => {
    if (!window.confirm('Delete this review? This cannot be undone.')) return;
    try { await api(`/reviews/${r.id}`, { method: 'DELETE' }); setData((d) => ({ ...d, reviews: d.reviews.filter((x) => x.id !== r.id) })); toast('Review deleted.'); refresh(); }
    catch (e) { toast(e.message || 'Could not delete the review.', 'error'); }
  };

  const counts = { wishlist: stats.wishlist ?? data.wishlist.length, trips: stats.trips ?? data.trips.length, reviews: stats.reviews ?? data.reviews.length };

  return (
    <>
      <section className="relative overflow-hidden bg-sand/70 pt-28 pb-12 sm:pt-36 sm:pb-14 dark:bg-white/[0.025]">
        <div className="pointer-events-none absolute -top-24 right-[10%] h-72 w-72 rounded-full bg-gold/20 blur-[100px]" />
        <div className="page-x relative">
          <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs font-semibold text-charcoal/45 dark:text-ivory/45"><Link to="/" className="hover:text-emerald dark:hover:text-gold">Home</Link><span>/</span><span className="text-charcoal/75 dark:text-ivory/75">My Profile</span></nav>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <div className="relative">
                {user?.avatarUrl ? <img src={user.avatarUrl} alt={`${user.name} profile photo`} className="h-24 w-24 rounded-[1.8rem] object-cover shadow-soft ring-4 ring-white dark:ring-white/10" /> : <span className="grid h-24 w-24 place-items-center rounded-[1.8rem] bg-gradient-to-br from-emerald to-forest font-display text-3xl font-extrabold text-gold-light shadow-soft ring-4 ring-white dark:from-gold dark:to-gold-light dark:text-forest dark:ring-white/10">{user?.name?.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase()}</span>}
              </div>
              <div>
                <p className="eyebrow">Your travel space</p>
                <h1 className="mt-2 font-display text-[clamp(2rem,4.4vw,3.4rem)] leading-[1.02] font-extrabold tracking-[-0.04em]">{user?.name}</h1>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-charcoal/55 dark:text-ivory/55">
                  <span>{user?.email}</span>{user?.role === 'admin' && <Badge tone="gold"><ShieldCheck size={11} /> Administrator</Badge>}<span className="inline-flex items-center gap-1"><CalendarDays size={12} /> Joined {formatDate(user?.createdAt)}</span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setEditOpen(true)} className="btn-primary px-6 py-3"><Pencil size={15} /> Edit profile</button>
              {user?.role === 'admin' && <Link to="/admin" className="btn-ghost px-6 py-3">Admin dashboard</Link>}
            </div>
          </div>
          {user?.bio && <p className="mt-6 max-w-2xl text-sm leading-relaxed text-charcoal/62 dark:text-ivory/62">{user.bio}</p>}
        </div>
      </section>

      <section className="bg-ivory pb-20 sm:pb-28 dark:bg-night">
        <div className="page-x">
          <div className="no-scrollbar flex gap-2 overflow-x-auto border-b border-forest/8 pb-3 dark:border-white/8" role="tablist" aria-label="Profile sections">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={cn('inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-bold transition', tab === key ? 'bg-forest text-ivory dark:bg-gold dark:text-forest' : 'text-charcoal/60 hover:bg-forest/5 dark:text-ivory/60 dark:hover:bg-white/6')}><Icon size={15} /> {label} <span className={cn('rounded-full px-1.5 py-0.5 text-[10px]', tab === key ? 'bg-white/15 dark:bg-forest/15' : 'bg-forest/6 dark:bg-white/8')}>{counts[key]}</span></button>
            ))}
          </div>

          <div className="mt-8">
            {loading ? <PageLoader label="Loading your travel space…" /> : error ? <ErrorState title="Your profile data could not be loaded" message={error} onRetry={load} /> : (
              <>
                {tab === 'overview' && (
                  <div className="space-y-8">
                    <div className="grid gap-4 sm:grid-cols-3">
                      {[[Heart, 'Saved places', counts.wishlist, 'wishlist', 'Places you want to remember'], [Map, 'Trips planned', counts.trips, 'trips', 'Itineraries in progress or done'], [MessageSquare, 'Reviews shared', counts.reviews, 'reviews', 'Your stories for other travellers']].map(([Icon, label, count, key, sub]) => (
                        <button key={key} onClick={() => setTab(key)} className="group rounded-[1.6rem] border border-forest/8 bg-white p-5 text-left shadow-[0_18px_50px_-36px_rgba(18,55,42,0.4)] transition hover:-translate-y-1 hover:shadow-soft dark:border-white/8 dark:bg-night-soft">
                          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald/10 text-emerald transition group-hover:bg-gold group-hover:text-forest dark:bg-gold/10 dark:text-gold dark:group-hover:bg-gold dark:group-hover:text-forest"><Icon size={20} /></span>
                          <p className="mt-4 font-display text-4xl leading-none font-extrabold">{count}</p>
                          <p className="mt-2 text-sm font-bold">{label}</p>
                          <p className="mt-0.5 text-xs text-charcoal/50 dark:text-ivory/50">{sub}</p>
                        </button>
                      ))}
                    </div>
                    <div className="grid gap-5 lg:grid-cols-2">
                      <div className="card p-6">
                        <div className="flex items-center justify-between"><h2 className="font-display text-xl font-extrabold">Recently saved</h2><button onClick={() => setTab('wishlist')} className="link-underline !text-xs">View wishlist</button></div>
                        {data.wishlist.length === 0 ? <p className="mt-3 text-sm text-charcoal/55 dark:text-ivory/55">Nothing saved yet. Tap the heart on any destination card to keep it here.</p> : (
                          <div className="mt-4 space-y-3">{data.wishlist.slice(0, 3).map((d) => <Link key={d.id} to={`/destinations/${d.slug}`} className="flex items-center gap-3 rounded-2xl p-1.5 transition hover:bg-forest/5 dark:hover:bg-white/5"><img src={d.imageUrl} alt="" className="h-14 w-16 rounded-xl object-cover" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{d.name}</span><span className="block truncate text-[11px] text-charcoal/50 dark:text-ivory/50">{d.district.name} · {d.category.name}</span></span></Link>)}</div>
                        )}
                      </div>
                      <div className="card p-6">
                        <div className="flex items-center justify-between"><h2 className="font-display text-xl font-extrabold">Upcoming trips</h2><Link to="/planner" className="link-underline !text-xs">All trips</Link></div>
                        {data.trips.length === 0 ? <p className="mt-3 text-sm text-charcoal/55 dark:text-ivory/55">No trips yet. Start planning with dates and a few places you love.</p> : (
                          <div className="mt-4 space-y-3">{data.trips.slice(0, 3).map((t) => <Link key={t.id} to={`/trips/${t.id}`} className="flex items-center gap-3 rounded-2xl border border-forest/7 p-3 transition hover:border-forest/20 hover:bg-forest/[0.02] dark:border-white/8 dark:hover:border-white/20"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald/10 text-emerald dark:bg-gold/10 dark:text-gold"><Map size={17} /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{t.name}</span><span className="block text-[11px] text-charcoal/50 dark:text-ivory/50">{formatTripRange(t.startDate, t.endDate)} · {t.itemCount} places</span></span></Link>)}</div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {tab === 'wishlist' && (
                  data.wishlist.length === 0 ? <EmptyState icon={Heart} title="Your wishlist is waiting for its first place" description="Tap the heart on any destination to save it here. Your wishlist stays private to your account." action={<Link to="/explore" className="btn-primary btn-sm">Explore destinations</Link>} /> : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.wishlist.map((d) => <DestinationCard key={d.id} destination={d} onWishlistChange={(id, saved) => { if (!saved) { setData((prev) => ({ ...prev, wishlist: prev.wishlist.filter((x) => x.id !== id) })); } }} />)}</div>
                  )
                )}

                {tab === 'trips' && (
                  data.trips.length === 0 ? <EmptyState icon={Map} title="No trips yet" description="Turn your saved places into a day-by-day journey. You can edit or delete trips at any time." action={<Link to="/planner?new=1" className="btn-primary btn-sm"><Plus size={15} /> Plan a trip</Link>} /> : (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      {data.trips.map((t) => (
                        <Link key={t.id} to={`/trips/${t.id}`} className="group overflow-hidden rounded-[1.6rem] border border-forest/8 bg-white shadow-soft transition hover:-translate-y-1 hover:shadow-lift dark:border-white/8 dark:bg-night-soft">
                          <div className="relative h-36 bg-forest">{t.coverImage ? <img src={t.coverImage} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" /> : <div className="grid h-full place-items-center"><Map size={32} className="text-gold/70" /></div>}<span className="absolute inset-0 bg-gradient-to-t from-forest-deep/75 to-transparent" /><span className="absolute bottom-3 left-4 right-4 font-display text-lg font-extrabold text-white">{t.name}</span></div>
                          <div className="p-4"><p className="text-xs font-bold text-emerald dark:text-gold-light">{formatTripRange(t.startDate, t.endDate)}</p><p className="mt-1.5 text-xs text-charcoal/50 dark:text-ivory/50">{t.dayCount} days · {t.itemCount} places planned</p></div>
                        </Link>
                      ))}
                    </div>
                  )
                )}

                {tab === 'reviews' && (
                  data.reviews.length === 0 ? <EmptyState icon={MessageSquare} title="You have not shared a review yet" description="Visited a place recently? Your honest experience helps other travellers choose well." action={<Link to="/explore" className="btn-primary btn-sm">Find a place to review</Link>} /> : (
                    <div className="space-y-4">
                      {data.reviews.map((r) => (
                        <article key={r.id} className="card flex flex-col gap-4 p-5 sm:flex-row">
                          <Link to={`/destinations/${r.destination.slug}#reviews`} className="block h-28 w-full shrink-0 overflow-hidden rounded-2xl sm:h-24 sm:w-36"><img src={r.destination.imageUrl} alt="" className="h-full w-full object-cover" /></Link>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div><Link to={`/destinations/${r.destination.slug}`} className="font-display text-base font-extrabold hover:text-emerald dark:hover:text-gold">{r.destination.name}</Link><div className="mt-1 flex items-center gap-2"><Stars value={r.rating} size={13} /><span className="text-[11px] text-charcoal/45 dark:text-ivory/45">{formatDate(r.createdAt)}</span></div></div>
                              {r.status !== 'approved' && <Badge tone="amber">{r.status === 'pending' ? 'Waiting for moderation' : 'Not published'}</Badge>}
                            </div>
                            <h3 className="mt-2 text-sm font-bold">{r.title}</h3>
                            <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-charcoal/65 dark:text-ivory/65">{r.body}</p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              <Link to={`/destinations/${r.destination.slug}#reviews`} className="btn-ghost btn-sm"><Pencil size={13} /> Edit on place page</Link>
                              <button onClick={() => removeReview(r)} className="btn-danger btn-sm"><Trash2 size={13} /> Delete</button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )
                )}
              </>
            )}
          </div>
        </div>
      </section>

      <EditProfileModal open={editOpen} onClose={() => setEditOpen(false)} user={user} onSaved={(u) => { setUser(u); refresh(); }} />
    </>
  );
}

function EditProfileModal({ open, onClose, user, onSaved }) {
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const fileRef = useRef(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!open) return;
    setName(user?.name || ''); setBio(user?.bio || ''); setAvatarUrl(user?.avatarUrl || '');
    setCurrentPassword(''); setNewPassword(''); setErrors({});
  }, [open, user]);

  const uploadAvatar = async (file) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { toast('Choose a JPEG, PNG or WebP image.', 'error'); return; }
    if (file.size > 5 * 1024 * 1024) { toast('Profile photos must be 5 MB or smaller.', 'error'); return; }
    setUploading(true);
    try { const fd = new FormData(); fd.append('file', file); const res = await api('/uploads', { method: 'POST', body: fd }); setAvatarUrl(res.image.url); toast('Photo uploaded. Save your profile to apply it.'); }
    catch (e) { toast(e.message || 'Photo upload failed.', 'error'); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ''; }
  };

  const submit = async (e) => {
    e.preventDefault(); setErrors({}); setSaving(true);
    try {
      const payload = { name, bio, avatarUrl };
      if (newPassword) { payload.currentPassword = currentPassword; payload.newPassword = newPassword; }
      const res = await api('/auth/profile', { method: 'PATCH', body: payload });
      toast(newPassword ? 'Profile and password updated.' : 'Profile updated.');
      onSaved(res.user); onClose();
    } catch (err) { setErrors(err.fields || {}); toast(err.message || 'Could not save your profile.', 'error'); }
    finally { setSaving(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit profile" size="md">
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-4 rounded-2xl bg-white p-4 dark:bg-white/5">
          {avatarUrl ? <img src={avatarUrl} alt="Profile preview" className="h-16 w-16 rounded-2xl object-cover" /> : <span className="grid h-16 w-16 place-items-center rounded-2xl bg-emerald/10 text-emerald dark:bg-gold/10 dark:text-gold"><UserRound size={24} /></span>}
          <div className="flex-1">
            <p className="text-sm font-bold">Profile photograph</p>
            <p className="text-[11px] text-charcoal/50 dark:text-ivory/50">JPEG, PNG or WebP. Max 5 MB.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-ghost btn-sm">{uploading ? <Spinner className="h-3.5 w-3.5" /> : <Camera size={13} />} {uploading ? 'Uploading…' : 'Upload photo'}</button>
              {avatarUrl && <button type="button" onClick={() => setAvatarUrl('')} className="btn-ghost btn-sm">Remove</button>}
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => uploadAvatar(e.target.files?.[0])} />
          </div>
        </div>
        <label className="block"><span className="label">Full name</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="input" />{errors.name && <span className="mt-1 block text-xs font-semibold text-red-600 dark:text-red-300">{errors.name}</span>}</label>
        <label className="block"><span className="label">Short bio <span className="normal-case tracking-normal opacity-60">(optional)</span></span><textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} maxLength={400} placeholder="A line about how you like to travel…" className="input resize-y" /></label>
        <div className="rounded-2xl border border-forest/8 p-4 dark:border-white/8">
          <p className="text-sm font-bold">Change password <span className="font-medium text-charcoal/45 dark:text-ivory/45">(optional)</span></p>
          <p className="mt-0.5 text-[11px] text-charcoal/50 dark:text-ivory/50">Leave both fields empty to keep your current password. Changing it signs out your other devices.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Current password" autoComplete="current-password" className="input" aria-label="Current password" />
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password" autoComplete="new-password" className="input" aria-label="New password" />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button type="submit" disabled={saving || uploading} className="btn-primary">{saving ? <Spinner className="h-4 w-4" /> : null} Save profile</button>
        </div>
      </form>
    </Modal>
  );
}
