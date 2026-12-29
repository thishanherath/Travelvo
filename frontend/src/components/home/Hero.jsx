import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Compass, Map, MapPin, Search, Star, TrendingUp } from 'lucide-react';
import { SmartImage } from '../ui';
import { formatLKR } from '../../lib/api';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.11, delayChildren: 0.18 } } };
const rise = { hidden: { opacity: 0, y: 34 }, show: { opacity: 1, y: 0, transition: { duration: 0.85, ease: [0.22, 1, 0.36, 1] } } };

const LINE_1_WORDS = ['Every', 'Journey', 'Has', 'a', 'Story.'];
const LINE_2_WORDS = ['Discover', 'Yours', 'in'];

const wordReveal = (delay, reduce) => ({
  hidden: reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: '115%', filter: 'blur(6px)' },
  show: {
    opacity: 1,
    y: '0%',
    filter: 'blur(0px)',
    transition: { duration: reduce ? 0 : 0.78, delay: reduce ? 0 : delay, ease: [0.22, 1, 0.36, 1] }
  }
});

export default function Hero({ featured = [], stats }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', reduce ? '0%' : '16%']);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 70]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, reduce ? 1 : 0]);
  const trending = featured.find((d) => d.slug === 'sigiriya') || featured[0];

  const submit = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };
  const quick = [
    { label: 'Ella', to: '/explore?q=Ella' },
    { label: 'Waterfalls', to: '/explore?category=waterfalls' },
    { label: 'Galle Fort', to: '/destinations/galle-fort' }
  ];

  return (
    <section ref={ref} className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-forest-deep text-white">
      <motion.div style={{ y: bgY }} className="absolute inset-0 -z-10 scale-[1.06]">
        <img src="/images/hero.webp" alt="Sigiriya Rock rising above the lush Sri Lankan jungle at golden hour" fetchPriority="high" className="hero-zoom h-full w-full object-cover object-center" />
        <div className="absolute inset-0 bg-gradient-to-r from-forest-deep/92 via-forest-deep/58 to-forest-deep/15" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-deep via-transparent to-forest-deep/45" />
      </motion.div>

      {/* decorative light + coordinates */}
      <div className="pointer-events-none absolute -top-24 right-[8%] -z-10 h-96 w-96 rounded-full bg-gold/20 blur-[110px]" aria-hidden="true" />
      <div className="pointer-events-none absolute top-1/3 -left-24 -z-10 h-80 w-80 rounded-full bg-emerald/40 blur-[100px]" aria-hidden="true" />
      <div className="pointer-events-none absolute top-1/2 right-7 hidden -z-10 -translate-y-1/2 items-center gap-3 text-[10px] font-bold tracking-[0.32em] text-white/35 uppercase [writing-mode:vertical-rl] lg:flex" aria-hidden="true">
        7.9570° N · 80.7603° E — Sigiriya, Sri Lanka
      </div>
      <div className="pointer-events-none absolute top-[22%] left-[52%] -z-10 hidden h-24 w-24 rounded-full border border-white/10 lg:block animate-leaf" aria-hidden="true" />
      <div className="pointer-events-none absolute top-[30%] left-[47%] -z-10 hidden h-3 w-3 rounded-full bg-gold/70 lg:block animate-leaf" style={{ animationDelay: '1.4s' }} aria-hidden="true" />

      <motion.div style={{ y: contentY, opacity: fade }} className="page-x relative flex flex-1 flex-col justify-center pt-32 pb-28 sm:pt-36 sm:pb-24">
        <motion.div variants={container} initial="hidden" animate="show" className="max-w-[820px]">
          <motion.p variants={rise} className="inline-flex items-center gap-3 text-[11px] font-bold tracking-[0.28em] text-gold-light uppercase sm:text-xs">
            <span className="inline-block h-px w-9 bg-gold" /> Explore the Pearl of the Indian Ocean
          </motion.p>

          <h1 className="mt-5 font-display text-[clamp(2.65rem,6.2vw,5.5rem)] leading-[1.02] font-extrabold tracking-[-0.045em] text-white">
            <span className="flex flex-wrap gap-x-[0.26em] pb-1">
              {LINE_1_WORDS.map((word, i) => (
                <span key={word} className="inline-block overflow-hidden py-0.5">
                  <motion.span
                    variants={wordReveal(0.18 + i * 0.075, reduce)}
                    initial="hidden"
                    animate="show"
                    className="inline-block will-change-transform"
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </span>
            <span className="flex flex-wrap items-baseline gap-x-[0.26em] pb-3">
              {LINE_2_WORDS.map((word, i) => (
                <span key={word} className="inline-block overflow-hidden py-0.5">
                  <motion.span
                    variants={wordReveal(0.58 + i * 0.08, reduce)}
                    initial="hidden"
                    animate="show"
                    className="inline-block will-change-transform"
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
              <span className="relative inline-block overflow-visible py-0.5 text-gold-light">
                <span className="inline-block overflow-hidden align-bottom">
                  <motion.span
                    initial={reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: '115%', scale: 0.96, filter: 'blur(6px)' }}
                    animate={{ opacity: 1, y: '0%', scale: 1, filter: 'blur(0px)' }}
                    transition={{ duration: reduce ? 0 : 0.9, delay: reduce ? 0 : 0.86, ease: [0.22, 1, 0.36, 1] }}
                    className="inline-block will-change-transform drop-shadow-[0_6px_28px_rgba(226,200,147,0.35)]"
                  >
                    Sri Lanka.
                  </motion.span>
                </span>
                <svg className="pointer-events-none absolute -bottom-1 left-0 h-3 w-full text-gold/80 sm:h-4" viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true">
                  <motion.path
                    d="M3 10C70 2 180 2 297 8"
                    stroke="currentColor"
                    strokeWidth="3.2"
                    fill="none"
                    strokeLinecap="round"
                    initial={{ pathLength: reduce ? 1 : 0, opacity: reduce ? 1 : 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: reduce ? 0 : 0.95, delay: reduce ? 0 : 1.15, ease: [0.22, 1, 0.36, 1] }}
                  />
                </svg>
              </span>
            </span>
          </h1>

          <motion.p variants={rise} className="mt-6 max-w-[590px] text-[15px] leading-[1.8] text-white/74 sm:text-[17px]">
            From mist-covered mountains to golden beaches, ancient kingdoms to hidden waterfalls — discover the extraordinary beauty of Sri Lanka.
          </motion.p>

          <motion.div variants={rise} className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/explore" className="btn-gold group px-7 py-3.5 text-[14px] shadow-[0_18px_40px_-16px_rgba(199,167,108,0.7)]">Explore Destinations <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" /></Link>
            <Link to="/map" className="btn-glass px-7 py-3.5 text-[14px]"><Map size={17} /> Discover the Map</Link>
          </motion.div>

          {/* Search */}
          <motion.div variants={rise} className="mt-9 max-w-[680px]">
            <form onSubmit={submit} className={`flex items-center gap-2 rounded-[1.4rem] border bg-white/95 p-2 pl-4 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.65)] backdrop-blur-xl transition-all duration-300 sm:rounded-full sm:pl-5 dark:bg-night-soft/95 ${focused ? 'border-gold ring-4 ring-gold/25' : 'border-white/40'}`}>
              <Search size={19} className={`shrink-0 transition-colors ${focused ? 'text-emerald dark:text-gold' : 'text-forest/50'}`} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
                placeholder="Where do you want to explore?" aria-label="Where do you want to explore?"
                className="min-w-0 flex-1 bg-transparent py-2 text-[14px] font-semibold text-charcoal outline-none placeholder:text-charcoal/40 sm:text-[15px] dark:text-ivory dark:placeholder:text-white/35" />
              <button type="submit" className="btn-gold hidden shrink-0 px-6 py-2.5 text-[13px] sm:inline-flex">Search <ArrowRight size={15} /></button>
              <button type="submit" aria-label="Search" className="btn-gold grid h-11 w-11 shrink-0 place-items-center p-0 sm:hidden"><Search size={17} /></button>
            </form>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-white/62">
              <span className="font-semibold tracking-wide">Try</span>
              {quick.map((q) => <Link key={q.label} to={q.to} className="rounded-full border border-white/18 bg-white/8 px-3 py-1.5 font-bold text-white/90 backdrop-blur transition hover:border-gold/60 hover:bg-white/15">{q.label}</Link>)}
            </div>
          </motion.div>

          <motion.div variants={rise} className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] font-bold tracking-[0.14em] text-white/55 uppercase">
            <span><strong className="font-display text-lg font-extrabold tracking-normal text-white">{stats?.destinations ?? 25}</strong> curated places</span>
            <span className="hidden h-4 w-px bg-white/20 sm:block" />
            <span><strong className="font-display text-lg font-extrabold tracking-normal text-white">{stats?.provinces ?? 9}</strong> provinces</span>
            <span className="hidden h-4 w-px bg-white/20 sm:block" />
            <span><strong className="font-display text-lg font-extrabold tracking-normal text-white">8</strong> ways to explore</span>
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Floating destination card */}
      {trending && (
        <motion.aside initial={{ opacity: 0, y: 40, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: 0.9, duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className="absolute right-10 bottom-24 z-10 hidden w-[300px] xl:block">
          <motion.div animate={reduce ? undefined : { y: [0, -10, 0] }} transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }} className="glass-dark rounded-[1.8rem] p-3 shadow-[0_36px_80px_-28px_rgba(0,0,0,0.8)]">
            <div className="relative h-40 overflow-hidden rounded-[1.3rem]">
              <SmartImage src={trending.imageUrl} alt={trending.name} className="h-full w-full" imgClassName="transition-transform duration-[1.4s] hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/70 via-transparent to-transparent" />
              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-gold px-3 py-1 text-[10px] font-bold tracking-wider text-forest uppercase"><TrendingUp size={11} /> Trending now</span>
              <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-forest"><Star size={11} className="fill-gold text-gold" /> {trending.reviewCount > 0 ? trending.avgRating : 'Editor’s pick'}</span>
            </div>
            <div className="p-3 pb-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-white">{trending.name}</h2>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-white/55"><MapPin size={11} /> {trending.district.name} District · {trending.category.name}</p>
                </div>
                <Link to={`/destinations/${trending.slug}`} aria-label={`Explore ${trending.name}`} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold text-forest transition hover:scale-110 hover:bg-gold-light"><ArrowRight size={17} /></Link>
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-white/55">Planning estimate from <span className="font-bold text-gold-light">{formatLKR(trending.budget?.mid || 15000)}</span> per day</p>
            </div>
          </motion.div>
        </motion.aside>
      )}

      {/* scroll indicator */}
      <motion.a href="#discover" aria-label="Scroll to discover destinations" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5, duration: 1 }} className="absolute bottom-7 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-3 text-[9px] font-bold tracking-[0.28em] text-white/55 uppercase transition hover:text-white sm:flex">
        <span className="relative flex h-11 w-6 justify-center rounded-full border border-white/30 pt-2"><span className="h-1.5 w-1.5 rounded-full bg-gold animate-scroll-dot" /></span>
        Scroll to explore
      </motion.a>
      <div className="pointer-events-none absolute right-10 bottom-10 hidden items-center gap-2 text-[10px] font-bold tracking-[0.22em] text-white/40 uppercase xl:flex" aria-hidden="true">
        <Compass size={14} /> Est. for the curious
      </div>
    </section>
  );
}
