import type { Album } from '../../domain/models/Album';
import type { Photo } from '../../domain/models/Photo';
import type { IScanService } from '../../domain/services/IScanService';
import { MediaLibraryScanner } from './MediaLibraryScanner';

export class ScanServiceImpl implements IScanService {
  private readonly scanner: MediaLibraryScanner;

  constructor(scanner?: MediaLibraryScanner) {
    this.scanner = scanner ?? new MediaLibraryScanner();
  }

  async scanAllAlbums(): Promise<{ albums: Album[]; photos: Photo[] }> {
    const albums = await this.scanner.fetchAllAlbums();
    const allPhotos: Photo[] = [];

    for (const album of albums) {
      const photos = await this.scanner.fetchPhotosForAlbum(album);
      allPhotos.push(...photos);
    }

    return { albums, photos: allPhotos };
  }

  async scanAlbum(albumId: string): Promise<{ album: Album; photos: Photo[] }> {
    const albums = await this.scanner.fetchAllAlbums();
    const album = albums.find((a) => a.id === albumId);
    if (!album) {
      throw new Error(`Album not found for scan: ${albumId}`);
    }

    const photos = await this.scanner.fetchPhotosForAlbum(album);
    return { album, photos };
  }
}

