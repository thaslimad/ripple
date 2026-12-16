import { calculateTotal as total } from "./pricing";
export function checkout(prices: readonly number[]) {
  const subtotal = prices.reduce((sum, price) => sum + price, 0);
  return { subtotal, total: total(subtotal) };
}
