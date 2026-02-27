import type { Album } from '../models/Album';

export interface IAlbumRepository {
  getAll(): Promise<Album[]>;
  getById(id: string): Promise<Album | null>;
  upsertMany(albums: Album[]): Promise<void>;
  updateScanTimestamp(id: string, date: string): Promise<void>;
}

