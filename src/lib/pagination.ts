export const DEFAULT_PAGE_SIZE = 25;

export function normalizeCursor(cursor: string | undefined) {
  return cursor && /^[a-z0-9]{1,64}$/i.test(cursor) ? cursor : undefined;
}

export function getCursorPageArgs(
  cursor: string | undefined,
  pageSize = DEFAULT_PAGE_SIZE,
) {
  return {
    take: pageSize + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  };
}

export function toCursorPage<T extends { id: string }>(
  rows: T[],
  pageSize = DEFAULT_PAGE_SIZE,
) {
  const hasNextPage = rows.length > pageSize;
  const items = hasNextPage ? rows.slice(0, pageSize) : rows;

  return {
    items,
    nextCursor: hasNextPage ? (items.at(-1)?.id ?? null) : null,
  };
}
