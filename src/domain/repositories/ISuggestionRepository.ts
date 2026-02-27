import type { Suggestion } from '../models/Suggestion';

export interface ISuggestionRepository {
  saveSuggestions(list: Suggestion[]): Promise<void>;
  listActive(): Promise<Suggestion[]>;
  markApplied(id: string): Promise<void>;
}

