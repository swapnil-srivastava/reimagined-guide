import { useRef } from "react";
import { useRouter } from "next/router";
import { FormattedMessage, useIntl } from "react-intl";
import { guaranteeNotice, NOTICE_SIZE } from "../lib/legal/guarantee";

/** "Your legal guarantee rights": opens the official EU notice. For goods, not for downloads or services. */
export default function GuaranteeNotice({ className = "" }: { className?: string }) {
  const intl = useIntl();
  const { locale } = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const notice = guaranteeNotice(locale);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className={`font-poppins min-h-[40px] text-left text-sm underline underline-offset-2 hover:no-underline ${className}`}
      >
        <FormattedMessage id="guarantee-open" description="Button near a product price and at checkout: opens the EU notice on the legal guarantee" defaultMessage="Your legal guarantee rights" />
      </button>
      <dialog
        ref={dialog}
        aria-label={intl.formatMessage({ id: "guarantee-open", description: "Button near a product price and at checkout: opens the EU notice on the legal guarantee", defaultMessage: "Your legal guarantee rights" })}
        // A click on the backdrop lands on the dialog itself
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="font-poppins m-auto w-[calc(100vw-1rem)] max-w-[720px] max-h-[92vh] overflow-hidden rounded-xl bg-white p-0 text-[#0a0a0a] backdrop:bg-black/60"
      >
        <div className="flex max-h-[92vh] flex-col">
          <div className="flex flex-wrap items-center justify-between gap-x-4 px-4 py-2">
            <a href={notice.href} target="_blank" rel="noopener noreferrer" className="flex min-h-[40px] items-center text-sm underline underline-offset-2">
              {notice.href.replace("https://", "")}
            </a>
            <button type="button" onClick={() => dialog.current?.close()} className="min-h-[40px] rounded-lg border border-gray-400 px-4 text-sm">
              <FormattedMessage id="guarantee-close" description="Closes the EU guarantee notice" defaultMessage="Close" />
            </button>
          </div>
          {/* Kept at a readable size: on a phone it scrolls sideways instead of shrinking */}
          <div className="overflow-auto" tabIndex={0}>
            {/* eslint-disable-next-line @next/next/no-img-element -- the official file must not be converted */}
            <img
              src={notice.image}
              lang={notice.lang}
              {...NOTICE_SIZE}
              loading="lazy"
              alt={intl.formatMessage({
                id: "guarantee-alt",
                description: "Text version of the EU notice on the legal guarantee, for screen readers",
                defaultMessage:
                  "EU notice on the legal guarantee: goods sold in the European Union have a legal guarantee of at least two years. If goods do not match the description or do not work as intended, the seller must offer free repair or replacement, or in some cases a price reduction or full refund. Contact the seller as soon as possible and show proof of purchase.",
              })}
              className="h-auto w-full min-w-[600px] max-w-none"
            />
          </div>
        </div>
      </dialog>
    </>
  );
}
