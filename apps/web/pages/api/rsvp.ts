import type { NextApiRequest, NextApiResponse } from 'next';
import { supaServerClient } from '../../supa-server-client';
import { rateLimited } from '../../lib/server/rateLimit';
import { parseRsvp } from '../../lib/rsvp';

// Saves a guest's reply to an invite. Guests don't need an account, so this
// runs with the server client; replies can only be read by admins.
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ message: 'Method not allowed' });
  }

  if (await rateLimited(req, res, 'rsvp', 10, 600)) return;

  const parsed = parseRsvp(req.body);
  if ('error' in parsed) return res.status(400).json({ message: parsed.error });

  if (!supaServerClient) {
    console.error('rsvp: SUPABASE_SERVICE_ROLE_KEY is not set');
    return res.status(500).json({ message: 'Failed to submit RSVP' });
  }

  const { error } = await supaServerClient
    // @ts-ignore - rsvps table not in generated types
    .from('rsvps')
    // @ts-ignore
    .insert(parsed.row);

  if (error) {
    // 23503: no event with this id. Only the code is logged, never the reply.
    if (error.code === '23503') return res.status(400).json({ message: 'Unknown event' });
    console.error('rsvp: not saved', error.code);
    return res.status(500).json({ message: 'Failed to submit RSVP' });
  }

  return res.status(200).json({ message: 'RSVP submitted successfully' });
}
