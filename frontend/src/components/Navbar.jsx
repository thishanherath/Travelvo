import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronDown, Heart, LayoutDashboard, LogOut, MapPin, Menu, Moon, Search, Sun, User, X } from 'lucide-react';
import Logo from './Logo';
import { Avatar } from './ui';
import { useAuth, useTheme } from '../context/AppProviders';
import { api, cn } from '../lib/api';

const NAV = [
  { label: 'Home', to: '/' },
  { label: 'Explore Places', to: '/explore' },
  { label: 'Destinations', to: '/destinations' },
  { label: 'Interactive Map', to: '/map' },
  { label: 'Travel Planner', to: '/planner' },
  { label: 'Travel Stories', to: '/stories' }
];
const QUICK = [
  { name: 'Sigiriya', slug: 'sigiriya', note: 'Ancient rock fortress' },
  { name: 'Ella', slug: 'ella', note: 'Hill country trails' },
  { name: 'Galle Fort', slug: 'galle-fort', note: 'Colonial ramparts' },
  { name: 'Yala National Park', slug: 'yala', note: 'Leopard country' }
];

function SearchPanel({ open, onClose }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const inputRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    setQ(''); setResults([]);
    const t = setTimeout(() => inputRef.current?.focus(), 80);
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => { clearTimeout(t); document.removeEventListener('keydown', onKey); };
  }, [open, onClose]);
  useEffect(() => {
    if (!open || q.trim().length < 2) { setResults([]); return; }
    const ctrl = new AbortController();
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const data = await api(`/destinations?q=${encodeURIComponent(q.trim())}&limit=5`, { signal: ctrl.signal });
        setResults(data.items);
      } catch (e) { if (e.name !== 'AbortError') setResults([]); }
      finally { setLoading(false); }
    }, 220);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, open]);
  const submit = (e) => {
    e.preventDefault();
    const query = q.trim();
    onClose();
    navigate(query ? `/explore?q=${encodeURIComponent(query)}` : '/explore');
  };
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[1200]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-forest-deep/70 backdrop-blur-md" onClick={onClose} aria-hidden="true" />
          <motion.div initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -18, opacity: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="relative mx-auto mt-24 w-[calc(100%-2rem)] max-w-2xl rounded-[2rem] bg-ivory p-5 shadow-2xl sm:mt-32 sm:p-7 dark:bg-night-soft">
            <form onSubmit={submit} className="flex items-center gap-3 rounded-2xl border border-forest/12 bg-white px-5 py-3.5 shadow-sm dark:border-white/12 dark:bg-white/5">
              <Search size={20} className="shrink-0 text-emerald dark:text-gold" />
              <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Where do you want to explore?" aria-label="Search destinations" className="w-full bg-transparent text-base font-semibold outline-none placeholder:text-charcoal/35 dark:placeholder:text-white/35" />
              <button type="button" onClick={onClose} className="rounded-full p-1.5 text-charcoal/45 hover:bg-charcoal/5 dark:text-white/50" aria-label="Close search"><X size={18} /></button>
            </form>
            <div className="mt-5 min-h-[160px]">
              {q.trim().length >= 2 ? (
                loading ? <p className="px-2 py-6 text-sm text-charcoal/55 dark:text-ivory/55">Searching the island…</p>
                  : results.length ? (
                    <ul className="space-y-1">
                      {results.map((d) => (
                        <li key={d.id}>
                          <button onClick={() => { onClose(); navigate(`/destinations/${d.slug}`); }} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-forest/5 dark:hover:bg-white/5">
                            <img src={d.imageUrl} alt="" className="h-12 w-14 rounded-xl object-cover" />
                            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{d.name}</span><span className="block truncate text-xs text-charcoal/55 dark:text-ivory/55">{d.district.name} District · {d.category.name}</span></span>
                            <ArrowRight size={16} className="shrink-0 text-charcoal/35" />
                          </button>
                        </li>
                      ))}
                      <li><button onClick={submit} className="mt-1 w-full rounded-2xl px-3 py-2.5 text-left text-xs font-bold text-emerald hover:bg-forest/5 dark:text-gold">See all results for “{q.trim()}”</button></li>
                    </ul>
                  ) : <p className="px-2 py-6 text-sm text-charcoal/55 dark:text-ivory/55">No places match “{q.trim()}”. Try a district or category.</p>
              ) : (
                <>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-charcoal/45 dark:text-ivory/45">Travellers love these</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {QUICK.map((item) => (
                      <Link key={item.slug} to={`/destinations/${item.slug}`} onClick={onClose} className="flex items-center gap-3 rounded-2xl border border-forest/8 p-3 transition hover:border-forest/25 hover:bg-white dark:border-white/8 dark:hover:bg-white/5">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald/10 text-emerald dark:bg-gold/10 dark:text-gold"><MapPin size={16} /></span>
                        <span><span className="block text-sm font-bold">{item.name}</span><span className="block text-[11px] text-charcoal/50 dark:text-ivory/50">{item.note}</span></span>
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const profileRef = useRef(null);
  const isHome = location.pathname === '/';
  const light = isHome && !scrolled && !mobileOpen;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => { setMobileOpen(false); setProfileOpen(false); setSearchOpen(false); }, [location.pathname, location.search]);
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);
  useEffect(() => {
    const onDoc = (e) => { if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') { setProfileOpen(false); setMobileOpen(false); } };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, []);

  const handleLogout = async () => {
    await logout();
    setProfileOpen(false);
    navigate('/');
  };

  return (
    <>
      <header className={cn('fixed inset-x-0 top-0 z-[100] transition-all duration-500', scrolled || !isHome ? 'border-b border-forest/8 bg-ivory/88 shadow-[0_10px_40px_-24px_rgba(18,55,42,0.45)] backdrop-blur-xl dark:border-white/8 dark:bg-night/85' : 'bg-gradient-to-b from-forest-deep/55 to-transparent')}>
        <div className="page-x flex h-[74px] items-center justify-between gap-4">
          <Logo light={light} />
          <nav className="hidden items-center gap-1 xl:flex" aria-label="Main navigation">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => cn('relative rounded-full px-3.5 py-2 text-[13px] font-bold transition-colors', light ? 'text-white/80 hover:text-white' : 'text-charcoal/68 hover:text-forest dark:text-ivory/68 dark:hover:text-gold', isActive && (light ? 'text-white' : 'text-forest dark:text-gold'))}>
                {({ isActive }) => (
                  <>{item.label}{isActive && <span className={cn('absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full', light ? 'bg-gold-light' : 'bg-emerald dark:bg-gold')} />}</>
                )}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button onClick={() => setSearchOpen(true)} aria-label="Search destinations" className={cn('grid h-10 w-10 place-items-center rounded-full transition', light ? 'text-white hover:bg-white/15' : 'text-forest hover:bg-forest/6 dark:text-ivory dark:hover:bg-white/8')}><Search size={19} /></button>
            <button onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} className={cn('grid h-10 w-10 place-items-center rounded-full transition', light ? 'text-white hover:bg-white/15' : 'text-forest hover:bg-forest/6 dark:text-gold dark:hover:bg-white/8')}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            {user ? (
              <div className="relative ml-0.5 hidden sm:block" ref={profileRef}>
                <button onClick={() => setProfileOpen((o) => !o)} className={cn('flex items-center gap-2 rounded-full py-1.5 pr-2.5 pl-1.5 transition', light ? 'hover:bg-white/15' : 'hover:bg-forest/6 dark:hover:bg-white/8')} aria-expanded={profileOpen} aria-haspopup="menu">
                  <Avatar user={user} size={34} />
                  <span className={cn('max-w-[90px] truncate text-xs font-bold', light ? 'text-white' : 'text-forest dark:text-ivory')}>{user.name.split(' ')[0]}</span>
                  <ChevronDown size={14} className={cn('transition-transform', profileOpen && 'rotate-180', light ? 'text-white/75' : 'text-charcoal/50 dark:text-ivory/50')} />
                </button>
                <AnimatePresence>
                  {profileOpen && (
                    <motion.div initial={{ opacity: 0, y: 8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.97 }} transition={{ duration: 0.16 }} role="menu" className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-forest/10 bg-white p-2 shadow-2xl dark:border-white/10 dark:bg-night-soft">
                      <div className="border-b border-forest/8 px-3 py-2.5 dark:border-white/8">
                        <p className="truncate text-sm font-bold text-ink dark:text-ivory">{user.name}</p>
                        <p className="truncate text-[11px] text-charcoal/50 dark:text-ivory/50">{user.email}</p>
                      </div>
                      <div className="py-1 text-sm font-semibold text-charcoal dark:text-ivory">
                        <Link to="/profile" role="menuitem" className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 hover:bg-forest/5 dark:hover:bg-white/5"><User size={16} /> My Profile</Link>
                        <Link to="/profile?tab=wishlist" role="menuitem" className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 hover:bg-forest/5 dark:hover:bg-white/5"><Heart size={16} /> Saved Places</Link>
                        <Link to="/planner" role="menuitem" className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 hover:bg-forest/5 dark:hover:bg-white/5"><MapPin size={16} /> My Trips</Link>
                        {user.role === 'admin' && <Link to="/admin" role="menuitem" className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-emerald hover:bg-forest/5 dark:text-gold dark:hover:bg-white/5"><LayoutDashboard size={16} /> Admin Dashboard</Link>}
                        <button onClick={handleLogout} role="menuitem" className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-500/10"><LogOut size={16} /> Sign out</button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden items-center gap-1.5 sm:flex">
                <Link to="/login" className={cn('rounded-full px-4 py-2 text-[13px] font-bold transition', light ? 'text-white hover:bg-white/15' : 'text-forest hover:bg-forest/6 dark:text-ivory dark:hover:bg-white/8')}>Log in</Link>
                <Link to="/register" className={cn('btn btn-sm', light ? 'bg-white text-forest hover:bg-ivory' : 'bg-forest text-ivory hover:bg-emerald dark:bg-gold dark:text-forest dark:hover:bg-gold-light')}>Sign up</Link>
              </div>
            )}
            <button onClick={() => setMobileOpen((o) => !o)} aria-label={mobileOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileOpen} className={cn('relative grid h-10 w-10 place-items-center rounded-full transition xl:hidden', mobileOpen ? 'bg-white/10 text-white' : light ? 'text-white hover:bg-white/15' : 'text-forest hover:bg-forest/6 dark:text-ivory dark:hover:bg-white/8')}>
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="fixed inset-0 z-[95] flex flex-col overflow-y-auto bg-forest-deep text-ivory xl:hidden">
            <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-gold/12 blur-3xl" />
            <div className="pointer-events-none absolute bottom-0 -left-20 h-72 w-72 rounded-full bg-emerald/30 blur-3xl" />
            <div className="page-x relative flex flex-1 flex-col pt-[100px] pb-10">
              <nav className="flex flex-col" aria-label="Mobile navigation">
                {NAV.map((item, i) => (
                  <motion.div key={item.to} initial={{ opacity: 0, x: -22 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.06 + i * 0.05, duration: 0.35 }}>
                    <NavLink to={item.to} end={item.to === '/'} className={({ isActive }) => cn('group flex items-center justify-between border-b border-white/10 py-4 font-display text-[28px] font-bold tracking-tight transition', isActive ? 'text-gold-light' : 'text-white hover:text-gold-light')}>
                      {item.label}<ArrowRight size={20} className="text-white/25 transition group-hover:translate-x-1 group-hover:text-gold-light" />
                    </NavLink>
                  </motion.div>
                ))}
              </nav>
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="mt-8">
                {user ? (
                  <div className="space-y-3">
                    <Link to="/profile" className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4"><Avatar user={user} size={42} /><div><p className="font-bold">{user.name}</p><p className="text-xs text-white/55">View profile, wishlist and reviews</p></div></Link>
                    {user.role === 'admin' && <Link to="/admin" className="btn btn-gold w-full">Admin Dashboard</Link>}
                    <button onClick={async () => { await handleLogout(); setMobileOpen(false); }} className="btn btn-glass w-full"><LogOut size={16} /> Sign out</button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <Link to="/login" className="btn btn-glass">Log in</Link>
                    <Link to="/register" className="btn btn-gold">Sign up</Link>
                  </div>
                )}
                <p className="mt-8 text-center text-[11px] font-semibold tracking-[0.2em] text-white/35 uppercase">Discover Sri Lanka Beyond the Ordinary</p>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SearchPanel open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
