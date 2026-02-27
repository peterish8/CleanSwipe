import type { SQLiteDatabase } from 'expo-sqlite/next';
import { getDatabase } from '../data/db/database';

export interface IntegrityReport {
  ok: boolean;
  dbUserVersion: number;
}

export async function integrityCheck(): Promise<IntegrityReport> {
  const db = await getDatabase();

  const [{ user_version }] = await db.getAllAsync<{ user_version: number }>(
    'PRAGMA user_version;',
  );

  return {
    ok: typeof user_version === 'number' && user_version >= 1,
    dbUserVersion: user_version ?? 0,
  };
}

export async function requireHealthyDatabase(): Promise<SQLiteDatabase> {
  const db = await getDatabase();
  const report = await integrityCheck();
  if (!report.ok) {
    throw new Error('Database integrity check failed');
  }
  return db;
}

