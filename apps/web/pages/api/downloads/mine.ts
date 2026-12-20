import type { NextApiRequest, NextApiResponse } from "next";
import { getAuthedRequest } from "../../../lib/server/supabase-user";
import { grantsForUser } from "../../../lib/server/downloads";

// My orders: the signed-in buyer's downloads. Includes guest orders placed
// with their email, but only once that email is verified on their account.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "method" });
  }
  const authed = await getAuthedRequest(req);
  if (!authed) return res.status(401).json({ error: "auth" });
  const { user } = authed;
  const verifiedEmail = user.email && user.email_confirmed_at ? user.email : null;
  try {
    const grants = await grantsForUser(user.id, verifiedEmail);
    return res.status(200).json({ grants });
  } catch (error) {
    console.error("my downloads failed", error);
    return res.status(500).json({ error: "server" });
  }
}
