import type { Photo } from '../models/Photo';

export interface PhotoListFilters {
  includeDeleted?: boolean;
  includeArchived?: boolean;
  onlyImportant?: boolean;
  limit?: number;
  offset?: number;
}

export interface IPhotoRepository {
  upsertMany(photos: Photo[]): Promise<void>;
  getById(id: string): Promise<Photo | null>;
  listByAlbum(albumId: string, filters?: PhotoListFilters): Promise<Photo[]>;
  listByAlbumCategory(
    albumId: string,
    categoryId: string,
    filters?: PhotoListFilters,
  ): Promise<Photo[]>;
  listNew(limit?: number): Promise<Photo[]>;
  markDeleted(id: string): Promise<void>;
  markArchived(id: string): Promise<void>;
  markImportant(id: string, isImportant: boolean): Promise<void>;
}

