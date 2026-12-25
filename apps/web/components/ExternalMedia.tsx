import { ReactNode, useState } from "react";
import { FormattedMessage } from "react-intl";
import { saveConsent, useConsent } from "../lib/consent";

interface ExternalMediaProps {
  /** Company the content comes from, e.g. "Giphy" */
  provider: string;
  /** Size and shape of the box; the loaded content fills it */
  className?: string;
  children: ReactNode;
}

/**
 * Holds back content from another company until the visitor asks for it, here
 * or for the whole site ("External media" in the privacy settings). Until then
 * nothing in `children` is rendered, so nothing is requested.
 */
const ExternalMedia = ({ provider, className = "", children }: ExternalMediaProps) => {
  const consent = useConsent();
  const [allowed, setAllowed] = useState(false);

  if (allowed || consent?.media) return <div className={className}>{children}</div>;

  return (
    <div
      className={`${className} flex flex-col items-center justify-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4 text-center font-poppins text-sm text-[var(--text-primary)]`}
    >
      <p className="max-w-xs">
        <FormattedMessage
          id="external-media-notice"
          description="Shown in place of content from another company until the visitor loads it"
          defaultMessage="This content comes from {provider}. Loading it sends your IP address to {provider}."
          values={{ provider }}
        />
      </p>
      <button
        type="button"
        onClick={() => setAllowed(true)}
        className="min-h-[40px] rounded-lg bg-[var(--color-primary)] px-4 py-2 text-[var(--text-on-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2"
      >
        <FormattedMessage
          id="external-media-load"
          description="Button that loads content from another company"
          defaultMessage="Load from {provider}"
          values={{ provider }}
        />
      </button>
      <button
        type="button"
        onClick={() => saveConsent({ media: true })}
        className="min-h-[40px] rounded px-2 underline underline-offset-2 hover:no-underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
      >
        <FormattedMessage
          id="external-media-always"
          description="Button that allows content from other companies on the whole site"
          defaultMessage="Always allow external media"
        />
      </button>
    </div>
  );
};

export default ExternalMedia;
