import { RankUtil } from './rank';

describe('RankUtil', () => {
  it('generates lexicographically ordered initial ranks', () => {
    const r0 = RankUtil.initialRank(0);
    const r1 = RankUtil.initialRank(1);
    const r10 = RankUtil.initialRank(10);
    expect(r0 < r1).toBe(true);
    expect(r1 < r10).toBe(true);
  });

  it('computes midpoint rank between two adjacent ranks', () => {
    const first = RankUtil.initialRank(0);
    const second = RankUtil.initialRank(1);
    const middle = RankUtil.between(first, second);
    expect(middle > first).toBe(true);
    expect(middle < second).toBe(true);

    const beforeFirst = RankUtil.between(null, first);
    expect(beforeFirst < first).toBe(true);

    const afterSecond = RankUtil.between(second, null);
    expect(afterSecond > second).toBe(true);
  });

  it('sorts items by rank with listPosition fallback for unranked items', () => {
    const items = [
      { id: 'c', rank: '0020', listPosition: 1 },
      { id: 'a', rank: '0005', listPosition: 3 },
      { id: 'b', rank: '0010', listPosition: 2 }
    ];
    expect(RankUtil.sortByRank(items).map((x) => x.id)).toEqual(['a', 'b', 'c']);

    const unranked = [
      { id: '2', listPosition: 2 },
      { id: '1', listPosition: 1 }
    ];
    expect(RankUtil.sortByRank(unranked).map((x) => x.id)).toEqual(['1', '2']);
  });
});
