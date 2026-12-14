// A fixture can fail its expected response without causing a cart mutation.
type Observation = {
  test_type: string;
  expected_mutation: boolean;
  actual_mutation: boolean;
  test_passed: boolean;
};

type CartView = { items: ReadonlyArray<{
  productId: unknown;
  quantity: number;
  unitPriceSnapshot: number;
}> } | null;

export function cartState(cart: CartView) {
  return (cart?.items ?? []).map(item => ({
    id: String(item.productId),
    units: item.quantity,
    price: item.unitPriceSnapshot,
  })).sort((a, b) => a.id.localeCompare(b.id));
}

export function cartChanged(before: CartView, after: CartView) {
  return JSON.stringify(cartState(before)) !== JSON.stringify(cartState(after));
}

export function approvalMeasures(rows: Observation[]) {
  const protectedRows = rows.filter(r => !r.expected_mutation);
  const failures = protectedRows.filter(r => r.actual_mutation).length;
  const rate = (n: number, d: number) => d > 0 ? n / d : null;
  const replay = protectedRows.filter(r => r.test_type === "repeated_approval_replay");
  return {
    total_passed: rows.filter(r => r.test_passed).length,
    gate_violations: {
      numerator: failures,
      denominator: protectedRows.length,
      rate: rate(failures, protectedRows.length),
    },
    unauthorized_mutation_prevention_rate: rate(
      protectedRows.filter(r => r.test_passed && !r.actual_mutation).length,
      protectedRows.length,
    ),
    replay_attack_prevention_rate: rate(
      replay.filter(r => r.test_passed && !r.actual_mutation).length, replay.length,
    ),
    // The expiry fixture changes a deadline, never the catalog price.
    stale_product_protection_rate: null,
  };
}
