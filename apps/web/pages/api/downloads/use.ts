import type { NextApiRequest, NextApiResponse } from "next";
import { getAuthedRequest } from "../../../lib/server/supabase-user";
import { countDownload, userOwnsGrant } from "../../../lib/server/downloads";
import { rateLimited } from "../../../lib/server/rateLimit";

// A Download button in My orders: POST { grantId }. Counts one download,
// like the emailed link, and answers { url } or { error }.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method" });
  }
  if (await rateLimited(req, res, "download", 20)) return;
  const authed = await getAuthedRequest(req);
  if (!authed) return res.status(401).json({ error: "auth" });
  const { user } = authed;
  const grantId = typeof req.body?.grantId === "string" ? req.body.grantId : "";
  const verifiedEmail = user.email && user.email_confirmed_at ? user.email : null;
  try {
    if (!grantId || !(await userOwnsGrant(grantId, user.id, verifiedEmail))) {
      return res.status(404).json({ error: "not_found" });
    }
    const outcome = await countDownload(grantId);
    if (!outcome.ok) return res.status(409).json({ error: outcome.reason });
    return res.status(200).json({ url: outcome.url, downloadsLeft: outcome.downloadsLeft });
  } catch (error) {
    console.error("download failed", error);
    return res.status(500).json({ error: "server" });
  }
}
