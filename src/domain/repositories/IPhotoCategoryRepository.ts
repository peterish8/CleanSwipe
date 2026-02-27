import type { PhotoCategory } from '../models/PhotoCategory';

export interface IPhotoCategoryRepository {
  upsertForPhoto(photoId: string, categories: PhotoCategory[]): Promise<void>;
  listForPhoto(photoId: string): Promise<PhotoCategory[]>;
}

