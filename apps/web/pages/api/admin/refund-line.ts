import type { NextApiRequest, NextApiResponse } from "next";
import { getAuthedRequest } from "../../../lib/server/supabase-user";
import { refundOrderLine } from "../../../lib/server/lineRefunds";

// Refund one product of an order: POST { orderItemId }. Admins only.
// The amount is worked out on the server (lib/lineRefund.ts), never sent in.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method" });
  }
  const authed = await getAuthedRequest(req);
  if (!authed) return res.status(401).json({ error: "auth" });
  const { data: isAdmin } = await authed.client.rpc("is_admin");
  if (!isAdmin) return res.status(403).json({ error: "auth" });

  const { orderItemId } = req.body ?? {};
  if (typeof orderItemId !== "string" || !/^[0-9a-f-]{36}$/i.test(orderItemId)) {
    return res.status(400).json({ error: "bad_item" });
  }
  try {
    const outcome = await refundOrderLine(orderItemId);
    if (!outcome.ok) {
      const status = outcome.error === "not_found" ? 404 : outcome.error === "provider_failed" ? 502 : 409;
      return res.status(status).json({ error: outcome.error });
    }
    return res.status(200).json(outcome);
  } catch (error) {
    console.error("Line refund failed", error);
    return res.status(500).json({ error: "server" });
  }
}
