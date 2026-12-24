export interface ScrapedPlaylistItem {
  id: string;
  title: string;
  channel: string;
  durationLabel: string;
}

export function extractYouTubePlaylistId(rawUrl: string | undefined | null): string | null;
export function cleanYouTubePlaylistTitle(
  rawTitle: string | undefined | null,
  fallback?: string
): string;
export function normalizeScrapedPlaylistItems(rawResult: unknown): ScrapedPlaylistItem[];
export function extractPlaylistVideosFromInitialData(data: unknown): {
  title: string;
  videos: ScrapedPlaylistItem[];
};
export function parsePlaylistHtml(html: string): {
  title: string;
  videos: ScrapedPlaylistItem[];
};
export function fetchYouTubePlaylistPage(playlistId: string): Promise<{
  title: string;
  videos: ScrapedPlaylistItem[];
}>;
