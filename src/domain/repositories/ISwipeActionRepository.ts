import type { SwipeAction } from '../models/SwipeAction';

export interface ISwipeActionRepository {
  record(action: SwipeAction): Promise<void>;
  getRecentByPhoto(photoId: string, limit?: number): Promise<SwipeAction[]>;
  getBySession(sessionId: string): Promise<SwipeAction[]>;
}

