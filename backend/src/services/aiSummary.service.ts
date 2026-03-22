import { format } from 'date-fns';
import { generateAISummary } from '../external/ai/ai.client';
import { updateSessionAiSummary, SessionWithRelations } from '../repositories/weatherQuery.repository';
import { logger } from '../config/logger';

export const aiSummaryService = {
  async generateAndSave(session: SessionWithRelations): Promise<void> {
    if (!session.records.length) return;

    try {
      const dailyData = session.records.map((r) => ({
        date: format(r.targetDate, 'yyyy-MM-dd'),
        condition: r.weatherDescription,
        tempC: r.temperatureValue,
        humidity: r.humidity,
        windSpeed: r.windSpeed,
        dataSource: r.dataSource,
      }));

      const result = await generateAISummary({
        locationName: session.location.resolvedName,
        country: session.location.country,
        startDate: format(session.startDate, 'yyyy-MM-dd'),
        endDate: format(session.endDate, 'yyyy-MM-dd'),
        dailyData,
      });

      await updateSessionAiSummary(session.id, result.summary, result.model);
      logger.info('AI summary saved', { sessionId: session.id, model: result.model });
    } catch (err) {
      logger.warn('AI summary failed, skipping', { sessionId: session.id, err });
    }
  },
};
