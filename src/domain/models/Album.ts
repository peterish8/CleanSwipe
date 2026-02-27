export type AlbumType = 'system' | 'custom';

export interface Album {
  id: string;
  name: string;
  sourceId: string;
  type: AlbumType;
  coverPhotoUri: string | null;
  photoCount: number;
  lastScannedAt: string | null;
}

