import axios from 'axios';
import { config } from '../../config';
import { AISummaryInput, AISummaryResult } from './ai.types';
import { logger } from '../../config/logger';

function buildPrompt(input: AISummaryInput): string {
  const rows = input.dailyData
    .map(
      (d) =>
        `${d.date}: ${d.condition}, ${d.tempC}°C, humidity ${d.humidity}%, wind ${d.windSpeed} m/s (${d.dataSource})`,
    )
    .join('\n');

  return (
    `You are a helpful travel assistant. Based on the weather data below for ` +
    `${input.locationName}, ${input.country} (${input.startDate} to ${input.endDate}), ` +
    `write a concise 3-4 sentence travel/climate summary with practical advice. ` +
    `Keep it friendly and informative.\n\nWeather Data:\n${rows}`
  );
}

async function callOpenAI(prompt: string): Promise<string> {
  if (!config.ai.openaiApiKey) throw new Error('OPENAI_API_KEY not set');

  const { data } = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model: config.ai.model,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 300,
      temperature: 0.7,
    },
    {
      headers: { Authorization: `Bearer ${config.ai.openaiApiKey}` },
      timeout: 30_000,
    },
  );

  return data.choices[0]?.message?.content?.trim() ?? '';
}

async function callGemini(prompt: string): Promise<string> {
  if (!config.ai.geminiApiKey) throw new Error('GEMINI_API_KEY not set');

  // Use x-goog-api-key header — keeps the key out of the URL (and therefore out of
  // proxy logs, nginx access logs, and axios error logs).
  const { data } = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/${config.ai.model}:generateContent`,
    {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 300, temperature: 0.7 },
    },
    {
      headers: { 'x-goog-api-key': config.ai.geminiApiKey },
      timeout: 30_000,
    },
  );

  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
}

export async function generateAISummary(input: AISummaryInput): Promise<AISummaryResult> {
  const prompt = buildPrompt(input);

  try {
    let summary: string;
    if (config.ai.provider === 'gemini') {
      summary = await callGemini(prompt);
    } else {
      summary = await callOpenAI(prompt);
    }

    return { summary, model: config.ai.model };
  } catch (err) {
    logger.warn('AI summary generation failed', { err });
    throw err;
  }
}
