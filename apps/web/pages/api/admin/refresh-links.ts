import type { NextApiRequest, NextApiResponse } from "next";
import { getAuthedRequest } from "../../../lib/server/supabase-user";

// Rebuilds /links (in every language) now, so a download an admin just added
// or changed shows straight away instead of after the hourly refresh.
// POST, admins only. Called by the product forms after a save.
const PATHS = ["/links", "/de-DE/links", "/fr-FR/links", "/hi-IN/links"];

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method" });
  }
  const authed = await getAuthedRequest(req);
  if (!authed) return res.status(401).json({ error: "auth" });
  const { data: isAdmin } = await authed.client.rpc("is_admin");
  if (!isAdmin) return res.status(403).json({ error: "auth" });

  const failed: string[] = [];
  for (const path of PATHS) {
    try {
      await res.revalidate(path);
    } catch (error) {
      console.error(`refresh-links: ${path} not rebuilt`, error);
      failed.push(path);
    }
  }
  return res.status(failed.length ? 500 : 200).json({ failed });
}
