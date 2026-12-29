import { useEffect, useState } from 'react';
import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSun, Droplets, Sun, Wind } from 'lucide-react';
import { formatDate } from '../../lib/api';

const CODES = {
  0: ['Clear sky', Sun], 1: ['Mainly clear', CloudSun], 2: ['Partly cloudy', CloudSun], 3: ['Overcast', Cloud],
  45: ['Fog', CloudFog], 48: ['Rime fog', CloudFog], 51: ['Light drizzle', CloudRain], 53: ['Drizzle', CloudRain], 55: ['Heavy drizzle', CloudRain],
  61: ['Light rain', CloudRain], 63: ['Rain', CloudRain], 65: ['Heavy rain', CloudRain], 80: ['Rain showers', CloudRain], 81: ['Rain showers', CloudRain], 82: ['Heavy showers', CloudRain],
  95: ['Thunderstorm', CloudLightning], 96: ['Thunderstorm', CloudLightning], 99: ['Thunderstorm', CloudLightning]
};
const describe = (code) => CODES[code] || ['Mixed conditions', Cloud];

export default function WeatherCard({ latitude, longitude }) {
  const [state, setState] = useState({ loading: true, data: null, error: false });
  useEffect(() => {
    if (!Number.isFinite(Number(latitude)) || !Number.isFinite(Number(longitude))) return;
    const ctrl = new AbortController();
    setState({ loading: true, data: null, error: false });
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4`;
    fetch(url, { signal: ctrl.signal })
      .then((r) => { if (!r.ok) throw new Error('weather'); return r.json(); })
      .then((data) => setState({ loading: false, data, error: false }))
      .catch((e) => { if (e.name !== 'AbortError') setState({ loading: false, data: null, error: true }); });
    return () => ctrl.abort();
  }, [latitude, longitude]);

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base font-extrabold">Weather right now</h3>
        <span className="text-[10px] font-bold tracking-wider text-charcoal/40 uppercase dark:text-ivory/40">Live forecast</span>
      </div>
      {state.loading ? (
        <div className="mt-4 space-y-3"><div className="skeleton h-14 w-32 rounded-2xl" /><div className="skeleton h-3 w-full rounded-full" /><div className="skeleton h-16 w-full rounded-2xl" /></div>
      ) : state.error || !state.data ? (
        <p className="mt-3 text-xs leading-relaxed text-charcoal/55 dark:text-ivory/55">Live weather is unavailable right now. Check a local forecast before you travel.</p>
      ) : (() => {
        const c = state.data.current;
        const [label, Icon] = describe(c.weather_code);
        return (
          <>
            <div className="mt-3 flex items-center gap-4">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald/10 text-emerald dark:bg-gold/10 dark:text-gold"><Icon size={28} /></span>
              <div>
                <p className="font-display text-4xl leading-none font-extrabold">{Math.round(c.temperature_2m)}°<span className="text-lg font-bold text-charcoal/40 dark:text-ivory/40">C</span></p>
                <p className="mt-1 text-xs font-semibold text-charcoal/60 dark:text-ivory/60">{label} · feels like {Math.round(c.apparent_temperature)}°</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-4 border-t border-forest/7 pt-3 text-[11px] font-semibold text-charcoal/55 dark:border-white/8 dark:text-ivory/55">
              <span className="inline-flex items-center gap-1.5"><Droplets size={13} className="text-emerald dark:text-gold" /> {c.relative_humidity_2m}% humidity</span>
              <span className="inline-flex items-center gap-1.5"><Wind size={13} className="text-emerald dark:text-gold" /> {Math.round(c.wind_speed_10m)} km/h wind</span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {state.data.daily.time.slice(1, 4).map((t, i) => {
                const idx = i + 1;
                const [dLabel, DIcon] = describe(state.data.daily.weather_code[idx]);
                return (
                  <div key={t} className="rounded-2xl bg-forest/[0.035] px-2 py-3 text-center dark:bg-white/5" title={dLabel}>
                    <p className="text-[10px] font-bold tracking-wide text-charcoal/45 uppercase dark:text-ivory/45">{formatDate(t, { weekday: 'short' })}</p>
                    <DIcon size={18} className="mx-auto mt-1.5 text-emerald dark:text-gold" />
                    <p className="mt-1.5 text-[11px] font-bold">{Math.round(state.data.daily.temperature_2m_max[idx])}° <span className="font-medium text-charcoal/40 dark:text-ivory/40">{Math.round(state.data.daily.temperature_2m_min[idx])}°</span></p>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-[10px] text-charcoal/40 dark:text-ivory/40">Forecast data by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline">Open-Meteo</a>. Weather changes quickly in the hills.</p>
          </>
        );
      })()}
    </div>
  );
}
