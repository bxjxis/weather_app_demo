export interface OWMCoord {
  lat: number;
  lon: number;
}

export interface OWMWeatherCondition {
  id: number;
  main: string;
  description: string;
  icon: string;
}

export interface OWMCurrentResponse {
  coord: OWMCoord;
  weather: OWMWeatherCondition[];
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    pressure: number;
    humidity: number;
  };
  visibility: number;
  wind: {
    speed: number;
    deg?: number;
    gust?: number;
  };
  clouds: { all: number };
  rain?: { '1h'?: number; '3h'?: number };
  snow?: { '1h'?: number; '3h'?: number };
  dt: number;
  sys: {
    sunrise: number;
    sunset: number;
    country: string;
  };
  name: string;
}

export interface OWMForecastItem {
  dt: number;
  main: {
    temp: number;
    feels_like: number;
    pressure: number;
    humidity: number;
  };
  weather: OWMWeatherCondition[];
  clouds: { all: number };
  wind: { speed: number; deg?: number; gust?: number };
  visibility?: number;
  rain?: { '3h'?: number };
  snow?: { '3h'?: number };
  dt_txt: string;
}

export interface OWMForecastResponse {
  list: OWMForecastItem[];
  city: {
    coord: OWMCoord;
    sunrise: number;
    sunset: number;
    country: string;
    name: string;
  };
}

export interface OWMHourlyData {
  dt: number;
  temp: number;
  feels_like: number;
  pressure: number;
  humidity: number;
  dew_point: number;
  uvi: number;
  clouds: number;
  visibility?: number;
  wind_speed: number;
  wind_deg?: number;
  wind_gust?: number;
  weather: OWMWeatherCondition[];
  rain?: { '1h'?: number };
  snow?: { '1h'?: number };
}

export interface OWMHistoricalResponse {
  lat: number;
  lon: number;
  timezone: string;
  data: OWMHourlyData[];
}

export interface OWMGeoResult {
  name: string;
  lat: number;
  lon: number;
  country: string;
  state?: string;
  local_names?: Record<string, string>;
}

export interface OWMZipResult {
  zip: string;
  name: string;
  lat: number;
  lon: number;
  country: string;
}

export interface OWMForecastDailyItem {
  dt: number;
  sunrise: number;
  sunset: number;
  temp: { day: number; min: number; max: number; night: number; eve: number; morn: number };
  feels_like: { day: number; night: number; eve: number; morn: number };
  pressure: number;
  humidity: number;
  weather: OWMWeatherCondition[];
  speed: number;
  deg?: number;
  gust?: number;
  clouds: number;
  rain?: number;
  snow?: number;
  uvi: number;
}

export interface OWMForecastDailyResponse {
  list: OWMForecastDailyItem[];
  city: {
    coord: OWMCoord;
    sunrise: number;
    sunset: number;
    country: string;
    name: string;
  };
}
