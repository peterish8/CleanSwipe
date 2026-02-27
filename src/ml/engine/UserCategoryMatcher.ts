import type { OCRResult } from '../ocr/MLKitOCREngine';

export interface UserCategoryMatch {
  categoryId: string;
  confidence: number;
}

export interface UserCategoryExampleFeatures {
  categoryId: string;
  keywords: string[];
}

export class UserCategoryMatcher {
  constructor(private readonly examples: UserCategoryExampleFeatures[]) {}

  match(ocr: OCRResult): UserCategoryMatch[] {
    const text = ocr.text.toLowerCase();
    const results: UserCategoryMatch[] = [];

    for (const ex of this.examples) {
      let score = 0;
      for (const kw of ex.keywords) {
        if (text.includes(kw.toLowerCase())) {
          score += 1;
        }
      }

      if (score > 0) {
        results.push({
          categoryId: ex.categoryId,
          confidence: Math.min(1, score / 3),
        });
      }
    }

    return results.sort((a, b) => b.confidence - a.confidence);
  }
}

