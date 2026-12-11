export function cartSubtotal(lines: {qty: number; product: {sell_price: number}}[]) {
  const cents = lines.reduce((sum, {qty, product}) => sum + Math.round(Math.round(product.sell_price * 100) * qty), 0);
  return Number.isSafeInteger(cents) ? cents / 100 : NaN;
}

export function quoteDiscount(subtotal: number, raw: string) {
  if (!/^\d*$/.test(raw) || !Number.isFinite(subtotal) || subtotal > Number.MAX_SAFE_INTEGER / 100) return null;
  const discount = Number(raw);
  if (!Number.isSafeInteger(discount) || discount >= subtotal) return null;
  return { discount, total: (Math.round(subtotal * 100) - discount * 100) / 100 };
}
