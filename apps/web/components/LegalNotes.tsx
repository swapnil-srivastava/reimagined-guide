import Link from "next/link";
import { ReactNode } from "react";
import { FormattedMessage } from "react-intl";

// Short legal texts for forms and buy buttons. They take the text colour of the
// place they are put in, so they fit the white cards and the themed ones.

const link = (href: string) =>
  function LegalLink(chunks: ReactNode) {
    // A new tab, so a half-filled form or a cart is not lost
    return (
      <Link href={href} target="_blank" prefetch={false} className="underline underline-offset-2 hover:no-underline">
        {chunks}
      </Link>
    );
  };

/** For forms that need the data to do what was asked: information, no consent */
export function PrivacyNote({ className = "" }: { className?: string }) {
  return (
    <p className={`font-poppins text-xs ${className}`}>
      <FormattedMessage
        id="legal-privacy-note"
        description="Under a form: where to read how the data is used"
        defaultMessage="How we use your data is explained in the <link>privacy policy</link>."
        values={{ link: link("/privacy-policy") }}
      />
    </p>
  );
}

/** Above every button that starts a paid order, so it is seen before ordering */
export function OrderTerms({ className = "" }: { className?: string }) {
  return (
    <p className={`font-poppins text-xs ${className}`}>
      <FormattedMessage
        id="legal-order-terms"
        description="Next to a buy button: the terms that apply"
        defaultMessage="Our <terms>terms and conditions</terms> apply. Please also read about your <withdrawal>right of withdrawal</withdrawal>, <refunds>refunds and cancellation</refunds> and our <privacy>privacy policy</privacy>."
        values={{
          terms: link("/terms"),
          withdrawal: link("/withdrawal"),
          refunds: link("/refunds"),
          privacy: link("/privacy-policy"),
        }}
      />
    </p>
  );
}

/** A consent box: always starts unticked, and the form can't be sent without it */
export function ConsentCheck({
  checked,
  onChange,
  children,
  className = "",
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 font-poppins text-sm ${className}`}>
      <input
        type="checkbox"
        required
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]"
      />
      <span>{children}</span>
    </label>
  );
}

export const privacyLink = link("/privacy-policy");
