import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Expand, MapPin, X } from 'lucide-react';
import WeatherCard from './WeatherCard';
import { formatLKR } from '../../lib/api';

export function Gallery({ images = [], name }) {
  const [index, setIndex] = useState(null);
  const shots = images.slice(0, 5);
  useEffect(() => {
    if (index === null) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setIndex(null);
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % shots.length);
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + shots.length) % shots.length);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [index, shots.length]);
  if (!shots.length) return null;
  const single = shots.length === 1;
  const span = (i) => {
    if (single) return 'col-span-1';
    if (i === 0) return 'col-span-2 row-span-2';
    if (shots.length === 2) return 'col-span-2 row-span-2';
    if (shots.length === 3 && i === 2) return 'col-span-2';
    if (shots.length === 4 && i === 3) return 'col-span-2 sm:col-span-1';
    return '';
  };
  return (
    <section>
      <p className="eyebrow">Moments in frames</p>
      <h2 className="mt-3 font-display text-[clamp(1.8rem,3.2vw,2.6rem)] leading-tight font-extrabold tracking-[-0.035em]">A closer look at {name}</h2>
      <div className={single ? 'mt-6 grid grid-cols-1 gap-3' : 'mt-6 grid auto-rows-[140px] grid-cols-2 gap-3 sm:auto-rows-[175px] sm:grid-cols-4'}>
        {shots.map((src, i) => (
          <button key={`${src}-${i}`} onClick={() => setIndex(i)} className={`group relative overflow-hidden rounded-[1.4rem] bg-mist dark:bg-white/5 ${span(i)} ${single ? 'aspect-[16/8] w-full' : ''}`} aria-label={`Open photo ${i + 1} of ${name}`}>
            <img src={src} alt={`${name} photo ${i + 1}`} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-[1.1s] group-hover:scale-105" />
            <span className="absolute inset-0 bg-forest-deep/0 transition-colors duration-300 group-hover:bg-forest-deep/25" />
            <span className="absolute right-3 bottom-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-forest opacity-0 shadow-lg backdrop-blur transition-all duration-300 group-hover:opacity-100"><Expand size={15} /></span>
          </button>
        ))}
      </div>
      <AnimatePresence>
        {index !== null && (
          <motion.div className="fixed inset-0 z-[2000] flex flex-col bg-black/95 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label={`${name} photo gallery`}>
            <div className="flex items-center justify-between px-5 py-4 text-white sm:px-8">
              <p className="text-sm font-bold">{name} <span className="ml-2 font-medium text-white/50">{index + 1} / {shots.length}</span></p>
              <button onClick={() => setIndex(null)} aria-label="Close gallery" className="grid h-10 w-10 place-items-center rounded-full bg-white/10 transition hover:bg-white/20"><X size={20} /></button>
            </div>
            <div className="relative flex flex-1 items-center justify-center px-4 pb-8 sm:px-20">
              <button onClick={() => setIndex((i) => (i - 1 + shots.length) % shots.length)} aria-label="Previous photo" className="absolute left-3 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-gold hover:text-forest sm:left-7"><ChevronLeft size={22} /></button>
              <motion.img key={shots[index]} src={shots[index]} alt={`${name} photo ${index + 1}`} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }} className="max-h-[80vh] max-w-full rounded-2xl object-contain shadow-2xl" />
              <button onClick={() => setIndex((i) => (i + 1) % shots.length)} aria-label="Next photo" className="absolute right-3 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-gold hover:bg-gold hover:text-forest sm:right-7"><ChevronRight size={22} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export function NearbyList({ items = [] }) {
  if (!items.length) return null;
  return (
    <section>
      <p className="eyebrow">Keep exploring</p>
      <h2 className="mt-3 font-display text-[clamp(1.8rem,3.2vw,2.6rem)] leading-tight font-extrabold tracking-[-0.035em]">Nearby places</h2>
      <p className="mt-2 text-sm text-charcoal/55 dark:text-ivory/55">Estimated road distances and driving times from this destination (terrain-adjusted for Sri Lanka roads).</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {items.map((d) => (
          <Link key={d.id} to={`/destinations/${d.slug}`} className="group flex items-center gap-4 rounded-[1.4rem] border border-forest/7 bg-white p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-forest/20 hover:shadow-soft dark:border-white/8 dark:bg-night-soft">
            <img src={d.imageUrl} alt={d.name} loading="lazy" className="h-[76px] w-[88px] shrink-0 rounded-2xl object-cover" />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold tracking-[0.15em] text-emerald uppercase dark:text-gold-light">
                {d.route ? `~${d.route.roadKm} km · ~${d.route.driveLabel} drive` : `${d.distanceKm} km away`} · {d.district.name}
              </p>
              <h3 className="mt-1 truncate font-display text-[17px] font-extrabold transition-colors group-hover:text-emerald dark:group-hover:text-gold">{d.name}</h3>
              <p className="mt-0.5 line-clamp-1 text-xs text-charcoal/50 dark:text-ivory/50">{d.category.name}</p>
            </div>
            <span className="mr-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-forest/5 text-forest transition group-hover:bg-gold"><ArrowUpRight size={16} /></span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function InfoSidebar({ destination: d }) {
  return (
    <aside className="space-y-5 lg:sticky lg:top-24">
      <div className="card overflow-hidden">
        <div className="border-b border-forest/7 bg-sand/50 px-5 py-4 dark:border-white/8 dark:bg-white/[0.03]">
          <h2 className="font-display text-lg font-extrabold">At a glance</h2>
        </div>
        <div className="space-y-4 p-5">
          <div className="flex gap-3">
            <CalendarDays size={18} className="mt-0.5 shrink-0 text-emerald dark:text-gold" />
            <div><p className="text-[10px] font-bold tracking-wider text-charcoal/45 uppercase dark:text-ivory/45">Best time to visit</p><p className="mt-1 text-[13px] leading-relaxed font-medium">{d.bestTime || 'Not verified — check locally.'}</p></div>
          </div>
          <div className="flex gap-3">
            <MapPin size={18} className="mt-0.5 shrink-0 text-emerald dark:text-gold" />
            <div><p className="text-[10px] font-bold tracking-wider text-charcoal/45 uppercase dark:text-ivory/45">Location</p><p className="mt-1 text-[13px] font-medium">{d.district.name} District, {d.province.name} Province</p><p className="mt-0.5 text-[11px] text-charcoal/45 dark:text-ivory/45">{Number(d.latitude).toFixed(4)}° N, {Number(d.longitude).toFixed(4)}° E</p></div>
          </div>
        </div>
      </div>
      <WeatherCard latitude={d.latitude} longitude={d.longitude} />
    </aside>
  );
}
