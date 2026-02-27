export type PhotoCategorySource = 'rule' | 'ml' | 'user';

export interface PhotoCategory {
  photoId: string;
  categoryId: string;
  confidence: number;
  isPrimary: boolean;
  source: PhotoCategorySource;
}

