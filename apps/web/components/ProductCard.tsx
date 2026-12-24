'use client';

import { useAddToCart } from './useAddToCart';
import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import Link from "next/link";
import { useRouter } from "next/router";
import { FormattedMessage, useIntl } from "react-intl";
import moment from "moment";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCirclePlus, faCircleXmark, faCheck, faShoppingCart } from "@fortawesome/free-solid-svg-icons";
import toast from "react-hot-toast";

// Supabase
import { supaClient } from "../supa-client";

// Components
import CurrencyPriceComponent from "./CurrencyPriceComponent";
import ProductQuickView from "./ProductQuickView";
import CreateProductForm from "./admin/CreateProductForm";

// Local Interface
import { PRODUCT } from "../database.types";

// Define ProductWithQuantity interface for cart items
interface ProductWithQuantity extends PRODUCT {
  quantity: number;
}

// Redux 
import { addToCartDelete } from '../redux/actions/actions';

// Product list to be used only with products page
const ProductCard = ({  products,  loading = false, postsEnd = false, enableLoadMore = false }) => {

    const dispatch = useDispatch();
    const addToCart = useAddToCart();

    const [ createProduct, setCreateProduct] = useState<boolean>(false);
    // Only admins can add products (RLS checks is_admin() too), so only they see the card
    const [isAdmin, setIsAdmin] = useState<boolean>(false);
    useEffect(() => {
        let active = true;
        const check = () =>
            supaClient.rpc("is_admin").then(({ data }) => { if (active) setIsAdmin(data === true); });
        check();
        const { data: { subscription } } = supaClient.auth.onAuthStateChange(() => { check(); });
        return () => { active = false; subscription.unsubscribe(); };
    }, []);
    const [quickViewProduct, setQuickViewProduct] = useState<any>(null);
    const [quickViewOpen, setQuickViewOpen] = useState<boolean>(false);
    const [addingToCart, setAddingToCart] = useState<{[key: string]: boolean}>({});
    const intl = useIntl();

    const handleAddProduct = (product: PRODUCT) => {
        // Check if product has required properties
        if (!product || !product.id) {
            toast.error(
                intl.formatMessage({
                    id: "product-card-invalid-product",
                    description: "Invalid product error",
                    defaultMessage: "Invalid product. Please try again."
                })
            );
            return;
        }

        // Check stock availability - let's be more lenient for testing
        if (product.stock !== undefined && product.stock !== null && product.stock <= 0) {
            toast.error(
                intl.formatMessage({
                    id: "product-card-out-of-stock",
                    description: "Out of stock error",
                    defaultMessage: "This item is out of stock."
                })
            );
            return;
        }
        
        // Set loading state for this specific product
        setAddingToCart(prev => ({ ...prev, [product.id]: true }));
        
        try {
            // Add quantity of 1 to the product for cart
            const productWithQuantity: ProductWithQuantity = {
                ...product,
                quantity: 1
            };
            // Never more than the units in stock; the hook explains when it can't add
            if (addToCart(productWithQuantity, 1) < 1) return;
            
            // Show success toast with product name
            toast.success(
                intl.formatMessage({
                    id: "product-card-added-to-cart-toast",
                    description: "Product added to cart toast",
                    defaultMessage: "{productName} added to cart!"
                }, { productName: product.name }),
                {
                    duration: 2000,
                    position: 'bottom-center',
                    style: {
                        background: '#10B981',
                        color: '#fff',
                        fontWeight: '500',
                        padding: '12px 20px',
                        borderRadius: '12px',
                        boxShadow: '0 4px 12px rgba(16, 185, 129, 0.15)'
                    }
                }
            );
            
        } catch (error) {
            toast.error(
                intl.formatMessage({
                    id: "product-card-add-to-cart-error",
                    description: "Add to cart error",
                    defaultMessage: "Failed to add item to cart. Please try again."
                })
            );
        }
        
        // Reset loading state after a brief delay to show success animation
        setTimeout(() => {
            setAddingToCart(prev => ({ ...prev, [product.id]: false }));
        }, 1000);
    };

    function generateContent(input) {
        if (!input) return;
        if (input.length > 18) {
            return input.substring(0, 18) + "...";
        }
        return input;
    }
    
    // Get router instance
    const router = useRouter();

    return (
        <>
            {/* Loading state */}
            {loading && (
                <div className="w-full flex justify-center items-center py-8">
                    <div className="text-sm text-gray-500">Loading products...</div>
                </div>
            )}

            {/* Products Grid */}
            <div className="w-full px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-5">
                {Array.isArray(products) && products.filter(Boolean).filter(p => p.id).map((product: PRODUCT) => {
                    const descriptionTrimmed = generateContent(product?.description);
                    const nameTrimmed = generateContent(product?.name);
                    let createdAtDateFormat = '';
                    try {
                        if (product?.created_at) {
                            // created_at might be a string, number, or Firestore-like Timestamp with toMillis
                            const raw = product.created_at as any;
                            const candidate = typeof raw === 'object' && typeof raw.toMillis === 'function' ? raw.toMillis() : raw;
                            createdAtDateFormat = moment(candidate).isValid() ? moment(candidate).format("DD MMM YYYY") : '';
                        }
                    } catch (e) {
                        createdAtDateFormat = '';
                    }

                    return (
                        <div 
                            key={`product-${product.id}`} 
                            className="w-full pb-5 cursor-pointer group"
                            onClick={() => router.push(`/product-detail/${product.id}`)}
                        >
                            <article className="relative flex flex-col bg-white text-black rounded-3xl overflow-hidden h-full shadow-lg transition-all duration-200 hover:-translate-y-1 hover:brightness-125 hover:shadow-xl active:scale-95">
                                <div className="w-full h-48 relative overflow-hidden">
                                <Image
                                    src={product.image_url ?? `/mountains.jpg`}
                                    alt={product.name ?? 'product image'}
                                    fill={false}
                                    width={500}
                                    height={500}
                                    className="object-cover w-full h-48"
                                />
                                {/* Badge */}
                                {(product?.stock === 0 || product?.stock === null) ? (
                                    <span className="absolute left-3 top-3 bg-red-500 text-white text-xs font-medium px-2 py-1 rounded-md shadow-lg z-20">Out of stock</span>
                                ) : (product as any)?.isNew || new Date(product?.created_at).getTime() > Date.now() - (7 * 24 * 60 * 60 * 1000) ? (
                                    <span className="absolute left-3 top-3 bg-green-500 text-white text-xs font-medium px-2 py-1 rounded-md shadow-lg z-20">New</span>
                                ) : null}
                                {/* Quick view */}
                                <button
                                    type="button"
                                    aria-label={intl.formatMessage(
                                        {
                                            id: "product-card-quick-view-label",
                                            description: "Accessible label for the quick view button on a product card",
                                            defaultMessage: "Quick view of {productName}",
                                        },
                                        { productName: product.name }
                                    )}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        setQuickViewProduct(product);
                                        setQuickViewOpen(true);
                                    }}
                                    className="absolute right-3 top-3 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--text-primary)] shadow-lg opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 transition-opacity touch-manipulation hover:border-[var(--accent-ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ink)]"
                                >
                                    <FontAwesomeIcon icon={faCirclePlus} className="w-4 h-4" />
                                </button>
                            </div>
                            <div className="p-4 flex-1 flex flex-col justify-between">
                                <div>
                                    <h3 className="text-lg font-semibold text-black">
                                        <Link href={`/product-detail/${product.id}`} className="hover:underline underline-offset-2 text-black">
                                            {nameTrimmed}
                                        </Link>
                                    </h3>
                                    {descriptionTrimmed && <p className="mt-2 text-sm text-black">{descriptionTrimmed}</p>}
                                </div>

                                <div className="mt-4 flex items-center justify-between">
                                    <div className="text-sm text-black">
                                        <CurrencyPriceComponent price={product.price} />
                                    </div>
                                    <div className="text-xs text-black">{createdAtDateFormat}</div>
                                </div>
                                <div className="mt-3 flex justify-end">
                                    <button 
                                        type="button"
                                        aria-label={`Add ${product.name} to cart`} 
                                        className={`
                                            py-2 px-4 
                                            font-medium text-sm 
                                            text-black
                                            border
                                            rounded-lg 
                                            flex items-center gap-2 
                                            transition-all duration-200 ease-in-out
                                            focus:outline-none focus:ring-2 focus:ring-offset-2
                                            disabled:opacity-50 disabled:cursor-not-allowed
                                            shadow-md
                                            active:scale-95
                                            ${addingToCart[product.id] 
                                                ? 'bg-green-600 border-green-600 focus:ring-green-400' 
                                                : (!product.stock || product.stock <= 0) 
                                                    ? 'bg-gray-400 border-gray-400 focus:ring-gray-400' 
                                                    : 'bg-hit-pink-500 border-hit-pink-500 focus:ring-hit-pink-400 md:hover:bg-hit-pink-600'
                                            }
                                        `}
                                        disabled={addingToCart[product.id] || (!product.stock || product.stock <= 0)}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (!addingToCart[product.id] && (product.stock && product.stock > 0)) {
                                                handleAddProduct(product);
                                            }
                                        }}
                                        style={{
                                            touchAction: 'manipulation',
                                            WebkitTapHighlightColor: 'rgba(0,0,0,0)'
                                        }}
                                    >
                                        {addingToCart[product.id] ? (
                                            <>
                                                <FontAwesomeIcon icon={faCheck} className="text-sm" />
                                                <FormattedMessage id="product-card-added" description="Added!" defaultMessage="Added!" />
                                            </>
                                        ) : (!product.stock || product.stock <= 0) ? (
                                            <>
                                                <FontAwesomeIcon icon={faCircleXmark} className="text-sm" />
                                                <FormattedMessage id="product-card-out-of-stock" description="Out of Stock" defaultMessage="Out of Stock" />
                                            </>
                                        ) : (
                                            <>
                                                <FontAwesomeIcon icon={faShoppingCart} className="text-sm" />
                                                <FormattedMessage id="product-card-add-to-cart" description="Add to Cart" defaultMessage="Add to Cart" />
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </article>
                    </div>
                    );
                })}

                {/* Create Product Card as one grid item */}
                {isAdmin && !createProduct && (
                    <div 
                        key="create-card" 
                        className="w-full pb-5 cursor-pointer group"
                        onClick={() => setCreateProduct(!createProduct)}
                    >
                        <div 
                            className="w-full h-full min-h-[400px] flex items-center justify-center bg-white text-black rounded-3xl shadow-lg transition-all duration-200 hover:-translate-y-1 hover:brightness-125 hover:shadow-xl active:scale-95"
                            style={{
                                touchAction: 'manipulation',
                                WebkitTapHighlightColor: 'rgba(0,0,0,0)'
                            }}
                        >
                            <div className="flex flex-col gap-2 justify-center items-center">
                                <FontAwesomeIcon 
                                    icon={faCirclePlus} 
                                    size="3x" 
                                    className="pointer-events-none text-hit-pink-500 dark:text-hit-pink-400"
                                />
                                <div className="text-lg font-semibold pointer-events-none text-black">
                                    <FormattedMessage id="product-card-create-product" description="Create Product" defaultMessage="Create Product" />
                                </div> 
                            </div>
                        </div>
                    </div>
                )}

                {/* Create Product Form (expanded) */}
                {isAdmin && createProduct && (
                    <div key="create-form" className="col-span-1 sm:col-span-2 md:col-span-2 lg:col-span-2 w-full pb-5 overflow-visible">
                        <div className="font-poppins w-full p-4 sm:p-6 bg-[var(--surface-raised)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-3xl shadow-lg">
                            <div className="flex justify-end">
                                {/* A real button: an onTouchEnd preventDefault on the icon
                                    stopped the tap from ever becoming a click on iPhone */}
                                <button
                                    type="button"
                                    aria-label="Close"
                                    className="p-1 min-h-[44px] min-w-[44px] touch-manipulation text-[var(--text-primary)] hover:scale-110 transition-transform duration-200"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setCreateProduct(false);
                                    }}
                                >
                                    <FontAwesomeIcon icon={faCircleXmark} size="2x" className="pointer-events-none" />
                                </button>
                            </div>
                            <CreateProductForm />
                        </div>
                    </div>
                )}

                {/* Quick view modal */}
                <ProductQuickView isOpen={quickViewOpen} onRequestClose={() => setQuickViewOpen(false)} product={quickViewProduct} />
                </div>
            </div>
        </>
    );

};

export default ProductCard;