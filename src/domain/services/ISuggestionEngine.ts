import type { Suggestion } from '../models/Suggestion';

export interface ISuggestionEngine {
  generateSuggestions(): Promise<Suggestion[]>;
}

