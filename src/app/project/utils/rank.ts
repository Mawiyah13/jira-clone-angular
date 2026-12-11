const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz';
const BASE = ALPHABET.length;
const MID_CHAR = ALPHABET[Math.floor(BASE / 2)];
const PAD_WIDTH = 4;

/**
 * Lexicographic fractional string ranking utility so board card ordering within
 * each column remains stable across drag-drop, keyboard moves, quick-add, and
 * full page reloads.
 */
export class RankUtil {
  static initialRank(index: number): string {
    const step = (Math.max(0, index) + 1) * 1000;
    return step.toString(36).padStart(PAD_WIDTH, '0');
  }

  static between(prev?: string | null, next?: string | null): string {
    const a = prev || '';
    const b = next || '';

    if (!a && !b) {
      return this.initialRank(0);
    }

    if (!a) {
      const decremented = this._decrement(b);
      if (decremented && decremented < b) {
        return decremented;
      }
      return '0' + b;
    }

    if (!b) {
      const incremented = this._increment(a);
      if (incremented > a) {
        return incremented;
      }
      return a + MID_CHAR;
    }

    if (a >= b) {
      return a + MID_CHAR;
    }

    let prefix = '';
    const maxLen = Math.max(a.length, b.length) + 1;
    for (let i = 0; i < maxLen; i++) {
      const codeA = i < a.length ? ALPHABET.indexOf(a[i]) : 0;
      const codeB = i < b.length ? ALPHABET.indexOf(b[i]) : BASE - 1;
      if (codeA === codeB) {
        prefix += a[i] ?? '0';
        continue;
      }
      if (codeB - codeA > 1) {
        const mid = Math.floor((codeA + codeB) / 2);
        return prefix + ALPHABET[mid];
      }
      prefix += a[i] ?? '0';
      for (let j = i + 1; ; j++) {
        const tailA = j < a.length ? ALPHABET.indexOf(a[j]) : 0;
        if (tailA < BASE - 1) {
          const mid = Math.floor((tailA + BASE) / 2);
          return prefix + ALPHABET[mid];
        }
        prefix += a[j] ?? 'z';
      }
    }

    return a + MID_CHAR;
  }

  static sortByRank<T extends { rank?: string; listPosition: number }>(items: T[]): T[] {
    return [...items].sort((a, b) => {
      if (a.rank && b.rank && a.rank !== b.rank) {
        return a.rank < b.rank ? -1 : 1;
      }
      return a.listPosition - b.listPosition;
    });
  }

  private static _increment(rank: string): string {
    const padded = rank.padEnd(PAD_WIDTH, '0').split('');
    for (let i = padded.length - 1; i >= 0; i--) {
      const idx = ALPHABET.indexOf(padded[i]);
      if (idx >= 0 && idx < BASE - 1) {
        padded[i] = ALPHABET[idx + 1];
        return padded.join('');
      }
      padded[i] = '0';
    }
    return 'z' + padded.join('');
  }

  private static _decrement(rank: string): string | null {
    const chars = rank.split('');
    for (let i = chars.length - 1; i >= 0; i--) {
      const idx = ALPHABET.indexOf(chars[i]);
      if (idx > 0) {
        chars[i] = ALPHABET[idx - 1];
        return chars.join('');
      }
      chars[i] = ALPHABET[BASE - 1];
    }
    return null;
  }
}
