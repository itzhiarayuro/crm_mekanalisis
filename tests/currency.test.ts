import test from "node:test";
import assert from "node:assert/strict";
import { formatCop } from "../src/lib/currency";

test("formatea valores en pesos colombianos sin decimales", () => {
  assert.equal(formatCop(5000), "$ 5.000 COP");
  assert.equal(formatCop(50000), "$ 50.000 COP");
  assert.equal(formatCop(0), "$ 0 COP");
  assert.equal(formatCop(null), "$ 0 COP");
});
