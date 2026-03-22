import { owmClient } from './owm.client';
import { OWMHistoricalResponse, OWMHourlyData } from './owm.types';
import { toUnixSeconds } from '../../utils/dateUtils';

export async function fetchHistoricalWeather(
  lat: number,
  lon: number,
  date: Date,
  units: string,
): Promise<OWMHourlyData> {
  const dtMidnightUtc = toUnixSeconds(date);

  const { data } = await owmClient.get<OWMHistoricalResponse>(
    '/data/3.0/onecall/timemachine',
    {
      params: { lat, lon, dt: dtMidnightUtc, units },
    },
  );

  const hourlyData = data.data;

  // Pick the entry closest to noon (12:00 UTC)
  const noonTs = dtMidnightUtc + 12 * 3600;
  const best = hourlyData.reduce((prev, curr) =>
    Math.abs(curr.dt - noonTs) < Math.abs(prev.dt - noonTs) ? curr : prev,
  );

  return best;
}
