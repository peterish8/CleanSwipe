import type { IPhotoRepository } from '../repositories/IPhotoRepository';

export interface SwipeSession {
  id: string;
  photoIds: string[];
}

export class StartSwipeSessionUseCase {
  constructor(private readonly photoRepository: IPhotoRepository) {}

  async execute(params: {
    albumId?: string;
    categoryId?: string;
    limit?: number;
  }): Promise<SwipeSession> {
    const sessionId = `session_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    const limit = params.limit ?? 100;

    let photos;
    if (params.albumId && params.categoryId) {
      photos = await this.photoRepository.listByAlbumCategory(
        params.albumId,
        params.categoryId,
        { limit },
      );
    } else if (params.albumId) {
      photos = await this.photoRepository.listByAlbum(params.albumId, {
        limit,
      });
    } else {
      // Fallback: not scoped, return empty; can be enhanced later.
      photos = [];
    }

    return {
      id: sessionId,
      photoIds: photos.map((p) => p.id),
    };
  }
}

