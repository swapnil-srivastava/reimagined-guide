import React, { useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDownload } from "@fortawesome/free-solid-svg-icons";

type Reason = "used_up" | "revoked" | "no_file" | "not_found" | "server" | "rate_limited";

interface DownloadButtonProps {
  /** Posts to the API; answers { url, downloadsLeft } or { error } */
  request: () => Promise<Response>;
  downloadsLeft: number;
  disabled?: boolean;
  onCounted?: (downloadsLeft: number) => void;
}

const mainButton =
  "inline-flex items-center justify-center gap-2 font-poppins font-normal min-h-[48px] px-5 rounded-xl bg-[var(--accent-ink)] text-[color-mix(in_srgb,var(--bg-primary)_90%,black)] hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-primary)] focus-visible:ring-[var(--accent-ink)]";

// Counts one download, then starts it. Used on /download/[token] and My orders.
export default function DownloadButton({ request, downloadsLeft, disabled, onCounted }: DownloadButtonProps) {
  const intl = useIntl();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Reason | null>(null);

  const messages: Record<Reason, string> = {
    used_up: intl.formatMessage({ id: "download-error-used-up", description: "All downloads of a link are used", defaultMessage: "All downloads of this link are used. Reply to your order email if you need another." }),
    revoked: intl.formatMessage({ id: "download-error-revoked", description: "The download was switched off, e.g. after a refund", defaultMessage: "This download is no longer available." }),
    no_file: intl.formatMessage({ id: "download-error-no-file", description: "The file isn't uploaded yet", defaultMessage: "The file isn't ready yet. Please try again later; nothing was counted." }),
    not_found: intl.formatMessage({ id: "download-error-not-found", description: "Unknown download link", defaultMessage: "This download link isn't valid." }),
    rate_limited: intl.formatMessage({ id: "download-error-rate-limited", description: "Too many tries", defaultMessage: "Too many tries. Please wait a minute." }),
    server: intl.formatMessage({ id: "download-error-server", description: "Download failed for an unknown reason", defaultMessage: "Something went wrong. Please try again." }),
  };

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await request();
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.url) {
        onCounted?.(body.downloadsLeft ?? downloadsLeft - 1);
        window.location.assign(body.url);
      } else {
        setError((body.error as Reason) in messages ? (body.error as Reason) : "server");
      }
    } catch {
      setError("server");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={start} disabled={disabled || busy || downloadsLeft <= 0} aria-busy={busy} className={mainButton}>
        <FontAwesomeIcon icon={faDownload} className="w-4 h-4" aria-hidden="true" />
        <FormattedMessage id="download-button" description="Button that downloads a bought file" defaultMessage="Download" />
      </button>
      {error && (
        <p role="alert" className="text-sm text-[var(--text-primary)]">
          {messages[error]}
        </p>
      )}
    </div>
  );
}
