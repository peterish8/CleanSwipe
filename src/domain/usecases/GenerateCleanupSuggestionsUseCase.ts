import type { ISuggestionRepository } from '../repositories/ISuggestionRepository';
import type { IPhotoRepository } from '../repositories/IPhotoRepository';
import type { Suggestion } from '../models/Suggestion';

export class GenerateCleanupSuggestionsUseCase {
  constructor(
    private readonly photoRepository: IPhotoRepository,
    private readonly suggestionRepository: ISuggestionRepository,
  ) {}

  async execute(): Promise<void> {
    const now = new Date();
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() - 30);

    // Simplified: not category-aware yet, but prepares structure.
    const photos = await this.photoRepository.listByAlbum('', {
      includeArchived: false,
      includeDeleted: false,
    });

    const oldPhotos = photos.filter(
      (p) => new Date(p.createdAt) < cutoff && !p.isImportant,
    );

    if (oldPhotos.length === 0) {
      return;
    }

    const suggestion: Suggestion = {
      id: `sugg_${Date.now()}`,
      type: 'bulk_cleanup',
      title: 'Clean up older screenshots',
      description:
        'You have older screenshots that might no longer be needed.',
      photoIds: oldPhotos.map((p) => p.id),
      createdAt: now.toISOString(),
      appliedAt: null,
    };

    await this.suggestionRepository.saveSuggestions([suggestion]);
  }
}

