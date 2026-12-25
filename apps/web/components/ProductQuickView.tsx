import PriceNote from './PriceNote';
import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { RootState } from "../lib/interfaces/interface";
import { useAddToCart } from './useAddToCart';
import { addableQuantity, quantityInCart } from '../lib/cart/stock';
import Image from "next/image";
import Link from "next/link";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { FormattedMessage, useIntl } from "react-intl";

import { useRouter } from "next/router";
import { isDigital } from "../lib/product/digital";
import { isCloseKey, nextFocusIndex, productStock } from "../lib/product/view";

interface ProductQuickViewProps {
  isOpen: boolean;
  onRequestClose: () => void;
  product: any;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Quick view: a centred modal on desktop, a bottom sheet on phones.
// Closes with the X, Esc or a click outside; focus stays inside while open.
export default function ProductQuickView({ isOpen, onRequestClose, product }: ProductQuickViewProps) {
  const router = useRouter();
  const intl = useIntl();
  const addToCart = useAddToCart();
  const cartItems = useSelector((state: RootState) => state.cart?.cartItems);
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [buying, setBuying] = useState(false);

  const visible = isOpen && !!product;

  // Esc closes; Tab and Shift+Tab wrap inside the dialog
  const onKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (isCloseKey(e.key)) {
        e.preventDefault();
        onRequestClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      const current = items.indexOf(document.activeElement as HTMLElement);
      const next = nextFocusIndex(current, items.length, e.shiftKey);
      if (next !== null) {
        e.preventDefault();
        items[next]?.focus();
      }
    },
    [onRequestClose]
  );

  useEffect(() => {
    if (!visible) return;
    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      opener?.focus?.();
    };
  }, [visible, onKeyDown]);

  if (!visible) return null;

  const stock = productStock(product.stock, product.low_stock_threshold ?? undefined);
  const digital = isDigital(product);
  // Downloads have limited copies too, so stock counts for both
  const soldOut = stock.status === "out";

  const handleAddToCart = () => {
    if (soldOut) return;
    // Never more than the units in stock; the hook explains when it can't add
    if (addToCart(product, 1) < 1) return;
    toast.success(
      intl.formatMessage(
        {
          id: "product-card-added-to-cart-toast",
          description: "Product added to cart toast",
          defaultMessage: "{productName} added to cart!",
        },
        { productName: product.name }
      ),
      { duration: 2000, position: "top-center" }
    );
    onRequestClose();
  };

  // Buy now is only shown for things to ship: they go to the cart first, where
  // the buyer picks a delivery option (the server never ships for free)
  const handleBuyNow = async () => {
    if (soldOut || buying) return;
    setBuying(true);
    // Already holding every unit in stock: just open the cart
    if (addableQuantity(product.stock, quantityInCart(cartItems, product.id), 1) > 0) {
      addToCart(product, 1);
    }
    onRequestClose();
    await router.push("/cart");
  };

  const stockBadge = digital && !soldOut
    ? {
        cls: "border-[color-mix(in_srgb,var(--accent-ink)_55%,transparent)]",
        dot: "bg-[var(--accent-ink)]",
        text: intl.formatMessage({
          id: "product-quick-view-digital",
          description: "Quick view badge on a downloadable product",
          defaultMessage: "Digital download",
        }),
      }
    : stock.status === "out"
      ? {
          cls: "border-[color-mix(in_srgb,var(--status-danger)_55%,transparent)]",
          dot: "bg-[var(--status-danger)]",
          text: intl.formatMessage({
            id: "product-quick-view-out-of-stock",
            description: "Quick view badge when sold out",
            defaultMessage: "Out of stock",
          }),
        }
      : stock.status === "low"
      ? {
          cls: "border-[color-mix(in_srgb,var(--status-warning)_55%,transparent)]",
          dot: "bg-[var(--status-warning)]",
          text: intl.formatMessage(
            {
              id: "product-quick-view-low-stock",
              description: "Quick view badge when only a few are left",
              defaultMessage: "Only {count} left",
            },
            { count: stock.available }
          ),
        }
      : {
          cls: "border-[color-mix(in_srgb,var(--status-success)_55%,transparent)]",
          dot: "bg-[var(--status-success)]",
          text: intl.formatMessage({
            id: "product-quick-view-in-stock",
            description: "Quick view badge when in stock",
            defaultMessage: "In stock",
          }),
        };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-black/55 md:p-6 font-poppins"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onRequestClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full md:max-w-3xl max-h-[90vh] overflow-y-auto rounded-t-[22px] md:rounded-2xl bg-[var(--surface-raised)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-2xl"
      >
        {/* Grabber: phone bottom sheet only */}
        <div className="md:hidden flex justify-center pt-2.5" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-[var(--border-subtle)]" />
        </div>

        <button
          ref={closeRef}
          type="button"
          onClick={onRequestClose}
          aria-label={intl.formatMessage({
            id: "product-quick-view-close",
            description: "Accessible label for the quick view close button",
            defaultMessage: "Close quick view",
          })}
          className="absolute top-3 right-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-lg hover:border-[var(--accent-ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ink)]"
        >
          <span aria-hidden="true">✕</span>
        </button>

        <div className="flex flex-col md:flex-row gap-5 md:gap-6 p-4 md:p-6">
          <div className="relative w-full md:w-1/2 aspect-[4/3] md:aspect-square rounded-xl overflow-hidden bg-[var(--surface-inset)]">
            <Image
              src={product.image_url ?? "/mountains.jpg"}
              alt={product.name ?? ""}
              fill={true}
              sizes="(min-width: 768px) 360px, 100vw"
              className="object-cover"
            />
          </div>

          <div className="w-full md:w-1/2 flex flex-col gap-3 md:pr-8">
            <span className={`self-start inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs text-[var(--text-primary)] ${stockBadge.cls}`}>
              <span className={`h-2 w-2 rounded-full ${stockBadge.dot}`} aria-hidden="true" />
              {stockBadge.text}
            </span>
            <h2 id={titleId} className="text-xl md:text-2xl leading-snug">
              {product.name}
            </h2>
            <p className="text-2xl text-[color-mix(in_srgb,var(--accent-ink)_45%,var(--text-primary))]">
              € {product.price}
            </p>
            <PriceNote delivery={!isDigital(product)} />
            {product.description && (
              <p className="text-sm leading-relaxed text-[var(--text-muted)] line-clamp-5">{product.description}</p>
            )}

            <div className="mt-auto flex flex-col gap-2 pt-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={soldOut}
                  className="flex-1 min-h-[44px] px-4 rounded-xl font-poppins font-normal bg-[var(--accent-ink)] text-[color-mix(in_srgb,var(--bg-primary)_90%,black)] hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-raised)] focus-visible:ring-[var(--accent-ink)]"
                >
                  <FormattedMessage
                    id="product-quick-view-add-to-cart"
                    description="Quick view main button"
                    defaultMessage="Add to cart"
                  />
                </button>
                {/* A download needs the withdrawal tick, which lives on the product page and at checkout */}
                {!digital && (
                  <button
                    type="button"
                    onClick={handleBuyNow}
                    disabled={soldOut || buying}
                    aria-busy={buying}
                    className="flex-1 min-h-[44px] px-4 rounded-xl font-poppins font-normal border border-[var(--accent-ink)] text-[color-mix(in_srgb,var(--accent-ink)_45%,var(--text-primary))] bg-transparent hover:bg-[color-mix(in_srgb,var(--accent-ink)_10%,transparent)] disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ink)]"
                  >
                    <FormattedMessage
                      id="product-quick-view-buy-now"
                      description="Quick view button that adds the item and opens the cart"
                      defaultMessage="Buy now"
                    />
                  </button>
                )}
              </div>
              <Link
                href={`/product-detail/${product.id}`}
                onClick={onRequestClose}
                className="self-center min-h-[44px] inline-flex items-center text-sm text-[color-mix(in_srgb,var(--accent-ink)_45%,var(--text-primary))] underline underline-offset-4 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ink)]"
              >
                <FormattedMessage
                  id="product-quick-view-details"
                  description="Quick view link to the full product page"
                  defaultMessage="View full details"
                />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
