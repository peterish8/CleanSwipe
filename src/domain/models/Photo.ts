export interface Photo {
  id: string;
  uri: string;
  albumId: string;
  fileName: string;
  createdAt: string;
  width: number;
  height: number;
  sizeBytes: number;
  isScreenshot: boolean;
  hash: string | null;
  blurScore: number | null;
  isDeleted: boolean;
  isArchived: boolean;
  isImportant: boolean;
  isNew: boolean;
}

