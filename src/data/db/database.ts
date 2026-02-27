import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite/next';
import { getOrCreateDBKey } from '../../security/dbKeyManager';
import { runMigrations } from './migrations/runMigrations';

let dbInstance: SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLiteDatabase> {
  if (dbInstance) {
    return dbInstance;
  }

  const passphrase = await getOrCreateDBKey();

  const db = await openDatabaseAsync('cleanswipe.db', {
    useNewConnection: true,
    // @ts-expect-error: passphrase option is provided by SQLCipher-enabled build.
    passphrase,
  });

  await runMigrations(db);
  dbInstance = db;
  return db;
}

