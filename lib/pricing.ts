/** Retail markup applied on top of Printify's base (blank + print) cost. */
const DEFAULT_MARKUP = 1.8;

export function markupMultiplier(): number {
  const raw = Number(process.env.MARKUP_MULTIPLIER);
  return Number.isFinite(raw) && raw > 1 ? raw : DEFAULT_MARKUP;
}

/** Rounds up to the nearest .99 for a normal-looking storefront price. */
export function retailPriceCents(baseCostCents: number): number {
  const marked = baseCostCents * markupMultiplier();
  const dollars = Math.ceil(marked / 100);
  return dollars * 100 - 1;
}

export function formatCents(cents: number): string {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });
}
