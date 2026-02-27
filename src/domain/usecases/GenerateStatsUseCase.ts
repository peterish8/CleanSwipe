import type { IPhotoRepository } from '../repositories/IPhotoRepository';

export interface StatsResult {
  totalPhotos: number;
  deletedPhotos: number;
  archivedPhotos: number;
  importantPhotos: number;
}

export class GenerateStatsUseCase {
  constructor(private readonly photoRepository: IPhotoRepository) {}

  async execute(): Promise<StatsResult> {
    const db: any = (this.photoRepository as any).db
      ? (this.photoRepository as any).db
      : null;

    if (!db) {
      return {
        totalPhotos: 0,
        deletedPhotos: 0,
        archivedPhotos: 0,
        importantPhotos: 0,
      };
    }

    const [row] = await db.getAllAsync<{
      total: number;
      deleted: number;
      archived: number;
      important: number;
    }>(
      `
        SELECT
          COUNT(*) as total,
          SUM(CASE WHEN isDeleted = 1 THEN 1 ELSE 0 END) as deleted,
          SUM(CASE WHEN isArchived = 1 THEN 1 ELSE 0 END) as archived,
          SUM(CASE WHEN isImportant = 1 THEN 1 ELSE 0 END) as important
        FROM photos
      `,
    );

    return {
      totalPhotos: row?.total ?? 0,
      deletedPhotos: row?.deleted ?? 0,
      archivedPhotos: row?.archived ?? 0,
      importantPhotos: row?.important ?? 0,
    };
  }
}

