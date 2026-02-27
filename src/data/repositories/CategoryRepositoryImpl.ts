import type { SQLiteDatabase } from 'expo-sqlite/next';
import type { Category } from '../../domain/models/Category';
import type { ICategoryRepository } from '../../domain/repositories/ICategoryRepository';
import { getDatabase } from '../db/database';

export class CategoryRepositoryImpl implements ICategoryRepository {
  private db: SQLiteDatabase | null = null;

  private async getDb(): Promise<SQLiteDatabase> {
    if (!this.db) {
      this.db = await getDatabase();
    }
    return this.db;
  }

  async getAll(): Promise<Category[]> {
    const db = await this.getDb();
    return db.getAllAsync<Category>('SELECT * FROM categories ORDER BY name ASC');
  }

  async getBuiltIns(): Promise<Category[]> {
    const db = await this.getDb();
    return db.getAllAsync<Category>(
      'SELECT * FROM categories WHERE kind = ? ORDER BY name ASC',
      ['builtIn'],
    );
  }

  async getUserDefined(): Promise<Category[]> {
    const db = await this.getDb();
    return db.getAllAsync<Category>(
      'SELECT * FROM categories WHERE kind = ? ORDER BY name ASC',
      ['user'],
    );
  }

  async create(
    input: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<Category> {
    const db = await this.getDb();
    const now = new Date().toISOString();
    const id = `cat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const category: Category = {
      id,
      name: input.name,
      description: input.description,
      kind: input.kind,
      createdAt: now,
      updatedAt: now,
    };

    await db.runAsync(
      `
        INSERT INTO categories (id, name, description, kind, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
      [
        category.id,
        category.name,
        category.description,
        category.kind,
        category.createdAt,
        category.updatedAt,
      ],
    );

    return category;
  }

  async update(
    id: string,
    input: Partial<Omit<Category, 'id'>>,
  ): Promise<Category> {
    const db = await this.getDb();
    const existing = await db.getFirstAsync<Category>(
      'SELECT * FROM categories WHERE id = ?',
      [id],
    );
    if (!existing) {
      throw new Error(`Category not found: ${id}`);
    }

    const updated: Category = {
      ...existing,
      ...input,
      updatedAt: new Date().toISOString(),
    };

    await db.runAsync(
      `
        UPDATE categories
        SET name = ?, description = ?, kind = ?, updatedAt = ?
        WHERE id = ?
      `,
      [
        updated.name,
        updated.description,
        updated.kind,
        updated.updatedAt,
        updated.id,
      ],
    );

    return updated;
  }

  async delete(id: string): Promise<void> {
    const db = await this.getDb();
    await db.runAsync('DELETE FROM categories WHERE id = ?', [id]);
  }

  async addExamples(categoryId: string, photoIds: string[]): Promise<void> {
    if (photoIds.length === 0) return;
    const db = await this.getDb();
    const now = new Date().toISOString();

    await db.withTransactionAsync(async (tx) => {
      for (const photoId of photoIds) {
        const id = `ce_${Date.now()}_${Math.random()
          .toString(36)
          .slice(2, 8)}`;
        await tx.runAsync(
          `
            INSERT INTO category_examples (id, categoryId, photoId, createdAt)
            VALUES (?, ?, ?, ?)
          `,
          [id, categoryId, photoId, now],
        );
      }
    });
  }

  async getExamples(categoryId: string): Promise<string[]> {
    const db = await this.getDb();
    const rows = await db.getAllAsync<{ photoId: string }>(
      'SELECT photoId FROM category_examples WHERE categoryId = ?',
      [categoryId],
    );
    return rows.map((r) => r.photoId);
  }
}

