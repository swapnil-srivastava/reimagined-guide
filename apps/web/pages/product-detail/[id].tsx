import DownloadCountrySelect from '../../components/DownloadCountrySelect';
import PriceNote from '../../components/PriceNote';
import GuaranteeNotice from '../../components/GuaranteeNotice';
import { OrderTerms } from '../../components/LegalNotes';
import React, { useState, useEffect } from 'react';
import { useAddToCart } from '../../components/useAddToCart';
import { addableQuantity, quantityInCart } from '../../lib/cart/stock';
import { useRouter } from 'next/router';
import Image from 'next/image';
import Link from 'next/link';
import { FormattedMessage, useIntl } from 'react-intl';
import { supaClient } from '../../supa-client';
import { PRODUCT } from '../../database.types';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../lib/interfaces/interface';
import toast from 'react-hot-toast';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faShoppingCart, faCheck } from '@fortawesome/free-solid-svg-icons';
import Loader from '../../components/Loader';
import Metatags from '../../components/Metatags';
import HeartButton from '../../components/ProductHeartButton';
import SimpleQuantityComponent from '../../components/SimpleQuantityComponent';
import { clampQuantity, inShop, productStock } from '../../lib/product/view';
import { formatFileSize, isDigital } from '../../lib/product/digital';
import { startCheckout } from '../../lib/product/checkout';

// Define ProductWithQuantity interface for cart items
interface ProductWithQuantity extends PRODUCT {
  quantity: number;
}

const mainButton =
  'inline-flex items-center justify-center gap-2 font-poppins font-normal min-h-[48px] px-4 rounded-xl bg-[var(--accent-ink)] text-[color-mix(in_srgb,var(--bg-primary)_90%,black)] hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-primary)] focus-visible:ring-[var(--accent-ink)]';
const outlineButton =
  'inline-flex items-center justify-center gap-2 font-poppins font-normal min-h-[48px] rounded-xl border border-[var(--accent-ink)] text-[color-mix(in_srgb,var(--accent-ink)_45%,var(--text-primary))] bg-transparent hover:bg-[color-mix(in_srgb,var(--accent-ink)_10%,transparent)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ink)]';

export default function ProductDetail() {
  const router = useRouter();
  const { id } = router.query;
  const intl = useIntl();
  const dispatch = useDispatch();
  const addToCart = useAddToCart();
  const cartItems = useSelector((state: RootState) => state.cart?.cartItems);
  
  const selectUser = (state: RootState) => state.users;
  const { userInfo } = useSelector(selectUser);
  const { profile, session } = userInfo;
  
  const [product, setProduct] = useState<PRODUCT | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<PRODUCT[]>([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [buying, setBuying] = useState(false);
  // Downloads only: the EU withdrawal waiver, needed for Buy now
  const [waiver, setWaiver] = useState(false);
  const [country, setCountry] = useState('');
  const downloadReady = waiver && country !== '';

  // Fetch product data
  useEffect(() => {
    async function fetchProduct() {
      if (!id) return;
      
      try {
        setLoading(true);
        setQuantity(1); // Reset quantity on product change
        
        const { data, error } = await supaClient
          .from('products')
          .select('*')
          .eq('id', id)
          .single();
          
        if (error) throw error;
        
        // Hidden from the shop: same as a product that doesn't exist
        if (data && !inShop(data)) {
          setProduct(null);
        } else if (data) {
          setProduct(data as PRODUCT);
          
          // Fetch related products (same category or by same creator)
          // First try to get products from the same user/creator
          let relatedQuery = supaClient
            .from('products')
            .select('*')
            .neq('id', id)
            .eq('hidden', false)
            .order('created_at', { ascending: false });
          
          // If we have user_id in the product, filter by that
          if (data.user_id) {
            relatedQuery = relatedQuery.eq('user_id', data.user_id);
          }
          
          const { data: relatedData, error: relatedError } = await relatedQuery.limit(4);
            
          if (!relatedError && relatedData && relatedData.length > 0) {
            setRelatedProducts(relatedData as PRODUCT[]);
          } else {
            // If no related products by same user, just get other products
            const { data: otherProducts, error: otherError } = await supaClient
              .from('products')
              .select('*')
              .neq('id', id)
              .eq('hidden', false)
              .limit(4);
              
            if (!otherError && otherProducts) {
              setRelatedProducts(otherProducts as PRODUCT[]);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching product:', error);
        toast.error(
          intl.formatMessage({
            id: 'product-detail-fetch-error',
            description: 'Error fetching product',
            defaultMessage: 'Failed to load product details. Please try again.'
          })
        );
      } finally {
        setLoading(false);
      }
    }
    
    fetchProduct();
  }, [id, intl]);

  // Add to cart handler
  const handleAddToCart = async () => {
    if (!product) return;
    
    try {
      setAddingToCart(true);
      
      // Dispatch action to add to cart
      // Clone the product object and add the quantity property
      const productWithQuantity: ProductWithQuantity = {
        ...product,
        quantity: isDigital(product) ? 1 : clampQuantity(quantity, product.stock ?? 0)
      };
      
      // Never more than the units in stock; the hook explains when it can't add
      const added = addToCart(productWithQuantity, productWithQuantity.quantity);
      if (added < productWithQuantity.quantity) return;

      toast.success(
        intl.formatMessage({
          id: 'product-detail-added-to-cart',
          description: 'Product added to cart',
          defaultMessage: 'Added to cart!'
        }),
        { position: 'top-center' }
      );
    } catch (error) {
      toast.error(
        intl.formatMessage({
          id: 'product-detail-add-to-cart-error',
          description: 'Add to cart error',
          defaultMessage: 'Failed to add item to cart. Please try again.'
        })
      );
    } finally {
      setTimeout(() => setAddingToCart(false), 1000);
    }
  };

  // A download goes straight to payment. Something to ship goes to the cart
  // first, where the buyer picks a delivery option (never shipped for free).
  const handleBuyNow = async () => {
    if (!product || buying) return;
    setBuying(true);
    try {
      if (isDigital(product)) {
        await startCheckout([{ id: product.id, quantity: 1 }], { withdrawalWaiver: waiver, downloadCountry: country });
      } else {
        // Already holding every unit in stock: just open the cart
        const wanted = clampQuantity(quantity, product.stock ?? 0);
        const room = addableQuantity(product.stock, quantityInCart(cartItems, product.id), wanted);
        if (room > 0) {
          addToCart(product, wanted);
        } else if (quantityInCart(cartItems, product.id) === 0) {
          addToCart(product, wanted); // shows "sold out"
          setBuying(false);
          return;
        }
        await router.push('/cart');
      }
    } catch (error: any) {
      console.error(error);
      toast.error(error?.response?.data?.message || intl.formatMessage({ id: 'checkout-error', defaultMessage: 'Error starting checkout' }));
      setBuying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)]">
        <Loader show={true} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center font-poppins bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <h1 className="text-2xl mb-4">
          <FormattedMessage
            id="product-detail-not-found"
            description="Product not found"
            defaultMessage="Product not found"
          />
        </h1>
        <p className="text-[var(--text-muted)] mb-8">
          <FormattedMessage
            id="product-detail-not-found-description"
            description="Product not found description"
            defaultMessage="The product you are looking for doesn't exist or has been removed."
          />
        </p>
        <Link
          href="/products"
          className={`${mainButton} px-5`}
        >
          <FontAwesomeIcon icon={faArrowLeft} />
          <FormattedMessage
            id="product-detail-back-to-products"
            description="Back to products button"
            defaultMessage="Back to Products"
          />
        </Link>
      </div>
    );
  }

  // The page selects *, so the low-stock threshold is on the row even though PRODUCT leaves it out
  const lowStockThreshold = (product as PRODUCT & { low_stock_threshold?: number | null }).low_stock_threshold;
  const stock = productStock(product.stock, lowStockThreshold ?? undefined);
  const digital = isDigital(product);
  // Downloads have limited copies too, so stock counts for both
  const soldOut = stock.status === 'out';
  const fileFacts = [product.file_format, formatFileSize(product.file_size_bytes)].filter(Boolean).join(' · ');

  const stockText = digital && !soldOut ? (
      <FormattedMessage
        id="product-detail-digital-badge"
        description="Badge on a downloadable product, with its file type and size when known"
        defaultMessage="Digital download{facts, select, none {} other { · {facts}}}"
        values={{ facts: fileFacts || 'none' }}
      />
    ) : stock.status === 'out' ? (
      <FormattedMessage id="product-detail-out-of-stock" description="Out of stock badge" defaultMessage="Out of Stock" />
    ) : stock.status === 'low' ? (
      <FormattedMessage
        id="product-detail-low-stock"
        description="Badge on the product page when only a few are left"
        defaultMessage="Only {count} left"
        values={{ count: stock.available }}
      />
    ) : (
      <FormattedMessage id="product-detail-in-stock" description="In stock badge" defaultMessage="In Stock" />
    );
  const stockTone = digital && !soldOut
    ? 'var(--accent-ink)'
    : stock.status === 'out' ? 'var(--status-danger)' : stock.status === 'low' ? 'var(--status-warning)' : 'var(--status-success)';

  const addLabel = addingToCart ? (
    <>
      <FontAwesomeIcon icon={faCheck} className="text-sm" />
      <FormattedMessage id="product-detail-added" description="Added to cart" defaultMessage="Added!" />
    </>
  ) : (
    <>
      <FontAwesomeIcon icon={faShoppingCart} className="text-sm" />
      <FormattedMessage id="product-detail-add-to-cart" description="Add to cart button" defaultMessage="Add to Cart" />
    </>
  );
  const buyLabel = (
    <FormattedMessage id="product-detail-buy-now" description="Product page button: a download goes straight to payment, other items open the cart" defaultMessage="Buy now" />
  );

  return (
    <>
      <Metatags
        title={product.name || 'Product Detail'}
        description={product.description || 'Product details'}
        image={product.image_url || '/mountains.jpg'}
      />

      <div className="font-poppins bg-[var(--bg-primary)] text-[var(--text-primary)] min-h-screen pb-28 md:pb-0">
        <div className="container mx-auto px-4 py-6 md:py-8">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 mb-4 min-h-[44px] px-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ink)]"
          >
            <FontAwesomeIcon icon={faArrowLeft} className="text-sm" />
            <FormattedMessage id="product-detail-back" description="Back button" defaultMessage="Back" />
          </button>

          <div className="rounded-3xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-raised)]">
            <div className="grid grid-cols-1 md:grid-cols-2">
              {/* Product image */}
              <div className="relative aspect-square md:aspect-auto md:min-h-[500px] bg-[var(--surface-inset)]">
                <Image
                  src={product.image_url || '/mountains.jpg'}
                  alt={product.name || 'Product image'}
                  fill
                  priority
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover"
                />
                <div className="absolute top-4 right-4">
                  <HeartButton product={product} />
                </div>
              </div>

              {/* Product info */}
              <div className="p-5 md:p-8 flex flex-col gap-4">
                <span
                  className="self-start inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs text-[var(--text-primary)]"
                  style={{ borderColor: `color-mix(in srgb, ${stockTone} 55%, transparent)` }}
                >
                  <span className="w-2 h-2 rounded-full" style={{ background: stockTone }} aria-hidden="true" />
                  {stockText}
                </span>

                <h1 className="text-2xl md:text-3xl leading-snug">{product.name}</h1>

                <p className="text-2xl text-[color-mix(in_srgb,var(--accent-ink)_45%,var(--text-primary))]">€ {product.price}</p>
                <PriceNote delivery={!digital} />
                {!digital && <GuaranteeNotice />}

                {product.description && (
                  <p className="leading-relaxed text-[var(--text-muted)] whitespace-pre-line">{product.description}</p>
                )}

                <hr className="border-[var(--border-subtle)] my-2" />

                {digital && (
                  <div className="flex flex-col gap-3 text-sm">
                    <p className="text-[var(--text-muted)]">
                      <FormattedMessage
                        id="product-detail-digital-delivery"
                        description="How a downloadable product is delivered"
                        defaultMessage="After payment we email you a download link (5 downloads, no expiry). Signed in? It's also under My orders."
                      />
                    </p>
                    {product.licence_text && (
                      <p className="text-[var(--text-muted)] whitespace-pre-line">
                        <span className="text-[var(--text-primary)]">
                          <FormattedMessage id="product-detail-licence" description="Label before the licence text of a download" defaultMessage="Licence:" />
                        </span>{' '}
                        {product.licence_text}
                      </p>
                    )}
                    <DownloadCountrySelect
                      value={country}
                      onChange={setCountry}
                      selectClassName="border-[var(--border-control)] bg-[var(--surface-inset)] text-[var(--text-primary)]"
                    />
                    <label className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={waiver}
                        onChange={(e) => setWaiver(e.target.checked)}
                        className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent-ink)]"
                      />
                      <span>
                        <FormattedMessage
                          id="checkout-withdrawal-waiver"
                          description="Checkbox the buyer must tick before buying a download (EU digital content rule)"
                          defaultMessage="I want my download straight away. I agree that it starts before the 14-day withdrawal period ends, and I understand that I lose my right of withdrawal once it starts."
                        />
                      </span>
                    </label>
                    <OrderTerms className="text-[var(--text-muted)]" />
                  </div>
                )}

                {!soldOut && !digital && (
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span id="product-quantity-label" className="text-sm">
                        <FormattedMessage id="product-detail-quantity" description="Quantity label" defaultMessage="Quantity" />
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">
                        <FormattedMessage
                          id="product-detail-stock-count"
                          description="Available in stock"
                          defaultMessage="{count} available"
                          values={{ count: stock.available }}
                        />
                      </span>
                    </div>

                    <SimpleQuantityComponent
                      quantity={quantity}
                      setQuantity={setQuantity}
                      maxQuantity={stock.available}
                      labelId="product-quantity-label"
                    />

                    {/* Stock level: a share of 100 units */}
                    <div className="mt-4 w-full">
                      <div className="flex justify-between text-xs text-[var(--text-muted)] mb-1">
                        <span>
                          <FormattedMessage id="product-detail-stock-level" description="Stock level" defaultMessage="Stock Level" />
                        </span>
                        <span>{stock.percent}%</span>
                      </div>
                      <div
                        className="w-full h-1.5 rounded-full bg-[var(--surface-inset)]"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={stock.percent}
                        aria-labelledby="product-stock-level-label"
                      >
                        <div
                          className="h-1.5 rounded-full transition-[width] duration-300"
                          style={{ width: `${stock.percent}%`, background: stockTone }}
                        />
                      </div>
                      <span id="product-stock-level-label" className="sr-only">
                        <FormattedMessage id="product-detail-stock-level" description="Stock level" defaultMessage="Stock Level" />
                      </span>
                    </div>
                  </div>
                )}

                {/* Desktop buttons; phones use the sticky bar below */}
                <div className="hidden md:flex gap-3 mt-auto pt-2">
                  <button type="button" onClick={handleAddToCart} disabled={addingToCart || soldOut} className={`${mainButton} flex-1`}>
                    {soldOut ? stockText : addLabel}
                  </button>
                  <button type="button" onClick={handleBuyNow} disabled={buying || soldOut || (digital && !downloadReady)} aria-busy={buying} className={`${outlineButton} flex-1`}>
                    {buyLabel}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Related products */}
          {relatedProducts.length > 0 && (
            <section className="mt-12 mb-8">
              <h2 className="text-xl mb-6">
                <FormattedMessage
                  id="product-detail-related-products"
                  description="Related products heading"
                  defaultMessage="You might also like"
                />
              </h2>

              <ul className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                {relatedProducts.map((relatedProduct) => {
                  const relatedStock = productStock(relatedProduct.stock);
                  return (
                    <li key={relatedProduct.id}>
                      <Link
                        href={`/product-detail/${relatedProduct.id}`}
                        className="group block h-full rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-raised)] transition-colors hover:border-[var(--accent-ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ink)]"
                      >
                        <div className="relative aspect-[4/3] bg-[var(--surface-inset)]">
                          <Image
                            src={relatedProduct.image_url || '/mountains.jpg'}
                            alt={relatedProduct.name || 'Related product image'}
                            fill
                            sizes="(min-width: 1024px) 25vw, 50vw"
                            className="object-cover"
                          />
                          {relatedStock.status === 'out' && (
                            <span className="absolute left-2 top-2 text-xs px-2 py-0.5 rounded-full bg-[var(--surface-raised)] text-[var(--text-primary)] border border-[var(--status-danger)]">
                              <FormattedMessage id="product-card-out-of-stock" description="Out of Stock" defaultMessage="Out of Stock" />
                            </span>
                          )}
                        </div>
                        <div className="p-3 md:p-4">
                          <h3 className="line-clamp-1">{relatedProduct.name}</h3>
                          <p className="mt-1 text-[color-mix(in_srgb,var(--accent-ink)_45%,var(--text-primary))]">€ {relatedProduct.price}</p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        {/* Sticky buy bar on phones; sits above the cookie buttons (z-50), whose settings stay reachable from the footer */}
        <div className="md:hidden fixed inset-x-0 bottom-0 z-[55] border-t border-[var(--border-subtle)] bg-[var(--surface-raised)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-3">
            <p className="text-lg text-[color-mix(in_srgb,var(--accent-ink)_45%,var(--text-primary))] shrink-0">€ {product.price}</p>
            <button type="button" onClick={handleAddToCart} disabled={addingToCart || soldOut} className={`${mainButton} flex-1`}>
              {soldOut ? stockText : addLabel}
            </button>
            <button type="button" onClick={handleBuyNow} disabled={buying || soldOut || (digital && !downloadReady)} aria-busy={buying} className={`${outlineButton} px-4`}>
              {buyLabel}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
