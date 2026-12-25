import { useRouter } from "next/router";
import { FormattedMessage } from "react-intl";
import { TEST_SHOP } from "../lib/shopMode";

/** Pages where something can be bought */
const SHOP_PAGES = ["/products", "/product-detail/[id]", "/favorites", "/cart", "/checkout", "/links", "/pricing"];

/** Says plainly that nothing is really sold yet. Gone once live Stripe keys are set. */
export default function TestShopNotice() {
  const { pathname } = useRouter();
  if (!TEST_SHOP || !SHOP_PAGES.includes(pathname)) return null;
  return (
    <aside className="font-poppins border-b border-[var(--border-subtle)] bg-[var(--surface-raised)] px-4 py-3 text-center text-sm text-[var(--text-primary)]">
      <span className="mr-2 inline-block rounded-full border border-[var(--status-warning)] px-2.5 py-0.5 text-xs">
        <FormattedMessage id="test-shop-badge" description="Label of the notice shown while the shop only takes test payments" defaultMessage="Test shop" />
      </span>
      <FormattedMessage
        id="test-shop-notice"
        description="Notice on shop pages while payments run in test mode"
        defaultMessage="We're still testing. Look around, but nothing is for sale yet: no real money is taken and nothing is shipped."
      />
    </aside>
  );
}
