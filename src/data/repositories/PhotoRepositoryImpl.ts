import type { SQLiteDatabase } from 'expo-sqlite/next';
import type { Photo } from '../../domain/models/Photo';
import type {
  IPhotoRepository,
  PhotoListFilters,
} from '../../domain/repositories/IPhotoRepository';
import { getDatabase } from '../db/database';

export class PhotoRepositoryImpl implements IPhotoRepository {
  private db: SQLiteDatabase | null = null;

  private async getDb(): Promise<SQLiteDatabase> {
    if (!this.db) {
      this.db = await getDatabase();
    }
    return this.db;
  }

  async upsertMany(photos: Photo[]): Promise<void> {
    if (photos.length === 0) return;
    const db = await this.getDb();
    await db.withTransactionAsync(async (tx) => {
      for (const photo of photos) {
        await tx.runAsync(
          `
            INSERT INTO photos (
              id, uri, albumId, fileName, createdAt, width, height, sizeBytes,
              isScreenshot, hash, blurScore, isDeleted, isArchived, isImportant, isNew
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              uri = excluded.uri,
              albumId = excluded.albumId,
              fileName = excluded.fileName,
              createdAt = excluded.createdAt,
              width = excluded.width,
              height = excluded.height,
              sizeBytes = excluded.sizeBytes,
              isScreenshot = excluded.isScreenshot,
              hash = excluded.hash,
              blurScore = excluded.blurScore,
              isDeleted = excluded.isDeleted,
              isArchived = excluded.isArchived,
              isImportant = excluded.isImportant,
              isNew = excluded.isNew
          `,
          [
            photo.id,
            photo.uri,
            photo.albumId,
            photo.fileName,
            photo.createdAt,
            photo.width,
            photo.height,
            photo.sizeBytes,
            photo.isScreenshot ? 1 : 0,
            photo.hash,
            photo.blurScore,
            photo.isDeleted ? 1 : 0,
            photo.isArchived ? 1 : 0,
            photo.isImportant ? 1 : 0,
            photo.isNew ? 1 : 0,
          ],
        );
      }
    });
  }

  async getById(id: string): Promise<Photo | null> {
    const db = await this.getDb();
    const row = await db.getFirstAsync<Photo>(
      'SELECT * FROM photos WHERE id = ?',
      [id],
    );
    return row ?? null;
  }

  async listByAlbum(
    albumId: string,
    filters: PhotoListFilters = {},
  ): Promise<Photo[]> {
    const db = await this.getDb();
    const { where, params } = buildPhotoWhere({ ...filters, albumId });
    const sql = `SELECT * FROM photos ${where} ORDER BY createdAt DESC`;
    const rows = await db.getAllAsync<Photo>(sql, params);
    return rows;
  }

  async listByAlbumCategory(
    albumId: string,
    categoryId: string,
    filters: PhotoListFilters = {},
  ): Promise<Photo[]> {
    const db = await this.getDb();
    const { where, params } = buildPhotoWhere({
      ...filters,
      albumId,
      categoryId,
    });

    const sql = `
      SELECT p.* FROM photos p
      JOIN photo_categories pc ON pc.photoId = p.id
      ${where}
      ORDER BY p.createdAt DESC
    `;

    const rows = await db.getAllAsync<Photo>(sql, params);
    return rows;
  }

  async listNew(limit = 50): Promise<Photo[]> {
    const db = await this.getDb();
    const rows = await db.getAllAsync<Photo>(
      `
        SELECT * FROM photos
        WHERE isNew = 1 AND isDeleted = 0 AND isArchived = 0
        ORDER BY createdAt DESC
        LIMIT ?
      `,
      [limit],
    );
    return rows;
  }

  async markDeleted(id: string): Promise<void> {
    const db = await this.getDb();
    await db.runAsync('UPDATE photos SET isDeleted = 1 WHERE id = ?', [id]);
  }

  async markArchived(id: string): Promise<void> {
    const db = await this.getDb();
    await db.runAsync('UPDATE photos SET isArchived = 1 WHERE id = ?', [id]);
  }

  async markImportant(id: string, isImportant: boolean): Promise<void> {
    const db = await this.getDb();
    await db.runAsync('UPDATE photos SET isImportant = ? WHERE id = ?', [
      isImportant ? 1 : 0,
      id,
    ]);
  }
}

type PhotoWhereInput = PhotoListFilters & {
  albumId?: string;
  categoryId?: string;
};

function buildPhotoWhere(
  filters: PhotoWhereInput,
): { where: string; params: unknown[] } {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (filters.albumId) {
    clauses.push('p.albumId = ?');
    params.push(filters.albumId);
  }

  if (filters.categoryId) {
    clauses.push('pc.categoryId = ?');
    params.push(filters.categoryId);
  }

  if (!filters.includeDeleted) {
    clauses.push('p.isDeleted = 0');
  }

  if (!filters.includeArchived) {
    clauses.push('p.isArchived = 0');
  }

  if (filters.onlyImportant) {
    clauses.push('p.isImportant = 1');
  }

  let where = '';
  if (clauses.length > 0) {
    where = 'WHERE ' + clauses.join(' AND ');
  }

  if (filters.limit != null) {
    where += where ? ' ' : 'WHERE ';
    where += '1 = 1';
  }

  if (filters.limit != null) {
    where += ' LIMIT ?';
    params.push(filters.limit);
  }

  if (filters.offset != null) {
    where += ' OFFSET ?';
    params.push(filters.offset);
  }

  return { where, params };
}

