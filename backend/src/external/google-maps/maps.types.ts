export interface MapsEmbedOptions {
  lat: number;
  lon: number;
  zoom?: number;
  mapType?: 'roadmap' | 'satellite' | 'terrain';
  locationName?: string;
}

export interface MapsEmbedResult {
  embedUrl: string;
  location: {
    name: string;
    latitude: number;
    longitude: number;
  };
}
