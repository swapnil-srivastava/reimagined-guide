import type { NextApiRequest, NextApiResponse } from "next";
import { grantIdForToken, countDownload } from "../../lib/server/downloads";
import { rateLimited } from "../../lib/server/rateLimit";

// The Download button on /download/[token]: POST { token }. Only this POST
// counts a download, so mail scanners that open the emailed link use none.
// Answers { url } (a 60-second link to the newest file) or { error }.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method" });
  }
  if (await rateLimited(req, res, "download", 20)) return;

  const token = typeof req.body?.token === "string" ? req.body.token : "";
  try {
    const grantId = await grantIdForToken(token);
    if (!grantId) return res.status(404).json({ error: "not_found" });
    const outcome = await countDownload(grantId);
    if (!outcome.ok) return res.status(outcome.reason === "not_found" ? 404 : 409).json({ error: outcome.reason });
    return res.status(200).json({ url: outcome.url, downloadsLeft: outcome.downloadsLeft });
  } catch (error) {
    console.error("download failed", error);
    return res.status(500).json({ error: "server" });
  }
}
