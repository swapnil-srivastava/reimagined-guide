import React, { useEffect, useState } from "react";
import { FormattedMessage } from "react-intl";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFileArrowDown } from "@fortawesome/free-solid-svg-icons";

import DownloadButton from "./DownloadButton";
import { supaClient } from "../supa-client";
import { formatFileSize } from "../lib/product/digital";

interface Grant {
  id: string;
  orderId: string;
  productName: string;
  fileFormat: string | null;
  fileSizeBytes: number | null;
  downloadsLeft: number;
  maxDownloads: number;
  revoked: boolean;
}

async function authHeaders(): Promise<Record<string, string>> {
  const { data } = await supaClient.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// "Your downloads" on My orders: every digital product the buyer bought,
// including guest orders under their verified email. Shows nothing when
// there are none, so buyers of physical products see no change.
export default function MyDownloads({ userId }: { userId: string }) {
  const [grants, setGrants] = useState<Grant[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/downloads/mine", { headers: await authHeaders() });
        const body = res.ok ? await res.json() : { grants: [] };
        if (!cancelled) setGrants(body.grants ?? []);
      } catch {
        if (!cancelled) setGrants([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (!grants || grants.length === 0) return null;

  const setLeft = (id: string, left: number) =>
    setGrants((all) => all?.map((g) => (g.id === id ? { ...g, downloadsLeft: left } : g)) ?? null);

  return (
    <section aria-labelledby="my-downloads-title" className="mb-8">
      <h2 id="my-downloads-title" className="text-lg mb-3 flex items-center gap-2">
        <FontAwesomeIcon icon={faFileArrowDown} className="w-4 h-4" aria-hidden="true" />
        <FormattedMessage id="orders-downloads-title" description="Heading above the buyer's downloads on My orders" defaultMessage="Your downloads" />
      </h2>
      <ul className="flex flex-col gap-3">
        {grants.map((grant) => (
          <li key={grant.id} className="rounded-2xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate">{grant.productName}</p>
              <p className="text-xs text-[var(--text-muted)]">
                {[grant.fileFormat, formatFileSize(grant.fileSizeBytes)].filter(Boolean).join(" · ")}
                {grant.fileFormat || grant.fileSizeBytes ? " · " : ""}
                {grant.revoked ? (
                  <FormattedMessage id="orders-download-revoked" description="A download that was switched off" defaultMessage="No longer available" />
                ) : (
                  <FormattedMessage
                    id="orders-download-left"
                    description="Downloads left for one product on My orders"
                    defaultMessage="{left, plural, =0 {no downloads left} one {# download left} other {# downloads left}}"
                    values={{ left: grant.downloadsLeft }}
                  />
                )}
              </p>
            </div>
            {!grant.revoked && (
              <DownloadButton
                request={async () =>
                  fetch("/api/downloads/use", {
                    method: "POST",
                    headers: { "Content-Type": "application/json", ...(await authHeaders()) },
                    body: JSON.stringify({ grantId: grant.id }),
                  })
                }
                downloadsLeft={grant.downloadsLeft}
                onCounted={(left) => setLeft(grant.id, left)}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
