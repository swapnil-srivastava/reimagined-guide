import React, { useEffect, useState, useRef } from "react";
import DownloadCountrySelect from '../../components/DownloadCountrySelect';
import { parseDeliveryAddress } from '../../lib/shippingAddress';
import { ADDRESS_ORDER } from '../../lib/address/savedAddresses';
import { FormattedMessage, useIntl } from "react-intl";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { loadStripe } from "@stripe/stripe-js/pure";
import toast from "react-hot-toast";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import HCaptcha from '@hcaptcha/react-hcaptcha';
import { 
  faArrowLeft,
  faShoppingBag,
  faMapMarkerAlt,
  faTruck,
  faReceipt,
  faLock,
  faCreditCard,
  faShieldAlt,
  faUserPlus
} from "@fortawesome/free-solid-svg-icons";

// Redux
import { useDispatch, useSelector } from "react-redux";

// Interfaces
import { RootState } from "../../lib/interfaces/interface";
import { PRODUCT } from "../../database.types";

// Components
import AuthCheck from "../../components/AuthCheck";
import CurrencyPriceComponent from "../../components/CurrencyPriceComponent";
import PayPalCheckoutButton from "../../components/PayPalCheckoutButton";
import PromoCodeField, { AppliedPromo } from "../../components/PromoCodeField";
import HCaptchaWidget from "../../components/HCaptchaWidget";

// Supabase
import { supaClient } from "../../supa-client";

// Actions
import { addToCartAddressCreate, cartClear } from "../../redux/actions/actions";

// Cart
import PriceNote from "../../components/PriceNote";
import { OrderTerms } from "../../components/LegalNotes";
import GuaranteeNotice from "../../components/GuaranteeNotice";
import { useCartTotals } from "../../components/useCartTotals";
import { rememberCartCheckout } from "../../lib/cart/cartStorage";

// Anonymous auth
import { useAnonymousAuth } from "../../lib/use-anonymous-auth";

export interface ProductWithQuantity extends PRODUCT {
  quantity: number;
}

function Checkout() {

  const dispatch = useDispatch();
  const router = useRouter();
  const intl = useIntl();

  // Anonymous auth hook
  const { user: anonymousUser, signInAnonymously } = useAnonymousAuth();

  const selectStore = (state: RootState) => state.cart;
  const { cartItems, restoring } = useSelector(selectStore);
  useCartTotals();

  const selectUser = (state: RootState) => state.users;
  const { userInfo } = useSelector(selectUser);
  const { profile } = userInfo;

  const selectAddress = (state: RootState) => state.address;
  const { customerAddress } = useSelector(selectAddress);

  const selectDeliveryType = (state: RootState) => state.deliveryType;
  const { deliveryType: { deliveryOption : { name: selectedDeliveryName, id: selectedDeliveryId }} } = useSelector(selectDeliveryType);

  const subTotal = useSelector((state : RootState) => state.subtotal?.subTotal);
  const deliveryCost = useSelector((state : RootState) => state.subtotal?.deliveryCost) || 0;
  const totalCost = useSelector((state : RootState) => state.subtotal?.totalCost) || 0;

  const [isProcessing, setIsProcessing] = useState(false);
  // EU rule for downloads: the buyer agrees delivery starts now and waives the 14-day withdrawal right
  const [withdrawalWaiver, setWithdrawalWaiver] = useState(false);
  const hasDigital = (cartItems || []).some((item) => item.kind === 'digital');
  // Downloads only: nothing is shipped, so no address, delivery method or delivery cost
  const onlyDigital = (cartItems || []).length > 0 && (cartItems || []).every((item) => item.kind === 'digital');
  const waiverMissing = hasDigital && !withdrawalWaiver;
  // Tax on a download depends on where the buyer lives (lib/downloadCountries.ts)
  const [downloadCountry, setDownloadCountry] = useState('');
  const countryMissing = hasDigital && !downloadCountry;
  // Something to ship but no delivery option picked (e.g. typed /checkout, or came
  // straight here): the buyer goes back to the cart; the server refuses it as well
  const deliveryMissing = (cartItems || []).length > 0 && !onlyDigital && !selectedDeliveryId;
  // Same for the address: a parcel needs somewhere to go, and the order keeps it
  const shippingAddress = onlyDigital ? null : parseDeliveryAddress(customerAddress);
  const addressMissing = (cartItems || []).length > 0 && !onlyDigital && !shippingAddress;
  const [promo, setPromo] = useState<AppliedPromo | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [showCaptcha, setShowCaptcha] = useState(false);
  const captchaRef = useRef<HCaptcha>(null);
  // Read (not watched) by the address load below
  const customerAddressRef = useRef(customerAddress);
  customerAddressRef.current = customerAddress;

  // Determine effective user ID (profile takes priority, then anonymous user)
  const effectiveUserId = profile?.id || anonymousUser?.id;

  useEffect(() => {
    const checkAddress = async () => {
      // Keep the address chosen in the cart; only when none is chosen yet
      // (checkout opened directly) use the customer's newest saved address
      if (profile && !parseDeliveryAddress(customerAddressRef.current)) {
        const { data, error } = await supaClient
          .from('addresses')
          .select('*')
          .eq('user_id', profile.id)
          .order(ADDRESS_ORDER.column, { ascending: ADDRESS_ORDER.ascending, nullsFirst: ADDRESS_ORDER.nullsFirst })
          .order('created_at', { ascending: false })
          .limit(1);

        if (error) {
          // The page still works: without an address, payment stays blocked and says why
          console.error('Error fetching address:', error);
          return;
        }
        const [ supaBaseAddress ] = data ?? [];
        if (supaBaseAddress) dispatch(addToCartAddressCreate(supaBaseAddress));
      }
    };

    checkAddress();
  }, [profile, dispatch]);

  const cartRequestItems = () =>
    (cartItems || []).map((item) => ({ id: item.id, quantity: item.quantity }));

  const authHeader = async (): Promise<Record<string, string>> => {
    const { data: { session } } = await supaClient.auth.getSession();
    return session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
  };

  // The server prices the cart and the code; the page only shows the result
  const checkPromo = async (code: string): Promise<AppliedPromo> => {
    const response = await fetch('/api/promo-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, items: cartRequestItems(), deliveryOptionId: selectedDeliveryId || null }),
    });
    const body = await response.json().catch(() => ({}));
    if (response.status === 429) {
      throw new Error(intl.formatMessage({ id: "promo-too-many", description: "Checkout: too many promo code attempts", defaultMessage: "Too many tries. Please wait a minute and try again." }));
    }
    if (!response.ok) throw new Error(body.message);
    return body as AppliedPromo;
  };

  // A different cart or delivery changes the discount, so check the code again
  const cartKey = JSON.stringify([cartRequestItems(), selectedDeliveryId]);
  const promoCode = promo?.code;
  useEffect(() => {
    if (!promoCode) return;
    checkPromo(promoCode)
      .then(setPromo)
      .catch((error) => {
        setPromo(null);
        toast.error(error.message);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartKey]);

  const handleStripeCheckout = async () => {
    // If user is not logged in and no captcha token, show captcha first
    if (!effectiveUserId && !captchaToken) {
      setShowCaptcha(true);
      return;
    }
    
    setIsProcessing(true);
    
    try {
      // If user is not logged in at all, sign in anonymously first
      if (!effectiveUserId) {
        const anonymousResult = await signInAnonymously(captchaToken || undefined);
        if (anonymousResult.error || !anonymousResult.user) {
          throw new Error(intl.formatMessage({
            id: "checkout-anonymous-signin-failed",
            description: "Error when anonymous sign-in fails",
            defaultMessage: "Failed to initialize checkout session. Please try again."
          }));
        }
        
        // Reset captcha after successful use
        captchaRef.current?.resetCaptcha();
        setCaptchaToken(null);
        setShowCaptcha(false);
      }

      // The server prices the cart from the products table and reads the
      // buyer from the session token, so only ids and quantities are sent
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(await authHeader()),
        },
        body: JSON.stringify({
          items: cartRequestItems(),
          deliveryOptionId: selectedDeliveryId || null,
          shippingAddress: shippingAddress || undefined,
          promoCode: promo?.code || undefined,
          withdrawalWaiver: hasDigital ? withdrawalWaiver : undefined,
          downloadCountry: hasDigital ? downloadCountry : undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Checkout failed');
      }

      const { id: sessionId, url } = await response.json();
      // The success page empties the cart for this payment only
      rememberCartCheckout(sessionId);

      // Same as CheckoutButton: Stripe's own URL needs no publishable key
      if (url) {
        window.location.assign(url);
        return;
      }

      const stripe = await loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);
      if (!stripe) throw new Error("Stripe failed to initialize.");

      const result = await stripe.redirectToCheckout({
        sessionId,
      });

      if (result.error) {
        throw new Error(result.error.message);
      }
    } catch (error: any) {
      console.error("Checkout error:", error);
      toast.error(error.message || intl.formatMessage({
        id: "checkout-error-generic",
        description: "Generic checkout error message",
        defaultMessage: "An error occurred during checkout."
      }));
      setIsProcessing(false);
    }
  };

  const totalItemsCount = cartItems?.reduce((total, item) => total + (item.quantity || 0), 0) || 0;

  return (
    <AuthCheck allowAnonymous={true}>
      <div className="font-poppins min-h-screen bg-blog-white dark:bg-fun-blue-500">
        {/* Header */}
        <div className="bg-white card--white dark:bg-fun-blue-800 shadow-sm border-b border-gray-200 dark:border-fun-blue-600">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center gap-4">
                <Link 
                  href="/cart" 
                  className="text-gray-400 hover:text-fun-blue-500 dark:hover:text-blog-white transition-colors duration-200"
                >
                  <FontAwesomeIcon icon={faArrowLeft} className="w-5 h-5" />
                </Link>
                
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center">
                    <FontAwesomeIcon icon={faLock} className="w-4 h-4 on-accent text-white" />
                  </div>
                  <h1 className="text-2xl font-bold text-blog-black dark:text-blog-white">
                    <FormattedMessage
                      id="checkout-page-heading"
                      description="Secure Checkout"
                      defaultMessage="Secure Checkout"
                    />
                  </h1>
                </div>
              </div>
              
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-blog-white">
                <FontAwesomeIcon icon={faShieldAlt} className="w-4 h-4 text-blog-white" />
                <FormattedMessage
                  id="checkout-ssl-secured"
                  description="SSL Secured"
                  defaultMessage="SSL Secured"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Left Column - Order Details */}
            <div className="space-y-6">
              
              {/* Order Summary */}
              <div className="bg-white card--white dark:bg-fun-blue-800 rounded-2xl shadow-lg border border-gray-200 dark:border-fun-blue-600 p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-fun-blue-300/20 dark:bg-fun-blue-500/30 rounded-full flex items-center justify-center">
                    <FontAwesomeIcon icon={faShoppingBag} className="w-5 h-5 text-fun-blue-500 dark:text-fun-blue-300" />
                  </div>
                  <h2 className="text-xl font-semibold text-blog-black dark:text-blog-white">
                    <FormattedMessage
                      id="checkout-order-summary"
                      description="Order Summary"
                      defaultMessage="Order Summary ({count} {count, plural, one {item} other {items}})"
                      values={{ count: totalItemsCount }}
                    />
                  </h2>
                </div>

                {/* Cart Items */}
                <div className="space-y-4 mb-6">
                  {cartItems && cartItems.length > 0 ? (
                    cartItems.map((cartItem) => (
                      <CheckoutItemCard key={cartItem.id} cartItem={cartItem} />
                    ))
                  ) : (
                    restoring ? (
                      <p role="status" className="py-16 text-center text-blog-black dark:text-blog-white">
                        <FormattedMessage id="cart-loading" description="Cart page: the kept cart is being loaded" defaultMessage="Loading your cart…" />
                      </p>
                    ) : <EmptyCheckoutMessage />
                  )}
                </div>
              </div>

              {/* Delivery Address */}
              {!onlyDigital && (
                <div className="bg-white card--white dark:bg-fun-blue-800 rounded-2xl shadow-lg border border-gray-200 dark:border-fun-blue-600 p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-fun-blue-300/20 dark:bg-fun-blue-500/30 rounded-full flex items-center justify-center">
                      <FontAwesomeIcon icon={faMapMarkerAlt} className="w-5 h-5 text-fun-blue-500 dark:text-fun-blue-300" />
                    </div>
                    <h2 className="text-xl font-semibold text-blog-black dark:text-blog-white">
                      <FormattedMessage
                        id="checkout-delivery-address"
                        description="Delivery Address"
                        defaultMessage="Delivery Address"
                      />
                    </h2>
                  </div>
                  
                  {shippingAddress ? (
                  <div className="text-sm text-gray-600 dark:text-blog-white space-y-1">
                    <div>{shippingAddress.address_line1}</div>
                    {shippingAddress.address_line2 && <div>{shippingAddress.address_line2}</div>}
                    <div>{shippingAddress.postal_code}, {shippingAddress.city}</div>
                    {shippingAddress.state && <div>{shippingAddress.state}</div>}
                    <div>{shippingAddress.country}</div>
                  </div>
                  ) : (
                  <div role="alert" className="font-poppins text-sm text-[#b91c1c]">
                    <p className="mb-3">
                      <FormattedMessage
                        id="checkout-address-missing"
                        description="Checkout: no delivery address for a cart with physical products"
                        defaultMessage="We don't have a delivery address yet. Please add one in your cart before paying."
                      />
                    </p>
                    <Link href="/cart" className="inline-block rounded-lg bg-hit-pink-500 px-4 py-2 font-semibold text-[#0a0a0a] hover:brightness-110">
                      <FormattedMessage
                        id="checkout-address-missing-back"
                        description="Checkout: button back to the cart to add a delivery address"
                        defaultMessage="Add address"
                      />
                    </Link>
                  </div>
                  )}
                </div>
              )}

              {/* Delivery Method */}
              {!onlyDigital && (
              <div className="bg-white card--white dark:bg-fun-blue-800 rounded-2xl shadow-lg border border-gray-200 dark:border-fun-blue-600 p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900 rounded-full flex items-center justify-center">
                    <FontAwesomeIcon icon={faTruck} className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <h2 className="text-xl font-semibold text-blog-black dark:text-blog-white">
                    <FormattedMessage
                      id="checkout-delivery-method"
                      description="Delivery Method"
                      defaultMessage="Delivery Method"
                    />
                  </h2>
                </div>
                
                {deliveryMissing ? (
                  <div role="alert" className="font-poppins text-sm text-[#b91c1c]">
                    <p className="mb-3">
                      <FormattedMessage
                        id="checkout-delivery-missing"
                        description="Checkout: no delivery option was picked for a cart with physical products"
                        defaultMessage="You haven't chosen a delivery option yet. Please pick one in your cart before paying."
                      />
                    </p>
                    <Link href="/cart" className="inline-block rounded-lg bg-hit-pink-500 px-4 py-2 font-semibold text-[#0a0a0a] hover:brightness-110">
                      <FormattedMessage
                        id="checkout-delivery-missing-back"
                        description="Checkout: button back to the cart to pick a delivery option"
                        defaultMessage="Choose delivery"
                      />
                    </Link>
                  </div>
                ) : (
                <div className="flex items-center justify-between">
                  <span className="text-blog-black dark:text-blog-white font-medium">
                    {selectedDeliveryName}
                  </span>
                  <span className="text-blog-black dark:text-blog-white font-semibold">
                    {deliveryCost > 0 ? (
                      <CurrencyPriceComponent price={deliveryCost} />
                    ) : (
                      <FormattedMessage
                        id="checkout-free-delivery"
                        description="FREE"
                        defaultMessage="FREE"
                      />
                    )}
                  </span>
                </div>
                )}
              </div>
              )}
            </div>

            {/* Right Column - Payment Summary */}
            <div className="lg:sticky lg:top-8 lg:self-start">
              <div className="bg-white card--white dark:bg-fun-blue-800 rounded-2xl shadow-lg border border-gray-200 dark:border-fun-blue-600 p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                    <FontAwesomeIcon icon={faReceipt} className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <h2 className="text-xl font-semibold text-blog-black dark:text-blog-white">
                    <FormattedMessage
                      id="checkout-payment-summary"
                      description="Payment Summary"
                      defaultMessage="Payment Summary"
                    />
                  </h2>
                </div>

                {/* Price Breakdown */}
                <div className="space-y-4 mb-6">
                  {/* Subtotal */}
                  <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-fun-blue-600">
                    <span className="text-gray-600 dark:text-blog-white font-medium">
                      <FormattedMessage
                        id="checkout-subtotal"
                        description="Subtotal"
                        defaultMessage="Subtotal:"
                      />
                    </span>
                    <span className="text-blog-black dark:text-blog-white font-semibold">
                      <CurrencyPriceComponent price={subTotal} />
                    </span>
                  </div>

                  {/* Delivery Cost */}
                  {!onlyDigital && (
                  <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-fun-blue-600">
                    <span className="text-gray-600 dark:text-blog-white font-medium">
                      <FormattedMessage
                        id="checkout-delivery-cost"
                        description="Delivery Cost"
                        defaultMessage="Delivery:"
                      />
                    </span>
                    <span className="text-blog-black dark:text-blog-white font-semibold">
                      {deliveryMissing ? (
                        <span className="text-[#b91c1c]">
                          <FormattedMessage id="checkout-delivery-not-chosen" description="Checkout summary: delivery not chosen yet" defaultMessage="Not chosen" />
                        </span>
                      ) : deliveryCost > 0 ? (
                        <CurrencyPriceComponent price={deliveryCost} />
                      ) : (
                        <span className="text-green-600 dark:text-green-400">FREE</span>
                      )}
                    </span>
                  </div>
                  )}

                  {/* Promo code */}
                  <PromoCodeField applied={promo} onApply={setPromo} check={checkPromo} disabled={isProcessing || !cartItems || cartItems.length === 0 || deliveryMissing} />
                  {promo && (
                    <div className="flex justify-between items-center py-2 border-b border-[var(--border-subtle)] text-[var(--text-primary)]">
                      <span className="font-medium">
                        <FormattedMessage id="checkout-discount" description="Checkout: promo code discount line" defaultMessage="Discount ({code}):" values={{ code: promo.code }} />
                      </span>
                      <span className="font-semibold tabular-nums">−€ {promo.discount.toFixed(2)}</span>
                    </div>
                  )}

                  {/* Total */}
                  <div className="flex justify-between items-center py-4 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 rounded-lg px-4 mt-4">
                    <span className="text-lg font-bold text-blog-black dark:text-blog-white">
                      <FormattedMessage
                        id="checkout-total"
                        description="Total"
                        defaultMessage="Total:"
                      />
                    </span>
                    <span className="text-2xl font-bold text-green-600 dark:text-green-400">
                      <CurrencyPriceComponent price={promo ? promo.total.toFixed(2) : totalCost.toFixed(2)} />
                    </span>
                  </div>
                  <PriceNote total={promo ? promo.total : totalCost} className="text-sm text-right text-gray-600" />
                </div>

                {hasDigital && (
                  <DownloadCountrySelect
                    value={downloadCountry}
                    onChange={setDownloadCountry}
                    className="mb-4 text-sm text-[#0a0a0a]"
                    selectClassName="border-gray-300 bg-white text-[#0a0a0a]"
                  />
                )}

                {/* Withdrawal waiver: only when the cart has a download */}
                {hasDigital && (
                  <label className="flex items-start gap-3 mb-4 rounded-xl border border-gray-300 bg-gray-50 p-4 text-sm text-[#0a0a0a] font-poppins cursor-pointer">
                    <input
                      type="checkbox"
                      checked={withdrawalWaiver}
                      onChange={(e) => setWithdrawalWaiver(e.target.checked)}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-fun-blue-600"
                    />
                    <span>
                      <FormattedMessage
                        id="checkout-withdrawal-waiver"
                        description="Checkbox the buyer must tick before buying a download (EU digital content rule)"
                        defaultMessage="I want my download straight away. I agree that it starts before the 14-day withdrawal period ends, and I understand that I lose my right of withdrawal once it starts."
                      />
                    </span>
                  </label>
                )}

                <OrderTerms className="text-gray-700" />
                {!onlyDigital && <GuaranteeNotice className="mb-3 text-gray-700" />}

                {/* Payment Buttons */}
                <div className="space-y-4">
                  {/* hCaptcha Widget - shown only when needed for anonymous checkout */}
                  {showCaptcha && !effectiveUserId && (
                    <div className="flex justify-center py-4">
                      <HCaptchaWidget
                        ref={captchaRef}
                        onVerify={(token) => {
                          setCaptchaToken(token);
                        }}
                        onExpire={() => setCaptchaToken(null)}
                      />
                    </div>
                  )}
                  
                  {/* Stripe Payment Button */}
                  <button
                    onClick={handleStripeCheckout}
                    disabled={isProcessing || !cartItems || cartItems.length === 0 || (showCaptcha && !captchaToken) || waiverMissing || countryMissing || deliveryMissing || addressMissing}
                    className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 hover:brightness-110 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed on-accent text-white font-bold py-4 px-6 rounded-xl transition-all duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 text-lg shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 hover:scale-105 disabled:transform-none"
                  >
                    <div className="flex items-center justify-center gap-3">
                      <FontAwesomeIcon icon={faCreditCard} className="w-5 h-5" />
                      {isProcessing ? (
                        <FormattedMessage
                          id="checkout-processing"
                          description="Processing..."
                          defaultMessage="Processing..."
                        />
                      ) : showCaptcha && !captchaToken ? (
                        <FormattedMessage
                          id="checkout-verify-captcha"
                          description="Verify to continue"
                          defaultMessage="Complete verification above"
                        />
                      ) : (
                        <FormattedMessage
                          id="checkout-order-and-pay-card"
                          description="Checkout: card button. German law (§ 312j BGB) wants a label that says the order costs money"
                          defaultMessage="Order and pay by card"
                        />
                      )}
                    </div>
                  </button>

                  {/* Divider with OR */}
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-gray-300 dark:border-fun-blue-600"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                      <span className="px-4 card--white bg-white dark:bg-fun-blue-800 text-gray-500 dark:text-blog-white font-medium">
                        <FormattedMessage
                          id="checkout-payment-or"
                          description="OR"
                          defaultMessage="OR"
                        />
                      </span>
                    </div>
                  </div>

                  {/* PayPal Payment Button */}
                  <PayPalCheckoutButton
                    totalCost={promo ? promo.total : totalCost}
                    cartItems={cartItems}
                    deliveryOptionId={selectedDeliveryId || null}
                    shippingAddress={shippingAddress}
                    promoCode={promo?.code}
                    withdrawalWaiver={hasDigital ? withdrawalWaiver : undefined}
                    downloadCountry={hasDigital ? downloadCountry : undefined}
                    disabled={isProcessing || !cartItems || cartItems.length === 0 || waiverMissing || countryMissing || deliveryMissing || addressMissing}
                    onSuccess={(paypalOrderId) => {
                      // Paid: empty the cart so the same items can't be paid for twice
                      const params = new URLSearchParams({ paypal: paypalOrderId });
                      if (hasDigital) params.set('download', '1');
                      const target = `/success?${params.toString()}`;
                      dispatch(cartClear());
                      router.push(target);
                    }}
                    currency="EUR"
                  />
                </div>

                {/* Security Notice */}
                <div className="flex items-center justify-center gap-2 mt-4 text-xs text-gray-500 dark:text-blog-white">
                  <FontAwesomeIcon icon={faShieldAlt} className="w-3 h-3" />
                  <FormattedMessage
                    id="checkout-security-notice"
                    description="Your payment information is secure and encrypted"
                    defaultMessage="Your payment information is secure and encrypted"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AuthCheck>
  );
}

// CheckoutItemCard Component
function CheckoutItemCard({ cartItem }: { cartItem: ProductWithQuantity }) {
  return (
    <div className="group relative bg-white card--white dark:bg-fun-blue-700 rounded-2xl shadow-md hover:shadow-lg border border-gray-100 dark:border-fun-blue-600 transition-all duration-300 ease-in-out hover:border-fun-blue-500 dark:hover:border-fun-blue-300 overflow-hidden">
      <div className="flex items-center p-6">
        {/* Product Image */}
        <div className="relative flex-shrink-0">
          <div className="w-20 h-20 rounded-xl overflow-hidden bg-gray-100 dark:bg-fun-blue-600 shadow-sm">
            <Image
              src={cartItem.image_url ?? '/mountains.jpg'}
              alt={cartItem.name}
              width={80}
              height={80}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          </div>
          {/* Quantity Badge */}
          <div className="absolute -top-2 -right-2 w-6 h-6 on-accent font-poppins bg-fun-blue-500 text-white text-xs font-bold rounded-full flex items-center justify-center shadow-lg">
            {cartItem.quantity}
          </div>
        </div>
        
        {/* Product Details */}
        <div className="flex-1 ml-5 min-w-0">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0 pr-4">
              <h3 className="text-lg font-bold text-blog-black dark:text-blog-white truncate group-hover:text-fun-blue-500 dark:group-hover:text-fun-blue-300 transition-colors duration-200">
                {cartItem.name}
              </h3>
              {cartItem.description && (
                <p className="text-sm text-gray-600 dark:text-blog-white mt-1 line-clamp-2 leading-relaxed">
                  {cartItem.description}
                </p>
              )}
            </div>
            
            {/* Price Section */}
            <div className="text-right flex-shrink-0">
              <div className="text-xl font-bold text-green-600 dark:text-green-400">
                <CurrencyPriceComponent price={cartItem.price * cartItem.quantity} />
              </div>
              {cartItem.quantity > 1 && (
                <div className="text-xs text-gray-500 dark:text-blog-white mt-1">
                  <CurrencyPriceComponent price={cartItem.price} />
                  <FormattedMessage
                    id="checkout-item-each"
                    description=" each"
                    defaultMessage=" each"
                  />
                </div>
              )}
            </div>
          </div>
          
          {/* Bottom Row - Quantity Info and Subtotal */}
          <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100 dark:border-fun-blue-600">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-fun-blue-300/20 dark:bg-fun-blue-500/30 rounded-full">
                <div className="w-2 h-2 bg-fun-blue-500 rounded-full"></div>
                <span className="text-sm font-medium text-fun-blue-700 dark:text-fun-blue-300">
                  <FormattedMessage
                    id="checkout-item-quantity-label"
                    description="Quantity"
                    defaultMessage="Quantity: {count}"
                    values={{ count: cartItem.quantity }}
                  />
                </span>
              </div>
            </div>
            
            {/* Item Subtotal Breakdown */}
            <div className="text-right">
              <div className="text-xs text-gray-500 dark:text-blog-white">
                <FormattedMessage
                  id="checkout-item-subtotal"
                  description="Item Total"
                  defaultMessage="Item Total"
                />
              </div>
              <div className="text-sm font-semibold text-blog-black dark:text-blog-white">
                <CurrencyPriceComponent price={cartItem.price * cartItem.quantity} />
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Subtle gradient overlay on hover */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-fun-blue-300/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
    </div>
  );
}

// EmptyCheckoutMessage Component
function EmptyCheckoutMessage() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="relative mb-6">
        <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-fun-blue-700 dark:to-fun-blue-600 rounded-full flex items-center justify-center shadow-lg">
          <FontAwesomeIcon icon={faShoppingBag} className="w-10 h-10 text-gray-400 dark:text-blog-white" />
        </div>
        <div className="absolute -top-1 -right-1 w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
          <span className="text-white text-xs font-bold">0</span>
        </div>
      </div>
      
      <h3 className="text-xl font-bold text-blog-black dark:text-blog-white mb-3">
        <FormattedMessage
          id="checkout-empty-cart"
          description="Your cart is empty"
          defaultMessage="Your cart is empty"
        />
      </h3>
      
      <p className="text-gray-600 dark:text-blog-white mb-8 max-w-md leading-relaxed">
        <FormattedMessage
          id="checkout-empty-cart-description"
          description="Add some products to continue with your order"
          defaultMessage="Add some amazing products to your cart and come back to complete your order. We have great deals waiting for you!"
        />
      </p>
      
      <Link 
        href="/products"
        className="group bg-gradient-to-r from-hit-pink-500 to-hit-pink-600 hover:from-hit-pink-600 hover:to-hit-pink-700 text-white font-bold py-4 px-8 rounded-xl transition-all duration-300 ease-in-out hover:shadow-xl transform hover:-translate-y-1 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-hit-pink-400 focus:ring-offset-2"
      >
        <div className="flex items-center gap-3">
          <FontAwesomeIcon icon={faShoppingBag} className="w-5 h-5 group-hover:animate-bounce" />
          <FormattedMessage
            id="checkout-go-shopping"
            description="Continue Shopping"
            defaultMessage="Start Shopping"
          />
        </div>
      </Link>
    </div>
  );
}

export default Checkout;
