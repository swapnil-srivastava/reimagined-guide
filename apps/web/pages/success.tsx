import React, { useEffect, useState } from "react";
import Link from 'next/link';
import { useRouter } from 'next/router';
import { FormattedMessage, useIntl } from "react-intl";
import { useDispatch, useSelector } from "react-redux";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { 
  faCheckCircle, 
  faHome, 
  faShoppingBag,
  faEnvelope,
  faDownload,
  faCircleQuestion,
  faCircleXmark
} from "@fortawesome/free-solid-svg-icons";
import type { NextPage } from 'next';

// Components
import ConvertAnonymousUser from "../components/ConvertAnonymousUser";

// Hooks
import { useAnonymousAuth } from "../lib/use-anonymous-auth";
import { parseReceiptQuery, Receipt } from "../lib/receipt";
import { RootState } from "../lib/interfaces/interface";
import { cartClear } from "../redux/actions/actions";
import { takeCartCheckout } from "../lib/cart/cartStorage";

type PageState = "loading" | "paid" | "not_paid" | "missing";

const Success: NextPage = () => {
  const { isAnonymous } = useAnonymousAuth();
  const [showConvertPrompt, setShowConvertPrompt] = useState(true);
  // Set by checkout when the order has a download: the links come by email only
  const router = useRouter();
  const intl = useIntl();
  const hasDownload = router.query.download === '1';
  const [state, setState] = useState<PageState>("loading");
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  // One read of the order this payment made (no polling). Without a session or
  // PayPal id in the URL there is no payment to confirm.
  useEffect(() => {
    if (!router.isReady) return;
    const lookup = parseReceiptQuery(router.query);
    if (!lookup) {
      setState("missing");
      return;
    }
    const param = lookup.provider === "stripe" ? "session_id" : "paypal";
    let cancelled = false;
    fetch(`/api/order-receipt?${param}=${encodeURIComponent(lookup.id)}`)
      .then(async (res) => (res.ok ? ((await res.json()) as Receipt) : null))
      .catch(() => null)
      .then((data) => {
        if (cancelled) return;
        setReceipt(data);
        setState(!data ? "missing" : data.status === "paid" ? "paid" : "not_paid");
      });
    return () => {
      cancelled = true;
    };
  }, [router.isReady, router.query]);

  // Paid by card from the cart: empty it, once the kept cart is back in the page
  // so it can't return afterwards. Other purchases leave the cart alone.
  const dispatch = useDispatch();
  const restoring = useSelector((store: RootState) => store.cart?.restoring);
  const stripeSessionId = router.query.session_id;
  useEffect(() => {
    if (state !== "paid" || restoring || typeof stripeSessionId !== "string") return;
    if (takeCartCheckout(stripeSessionId)) dispatch(cartClear());
  }, [state, restoring, stripeSessionId, dispatch]);

  const euro = (amount: number) => intl.formatNumber(amount, { style: "currency", currency: "EUR" });

  if (state !== "paid") {
    return <NoPayment state={state} />;
  }
  
  return (
    <div className="font-poppins [&_button]:font-poppins min-h-screen bg-blog-white flex items-center justify-center p-4 text-blog-black">
      <div className="max-w-lg w-full">
        {/* Success Card */}
        <div className="bg-white dark:bg-fun-blue-600 rounded-3xl shadow-2xl overflow-hidden">
          {/* Header with Animation */}
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-8 text-center">
            <div className="relative inline-block">
              <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                <FontAwesomeIcon 
                  icon={faCheckCircle} 
                  className="w-16 h-16 text-6xl text-white"
                />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">
              <FormattedMessage
                id="success-payment-complete"
                description="Payment Complete heading"
                defaultMessage="Payment Complete!"
              />
            </h1>
            <p className="text-green-100 text-lg">
              <FormattedMessage
                id="success-thank-you"
                description="Thank you message"
                defaultMessage="Thank you for your purchase"
              />
            </p>
          </div>

          {/* Content */}
          <div className="p-8">
            {/* Success Message */}
            <div className="text-center mb-8">
              <p className="text-gray-600 dark:text-blog-white text-lg leading-relaxed">
                <FormattedMessage
                  id="success-order-confirmed"
                  description="Order confirmed message"
                  defaultMessage="Your order has been confirmed and is being processed. You will receive a confirmation email shortly."
                />
              </p>
            </div>

            {/* What was bought: order number, lines and total */}
            {receipt && (
              <div className="mb-8 rounded-xl border border-gray-200 p-4" data-testid="order-receipt">
                <div className="flex items-baseline justify-between gap-4 mb-3">
                  <span className="text-sm text-gray-600">
                    <FormattedMessage id="success-order-number-label" description="Success page: label before the order number" defaultMessage="Order number" />
                  </span>
                  <span className="font-semibold tracking-wide text-gray-900">
                    {receipt.number ?? (
                      <span className="text-sm font-normal text-gray-600">
                        <FormattedMessage id="success-order-number-pending" description="Success page: the order is still being saved, its number comes by email" defaultMessage="In your confirmation email" />
                      </span>
                    )}
                  </span>
                </div>
                <ul className="divide-y divide-gray-100 text-sm text-gray-800">
                  {receipt.lines.map((line, index) => (
                    <li key={index} className="flex justify-between gap-4 py-2">
                      <span className="min-w-0 break-words">
                        {line.quantity > 1 ? `${line.quantity} × ` : ""}{line.name}
                      </span>
                      <span className="shrink-0 tabular-nums">{euro(line.amount)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex justify-between gap-4 border-t border-gray-200 pt-3 font-semibold text-gray-900">
                  <span>
                    {receipt.method === "paypal" ? (
                      <FormattedMessage id="success-total-paypal" description="Success page: total paid with PayPal" defaultMessage="Total paid with PayPal" />
                    ) : (
                      <FormattedMessage id="success-total-card" description="Success page: total paid by card" defaultMessage="Total paid by card" />
                    )}
                  </span>
                  <span className="tabular-nums">{euro(receipt.total)}</span>
                </div>
              </div>
            )}

            {/* Anonymous User Conversion Prompt */}
            {isAnonymous && showConvertPrompt && (
              <div className="mb-8">
                <ConvertAnonymousUser 
                  onSuccess={() => setShowConvertPrompt(false)}
                  onCancel={() => setShowConvertPrompt(false)}
                  className="border border-hit-pink-200 dark:border-fun-blue-500"
                />
              </div>
            )}

            {/* Download notice: links are sent by email, never shown here */}
            {hasDownload && (
              <div className="bg-blue-50 rounded-xl p-4 mb-4 flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <FontAwesomeIcon icon={faDownload} className="w-6 h-6 text-blue-600" />
                </div>
                <p className="text-sm text-blue-700">
                  <FormattedMessage
                    id="success-download-email-notice"
                    description="Success page: the download link for a digital product is sent by email"
                    defaultMessage="Your download link is on its way to your email. It works 5 times and doesn't expire. Signed in? You'll also find it under My orders."
                  />
                </p>
              </div>
            )}

            {/* Email Notice */}
            <div className="bg-blue-50 dark:bg-fun-blue-700 rounded-xl p-4 mb-8 flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 dark:bg-fun-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                <FontAwesomeIcon icon={faEnvelope} className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                <FormattedMessage
                  id="success-email-notice"
                  description="Email confirmation notice"
                  defaultMessage="A confirmation email with your order details has been sent to your email address."
                />
              </p>
            </div>

            {/* Action Buttons */}
            <div className="space-y-4">
              <Link href="/products" className="block">
                <button className="w-full bg-gradient-to-r from-hit-pink-500 to-hit-pink-600 hover:from-hit-pink-600 hover:to-hit-pink-700 text-white font-bold py-4 px-6 rounded-xl transition-all duration-300 hover:shadow-lg hover:scale-105 focus:outline-none focus:ring-2 focus:ring-hit-pink-400 focus:ring-offset-2">
                  <div className="flex items-center justify-center gap-3">
                    <FontAwesomeIcon icon={faShoppingBag} className="w-5 h-5" />
                    <FormattedMessage
                      id="success-continue-shopping"
                      description="Continue shopping button"
                      defaultMessage="Continue Shopping"
                    />
                  </div>
                </button>
              </Link>

              <Link href="/" className="block">
                <button className="w-full bg-gray-100 dark:bg-fun-blue-700 hover:bg-gray-200 dark:hover:bg-fun-blue-800 text-gray-700 dark:text-white font-semibold py-4 px-6 rounded-xl transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-2">
                  <div className="flex items-center justify-center gap-3">
                    <FontAwesomeIcon icon={faHome} className="w-5 h-5" />
                    <FormattedMessage
                      id="success-go-home"
                      description="Go home button"
                      defaultMessage="Go to Homepage"
                    />
                  </div>
                </button>
              </Link>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 dark:bg-fun-blue-700 px-8 py-4 text-center border-t border-gray-100 dark:border-fun-blue-600">
            <p className="text-sm text-gray-500 dark:text-blog-white">
              <FormattedMessage
                id="success-questions"
                description="Questions contact message"
                defaultMessage="Questions? Contact us at contact@swapnilsrivastava.eu"
              />
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Shown while loading, when the payment was not completed, or when there is no payment to show */
function NoPayment({ state }: { state: PageState }) {
  const notPaid = state === "not_paid";
  return (
    <div className="font-poppins [&_button]:font-poppins min-h-screen bg-blog-white flex items-center justify-center p-4 text-blog-black">
      <div className="max-w-lg w-full bg-white rounded-3xl shadow-2xl overflow-hidden text-center" data-testid={`success-${state}`}>
        {state === "loading" ? (
          <p className="p-10 text-gray-600" role="status">
            <FormattedMessage id="success-checking-payment" description="Success page: loading the order after payment" defaultMessage="Checking your payment…" />
          </p>
        ) : (
          <div className="p-8">
            <FontAwesomeIcon
              icon={notPaid ? faCircleXmark : faCircleQuestion}
              className={`w-14 h-14 text-5xl mb-4 ${notPaid ? "text-red-500" : "text-gray-400"}`}
            />
            <h1 className="text-2xl font-bold text-gray-900 mb-3">
              {notPaid ? (
                <FormattedMessage id="success-not-paid-heading" description="Success page: the payment was not completed" defaultMessage="Payment not completed" />
              ) : (
                <FormattedMessage id="success-missing-heading" description="Success page opened without a payment" defaultMessage="No payment to show" />
              )}
            </h1>
            <p className="text-gray-600 mb-8 leading-relaxed">
              {notPaid ? (
                <FormattedMessage id="success-not-paid-text" description="Success page: what to do when the payment was not completed" defaultMessage="You have not been charged. You can go back to your cart and try again." />
              ) : (
                <FormattedMessage id="success-missing-text" description="Success page: what to do when there is no payment to show" defaultMessage="This page shows your order right after you pay. If you just paid, your confirmation email has the details, and signed-in customers can see it under My orders." />
              )}
            </p>
            <div className="space-y-3">
              <Link href={notPaid ? "/cart" : "/orders"} className="block">
                <button className="w-full bg-gradient-to-r from-hit-pink-500 to-hit-pink-600 text-white font-bold py-3 px-6 rounded-xl focus:outline-none focus:ring-2 focus:ring-hit-pink-400 focus:ring-offset-2">
                  {notPaid ? (
                    <FormattedMessage id="success-back-to-cart" description="Success page: button back to the cart" defaultMessage="Back to cart" />
                  ) : (
                    <FormattedMessage id="success-my-orders" description="Success page: button to My orders" defaultMessage="My orders" />
                  )}
                </button>
              </Link>
              <Link href="/products" className="block">
                <button className="w-full bg-gray-100 text-gray-700 font-semibold py-3 px-6 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-2">
                  <FormattedMessage id="success-continue-shopping" description="Continue shopping button" defaultMessage="Continue Shopping" />
                </button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Success;