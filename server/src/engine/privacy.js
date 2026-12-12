/**
 * Small-group suppression for institutional analytics.
 *
 * Primary rule: any cell describing 1–4 students is hidden (0 is safe to show).
 * Complementary rule: when a set of cells adds up to a published total and
 * exactly one cell was hidden, it could be worked out by subtraction, so the
 * smallest remaining non-zero cell is hidden too.
 */
export const MIN_GROUP = 5;

export function isSmall(n, min = MIN_GROUP) {
  return n > 0 && n < min;
}

/**
 * @param {Array<object>} groups each with a numeric count under `countKey`
 * @param {{min?:number,countKey?:string,valueKeys?:string[],totalPublished?:boolean}} opts
 * @returns groups with `suppressed` and `suppressionReason`; hidden cells have count and values set to null
 */
export function suppressGroups(groups, opts = {}) {
  const { min = MIN_GROUP, countKey = 'n', valueKeys = [], totalPublished = true } = opts;
  const out = groups.map((g) => ({ ...g, suppressed: false, suppressionReason: null }));

  for (const g of out) {
    if (isSmall(g[countKey], min)) {
      g.suppressed = true;
      g.suppressionReason = 'primary';
    }
  }

  const hidden = out.filter((g) => g.suppressed);
  if (totalPublished && hidden.length === 1) {
    const candidates = out
      .filter((g) => !g.suppressed && g[countKey] > 0)
      .sort((a, b) => a[countKey] - b[countKey]);
    if (candidates.length > 0) {
      candidates[0].suppressed = true;
      candidates[0].suppressionReason = 'complementary';
    }
  }

  for (const g of out) {
    if (g.suppressed) {
      g[countKey] = null;
      for (const k of valueKeys) g[k] = null;
    }
  }
  return out;
}

/** A single count: shown when 0 or >= min, otherwise null (hidden). */
export function safeCount(n, min = MIN_GROUP) {
  return isSmall(n, min) ? null : n;
}
