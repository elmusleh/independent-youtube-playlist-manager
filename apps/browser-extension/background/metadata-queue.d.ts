export const METADATA_QUEUE_KEY: string;
export const METADATA_UPDATED_AT_KEY: string;
export const METADATA_ALARM_NAME: string;
export function enqueueMetadataIds(videoIds: string[]): Promise<number>;
export function processMetadataQueueBatch(): Promise<{
  processed: number;
  fetched: number;
  remaining: number;
  paused?: boolean;
}>;
export function drainMetadataQueue(): Promise<void>;
export function registerBackgroundMetadataListeners(): void;
