import React, { useId, useState } from "react";
import { useSelector } from "react-redux";
import { defineMessages, useIntl } from "react-intl";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMinus, faPlus } from "@fortawesome/free-solid-svg-icons";

import { supaClient } from "../../supa-client";
import { Button, Field, Notice, inputClass } from "../booking/admin/ui";
import DigitalFilePanel from "./DigitalFilePanel";
import { formatEuro } from "../../lib/orders";
import {
  DEFAULT_LOW_STOCK,
  FieldError,
  MAX_DESCRIPTION,
  MAX_NAME,
  MAX_PRICE,
  MAX_STOCK,
  ProductDraft,
  validateDraft,
} from "../../lib/product/edit";
import { RootState } from "../../lib/interfaces/interface";

// The "Create Product" card on /products (admins only). Same fields and checks
// as the edit form on /admin/products. Once the product is saved, the
// download settings (Sell as a download, file, licence) open below it.

const m = defineMessages({
  heading: { id: "create-product-heading", description: "Create product card: heading", defaultMessage: "Add a product" },
  name: { id: "create-product-name", description: "Create product field: name", defaultMessage: "Name" },
  description: { id: "create-product-description", description: "Create product field: description", defaultMessage: "Description" },
  price: { id: "create-product-price", description: "Create product field: price in euros", defaultMessage: "Price (€)" },
  stock: { id: "create-product-stock", description: "Create product field: number in stock", defaultMessage: "In stock" },
  lowStock: { id: "create-product-low-stock", description: "Create product field: low-stock email level", defaultMessage: "Email me when stock drops to" },
  lowStockHint: {
    id: "create-product-low-stock-hint",
    description: "Create product: explains the low-stock level",
    defaultMessage: "Or lower, after a sale. 0 means only when it sells out.",
  },
  less: { id: "create-product-stock-less", description: "Create product: lower stock by one", defaultMessage: "Remove one from stock" },
  more: { id: "create-product-stock-more", description: "Create product: raise stock by one", defaultMessage: "Add one to stock" },
  image: { id: "create-product-image", description: "Create product field: product photo", defaultMessage: "Product image" },
  imageHint: { id: "create-product-image-hint", description: "Create product: product photo hint", defaultMessage: "Optional. Shown in the shop." },
  create: { id: "create-product-create", description: "Create product: save button", defaultMessage: "Create product" },
  creating: { id: "create-product-creating", description: "Create product: while saving", defaultMessage: "Creating…" },
  clear: { id: "create-product-clear", description: "Create product: empty the form", defaultMessage: "Clear" },
  created: {
    id: "create-product-created",
    description: "Create product: saved. Download settings follow below.",
    defaultMessage: "{name} is in the shop. To sell it as a download, tick the box below and upload the file.",
  },
  another: { id: "create-product-another", description: "Create product: start a new product after one was created", defaultMessage: "Add another product" },
  failed: { id: "create-product-failed", description: "Create product: saving failed", defaultMessage: "The product wasn't created ({error}). Please try again." },
  imageFailed: { id: "create-product-image-failed", description: "Create product: image upload failed", defaultMessage: "The image didn't upload ({error})." },
  errRequired: { id: "create-product-err-required", description: "Create product field error: empty", defaultMessage: "Required." },
  errTooLong: { id: "create-product-err-too-long", description: "Create product field error: too long", defaultMessage: "At most {max} characters." },
  errPriceFormat: { id: "create-product-err-price-format", description: "Create product field error: price not a number", defaultMessage: "Use a number like 19 or 19.90." },
  errPriceLow: { id: "create-product-err-price-low", description: "Create product field error: price is 0", defaultMessage: "The price must be more than 0." },
  errPriceHigh: { id: "create-product-err-price-high", description: "Create product field error: price too high", defaultMessage: "At most {max}." },
  errCountFormat: { id: "create-product-err-count-format", description: "Create product field error: not a whole number", defaultMessage: "Use a whole number, 0 or more." },
  errCountHigh: { id: "create-product-err-count-high", description: "Create product field error: number too high", defaultMessage: "At most {max}." },
});

const EMPTY: ProductDraft = { name: "", description: "", price: "", stock: "1", lowStock: String(DEFAULT_LOW_STOCK) };
const FIELDS = ["name", "description", "price", "stock", "lowStock"] as const;

export default function CreateProductForm() {
  const intl = useIntl();
  const id = useId();
  const { profile } = useSelector((state: RootState) => state.users).userInfo;
  const [draft, setDraft] = useState<ProductDraft>(EMPTY);
  const [image, setImage] = useState<File | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof ProductDraft, FieldError>>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<{ id: string; name: string; warning?: string } | null>(null);
  // Changing the key clears the file input after "Add another"
  const [formKey, setFormKey] = useState(0);

  const set = (field: keyof ProductDraft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDraft((d) => ({ ...d, [field]: e.target.value }));

  const stepStock = (delta: number) =>
    setDraft((d) => {
      const current = /^\d+$/.test(d.stock.trim()) ? Number(d.stock.trim()) : 0;
      return { ...d, stock: String(Math.min(MAX_STOCK, Math.max(0, current + delta))) };
    });

  const errorText = (field: keyof ProductDraft): string | null => {
    const error = errors[field];
    if (!error) return null;
    if (error === "required") return intl.formatMessage(m.errRequired);
    if (error === "too_long") return intl.formatMessage(m.errTooLong, { max: field === "name" ? MAX_NAME : MAX_DESCRIPTION });
    if (field === "price") {
      if (error === "too_low") return intl.formatMessage(m.errPriceLow);
      if (error === "too_high") return intl.formatMessage(m.errPriceHigh, { max: formatEuro(intl, MAX_PRICE) });
      return intl.formatMessage(m.errPriceFormat);
    }
    if (error === "too_high") return intl.formatMessage(m.errCountHigh, { max: intl.formatNumber(MAX_STOCK) });
    return intl.formatMessage(m.errCountFormat);
  };

  const uploadImage = async (): Promise<{ url: string | null; error?: string }> => {
    if (!image) return { url: null };
    const path = `${profile?.id ?? "admin"}/${Date.now()}-${image.name.replace(/[^\w.-]+/g, "_")}`;
    const { error } = await supaClient.storage.from("product-images").upload(path, image, { cacheControl: "3600", upsert: false });
    if (error) return { url: null, error: error.message };
    return { url: supaClient.storage.from("product-images").getPublicUrl(path).data.publicUrl };
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setFailure(null);
    const checked = validateDraft(draft);
    if ("errors" in checked) {
      setErrors(checked.errors);
      const first = FIELDS.find((f) => checked.errors[f]);
      if (first) document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    setErrors({});
    setSaving(true);
    const { changes } = checked;
    const uploaded = await uploadImage();
    const { data, error } = await supaClient
      .from("products")
      .insert({
        name: changes.name,
        description: changes.description,
        price: changes.price,
        stock: changes.stock,
        low_stock_threshold: changes.low_stock_threshold,
        image_url: uploaded.url,
        user_id: profile?.id ?? null,
      })
      .select("id, name")
      .single();
    setSaving(false);
    if (error || !data) {
      setFailure(intl.formatMessage(m.failed, { error: error?.message ?? "no row" }));
      return;
    }
    setCreated({
      id: data.id,
      name: data.name,
      warning: uploaded.error ? intl.formatMessage(m.imageFailed, { error: uploaded.error }) : undefined,
    });
  };

  const startOver = () => {
    setCreated(null);
    setDraft(EMPTY);
    setImage(null);
    setErrors({});
    setFailure(null);
    setFormKey((k) => k + 1);
  };

  const field = (name: keyof ProductDraft, label: string, input: (props: Record<string, unknown>) => React.ReactNode, hint?: string) => (
    <div className="flex flex-col gap-1">
      <Field label={label} htmlFor={`${id}-${name}`}>
        {input({
          id: `${id}-${name}`,
          value: draft[name],
          onChange: set(name),
          autoComplete: "off",
          disabled: saving,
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

  if (created) {
    return (
      <div className="flex flex-col gap-4">
        <Notice tone="success">{intl.formatMessage(m.created, { name: created.name })}</Notice>
        {created.warning && <Notice tone="warning">{created.warning}</Notice>}
        <DigitalFilePanel productId={created.id} />
        <div>
          <Button onClick={startOver}>{intl.formatMessage(m.another)}</Button>
        </div>
      </div>
    );
  }

  return (
    <form key={formKey} onSubmit={create} noValidate className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">{intl.formatMessage(m.heading)}</h2>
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
            <Button onClick={() => stepStock(-1)} aria-label={intl.formatMessage(m.less)} className="w-11 shrink-0 px-0" disabled={saving}>
              <FontAwesomeIcon icon={faMinus} className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>
            <input {...props} className={`${inputClass} text-center tabular-nums`} inputMode="numeric" />
            <Button onClick={() => stepStock(1)} aria-label={intl.formatMessage(m.more)} className="w-11 shrink-0 px-0" disabled={saving}>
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
        <div className="sm:col-span-2">
          <Field label={intl.formatMessage(m.image)} htmlFor={`${id}-image`} hint={intl.formatMessage(m.imageHint)}>
            <input
              id={`${id}-image`}
              type="file"
              accept="image/*"
              disabled={saving}
              onChange={(e) => setImage(e.target.files?.[0] ?? null)}
              className={inputClass}
            />
          </Field>
        </div>
      </div>

      {failure && <Notice tone="danger">{failure}</Notice>}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" disabled={saving}>
          {intl.formatMessage(saving ? m.creating : m.create)}
        </Button>
        <Button onClick={startOver} disabled={saving}>
          {intl.formatMessage(m.clear)}
        </Button>
      </div>
    </form>
  );
}
