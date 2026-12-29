import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Compass, Gem, Landmark, Layers, MapPin, MousePointerClick, Mountain, PawPrint, Trees, Waves, Droplets } from 'lucide-react';
import DestinationCard from '../DestinationCard';
import InteractiveMap from '../InteractiveMap';
import { SkeletonCard } from '../ui';

export const CATEGORY_ICONS = {
  'beaches-coastal': Waves, 'mountains-hiking': Mountain, waterfalls: Droplets, 'wildlife-safari': PawPrint,
  'historical-cultural': Landmark, 'adventure-outdoor': Compass, 'lakes-nature': Trees, 'hidden-gems': Gem
};

export function FadeIn({ children, delay = 0, className = '', y = 28 }) {
  return (
    <motion.div initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-70px' }} transition={{ duration: 0.75, delay, ease: [0.22, 1, 0.36, 1] }} className={className}>
      {children}
    </motion.div>
  );
}

export function SectionHead({ eyebrow, title, titleAccent, description, link, linkLabel, light = false, className = '' }) {
  return (
    <div className={`flex flex-col justify-between gap-6 md:flex-row md:items-end ${className}`}>
      <FadeIn className="max-w-2xl">
        <p className={`eyebrow ${light ? 'text-gold-light' : ''}`}>{eyebrow}</p>
        <h2 className={`mt-4 font-display text-[clamp(2rem,4.2vw,3.4rem)] leading-[1.02] font-extrabold tracking-[-0.04em] ${light ? 'text-white' : ''}`}>
          {title} {titleAccent && <span className={light ? 'text-gold-light' : 'text-emerald dark:text-gold'}>{titleAccent}</span>}
        </h2>
      </FadeIn>
      <FadeIn delay={0.12} className="max-w-sm md:text-right">
        {description && <p className={`text-sm leading-relaxed ${light ? 'text-white/60' : 'text-charcoal/60 dark:text-ivory/60'}`}>{description}</p>}
        {link && <Link to={link} className={`link-underline mt-4 ${light ? '!text-gold-light' : ''}`}>{linkLabel} <ArrowUpRight size={15} /></Link>}
      </FadeIn>
    </div>
  );
}

export function FeaturedSection({ featured, loading, error, onRetry }) {
  return (
    <section id="discover" className="scroll-mt-24 bg-ivory py-20 sm:py-28 dark:bg-night">
      <div className="page-x">
        <SectionHead eyebrow="Curated by LankaExplore" title="Explore the" titleAccent="Extraordinary" description="Discover remarkable destinations across the island — from ancient rock fortresses to quiet stretches of coast." link="/destinations" linkLabel="View all destinations" />
        {loading ? (
          <div className="mt-10 grid gap-5 lg:grid-cols-12">
            <div className="skeleton min-h-[420px] rounded-[1.9rem] lg:col-span-7 lg:min-h-[620px]" />
            <div className="grid gap-5 lg:col-span-5"><div className="skeleton min-h-[300px] rounded-[1.9rem]" /><div className="skeleton min-h-[300px] rounded-[1.9rem]" /></div>
          </div>
        ) : error ? (
          <div className="mt-10 rounded-3xl border border-red-200 bg-red-50/60 p-8 text-center dark:border-red-500/20 dark:bg-red-500/5">
            <p className="text-sm font-semibold">Destinations could not be loaded right now.</p>
            <button onClick={onRetry} className="btn-primary btn-sm mt-4">Try again</button>
          </div>
        ) : (
          <div className="mt-10 grid gap-5 lg:grid-cols-12">
            {featured[0] && <FadeIn className="lg:col-span-7"><DestinationCard destination={featured[0]} variant="immersive" className="h-full min-h-[440px] lg:min-h-[620px]" /></FadeIn>}
            <div className="grid gap-5 lg:col-span-5">
              {featured.slice(1, 3).map((d, i) => <FadeIn key={d.id} delay={0.1 + i * 0.1}><DestinationCard destination={d} variant="immersive" className="min-h-[320px] lg:min-h-[300px]" /></FadeIn>)}
            </div>
            {featured.slice(3, 6).map((d, i) => <FadeIn key={d.id} delay={0.08 * i} className="lg:col-span-4"><DestinationCard destination={d} /></FadeIn>)}
          </div>
        )}
      </div>
    </section>
  );
}

export function ExperiencesSection({ categories }) {
  return (
    <section className="relative overflow-hidden bg-sand/70 py-20 sm:py-28 dark:bg-white/[0.025]">
      <div className="page-x">
        <SectionHead eyebrow="Explore by experience" title="Choose how you" titleAccent="wander" description="Eight distinct moods of travel. Pick the one that sounds like you, and we will show you where it leads." link="/explore" linkLabel="Browse every place" />
        <div className="mt-10 grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
          {(categories || []).map((c, i) => {
            const Icon = CATEGORY_ICONS[c.slug] || Compass;
            return (
              <FadeIn key={c.slug} delay={(i % 4) * 0.07}>
                <Link to={`/explore?category=${c.slug}`} className="group relative isolate block aspect-[3/4] overflow-hidden rounded-[1.6rem] bg-forest shadow-soft transition-all duration-500 hover:-translate-y-1.5 hover:shadow-lift">
                  <img src={c.imageUrl} alt={c.name} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.1s] ease-out group-hover:scale-110" />
                  <span className="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/30 to-forest-deep/10 transition-opacity duration-500 group-hover:from-forest-deep group-hover:via-forest-deep/40" />
                  <span className="absolute top-4 left-4 grid h-11 w-11 place-items-center rounded-2xl border border-white/20 bg-white/12 text-white backdrop-blur-md transition-colors duration-500 group-hover:bg-gold group-hover:text-forest"><Icon size={20} /></span>
                  <span className="absolute top-4 right-4 rounded-full bg-forest-deep/50 px-2.5 py-1 text-[10px] font-bold text-white/85 backdrop-blur-md">{c.destinationCount} {c.destinationCount === 1 ? 'place' : 'places'}</span>
                  <div className="absolute inset-x-4 bottom-4 sm:inset-x-5 sm:bottom-5">
                    <p className="text-[10px] font-bold tracking-[0.16em] text-gold-light uppercase">{c.tagline}</p>
                    <h3 className="mt-1.5 pr-6 font-display text-[17px] leading-[1.12] font-extrabold text-white sm:text-[21px]">{c.name}</h3>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-bold text-white/80 transition-all duration-300 group-hover:gap-3 group-hover:text-gold-light">Discover <ArrowRight size={13} /></span>
                  </div>
                </Link>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function MapPreviewSection({ destinations, loading, categories }) {
  const points = [
    { icon: MapPin, title: 'Every marker is a story', text: 'Open a preview card, see the photograph and dive into the full guide.' },
    { icon: Layers, title: 'Filter by mood', text: 'Beaches, peaks, ruins, waterfalls and wild places each have their own marker.' },
    { icon: MousePointerClick, title: 'Plan with context', text: 'Zoom, pan and see what sits nearby before you add it to your trip.' }
  ];
  return (
    <section className="bg-ivory py-20 sm:py-28 dark:bg-night">
      <div className="page-x grid items-center gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
        <FadeIn>
          <p className="eyebrow">See the whole island</p>
          <h2 className="mt-4 font-display text-[clamp(2rem,4.2vw,3.4rem)] leading-[1.02] font-extrabold tracking-[-0.04em]">One island.<br /><span className="text-emerald dark:text-gold">Endless stories.</span></h2>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-charcoal/65 dark:text-ivory/65">From the northern peninsula to the southern tip, explore Sri Lanka through a living map built on OpenStreetMap. Pick a place, look around and let the island show you what is next.</p>
          <ul className="mt-7 space-y-4">
            {points.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald/10 text-emerald dark:bg-gold/10 dark:text-gold"><Icon size={18} /></span>
                <span><strong className="block text-sm font-bold">{title}</strong><span className="mt-0.5 block text-[13px] leading-relaxed text-charcoal/58 dark:text-ivory/58">{text}</span></span>
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap gap-1.5">
            {(categories || []).slice(0, 6).map((c) => <Link key={c.slug} to={`/explore?category=${c.slug}`} className="chip">{c.name.split(' ')[0]}</Link>)}
          </div>
          <Link to="/map" className="btn-primary group mt-8 px-7 py-3.5">Explore Sri Lanka on the Map <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" /></Link>
        </FadeIn>
        <FadeIn delay={0.15}>
          {loading ? <div className="skeleton h-[420px] rounded-[2rem] sm:h-[560px]" /> : <InteractiveMap destinations={destinations} heightClass="h-[430px] sm:h-[560px]" />}
          <p className="mt-3 text-center text-[11px] text-charcoal/45 dark:text-ivory/45">Map data © OpenStreetMap contributors. Click a marker to preview a place.</p>
        </FadeIn>
      </div>
    </section>
  );
}

export { SkeletonCard };
