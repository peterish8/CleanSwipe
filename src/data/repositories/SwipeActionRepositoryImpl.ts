import type { SQLiteDatabase } from 'expo-sqlite/next';
import type { SwipeAction } from '../../domain/models/SwipeAction';
import type { ISwipeActionRepository } from '../../domain/repositories/ISwipeActionRepository';
import { getDatabase } from '../db/database';

export class SwipeActionRepositoryImpl implements ISwipeActionRepository {
  private db: SQLiteDatabase | null = null;

  private async getDb(): Promise<SQLiteDatabase> {
    if (!this.db) {
      this.db = await getDatabase();
    }
    return this.db;
  }

  async record(action: SwipeAction): Promise<void> {
    const db = await this.getDb();
    await db.runAsync(
      `
        INSERT INTO swipe_actions (
          id, photoId, albumId, categoryId, action, sessionId, createdAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        action.id,
        action.photoId,
        action.albumId,
        action.categoryId ?? null,
        action.action,
        action.sessionId ?? null,
        action.createdAt,
      ],
    );
  }

  async getRecentByPhoto(photoId: string, limit = 10): Promise<SwipeAction[]> {
    const db = await this.getDb();
    const rows = await db.getAllAsync<SwipeAction>(
      `
        SELECT * FROM swipe_actions
        WHERE photoId = ?
        ORDER BY createdAt DESC
        LIMIT ?
      `,
      [photoId, limit],
    );
    return rows;
  }

  async getBySession(sessionId: string): Promise<SwipeAction[]> {
    const db = await this.getDb();
    const rows = await db.getAllAsync<SwipeAction>(
      `
        SELECT * FROM swipe_actions
        WHERE sessionId = ?
        ORDER BY createdAt ASC
      `,
      [sessionId],
    );
    return rows;
  }
}

