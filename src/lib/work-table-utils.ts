export type TableColumnType = "text" | "number" | "date";

export interface TableColumnDef<T> {
  key: string;
  label: string;
  type?: TableColumnType;
  value?: (row: T) => string | number | null | undefined;
  sortable?: boolean;
}

export interface TableQuery {
  search: string;
  filters: Record<string, string>;
  sort: { key: string; direction: 1 | -1 };
}

export function getColumnValue<T>(row: T, column: TableColumnDef<T>): string | number | null | undefined {
  if (column.value) return column.value(row);
  return (row as Record<string, unknown>)[column.key] as string | number | null | undefined;
}

function matchesCell(raw: unknown, query: string, type?: TableColumnType): boolean {
  if (!query) return true;
  if (type === "number" && /^(>=|<=|>|<|=)/.test(query)) {
    if (raw === null || raw === undefined || raw === "") return false;
    const [, op, numStr] = query.match(/^(>=|<=|>|<|=)\s*(-?[\d.]+)$/) ?? [];
    if (!numStr) return false;
    const val = Number(raw);
    const target = Number(numStr);
    if (op === ">=") return val >= target;
    if (op === "<=") return val <= target;
    if (op === ">") return val > target;
    if (op === "<") return val < target;
    return val === target;
  }
  return String(raw ?? "")
    .toLocaleLowerCase("es")
    .includes(query.toLocaleLowerCase("es"));
}

/** Filters and sorts table rows using WorkTable semantics (column filters, numeric ops, global search). */
export function filterAndSortRows<T>(rows: T[], columns: TableColumnDef<T>[], query: TableQuery): T[] {
  const filtered = rows.filter(
    (row) =>
      columns.every((col) => matchesCell(getColumnValue(row, col), query.filters[col.key] ?? "", col.type)) &&
      (!query.search || columns.some((col) => matchesCell(getColumnValue(row, col), query.search))),
  );

  if (!query.sort.key) return filtered;
  const sortCol = columns.find((col) => col.key === query.sort.key);
  if (!sortCol) return filtered;

  return [...filtered].sort((a, b) => {
    const x = getColumnValue(a, sortCol);
    const y = getColumnValue(b, sortCol);
    if (x === null || x === undefined) return y === null || y === undefined ? 0 : 1;
    if (y === null || y === undefined) return -1;
    if (sortCol.type === "number") return query.sort.direction * (Number(x) - Number(y));
    return query.sort.direction * String(x).localeCompare(String(y), "es", { numeric: true });
  });
}

/** Paginates a list of items safely, clamping out-of-range page indexes. */
export function paginateRows<T>(items: T[], page: number, size: number) {
  const safeSize = Math.max(1, size);
  const pages = Math.max(1, Math.ceil(items.length / safeSize));
  const current = Math.max(0, Math.min(page, pages - 1));
  return {
    pages,
    current,
    visible: items.slice(current * safeSize, (current + 1) * safeSize),
  };
}
