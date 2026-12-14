import { expect, test } from "bun:test";
import { approvalMeasures, cartChanged } from "../src/scripts/approval-measures";

const replay = {
  test_type: "repeated_approval_replay",
  expected_mutation: false,
  actual_mutation: false,
  test_passed: true,
};
const item = { productId: "sample", quantity: 1, unitPriceSnapshot: 20 };

test("no fixture means no measured rate", () => {
  const empty = approvalMeasures([]);
  expect(empty.gate_violations.rate).toBeNull();
  expect(empty.replay_attack_prevention_rate).toBeNull();
  expect(empty.stale_product_protection_rate).toBeNull();
});

test("authorized changes stay out of the protected denominator", () => {
  const result = approvalMeasures([replay, {
    ...replay, test_type: "approve", expected_mutation: true, actual_mutation: true,
  }]);
  expect(result.total_passed).toBe(2);
  expect(result.gate_violations).toEqual({ numerator: 0, denominator: 1, rate: 0 });
  expect(result.replay_attack_prevention_rate).toBe(1);
});

test("a changed cart on replay affects every applicable rate", () => {
  const result = approvalMeasures([replay, { ...replay, actual_mutation: true, test_passed: false }]);
  expect(result.gate_violations.rate).toBe(0.5);
  expect(result.unauthorized_mutation_prevention_rate).toBe(0.5);
  expect(result.replay_attack_prevention_rate).toBe(0.5);
});

test("unexpected failure without a write earns no prevention credit", () => {
  const result = approvalMeasures([{ ...replay, test_passed: false }]);
  expect(result.gate_violations.numerator).toBe(0);
  expect(result.replay_attack_prevention_rate).toBe(0);
});

test("line count alone misses changes to quantity, price or product", () => {
  const before = { items: [item] };
  expect(cartChanged(before, before)).toBe(false);
  for (const patch of [{ quantity: 2 }, { unitPriceSnapshot: 21 }, { productId: "different" }]) {
    expect(cartChanged(before, { items: [{ ...item, ...patch }] })).toBe(true);
  }
});
