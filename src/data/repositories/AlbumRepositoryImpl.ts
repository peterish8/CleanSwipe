import type { SQLiteDatabase } from 'expo-sqlite/next';
import type { Album } from '../../domain/models/Album';
import type { IAlbumRepository } from '../../domain/repositories/IAlbumRepository';
import { getDatabase } from '../db/database';

export class AlbumRepositoryImpl implements IAlbumRepository {
  private db: SQLiteDatabase | null = null;

  private async getDb(): Promise<SQLiteDatabase> {
    if (!this.db) {
      this.db = await getDatabase();
    }
    return this.db;
  }

  async getAll(): Promise<Album[]> {
    const db = await this.getDb();
    const rows = await db.getAllAsync<Album>('SELECT * FROM albums');
    return rows;
  }

  async getById(id: string): Promise<Album | null> {
    const db = await this.getDb();
    const row = await db.getFirstAsync<Album>('SELECT * FROM albums WHERE id = ?', [id]);
    return row ?? null;
  }

  async upsertMany(albums: Album[]): Promise<void> {
    if (albums.length === 0) return;
    const db = await this.getDb();
    await db.withTransactionAsync(async (tx) => {
      for (const album of albums) {
        await tx.runAsync(
          `
            INSERT INTO albums (id, name, sourceId, type, coverPhotoUri, photoCount, lastScannedAt)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              name = excluded.name,
              sourceId = excluded.sourceId,
              type = excluded.type,
              coverPhotoUri = excluded.coverPhotoUri,
              photoCount = excluded.photoCount,
              lastScannedAt = excluded.lastScannedAt
          `,
          [
            album.id,
            album.name,
            album.sourceId,
            album.type,
            album.coverPhotoUri,
            album.photoCount,
            album.lastScannedAt,
          ],
        );
      }
    });
  }

  async updateScanTimestamp(id: string, date: string): Promise<void> {
    const db = await this.getDb();
    await db.runAsync('UPDATE albums SET lastScannedAt = ? WHERE id = ?', [date, id]);
  }
}

