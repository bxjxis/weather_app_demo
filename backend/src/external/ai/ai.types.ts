export interface AISummaryInput {
  locationName: string;
  country: string;
  startDate: string;
  endDate: string;
  dailyData: Array<{
    date: string;
    condition: string;
    tempC: number;
    humidity: number;
    windSpeed: number;
    dataSource: string;
  }>;
}

export interface AISummaryResult {
  summary: string;
  model: string;
}
