import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import * as MediaLibrary from 'expo-media-library';
import { PhotoRepositoryImpl } from '../data/repositories/PhotoRepositoryImpl';

const RECYCLE_PURGE_TASK = 'cleanswipe-recycle-purge-task';
const RECYCLE_RETENTION_DAYS = 30;

TaskManager.defineTask(RECYCLE_PURGE_TASK, async () => {
  try {
    const repo = new PhotoRepositoryImpl();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - RECYCLE_RETENTION_DAYS);
    const cutoffIso = cutoff.toISOString();

    const db = await repo['getDb']?.();
    if (!db) {
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }

    const rows = await db.getAllAsync<{
      id: string;
      uri: string;
      createdAt: string;
    }>(
      `
        SELECT id, uri, createdAt
        FROM photos
        WHERE isDeleted = 1 AND createdAt < ?
      `,
      [cutoffIso],
    );

    if (rows.length === 0) {
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }

    for (const row of rows) {
      try {
        await MediaLibrary.deleteAssetsAsync([row.id]);
      } catch {
        // Ignore deletion errors to avoid failing the entire task.
      }
    }

    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export async function registerRecyclePurgeTask(): Promise<void> {
  await BackgroundFetch.registerTaskAsync(RECYCLE_PURGE_TASK, {
    minimumInterval: 60 * 60 * 24,
    stopOnTerminate: false,
    startOnBoot: true,
  });
}

