import { checkout } from "./cart";
import { taxLabel } from "./receipt.js";
export function CheckoutSummary() {
  const cart = checkout([1299, 500]);
  return (
    <section>
      <h1>Order summary</h1>
      <p>{taxLabel(cart.subtotal)}</p>
      <strong>Total: ${(cart.total / 100).toFixed(2)}</strong>
    </section>
  );
}
