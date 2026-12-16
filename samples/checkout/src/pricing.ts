// Calculate in cents, rounding once on the subtotal.
export function calculateTax(subtotal: number) {
  return Math.round(subtotal * 0.08);
}
export function calculateTotal(subtotal: number) {
  return subtotal + calculateTax(subtotal);
}
