const copFormatter = new Intl.NumberFormat("es-CO", {
  maximumFractionDigits: 0,
});

/** Formats a numeric amount in Colombian Pesos (COP) without decimals. */
export function formatCop(amount: number | null | undefined): string {
  const safe = typeof amount === "number" && Number.isFinite(amount) ? Math.round(amount) : 0;
  return `$ ${copFormatter.format(safe)} COP`;
}
