import type { Suggestion } from '../../models/Suggestion';
import type { IPhotoRepository } from '../../repositories/IPhotoRepository';
import type { ISuggestionRepository } from '../../repositories/ISuggestionRepository';
import { GenerateCleanupSuggestionsUseCase } from '../GenerateCleanupSuggestionsUseCase';

class InMemoryPhotoRepo implements IPhotoRepository {
  constructor(private photos: any[]) {}

  upsertMany = jest.fn();
  getById = jest.fn();
  listByAlbum = jest.fn().mockResolvedValue(this.photos);
  listByAlbumCategory = jest.fn();
  listNew = jest.fn();
  markDeleted = jest.fn();
  markArchived = jest.fn();
  markImportant = jest.fn();
}

class InMemorySuggestionRepo implements ISuggestionRepository {
  saved: Suggestion[] = [];

  async saveSuggestions(list: Suggestion[]): Promise<void> {
    this.saved.push(...list);
  }

  listActive = jest.fn();
  markApplied = jest.fn();
}

describe('GenerateCleanupSuggestionsUseCase', () => {
  it('creates a suggestion when there are old, non-important photos', async () => {
    const oldDate = new Date();
    oldDate.setDate(oldDate.getDate() - 40);

    const photos = [
      {
        id: 'p1',
        createdAt: oldDate.toISOString(),
        isImportant: false,
      },
    ];

    const photoRepo = new InMemoryPhotoRepo(photos as any);
    const suggRepo = new InMemorySuggestionRepo();

    const useCase = new GenerateCleanupSuggestionsUseCase(
      photoRepo,
      suggRepo,
    );

    await useCase.execute();

    expect(suggRepo.saved.length).toBe(1);
    expect(suggRepo.saved[0].photoIds).toContain('p1');
  });
}
);

