import type { Category } from '../models/Category';

export interface ICategoryRepository {
  getAll(): Promise<Category[]>;
  getBuiltIns(): Promise<Category[]>;
  getUserDefined(): Promise<Category[]>;
  create(input: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>): Promise<Category>;
  update(id: string, input: Partial<Omit<Category, 'id'>>): Promise<Category>;
  delete(id: string): Promise<void>;
  addExamples(categoryId: string, photoIds: string[]): Promise<void>;
  getExamples(categoryId: string): Promise<string[]>;
}

