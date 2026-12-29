import { Link } from 'react-router-dom';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export function AdminHead({ eyebrow = 'Admin', title, description, action }) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="text-[11px] font-bold tracking-[0.2em] text-emerald uppercase dark:text-gold">{eyebrow}</p>
        <h1 className="mt-2 font-display text-[clamp(1.9rem,3.6vw,2.7rem)] leading-tight font-extrabold tracking-[-0.035em]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-charcoal/55 dark:text-ivory/55">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function AdminError({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-red-200 bg-red-50/70 px-6 py-10 text-center dark:border-red-500/20 dark:bg-red-500/5" role="alert">
      <AlertTriangle size={24} className="text-red-600 dark:text-red-300" />
      <p className="mt-3 text-sm font-bold">Something could not be loaded</p>
      <p className="mt-1 max-w-md text-xs text-charcoal/60 dark:text-ivory/60">{message}</p>
      {onRetry && <button onClick={onRetry} className="btn-primary btn-sm mt-4"><RefreshCw size={14} /> Try again</button>}
    </div>
  );
}

export function AdminEmpty({ title, description, action }) {
  return (
    <div className="rounded-3xl border border-dashed border-forest/15 bg-white/70 px-6 py-12 text-center dark:border-white/12 dark:bg-white/[0.03]">
      <p className="font-display text-lg font-extrabold">{title}</p>
      {description && <p className="mx-auto mt-1.5 max-w-md text-sm text-charcoal/55 dark:text-ivory/55">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function AdminTableWrap({ children, className = '' }) {
  return <div className={`overflow-x-auto rounded-3xl border border-forest/8 bg-white shadow-[0_18px_50px_-38px_rgba(18,55,42,0.4)] dark:border-white/8 dark:bg-night-soft ${className}`}>{children}</div>;
}

export function StatusPill({ status }) {
  const map = { approved: 'bg-emerald/10 text-emerald dark:bg-emerald/20 dark:text-emerald-200', pending: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200', rejected: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300', active: 'bg-emerald/10 text-emerald dark:bg-emerald/20 dark:text-emerald-200', suspended: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300' };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide uppercase ${map[status] || 'bg-forest/8 text-charcoal/60'}`}>{status}</span>;
}

export function BackToAdmin() {
  return <Link to="/admin" className="text-xs font-bold text-charcoal/50 hover:text-emerald dark:text-ivory/50 dark:hover:text-gold">← Back to overview</Link>;
}
