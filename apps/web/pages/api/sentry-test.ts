// TEMPORARY: Sentry test API route. Delete in Step 9.
import type { NextApiRequest, NextApiResponse } from "next";

export default function handler(req: NextApiRequest, _res: NextApiResponse) {
  throw new Error(`Sentry test API error ${req.query.stamp || Date.now()}`);
}
