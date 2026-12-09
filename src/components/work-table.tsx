"use client";

import { useEffect, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Search, RotateCcw } from "lucide-react";
import {
  filterAndSortRows,
  getColumnValue,
  paginateRows,
  type TableColumnType,
} from "@/lib/work-table-utils";

export type WorkTableColumn<T> = {
  key: string;
  label: string;
  type?: TableColumnType;
  value?: (row: T) => string | number | null | undefined;
  render?: (row: T) => ReactNode;
  width?: number;
  sortable?: boolean;
};

type Prefs = {
  hidden: string[];
  order: string[];
  widths: Record<string, number>;
  compact: boolean;
  scrollWidth?: number;
  scrollHeight?: number;
};

const DEFAULTS: Prefs = { hidden: [], order: [], widths: {}, compact: false };

export function WorkTable<T extends { id: string }>({
  tableId,
  rows,
  columns,
  emptyMessage = "No hay registros.",
}: {
  tableId: string;
  rows: T[];
  columns: WorkTableColumn<T>[];
  emptyMessage?: string;
}) {
  const storageKey = `mekanalisis-table:${tableId}`;
  const [prefs, setPrefs] = useState<Prefs>(() => {
    if (typeof window === "undefined") return DEFAULTS;
    try {
      return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(storageKey) ?? "{}") };
    } catch {
      return DEFAULTS;
    }
  });
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ key: string; direction: 1 | -1 }>({ key: "", direction: 1 });
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(25);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs, storageKey]);

  const ordered = [...columns].sort((a, b) => {
    const i = prefs.order.indexOf(a.key);
    const j = prefs.order.indexOf(b.key);
    return (i < 0 ? columns.indexOf(a) + columns.length : i) - (j < 0 ? columns.indexOf(b) + columns.length : j);
  });
  const shown = ordered.filter((col) => !prefs.hidden.includes(col.key));

  const sorted = filterAndSortRows(rows, columns, { search, filters, sort });
  const { pages, current, visible } = paginateRows(sorted, page, size);

  function options(column: WorkTableColumn<T>) {
    return [
      ...new Set(
        rows
          .map((row) => {
            const raw = getColumnValue(row, column);
            return raw === null || raw === undefined ? "" : String(raw).trim();
          })
          .filter(Boolean),
      ),
    ].slice(0, 12);
  }

  function showOptions(input: HTMLInputElement | null) {
    input?.focus();
    try {
      input?.showPicker?.();
    } catch {
      // Browser may disallow programmatic datalist picker
    }
  }

  function resizeColumn(key: string, start: number, width: number) {
    const move = (event: PointerEvent) =>
      setPrefs((p) => ({
        ...p,
        widths: { ...p.widths, [key]: Math.max(90, Math.min(800, width + event.clientX - start)) },
      }));
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop, { once: true });
  }

  function resizeTable(event: ReactPointerEvent<HTMLSpanElement>) {
    event.preventDefault();
    const frame = event.currentTarget.parentElement;
    if (!frame) return;
    const startX = event.clientX;
    const startY = event.clientY;
    const rect = frame.getBoundingClientRect();
    const move = (e: PointerEvent) =>
      setPrefs((p) => ({
        ...p,
        scrollWidth: Math.round(Math.max(320, Math.min(window.innerWidth - 48, rect.width + e.clientX - startX))),
        scrollHeight: Math.round(Math.max(180, Math.min(window.innerHeight - 120, rect.height + e.clientY - startY))),
      }));
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop, { once: true });
  }

  return (
    <div className={`work-table ${prefs.compact ? "is-compact" : ""}`}>
      <div className="toolbar">
        <div className="toolbar-left">
          <label className="toolbar-search">
            <Search size={15} className="text-[#8892A4]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Buscar en la tabla..."
            />
          </label>
          <button
            type="button"
            className="btn btn-secondary !py-1.5 !px-3 !text-xs"
            onClick={() => {
              setSearch("");
              setFilters({});
              setSort({ key: "", direction: 1 });
              setPage(0);
            }}
          >
            <RotateCcw size={13} /> Limpiar filtros
          </button>
        </div>

        <details className="columns-menu">
          <summary>Columnas y vista</summary>
          <div className="table-preferences">
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={prefs.compact}
                onChange={(e) => setPrefs((p) => ({ ...p, compact: e.target.checked }))}
              />
              Vista compacta
            </label>
            <hr className="border-[#E4E8F0]" />
            {ordered.map((col, index) => (
              <div key={col.key} className="grid grid-cols-[1fr_90px_auto] items-center gap-2">
                <label className="flex items-center gap-1.5 truncate">
                  <input
                    type="checkbox"
                    checked={!prefs.hidden.includes(col.key)}
                    onChange={(e) =>
                      setPrefs((p) => ({
                        ...p,
                        hidden: e.target.checked ? p.hidden.filter((k) => k !== col.key) : [...p.hidden, col.key],
                      }))
                    }
                  />
                  <span className="truncate">{col.label}</span>
                </label>
                <input
                  aria-label={`Ancho de ${col.label}`}
                  type="range"
                  min={90}
                  max={520}
                  value={prefs.widths[col.key] ?? col.width ?? 160}
                  onChange={(e) =>
                    setPrefs((p) => ({
                      ...p,
                      widths: { ...p.widths, [col.key]: Number(e.target.value) },
                    }))
                  }
                />
                <button
                  type="button"
                  disabled={index === 0}
                  className="px-1.5 py-0.5 rounded border border-[#E4E8F0] disabled:opacity-30"
                  title="Mover a la izquierda"
                  onClick={() => {
                    const order = ordered.map((c) => c.key);
                    [order[index - 1], order[index]] = [order[index], order[index - 1]];
                    setPrefs((p) => ({ ...p, order }));
                  }}
                >
                  ←
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-secondary !py-1.5 !text-xs mt-1"
              onClick={() => setPrefs(DEFAULTS)}
            >
              Restablecer vista
            </button>
          </div>
        </details>
      </div>

      <div
        className={`table-frame${prefs.scrollWidth ? " has-size" : ""}`}
        style={
          prefs.scrollWidth && prefs.scrollHeight
            ? { width: prefs.scrollWidth, height: prefs.scrollHeight }
            : undefined
        }
      >
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {shown.map((col) => {
                  const width = prefs.widths[col.key] ?? col.width ?? 160;
                  return (
                    <th key={col.key} style={{ width, minWidth: width, position: "relative" }}>
                      <button
                        type="button"
                        className="column-sort"
                        disabled={col.sortable === false}
                        onClick={() =>
                          setSort((s) => ({
                            key: col.key,
                            direction: s.key === col.key ? (s.direction === 1 ? -1 : 1) : 1,
                          }))
                        }
                      >
                        <span>{col.label}</span>
                        <span>{sort.key === col.key ? (sort.direction === 1 ? "↑" : "↓") : ""}</span>
                      </button>
                      {col.sortable !== false && (
                        <div className="filter-field">
                          <input
                            aria-label={`Filtrar ${col.label}`}
                            list={`${tableId}-${col.key}-options`}
                            placeholder={col.type === "number" ? "Ej. >=5000" : "Filtrar..."}
                            value={filters[col.key] ?? ""}
                            onChange={(e) => {
                              setFilters((f) => ({ ...f, [col.key]: e.target.value }));
                              setPage(0);
                            }}
                          />
                          <button
                            type="button"
                            className="filter-options"
                            title="Ver opciones"
                            onClick={(e) => showOptions(e.currentTarget.parentElement?.querySelector("input") ?? null)}
                          >
                            ▾
                          </button>
                          <datalist id={`${tableId}-${col.key}-options`}>
                            {options(col).map((option) => (
                              <option key={option} value={option} />
                            ))}
                          </datalist>
                        </div>
                      )}
                      <span
                        className="column-resizer"
                        role="separator"
                        aria-label={`Ajustar ancho de ${col.label}`}
                        onPointerDown={(e) => resizeColumn(col.key, e.clientX, width)}
                      />
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr key={row.id}>
                  {shown.map((col) => (
                    <td key={col.key}>
                      {col.render ? col.render(row) : String(getColumnValue(row, col) ?? "—")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {visible.length === 0 && (
            <p className="p-8 text-center text-sm text-[#8892A4]">{emptyMessage}</p>
          )}
        </div>
        <span
          className="table-resizer"
          role="separator"
          aria-label={`Ajustar tamaño de ${tableId}`}
          title="Arrastra para cambiar el tamaño"
          onPointerDown={resizeTable}
        />
      </div>

      <div className="pagination">
        <span>
          {sorted.length} registros · página {current + 1} de {pages}
        </span>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5">
            Filas
            <select
              className="border border-[#E4E8F0] rounded-lg px-2 py-1 bg-white text-[#131B2D]"
              value={size}
              onChange={(e) => {
                setSize(Number(e.target.value));
                setPage(0);
              }}
            >
              {[12, 25, 50, 100, 200].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn btn-secondary !py-1 !px-2.5 !text-xs disabled:opacity-40"
            disabled={current === 0}
            onClick={() => setPage(current - 1)}
          >
            Anterior
          </button>
          <button
            type="button"
            className="btn btn-secondary !py-1 !px-2.5 !text-xs disabled:opacity-40"
            disabled={current + 1 >= pages}
            onClick={() => setPage(current + 1)}
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>
  );
}
