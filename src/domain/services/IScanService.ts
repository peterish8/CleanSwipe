import type { Album } from '../models/Album';
import type { Photo } from '../models/Photo';

export interface IScanService {
  scanAllAlbums(): Promise<{ albums: Album[]; photos: Photo[] }>;
  scanAlbum(albumId: string): Promise<{ album: Album; photos: Photo[] }>;
}

