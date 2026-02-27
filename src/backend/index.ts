import { AlbumRepositoryImpl } from '../data/repositories/AlbumRepositoryImpl';
import { PhotoRepositoryImpl } from '../data/repositories/PhotoRepositoryImpl';
import { CategoryRepositoryImpl } from '../data/repositories/CategoryRepositoryImpl';
import { SwipeActionRepositoryImpl } from '../data/repositories/SwipeActionRepositoryImpl';
import { SuggestionRepositoryImpl } from '../data/repositories/SuggestionRepositoryImpl';
import { ScanServiceImpl } from '../data/scanner/ScanServiceImpl';
import { ScanAndIngestAllUseCase } from '../domain/usecases/ScanAndIngestAllUseCase';
import { ScanAlbumUseCase } from '../domain/usecases/ScanAlbumUseCase';
import { ApplySwipeActionUseCase } from '../domain/usecases/ApplySwipeActionUseCase';
import { GenerateStatsUseCase } from '../domain/usecases/GenerateStatsUseCase';
import { StartSwipeSessionUseCase } from '../domain/usecases/StartSwipeSessionUseCase';
import { UndoLastSwipeUseCase } from '../domain/usecases/UndoLastSwipeUseCase';
import { GenerateCleanupSuggestionsUseCase } from '../domain/usecases/GenerateCleanupSuggestionsUseCase';

const albumRepo = new AlbumRepositoryImpl();
const photoRepo = new PhotoRepositoryImpl();
const categoryRepo = new CategoryRepositoryImpl();
const swipeRepo = new SwipeActionRepositoryImpl();
const suggestionRepo = new SuggestionRepositoryImpl();
const scanService = new ScanServiceImpl();

export async function triggerManualScan(): Promise<void> {
  const useCase = new ScanAndIngestAllUseCase(
    scanService,
    albumRepo,
    photoRepo,
  );
  await useCase.execute();
}

export async function scanAlbum(albumId: string): Promise<void> {
  const useCase = new ScanAlbumUseCase(
    scanService,
    albumRepo,
    photoRepo,
  );
  await useCase.execute(albumId);
}

export async function getAlbums() {
  return albumRepo.getAll();
}

export async function getAlbumDetail(id: string) {
  const album = await albumRepo.getById(id);
  if (!album) return null;
  const photos = await photoRepo.listByAlbum(id);
  return { album, photos };
}

export async function getStats() {
  const useCase = new GenerateStatsUseCase(photoRepo);
  return useCase.execute();
}

export async function startSwipeSession(params: {
  albumId?: string;
  categoryId?: string;
}) {
  const useCase = new StartSwipeSessionUseCase(photoRepo);
  return useCase.execute(params);
}

export async function swipePhoto(params: {
  photoId: string;
  albumId: string;
  categoryId?: string;
  action: 'KEEP' | 'DELETE' | 'ARCHIVE' | 'IMPORTANT';
  sessionId?: string;
}): Promise<void> {
  const useCase = new ApplySwipeActionUseCase(photoRepo, swipeRepo);
  await useCase.execute(params);
}

export async function undoLastSwipe(photoId: string): Promise<void> {
  const useCase = new UndoLastSwipeUseCase(photoRepo, swipeRepo);
  await useCase.execute(photoId);
}

export async function getCategories() {
  return categoryRepo.getAll();
}

export async function createCategory(input: {
  name: string;
  description: string;
  kind: 'builtIn' | 'user';
}) {
  return categoryRepo.create(input);
}

export async function updateCategory(
  id: string,
  input: Partial<{ name: string; description: string; kind: 'builtIn' | 'user' }>,
) {
  return categoryRepo.update(id, input);
}

export async function addCategoryExamples(
  categoryId: string,
  photoIds: string[],
): Promise<void> {
  await categoryRepo.addExamples(categoryId, photoIds);
}

export async function getSuggestions() {
  return suggestionRepo.listActive();
}

export async function applySuggestion(id: string): Promise<void> {
  await suggestionRepo.markApplied(id);
}

export async function generateCleanupSuggestions(): Promise<void> {
  const useCase = new GenerateCleanupSuggestionsUseCase(
    photoRepo,
    suggestionRepo,
  );
  await useCase.execute();
}

