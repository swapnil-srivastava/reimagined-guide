'use client';

import { parseShippingAddress } from '../lib/shippingAddress';
import { FormattedMessage, useIntl } from "react-intl";
import Link from "next/link";
import { useEffect, useState } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { 
  faTrash, 
  faPenToSquare, 
  faShoppingBag, 
  faMapMarkerAlt,
  faTruck,
  faReceipt,
  faArrowLeft,
  faPlus
} from "@fortawesome/free-solid-svg-icons";
import { useDispatch, useSelector } from "react-redux";

// Interfaces
import { ADDRESS, PRODUCT } from "../database.types";

// Components
import QuantityComponent from "./QuantityComponent";
import { isDigital } from "../lib/product/digital";
import CurrencyPriceComponent from "./CurrencyPriceComponent";
import AuthCheck from "./AuthCheck";
import AddressForm, { addressJSON } from "./AddressForm";
import DeliveryOptions from "./DeliveryOptions";

// Supabase User Profile
import { UserProfile } from "../lib/hooks";

// Supabase
import { supaClient } from "../supa-client";

// Redux
import { addToCartAddressCreate, addToCartAddressDelete, addToCartDelete } from "../redux/actions/actions";
import { ADDRESS_ORDER, MAX_SAVED_ADDRESSES, pickSelectedAddress } from "../lib/address/savedAddresses";
import toast from "react-hot-toast";
import { RootState } from "../lib/interfaces/interface";

export interface ProductWithQuantity extends PRODUCT {
    quantity: number;
}

interface CartPageProps {
    cartItems: ProductWithQuantity[];
    profile: UserProfile | null;
    address: ADDRESS | null ;
}

interface deliveryOptionState {
    deliveryOption: deliveryOptions;
}

interface deliveryOptions {
    id: string; 
    name: string; 
    description: string;
    deliveryPrice: number;
}

const CartPage : React.FC<CartPageProps> = ({ cartItems, profile, address }) => {
    const dispatch = useDispatch();
    const intl = useIntl();
    
    const subTotal = useSelector((state : RootState) => state.subtotal?.subTotal);
    const restoring = useSelector((state : RootState) => state.cart?.restoring);
    const deliveryCost = useSelector((state : RootState) => state.subtotal?.deliveryCost) || 0;
    const tax = useSelector((state : RootState) => state.subtotal?.tax);
    const totalCost = useSelector((state : RootState) => state.subtotal?.totalCost) || 0;

    const [editSavedAddress , setEditSavedAddress] = useState<boolean>(false);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    // Signed-in customers' saved addresses, newest first (shop audit S11)
    const [savedAddresses, setSavedAddresses] = useState<ADDRESS[]>([]);
    const [loadFailed, setLoadFailed] = useState<boolean>(false);

    // Calculate total quantity of all items in cart
    // Downloads only: nothing ships, so no address or delivery choice
    const onlyDigital = (cartItems?.length ?? 0) > 0 && cartItems.every((item) => isDigital(item));

    const totalItemsCount = cartItems?.reduce((total, item) => total + (item.quantity || 0), 0) || 0;

    useEffect(() => {
      const checkAddress = async () => {
        if (profile?.id) {
          setIsLoading(true);
          try {
            const { data, error } = await supaClient
              .from('addresses')
              .select('*')
              .eq('user_id', profile.id)
              .order(ADDRESS_ORDER.column, { ascending: ADDRESS_ORDER.ascending, nullsFirst: ADDRESS_ORDER.nullsFirst })
              .order('created_at', { ascending: false })
              .limit(MAX_SAVED_ADDRESSES);

            if (error) throw error;

            const list = (data || []) as ADDRESS[];
            setSavedAddresses(list);
            setLoadFailed(false);
            // Keep the address already chosen in this visit, else ship to the newest
            const selected = pickSelectedAddress(list, address);
            if (selected) dispatch(addToCartAddressCreate(selected));
          } catch (error) {
            console.error('Error fetching addresses:', error);
            setLoadFailed(true);
          } finally {
            setIsLoading(false);
          }
        } else {
          // For anonymous users, no need to fetch from DB
          setIsLoading(false);
        }
      };

      checkAddress();
      // Load once per signed-in customer; the chosen address is read, not watched
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [profile, dispatch]);

    const handleProductDelete = (product: PRODUCT) => {
        dispatch(addToCartDelete(product));
    };

    return (
      <AuthCheck allowAnonymous={true}>
        <div className="min-h-screen bg-blog-white dark:bg-fun-blue-500 py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            
            {/* Header Section */}
            <div className="mb-8">
              <div className="flex items-center gap-4 mb-4">
                <Link 
                  href="/products"
                  className="flex items-center gap-2 text-blog-black dark:text-blog-white hover:text-fun-blue-200 dark:hover:text-blog-white transition-colors duration-200"
                >
                  <FontAwesomeIcon icon={faArrowLeft} className="w-4 h-4" />
                  <FormattedMessage
                    id="cart-continue-shopping"
                    description="Continue Shopping"
                    defaultMessage="Continue Shopping"
                  />
                </Link>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-fun-blue-500 rounded-full flex items-center justify-center">
                  <FontAwesomeIcon icon={faShoppingBag} className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-blog-black dark:text-blog-white">
                    <FormattedMessage
                      id="cart-page-shopping-cart-card-heading"
                      description="Shopping Cart"
                      defaultMessage="Shopping Cart"
                    />
                  </h1>
                  <p className="text-blog-black dark:text-blog-white">
                    <FormattedMessage
                      id="cart-items-count"
                      description="Items in cart count"
                      defaultMessage="{count} {count, plural, one {item} other {items}} in your cart"
                      values={{ count: totalItemsCount }}
                    />
                  </p>
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Cart Items Section */}
              <div className="lg:col-span-2">
                <div className="bg-white card--white dark:bg-fun-blue-800 rounded-2xl shadow-lg border border-gray-200 dark:border-fun-blue-600 overflow-hidden">
                  
                  {/* Cart Items */}
                  {cartItems && cartItems.length > 0 ? (
                    <div className="divide-y divide-gray-200 dark:divide-fun-blue-600">
                      {cartItems.map((cartItem) => (
                        <CartItemCard 
                          key={cartItem.id} 
                          cartItem={cartItem} 
                          onDelete={handleProductDelete}
                        />
                      ))}
                    </div>
                  ) : (
                    restoring ? <CartLoadingMessage /> : <EmptyCartMessage />
                  )}
                </div>
              </div>

              {/* Sidebar */}
              <div className="lg:col-span-1">
                <div className="sticky top-8 space-y-6">
                  
                  {/* Order Summary */}
                  <OrderSummary 
                    subTotal={subTotal}
                    deliveryCost={deliveryCost}
                    tax={tax}
                    totalCost={totalCost}
                    cartItems={cartItems}
                  />

                {/* Address Section */}
                {!onlyDigital && (
                <AddressSection 
                  address={address}
                  savedAddresses={savedAddresses}
                  setSavedAddresses={setSavedAddresses}
                  loadFailed={loadFailed}
                  profile={profile}
                  isLoading={isLoading}
                  editSavedAddress={editSavedAddress}
                  setEditSavedAddress={setEditSavedAddress}
                />
                )}

                  {/* Delivery Options */}
                  {!onlyDigital && <DeliverySection />}
                </div>
              </div>
            </div>
          </div>
        </div>
      </AuthCheck>
    );
};

// Cart Item Card Component
function CartItemCard({ cartItem, onDelete }: { 
  cartItem: ProductWithQuantity; 
  onDelete: (product: PRODUCT) => void;
}) {
  return (
    <div className="p-6 hover:bg-gray-50 dark:hover:bg-fun-blue-700 transition-colors duration-200">
      <div className="flex gap-4">
        {/* Product Image */}
        <div className="flex-shrink-0">
          <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700">
            <Image 
              src={cartItem.image_url ?? `/mountains.jpg`} 
              alt={cartItem.name || 'Product image'}
              width={128}
              height={128}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Product Details */}
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start mb-2">
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold text-blog-black dark:text-blog-white truncate">
                {cartItem.name}
              </h3>
              <p className="text-sm text-gray-600 dark:text-blog-white mt-1 line-clamp-2">
                {cartItem.description}
              </p>
            </div>
            
            {/* Delete Button */}
            <button
              onClick={() => onDelete(cartItem)}
              className="ml-4 p-2 text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition-colors duration-200"
              aria-label="Remove item"
            >
              <FontAwesomeIcon icon={faTrash} className="w-4 h-4" />
            </button>
          </div>

          {/* Quantity and Price */}
          <div className="flex items-center justify-between mt-4">
            <div className="flex items-center gap-4">
              {isDigital(cartItem) ? (
                <span className="font-poppins inline-flex items-center gap-2 text-sm text-gray-700">
                  <span aria-hidden="true" className="w-2 h-2 rounded-full bg-fun-blue-500" />
                  <FormattedMessage
                    id="cart-item-digital-download"
                    description="Shown instead of quantity buttons for a downloadable product in the cart"
                    defaultMessage="Digital download"
                  />
                </span>
              ) : (
                <QuantityComponent product={cartItem}>
                  {cartItem.quantity}
                </QuantityComponent>
              )}
            </div>
            
            <div className="text-right">
              <div className="text-lg font-bold text-blog-black dark:text-blog-white">
                <CurrencyPriceComponent price={cartItem.price * cartItem.quantity} />
              </div>
              {cartItem.quantity > 1 && (
                <div className="text-sm text-gray-500 dark:text-blog-white">
                  <CurrencyPriceComponent price={cartItem.price} /> each
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Empty Cart Message Component
function CartLoadingMessage() {
  return (
    <p role="status" className="px-6 py-16 text-center text-blog-black dark:text-blog-white">
      <FormattedMessage id="cart-loading" description="Cart page: the kept cart is being loaded" defaultMessage="Loading your cart…" />
    </p>
  );
}

function EmptyCartMessage() {
  return (
    <div className="p-12 text-center">
      <div className="w-24 h-24 mx-auto mb-6 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center">
        <FontAwesomeIcon icon={faShoppingBag} className="w-10 h-10 text-gray-400" />
      </div>
      
      <h3 className="text-xl font-semibold text-blog-black dark:text-blog-white mb-2">
        <FormattedMessage
          id="cart-page-empty-cart-title"
          description="Your cart is empty"
          defaultMessage="Your cart is empty"
        />
      </h3>
      
      <p className="text-gray-600 dark:text-blog-white mb-6">
        <FormattedMessage
          id="cart-page-empty-cart"
          description="Please add items into the shopping cart"
          defaultMessage="Please add items into the shopping cart"
        />
      </p>
      
      <Link href="/products">
        <button className="bg-hit-pink-500 hover:brightness-110 text-white font-medium py-3 px-6 rounded-lg transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-hit-pink-400 focus:ring-offset-2 shadow-md hover:shadow-lg transform hover:scale-105">
          <FormattedMessage 
            id="cart-page-no-products-redirect-btn"
            description="Go to products page"
            defaultMessage="Go to products page"
          />
        </button>
      </Link>
    </div>
  );
}

// Order Summary Component
function OrderSummary({ 
  subTotal, 
  deliveryCost, 
  tax, 
  totalCost, 
  cartItems 
}: {
  subTotal: number;
  deliveryCost: number;
  tax: number;
  totalCost: number;
  cartItems: ProductWithQuantity[];
}) {
  // Read before the early return so the hook order never changes
  const selectedDeliveryId = useSelector((state: RootState) => state.deliveryType?.deliveryType?.deliveryOption?.id);
  const customerAddress = useSelector((state: RootState) => state.address?.customerAddress);
  if (!cartItems || cartItems.length === 0) return null;
  const onlyDigital = cartItems.every((item) => isDigital(item));
  // Something to ship: the buyer must say where and how before checking out
  // (the server refuses it too)
  const deliveryMissing = !onlyDigital && !selectedDeliveryId;
  const addressMissing = !onlyDigital && !parseShippingAddress(customerAddress);
  const needsDelivery = deliveryMissing || addressMissing;

  return (
    <div className="bg-white card--white dark:bg-fun-blue-800 rounded-2xl shadow-lg border border-gray-200 dark:border-fun-blue-600 p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
          <FontAwesomeIcon icon={faReceipt} className="w-5 h-5 text-green-600 dark:text-green-400" />
        </div>
        <h2 className="text-xl font-semibold text-blog-black dark:text-blog-white">
          <FormattedMessage
            id="cart-order-summary"
            description="Order Summary"
            defaultMessage="Order Summary"
          />
        </h2>
      </div>

      {/* Price Breakdown */}
      <div className="space-y-4 mb-6">
        {/* Subtotal */}
        <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-fun-blue-600">
          <span className="text-gray-600 dark:text-blog-white font-medium">
            <FormattedMessage
              id="calculate-total-subtotal-text"
              description="Subtotal"
              defaultMessage="Subtotal:"
            />
          </span>
          <span className="text-blog-black dark:text-blog-white font-semibold">
            € {subTotal?.toFixed(2)}
          </span>
        </div>

        {/* Tax */}
        <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-fun-blue-600">
          <span className="text-gray-600 dark:text-blog-white font-medium">
            <FormattedMessage
              id="calculate-total-tax-text"
              description="Tax (19%)"
              defaultMessage="Tax (19%):"
            />
          </span>
          <span className="text-blog-black dark:text-blog-white font-semibold">
            € {tax?.toFixed(2)}
          </span>
        </div>

        {/* Delivery Cost: none for a cart of downloads only */}
        {!onlyDigital && (
        <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-fun-blue-600">
          <span className="text-gray-600 dark:text-blog-white font-medium">
            <FormattedMessage
              id="calculate-total-delivery-cost-text"
              description="Delivery Cost"
              defaultMessage="Delivery Cost:"
            />
          </span>
          <span className="text-blog-black dark:text-blog-white font-semibold">
            € {deliveryCost?.toFixed(2)}
          </span>
        </div>
        )}

        {/* Total */}
        <div className="flex justify-between items-center py-3 bg-gradient-to-r from-fun-blue-500/10 to-fun-blue-600/10 dark:from-fun-blue-500/20 dark:to-fun-blue-600/20 rounded-lg px-4 mt-4">
          <span className="text-lg font-bold text-blog-black dark:text-blog-white">
            <FormattedMessage
              id="calculate-total-text"
              description="Total"
              defaultMessage="Total:"
            />
          </span>
          <span className="text-xl font-bold text-fun-blue-500 dark:text-blue-300">
            € {totalCost?.toFixed(2)}
          </span>
        </div>
      </div>

      {needsDelivery ? (
        <>
          <button
            type="button"
            disabled
            aria-describedby="cart-delivery-needed"
            className="w-full bg-gradient-to-r from-gray-400 to-gray-500 on-accent text-white font-semibold py-4 px-6 rounded-xl text-lg shadow-lg cursor-not-allowed"
          >
            <FormattedMessage
              id="cart-page-checkout-btn"
              description="Checkout"
              defaultMessage="Proceed to Checkout"
            />
          </button>
          <p id="cart-delivery-needed" role="status" className="font-poppins mt-3 text-sm text-center text-[#b91c1c]">
            {addressMissing && deliveryMissing ? (
              <FormattedMessage
                id="cart-address-and-delivery-first"
                description="Cart: shown under the disabled checkout button until an address is added and a delivery option is picked"
                defaultMessage="Add a delivery address and choose a delivery option below to continue."
              />
            ) : addressMissing ? (
              <FormattedMessage
                id="cart-add-address-first"
                description="Cart: shown under the disabled checkout button until a delivery address is added"
                defaultMessage="Add a delivery address below to continue."
              />
            ) : (
            <FormattedMessage
              id="cart-choose-delivery-first"
              description="Cart: shown under the disabled checkout button until a delivery option is picked"
              defaultMessage="Choose a delivery option below to continue."
            />
            )}
          </p>
        </>
      ) : (
      <Link href="/checkout" className="block">
        <button className="w-full bg-gradient-to-r from-hit-pink-500 to-hit-pink-600 hover:from-hit-pink-600 hover:to-hit-pink-500 hover:brightness-110 on-accent text-white font-semibold py-4 px-6 rounded-xl transition-all duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-hit-pink-400 focus:ring-offset-2 text-lg shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 hover:scale-105">
          <FormattedMessage 
            id="cart-page-checkout-btn"
            description="Checkout"
            defaultMessage="Proceed to Checkout"
          />
        </button>
      </Link>
      )}
    </div>
  );
}

// Address Section Component
// Guests keep one address for this order. Signed-in customers pick one of their
// saved addresses, edit or delete it, or add another (shop audit S11).
function AddressSection({
  address,
  savedAddresses,
  setSavedAddresses,
  loadFailed,
  editSavedAddress,
  setEditSavedAddress,
  profile,
  isLoading
}: {
  address: ADDRESS | null;
  savedAddresses: ADDRESS[];
  setSavedAddresses: (list: ADDRESS[]) => void;
  loadFailed: boolean;
  editSavedAddress: boolean;
  setEditSavedAddress: (value: boolean) => void;
  profile: UserProfile | null;
  isLoading: boolean;
}) {
  const dispatch = useDispatch();
  const intl = useIntl();
  // Signed in: the saved address being edited, or null while adding a new one
  const [editingId, setEditingId] = useState<number | null>(null);
  const signedIn = Boolean(profile?.id);

  // Check if we have a valid address with actual data (not just an empty object)
  const hasValidAddress = address && 
    address.address_line1 && 
    address.address_line1.trim() !== '';

  const openForm = (id: number | null) => {
    setEditingId(id);
    setEditSavedAddress(true);
  };

  const handleSaved = (row: ADDRESS) => {
    const rest = savedAddresses.filter((item) => item.id !== row.id);
    setSavedAddresses([row, ...rest]);
  };

  const removeAddress = async (id: number) => {
    if (!profile?.id) return;
    const { error } = await supaClient.from('addresses').delete().eq('id', id).eq('user_id', profile.id);
    if (error) {
      toast.error(intl.formatMessage({ id: "cart-address-delete-failed", description: "Cart: a saved address could not be deleted", defaultMessage: "Could not delete the address. Please try again." }));
      return;
    }
    const rest = savedAddresses.filter((item) => item.id !== id);
    setSavedAddresses(rest);
    if (address?.id === id) {
      const next = pickSelectedAddress(rest, null);
      dispatch(next ? addToCartAddressCreate(next) : addToCartAddressDelete(null));
    }
  };

  if (editSavedAddress) {
    const editing = signedIn && editingId !== null ? savedAddresses.find((item) => item.id === editingId) : undefined;
    return (
    <div className="bg-white card--white dark:bg-fun-blue-800 rounded-2xl shadow-lg border border-gray-200 dark:border-fun-blue-600 p-6">
        <AddressForm
          profile={profile}
          // Adding another address starts empty; guests edit their one address
          addressState={(signedIn ? editing : address) as unknown as addressJSON}
          editSavedAddress={editSavedAddress}
          setEditSavedAddress={setEditSavedAddress}
          addressId={signedIn ? editingId : null}
          onSaved={handleSaved}
        />
      </div>
    );
  }

  const heading = (
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
          <FontAwesomeIcon icon={faMapMarkerAlt} className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        </div>
        <h2 className="text-xl font-semibold text-blog-black dark:text-blog-white">
          <FormattedMessage
            id="cart-page-address-card-heading"
            description="Address"
            defaultMessage="Delivery Address"
          />
        </h2>
      </div>
  );

  const addressText = (item: ADDRESS) => (
          <div className="text-sm text-gray-600 dark:text-blog-white space-y-1 min-w-0 break-words">
            <div>{item.address_line1}</div>
            {item.address_line2 && <div>{item.address_line2}</div>}
            <div>
              {item.postal_code}, {item.city}
            </div>
            {item.state && <div>{item.state}</div>}
            <div>{item.country}</div>
          </div>
  );

  const addButton = (label: React.ReactNode) => (
          <button
            onClick={() => openForm(null)}
            className="bg-hit-pink-500 hover:brightness-110 on-accent text-white font-medium py-2 px-4 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg transform hover:scale-105"
          >
            {label}
          </button>
  );

  const addLabel = (
            <FormattedMessage
              id="cart-add-address"
              description="Add address"
              defaultMessage="Add Address"
            />
  );

  return (
  <div className="bg-white card--white dark:bg-fun-blue-800 rounded-2xl shadow-lg border border-gray-200 dark:border-fun-blue-600 p-6">
      {heading}

      {isLoading ? (
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 dark:bg-gray-600 rounded mb-2"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-600 rounded mb-2 w-3/4"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-600 rounded w-1/2"></div>
        </div>
      ) : signedIn && loadFailed ? (
        <p className="text-sm text-gray-600 dark:text-blog-white py-2" role="alert">
          <FormattedMessage
            id="cart-address-load-failed"
            description="Cart: the customer's saved addresses could not be loaded"
            defaultMessage="Your saved addresses could not be loaded. Please reload the page."
          />
        </p>
      ) : signedIn && savedAddresses.length > 0 ? (
        <div className="space-y-3">
          <fieldset className="space-y-3" data-testid="saved-addresses">
            <legend className="sr-only">
              <FormattedMessage id="cart-address-choose" description="Cart: screen-reader label for choosing a saved delivery address" defaultMessage="Choose a delivery address" />
            </legend>
            {savedAddresses.map((item) => {
              const selected = address?.id === item.id;
              return (
                <div
                  key={item.id}
                  className={`flex items-start gap-3 rounded-xl border p-3 ${selected ? 'border-hit-pink-500 ring-1 ring-hit-pink-500' : 'border-gray-200 dark:border-fun-blue-600'}`}
                >
                  <input
                    type="radio"
                    name="saved-address"
                    id={`saved-address-${item.id}`}
                    className="mt-1 shrink-0"
                    checked={selected}
                    onChange={() => dispatch(addToCartAddressCreate(item))}
                  />
                  <label htmlFor={`saved-address-${item.id}`} className="flex-1 min-w-0 cursor-pointer">
                    {addressText(item)}
                  </label>
                  <div className="flex shrink-0">
                    <button
                      onClick={() => openForm(item.id)}
                      className="p-2 text-gray-400 hover:text-hit-pink-500 transition-colors duration-200"
                      aria-label={intl.formatMessage({ id: "cart-address-edit", description: "Cart: edit a saved address", defaultMessage: "Edit address" })}
                    >
                      <FontAwesomeIcon icon={faPenToSquare} className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => removeAddress(item.id)}
                      className="p-2 text-gray-400 hover:text-hit-pink-500 transition-colors duration-200"
                      aria-label={intl.formatMessage({ id: "cart-address-delete", description: "Cart: delete a saved address", defaultMessage: "Delete address" })}
                    >
                      <FontAwesomeIcon icon={faTrash} className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </fieldset>
          {savedAddresses.length < MAX_SAVED_ADDRESSES && (
            <button
              onClick={() => openForm(null)}
              className="flex items-center gap-2 text-sm font-semibold text-blog-black dark:text-blog-white hover:text-hit-pink-500 py-1"
            >
              <FontAwesomeIcon icon={faPlus} className="w-3 h-3" />
              <FormattedMessage id="cart-add-another-address" description="Cart: add a second or further delivery address" defaultMessage="Add another address" />
            </button>
          )}
        </div>
      ) : !signedIn && hasValidAddress ? (
        <div className="flex justify-between items-start">
          {addressText(address)}
          <button
            onClick={() => openForm(null)}
            className="p-2 text-gray-400 hover:text-hit-pink-500 dark:hover:text-hit-pink-400 transition-colors duration-200"
            aria-label={intl.formatMessage({ id: "cart-address-edit", description: "Cart: edit a saved address", defaultMessage: "Edit address" })}
          >
            <FontAwesomeIcon icon={faPenToSquare} className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="text-center py-4">
          <p className="text-gray-600 dark:text-blog-white mb-4">
            <FormattedMessage
              id="cart-no-address"
              description="No delivery address"
              defaultMessage="No delivery address added"
            />
          </p>
          {addButton(addLabel)}
        </div>
      )}
    </div>
  );
}

// Delivery Section Component
function DeliverySection() {
  return (
    <div className="bg-white card--white dark:bg-fun-blue-800 rounded-2xl shadow-lg border border-gray-200 dark:border-fun-blue-600 p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900 rounded-full flex items-center justify-center">
          <FontAwesomeIcon icon={faTruck} className="w-5 h-5 text-orange-600 dark:text-orange-400" />
        </div>
        <h2 className="text-xl font-semibold text-blog-black dark:text-blog-white">
          <FormattedMessage
            id="cart-page-delivery-cards-heading"
            description="Delivery"
            defaultMessage="Delivery Options"
          />
        </h2>
      </div>
      
      <DeliveryOptions />
    </div>
  );
}
  
export default CartPage;

