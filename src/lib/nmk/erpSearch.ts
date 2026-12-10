// Search across all brands on View ERP data: how many matches come back and the order they show in.
export const searchLimit = 200;
/** Shortest text that is searched across all brands. */
export const searchMinChars = 3;

/** Items whose code holds the search text come first, then A-Z by item code and entity. */
export function sortSearchHits<T extends { itemCode: string; entityCode: string }>(
  hits: T[],
  q: string,
): T[] {
  const s = q.trim().toLowerCase();
  const rank = (h: T) => (h.itemCode.toLowerCase().includes(s) ? 0 : 1);
  return [...hits].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      a.itemCode.localeCompare(b.itemCode) ||
      a.entityCode.localeCompare(b.entityCode),
  );
}
