import type { SQLiteDatabase } from 'expo-sqlite/next';

export async function up(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS albums (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      sourceId TEXT NOT NULL,
      type TEXT NOT NULL,
      coverPhotoUri TEXT,
      photoCount INTEGER NOT NULL DEFAULT 0,
      lastScannedAt TEXT
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS photos (
      id TEXT PRIMARY KEY,
      uri TEXT NOT NULL,
      albumId TEXT NOT NULL,
      fileName TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      width INTEGER NOT NULL,
      height INTEGER NOT NULL,
      sizeBytes INTEGER NOT NULL,
      isScreenshot INTEGER NOT NULL,
      hash TEXT,
      blurScore REAL,
      isDeleted INTEGER NOT NULL DEFAULT 0,
      isArchived INTEGER NOT NULL DEFAULT 0,
      isImportant INTEGER NOT NULL DEFAULT 0,
      isNew INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (albumId) REFERENCES albums(id) ON DELETE CASCADE
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      kind TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS photo_categories (
      photoId TEXT NOT NULL,
      categoryId TEXT NOT NULL,
      confidence REAL NOT NULL,
      isPrimary INTEGER NOT NULL,
      source TEXT NOT NULL,
      PRIMARY KEY (photoId, categoryId),
      FOREIGN KEY (photoId) REFERENCES photos(id) ON DELETE CASCADE,
      FOREIGN KEY (categoryId) REFERENCES categories(id) ON DELETE CASCADE
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS swipe_actions (
      id TEXT PRIMARY KEY,
      photoId TEXT NOT NULL,
      albumId TEXT NOT NULL,
      categoryId TEXT,
      action TEXT NOT NULL,
      sessionId TEXT,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (photoId) REFERENCES photos(id) ON DELETE CASCADE,
      FOREIGN KEY (albumId) REFERENCES albums(id) ON DELETE CASCADE
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS category_examples (
      id TEXT PRIMARY KEY,
      categoryId TEXT NOT NULL,
      photoId TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (categoryId) REFERENCES categories(id) ON DELETE CASCADE,
      FOREIGN KEY (photoId) REFERENCES photos(id) ON DELETE CASCADE
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS suggestions (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      photoIds TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      appliedAt TEXT
    );
  `);
}

