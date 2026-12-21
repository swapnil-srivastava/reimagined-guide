import React, { useCallback, useEffect, useState } from "react";
import { defineMessages, useIntl } from "react-intl";

import { supaClient } from "../../supa-client";
import { Button, Notice, Panel, Pill } from "../booking/admin/ui";
import { quoteLineRefund, type RefundLine } from "../../lib/lineRefund";

// Refund one product of an order (Swapnil, 2026-12-20). The amount shown is the
// line's share of what was paid (tax and any discount included, delivery not);
// the server works it out again and refunds through Stripe or PayPal.

const m = defineMessages({
  title: { id: "admin-order-line-refunds", description: "Admin order: heading of the refund-by-product section", defaultMessage: "Refund a product" },
  hint: { id: "admin-order-line-refunds-hint", description: "Admin order: what a product refund does", defaultMessage: "Gives back this product's share of the payment, tax included and delivery not. A shipped product goes back into stock and a download is switched off." },
  refund: { id: "admin-order-line-refund", description: "Admin order: refund one product button", defaultMessage: "Refund {amount}" },
  confirm: { id: "admin-order-line-refund-confirm", description: "Admin order: confirm a product refund", defaultMessage: "Yes, refund {amount} to the {provider, select, paypal {PayPal account} other {card}}" },
  cancel: { id: "admin-order-line-refund-cancel", description: "Admin order: don't refund after all", defaultMessage: "Cancel" },
  refunded: { id: "admin-order-line-refunded", description: "Admin order: product already refunded", defaultMessage: "Refunded {amount}" },
  done: { id: "admin-order-line-refund-done", description: "Admin order: product refund worked", defaultMessage: "Refunded {amount}. The order shows as Partly refunded once Stripe or PayPal confirms it, usually within a minute." },
  failed: { id: "admin-order-line-refund-failed", description: "Admin order: product refund failed", defaultMessage: "{error, select, provider_failed {Stripe or PayPal refused the refund. Nothing was refunded; try again or check their dashboard.} already_refunded {This product was already refunded.} nothing_left {Nothing is left to refund on this order.} order_closed {This order is refunded or disputed, so it can't be refunded by product.} other {That didn't work. Try again.}}" },
});

interface LineRow extends RefundLine {
  refund_ref?: string | null;
}

interface OrderInfo {
  status: string;
  total: number;
  payment_method: string | null;
  metadata: Record<string, unknown> | null;
}

const CLOSED = new Set(["refunded", "disputed", "dispute_lost"]);

export default function OrderLineRefunds({ orderId, onRefunded }: { orderId: string; onRefunded?: () => void }) {
  const intl = useIntl();
  const [order, setOrder] = useState<OrderInfo | null>(null);
  const [lines, setLines] = useState<LineRow[]>([]);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const load = useCallback(async () => {
    const { data } = await supaClient
      .from("orders")
      .select("status, total, payment_method, metadata, order_items(id, name, quantity, price, product_id, refunded_at, refunded_amount, refund_ref)")
      .eq("id", orderId)
      .maybeSingle();
    if (!data) return;
    const { order_items, ...info } = data as unknown as OrderInfo & { order_items: LineRow[] };
    setOrder(info);
    setLines(order_items ?? []);
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  const money = (amount: number) => intl.formatNumber(amount, { style: "currency", currency: "EUR" });

  const refund = async (lineId: string) => {
    setBusy(true);
    setNotice(null);
    const { data: session } = await supaClient.auth.getSession();
    const res = await fetch("/api/admin/refund-line", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.session?.access_token ?? ""}` },
      body: JSON.stringify({ orderItemId: lineId }),
    });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    setConfirming(null);
    if (res.ok) {
      setNotice({ tone: "success", text: intl.formatMessage(m.done, { amount: money(Number(body.amount)) }) });
      onRefunded?.();
    } else {
      setNotice({ tone: "danger", text: intl.formatMessage(m.failed, { error: String(body.error ?? "other") }) });
    }
    await load();
  };

  const products = lines.filter((l) => l.product_id);
  const provider = order?.payment_method;
  // Only paid card or PayPal orders with products can be refunded here
  if (!order || products.length === 0 || (provider !== "stripe" && provider !== "paypal")) return null;

  const closed = CLOSED.has(order.status);
  const alreadyRefunded = Number(order.metadata?.amount_refunded ?? 0) || 0;

  return (
    <Panel title={intl.formatMessage(m.title)}>
      <p className="text-sm text-[var(--text-muted)] mb-3">{intl.formatMessage(m.hint)}</p>
      <ul className="flex flex-col gap-3">
        {products.map((line) => {
          const quote = quoteLineRefund(lines, line.id, Number(order.total), alreadyRefunded);
          return (
            <li key={line.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] p-3">
              <p className="font-semibold break-words min-w-0">
                {line.name ?? "—"}
                {line.quantity > 1 ? ` × ${line.quantity}` : ""}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {line.refunded_at ? (
                  <Pill tone="muted">{intl.formatMessage(m.refunded, { amount: money(Number(line.refunded_amount ?? 0)) })}</Pill>
                ) : confirming === line.id ? (
                  <>
                    <Button variant="danger" disabled={busy} onClick={() => refund(line.id)}>
                      {intl.formatMessage(m.confirm, { amount: money(quote.amount), provider })}
                    </Button>
                    <Button disabled={busy} onClick={() => setConfirming(null)}>
                      {intl.formatMessage(m.cancel)}
                    </Button>
                  </>
                ) : (
                  <Button disabled={busy || closed || !!quote.blocked} onClick={() => setConfirming(line.id)}>
                    {intl.formatMessage(m.refund, { amount: money(quote.amount) })}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {notice && (
        <div className="mt-3">
          <Notice tone={notice.tone}>{notice.text}</Notice>
        </div>
      )}
    </Panel>
  );
}
