import { Link } from 'react-router-dom';

export default function Logo({ light = false, compact = false, className = '' }) {
  return (
    <Link to="/" aria-label="Travelvo Sri Lanka home" className={`group inline-flex items-center gap-2.5 ${className}`}>
      <span className="relative grid h-10 w-10 place-items-center overflow-hidden rounded-[14px] bg-forest shadow-lg ring-1 ring-white/15 transition-transform duration-500 group-hover:-rotate-6 dark:bg-gold">
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <path d="M20 5c5.5 5 8 9.7 8 14.5A8 8 0 0 1 12 19.5C12 14.7 14.5 10 20 5Z" fill={light ? '#E2C893' : '#C7A76C'} className="dark:fill-forest" />
          <path d="M20 15v19M20 23c-3.4-.7-5.5-2.8-6.2-6.2 3.5.7 5.5 2.8 6.2 6.2Zm0 5c3.4-.7 5.5-2.8 6.2-6.2-3.5.7-5.5 2.8-6.2 6.2Z" stroke={light ? '#12372A' : '#12372A'} strokeWidth="1.7" strokeLinecap="round" fill="none" className="dark:stroke-forest" />
        </svg>
      </span>
      {!compact && (
        <span className={`font-display text-[21px] font-extrabold tracking-[-0.04em] ${light ? 'text-white' : 'text-forest dark:text-ivory'}`}>
          Travelvo <span className={light ? 'text-gold-light' : 'text-emerald dark:text-gold'} style={{ fontWeight: 500 }}>Sri Lanka</span>
        </span>
      )}
    </Link>
  );
}
