import type { OCRResult } from '../ocr/MLKitOCREngine';

export interface RuleResult {
  categoryId: string | null;
  confidence: number;
}

const KEYWORDS: Record<string, string[]> = {
  otp: ['otp', 'one time password'],
  payment: ['payment', 'upi', 'paid', 'debited', 'credited'],
  chat: ['chat', 'message', 'dm'],
  social: ['instagram', 'facebook', 'twitter', 'x.com', 'snapchat'],
  meme: ['meme'],
  travel: ['booking', 'ticket', 'boarding pass', 'pnr'],
  banking: ['bank', 'account', 'ifsc', 'transaction'],
  code: ['error', 'exception', 'stack trace'],
  notes: ['todo', 'note', 'meeting'],
};

export class CategoryRuleEngine {
  applyRules(ocr: OCRResult, filename?: string): RuleResult {
    const text = (ocr.text + ' ' + (filename ?? '')).toLowerCase();

    let bestCategory: string | null = null;
    let bestScore = 0;

    for (const [categoryId, words] of Object.entries(KEYWORDS)) {
      let score = 0;
      for (const word of words) {
        if (text.includes(word)) {
          score += 1;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestCategory = categoryId;
      }
    }

    const confidence = Math.min(1, bestScore / 3);

    return {
      categoryId: bestCategory,
      confidence,
    };
  }
}

