import { youtubeClient } from './youtube.client';
import { YouTubeSearchResponse, VideoResult } from './youtube.types';

export async function searchYouTube(
  query: string,
  maxResults = 5,
): Promise<VideoResult[]> {
  const { data } = await youtubeClient.get<YouTubeSearchResponse>('/search', {
    params: {
      part: 'snippet',
      q: query,
      type: 'video',
      maxResults,
      relevanceLanguage: 'en',
      safeSearch: 'moderate',
    },
  });

  return data.items.map((item) => ({
    videoId: item.id.videoId,
    title: item.snippet.title,
    description: item.snippet.description,
    channelTitle: item.snippet.channelTitle,
    thumbnailUrl:
      item.snippet.thumbnails.high?.url ??
      item.snippet.thumbnails.medium?.url ??
      item.snippet.thumbnails.default?.url ??
      '',
    publishedAt: item.snippet.publishedAt,
    watchUrl: `https://www.youtube.com/watch?v=${item.id.videoId}`,
  }));
}
