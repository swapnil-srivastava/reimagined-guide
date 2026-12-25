import { FormattedMessage } from "react-intl";
import { TEST_SHOP, VAT_MODE, vatInside } from "../lib/shopMode";

/**
 * The line under a price: whether VAT is in it and whether delivery comes on
 * top. Pass `total` in a cart or checkout summary to show the VAT amount.
 */
export default function PriceNote({
  delivery = false,
  total,
  className = "text-sm text-[var(--text-muted)]",
}: {
  delivery?: boolean;
  total?: number;
  className?: string;
}) {
  return (
    <p className={`font-poppins ${className}`}>
      {VAT_MODE === "included" ? (
        total === undefined ? (
          <FormattedMessage id="price-note-vat-included" description="Under a price: VAT is part of it" defaultMessage="Incl. 19% VAT" />
        ) : (
          <FormattedMessage
            id="price-note-vat-included-amount"
            description="Under a cart total: how much of it is VAT"
            defaultMessage="Includes € {amount} VAT (19%)"
            values={{ amount: vatInside(total).toFixed(2) }}
          />
        )
      ) : TEST_SHOP ? (
        <FormattedMessage id="price-note-final" description="Under a price in the test shop: nothing is added later" defaultMessage="Final price, no tax added" />
      ) : (
        <FormattedMessage id="price-note-no-vat" description="Under a price: small business that charges no VAT (German § 19 UStG)" defaultMessage="Final price, no VAT charged (§ 19 UStG)" />
      )}
      {delivery && (
        <>
          {" · "}
          <FormattedMessage id="price-note-delivery" description="Under a product price: delivery is charged on top" defaultMessage="plus delivery" />
        </>
      )}
    </p>
  );
}
