import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { ArrowUpRight, MapPin, Star, X } from 'lucide-react';
import { cn } from '../lib/api';

const CATEGORY_STYLE = {
  'beaches-coastal': { color: '#1F6B50', d: 'M3 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0' },
  'mountains-hiking': { color: '#2C6485', d: 'M3 19l6-11 4 7 2-4 6 8z' },
  waterfalls: { color: '#23808F', d: 'M12 3c3 4 5 7 5 10a5 5 0 0 1-10 0c0-3 2-6 5-10z' },
  'wildlife-safari': { color: '#A36A22', d: 'M12 13c3.3 0 5.5 2.2 5.5 4.3 0 1.6-1.6 2.1-3.2 1.6-1-.3-1.5-.5-2.3-.5s-1.3.2-2.3.5c-1.6.5-3.2 0-3.2-1.6C6.5 15.2 8.7 13 12 13zM5.5 10.5a1.7 2 0 1 0 0-.1M9.5 6.8a1.7 2 0 1 0 0-.1M14.5 6.8a1.7 2 0 1 0 0-.1M18.5 10.5a1.7 2 0 1 0 0-.1' },
  'historical-cultural': { color: '#8F563C', d: 'M3 21h18M5 21V10M9 21V10M15 21V10M19 21V10M3 10l9-6 9 6z' },
  'adventure-outdoor': { color: '#B08A45', d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2.2 4.8-4.8 2.2 2.2-4.8z' },
  'lakes-nature': { color: '#3C7650', d: 'M12 3l5 7h-3l4 6H6l4-6H7zM12 16v5' },
  'hidden-gems': { color: '#6A4B88', d: 'M6 4h12l3 5-9 11L3 9zM3 9h18' }
};

function markerIcon(categorySlug, active = false) {
  const s = CATEGORY_STYLE[categorySlug] || CATEGORY_STYLE['hidden-gems'];
  return L.divIcon({
    className: 'le-marker-wrap',
    html: `<div class="le-marker ${active ? 'is-active' : ''}" style="background:${s.color}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${s.d}"/></svg></div>`,
    iconSize: [38, 38],
    iconAnchor: [19, 34]
  });
}

export default function InteractiveMap({ destinations = [], showRoute = false, className = '', heightClass = 'h-[420px] sm:h-[540px]', scrollZoom = true }) {
  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const markersRef = useRef(new Map());
  const fittedRef = useRef(false);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return;
    const map = L.map(mapEl.current, {
      center: [7.6, 80.72], zoom: 7, minZoom: 6, maxZoom: 16, zoomControl: false,
      scrollWheelZoom: false, attributionControl: true, zoomSnap: 0.25
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
    }).addTo(map);
    if (scrollZoom) map.scrollWheelZoom.enable();
    else {
      map.on('click', () => map.scrollWheelZoom.enable());
      map.on('mouseout', () => map.scrollWheelZoom.disable());
    }
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    const t = setTimeout(() => map.invalidateSize(), 120);
    const onResize = () => map.invalidateSize();
    window.addEventListener('resize', onResize);
    return () => { clearTimeout(t); window.removeEventListener('resize', onResize); map.remove(); mapRef.current = null; layerRef.current = null; markersRef.current.clear(); fittedRef.current = false; };
  }, [scrollZoom]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    markersRef.current.clear();
    if (selected) setSelected(null);
    const valid = destinations.filter((d) => Number.isFinite(Number(d.latitude)) && Number.isFinite(Number(d.longitude)));
    valid.forEach((d) => {
      const marker = L.marker([Number(d.latitude), Number(d.longitude)], { icon: markerIcon(d.category.slug), title: d.name, keyboard: true, riseOnHover: true });
      marker.on('click', () => selectDestination(d));
      marker.addTo(layer);
      markersRef.current.set(d.id, marker);
    });
    if (showRoute && valid.length > 1) {
      L.polyline(
        valid.map((d) => [Number(d.latitude), Number(d.longitude)]),
        { color: '#C7A76C', weight: 3.5, opacity: 0.9, dashArray: '8 8' }
      ).addTo(layer);
    }
    if (valid.length && !fittedRef.current) {
      const bounds = L.latLngBounds(valid.map((d) => [Number(d.latitude), Number(d.longitude)]));
      map.fitBounds(bounds.pad(0.16), { maxZoom: 8, animate: false });
      fittedRef.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destinations]);

  function selectDestination(d) {
    const map = mapRef.current;
    markersRef.current.forEach((marker, id) => {
      const el = marker.getElement()?.querySelector('.le-marker');
      if (el) el.classList.toggle('is-active', id === d.id);
    });
    setSelected(d);
    if (map) map.flyTo([Number(d.latitude), Number(d.longitude)], Math.max(map.getZoom(), 9), { duration: 0.7 });
  }

  function closePreview() {
    setSelected(null);
    markersRef.current.forEach((marker) => marker.getElement()?.querySelector('.le-marker')?.classList.remove('is-active'));
  }

  return (
    <div className={cn('relative isolate overflow-hidden rounded-[2rem] border border-forest/10 bg-mist shadow-soft dark:border-white/10', className)}>
      <div ref={mapEl} className={cn('w-full', heightClass)} role="application" aria-label="Interactive map of Sri Lanka destinations" />
      {selected && (
        <div className="absolute inset-x-3 bottom-3 z-10 sm:inset-x-auto sm:bottom-5 sm:left-5 sm:w-[330px]">
          <div className="overflow-hidden rounded-3xl border border-white/60 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-night-soft/95">
            <div className="relative h-32 sm:h-36">
              <img src={selected.imageUrl} alt={selected.name} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/70 via-transparent to-transparent" />
              <button onClick={closePreview} aria-label="Close preview" className="absolute top-3 right-3 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-forest shadow-lg transition hover:bg-white"><X size={15} /></button>
              <span className="absolute bottom-3 left-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold text-forest uppercase tracking-wider backdrop-blur"><MapPin size={11} /> {selected.district.name}</span>
            </div>
            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg leading-tight font-extrabold">{selected.name}</h3>
                  <p className="mt-0.5 text-[11px] font-semibold text-charcoal/50 dark:text-ivory/50">{selected.category.name} · {selected.province.name} Province</p>
                </div>
                {selected.reviewCount > 0 && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gold/15 px-2 py-1 text-[11px] font-bold text-forest dark:text-gold-light"><Star size={11} className="fill-gold text-gold" />{selected.avgRating}</span>}
              </div>
              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-charcoal/65 dark:text-ivory/65">{selected.shortDescription}</p>
              <Link to={`/destinations/${selected.slug}`} className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-emerald transition hover:gap-2.5 dark:text-gold-light">Explore {selected.name} <ArrowUpRight size={14} /></Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
