import type { IScanService } from '../services/IScanService';
import type { IAlbumRepository } from '../repositories/IAlbumRepository';
import type { IPhotoRepository } from '../repositories/IPhotoRepository';

export class ScanAlbumUseCase {
  constructor(
    private readonly scanService: IScanService,
    private readonly albumRepository: IAlbumRepository,
    private readonly photoRepository: IPhotoRepository,
  ) {}

  async execute(albumId: string): Promise<void> {
    const { album, photos } = await this.scanService.scanAlbum(albumId);
    await this.albumRepository.upsertMany([album]);
    await this.photoRepository.upsertMany(photos);
  }
}

