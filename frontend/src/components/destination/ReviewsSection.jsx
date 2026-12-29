import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Camera, MessageSquarePlus, Pencil, Quote, Trash2, X } from 'lucide-react';
import { Avatar, Badge, Spinner, Stars } from '../ui';
import { api, cn, formatDate } from '../../lib/api';
import { useToast } from '../../context/AppProviders';

export default function ReviewsSection({ destination, reviews = [], ownReview = null, user, onRefresh }) {
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [images, setImages] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  const location = useLocation();
  const { toast } = useToast();
  const nextUrl = encodeURIComponent(location.pathname);

  const showForm = !!user && (!ownReview || editing);

  useEffect(() => {
    if (editing && ownReview) {
      setRating(ownReview.rating); setTitle(ownReview.title); setBody(ownReview.body); setImages(ownReview.images || []);
    }
    if (editing && !ownReview) { setRating(0); setTitle(''); setBody(''); setImages([]); }
    setErrors({});
  }, [editing, ownReview]);

  const resetForm = () => { setRating(0); setTitle(''); setBody(''); setImages([]); setErrors({}); };

  const uploadFiles = async (fileList) => {
    const files = [...fileList].slice(0, 3 - images.length);
    if (!files.length) return;
    setUploading(true);
    const added = [];
    for (const file of files) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { toast(`${file.name} is not a JPEG, PNG or WebP image.`, 'error'); continue; }
      if (file.size > 5 * 1024 * 1024) { toast(`${file.name} is larger than 5 MB.`, 'error'); continue; }
      try {
        const fd = new FormData(); fd.append('file', file);
        const res = await api('/uploads', { method: 'POST', body: fd });
        added.push(res.image.url);
      } catch (err) { toast(err.message || 'Photo upload failed.', 'error'); }
    }
    setImages((prev) => [...prev, ...added].slice(0, 3));
    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';
  };

  const submit = async (e) => {
    e.preventDefault();
    setErrors({});
    setSaving(true);
    try {
      if (editing && ownReview) {
        await api(`/reviews/${ownReview.id}`, { method: 'PATCH', body: { rating, title, body, images } });
        toast('Your review was updated.');
      } else {
        await api(`/destinations/${destination.id}/reviews`, { method: 'POST', body: { rating, title, body, images } });
        toast('Thank you — your review is now live.');
      }
      setEditing(false); resetForm(); await onRefresh?.();
    } catch (err) {
      setErrors(err.fields || {});
      toast(err.message || 'Could not save your review.', 'error');
    } finally { setSaving(false); }
  };

  const remove = async (review) => {
    if (!window.confirm('Delete this review? This cannot be undone.')) return;
    try {
      await api(`/reviews/${review.id}`, { method: 'DELETE' });
      toast('Review deleted.');
      if (ownReview?.id === review.id) setEditing(false);
      await onRefresh?.();
    } catch (err) { toast(err.message || 'Could not delete the review.', 'error'); }
  };

  const others = reviews.filter((r) => r.id !== ownReview?.id);
  const avg = destination.avgRating || 0;

  return (
    <section id="reviews" className="scroll-mt-28">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">Traveller stories</p>
          <h2 className="mt-3 font-display text-[clamp(1.8rem,3.2vw,2.6rem)] leading-tight font-extrabold tracking-[-0.035em]">Reviews & experiences</h2>
        </div>
        {destination.reviewCount > 0 && (
          <div className="flex items-center gap-4 rounded-3xl border border-forest/8 bg-white px-5 py-3.5 dark:border-white/8 dark:bg-night-soft">
            <span className="font-display text-4xl leading-none font-extrabold">{Number(avg).toFixed(1)}</span>
            <span><Stars value={avg} size={15} /><span className="mt-1 block text-[11px] font-semibold text-charcoal/50 dark:text-ivory/50">{destination.reviewCount} traveller {destination.reviewCount === 1 ? 'review' : 'reviews'}</span></span>
          </div>
        )}
      </div>

      {!user && (
        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-3xl border border-forest/8 bg-sand/60 p-5 sm:flex-row sm:items-center dark:border-white/8 dark:bg-white/[0.03]">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald/10 text-emerald dark:bg-gold/10 dark:text-gold"><MessageSquarePlus size={20} /></span>
            <div><p className="text-sm font-bold">Been here? Share your experience.</p><p className="mt-0.5 text-xs text-charcoal/55 dark:text-ivory/55">Sign in to rate {destination.name}, add photos and help other travellers.</p></div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link to={`/login?next=${nextUrl}`} className="btn-ghost btn-sm">Log in</Link>
            <Link to={`/register?next=${nextUrl}`} className="btn-primary btn-sm">Create account</Link>
          </div>
        </div>
      )}

      {ownReview && !editing && (
        <div className="mt-6 rounded-3xl border border-emerald/20 bg-emerald/[0.04] p-5 dark:border-gold/20 dark:bg-gold/[0.04]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-emerald dark:text-gold"><Quote size={14} /> Your review</span>
            <div className="flex items-center gap-2">
              {ownReview.status !== 'approved' && <Badge tone="amber">{ownReview.status === 'pending' ? 'Waiting for moderation' : 'Not published'}</Badge>}
              <button onClick={() => setEditing(true)} className="btn-ghost btn-sm"><Pencil size={13} /> Edit</button>
              <button onClick={() => remove(ownReview)} className="btn-danger btn-sm"><Trash2 size={13} /> Delete</button>
            </div>
          </div>
          <Stars value={ownReview.rating} size={15} />
          <h3 className="mt-2 font-display text-lg font-bold">{ownReview.title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-charcoal/70 dark:text-ivory/70">{ownReview.body}</p>
          {ownReview.images?.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{ownReview.images.map((src) => <img key={src} src={src} alt="Review photo" className="h-20 w-24 rounded-xl object-cover" loading="lazy" />)}</div>}
          {ownReview.status !== 'approved' && <p className="mt-3 text-xs text-charcoal/55 dark:text-ivory/55">Only you can see this until a moderator approves it.</p>}
        </div>
      )}

      {showForm && (
        <form onSubmit={submit} className="card mt-6 p-5 sm:p-6">
          <h3 className="font-display text-xl font-extrabold">{editing ? 'Edit your review' : `Share your experience at ${destination.name}`}</h3>
          <p className="mt-1 text-xs text-charcoal/55 dark:text-ivory/55">Honest, helpful details work best. One review per destination.</p>
          <div className="mt-5 grid gap-4">
            <div>
              <span className="label">Your rating</span>
              <Stars value={rating} size={26} onChange={setRating} />
              {errors.rating && <p className="mt-1 text-xs font-semibold text-red-600 dark:text-red-300">{errors.rating}</p>}
            </div>
            <label className="block"><span className="label">Title</span><input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder="Sum up your visit in a few words" className="input" aria-invalid={!!errors.title} />{errors.title && <p className="mt-1 text-xs font-semibold text-red-600 dark:text-red-300">{errors.title}</p>}</label>
            <label className="block"><span className="label">Your experience</span><textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={2000} placeholder="What did you love? Any tips for others?" className="input resize-y" aria-invalid={!!errors.body} />{errors.body && <p className="mt-1 text-xs font-semibold text-red-600 dark:text-red-300">{errors.body}</p>}</label>
            <div>
              <span className="label">Travel photos <span className="normal-case tracking-normal opacity-60">(optional, up to 3)</span></span>
              <div className="flex flex-wrap items-center gap-2.5">
                {images.map((src) => (
                  <span key={src} className="relative"><img src={src} alt="Review upload preview" className="h-20 w-24 rounded-xl object-cover" /><button type="button" onClick={() => setImages((p) => p.filter((x) => x !== src))} aria-label="Remove photo" className="absolute -top-1.5 -right-1.5 grid h-6 w-6 place-items-center rounded-full bg-charcoal text-white"><X size={12} /></button></span>
                ))}
                {images.length < 3 && (
                  <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className="grid h-20 w-24 place-items-center rounded-xl border border-dashed border-forest/20 text-charcoal/50 transition hover:border-emerald hover:text-emerald disabled:opacity-50 dark:border-white/15 dark:text-ivory/50">
                    {uploading ? <Spinner className="h-5 w-5" /> : <span className="flex flex-col items-center gap-1 text-[10px] font-bold"><Camera size={18} /> Add photo</span>}
                  </button>
                )}
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => uploadFiles(e.target.files)} />
              </div>
              <p className="mt-1.5 text-[10px] text-charcoal/45 dark:text-ivory/45">JPEG, PNG or WebP. Max 5 MB each.</p>
              {errors.images && <p className="mt-1 text-xs font-semibold text-red-600 dark:text-red-300">{errors.images}</p>}
            </div>
          </div>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            {(editing || ownReview) && <button type="button" onClick={() => { setEditing(false); resetForm(); }} className="btn-ghost">Cancel</button>}
            <button type="submit" disabled={saving || uploading} className="btn-primary">{saving ? <Spinner className="h-4 w-4" /> : null}{editing ? 'Save changes' : 'Publish review'}</button>
          </div>
        </form>
      )}

      <div className="mt-8">
        {others.length === 0 && !ownReview ? (
          <div className="rounded-3xl border border-dashed border-forest/15 px-6 py-10 text-center dark:border-white/12">
            <p className="font-display text-lg font-bold">No traveller reviews yet</p>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-charcoal/55 dark:text-ivory/55">Be the first to share what {destination.name} was like. Real experiences from real members only — we never invent reviews.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {others.map((r) => (
              <article key={r.id} className="rounded-3xl border border-forest/7 bg-white p-5 dark:border-white/8 dark:bg-night-soft">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar user={r.user} size={40} />
                    <div><p className="text-sm font-bold">{r.user?.name || 'Traveller'}</p><p className="text-[11px] text-charcoal/45 dark:text-ivory/45">LankaExplore member · {formatDate(r.createdAt)}</p></div>
                  </div>
                  <Stars value={r.rating} size={14} className="shrink-0" />
                </div>
                <h3 className="mt-4 font-display text-lg leading-snug font-bold">{r.title}</h3>
                <p className="mt-1.5 text-sm leading-[1.75] whitespace-pre-line text-charcoal/70 dark:text-ivory/70">{r.body}</p>
                {r.images?.length > 0 && <div className="mt-4 flex flex-wrap gap-2.5">{r.images.map((src) => <a key={src} href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl"><img src={src} alt={`Photo from ${r.user?.name}'s review`} className="h-24 w-32 object-cover transition duration-500 hover:scale-105" loading="lazy" /></a>)}</div>}
                {user && (user.id === r.userId || user.role === 'admin') && (
                  <div className="mt-4 flex gap-2"><button onClick={() => remove(r)} className="btn-danger btn-sm"><Trash2 size={13} /> Delete</button></div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
