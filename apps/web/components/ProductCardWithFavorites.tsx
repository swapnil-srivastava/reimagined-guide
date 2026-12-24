import { useState } from "react";
import { useAddToCart } from './useAddToCart';
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/router";

import { FormattedMessage, useIntl } from "react-intl";
import toast from "react-hot-toast";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck, faCircleXmark, faEye, faHeart, faShoppingCart } from "@fortawesome/free-solid-svg-icons";
import CurrencyPriceComponent from "./CurrencyPriceComponent";

interface ProductCardProps {
  product: any;
  /** Opens the page's quick view. The dialog lives on the page, not in the card:
      a fixed dialog inside a card that scales on hover/tap is trapped in the card on phones. */
  onQuickView: (product: any) => void;
  onRemoveFavorite: () => void;
}

/** A favourites card that looks and behaves like the cards on /products. */
const ProductCardWithFavorites = ({ product, onQuickView, onRemoveFavorite }: ProductCardProps) => {
  const intl = useIntl();
  const router = useRouter();
  const addProductToCart = useAddToCart();
  const [added, setAdded] = useState(false);

  if (!product) return null;

  const digital = product.kind === "digital";
  const outOfStock = !product.stock || product.stock <= 0;

  const addToCart = () => {
    if (outOfStock || added) return;
    // Never more than the units in stock; the hook explains when it can't add
    if (addProductToCart(product, 1) < 1) return;
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
    toast.success(
      intl.formatMessage(
        { id: "product-card-added-to-cart-toast", description: "Product added to cart toast", defaultMessage: "{productName} added to cart!" },
        { productName: product.name }
      ),
      { duration: 2000, position: "bottom-center" }
    );
  };

  return (
    <div className="font-poppins w-full pb-5 cursor-pointer group" onClick={() => router.push(`/product-detail/${product.id}`)}>
      <article className="relative flex flex-col bg-white text-black rounded-3xl overflow-hidden h-full shadow-lg transition-shadow duration-200 hover:shadow-xl">
        <div className="w-full h-48 relative overflow-hidden">
          <Image
            src={product.image_url ?? "/mountains.jpg"}
            alt={product.name ?? "product image"}
            width={500}
            height={500}
            className="object-cover w-full h-48"
          />
          {outOfStock && (
            <span className="absolute left-3 top-3 bg-red-500 text-white text-xs font-medium px-2 py-1 rounded-md shadow-lg z-20">
              <FormattedMessage id="favorites-card-out-of-stock-badge" description="Badge on a favourite that is out of stock" defaultMessage="Out of stock" />
            </span>
          )}
          <div className="absolute right-3 top-3 z-20 flex gap-2">
            <button
              type="button"
              aria-label={intl.formatMessage(
                { id: "product-card-quick-view-label", description: "Accessible label for the quick view button on a product card", defaultMessage: "Quick view of {productName}" },
                { productName: product.name }
              )}
              onClick={(e) => {
                e.stopPropagation();
                onQuickView(product);
              }}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--text-primary)] shadow-lg touch-manipulation hover:border-[var(--accent-ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ink)]"
            >
              <FontAwesomeIcon icon={faEye} className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label={intl.formatMessage({ id: "favorite-button-remove", description: "Screen reader text for remove from favorites action", defaultMessage: "Remove from favorites" })}
              onClick={(e) => {
                e.stopPropagation();
                onRemoveFavorite();
              }}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-red-500 text-white shadow-lg touch-manipulation hover:bg-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            >
              <FontAwesomeIcon icon={faHeart} className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 flex-1 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-semibold text-black line-clamp-1">
              <Link href={`/product-detail/${product.id}`} onClick={(e) => e.stopPropagation()} className="hover:underline underline-offset-2 text-black">
                {product.name}
              </Link>
            </h3>
            {product.description && <p className="mt-2 text-sm text-black line-clamp-2">{product.description}</p>}
            {digital && (
              <p className="mt-2 text-xs text-black">
                <FormattedMessage id="favorites-card-digital" description="Label on a favourite that is a download" defaultMessage="Digital download" />
              </p>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="text-sm text-black">
              <CurrencyPriceComponent price={product.price} />
            </div>
            <button
              type="button"
              aria-label={`Add ${product.name} to cart`}
              disabled={outOfStock}
              onClick={(e) => {
                e.stopPropagation();
                addToCart();
              }}
              className={`py-2 px-4 font-medium text-sm text-black border rounded-lg flex items-center gap-2 shadow-md touch-manipulation focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                added
                  ? "bg-green-600 border-green-600 focus:ring-green-400"
                  : outOfStock
                    ? "bg-gray-400 border-gray-400"
                    : "bg-hit-pink-500 border-hit-pink-500 focus:ring-hit-pink-400 md:hover:bg-hit-pink-600"
              }`}
            >
              <FontAwesomeIcon icon={added ? faCheck : outOfStock ? faCircleXmark : faShoppingCart} className="text-sm" />
              {added ? (
                <FormattedMessage id="product-card-added" description="Added!" defaultMessage="Added!" />
              ) : outOfStock ? (
                <FormattedMessage id="product-card-out-of-stock" description="Out of Stock" defaultMessage="Out of Stock" />
              ) : (
                <FormattedMessage id="product-card-add-to-cart" description="Add to Cart" defaultMessage="Add to Cart" />
              )}
            </button>
          </div>
        </div>
      </article>
    </div>
  );
};

export default ProductCardWithFavorites;
