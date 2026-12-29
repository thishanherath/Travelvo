import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { ExternalLink, FolderTree, LayoutDashboard, LogOut, MapPin, MessageSquare, Newspaper, Users } from 'lucide-react';
import Logo from '../../components/Logo';
import { Avatar } from '../../components/ui';
import { useAuth, useToast } from '../../context/AppProviders';
import { cn } from '../../lib/api';

const LINKS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/destinations', label: 'Destinations', icon: MapPin },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
  { to: '/admin/articles', label: 'Travel articles', icon: Newspaper },
  { to: '/admin/taxonomy', label: 'Categories & places', icon: FolderTree },
  { to: '/admin/users', label: 'Users', icon: Users }
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const signOut = async () => { await logout(); toast('Signed out.'); navigate('/'); };
  return (
    <div className="min-h-screen bg-[#f2f4f0] text-charcoal dark:bg-night dark:text-ivory">
      <div className="lg:flex">
        <aside className="hidden h-screen w-[256px] shrink-0 flex-col bg-forest-deep text-white lg:sticky lg:top-0 lg:flex">
          <div className="px-6 pt-6 pb-5"><Logo light /></div>
          <p className="px-6 pb-4 text-[10px] font-bold tracking-[0.22em] text-gold-light/70 uppercase">Admin workspace</p>
          <nav className="flex-1 space-y-1 px-3" aria-label="Admin navigation">
            {LINKS.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('flex items-center gap-3 rounded-2xl px-3.5 py-3 text-[13px] font-bold transition', isActive ? 'bg-gold text-forest shadow-lg' : 'text-white/65 hover:bg-white/8 hover:text-white')}>
                <Icon size={17} /> {label}
              </NavLink>
            ))}
          </nav>
          <div className="m-3 rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center gap-3"><Avatar user={user} size={36} /><div className="min-w-0"><p className="truncate text-sm font-bold text-white">{user?.name}</p><p className="truncate text-[11px] text-white/45">{user?.email}</p></div></div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link to="/" className="flex items-center justify-center gap-1.5 rounded-xl bg-white/8 px-2 py-2 text-[11px] font-bold text-white/80 transition hover:bg-white/15"><ExternalLink size={13} /> View site</Link>
              <button onClick={signOut} className="flex items-center justify-center gap-1.5 rounded-xl bg-white/8 px-2 py-2 text-[11px] font-bold text-white/80 transition hover:bg-red-500/30 hover:text-white"><LogOut size={13} /> Sign out</button>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-40 border-b border-forest/8 bg-[#f2f4f0]/90 backdrop-blur-xl lg:hidden dark:border-white/8 dark:bg-night/90">
            <div className="flex items-center justify-between px-4 py-3">
              <Logo />
              <div className="flex items-center gap-2">
                <Link to="/" className="grid h-9 w-9 place-items-center rounded-full bg-forest/5 text-forest dark:bg-white/8 dark:text-ivory" aria-label="View site"><ExternalLink size={16} /></Link>
                <button onClick={signOut} className="grid h-9 w-9 place-items-center rounded-full bg-forest/5 text-forest dark:bg-white/8 dark:text-ivory" aria-label="Sign out"><LogOut size={16} /></button>
                <Avatar user={user} size={34} />
              </div>
            </div>
            <nav className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 pb-3" aria-label="Admin navigation mobile">
              {LINKS.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition', isActive ? 'bg-forest text-ivory dark:bg-gold dark:text-forest' : 'bg-white text-charcoal/60 dark:bg-white/5 dark:text-ivory/60')}><Icon size={14} /> {label}</NavLink>
              ))}
            </nav>
          </header>
          <main className="px-4 py-6 sm:px-7 lg:px-10 lg:py-9">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
