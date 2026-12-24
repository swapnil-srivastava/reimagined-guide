// Text for cancelled held payments, without server imports so it can be tested

export interface HeldShortfall {
  name: string;
  ordered: number;
  in_stock: number;
}

export function soldOutLines(shortfalls: HeldShortfall[]): string[] {
  return shortfalls.map((s) =>
    s.in_stock <= 0 ? `${s.name}: sold out` : `${s.name}: you ordered ${s.ordered}, only ${s.in_stock} left`
  );
}

export interface StockRow {
  id: string;
  name: string;
  stock: number | null;
}

/**
 * Items that can't be filled from current stock, checked just before PayPal
 * takes the money (shop audit S18). The same rule as priceCart: stock counts
 * for physical products and download copies alike.
 */
export function stockShortfalls(items: { product_id: string | null; quantity: number }[], products: StockRow[]): HeldShortfall[] {
  const wanted = new Map<string, number>();
  for (const item of items) {
    if (item.product_id) wanted.set(item.product_id, (wanted.get(item.product_id) ?? 0) + item.quantity);
  }
  const out: HeldShortfall[] = [];
  for (const [id, ordered] of Array.from(wanted.entries())) {
    const product = products.find((p) => p.id === id);
    const inStock = Math.max(Number(product?.stock ?? 0), 0);
    if (!product || inStock < ordered) out.push({ name: product?.name ?? "An item", ordered, in_stock: inStock });
  }
  return out;
}
