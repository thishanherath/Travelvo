import { Link } from 'react-router-dom';
import { ArrowUpRight, Facebook, Instagram, Mail, Youtube } from 'lucide-react';
import Logo from './Logo';

const explore = [
  { label: 'Explore Places', to: '/explore' },
  { label: 'All Destinations', to: '/destinations' },
  { label: 'Interactive Map', to: '/map' },
  { label: 'Travel Planner', to: '/planner' },
  { label: 'Travel Stories', to: '/stories' }
];
const experiences = [
  { label: 'Beaches & Coastal Escapes', to: '/explore?category=beaches-coastal' },
  { label: 'Mountains & Hiking', to: '/explore?category=mountains-hiking' },
  { label: 'Waterfalls', to: '/explore?category=waterfalls' },
  { label: 'Wildlife & Safaris', to: '/explore?category=wildlife-safari' },
  { label: 'Historical & Cultural Sites', to: '/explore?category=historical-cultural' },
  { label: 'Hidden Gems', to: '/explore?category=hidden-gems' }
];
const company = [
  { label: 'About Us', to: '/about' },
  { label: 'Contact Us', to: '/contact' },
  { label: 'Privacy Policy', to: '/privacy' },
  { label: 'Terms & Conditions', to: '/terms' }
];

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-forest-deep text-ivory">
      <div className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-emerald/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-gold/10 blur-3xl" />
      <div className="page-x relative pt-16 pb-8 sm:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_0.8fr_1.2fr_0.8fr]">
          <div>
            <Logo light />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/62">
              A love letter to the island. We bring together remarkable places, quiet corners and practical planning tools so every journey goes a little deeper.
            </p>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-4 py-2 text-[11px] font-bold tracking-[0.16em] text-gold-light uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" /> Discover Sri Lanka Beyond the Ordinary
            </p>
            <div className="mt-6 flex items-center gap-2.5">
              {[
                { Icon: Instagram, href: 'https://www.instagram.com/', label: 'LankaExplore on Instagram' },
                { Icon: Facebook, href: 'https://www.facebook.com/', label: 'LankaExplore on Facebook' },
                { Icon: Youtube, href: 'https://www.youtube.com/', label: 'LankaExplore on YouTube' }
              ].map(({ Icon, href, label }) => (
                <a key={label} href={href} target="_blank" rel="noreferrer noopener" aria-label={label} className="grid h-10 w-10 place-items-center rounded-full border border-white/12 bg-white/5 text-white/75 transition hover:border-gold/50 hover:bg-gold hover:text-forest">
                  <Icon size={17} />
                </a>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-[11px] font-bold tracking-[0.2em] text-gold-light uppercase">Explore</h3>
            <ul className="mt-5 space-y-3 text-sm text-white/65">
              {explore.map((l) => <li key={l.to}><Link to={l.to} className="transition hover:text-white">{l.label}</Link></li>)}
            </ul>
          </div>
          <div>
            <h3 className="text-[11px] font-bold tracking-[0.2em] text-gold-light uppercase">Experiences</h3>
            <ul className="mt-5 grid gap-3 text-sm text-white/65 sm:grid-cols-2 lg:grid-cols-1">
              {experiences.map((l) => <li key={l.to}><Link to={l.to} className="transition hover:text-white">{l.label}</Link></li>)}
            </ul>
          </div>
          <div>
            <h3 className="text-[11px] font-bold tracking-[0.2em] text-gold-light uppercase">Company</h3>
            <ul className="mt-5 space-y-3 text-sm text-white/65">
              {company.map((l) => <li key={l.to}><Link to={l.to} className="transition hover:text-white">{l.label}</Link></li>)}
            </ul>
            <a href="mailto:hello@lankaexplore.lk" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-gold-light hover:text-white"><Mail size={15} /> hello@lankaexplore.lk</a>
          </div>
        </div>
        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-6 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} LankaExplore. Made with care for travellers and the island.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span>English (Sri Lanka)</span>
            <Link to="/about" className="inline-flex items-center gap-1 transition hover:text-white">Our story <ArrowUpRight size={12} /></Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
