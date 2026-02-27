import type { IPhotoRepository } from '../repositories/IPhotoRepository';
import type { ISwipeActionRepository } from '../repositories/ISwipeActionRepository';
import type { SwipeActionType } from '../models/SwipeAction';

export class ApplySwipeActionUseCase {
  constructor(
    private readonly photoRepository: IPhotoRepository,
    private readonly swipeActionRepository: ISwipeActionRepository,
  ) {}

  async execute(params: {
    photoId: string;
    albumId: string;
    categoryId?: string;
    action: SwipeActionType;
    sessionId?: string;
  }): Promise<void> {
    const { photoId, albumId, categoryId, action, sessionId } = params;

    if (action === 'DELETE') {
      await this.photoRepository.markDeleted(photoId);
    } else if (action === 'ARCHIVE') {
      await this.photoRepository.markArchived(photoId);
    } else if (action === 'IMPORTANT') {
      await this.photoRepository.markImportant(photoId, true);
    }

    await this.swipeActionRepository.record({
      id: `swipe_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      photoId,
      albumId,
      categoryId,
      action,
      sessionId,
      createdAt: new Date().toISOString(),
    });
  }
}

