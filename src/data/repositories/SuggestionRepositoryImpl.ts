import type { SQLiteDatabase } from 'expo-sqlite/next';
import type { Suggestion } from '../../domain/models/Suggestion';
import type { ISuggestionRepository } from '../../domain/repositories/ISuggestionRepository';
import { getDatabase } from '../db/database';

export class SuggestionRepositoryImpl implements ISuggestionRepository {
  private db: SQLiteDatabase | null = null;

  private async getDb(): Promise<SQLiteDatabase> {
    if (!this.db) {
      this.db = await getDatabase();
    }
    return this.db;
  }

  async saveSuggestions(list: Suggestion[]): Promise<void> {
    if (list.length === 0) return;
    const db = await this.getDb();

    await db.withTransactionAsync(async (tx) => {
      for (const s of list) {
        await tx.runAsync(
          `
            INSERT INTO suggestions (id, type, title, description, photoIds, createdAt, appliedAt)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              type = excluded.type,
              title = excluded.title,
              description = excluded.description,
              photoIds = excluded.photoIds,
              createdAt = excluded.createdAt,
              appliedAt = excluded.appliedAt
          `,
          [
            s.id,
            s.type,
            s.title,
            s.description,
            JSON.stringify(s.photoIds),
            s.createdAt,
            s.appliedAt ?? null,
          ],
        );
      }
    });
  }

  async listActive(): Promise<Suggestion[]> {
    const db = await this.getDb();
    const rows = await db.getAllAsync<{
      id: string;
      type: string;
      title: string;
      description: string;
      photoIds: string;
      createdAt: string;
      appliedAt: string | null;
    }>('SELECT * FROM suggestions WHERE appliedAt IS NULL ORDER BY createdAt DESC');

    return rows.map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      description: r.description,
      photoIds: JSON.parse(r.photoIds) as string[],
      createdAt: r.createdAt,
      appliedAt: r.appliedAt,
    }));
  }

  async markApplied(id: string): Promise<void> {
    const db = await this.getDb();
    const now = new Date().toISOString();
    await db.runAsync('UPDATE suggestions SET appliedAt = ? WHERE id = ?', [now, id]);
  }
}

