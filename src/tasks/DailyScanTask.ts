import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import { ScanServiceImpl } from '../data/scanner/ScanServiceImpl';
import { ScanAndIngestAllUseCase } from '../domain/usecases/ScanAndIngestAllUseCase';
import { AlbumRepositoryImpl } from '../data/repositories/AlbumRepositoryImpl';
import { PhotoRepositoryImpl } from '../data/repositories/PhotoRepositoryImpl';
import { ClassifyUnclassifiedPhotosUseCase } from '../domain/usecases/ClassifyUnclassifiedPhotosUseCase';
import { ClassificationEngineImpl } from '../ml/engine/ClassificationPipeline';

const DAILY_SCAN_TASK = 'cleanswipe-daily-scan-task';

TaskManager.defineTask(DAILY_SCAN_TASK, async () => {
  try {
    const scanUseCase = new ScanAndIngestAllUseCase(
      new ScanServiceImpl(),
      new AlbumRepositoryImpl(),
      new PhotoRepositoryImpl(),
    );
    await scanUseCase.execute();

    const classifyUseCase = new ClassifyUnclassifiedPhotosUseCase(
      new PhotoRepositoryImpl(),
      new ClassificationEngineImpl(),
    );
    await classifyUseCase.execute();

    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export async function registerDailyScanTask(): Promise<void> {
  await BackgroundFetch.registerTaskAsync(DAILY_SCAN_TASK, {
    minimumInterval: 60 * 60 * 24,
    stopOnTerminate: false,
    startOnBoot: true,
  });
}

