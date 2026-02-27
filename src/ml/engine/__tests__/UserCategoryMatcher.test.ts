import { UserCategoryMatcher } from '../UserCategoryMatcher';

describe('UserCategoryMatcher', () => {
  it('ranks matching user categories higher', () => {
    const matcher = new UserCategoryMatcher([
      { categoryId: 'cat1', keywords: ['invoice'] },
      { categoryId: 'cat2', keywords: ['holiday'] },
    ]);

    const matches = matcher.match({
      text: 'Invoice for your purchase',
      blocks: [],
    });

    expect(matches[0]?.categoryId).toBe('cat1');
    expect(matches[0]?.confidence).toBeGreaterThan(0);
  });
});

