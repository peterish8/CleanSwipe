import type { SQLiteDatabase } from 'expo-sqlite/next';
import { up as initialUp } from './0001_initial';

const LATEST_VERSION = 1;

export async function runMigrations(db: SQLiteDatabase): Promise<void> {
  const [{ user_version }] = await db.getAllAsync<{ user_version: number }>(
    'PRAGMA user_version;',
  );

  let currentVersion = user_version ?? 0;

  if (currentVersion < 1) {
    await initialUp(db);
    await db.execAsync(`PRAGMA user_version = ${LATEST_VERSION};`);
    currentVersion = LATEST_VERSION;
  }

  if (currentVersion !== LATEST_VERSION) {
    // Future migration steps can be handled here.
  }
}

