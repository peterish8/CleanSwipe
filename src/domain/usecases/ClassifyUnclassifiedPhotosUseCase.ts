import type { IPhotoRepository } from '../repositories/IPhotoRepository';
import type { IClassificationEngine } from '../services/IClassificationEngine';

export class ClassifyUnclassifiedPhotosUseCase {
  constructor(
    private readonly photoRepository: IPhotoRepository,
    private readonly classificationEngine: IClassificationEngine,
  ) {}

  async execute(batchSize = 50): Promise<void> {
    const photos = await this.photoRepository.listNew(batchSize);
    await this.classificationEngine.classifyMany(photos);
  }
}

