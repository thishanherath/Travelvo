import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, MapPinned, ShieldCheck, UserRound } from 'lucide-react';
import Logo from '../components/Logo';
import { Spinner } from '../components/ui';
import { useAuth, useToast } from '../context/AppProviders';
import { usePageMeta } from '../lib/seo';

function AuthShell({ children, title, subtitle, footer }) {
  return (
    <div className="grid min-h-screen bg-ivory lg:grid-cols-[1.02fr_0.98fr] dark:bg-night">
      <div className="relative hidden overflow-hidden bg-forest-deep lg:block">
        <img src="/images/auth.webp" alt="Scenic train journey through Ella, Sri Lanka" className="absolute inset-0 h-full w-full object-cover" onError={(e) => { e.currentTarget.src = '/images/hero.webp'; }} />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/45 to-forest-deep/30" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <Logo light />
          <div>
            <p className="eyebrow text-gold-light">Your island. Your pace.</p>
            <h2 className="mt-5 max-w-lg font-display text-[clamp(2.6rem,4vw,4rem)] leading-[0.98] font-extrabold tracking-[-0.045em]">The best journeys start with a <span className="text-gold-light">saved place.</span></h2>
            <ul className="mt-8 space-y-3 text-sm text-white/72">
              {[[MapPinned, 'Save the places that catch your eye'], [ShieldCheck, 'Plan day-by-day itineraries that stay private to you'], [ArrowRight, 'Share honest reviews and photos with other travellers']].map(([Icon, text]) => (
                <li key={text} className="flex items-center gap-3"><span className="grid h-8 w-8 place-items-center rounded-xl bg-white/10 text-gold-light"><Icon size={15} /></span>{text}</li>
              ))}
            </ul>
          </div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-white/35 uppercase">Travelvo Sri Lanka · Discover Sri Lanka Beyond the Ordinary</p>
        </div>
      </div>
      <div className="flex flex-col px-5 py-7 sm:px-10 lg:px-16">
        <div className="flex items-center justify-between">
          <div className="lg:hidden"><Logo /></div>
          <Link to="/" className="ml-auto text-xs font-bold text-charcoal/55 transition hover:text-emerald dark:text-ivory/55 dark:hover:text-gold">← Back to home</Link>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-[clamp(2.1rem,3.6vw,2.9rem)] leading-[1.02] font-extrabold tracking-[-0.04em]">{title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-charcoal/60 dark:text-ivory/60">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-center text-sm text-charcoal/60 dark:text-ivory/60">{footer}</p>
        </div>
      </div>
    </div>
  );
}

function PasswordField({ value, onChange, label, placeholder = '••••••••', error, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <label className="block">
      <span className="label">{label}</span>
      <span className="relative block">
        <LockKeyhole size={16} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-charcoal/35 dark:text-ivory/35" />
        <input type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete} className="input pr-12 pl-11" aria-invalid={!!error} required />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute top-1/2 right-3.5 -translate-y-1/2 rounded-full p-1.5 text-charcoal/40 hover:text-charcoal dark:text-ivory/40 dark:hover:text-ivory">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
      </span>
      {error && <span className="mt-1.5 block text-xs font-semibold text-red-600 dark:text-red-300">{error}</span>}
    </label>
  );
}

function useNext() {
  const [params] = useSearchParams();
  const raw = params.get('next') || '/';
  return raw.startsWith('/') && !raw.startsWith('//') ? raw : '/';
}

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { user, login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const next = useNext();
  usePageMeta('Log in', 'Sign in to LankaExplore to save places, plan trips and share reviews.');
  if (user) return <Navigate to={next} replace />;

  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (!email.trim() || !password) { setError('Enter your email and password.'); return; }
    setBusy(true);
    try {
      const u = await login(email.trim(), password);
      toast(`Welcome back, ${u.name.split(' ')[0]}.`);
      navigate(next, { replace: true });
    } catch (err) { setError(err.message || 'Could not sign in.'); }
    finally { setBusy(false); }
  };

  return (
    <AuthShell title="Welcome back, traveller." subtitle="Sign in to open your wishlist, trips and reviews." footer={<>New to LankaExplore? <Link to={`/register${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-bold text-emerald hover:underline dark:text-gold">Create a free account</Link></>}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        {error && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-300" role="alert">{error}</div>}
        <label className="block"><span className="label">Email address</span><span className="relative block"><Mail size={16} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-charcoal/35 dark:text-ivory/35" /><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" className="input pl-11" required /></span></label>
        <PasswordField label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
        <button type="submit" disabled={busy} className="btn-primary w-full py-3.5">{busy ? <Spinner className="h-4 w-4" /> : null} Sign in <ArrowRight size={17} /></button>
        <p className="text-center text-[11px] leading-relaxed text-charcoal/45 dark:text-ivory/45">Password reset by email is not available yet because no email service is connected. Contact an administrator if you need help with your account.</p>
      </form>
    </AuthShell>
  );
}

export function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { user, register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const next = useNext();
  usePageMeta('Create an account', 'Create a free LankaExplore account to save destinations, build trips and review places.');
  if (user) return <Navigate to={next} replace />;
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e) => {
    e.preventDefault(); setError(''); setFields({});
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Enter your name (at least 2 characters).';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) errs.password = 'Use at least 8 characters, including a letter and a number.';
    if (form.confirm !== form.password) errs.confirm = 'Passwords do not match.';
    if (Object.keys(errs).length) { setFields(errs); return; }
    setBusy(true);
    try {
      const u = await register(form.name.trim(), form.email.trim(), form.password);
      toast(`Welcome to LankaExplore, ${u.name.split(' ')[0]}.`);
      navigate(next, { replace: true });
    } catch (err) { setError(err.message || 'Could not create your account.'); setFields(err.fields || {}); }
    finally { setBusy(false); }
  };

  return (
    <AuthShell title="Start your Sri Lankan story." subtitle="One free account for wishlists, trip planning and traveller reviews." footer={<>Already have an account? <Link to={`/login${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-bold text-emerald hover:underline dark:text-gold">Sign in</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-300" role="alert">{error}</div>}
        <label className="block"><span className="label">Full name</span><span className="relative block"><UserRound size={16} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-charcoal/35 dark:text-ivory/35" /><input value={form.name} onChange={(e) => set('name')(e.target.value)} placeholder="Your name" autoComplete="name" className="input pl-11" aria-invalid={!!fields.name} required /></span>{fields.name && <span className="mt-1.5 block text-xs font-semibold text-red-600 dark:text-red-300">{fields.name}</span>}</label>
        <label className="block"><span className="label">Email address</span><span className="relative block"><Mail size={16} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-charcoal/35 dark:text-ivory/35" /><input type="email" value={form.email} onChange={(e) => set('email')(e.target.value)} placeholder="you@example.com" autoComplete="email" className="input pl-11" aria-invalid={!!fields.email} required /></span>{fields.email && <span className="mt-1.5 block text-xs font-semibold text-red-600 dark:text-red-300">{fields.email}</span>}</label>
        <PasswordField label="Password" value={form.password} onChange={set('password')} autoComplete="new-password" error={fields.password} />
        <p className="-mt-2 text-[11px] text-charcoal/45 dark:text-ivory/45">At least 8 characters, with at least one letter and one number.</p>
        <PasswordField label="Confirm password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" error={fields.confirm} />
        <button type="submit" disabled={busy} className="btn-primary !mt-6 w-full py-3.5">{busy ? <Spinner className="h-4 w-4" /> : null} Create my account <ArrowRight size={17} /></button>
        <p className="text-center text-[11px] leading-relaxed text-charcoal/45 dark:text-ivory/45">By joining you agree to our <Link to="/terms" className="underline">Terms</Link> and <Link to="/privacy" className="underline">Privacy Policy</Link>.</p>
      </form>
    </AuthShell>
  );
}
