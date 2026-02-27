import type { IPhotoRepository } from '../repositories/IPhotoRepository';
import type { ISwipeActionRepository } from '../repositories/ISwipeActionRepository';

export class UndoLastSwipeUseCase {
  constructor(
    private readonly photoRepository: IPhotoRepository,
    private readonly swipeActionRepository: ISwipeActionRepository,
  ) {}

  async execute(photoId: string): Promise<void> {
    const [last] = await this.swipeActionRepository.getRecentByPhoto(
      photoId,
      1,
    );
    if (!last) return;

    if (last.action === 'DELETE') {
      await this.photoRepository.markDeleted(photoId);
    } else if (last.action === 'ARCHIVE') {
      await this.photoRepository.markArchived(photoId);
    } else if (last.action === 'IMPORTANT') {
      await this.photoRepository.markImportant(photoId, false);
    }
  }
}

