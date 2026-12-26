import type { NextApiRequest, NextApiResponse } from "next";
import { supaServerClient } from "../../../supa-server-client";
import { rateLimited } from "../../../lib/server/rateLimit";
import { getAuthedRequest } from "../../../lib/server/supabase-user";

/** Everything stored about the signed-in user, as a JSON file (Art. 15 and 20 GDPR) */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method_not_allowed" });
  }
  if (await rateLimited(req, res, "account-export", 5, 600)) return;

  const authed = await getAuthedRequest(req);
  if (!authed) return res.status(401).json({ error: "signed_out" });
  if (!supaServerClient) return res.status(500).json({ error: "failed" });

  const { data, error } = await supaServerClient.rpc("export_user_data", { p_user: authed.user.id });
  if (error || !data) {
    console.error("account export failed", error?.code);
    return res.status(500).json({ error: "failed" });
  }
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="my-data.json"');
  return res.status(200).send(JSON.stringify({ exported_at: new Date().toISOString(), ...(data as object) }, null, 2));
}
