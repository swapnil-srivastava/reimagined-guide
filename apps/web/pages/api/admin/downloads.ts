import type { NextApiRequest, NextApiResponse } from "next";
import { getAuthedRequest } from "../../../lib/server/supabase-user";
import { grantOrderDownloads, resendDownloads, setGrantRevoked } from "../../../lib/server/downloads";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Download links on /admin/orders/[id]: POST { action, ... }
//   turn_off / turn_on { grantId }      one product's download
//   resend { grantIds, email? }         new links (old ones stop), optionally to a corrected email
//   send_missing { orderId }            make and email links a failed webhook didn't
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method" });
  }
  const authed = await getAuthedRequest(req);
  if (!authed) return res.status(401).json({ error: "auth" });
  const { data: isAdmin } = await authed.client.rpc("is_admin");
  if (!isAdmin) return res.status(403).json({ error: "auth" });

  const { action, grantId, grantIds, email, orderId } = req.body ?? {};
  try {
    if (action === "turn_off" || action === "turn_on") {
      if (typeof grantId !== "string") return res.status(400).json({ error: "bad_grant" });
      await setGrantRevoked(grantId, action === "turn_off");
      return res.status(200).json({ ok: true });
    }
    if (action === "resend") {
      if (!Array.isArray(grantIds) || grantIds.length === 0 || grantIds.some((id) => typeof id !== "string")) {
        return res.status(400).json({ error: "bad_grant" });
      }
      if (email != null && (typeof email !== "string" || !EMAIL.test(email.trim()))) {
        return res.status(400).json({ error: "bad_email" });
      }
      const emailed = await resendDownloads(grantIds, email);
      return res.status(200).json({ ok: true, emailed });
    }
    if (action === "send_missing") {
      if (typeof orderId !== "string") return res.status(400).json({ error: "bad_order" });
      const { data: order } = await authed.client.from("orders").select("user_id, metadata").eq("id", orderId).maybeSingle();
      if (!order) return res.status(404).json({ error: "not_found" });
      const buyerEmail = typeof order.metadata?.customer_email === "string" ? order.metadata.customer_email : null;
      const result = await grantOrderDownloads(orderId, { email: buyerEmail, userId: order.user_id });
      return res.status(200).json({ ok: true, ...result });
    }
    return res.status(400).json({ error: "bad_action" });
  } catch (error) {
    console.error("admin downloads failed", error);
    return res.status(500).json({ error: "server" });
  }
}
