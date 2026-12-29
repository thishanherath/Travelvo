import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin, Sparkles } from 'lucide-react';
import { FadeIn, SectionHead } from './HomeSections';
import { formatDate } from '../../lib/api';

export function HiddenGemsSection({ gems, loading }) {
  const scroller = useRef(null);
  const scroll = (dir) => scroller.current?.scrollBy({ left: dir * 370, behavior: 'smooth' });
  return (
    <section className="relative overflow-hidden bg-forest-deep py-20 text-white sm:py-28">
      <div className="pointer-events-none absolute top-0 right-0 h-[420px] w-[420px] rounded-full bg-emerald/25 blur-[110px]" />
      <div className="pointer-events-none absolute bottom-0 left-[10%] h-72 w-72 rounded-full bg-gold/10 blur-[100px]" />
      <div className="page-x relative">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <FadeIn className="max-w-2xl">
            <p className="eyebrow text-gold-light">Off the beaten path</p>
            <h2 className="mt-4 font-display text-[clamp(2rem,4.2vw,3.4rem)] leading-[1.02] font-extrabold tracking-[-0.04em] text-white">Beyond the <span className="text-gold-light">Famous Places</span></h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/60">Some of the island’s best moments happen where the guidebooks go quiet. Meet the lesser-known corners worth the detour.</p>
          </FadeIn>
          <FadeIn delay={0.1} className="flex items-center gap-2.5">
            <button onClick={() => scroll(-1)} aria-label="Scroll hidden gems left" className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/5 text-white transition hover:border-gold/60 hover:bg-gold hover:text-forest"><ChevronLeft size={19} /></button>
            <button onClick={() => scroll(1)} aria-label="Scroll hidden gems right" className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/5 text-white transition hover:border-gold/60 hover:bg-gold hover:text-forest"><ChevronRight size={19} /></button>
          </FadeIn>
        </div>

        {loading ? (
          <div className="mt-10 flex gap-5 overflow-hidden">
            {[0, 1, 2, 3].map((i) => <div key={i} className="w-[78vw] shrink-0 sm:w-[330px]"><div className="skeleton aspect-[4/5] rounded-[1.8rem] !bg-white/10" /><div className="skeleton mt-4 h-4 w-2/3 rounded-full !bg-white/10" /></div>)}
          </div>
        ) : (
          <div ref={scroller} className="no-scrollbar -mx-5 mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-3 sm:mx-0 sm:px-0">
            {gems.map((g, i) => (
              <FadeIn key={g.id} delay={Math.min(i, 3) * 0.06} className="w-[78vw] shrink-0 snap-start sm:w-[330px]">
                <article className="group">
                  <Link to={`/destinations/${g.slug}`} className="relative block aspect-[4/5] overflow-hidden rounded-[1.8rem] bg-forest shadow-2xl" aria-label={`Explore ${g.name}`}>
                    <img src={g.imageUrl} alt={g.name} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-110" />
                    <span className="absolute inset-0 bg-gradient-to-t from-forest-deep/85 via-forest-deep/10 to-forest-deep/20" />
                    <span className="absolute top-5 left-5 font-display text-5xl font-extrabold tracking-tighter text-white/85">0{i + 1}</span>
                    <span className="absolute top-5 right-5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold tracking-wider text-white uppercase backdrop-blur-md">{g.category.name}</span>
                    <div className="absolute inset-x-5 bottom-5">
                      <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] text-gold-light uppercase"><MapPin size={11} /> {g.district.name}, {g.province.name}</p>
                      <h3 className="mt-1.5 font-display text-[26px] leading-tight font-extrabold text-white">{g.name}</h3>
                      <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-forest transition-all duration-300 group-hover:gap-2.5 group-hover:bg-gold">Explore the gem <ArrowUpRight size={14} /></span>
                    </div>
                  </Link>
                  <p className="mt-4 line-clamp-2 text-[13px] leading-relaxed text-white/58">{g.shortDescription}</p>
                </article>
              </FadeIn>
            ))}
          </div>
        )}
        <div className="mt-7 flex items-center justify-between">
          <p className="text-[11px] font-semibold tracking-wide text-white/35">Swipe or drag to discover more</p>
          <Link to="/explore?hidden=1" className="link-underline !text-gold-light">View all hidden gems <ArrowRight size={14} /></Link>
        </div>
      </div>
    </section>
  );
}

export function InspirationSection({ articles, loading }) {
  if (!loading && (!articles || !articles.length)) return null;
  const [lead, ...rest] = articles || [];
  return (
    <section className="bg-ivory py-20 sm:py-28 dark:bg-night">
      <div className="page-x">
        <SectionHead eyebrow="Travel inspiration" title="Read your way into" titleAccent="Sri Lanka" description="Field notes, slow itineraries and small discoveries from across the island." link="/stories" linkLabel="All travel stories" />
        {loading ? (
          <div className="mt-10 grid gap-6 lg:grid-cols-12"><div className="skeleton aspect-[16/11] rounded-[2rem] lg:col-span-7" /><div className="space-y-4 lg:col-span-5">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-28 rounded-3xl" />)}</div></div>
        ) : (
          <div className="mt-10 grid gap-6 lg:grid-cols-12 lg:gap-8">
            {lead && (
              <FadeIn className="lg:col-span-7">
                <Link to={`/stories/${lead.slug}`} className="group relative isolate block aspect-[16/11] overflow-hidden rounded-[2rem] bg-forest shadow-soft">
                  <img src={lead.imageUrl} alt={lead.title} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] group-hover:scale-105" />
                  <span className="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/35 to-transparent" />
                  <div className="absolute inset-x-6 bottom-6 sm:inset-x-8 sm:bottom-8">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-gold px-3 py-1 text-[10px] font-bold tracking-wider text-forest uppercase">{lead.category}</span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[10px] font-bold text-white backdrop-blur-md"><Clock size={11} /> {lead.readTime} min read</span>
                    </div>
                    <h3 className="mt-4 max-w-xl font-display text-[26px] leading-[1.08] font-extrabold text-white sm:text-[36px]">{lead.title}</h3>
                    <p className="mt-3 hidden max-w-lg text-sm leading-relaxed text-white/70 sm:line-clamp-2">{lead.excerpt}</p>
                    <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-gold-light transition-all group-hover:gap-3.5">Read the story <ArrowRight size={16} /></span>
                  </div>
                </Link>
              </FadeIn>
            )}
            <div className="flex flex-col gap-4 lg:col-span-5">
              {rest.slice(0, 4).map((a, i) => (
                <FadeIn key={a.slug} delay={i * 0.07} className="flex-1">
                  <Link to={`/stories/${a.slug}`} className="group flex h-full items-center gap-4 rounded-[1.6rem] border border-forest/7 bg-white p-3.5 shadow-[0_14px_40px_-32px_rgba(18,55,42,0.4)] transition-all duration-300 hover:-translate-y-0.5 hover:border-forest/15 hover:shadow-soft dark:border-white/8 dark:bg-night-soft">
                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-[1.15rem] sm:h-28 sm:w-32">
                      <img src={a.imageUrl} alt={a.title} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                    </div>
                    <div className="min-w-0 flex-1 py-1">
                      <p className="text-[10px] font-bold tracking-[0.16em] text-emerald uppercase dark:text-gold-light">{a.category} · {a.readTime} min</p>
                      <h3 className="mt-1.5 line-clamp-2 font-display text-[17px] leading-[1.2] font-extrabold transition-colors group-hover:text-emerald dark:group-hover:text-gold sm:text-[19px]">{a.title}</h3>
                      <p className="mt-1.5 hidden text-xs text-charcoal/50 sm:line-clamp-2 dark:text-ivory/50">{a.excerpt}</p>
                    </div>
                    <span className="mr-2 hidden h-9 w-9 shrink-0 place-items-center rounded-full bg-forest/5 text-forest transition group-hover:bg-gold group-hover:text-forest sm:grid dark:bg-white/8 dark:text-ivory"><ArrowUpRight size={16} /></span>
                  </Link>
                </FadeIn>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function PlannerCTA() {
  const demo = [
    { day: 'Day 01', place: 'Kandy', note: 'Temple of the Tooth', offset: 'lg:translate-x-6', rotate: 'lg:-rotate-2' },
    { day: 'Day 02', place: 'Nuwara Eliya', note: 'Gregory Lake', offset: 'lg:-translate-x-2', rotate: 'lg:rotate-1' },
    { day: 'Day 03', place: 'Ella', note: 'Nine Arch Bridge', offset: 'lg:translate-x-8', rotate: 'lg:-rotate-1' }
  ];
  return (
    <section className="bg-ivory pt-4 pb-20 sm:pb-28 dark:bg-night">
      <div className="page-x">
        <FadeIn>
          <div className="relative isolate overflow-hidden rounded-[2.2rem] bg-forest-deep px-6 py-12 text-white shadow-lift sm:rounded-[2.8rem] sm:px-12 sm:py-16 lg:px-16 lg:py-20">
            <img src="/images/planner-cta.webp" alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-45" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            <span className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-deep via-forest-deep/85 to-forest-deep/30" />
            <span className="pointer-events-none absolute -right-16 -bottom-24 -z-10 h-80 w-80 rounded-full bg-gold/20 blur-[90px]" />
            <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
              <div>
                <p className="eyebrow text-gold-light">Travel planner</p>
                <h2 className="mt-4 max-w-lg font-display text-[clamp(2.2rem,4.8vw,4rem)] leading-[0.98] font-extrabold tracking-[-0.045em]">Your Next Adventure <span className="text-gold-light">Starts Here.</span></h2>
                <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/68">Build your own Sri Lankan journey. Choose destinations, organise your days and create unforgettable travel memories — with a clear expense estimate as you go.</p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link to="/planner" className="btn-gold group px-7 py-3.5">Plan My Trip <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" /></Link>
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-white/55"><Sparkles size={14} className="text-gold-light" /> Free to use. Saves to your account.</span>
                </div>
              </div>
              <div className="relative mx-auto w-full max-w-md">
                <div className="absolute inset-x-8 top-8 bottom-8 rounded-[2rem] bg-gold/15 blur-2xl" aria-hidden="true" />
                <div className="relative space-y-3">
                  <div className="mb-4 flex items-center justify-between px-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-white/70"><CalendarDays size={14} className="text-gold-light" /> Example itinerary</span>
                    <span className="rounded-full border border-white/15 bg-white/8 px-3 py-1 text-[10px] font-bold text-white/65">3 days</span>
                  </div>
                  {demo.map((item, i) => (
                    <div key={item.day} className={`glass-dark flex items-center gap-4 rounded-[1.4rem] p-4 shadow-xl transition-transform duration-500 hover:!translate-x-0 hover:!rotate-0 ${item.offset} ${item.rotate}`}>
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gold font-display text-sm font-extrabold text-forest">{String(i + 1).padStart(2, '0')}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold tracking-[0.18em] text-gold-light uppercase">{item.day}</p>
                        <p className="mt-0.5 font-display text-base font-bold text-white">{item.place}</p>
                      </div>
                      <span className="hidden items-center gap-1.5 text-xs font-semibold text-white/60 sm:inline-flex"><MapPin size={13} /> {item.note}</span>
                    </div>
                  ))}
                  <p className="px-2 pt-2 text-[11px] leading-relaxed text-white/40">Example only. Add your own places and reorder each day freely — no travel times are calculated.</p>
                </div>
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

export { ArrowLeft, formatDate };
