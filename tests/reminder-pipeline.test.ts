import test from "node:test";
import assert from "node:assert/strict";
import { reminderInputSchema, summarizePipeline } from "../src/lib/reminder-input";

test("valida creación de recordatorio", () => {
  const parsed = reminderInputSchema.parse({
    title: "Llamar para confirmar propuesta",
    dueAt: "2026-12-10T15:00:00.000Z",
    kind: "call",
  });
  assert.equal(parsed.kind, "call");
});

test("calcula indicadores de pipeline abierto y clientes que requieren atención", () => {
  const now = new Date("2026-12-09T15:00:00.000Z");
  const summary = summarizePipeline(
    [
      { id: "c1", status: "prospecto", estimated_value: 50000 },
      { id: "c2", status: "caliente", estimated_value: 60000 },
      { id: "c3", status: "cliente_activo", estimated_value: 500000 },
      { id: "c4", status: "cliente_inactivo", estimated_value: 10000 },
    ],
    [
      { client_id: "c1", due_at: "2026-12-08T10:00:00.000Z", completed: false },
      { client_id: "c2", due_at: "2026-12-12T10:00:00.000Z", completed: false },
    ],
    now,
  );

  assert.equal(summary.openPipelineCop, 110000);
  assert.equal(summary.attentionCount, 1);
  assert.equal(summary.withoutNextActionCount, 0);
});
