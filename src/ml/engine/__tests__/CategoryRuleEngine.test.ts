import { CategoryRuleEngine } from '../CategoryRuleEngine';

describe('CategoryRuleEngine', () => {
  it('detects OTP-like text', () => {
    const engine = new CategoryRuleEngine();
    const result = engine.applyRules(
      { text: 'Your OTP is 123456', blocks: [] },
      'screenshot.png',
    );

    expect(result.categoryId).toBe('otp');
    expect(result.confidence).toBeGreaterThan(0);
  });
});

