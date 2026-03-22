/**
 * Maps OpenWeatherMap icon codes (e.g. "01d", "10n") to UI metadata.
 * OWM icon reference: https://openweathermap.org/weather-conditions
 */

export interface WeatherIconMeta {
  emoji: string;        // emoji fallback
  label: string;        // human-readable condition label
  bgClass: string;      // Tailwind bg gradient class for ForecastStrip tiles
}

const iconMap: Record<string, WeatherIconMeta> = {
  '01d': { emoji: '☀️',  label: 'Clear sky',        bgClass: 'from-amber-500/20 to-yellow-400/10' },
  '01n': { emoji: '🌙',  label: 'Clear night',       bgClass: 'from-indigo-800/30 to-slate-800/10' },
  '02d': { emoji: '⛅',  label: 'Few clouds',        bgClass: 'from-sky-500/20 to-blue-400/10' },
  '02n': { emoji: '🌤',  label: 'Few clouds',        bgClass: 'from-indigo-700/30 to-slate-700/10' },
  '03d': { emoji: '🌥',  label: 'Scattered clouds',  bgClass: 'from-slate-500/20 to-slate-400/10' },
  '03n': { emoji: '🌥',  label: 'Scattered clouds',  bgClass: 'from-slate-600/20 to-slate-500/10' },
  '04d': { emoji: '☁️',  label: 'Overcast',          bgClass: 'from-slate-600/30 to-slate-500/10' },
  '04n': { emoji: '☁️',  label: 'Overcast',          bgClass: 'from-slate-700/30 to-slate-600/10' },
  '09d': { emoji: '🌧',  label: 'Shower rain',       bgClass: 'from-blue-700/30 to-cyan-600/10' },
  '09n': { emoji: '🌧',  label: 'Shower rain',       bgClass: 'from-blue-800/30 to-cyan-700/10' },
  '10d': { emoji: '🌦',  label: 'Rain',              bgClass: 'from-blue-600/30 to-sky-500/10' },
  '10n': { emoji: '🌧',  label: 'Rain',              bgClass: 'from-blue-700/30 to-sky-600/10' },
  '11d': { emoji: '⛈',  label: 'Thunderstorm',      bgClass: 'from-violet-800/30 to-purple-700/10' },
  '11n': { emoji: '⛈',  label: 'Thunderstorm',      bgClass: 'from-violet-900/30 to-purple-800/10' },
  '13d': { emoji: '❄️',  label: 'Snow',              bgClass: 'from-cyan-300/20 to-blue-200/10' },
  '13n': { emoji: '❄️',  label: 'Snow',              bgClass: 'from-cyan-400/20 to-blue-300/10' },
  '50d': { emoji: '🌫',  label: 'Mist / Fog',        bgClass: 'from-slate-500/30 to-gray-400/10' },
  '50n': { emoji: '🌫',  label: 'Mist / Fog',        bgClass: 'from-slate-600/30 to-gray-500/10' },
};

/** Fallback for unknown / missing codes. */
const FALLBACK: WeatherIconMeta = {
  emoji: '🌡',
  label: 'Weather data',
  bgClass: 'from-slate-700/30 to-slate-600/10',
};

/**
 * Returns icon metadata for a given OWM icon code.
 * Always returns a valid object even for unknown codes.
 */
export function getWeatherIcon(iconCode: string | null | undefined): WeatherIconMeta {
  if (!iconCode) return FALLBACK;
  return iconMap[iconCode] ?? FALLBACK;
}

/** OWM icon image URL (2x resolution). */
export function owmIconUrl(iconCode: string): string {
  return `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
}