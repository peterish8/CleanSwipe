import type { Photo } from '../models/Photo';

export interface ClassificationResult {
  photoId: string;
  categoryId: string;
  confidence: number;
  sources: Array<'rule' | 'ml' | 'user'>;
}

export interface IClassificationEngine {
  classify(photo: Photo): Promise<ClassificationResult>;
  classifyMany(photos: Photo[]): Promise<ClassificationResult[]>;
}

