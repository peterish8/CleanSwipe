import type { SQLiteDatabase } from 'expo-sqlite/next';
import type { PhotoCategory } from '../../domain/models/PhotoCategory';
import type { IPhotoCategoryRepository } from '../../domain/repositories/IPhotoCategoryRepository';
import { getDatabase } from '../db/database';

export class PhotoCategoryRepositoryImpl implements IPhotoCategoryRepository {
  private db: SQLiteDatabase | null = null;

  private async getDb(): Promise<SQLiteDatabase> {
    if (!this.db) {
      this.db = await getDatabase();
    }
    return this.db;
  }

  async upsertForPhoto(
    photoId: string,
    categories: PhotoCategory[],
  ): Promise<void> {
    const db = await this.getDb();
    await db.withTransactionAsync(async (tx) => {
      await tx.runAsync('DELETE FROM photo_categories WHERE photoId = ?', [
        photoId,
      ]);

      for (const c of categories) {
        await tx.runAsync(
          `
          INSERT INTO photo_categories (
            photoId, categoryId, confidence, isPrimary, source
          ) VALUES (?, ?, ?, ?, ?)
        `,
          [
            c.photoId,
            c.categoryId,
            c.confidence,
            c.isPrimary ? 1 : 0,
            c.source,
          ],
        );
      }
    });
  }

  async listForPhoto(photoId: string): Promise<PhotoCategory[]> {
    const db = await this.getDb();
    const rows = await db.getAllAsync<{
      photoId: string;
      categoryId: string;
      confidence: number;
      isPrimary: number;
      source: string;
    }>('SELECT * FROM photo_categories WHERE photoId = ?', [photoId]);

    return rows.map((r) => ({
      photoId: r.photoId,
      categoryId: r.categoryId,
      confidence: r.confidence,
      isPrimary: !!r.isPrimary,
      source: r.source as PhotoCategory['source'],
    }));
  }
}

