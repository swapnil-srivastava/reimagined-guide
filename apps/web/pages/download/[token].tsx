import React, { useState } from "react";
import Head from "next/head";
import Link from "next/link";
import type { GetServerSideProps } from "next";
import { FormattedMessage } from "react-intl";

import DownloadButton from "../../components/DownloadButton";
import { formatFileSize } from "../../lib/product/digital";

// e.g. /download/<token> from the email after buying a digital product.
// Opening the page counts nothing (mail scanners open links); only pressing
// Download does. The token is never stored, only its hash.

interface DownloadPageProps {
  token: string;
  grant: {
    productName: string;
    fileFormat: string | null;
    fileSizeBytes: number | null;
    downloadsLeft: number;
    maxDownloads: number;
    revoked: boolean;
    hasFile: boolean;
  } | null;
}

export const getServerSideProps: GetServerSideProps<DownloadPageProps> = async ({ params, res }) => {
  // Imported here so the service-role client never reaches the browser bundle
  const { findGrantByToken } = await import("../../lib/server/downloads");
  const token = typeof params?.token === "string" ? params.token : "";
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  let grant: DownloadPageProps["grant"] = null;
  try {
    const found = await findGrantByToken(token);
    if (found) {
      const { id: _id, ...rest } = found;
      grant = rest;
    }
  } catch (error) {
    console.error("download page failed", error);
  }
  if (!grant) res.statusCode = 404;
  return { props: { token, grant } };
};

export default function DownloadPage({ token, grant }: DownloadPageProps) {
  const [left, setLeft] = useState(grant?.downloadsLeft ?? 0);

  return (
    <>
      <Head>
        <title>Download</title>
        <meta name="robots" content="noindex" />
        <meta name="referrer" content="no-referrer" />
      </Head>
      <div className="font-poppins min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] px-4 py-10">
        <div className="max-w-md mx-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6 flex flex-col gap-4">
          {!grant ? (
            <>
              <h1 className="text-xl">
                <FormattedMessage id="download-page-invalid-title" description="Heading for an unknown download link" defaultMessage="This link isn't valid" />
              </h1>
              <p className="text-[var(--text-muted)]">
                <FormattedMessage
                  id="download-page-invalid-body"
                  description="Explains an unknown download link"
                  defaultMessage="It may have been replaced by a newer link. Check your latest email, or reply to your order email for help."
                />
              </p>
            </>
          ) : (
            <>
              <p className="text-sm text-[var(--text-muted)]">
                <FormattedMessage id="download-page-kicker" description="Small text above the product name" defaultMessage="Your download" />
              </p>
              <h1 className="text-2xl leading-snug">{grant.productName}</h1>
              {(grant.fileFormat || grant.fileSizeBytes) && (
                <p className="text-sm text-[var(--text-muted)]">
                  {[grant.fileFormat, formatFileSize(grant.fileSizeBytes)].filter(Boolean).join(" · ")}
                </p>
              )}

              {grant.revoked ? (
                <p role="status" className="rounded-xl border border-[var(--status-danger)] p-3">
                  <FormattedMessage id="download-page-revoked" description="Download switched off, e.g. after a refund" defaultMessage="This download is no longer available, for example because the order was refunded." />
                </p>
              ) : (
                <>
                  <p>
                    <FormattedMessage
                      id="download-page-left"
                      description="How many downloads are left on this link"
                      defaultMessage="{left, plural, =0 {No downloads left} one {# download left} other {# downloads left}} of {max}"
                      values={{ left, max: grant.maxDownloads }}
                    />
                  </p>
                  <DownloadButton
                    request={() =>
                      fetch("/api/download", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ token }),
                      })
                    }
                    downloadsLeft={left}
                    onCounted={setLeft}
                  />
                </>
              )}

              <p className="text-xs text-[var(--text-muted)]">
                <FormattedMessage
                  id="download-page-account-hint"
                  description="Tells account holders where else to find downloads"
                  defaultMessage="Signed in with the same email? Your downloads are also under {link}."
                  values={{
                    link: (
                      <Link href="/orders" className="underline underline-offset-4 text-[color-mix(in_srgb,var(--accent-ink)_45%,var(--text-primary))]">
                        <FormattedMessage id="download-page-my-orders" description="Link text to My orders" defaultMessage="My orders" />
                      </Link>
                    ),
                  }}
                />
              </p>
            </>
          )}
        </div>
      </div>
    </>
  );
}
