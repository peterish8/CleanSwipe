import type { IScanService } from '../services/IScanService';
import type { IAlbumRepository } from '../repositories/IAlbumRepository';
import type { IPhotoRepository } from '../repositories/IPhotoRepository';

export class ScanAndIngestAllUseCase {
  constructor(
    private readonly scanService: IScanService,
    private readonly albumRepository: IAlbumRepository,
    private readonly photoRepository: IPhotoRepository,
  ) {}

  async execute(): Promise<void> {
    const { albums, photos } = await this.scanService.scanAllAlbums();
    await this.albumRepository.upsertMany(albums);
    await this.photoRepository.upsertMany(photos);
  }
}

