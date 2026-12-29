import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CalendarPlus, Check, Compass, Heart, MapPin, Navigation, Share2, ShieldAlert, Sparkles, Star } from 'lucide-react';
import InteractiveMap from '../components/InteractiveMap';
import DestinationCard from '../components/DestinationCard';
import ReviewsSection from '../components/destination/ReviewsSection';
import AddToTripModal from '../components/destination/AddToTripModal';
import { Gallery, InfoSidebar, NearbyList } from '../components/destination/DetailSections';
import { Badge, ErrorState, PageLoader, SmartImage, Spinner } from '../components/ui';
import { api, cn } from '../lib/api';
import { usePageMeta } from '../lib/seo';
import { useAuth, useToast } from '../context/AppProviders';

export default function DestinationDetail() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tripOpen, setTripOpen] = useState(false);
  const { user, refresh } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const d = data?.destination;

  usePageMeta(d ? `${d.name}, ${d.district?.name}` : 'Destination', d ? `${d.shortDescription} Explore ${d.name} in ${d.district?.name} District, Sri Lanka.` : 'Destination guide on LankaExplore.', d?.imageUrl);

  const load = useCallback(async (silent = false) => {
    if (!silent) { setLoading(true); setError(null); }
    try {
      const res = await api(`/destinations/${encodeURIComponent(slug)}`);
      setData(res); setSaved(!!res.destination.isWishlisted);
    } catch (e) { if (!silent) setError(e); }
    finally { if (!silent) setLoading(false); }
  }, [slug]);

  useEffect(() => { load(); }, [load]);
  // Refresh wishlist state when auth changes (e.g. after login in another tab).
  useEffect(() => { if (data) load(true).catch(() => {}); }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <div className="pt-24"><PageLoader label="Opening the guide…" /></div>;
  if (error || !d) {
    return (
      <div className="page-x pt-36 pb-24">
        <ErrorState title={error?.status === 404 ? 'We could not find that destination' : 'This guide could not be loaded'} message={error?.status === 404 ? 'It may have been renamed or removed. Explore all destinations to find your next place.' : (error?.message || 'Please try again.')} onRetry={() => load()} />
        <div className="mt-6 text-center"><Link to="/destinations" className="btn-primary"><ArrowLeft size={16} /> All destinations</Link></div>
      </div>
    );
  }

  const goLogin = () => navigate(`/login?next=${encodeURIComponent(location.pathname)}`);

  const toggleSave = async () => {
    if (!user) { toast('Sign in to save places to your wishlist.', 'info'); goLogin(); return; }
    if (busy) return;
    setBusy(true);
    const next = !saved; setSaved(next);
    try {
      await api(`/wishlist/${d.id}`, { method: next ? 'POST' : 'DELETE' });
      toast(next ? `${d.name} saved to your wishlist.` : `${d.name} removed from your wishlist.`);
      refresh();
    } catch (e) { setSaved(!next); toast(e.message || 'Could not update your wishlist.', 'error'); }
    finally { setBusy(false); }
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: `${d.name} — LankaExplore`, text: d.shortDescription, url });
      else { await navigator.clipboard.writeText(url); toast('Link copied. Share it with your travel crew.'); }
    } catch (e) { if (e.name !== 'AbortError') { try { await navigator.clipboard.writeText(url); toast('Link copied to your clipboard.'); } catch { toast('Could not copy the link.', 'error'); } } }
  };

  const directions = () => window.open(`https://www.openstreetmap.org/directions?to=${d.latitude}%2C${d.longitude}`, '_blank', 'noopener,noreferrer');

  return (
    <>
      {/* Hero */}
      <section className="relative isolate flex min-h-[82svh] flex-col justify-end overflow-hidden bg-forest-deep text-white">
        <img src={d.imageUrl} alt={`${d.name}, ${d.district.name} District, Sri Lanka`} fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-deep via-forest-deep/45 to-forest-deep/40" />
        <div className="page-x relative pt-32 pb-10 sm:pb-14">
          <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-white/65">
            <Link to="/" className="hover:text-white">Home</Link><span>/</span><Link to="/explore" className="hover:text-white">Explore</Link><span>/</span><span className="text-white">{d.name}</span>
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="gold">{d.category.name}</Badge>
            {d.hiddenGem && <Badge tone="light"><Sparkles size={11} /> Hidden gem</Badge>}
            {d.reviewCount > 0 && <Badge tone="light"><Star size={11} className="fill-gold text-gold" /> {d.avgRating} · {d.reviewCount} reviews</Badge>}
          </div>
          <h1 className="mt-4 max-w-4xl font-display text-[clamp(2.7rem,6.5vw,5.6rem)] leading-[0.95] font-extrabold tracking-[-0.05em]">{d.name}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-white/80"><MapPin size={15} className="text-gold-light" /> {d.district.name} District <span className="text-white/30">·</span> {d.province.name} Province</p>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-white/72 sm:text-base">{d.tagline}</p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <button onClick={toggleSave} disabled={busy} className={cn('btn px-6 py-3', saved ? 'bg-gold text-forest hover:bg-gold-light' : 'bg-white text-forest hover:bg-ivory')} aria-pressed={saved}>
              {busy ? <Spinner className="h-4 w-4" /> : <Heart size={17} className={saved ? 'fill-forest' : ''} />} {saved ? 'Saved to Wishlist' : 'Save to Wishlist'}
            </button>
            <button onClick={() => (user ? setTripOpen(true) : (toast('Sign in to start planning a trip.', 'info'), goLogin()))} className="btn-gold px-6 py-3"><CalendarPlus size={17} /> Add to My Trip</button>
            <button onClick={share} className="btn-glass px-5 py-3"><Share2 size={16} /> Share</button>
            <button onClick={directions} className="btn-glass px-5 py-3"><Navigation size={16} /> Get Directions</button>
          </div>
        </div>
      </section>

      <div className="page-x grid gap-12 py-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-14">
        <div className="min-w-0 space-y-14 sm:space-y-16">
          {/* Intro + description */}
          <section>
            <p className="font-display text-[21px] leading-[1.5] font-semibold tracking-[-0.015em] text-charcoal sm:text-[25px] dark:text-ivory">{d.shortDescription}</p>
            <div className="mt-6 space-y-4 text-[15px] leading-[1.9] text-charcoal/72 dark:text-ivory/70">
              {d.description.split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {d.experiences.map((e) => <Link key={e} to={`/explore?experience=${encodeURIComponent(e)}`} className="chip">{e}</Link>)}
            </div>
          </section>

          {(d.history || d.culture) && (
            <section>
              <p className="eyebrow">The story behind the place</p>
              <h2 className="mt-3 font-display text-[clamp(1.8rem,3.2vw,2.6rem)] leading-tight font-extrabold tracking-[-0.035em]">History & cultural meaning</h2>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                {d.history && <div className="rounded-[1.6rem] border border-forest/8 bg-white p-6 dark:border-white/8 dark:bg-night-soft"><span className="mb-3 inline-block h-1 w-9 rounded-full bg-gold" /><h3 className="font-display text-lg font-extrabold">Historical background</h3><p className="mt-2.5 text-sm leading-[1.85] text-charcoal/68 dark:text-ivory/68">{d.history}</p></div>}
                {d.culture && <div className="rounded-[1.6rem] border border-forest/8 bg-sand/60 p-6 dark:border-white/8 dark:bg-white/[0.035]"><span className="mb-3 inline-block h-1 w-9 rounded-full bg-emerald dark:bg-gold" /><h3 className="font-display text-lg font-extrabold">Cultural significance</h3><p className="mt-2.5 text-sm leading-[1.85] text-charcoal/68 dark:text-ivory/68">{d.culture}</p></div>}
              </div>
            </section>
          )}

          {d.attractions.length > 0 && (
            <section>
              <p className="eyebrow">What you will see</p>
              <h2 className="mt-3 font-display text-[clamp(1.8rem,3.2vw,2.6rem)] leading-tight font-extrabold tracking-[-0.035em]">Main attractions</h2>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {d.attractions.map((a, i) => (
                  <div key={a} className="flex items-start gap-3.5 rounded-2xl border border-forest/7 bg-white p-4 dark:border-white/8 dark:bg-night-soft">
                    <span className="font-display text-2xl leading-none font-extrabold text-gold">{String(i + 1).padStart(2, '0')}</span>
                    <p className="pt-0.5 text-sm leading-snug font-semibold">{a}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {d.thingsToDo.length > 0 && (
            <section>
              <p className="eyebrow">Make the most of it</p>
              <h2 className="mt-3 font-display text-[clamp(1.8rem,3.2vw,2.6rem)] leading-tight font-extrabold tracking-[-0.035em]">Things to do</h2>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {d.thingsToDo.map((t) => (
                  <li key={t} className="flex items-start gap-3 rounded-2xl bg-emerald/[0.055] p-4 text-sm leading-relaxed font-medium dark:bg-gold/[0.055]">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald text-white dark:bg-gold dark:text-forest"><Check size={12} strokeWidth={3} /></span>{t}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Gallery images={d.gallery} name={d.name} />

          {(d.travelTips.length > 0 || d.safetyInfo) && (
            <section>
              <p className="eyebrow">Before you go</p>
              <h2 className="mt-3 font-display text-[clamp(1.8rem,3.2vw,2.6rem)] leading-tight font-extrabold tracking-[-0.035em]">Travel tips & safety</h2>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                {d.travelTips.length > 0 && (
                  <div className="rounded-[1.6rem] border border-forest/8 bg-white p-6 dark:border-white/8 dark:bg-night-soft">
                    <h3 className="flex items-center gap-2 font-display text-lg font-extrabold"><Compass size={18} className="text-emerald dark:text-gold" /> Good to know</h3>
                    <ul className="mt-4 space-y-3">{d.travelTips.map((t) => <li key={t} className="flex gap-2.5 text-sm leading-relaxed text-charcoal/68 dark:text-ivory/68"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald dark:bg-gold" />{t}</li>)}</ul>
                  </div>
                )}
                {d.safetyInfo && (
                  <div className="rounded-[1.6rem] border border-amber-200/70 bg-amber-50/60 p-6 dark:border-amber-500/20 dark:bg-amber-500/[0.06]">
                    <h3 className="flex items-center gap-2 font-display text-lg font-extrabold"><ShieldAlert size={18} className="text-amber-700 dark:text-amber-300" /> Stay safe</h3>
                    <p className="mt-3 text-sm leading-[1.85] text-charcoal/72 dark:text-amber-50/70">{d.safetyInfo}</p>
                    <p className="mt-4 text-[11px] leading-relaxed text-charcoal/50 dark:text-amber-50/45">General guidance only. Conditions change with weather and seasons — follow local advice and official notices.</p>
                  </div>
                )}
              </div>
            </section>
          )}

          <section>
            <p className="eyebrow">Find your way</p>
            <h2 className="mt-3 font-display text-[clamp(1.8rem,3.2vw,2.6rem)] leading-tight font-extrabold tracking-[-0.035em]">Where you will find it</h2>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-charcoal/60 dark:text-ivory/60"><MapPin size={15} className="text-emerald dark:text-gold" /> {d.name}, {d.district.name} District, {d.province.name} Province · {Number(d.latitude).toFixed(5)}, {Number(d.longitude).toFixed(5)}</p>
            <div className="mt-5"><InteractiveMap destinations={[d]} heightClass="h-[340px] sm:h-[400px]" scrollZoom={false} /></div>
          </section>

          <ReviewsSection destination={d} reviews={data.reviews} ownReview={data.ownReview} user={user} onRefresh={() => load(true)} />

          <NearbyList items={data.nearby} />
        </div>

        <InfoSidebar destination={d} />
      </div>

      {data.related.length > 0 && (
        <section className="bg-sand/60 py-16 sm:py-20 dark:bg-white/[0.025]">
          <div className="page-x">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div><p className="eyebrow">More like this</p><h2 className="mt-3 font-display text-[clamp(1.8rem,3.4vw,2.8rem)] leading-tight font-extrabold tracking-[-0.035em]">You might also love</h2></div>
              <Link to={`/explore?category=${d.category.slug}`} className="link-underline">More {d.category.name} <ArrowRight size={15} /></Link>
            </div>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {data.related.map((r) => <DestinationCard key={r.id} destination={r} />)}
            </div>
          </div>
        </section>
      )}

      <AddToTripModal open={tripOpen} onClose={() => setTripOpen(false)} destination={d} />
    </>
  );
}
