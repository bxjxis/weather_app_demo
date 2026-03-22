function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i]![j] = dp[i - 1]![j - 1]!;
      } else {
        dp[i]![j] = 1 + Math.min(dp[i - 1]![j]!, dp[i]![j - 1]!, dp[i - 1]![j - 1]!);
      }
    }
  }

  return dp[m]![n]!;
}

export interface FuzzyMatch {
  original: string;
  corrected: string;
  distance: number;
  isCorrected: boolean;
}

const COMMON_CITIES = [
  'Paris', 'London', 'New York', 'Tokyo', 'Berlin', 'Madrid', 'Rome', 'Amsterdam',
  'Vienna', 'Prague', 'Budapest', 'Warsaw', 'Lisbon', 'Athens', 'Stockholm',
  'Copenhagen', 'Oslo', 'Helsinki', 'Dublin', 'Brussels', 'Zurich', 'Geneva',
  'Barcelona', 'Milan', 'Naples', 'Hamburg', 'Munich', 'Frankfurt', 'Cologne',
  'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio',
  'San Diego', 'Dallas', 'San Jose', 'Austin', 'Seattle', 'Denver', 'Boston',
  'Nashville', 'Portland', 'Las Vegas', 'Miami', 'Atlanta', 'Minneapolis',
  'Toronto', 'Montreal', 'Vancouver', 'Ottawa', 'Calgary', 'Edmonton',
  'Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Adelaide',
  'Beijing', 'Shanghai', 'Guangzhou', 'Shenzhen', 'Hong Kong',
  'Dubai', 'Abu Dhabi', 'Riyadh', 'Doha', 'Kuwait City',
  'Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Kolkata', 'Hyderabad',
  'Singapore', 'Kuala Lumpur', 'Bangkok', 'Jakarta', 'Manila', 'Ho Chi Minh City',
  'Cairo', 'Lagos', 'Nairobi', 'Johannesburg', 'Cape Town', 'Casablanca',
  'Buenos Aires', 'Sao Paulo', 'Rio de Janeiro', 'Lima', 'Bogota', 'Santiago',
  'Mexico City', 'Guadalajara', 'Monterrey',
  'Moscow', 'Saint Petersburg', 'Istanbul', 'Ankara', 'Tehran',
];

export function fuzzyCorrect(input: string): FuzzyMatch {
  const trimmed = input.trim();
  const lower = trimmed.toLowerCase();

  let best = trimmed;
  let bestDist = Infinity;

  const threshold = lower.length <= 5 ? 2 : lower.length <= 10 ? 3 : 4;

  for (const city of COMMON_CITIES) {
    const dist = levenshtein(lower, city.toLowerCase());
    if (dist < bestDist) {
      bestDist = dist;
      best = city;
    }
  }

  const isCorrected = bestDist > 0 && bestDist <= threshold;

  return {
    original: trimmed,
    corrected: isCorrected ? best : trimmed,
    distance: bestDist,
    isCorrected,
  };
}

export function detectInputType(input: string): 'zip' | 'city' {
  const zipPattern = /^\d{5}(-\d{4})?$/;
  const intlZip = /^[A-Z0-9]{3,8}(\s[A-Z0-9]{3,4})?$/i;
  if (zipPattern.test(input.trim()) || intlZip.test(input.trim())) return 'zip';
  return 'city';
}
