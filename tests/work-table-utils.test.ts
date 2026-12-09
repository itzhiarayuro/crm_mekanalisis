import test from "node:test";
import assert from "node:assert/strict";
import { filterAndSortRows, paginateRows, type TableColumnDef } from "../src/lib/work-table-utils";

type Row = { id: string; name: string; amount: number; status: string };

const columns: TableColumnDef<Row>[] = [
  { key: "name", label: "Nombre", type: "text" },
  { key: "amount", label: "Valor", type: "number" },
  { key: "status", label: "Estado", type: "text" },
];

const rows: Row[] = [
  { id: "1", name: "Carlos", amount: 5000, status: "nuevo" },
  { id: "2", name: "Ana", amount: 50000, status: "contactado" },
  { id: "3", name: "Beatriz", amount: 60000, status: "nuevo" },
];

test("filtra por columna numérica con operadores >= y ordena ascendente", () => {
  const result = filterAndSortRows(rows, columns, {
    search: "",
    filters: { amount: ">=50000", status: "nuevo" },
    sort: { key: "name", direction: 1 },
  });
  assert.deepEqual(
    result.map((r) => r.id),
    ["3"],
  );
});

test("ordena texto en español y pagina correctamente", () => {
  const sorted = filterAndSortRows(rows, columns, {
    search: "",
    filters: {},
    sort: { key: "name", direction: 1 },
  });
  assert.deepEqual(
    sorted.map((r) => r.name),
    ["Ana", "Beatriz", "Carlos"],
  );
  const paged = paginateRows(sorted, 1, 2);
  assert.equal(paged.pages, 2);
  assert.deepEqual(
    paged.visible.map((r) => r.name),
    ["Carlos"],
  );
});
