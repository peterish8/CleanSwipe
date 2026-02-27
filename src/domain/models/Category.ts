export type CategoryKind = 'builtIn' | 'user';

export interface Category {
  id: string;
  name: string;
  description: string;
  kind: CategoryKind;
  createdAt: string;
  updatedAt: string;
}

