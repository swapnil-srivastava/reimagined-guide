import type { NextApiRequest, NextApiResponse } from "next";
import { supaServerClient } from "../../../supa-server-client";
import { rateLimited } from "../../../lib/server/rateLimit";
import { getAuthedRequest } from "../../../lib/server/supabase-user";

/**
 * Deletes the signed-in user's account and data in one database transaction.
 * Orders stay for the accounting records, without the link to the account.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method_not_allowed" });
  }
  if (await rateLimited(req, res, "account-delete", 5, 600)) return;

  const authed = await getAuthedRequest(req);
  if (!authed) return res.status(401).json({ error: "signed_out" });
  if (req.body?.confirm !== true) return res.status(400).json({ error: "not_confirmed" });
  if (!supaServerClient) return res.status(500).json({ error: "failed" });

  const { data, error } = await supaServerClient.rpc("delete_user_account", { p_user: authed.user.id });
  const result = data as { status: string; audio?: string[] } | null;
  if (error || !result) {
    console.error("account deletion failed", error?.code);
    return res.status(500).json({ error: "failed" });
  }
  // Admin accounts and patient records are handled by hand
  if (result.status === "admin" || result.status === "patient") return res.status(409).json({ error: result.status });

  if (result.audio?.length) {
    // The account is gone either way; a file left behind is only logged
    const { error: fileError } = await supaServerClient.storage.from("audio").remove(result.audio);
    if (fileError) console.error("account deletion: audio files not removed", fileError.message);
  }
  return res.status(200).json({ status: "deleted" });
}
