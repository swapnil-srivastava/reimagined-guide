import React, { useCallback, useEffect, useId, useState } from "react";
import { defineMessages, useIntl } from "react-intl";

import { supaClient } from "../../supa-client";
import { Button, Notice, Panel, Pill, inputClass } from "../booking/admin/ui";
import { downloadsLeft, grantState } from "../../lib/product/digital";

// Download links on /admin/orders/[id] (Figma A6): each digital product's
// link, how often it was used, and actions to turn one off (e.g. after a
// partial refund), send new links, or send them to a corrected email.

const m = defineMessages({
  title: { id: "admin-order-downloads", description: "Admin order: heading of the downloads section", defaultMessage: "Downloads" },
  used: { id: "admin-order-download-used", description: "Admin order: downloads used of the limit", defaultMessage: "{used} of {max} downloads used" },
  sentTo: { id: "admin-order-download-sent", description: "Admin order: where the link was emailed", defaultMessage: "Emailed to {email}" },
  notSent: { id: "admin-order-download-not-sent", description: "Admin order: the link email didn't go out", defaultMessage: "Email NOT sent to {email}" },
  live: { id: "admin-order-download-live", description: "Admin order: link works", defaultMessage: "Live" },
  usedUp: { id: "admin-order-download-used-up", description: "Admin order: all downloads used", defaultMessage: "Used up" },
  revoked: { id: "admin-order-download-revoked", description: "Admin order: link switched off", defaultMessage: "Off ({reason, select, refund {refund} dispute {dispute} other {by you}})" },
  turnOff: { id: "admin-order-download-turn-off", description: "Admin order: switch one download off", defaultMessage: "Turn off" },
  turnOn: { id: "admin-order-download-turn-on", description: "Admin order: switch one download back on", defaultMessage: "Turn on" },
  resend: { id: "admin-order-download-resend", description: "Admin order: send new links", defaultMessage: "Resend links" },
  resendHint: { id: "admin-order-download-resend-hint", description: "Admin order: what resending does", defaultMessage: "Sends new links; the old ones stop working. Leave the email empty to use the one above." },
  email: { id: "admin-order-download-email", description: "Admin order: corrected email field label", defaultMessage: "Send to a different email" },
  none: { id: "admin-order-download-none", description: "Admin order: digital order without links", defaultMessage: "This order has downloads but no links were made (the payment step failed to make them)." },
  sendMissing: { id: "admin-order-download-send-missing", description: "Admin order: make and send missing links", defaultMessage: "Make and send links" },
  done: { id: "admin-order-download-done", description: "Admin order: action worked", defaultMessage: "Done." },
  emailFailed: { id: "admin-order-download-email-failed", description: "Admin order: resend email failed", defaultMessage: "The links were renewed but the email didn't send. Try again." },
  failed: { id: "admin-order-download-failed", description: "Admin order: action failed", defaultMessage: "That didn't work. Try again." },
});

interface Grant {
  id: string;
  product_id: string;
  email: string;
  downloads_used: number;
  max_downloads: number;
  email_sent_at: string | null;
  revoked_at: string | null;
  revoked_reason: string | null;
  order_items: { name: string | null } | null;
}

async function post(body: Record<string, unknown>) {
  const { data } = await supaClient.auth.getSession();
  const res = await fetch("/api/admin/downloads", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
    body: JSON.stringify(body),
  });
  return { ok: res.ok, body: await res.json().catch(() => ({})) };
}

export default function OrderDownloads({ orderId, hasDigital }: { orderId: string; hasDigital: boolean }) {
  const intl = useIntl();
  const emailId = useId();
  const [grants, setGrants] = useState<Grant[] | null>(null);
  // The order's own items, not only the webhook's has_digital flag: an order
  // saved by older code or a failed webhook has a download but no flag
  const [itemsHaveDigital, setItemsHaveDigital] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const load = useCallback(async () => {
    const { data } = await supaClient
      .from("download_grants")
      .select("id, product_id, email, downloads_used, max_downloads, email_sent_at, revoked_at, revoked_reason, order_items(name)")
      .eq("order_id", orderId)
      .order("created_at");
    setGrants((data ?? []) as unknown as Grant[]);
    const { data: digitalItems } = await supaClient
      .from("order_items")
      .select("id, products!inner(kind)")
      .eq("order_id", orderId)
      .eq("products.kind", "digital")
      .limit(1);
    setItemsHaveDigital((digitalItems ?? []).length > 0);
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (body: Record<string, unknown>) => {
    setBusy(true);
    setNotice(null);
    const { ok, body: result } = await post(body);
    setBusy(false);
    if (!ok) setNotice({ tone: "danger", text: intl.formatMessage(m.failed) });
    else if (result.emailed === false && body.action === "resend") setNotice({ tone: "danger", text: intl.formatMessage(m.emailFailed) });
    else setNotice({ tone: "success", text: intl.formatMessage(m.done) });
    await load();
  };

  if (!grants || (grants.length === 0 && !hasDigital && !itemsHaveDigital)) return null;

  return (
    <Panel title={intl.formatMessage(m.title)}>
      {grants.length === 0 ? (
        <div className="flex flex-col gap-3">
          <Notice tone="warning">{intl.formatMessage(m.none)}</Notice>
          <div>
            <Button variant="primary" disabled={busy} onClick={() => act({ action: "send_missing", orderId })}>
              {intl.formatMessage(m.sendMissing)}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <ul className="flex flex-col gap-3">
            {grants.map((grant) => {
              const state = grantState(grant);
              return (
                <li key={grant.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] p-3">
                  <div className="min-w-0">
                    <p className="font-semibold break-words">{grant.order_items?.name ?? "—"}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {intl.formatMessage(m.used, { used: grant.downloads_used, max: grant.max_downloads })} ·{" "}
                      {intl.formatMessage(grant.email_sent_at ? m.sentTo : m.notSent, { email: grant.email })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {state === "live" && <Pill tone="success">{intl.formatMessage(m.live)}</Pill>}
                    {state === "used_up" && <Pill tone="muted">{intl.formatMessage(m.usedUp)}</Pill>}
                    {state === "revoked" && <Pill tone="danger">{intl.formatMessage(m.revoked, { reason: grant.revoked_reason ?? "admin" })}</Pill>}
                    <Button disabled={busy} onClick={() => act({ action: state === "revoked" ? "turn_on" : "turn_off", grantId: grant.id })}>
                      {intl.formatMessage(state === "revoked" ? m.turnOn : m.turnOff)}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1 min-w-[16rem] flex-1">
              <label htmlFor={emailId} className="text-sm font-semibold">
                {intl.formatMessage(m.email)}
              </label>
              <input id={emailId} type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} autoComplete="off" />
            </div>
            <Button
              variant="primary"
              disabled={busy || grants.every((g) => g.revoked_at || downloadsLeft(g) === 0)}
              onClick={() =>
                act({
                  action: "resend",
                  grantIds: grants.filter((g) => !g.revoked_at).map((g) => g.id),
                  email: email.trim() || undefined,
                })
              }
            >
              {intl.formatMessage(m.resend)}
            </Button>
          </div>
          <p className="text-xs text-[var(--text-muted)]">{intl.formatMessage(m.resendHint)}</p>
        </div>
      )}
      {notice && (
        <div className="mt-3">
          <Notice tone={notice.tone}>{notice.text}</Notice>
        </div>
      )}
    </Panel>
  );
}
