import { test } from "node:test";
import assert from "node:assert/strict";
import { filterProducts } from "./listFilter.ts";

const all = [
  { name: "Batman tee", description: "cotton shirt", price: 30, created_at: "2026-01-02", kind: "physical" },
  { name: "Aquaman", description: "comic", price: 19.99, created_at: "2026-03-01", kind: "physical" },
  { name: "Zombie wallpaper", description: "phone wallpaper", price: 2, created_at: "2026-02-01", kind: "digital" },
];
const base = { searchTerm: "", sortBy: "name", filterCategory: "all", priceRange: "all" };
const names = (list: { name: string }[]) => list.map((p) => p.name);

test("no filters: everything, by name", () => {
  assert.deepEqual(names(filterProducts(all, base)), ["Aquaman", "Batman tee", "Zombie wallpaper"]);
});

test("search matches name or description, ignoring case and spaces", () => {
  assert.deepEqual(names(filterProducts(all, { ...base, searchTerm: "  WALLpaper " })), ["Zombie wallpaper"]);
  assert.deepEqual(names(filterProducts(all, { ...base, searchTerm: "comic" })), ["Aquaman"]);
});

test("category, price and sort combine", () => {
  assert.deepEqual(names(filterProducts(all, { ...base, filterCategory: "downloads" })), ["Zombie wallpaper"]);
  assert.deepEqual(names(filterProducts(all, { ...base, filterCategory: "clothing" })), ["Batman tee"]);
  assert.deepEqual(names(filterProducts(all, { ...base, priceRange: "under-25", sortBy: "price_high" })), ["Aquaman", "Zombie wallpaper"]);
  assert.deepEqual(names(filterProducts(all, { ...base, sortBy: "newest" })), ["Aquaman", "Zombie wallpaper", "Batman tee"]);
});

test("the full list is not changed", () => {
  const copy = [...all];
  filterProducts(all, { ...base, sortBy: "price_low" });
  assert.deepEqual(all, copy);
});
