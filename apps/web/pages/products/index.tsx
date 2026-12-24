import React, { useEffect, useMemo, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { useSelector } from "react-redux";
import Link from "next/link";
import { useRouter } from "next/router";
import toast from "react-hot-toast";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faShoppingCart, faFilter, faSearch } from "@fortawesome/free-solid-svg-icons";
import type { NextPage } from 'next';

// CSS
import styles from "../../styles/Admin.module.css";

// Components
import ProductCard from "../../components/ProductCard";

// Redux
import { RootState } from "../../lib/interfaces/interface";

// Supabase
import { supaClient } from "../../supa-client";
import { filterProducts } from "../../lib/product/listFilter";

const Products: NextPage = () => {
  const intl = useIntl();

  const selectUser = (state: RootState) => state.cart;
  const { cartItems } = useSelector(selectUser);

  const [allProducts, setAllProducts] = useState([]);
  const [loadProducts, setLoadProducts] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("name");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [priceRange, setPriceRange] = useState<string>("all");
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const router = useRouter();

  // /products?category=downloads (the links page) opens with downloads only
  useEffect(() => {
    if (router.isReady && router.query.category === 'downloads') {
      setFilterCategory('downloads');
    }
  }, [router.isReady, router.query.category]);

  // One database read per visit; search, filters and sort run on that list
  // in the browser (shop audit S15). No "loaded" toast: only errors are shown.
  useEffect(() => {
    let cancelled = false;
    const fetchProducts = async () => {
      try {
        setLoadProducts(true);
        const { data, error } = await supaClient.from('products').select('*');
        if (error) throw error;
        if (!cancelled) setAllProducts(data || []);
      } catch (error) {
        if (!cancelled) {
          toast.error(intl.formatMessage({
            id: "products-error-loading",
            description: "Error loading products",
            defaultMessage: "Error loading products: {error}"
          }, { error: error.message }));
        }
      } finally {
        if (!cancelled) setLoadProducts(false);
      }
    };

    fetchProducts();
    return () => {
      cancelled = true;
    };
  }, [intl]);

  const products = useMemo(
    () => filterProducts(allProducts, { searchTerm, sortBy, filterCategory, priceRange }),
    [allProducts, searchTerm, sortBy, filterCategory, priceRange]
  );

  return (
    <>
      <div className="font-poppins min-h-screen bg-blog-white dark:bg-fun-blue-500">
        {/* Hero Section */}
        <div className="bg-blog-white dark:bg-fun-blue-500 border-b border-gray-200 dark:border-gray-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center">
              <h1 className="font-poppins text-4xl md:text-5xl lg:text-6xl font-bold text-blog-black dark:text-blog-white mb-4">
                <FormattedMessage
                  id="products-heading"
                  description="Products"
                  defaultMessage="Our Products"
                />
              </h1>
              <p className="text-lg text-blog-black dark:text-blog-white max-w-2xl mx-auto">
                <FormattedMessage
                  id="products-subtitle"
                  description="Discover our amazing collection"
                  defaultMessage="Discover our amazing collection of carefully curated products"
                />
              </p>
            </div>
          </div>
        </div>

        {/* Cart Notification - Mobile-optimized */}
        {cartItems && cartItems.length > 0 && (
          <div className="sticky top-0 z-40 bg-green-50 dark:bg-green-900/20 border-b border-green-200 dark:border-green-800 backdrop-blur-sm">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
              <div className="bg-green-600 hover:bg-green-700 text-white rounded-lg p-3 sm:p-4 shadow-lg transition-colors cursor-pointer">
                <Link href="/cart" className="block">
                  <div className="flex items-center justify-between">
                    {/* Left side - Cart info */}
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="bg-white/20 p-2 rounded-full flex-shrink-0">
                        <FontAwesomeIcon icon={faShoppingCart} className="text-white text-sm sm:text-base" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-blog-black dark:text-blog-white text-sm sm:text-base truncate">
                          <FormattedMessage
                            id="product-index-cart-items-count"
                            description="Items in cart"
                            defaultMessage="{count} {count, plural, one {item} other {items}} in your cart"
                            values={{ count: cartItems.length }}
                          />
                        </p>
                        <p className="text-blog-black dark:text-blog-white text-xs sm:text-sm hidden sm:block">
                          <FormattedMessage
                            id="product-index-cart-ready"
                            description="Ready to checkout"
                            defaultMessage="Ready to checkout when you are"
                          />
                        </p>
                      </div>
                    </div>
                    
                    {/* Right side - Total and CTA */}
                    <div className="flex items-center gap-3 sm:gap-4 flex-shrink-0">
                      <div className="text-right">
                        <p className="text-blog-black dark:text-blog-white text-xs hidden sm:block">
                          <FormattedMessage
                            id="product-index-cart-total-label"
                            description="Total label"
                            defaultMessage="Total"
                          />
                        </p>
                        <p className="font-bold text-blog-black dark:text-blog-white text-sm sm:text-lg">
                          ${cartItems.reduce((total, item) => total + ((item.price || 0) * (item.quantity || 1)), 0).toFixed(2)}
                        </p>
                      </div>
                      <div className="bg-white/20 px-3 py-2 sm:px-4 sm:py-2 rounded-lg">
                        <span className="text-blog-black dark:text-blog-white font-medium text-xs sm:text-sm">
                          <FormattedMessage
                            id="product-index-cart-view-button"
                            description="View Cart button"
                            defaultMessage="View Cart"
                          />
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="max-w-7xl mx-auto py-8">
          {/* Search and Filter Bar */}
          <div className="bg-blog-white dark:bg-fun-blue-500 rounded-lg shadow-lg dark:shadow-xl dark:shadow-black/25 p-6 mb-8 mx-4 sm:mx-6 lg:mx-8">
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <FontAwesomeIcon icon={faSearch} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-blog-white/70 z-10" />
                <input
                  type="text"
                  placeholder={intl.formatMessage({
                    id: "products-search-placeholder",
                    description: "Search products",
                    defaultMessage: "Search products..."
                  })}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-blog-black dark:text-blog-white placeholder-gray-500 dark:placeholder-gray-200 shadow-md dark:shadow-lg dark:shadow-black/20 hover:shadow-lg dark:hover:shadow-xl dark:hover:shadow-black/30 focus:shadow-xl dark:focus:shadow-2xl dark:focus:shadow-black/40 transition-shadow duration-200"
                />
              </div>

              {/* Sort and Filter */}
              <div className="flex flex-wrap gap-4 items-center">
                {/* Toggle Filters Button */}
                <button
                  type="button"
                  aria-expanded={showFilters}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setShowFilters(!showFilters);
                  }}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-black active:bg-gray-50 dark:active:bg-gray-600 focus:ring-2 focus:ring-blue-500 shadow-md dark:shadow-lg dark:shadow-black/20 transition-all duration-200 cursor-pointer touch-manipulation md:hover:bg-gray-50 md:dark:hover:bg-fun-blue-600 md:hover:shadow-lg"
                >
                  <FontAwesomeIcon icon={faFilter} className="mr-2" />
                  {intl.formatMessage({ id: "products-filters", defaultMessage: "Filters" })}
                </button>
                
                {/* Sort Dropdown */}
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-black focus:ring-2 focus:ring-blue-500 shadow-md dark:shadow-lg dark:shadow-black/20 hover:shadow-lg dark:hover:shadow-xl dark:hover:shadow-black/30 focus:shadow-xl dark:focus:shadow-2xl dark:focus:shadow-black/40 transition-shadow duration-200 cursor-pointer"
                >
                  <option value="name">
                    {intl.formatMessage({ id: "products-sort-name", defaultMessage: "Sort by Name" })}
                  </option>
                  <option value="price_low">
                    {intl.formatMessage({ id: "products-sort-price-low", defaultMessage: "Price: Low to High" })}
                  </option>
                  <option value="price_high">
                    {intl.formatMessage({ id: "products-sort-price-high", defaultMessage: "Price: High to Low" })}
                  </option>
                  <option value="newest">
                    {intl.formatMessage({ id: "products-sort-newest", defaultMessage: "Newest First" })}
                  </option>
                </select>
              </div>
            </div>

            {/* Expandable Filters */}
            {showFilters && (
              <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-600">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Category Filter */}
                  <div>
                    <label className="block text-sm font-medium text-blog-black dark:text-blog-white mb-2">
                      <FormattedMessage id="products-category-label" defaultMessage="Category" />
                    </label>
                    <select
                      value={filterCategory}
                      onChange={(e) => setFilterCategory(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 shadow-md dark:shadow-lg dark:shadow-black/20 hover:shadow-lg transition-shadow duration-200"
                    >
                      <option value="all">
                        {intl.formatMessage({ id: "products-filter-all", defaultMessage: "All Categories" })}
                      </option>
                      <option value="downloads">
                        {intl.formatMessage({ id: "products-filter-downloads", defaultMessage: "Digital downloads" })}
                      </option>
                      <option value="electronics">
                        {intl.formatMessage({ id: "products-filter-electronics", defaultMessage: "Electronics" })}
                      </option>
                      <option value="clothing">
                        {intl.formatMessage({ id: "products-filter-clothing", defaultMessage: "Clothing" })}
                      </option>
                      <option value="home">
                        {intl.formatMessage({ id: "products-filter-home", defaultMessage: "Home & Garden" })}
                      </option>
                      <option value="books">
                        {intl.formatMessage({ id: "products-filter-books", defaultMessage: "Books" })}
                      </option>
                    </select>
                  </div>

                  {/* Price Range Filter */}
                  <div>
                    <label className="block text-sm font-medium text-blog-black dark:text-blog-white mb-2">
                      <FormattedMessage id="products-price-range-label" defaultMessage="Price Range" />
                    </label>
                    <select
                      value={priceRange}
                      onChange={(e) => setPriceRange(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 shadow-md dark:shadow-lg dark:shadow-black/20 hover:shadow-lg transition-shadow duration-200"
                    >
                      <option value="all">
                        {intl.formatMessage({ id: "products-price-all", defaultMessage: "All Prices" })}
                      </option>
                      <option value="under-25">
                        {intl.formatMessage({ id: "products-price-under-25", defaultMessage: "Under $25" })}
                      </option>
                      <option value="25-50">
                        {intl.formatMessage({ id: "products-price-25-50", defaultMessage: "$25 - $50" })}
                      </option>
                      <option value="50-100">
                        {intl.formatMessage({ id: "products-price-50-100", defaultMessage: "$50 - $100" })}
                      </option>
                      <option value="over-100">
                        {intl.formatMessage({ id: "products-price-over-100", defaultMessage: "Over $100" })}
                      </option>
                    </select>
                  </div>

                  {/* Clear Filters */}
                  <div className="flex items-end">
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setFilterCategory('all');
                        setPriceRange('all');
                        setSearchTerm('');
                      }}
                      className="w-full px-4 py-2 bg-red-500 text-white rounded-lg font-medium transition-colors shadow-md active:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-offset-2 touch-manipulation md:hover:bg-red-600 md:hover:shadow-lg"
                    >
                      <FormattedMessage id="products-clear-filters" defaultMessage="Clear Filters" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Results Summary */}
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div>
                  <p className="text-sm text-blog-black dark:text-blog-white">
                    <FormattedMessage
                      id="products-results-count"
                      description="Showing X products"
                      defaultMessage="Showing {count} {count, plural, one {product} other {products}}"
                      values={{ count: products.length }}
                    />
                    {searchTerm && (
                      <span className="ml-2">
                        <FormattedMessage
                          id="products-search-results"
                          description="for search term"
                          defaultMessage='for "{searchTerm}"'
                          values={{ searchTerm }}
                        />
                      </span>
                    )}
                  </p>
                  
                  {/* Active Filters */}
                  {(filterCategory !== 'all' || priceRange !== 'all') && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {filterCategory !== 'all' && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300">
                          Category: {filterCategory}
                          <button 
                            onClick={() => setFilterCategory('all')}
                            className="ml-1 text-blue-600 dark:text-blue-300 hover:text-blue-800 dark:hover:text-blue-100"
                          >
                            ×
                          </button>
                        </span>
                      )}
                      {priceRange !== 'all' && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
                          Price: {priceRange.replace('-', ' - $').replace('under', 'Under $').replace('over', 'Over $')}
                          <button 
                            onClick={() => setPriceRange('all')}
                            className="ml-1 text-green-600 dark:text-green-300 hover:text-green-800 dark:hover:text-green-100"
                          >
                            ×
                          </button>
                        </span>
                      )}
                    </div>
                  )}
                </div>
                
                {/* Stock Statistics */}
                <div className="text-xs text-blog-black dark:text-blog-white">
                  <FormattedMessage
                    id="products-in-stock"
                    description="Products in stock"
                    defaultMessage="{inStock} in stock"
                    values={{ 
                      inStock: products.filter(p => (p.stock || 0) > 0).length 
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Products Grid - Proper spacing container */}
          <div className="w-full">
            <ProductCard products={products} loading={loadProducts} postsEnd={false} enableLoadMore={true} />
          </div>
        </div>

        {/* Floating Cart Button - Only visible when cart has items */}
        {cartItems && cartItems.length > 0 && (
          <Link href="/cart">
            <div className="fixed bottom-20 right-6 z-40 group">
              <button 
                className="bg-green-600 text-white p-3 rounded-full shadow-2xl transition-all duration-300 border-2 border-white active:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-400 focus:ring-offset-2 touch-manipulation md:hover:bg-green-700 md:hover:scale-110 md:hover:shadow-green-500/25"
                onClick={(e) => {
                  // Let the Link handle navigation, no need to prevent default
                }}
                onTouchEnd={(e) => {
                  e.stopPropagation();
                }}
              >
                <FontAwesomeIcon icon={faShoppingCart} className="text-lg" />
                {/* Cart Count Badge */}
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center animate-pulse border border-white">
                  {cartItems.length}
                </span>
              </button>
              {/* Tooltip */}
              <div className="absolute bottom-full right-0 mb-2 px-3 py-2 bg-gray-900 text-white text-sm rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                <FormattedMessage
                  id="floating-cart-tooltip"
                  description="View cart tooltip"
                  defaultMessage="View Cart ({count} {count, plural, one {item} other {items}})"
                  values={{ count: cartItems.length }}
                />
                <div className="absolute top-full right-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-gray-900"></div>
              </div>
            </div>
          </Link>
        )}
      </div>
    </>
  );
}

export default Products;