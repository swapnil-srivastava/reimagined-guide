import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { NextPage } from "next";
import Link from "next/link";
import { useRouter } from "next/router";
import { defineMessages, useIntl } from "react-intl";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faBoxesStacked, faMinus, faPlus } from "@fortawesome/free-solid-svg-icons";

import AuthCheck from "../../components/AuthCheck";
import Metatags from "../../components/Metatags";
import { supaClient } from "../../supa-client";
import { Button, ChipGroup, Field, Notice, Panel, Pill, inputClass } from "../../components/booking/admin/ui";
import { formatEuro } from "../../lib/orders";
import DigitalFilePanel from "../../components/admin/DigitalFilePanel";
import { refreshLinksPage } from "../../lib/admin/refreshLinks";
import {
  FieldError,
  MAX_DESCRIPTION,
  MAX_NAME,
  MAX_PRICE,
  MAX_STOCK,
  ProductDraft,
  isLowStock,
  stockLevel,
  validateDraft,
} from "../../lib/product/edit";

// e.g. localhost:3000/admin/products?filter=low
// Admins change product names, prices and stock here (admin_update_product,
// migration 20261015170000; stock is saved as a change). Stock also goes down
// with each paid order (save_order_items) and back up on a full refund, and
// the admin gets an email when a sale takes a product to its low-stock level.

const m = defineMessages({
  title: { id: "products-admin-title", description: "Products admin page heading", defaultMessage: "Products" },
  subtitle: {
    id: "products-admin-subtitle",
    description: "Products admin page subtitle",
    defaultMessage: "Prices and stock for the shop. Stock goes down with each sale.",
  },
  back: { id: "products-admin-back", description: "Link back to the admin page", defaultMessage: "Admin" },
  add: { id: "products-admin-add", description: "Link to the form that adds a product, on the shop page", defaultMessage: "Add a product" },
  notAdmin: { id: "products-admin-not-admin", description: "Products admin: shown to non-admins", defaultMessage: "Only admins can manage products." },
  loadFailed: {
    id: "products-admin-load-failed",
    description: "Products admin: products could not be loaded",
    defaultMessage: "Products couldn't be loaded ({error}). If this is the first time, the products migration may not have been run yet.",
  },
  retry: { id: "products-admin-retry", description: "Products admin: try loading again", defaultMessage: "Try again" },
  summary: {
    id: "products-admin-summary",
    description: "Products admin: number of products and how many are low on stock",
    defaultMessage: "{count, plural, one {# product} other {# products}} · {low, plural, =0 {none low on stock} other {# low on stock}}",
  },
  shownCount: {
    id: "products-admin-shown",
    description: "Products admin: how many products match the search or filter",
    defaultMessage: "{count, plural, =0 {No matches} one {# shown} other {# shown}}",
  },
  loading: { id: "products-admin-loading", description: "Products admin: screen reader text while loading", defaultMessage: "Loading products…" },
  discard: {
    id: "products-admin-discard",
    description: "Products admin: confirm closing a form with unsaved changes",
    defaultMessage: "Your changes to {name} aren't saved. Close the form anyway?",
  },
  search: { id: "products-admin-search", description: "Products admin: search box label", defaultMessage: "Search products" },
  filter: { id: "products-admin-filter", description: "Products admin: label of the filter chips", defaultMessage: "Show" },
  filterAll: { id: "products-admin-filter-all", description: "Products admin filter: every product", defaultMessage: "All" },
  filterLow: { id: "products-admin-filter-low", description: "Products admin filter: low on stock or sold out", defaultMessage: "Low on stock" },
  filterHidden: { id: "products-admin-filter-hidden", description: "Products admin filter: products hidden from the shop", defaultMessage: "Hidden" },
  hidden: { id: "products-admin-hidden", description: "Products admin pill: the product is not shown in the shop", defaultMessage: "Hidden from shop" },
  visibility: { id: "products-admin-visibility", description: "Products admin: section that shows or hides a product", defaultMessage: "Shop" },
  visibleHint: {
    id: "products-admin-visible-hint",
    description: "Products admin: what hiding a product does",
    defaultMessage: "Hiding takes the product off the shop, links page and favourites, and nobody can buy it. Past orders, refunds and downloads keep working.",
  },
  hiddenHint: {
    id: "products-admin-hidden-hint",
    description: "Products admin: the product is hidden now",
    defaultMessage: "Customers can't see or buy this product. Past orders, refunds and downloads keep working.",
  },
  hide: { id: "products-admin-hide", description: "Products admin: hide the product from the shop", defaultMessage: "Hide from shop" },
  show: { id: "products-admin-show", description: "Products admin: show a hidden product in the shop again", defaultMessage: "Show in shop" },
  none: { id: "products-admin-none", description: "Products admin: no product matches the search or filter", defaultMessage: "No products match." },
  noneLow: { id: "products-admin-none-low", description: "Products admin: nothing is low on stock", defaultMessage: "Nothing is low on stock." },
  soldOut: { id: "products-admin-sold-out", description: "Products admin pill: stock is 0", defaultMessage: "Sold out" },
  low: { id: "products-admin-low", description: "Products admin pill: stock at or below the low-stock level", defaultMessage: "{count} left" },
  inStock: { id: "products-admin-in-stock", description: "Products admin pill: stock is fine", defaultMessage: "{count} in stock" },
  edit: { id: "products-admin-edit", description: "Products admin: open the edit form", defaultMessage: "Edit" },
  editFor: { id: "products-admin-edit-for", description: "Products admin: screen reader label of the edit button", defaultMessage: "Edit {name}" },
  name: { id: "products-admin-name", description: "Products admin field: product name", defaultMessage: "Name" },
  description: { id: "products-admin-description", description: "Products admin field: product description", defaultMessage: "Description" },
  price: { id: "products-admin-price", description: "Products admin field: price in euros", defaultMessage: "Price (€)" },
  stock: { id: "products-admin-stock", description: "Products admin field: number in stock", defaultMessage: "In stock" },
  lowStock: { id: "products-admin-low-stock", description: "Products admin field: low-stock email level", defaultMessage: "Email me when stock drops to" },
  lowStockHint: {
    id: "products-admin-low-stock-hint",
    description: "Products admin: explains the low-stock level",
    defaultMessage: "Or lower, after a sale. 0 means only when it sells out.",
  },
  less: { id: "products-admin-stock-less", description: "Products admin: lower stock by one", defaultMessage: "Remove one from stock" },
  more: { id: "products-admin-stock-more", description: "Products admin: raise stock by one", defaultMessage: "Add one to stock" },
  save: { id: "products-admin-save", description: "Products admin: save the changes", defaultMessage: "Save" },
  saving: { id: "products-admin-saving", description: "Products admin: the save is running", defaultMessage: "Saving…" },
  cancel: { id: "products-admin-cancel", description: "Products admin: close the form without saving", defaultMessage: "Cancel" },
  saved: { id: "products-admin-saved", description: "Products admin: the changes were saved", defaultMessage: "Saved {name}." },
  saveFailed: { id: "products-admin-save-failed", description: "Products admin: saving failed", defaultMessage: "Saving failed ({error}). Please try again." },
  stockBelowZero: {
    id: "products-admin-stock-below-zero",
    description: "Products admin: the stock change would go below 0 because of sales while the form was open",
    defaultMessage: "Some sold while you were editing, so stock would go below 0. Stock is now {stock}. Check the number and save again.",
  },
  gone: { id: "products-admin-gone", description: "Products admin: the product was deleted meanwhile", defaultMessage: "This product no longer exists." },
  errRequired: { id: "products-admin-err-required", description: "Products admin field error: empty", defaultMessage: "Required." },
  errNameLong: { id: "products-admin-err-name-long", description: "Products admin field error: name too long", defaultMessage: "At most {max} characters." },
  errPriceFormat: {
    id: "products-admin-err-price-format",
    description: "Products admin field error: price not a number",
    defaultMessage: "Use a number like 19 or 19.90.",
  },
  errPriceLow: { id: "products-admin-err-price-low", description: "Products admin field error: price is 0", defaultMessage: "The price must be more than 0." },
  errPriceHigh: { id: "products-admin-err-price-high", description: "Products admin field error: price too high", defaultMessage: "At most {max}." },
  errCountFormat: { id: "products-admin-err-count-format", description: "Products admin field error: not a whole number", defaultMessage: "Use a whole number, 0 or more." },
  errCountHigh: { id: "products-admin-err-count-high", description: "Products admin field error: number too high", defaultMessage: "At most {max}." },
});

interface ProductRow {
  id: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  low_stock_threshold: number;
  image_url: string | null;
  hidden: boolean;
}

const PRODUCT_COLUMNS = "id, name, description, price, stock, low_stock_threshold, image_url, hidden";

type Filter = "all" | "low" | "hidden";

/** Low on stock only matters for products that are for sale */
const needsStock = (p: ProductRow) => !p.hidden && isLowStock(p);

const AdminProducts: NextPage = () => {
  const intl = useIntl();
  return (
    <>
      <Metatags title={intl.formatMessage(m.title)} />
      <div className="booking-ui font-poppins [&_button]:font-poppins [&_input]:font-poppins [&_textarea]:font-poppins min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <AuthCheck>
            <AdminOnly />
          </AuthCheck>
        </div>
      </div>
    </>
  );
};

function AdminOnly() {
  const intl = useIntl();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  useEffect(() => {
    supaClient.rpc("is_admin").then(({ data }) => setIsAdmin(data === true));
  }, []);
  if (isAdmin === null) return <ListSkeleton />;
  if (!isAdmin) return <Panel>{intl.formatMessage(m.notAdmin)}</Panel>;
  return <ProductsAdmin />;
}

function ProductsAdmin() {
  const intl = useIntl();
  const router = useRouter();
  const [products, setProducts] = useState<ProductRow[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savedName, setSavedName] = useState<string | null>(null);
  // The open form's unsaved changes, so they aren't lost by accident
  const dirty = useRef(false);
  const editingName = (products ?? []).find((p) => p.id === editingId)?.name ?? "";
  const mayClose = () => !dirty.current || window.confirm(intl.formatMessage(m.discard, { name: editingName }));

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (!dirty.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const filter: Filter = router.query.filter === "low" || router.query.filter === "hidden" ? router.query.filter : "all";
  const setFilter = (next: Filter) =>
    router.replace({ pathname: router.pathname, query: next === "all" ? {} : { filter: next } }, undefined, { shallow: true, scroll: false });

  const load = useCallback(async () => {
    setLoadError(null);
    const { data, error } = await supaClient.from("products").select(PRODUCT_COLUMNS).order("name");
    if (error) {
      console.error("Loading products failed", error);
      setLoadError(error.message);
      return;
    }
    setProducts((data ?? []) as ProductRow[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const replaceProduct = (row: ProductRow) =>
    setProducts((list) => (list ?? []).map((p) => (p.id === row.id ? row : p)));
  const removeProduct = (id: string) => setProducts((list) => (list ?? []).filter((p) => p.id !== id));

  const lowCount = useMemo(
    () => (products ?? []).filter(needsStock).length,
    [products]
  );
  const hiddenCount = useMemo(() => (products ?? []).filter((p) => p.hidden).length, [products]);

  const shown = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    const list = (products ?? []).filter(
      (p) =>
        (filter === "all" || (filter === "hidden" ? p.hidden : needsStock(p))) &&
        (!needle || p.name.toLocaleLowerCase().includes(needle) || (p.description ?? "").toLocaleLowerCase().includes(needle))
    );
    // Low on stock: the emptiest first
    return filter === "low" ? [...list].sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name)) : list;
  }, [products, query, filter]);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4">
        <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-medium underline-offset-4 hover:underline w-fit">
          <FontAwesomeIcon icon={faArrowLeft} className="w-3.5 h-3.5" aria-hidden="true" />
          {intl.formatMessage(m.back)}
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="flex items-center justify-center w-10 h-10 shrink-0 rounded-xl bg-[var(--color-primary-deep)] text-[var(--text-on-primary)]">
              <FontAwesomeIcon icon={faBoxesStacked} className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold">{intl.formatMessage(m.title)}</h1>
              <p className="text-sm text-[var(--text-muted)] max-w-xl">{intl.formatMessage(m.subtitle)}</p>
            </div>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold border border-[var(--border-subtle)] bg-[var(--surface-inset)] hover:bg-[color-mix(in_srgb,var(--text-primary)_10%,var(--bg-primary))] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--text-primary)]"
          >
            <FontAwesomeIcon icon={faPlus} className="w-3.5 h-3.5" aria-hidden="true" />
            {intl.formatMessage(m.add)}
          </Link>
        </div>
      </header>

      {loadError ? (
        <Panel>
          <div className="flex flex-col gap-3 items-start">
            <Notice tone="danger">{intl.formatMessage(m.loadFailed, { error: loadError })}</Notice>
            <Button onClick={load}>{intl.formatMessage(m.retry)}</Button>
          </div>
        </Panel>
      ) : products === null ? (
        <ListSkeleton />
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <label className="flex flex-col gap-1 text-sm font-semibold flex-1 min-w-0">
              {intl.formatMessage(m.search)}
              <input
                type="search"
                className={inputClass}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            <ChipGroup<Filter>
              label={intl.formatMessage(m.filter)}
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: intl.formatMessage(m.filterAll) },
                { value: "low", label: `${intl.formatMessage(m.filterLow)} (${lowCount})` },
                { value: "hidden", label: `${intl.formatMessage(m.filterHidden)} (${hiddenCount})` },
              ]}
            />
          </div>

          <p className="text-sm text-[var(--text-muted)]" aria-live="polite">
            {intl.formatMessage(m.summary, { count: products.length, low: lowCount })}
            {(query.trim() || filter !== "all") && ` · ${intl.formatMessage(m.shownCount, { count: shown.length })}`}
          </p>

          {/* Always rendered, so screen readers announce the text when it appears */}
          <div role="status">
            {savedName && (
              <div className="rounded-lg border-l-4 border-[var(--status-success)] bg-[var(--surface-inset)] px-3 py-2 text-sm">
                {intl.formatMessage(m.saved, { name: savedName })}
              </div>
            )}
          </div>

          {shown.length === 0 ? (
            <Panel>
              <p className="text-sm">{intl.formatMessage(filter === "low" && !query.trim() ? m.noneLow : m.none)}</p>
            </Panel>
          ) : (
            <ul className="flex flex-col gap-3">
              {shown.map((product) => (
                <li key={product.id}>
                  <ProductItem
                    product={product}
                    editing={editingId === product.id}
                    onEdit={() => {
                      if (!mayClose()) return;
                      dirty.current = false;
                      setSavedName(null);
                      setEditingId(product.id);
                    }}
                    onClose={() => {
                      if (!mayClose()) return;
                      dirty.current = false;
                      setEditingId(null);
                    }}
                    onRefresh={replaceProduct}
                    onDirty={(value) => {
                      dirty.current = value;
                    }}
                    onSaved={(row) => {
                      dirty.current = false;
                      replaceProduct(row);
                      setEditingId(null);
                      setSavedName(row.name);
                    }}
                    onGone={() => {
                      dirty.current = false;
                      removeProduct(product.id);
                      setEditingId(null);
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function StockPill({ product }: { product: ProductRow }) {
  const intl = useIntl();
  const level = stockLevel(product.stock, product.low_stock_threshold);
  if (level === "out") return <Pill tone="danger">{intl.formatMessage(m.soldOut)}</Pill>;
  if (level === "low") return <Pill tone="warning">{intl.formatMessage(m.low, { count: product.stock })}</Pill>;
  return <Pill tone="muted">{intl.formatMessage(m.inStock, { count: product.stock })}</Pill>;
}

function ProductItem({
  product,
  editing,
  onEdit,
  onClose,
  onRefresh,
  onDirty,
  onSaved,
  onGone,
}: {
  product: ProductRow;
  editing: boolean;
  onEdit: () => void;
  onClose: () => void;
  onRefresh: (row: ProductRow) => void;
  onDirty: (dirty: boolean) => void;
  onSaved: (row: ProductRow) => void;
  onGone: () => void;
}) {
  const intl = useIntl();
  const editButton = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(editing);
  // The Edit button replaces the form, so focus goes back to it on close
  useEffect(() => {
    if (wasEditing.current && !editing) editButton.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  return (
    <article
      className="rounded-2xl bg-[var(--surface-raised)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-md p-4"
      aria-label={product.name}
    >
      <div className="flex items-center gap-3 sm:gap-4">
        {product.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.image_url}
            alt=""
            width={56}
            height={56}
            loading="lazy"
            className="w-14 h-14 shrink-0 rounded-lg object-cover bg-[var(--surface-inset)]"
          />
        ) : (
          <span className="w-14 h-14 shrink-0 rounded-lg bg-[var(--surface-inset)]" aria-hidden="true" />
        )}
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold break-words">{product.name}</h2>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-sm">
            <span className="tabular-nums">{formatEuro(intl, product.price)}</span>
            <StockPill product={product} />
            {product.hidden && <Pill tone="muted">{intl.formatMessage(m.hidden)}</Pill>}
          </div>
        </div>
        {!editing && (
          <Button ref={editButton} onClick={onEdit} aria-label={intl.formatMessage(m.editFor, { name: product.name })}>
            {intl.formatMessage(m.edit)}
          </Button>
        )}
      </div>
      {editing && <EditForm product={product} onClose={onClose} onRefresh={onRefresh} onDirty={onDirty} onSaved={onSaved} onGone={onGone} />}
      {editing && <DigitalFilePanel productId={product.id} />}
      {editing && <VisibilityPanel product={product} onChanged={onRefresh} />}
    </article>
  );
}

/** Shows or hides the product at once, apart from the form's unsaved fields */
function VisibilityPanel({ product, onChanged }: { product: ProductRow; onChanged: (row: ProductRow) => void }) {
  const intl = useIntl();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const toggle = async () => {
    setBusy(true);
    setFailure(null);
    const { data, error } = await supaClient
      .from("products")
      .update({ hidden: !product.hidden })
      .eq("id", product.id)
      .select("hidden")
      .maybeSingle();
    setBusy(false);
    if (error || !data) {
      setFailure(error ? intl.formatMessage(m.saveFailed, { error: error.message }) : intl.formatMessage(m.gone));
      return;
    }
    refreshLinksPage();
    onChanged({ ...product, hidden: data.hidden });
  };

  return (
    <fieldset className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex flex-col gap-3 items-start">
      <legend className="text-sm font-semibold">{intl.formatMessage(m.visibility)}</legend>
      <p className="text-sm text-[var(--text-muted)]" aria-live="polite">
        {intl.formatMessage(product.hidden ? m.hiddenHint : m.visibleHint)}
      </p>
      <Button onClick={toggle} disabled={busy}>
        {intl.formatMessage(product.hidden ? m.show : m.hide)}
      </Button>
      {failure && <Notice tone="danger">{failure}</Notice>}
    </fieldset>
  );
}

const toDraft = (p: ProductRow): ProductDraft => ({
  name: p.name,
  description: p.description ?? "",
  price: String(p.price),
  stock: String(p.stock),
  lowStock: String(p.low_stock_threshold),
});

const FIELDS = ["name", "description", "price", "stock", "lowStock"] as const;

function EditForm({
  product,
  onClose,
  onRefresh,
  onDirty,
  onSaved,
  onGone,
}: {
  product: ProductRow;
  onClose: () => void;
  onRefresh: (row: ProductRow) => void;
  onDirty: (dirty: boolean) => void;
  onSaved: (row: ProductRow) => void;
  onGone: () => void;
}) {
  const intl = useIntl();
  const id = useId();
  const [draft, setDraft] = useState<ProductDraft>(() => toDraft(product));
  const [errors, setErrors] = useState<Partial<Record<keyof ProductDraft, FieldError>>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [gone, setGone] = useState(false);
  // Set on a failed save; focused once the errors have rendered, so screen
  // readers read the field together with its error
  const [focusField, setFocusField] = useState<keyof ProductDraft | null>("name");

  useEffect(() => {
    if (!focusField) return;
    document.getElementById(`${id}-${focusField}`)?.focus();
    setFocusField(null);
  }, [focusField, id]);

  useEffect(() => {
    const initial = toDraft(product);
    onDirty(FIELDS.some((f) => draft[f] !== initial[f]));
  }, [draft, product, onDirty]);

  const set = (field: keyof ProductDraft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDraft((d) => ({ ...d, [field]: e.target.value }));

  const stepStock = (delta: number) =>
    setDraft((d) => {
      const current = /^\d+$/.test(d.stock.trim()) ? Number(d.stock.trim()) : product.stock;
      return { ...d, stock: String(Math.min(MAX_STOCK, Math.max(0, current + delta))) };
    });

  const errorText = (field: keyof ProductDraft): string | null => {
    const error = errors[field];
    if (!error) return null;
    if (error === "required") return intl.formatMessage(m.errRequired);
    if (error === "too_long") return intl.formatMessage(m.errNameLong, { max: field === "name" ? MAX_NAME : MAX_DESCRIPTION });
    if (field === "price") {
      if (error === "too_low") return intl.formatMessage(m.errPriceLow);
      if (error === "too_high") return intl.formatMessage(m.errPriceHigh, { max: formatEuro(intl, MAX_PRICE) });
      return intl.formatMessage(m.errPriceFormat);
    }
    if (error === "too_high") return intl.formatMessage(m.errCountHigh, { max: intl.formatNumber(MAX_STOCK) });
    return intl.formatMessage(m.errCountFormat);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setFailure(null);
    const checked = validateDraft(draft);
    if ("errors" in checked) {
      setErrors(checked.errors);
      setFocusField(FIELDS.find((f) => checked.errors[f]) ?? null);
      return;
    }
    setErrors({});
    setSaving(true);
    // Stock is saved as a change from what the form opened with, so a sale
    // between opening and saving is kept rather than overwritten
    const { changes } = checked;
    const { data, error } = await supaClient.rpc("admin_update_product", {
      p_product_id: product.id,
      p_name: changes.name,
      p_description: changes.description,
      p_price: changes.price,
      p_low_stock_threshold: changes.low_stock_threshold,
      p_stock_change: changes.stock - product.stock,
    });
    setSaving(false);
    if (error?.code === "23514") {
      // The change would take stock below 0 (sales took more meanwhile):
      // show the current stock, and save the next change from it
      const { data: fresh } = await supaClient.from("products").select(PRODUCT_COLUMNS).eq("id", product.id).maybeSingle();
      if (fresh) {
        onRefresh(fresh as ProductRow);
        setDraft((d) => ({ ...d, stock: String(fresh.stock) }));
      }
      setFailure(intl.formatMessage(m.stockBelowZero, { stock: fresh?.stock ?? "?" }));
      setFocusField("stock");
      return;
    }
    if (error) {
      setFailure(intl.formatMessage(m.saveFailed, { error: error.message }));
      return;
    }
    const row = (data as ProductRow[] | null)?.[0];
    if (!row) {
      // Stays until Cancel, which then takes the product off the list
      setFailure(intl.formatMessage(m.gone));
      setGone(true);
      return;
    }
    // Name, price or stock of a download may show on /links
    refreshLinksPage();
    onSaved(row);
  };

  // A labelled input with its id, error line and aria wiring
  const field = (name: keyof ProductDraft, label: string, input: (props: Record<string, unknown>) => React.ReactNode, hint?: string) => (
    <div className="flex flex-col gap-1">
      <Field label={label} htmlFor={`${id}-${name}`}>
        {input({
          id: `${id}-${name}`,
          value: draft[name],
          onChange: set(name),
          autoComplete: "off",
          "aria-invalid": errors[name] ? true : undefined,
          "aria-describedby": [hint && `${id}-${name}-hint`, errors[name] && `${id}-${name}-error`].filter(Boolean).join(" ") || undefined,
        })}
        {hint && (
          <p id={`${id}-${name}-hint`} className="text-xs text-[var(--text-muted)]">
            {hint}
          </p>
        )}
      </Field>
      {errors[name] && (
        <p id={`${id}-${name}-error`} className="text-xs font-medium text-[var(--status-danger)]">
          {errorText(name)}
        </p>
      )}
    </div>
  );

  return (
    <form onSubmit={save} noValidate className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          {field("name", intl.formatMessage(m.name), (props) => <input {...props} className={inputClass} maxLength={MAX_NAME + 20} />)}
        </div>
        <div className="sm:col-span-2">
          {field("description", intl.formatMessage(m.description), (props) => (
            <textarea {...props} className={`${inputClass} min-h-[88px]`} rows={3} />
          ))}
        </div>
        {field("price", intl.formatMessage(m.price), (props) => <input {...props} className={inputClass} inputMode="decimal" />)}
        {field("stock", intl.formatMessage(m.stock), (props) => (
          <div className="flex gap-2">
            <Button onClick={() => stepStock(-1)} aria-label={intl.formatMessage(m.less)} className="w-11 shrink-0 px-0">
              <FontAwesomeIcon icon={faMinus} className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>
            <input {...props} className={`${inputClass} text-center tabular-nums`} inputMode="numeric" />
            <Button onClick={() => stepStock(1)} aria-label={intl.formatMessage(m.more)} className="w-11 shrink-0 px-0">
              <FontAwesomeIcon icon={faPlus} className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>
          </div>
        ))}
        <div className="sm:col-span-2 sm:max-w-xs">
          {field(
            "lowStock",
            intl.formatMessage(m.lowStock),
            (props) => <input {...props} className={`${inputClass} tabular-nums`} inputMode="numeric" />,
            intl.formatMessage(m.lowStockHint)
          )}
        </div>
      </div>

      {failure && <Notice tone="danger">{failure}</Notice>}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" disabled={saving || gone}>
          {intl.formatMessage(saving ? m.saving : m.save)}
        </Button>
        <Button onClick={gone ? onGone : onClose} disabled={saving}>
          {intl.formatMessage(m.cancel)}
        </Button>
      </div>
    </form>
  );
}

function ListSkeleton() {
  const intl = useIntl();
  return (
    <div className="flex flex-col gap-3" aria-busy="true">
      <p role="status" className="sr-only">
        {intl.formatMessage(m.loading)}
      </p>
      {[0, 1, 2].map((i) => (
        <div key={i} className="rounded-2xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] p-4 flex items-center gap-4 motion-safe:animate-pulse">
          <div className="w-14 h-14 rounded-lg bg-[var(--surface-inset)]" />
          <div className="flex-1">
            <div className="h-4 w-40 rounded bg-[var(--surface-inset)] mb-2" />
            <div className="h-3 w-24 rounded bg-[var(--surface-inset)]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default AdminProducts;
