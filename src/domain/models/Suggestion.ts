export interface Suggestion {
  id: string;
  type: string;
  title: string;
  description: string;
  photoIds: string[];
  createdAt: string;
  appliedAt?: string | null;
}

