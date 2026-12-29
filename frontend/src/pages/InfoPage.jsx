import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, Heart, Mail, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { usePageMeta } from '../lib/seo';

const CONTENT = {
  about: {
    eyebrow: 'About us', title: 'Built for travellers who look closer.', subtitle: 'Travelvo Sri Lanka is an independent discovery guide to Sri Lanka — made to help you find the places, stories and quiet corners that make this island unforgettable.',
    sections: [
      { h: 'Why we exist', p: ['Sri Lanka is small enough to cross in a day and rich enough to explore for a lifetime. Too often, travel lists repeat the same handful of stops. We wanted a home for the whole island: the icons, the in-between places and the hidden gems that locals quietly love.', 'Travelvo Sri Lanka brings curated destination guides, an interactive map and a personal trip planner together in one calm, beautiful space.'] },
      { h: 'What you can do here', list: ['Discover 25 curated destinations across all nine provinces.', 'Search and filter by category, province, district and travel experience.', 'Explore the island on a map built with OpenStreetMap and Leaflet.', 'Save favourites and build day-by-day itineraries with an honest cost estimate.', 'Share reviews and travel photos with other members.'] },
      { h: 'Our editorial promise', p: ['We do not invent entrance fees, opening hours, contact numbers or travel restrictions. Where a detail has not been verified, the page says so clearly and asks you to check locally. Reviews on Travelvo Sri Lanka come only from registered members — we never write or buy fake reviews.', 'Planning budgets shown on destination and trip pages are clearly labelled estimates, not quotes.'] },
      { h: 'Photos, maps and data', p: ['Most destination photographs come from Wikipedia and Wikimedia Commons under their respective free licences. Three photos (Ella, Little Adam’s Peak and Hiriketiya) come from Pexels under the free Pexels License. Full credits are kept in the project’s CREDITS.md file. Maps use OpenStreetMap data © OpenStreetMap contributors. Live weather forecasts come from Open-Meteo. Fonts are Plus Jakarta Sans and Manrope, served from open-source packages.'] },
      { h: 'A living project', p: ['Travelvo Sri Lanka is designed to grow. Sinhala and Tamil language support is planned for the future, and the content is managed through the admin dashboard so information can be corrected quickly.'] }
    ]
  },
  contact: {
    eyebrow: 'Contact us', title: 'Say hello, or help us improve.', subtitle: 'Found something out of date, a broken link or a place we should add? We read every message.',
    sections: [
      { h: 'Email us', p: ['The best way to reach the Travelvo Sri Lanka team is by email. We aim to reply to genuine questions and corrections as quickly as we can, though this is a small independent project and we cannot offer a 24-hour emergency service.'] },
      { h: 'Helpful things to include', list: ['For corrections: the page link and the detail you believe is wrong, ideally with an official source.', 'For account problems: the email address linked to your account (never send your password).', 'For destination suggestions: the place name, district and why it deserves a spot on the map.', 'For photo or copyright concerns: the exact image link and the basis of your request.'] },
      { h: 'Before you travel', p: ['Travelvo Sri Lanka does not sell tickets, tours or accommodation. For bookings, transport disruptions, safety incidents or medical help, contact the relevant operator, your accommodation or local authorities directly.'] }
    ]
  },
  privacy: {
    eyebrow: 'Legal', title: 'Privacy Policy', subtitle: 'Short version: we collect only what the platform needs to work, and we do not sell your data.',
    sections: [
      { h: 'What we collect', list: ['Account data: your name, email address, hashed password and optional profile photo and bio.', 'Content you create: saved destinations, trips, itinerary notes, reviews and uploaded photos.', 'Session data: a secure, HTTP-only cookie that keeps you signed in.', 'Basic technical data such as IP address and request timing, used for security rate limiting.'] },
      { h: 'How we use it', p: ['Your data is used to operate your account, show your wishlist, trips and reviews, moderate content and protect the service from abuse. Your email is never shown publicly on reviews; only your name and profile photo appear.'] },
      { h: 'Storage and security', p: ['Data is stored in the platform database and image storage. Passwords are hashed with PBKDF2-SHA256 and a unique salt, and session tokens are stored only as hashes in HTTP-only cookies. No method of transmission or storage is completely secure, so use a unique password.'] },
      { h: 'Third-party services', p: ['Map tiles are loaded from OpenStreetMap, live weather from Open-Meteo, and fonts are bundled with the site. When you load a map or weather panel, those providers receive your IP address and basic browser information as part of the request.'] },
      { h: 'Your choices', p: ['You can edit or delete your reviews, wishes and trips from your profile, update your profile details, and clear theme preferences in your browser. To request account deletion or a copy of your data, email us from the address linked to your account.'] },
      { h: 'Cookies and local storage', p: ['We use one essential session cookie (le_session). Your theme preference is kept in your browser’s local storage. We do not use advertising or analytics trackers.'] }
    ]
  },
  terms: {
    eyebrow: 'Legal', title: 'Terms & Conditions', subtitle: 'The ground rules for using Travelvo Sri Lanka. Please read them before creating an account or relying on our guides.',
    sections: [
      { h: 'Using the service', p: ['Travelvo Sri Lanka is a free travel discovery and planning platform. You may browse without an account. Creating an account, saving places, planning trips and posting reviews require registration. You must provide accurate details and keep your login secure.'] },
      { h: 'Your content', p: ['You keep ownership of the reviews, notes and photos you post. By posting, you give Travelvo Sri Lanka permission to display that content on the platform and to moderate, hide or remove it. Only upload photos you took or have the right to share.'] },
      { h: 'Community rules', list: ['Be honest and respectful. No harassment, hate speech, spam or discriminatory content.', 'No fake reviews, paid reviews or misleading claims about a place.', 'No illegal, dangerous or privacy-invasive material in reviews or photos.', 'One review per member per destination. Administrators may reject content that breaks these rules.'] },
      { h: 'Travel information', p: ['Guides are provided for general inspiration and planning. Entry fees, opening hours, weather, routes, safety conditions and accessibility can change. Always confirm important details with official sources before travelling. Planning budgets are estimates, not offers or quotes.'] },
      { h: 'No bookings or emergencies', p: ['Travelvo Sri Lanka does not process bookings, payments or travel insurance, and is not an emergency service. Your use of third-party sites, transport or tours is between you and that provider.'] },
      { h: 'Account suspension and changes', p: ['We may suspend accounts or remove content that breaks these terms or endangers other users. We may update these terms as the platform develops; the latest version will always be on this page.'] }
    ]
  }
};

export default function InfoPage({ type = 'about' }) {
  const c = CONTENT[type] || CONTENT.about;
  usePageMeta(c.title, c.subtitle);
  return (
    <>
      <section className="relative overflow-hidden bg-sand/70 pt-28 pb-12 sm:pt-36 sm:pb-16 dark:bg-white/[0.025]">
        <div className="pointer-events-none absolute -top-24 right-[8%] h-80 w-80 rounded-full bg-gold/20 blur-[100px]" />
        <div className="page-x relative">
          <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs font-semibold text-charcoal/45 dark:text-ivory/45"><Link to="/" className="hover:text-emerald dark:hover:text-gold">Home</Link><span>/</span><span className="text-charcoal/75 dark:text-ivory/75">{c.title}</span></nav>
          <p className="eyebrow">{c.eyebrow}</p>
          <h1 className="mt-4 max-w-4xl font-display text-[clamp(2.4rem,5.2vw,4.4rem)] leading-[0.98] font-extrabold tracking-[-0.045em]">{c.title}</h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-charcoal/62 dark:text-ivory/62">{c.subtitle}</p>
        </div>
      </section>
      <section className="bg-ivory pb-20 sm:pb-28 dark:bg-night">
        <div className="page-x">
          <div className="mx-auto max-w-3xl space-y-9">
            {c.sections.map((s) => (
              <div key={s.h}>
                <h2 className="font-display text-[24px] leading-tight font-extrabold tracking-[-0.025em] sm:text-[28px]">{s.h}</h2>
                {s.p?.map((p, i) => <p key={i} className="mt-3 text-[15px] leading-[1.85] text-charcoal/70 dark:text-ivory/70">{p}</p>)}
                {s.list && <ul className="mt-4 space-y-2.5">{s.list.map((li) => <li key={li} className="flex gap-3 text-[15px] leading-relaxed text-charcoal/70 dark:text-ivory/70"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald dark:bg-gold" />{li}</li>)}</ul>}
              </div>
            ))}
            {type === 'contact' && (
              <div className="flex flex-col items-start justify-between gap-4 rounded-[1.8rem] border border-forest/8 bg-white p-6 shadow-soft sm:flex-row sm:items-center dark:border-white/8 dark:bg-night-soft">
                <div className="flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald/10 text-emerald dark:bg-gold/10 dark:text-gold"><Mail size={21} /></span><div><p className="font-display text-lg font-extrabold">Email Travelvo Sri Lanka</p><p className="text-xs text-charcoal/50 dark:text-ivory/50">We usually reply within a few working days.</p></div></div>
                <a href="mailto:hello@lankaexplore.lk" className="btn-primary shrink-0">hello@lankaexplore.lk</a>
              </div>
            )}
            <div className="flex flex-wrap gap-3 border-t border-forest/10 pt-7 dark:border-white/10">
              {type === 'about' && <><Link to="/explore" className="btn-primary"><Compass size={16} /> Start exploring</Link><Link to="/map" className="btn-ghost"><MapPin size={16} /> Open the map</Link></>}
              {type === 'contact' && <><Link to="/about" className="btn-ghost"><Sparkles size={16} /> About Travelvo Sri Lanka</Link><Link to="/privacy" className="btn-ghost"><ShieldCheck size={16} /> Privacy Policy</Link></>}
              {type === 'privacy' && <><Link to="/terms" className="btn-ghost">Terms & Conditions</Link><Link to="/contact" className="btn-ghost"><Mail size={16} /> Contact us</Link></>}
              {type === 'terms' && <><Link to="/privacy" className="btn-ghost">Privacy Policy</Link><Link to="/contact" className="btn-ghost"><Mail size={16} /> Contact us</Link></>}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function NotFound() {
  usePageMeta('Page not found', 'The page you were looking for could not be found on Travelvo Sri Lanka.');
  return (
    <section className="relative flex min-h-[80svh] items-center overflow-hidden bg-forest-deep py-32 text-white">
      <img src="/images/destinations/ella.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
      <div className="absolute inset-0 bg-gradient-to-r from-forest-deep via-forest-deep/80 to-forest-deep/40" />
      <div className="page-x relative">
        <p className="eyebrow text-gold-light">Off the marked trail</p>
        <p className="mt-5 font-display text-[clamp(5rem,14vw,10rem)] leading-none font-extrabold tracking-[-0.06em] text-white/15">404</p>
        <h1 className="-mt-6 font-display text-[clamp(2.3rem,5vw,4rem)] leading-[1.02] font-extrabold tracking-[-0.04em]">This path is not on our map.</h1>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/65">The page may have moved, or the link may be broken. Let us guide you back to somewhere beautiful.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/" className="btn-gold px-7 py-3.5"><ArrowLeft size={16} /> Back to home</Link>
          <Link to="/explore" className="btn-glass px-7 py-3.5"><Compass size={16} /> Explore places</Link>
        </div>
        <p className="mt-10 inline-flex items-center gap-2 text-xs font-semibold text-white/40"><Heart size={13} className="text-gold" /> Even the detours are part of the story.</p>
      </div>
    </section>
  );
}
