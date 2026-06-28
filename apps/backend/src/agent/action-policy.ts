export function isExplicitAddToCartRequest(text: string) {
  return /\b(add|put|place)\b.*\b(cart|bag)\b/i.test(text);
}

export function isExplicitCheckoutRequest(text: string) {
  return /\b(prepare checkout|checkout|check out)\b/i.test(text);
}

export function isExplicitCheckoutConfirmation(text: string) {
  return (
    /\b(confirm|complete|place|submit)\b.*\b(checkout|order)\b/i.test(text) &&
    /\b(sandbox|no real payment|disclaimer|non-medical|non medical)\b/i.test(text)
  );
}

export function isReportRequest(text: string) {
  return /\b(report|pdf|history)\b/i.test(text);
}
