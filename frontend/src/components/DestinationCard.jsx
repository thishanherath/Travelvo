import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Heart, MapPin, Star } from 'lucide-react';
import { SmartImage } from './ui';
import { api, cn } from '../lib/api';
import { useAuth, useToast } from '../context/AppProviders';

export default function DestinationCard({ destination: d, variant = 'standard', className = '', onWishlistChange }) {
  const [saved, setSaved] = useState(!!d.isWishlisted);
  const [busy, setBusy] = useState(false);
  const { user, refresh } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => { setSaved(!!d.isWishlisted); }, [d.isWishlisted]);

  const toggleSave = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast('Sign in to save places to your wishlist.', 'info');
      navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    if (busy) return;
    setBusy(true);
    const next = !saved;
    setSaved(next);
    try {
      await api(`/wishlist/${d.id}`, { method: next ? 'POST' : 'DELETE' });
      toast(next ? `${d.name} saved to your wishlist.` : `${d.name} removed from your wishlist.`);
      refresh();
      onWishlistChange?.(d.id, next);
    } catch (err) {
      setSaved(!next);
      toast(err.message || 'Could not update your wishlist.', 'error');
    } finally { setBusy(false); }
  };

  const heart = (
    <button onClick={toggleSave} aria-label={saved ? `Remove ${d.name} from wishlist` : `Save ${d.name} to wishlist`} aria-pressed={saved} disabled={busy}
      className={cn('grid h-10 w-10 place-items-center rounded-full backdrop-blur-md transition-all duration-300 hover:scale-110', saved ? 'bg-gold text-forest shadow-lg' : 'bg-white/88 text-forest hover:bg-white')}>
      <Heart size={17} className={saved ? 'fill-forest' : ''} />
    </button>
  );

  if (variant === 'immersive') {
    return (
      <article className={cn('group relative isolate min-h-[360px] overflow-hidden rounded-[1.9rem] bg-forest shadow-soft transition-all duration-500 hover:-translate-y-1 hover:shadow-lift sm:min-h-[420px]', className)}>
        <Link to={`/destinations/${d.slug}`} className="absolute inset-0 z-0" aria-label={`Explore ${d.name}`}>
          <SmartImage src={d.imageUrl} alt={`${d.name}, ${d.district.name}`} className="absolute inset-0 h-full w-full" imgClassName="group-hover:scale-[1.08]" />
          <span className="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/35 to-forest-deep/5 transition-opacity duration-500 group-hover:from-forest-deep group-hover:via-forest-deep/45" />
        </Link>
        <div className="pointer-events-none relative z-10 flex h-full min-h-[inherit] flex-col justify-between p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[10px] font-bold tracking-wider text-white uppercase backdrop-blur-md ring-1 ring-white/20">{d.category.name}</span>
            <span className="pointer-events-auto">{heart}</span>
          </div>
          <div className="pointer-events-none">
            <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.16em] text-gold-light uppercase"><MapPin size={12} /> {d.district.name}, {d.province.name}</p>
            <h3 className="mt-2 font-display text-[26px] leading-[1.05] font-extrabold text-white sm:text-[32px]">{d.name}</h3>
            <p className="mt-2 line-clamp-2 max-w-md text-[13px] leading-relaxed text-white/72">{d.shortDescription}</p>
            <div className="mt-4 flex items-center justify-between gap-3">
              {d.reviewCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white"><Star size={13} className="fill-gold text-gold" /> {d.avgRating} <span className="font-medium text-white/55">({d.reviewCount} reviews)</span></span>
              ) : <span className="text-[11px] font-semibold text-white/55">New to Travelvo Sri Lanka</span>}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-forest transition-all duration-300 group-hover:bg-gold group-hover:pr-5">Explore <ArrowUpRight size={14} /></span>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={cn('group flex flex-col overflow-hidden rounded-[1.75rem] border border-forest/6 bg-white shadow-[0_18px_50px_-34px_rgba(18,55,42,0.4)] transition-all duration-500 hover:-translate-y-1.5 hover:shadow-lift dark:border-white/8 dark:bg-night-soft', className)}>
      <div className="relative aspect-[4/3] overflow-hidden">
        <Link to={`/destinations/${d.slug}`} className="block h-full w-full" aria-label={`Explore ${d.name}`}>
          <SmartImage src={d.imageUrl} alt={`${d.name}, ${d.district.name}`} className="h-full w-full" imgClassName="group-hover:scale-[1.09]" />
          <span className="absolute inset-0 bg-gradient-to-t from-forest-deep/55 via-transparent to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-90" />
        </Link>
        <div className="absolute top-4 left-4 right-4 flex items-start justify-between gap-2">
          <span className="rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-bold tracking-wider text-forest uppercase shadow-sm backdrop-blur-md">{d.category.name}</span>
          {heart}
        </div>
        <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold tracking-wide text-white">
          <span className="inline-flex items-center gap-1.5"><MapPin size={13} className="text-gold-light" /> {d.district.name}, {d.province.name}</span>
          {d.route && (
            <span className="rounded-full bg-forest-deep/80 px-2.5 py-1 text-[10px] font-bold text-gold-light backdrop-blur-md">
              ~{d.route.roadKm} km · {d.route.driveLabel}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-[21px] leading-tight font-extrabold tracking-tight"><Link to={`/destinations/${d.slug}`} className="transition-colors hover:text-emerald dark:hover:text-gold">{d.name}</Link></h3>
          <div className="mt-1 flex shrink-0 flex-wrap justify-end gap-1">
            {d.season && (
              <span className={cn('rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider', d.season.status === 'ideal' ? 'bg-emerald/12 text-emerald dark:bg-emerald/25 dark:text-emerald-200' : 'bg-amber-500/12 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200')}>
                {d.season.label}
              </span>
            )}
            {d.hiddenGem && <span className="rounded-full bg-emerald/10 px-2.5 py-1 text-[10px] font-bold text-emerald uppercase tracking-wider dark:bg-gold/10 dark:text-gold">Hidden gem</span>}
          </div>
        </div>
        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-charcoal/62 dark:text-ivory/60">{d.shortDescription}</p>
        <div className="mt-4 flex items-center justify-between border-t border-forest/7 pt-4 dark:border-white/8">
          {d.reviewCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold"><Star size={13} className="fill-gold text-gold" /> {d.avgRating} <span className="font-medium text-charcoal/45 dark:text-ivory/45">({d.reviewCount})</span></span>
          ) : <span className="text-[11px] font-semibold text-charcoal/45 dark:text-ivory/45">Be the first to review</span>}
          <Link to={`/destinations/${d.slug}`} className="inline-flex items-center gap-1 text-xs font-bold text-emerald transition-all hover:gap-2 dark:text-gold-light">Explore <ArrowUpRight size={14} /></Link>
        </div>
      </div>
    </article>
  );
}
