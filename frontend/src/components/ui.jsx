import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ChevronLeft, ChevronRight, ImageOff, Loader2, RefreshCw, Star, X } from 'lucide-react';
import { cn } from '../lib/api';

export function SmartImage({ src, alt, className = '', imgClassName = '', eager = false, ...rest }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const finalSrc = failed || !src ? '/images/hero.webp' : src;
  return (
    <span className={cn('relative block overflow-hidden bg-mist dark:bg-white/5', className)}>
      {!loaded && <span className="absolute inset-0 animate-pulse bg-gradient-to-br from-mist to-sand dark:from-white/10 dark:to-white/5" aria-hidden="true" />}
      <img
        src={finalSrc}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={eager ? 'high' : 'auto'}
        onLoad={() => setLoaded(true)}
        onError={() => { if (!failed) { setFailed(true); setLoaded(false); } }}
        className={cn('h-full w-full object-cover transition-all duration-700', loaded ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.03]', imgClassName)}
        {...rest}
      />
    </span>
  );
}

export function Stars({ value = 0, size = 14, onChange, className = '', label = true }) {
  const rounded = Math.round(Number(value) || 0);
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} role={onChange ? 'radiogroup' : undefined} aria-label={label ? `Rating: ${Number(value || 0).toFixed(1)} out of 5` : undefined}>
      {[1, 2, 3, 4, 5].map((n) => (
        onChange ? (
          <button key={n} type="button" role="radio" aria-checked={rounded === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => onChange(n)} className="rounded p-0.5 transition-transform hover:scale-125">
            <Star size={size} className={n <= rounded ? 'fill-gold text-gold' : 'text-charcoal/25 dark:text-white/25'} />
          </button>
        ) : (
          <Star key={n} size={size} aria-hidden="true" className={n <= rounded ? 'fill-gold text-gold' : 'text-charcoal/20 dark:text-white/20'} />
        )
      ))}
    </span>
  );
}

export function RatingBadge({ value, count, className = '' }) {
  if (!count) return <span className={cn('text-xs font-semibold text-charcoal/50 dark:text-ivory/50', className)}>No reviews yet</span>;
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-bold', className)}>
      <Star size={13} className="fill-gold text-gold" aria-hidden="true" />
      {Number(value).toFixed(1)} <span className="font-medium opacity-55">({count})</span>
    </span>
  );
}

export function Badge({ children, tone = 'light', className = '' }) {
  const tones = {
    light: 'bg-white/90 text-forest backdrop-blur',
    dark: 'bg-forest/90 text-ivory backdrop-blur',
    gold: 'bg-gold text-forest',
    outline: 'border border-forest/15 text-forest dark:border-white/15 dark:text-ivory',
    green: 'bg-emerald/10 text-emerald dark:bg-emerald/25 dark:text-emerald-200',
    red: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300',
    amber: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200'
  };
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold tracking-wide', tones[tone] || tones.light, className)}>{children}</span>;
}

export function Spinner({ className = 'h-5 w-5' }) {
  return <Loader2 className={cn('animate-spin', className)} aria-hidden="true" />;
}

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3 text-charcoal/60 dark:text-ivory/60" role="status">
      <Spinner className="h-7 w-7 text-emerald dark:text-gold" />
      <span className="text-sm font-semibold">{label}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon = ImageOff, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-4xl border border-dashed border-forest/15 bg-white/60 px-6 py-16 text-center dark:border-white/12 dark:bg-white/[0.03]">
      <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-emerald/10 text-emerald dark:bg-gold/10 dark:text-gold"><Icon size={24} /></span>
      <h3 className="font-display text-xl font-bold">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm leading-relaxed text-charcoal/60 dark:text-ivory/60">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'We could not load this', message = 'Please check your connection and try again.', onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-4xl border border-red-200/70 bg-red-50/60 px-6 py-14 text-center dark:border-red-500/20 dark:bg-red-500/5" role="alert">
      <span className="mb-4 grid h-13 w-13 place-items-center rounded-2xl bg-red-100 p-3 text-red-700 dark:bg-red-500/15 dark:text-red-300"><AlertCircle size={24} /></span>
      <h3 className="font-display text-xl font-bold">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-charcoal/65 dark:text-ivory/65">{message}</p>
      {onRetry && <button onClick={onRetry} className="btn-primary btn-sm mt-5"><RefreshCw size={14} /> Try again</button>}
    </div>
  );
}

export function SkeletonCard({ tall = false }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-forest/5 bg-white dark:border-white/5 dark:bg-night-soft">
      <div className={cn('skeleton w-full', tall ? 'aspect-[4/5]' : 'aspect-[4/3]')} />
      <div className="space-y-3 p-5">
        <div className="skeleton h-3 w-24 rounded-full" />
        <div className="skeleton h-5 w-3/4 rounded-full" />
        <div className="skeleton h-3 w-full rounded-full" />
        <div className="skeleton h-3 w-2/3 rounded-full" />
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, size = 'md', hideClose = false }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);
  const sizes = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' };
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[1500] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-forest-deep/65 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
          <motion.div role="dialog" aria-modal="true" aria-label={title || 'Dialog'} initial={{ y: 40, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 30, opacity: 0, scale: 0.98 }} transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className={cn('relative max-h-[92svh] w-full overflow-y-auto rounded-t-[2rem] bg-ivory p-6 shadow-2xl sm:rounded-[2rem] sm:p-7 dark:bg-night-soft', sizes[size])}>
            {(title || !hideClose) && (
              <div className="mb-5 flex items-start justify-between gap-4">
                {title ? <h2 className="font-display text-2xl font-extrabold">{title}</h2> : <span />}
                {!hideClose && <button onClick={onClose} aria-label="Close dialog" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-forest/5 text-forest transition hover:bg-forest/10 dark:bg-white/8 dark:text-ivory"><X size={18} /></button>}
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  const nums = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }
  return (
    <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
      <button onClick={() => onChange(page - 1)} disabled={page <= 1} className="grid h-10 w-10 place-items-center rounded-full border border-forest/12 bg-white text-forest transition hover:border-forest/30 disabled:opacity-35 dark:border-white/10 dark:bg-white/5 dark:text-ivory" aria-label="Previous page"><ChevronLeft size={18} /></button>
      {nums.map((n, i) => n === '…' ? (
        <span key={`gap-${i}`} className="px-1.5 text-charcoal/40 dark:text-ivory/40">…</span>
      ) : (
        <button key={n} onClick={() => onChange(n)} aria-current={n === page ? 'page' : undefined} className={cn('h-10 min-w-10 rounded-full px-3 text-sm font-bold transition', n === page ? 'bg-forest text-ivory dark:bg-gold dark:text-forest' : 'border border-forest/12 bg-white text-forest hover:border-forest/30 dark:border-white/10 dark:bg-white/5 dark:text-ivory')}>{n}</button>
      ))}
      <button onClick={() => onChange(page + 1)} disabled={page >= pages} className="grid h-10 w-10 place-items-center rounded-full border border-forest/12 bg-white text-forest transition hover:border-forest/30 disabled:opacity-35 dark:border-white/10 dark:bg-white/5 dark:text-ivory" aria-label="Next page"><ChevronRight size={18} /></button>
    </nav>
  );
}

export function Avatar({ user, size = 40, className = '' }) {
  const name = user?.name || 'Traveller';
  const initials = name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  if (user?.avatarUrl) {
    return <img src={user.avatarUrl} alt={`${name} profile photo`} className={cn('rounded-full object-cover ring-2 ring-white/60 dark:ring-white/15', className)} style={{ width: size, height: size }} loading="lazy" />;
  }
  return (
    <span className={cn('grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-emerald to-forest font-display text-xs font-extrabold text-gold-light ring-2 ring-white/60 dark:from-gold dark:to-gold-light dark:text-forest dark:ring-white/10', className)} style={{ width: size, height: size, fontSize: Math.max(10, size * 0.34) }} aria-hidden="true">
      {initials || 'T'}
    </span>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300', checked ? 'bg-emerald dark:bg-gold' : 'bg-charcoal/20 dark:bg-white/20')}>
      <span className={cn('absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 dark:bg-forest', checked && 'translate-x-5')} />
    </button>
  );
}
