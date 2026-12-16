import { calculateTax } from "./pricing";
/** @param {number} subtotal Price in cents. */
export function taxLabel(subtotal) {
  return "Tax: $" + (calculateTax(subtotal) / 100).toFixed(2);
}
