// The shop list on /products: loaded from the database once per visit, then
// searched, filtered and sorted in the browser (shop audit S15: it used to ask
// the database for every product on each key press).

export interface ListProduct {
  name?: string | null;
  description?: string | null;
  price?: number | null;
  created_at?: string | null;
  kind?: string | null;
}

export interface ListOptions {
  searchTerm: string;
  sortBy: string;
  filterCategory: string;
  priceRange: string;
}

// Keyword guesses until products have real categories
const CATEGORY_WORDS: Record<string, string[]> = {
  electronics: ["electronic", "device", "tech", "digital"],
  clothing: ["shirt", "clothing", "apparel", "wear"],
  home: ["home", "garden", "furniture", "decor"],
  books: ["book", "read", "novel", "guide"],
};

function inCategory(product: ListProduct, category: string): boolean {
  if (category === "all") return true;
  if (category === "downloads") return product.kind === "digital";
  const words = CATEGORY_WORDS[category];
  if (!words) return true;
  const text = `${product.name ?? ""} ${product.description ?? ""}`.toLowerCase();
  return words.some((word) => text.includes(word));
}

function inPriceRange(product: ListProduct, range: string): boolean {
  const price = product.price || 0;
  switch (range) {
    case "under-25": return price < 25;
    case "25-50": return price >= 25 && price <= 50;
    case "50-100": return price >= 50 && price <= 100;
    case "over-100": return price > 100;
    default: return true;
  }
}

const byName = (a: ListProduct, b: ListProduct) => (a.name ?? "").localeCompare(b.name ?? "");

export function filterProducts<T extends ListProduct>(all: T[], options: ListOptions): T[] {
  const term = options.searchTerm.trim().toLowerCase();
  const list = all.filter(
    (product) =>
      (!term || product.name?.toLowerCase().includes(term) || product.description?.toLowerCase().includes(term)) &&
      inCategory(product, options.filterCategory) &&
      inPriceRange(product, options.priceRange)
  );
  const sorted = [...list];
  if (options.sortBy === "price_low") sorted.sort((a, b) => (a.price || 0) - (b.price || 0));
  else if (options.sortBy === "price_high") sorted.sort((a, b) => (b.price || 0) - (a.price || 0));
  else if (options.sortBy === "newest") sorted.sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
  else sorted.sort(byName);
  return sorted;
}
