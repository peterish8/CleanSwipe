export type SwipeActionType = 'KEEP' | 'DELETE' | 'ARCHIVE' | 'IMPORTANT';

export interface SwipeAction {
  id: string;
  photoId: string;
  albumId: string;
  categoryId?: string;
  action: SwipeActionType;
  sessionId?: string;
  createdAt: string;
}

