import { supaServerClient } from "../../supa-server-client";
import type { Database } from "../../database.types";
import { hashToken, newDownloadToken } from "../product/digital-token";
import { MAX_DOWNLOADS, downloadsLeft } from "../product/digital";
import { emailLayout, paragraph } from "./emailLayout";
import { fileStorage } from "./fileStorage";
import { ADMIN_EMAIL, SITE_URL, escapeHtml, sendMail } from "./mailer";

/**
 * Download links for digital products (Figma page 6, flows G-J).
 *
 * After payment every order line of a digital product gets one grant: a
 * random token emailed to the buyer as /download/<token>, stored only as a
 * hash. Opening the link shows a page; only pressing Download counts.
 */

export type DownloadGrant = Database["public"]["Tables"]["download_grants"]["Row"];

/** How long a signed file link works once a download is counted */
const SIGNED_URL_SECONDS = 60;

function db() {
  if (!supaServerClient) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  return supaServerClient;
}

export const downloadUrl = (token: string) => `${SITE_URL}/download/${token}`;

interface NewLink {
  grantId: string;
  name: string;
  token: string;
}

export interface GrantResult {
  /** Lines that got a link now (empty on a retried webhook) */
  created: number;
  emailed: boolean;
}

/**
 * Creates one download grant per digital order line of a paid order and
 * emails the links. Safe to call twice: a line that already has a grant is
 * skipped, so a retried webhook sends nothing new. Throws only on a database
 * error; a failed email is reported to the admin instead.
 */
export async function grantOrderDownloads(
  orderId: string,
  buyer: { email: string | null; userId: string | null }
): Promise<GrantResult> {
  const client = db();
  const { data: lines, error } = await client
    .from("order_items")
    .select("id, name, product_id, products!inner(name, kind)")
    .eq("order_id", orderId)
    .eq("products.kind", "digital")
    .is("refunded_at", null);
  if (error) throw new Error(`Reading digital order lines failed: ${error.message}`);
  if (!lines || lines.length === 0) return { created: 0, emailed: false };

  if (!buyer.email) {
    await alertAdmin(orderId, "A digital order has no buyer email, so no download links went out.");
    return { created: 0, emailed: false };
  }

  const tokens = new Map<string, string>();
  const rows = lines.map((line) => {
    const token = newDownloadToken();
    tokens.set(line.id, token);
    return {
      order_id: orderId,
      order_item_id: line.id,
      product_id: line.product_id as string,
      user_id: buyer.userId,
      email: buyer.email as string,
      token_hash: hashToken(token),
      max_downloads: MAX_DOWNLOADS,
    };
  });

  const { data: inserted, error: insertError } = await client
    .from("download_grants")
    .upsert(rows, { onConflict: "order_item_id", ignoreDuplicates: true })
    .select("id, order_item_id");
  if (insertError) throw new Error(`Saving download grants failed: ${insertError.message}`);
  if (!inserted || inserted.length === 0) return { created: 0, emailed: false };

  const links: NewLink[] = inserted.map((grant) => {
    const line = lines.find((l) => l.id === grant.order_item_id)!;
    const product = line.products as unknown as { name: string };
    return { grantId: grant.id, name: line.name || product.name, token: tokens.get(grant.order_item_id)! };
  });

  const emailed = await sendDownloadEmail(buyer.email, links);
  if (emailed) {
    await markEmailed(links.map((l) => l.grantId));
  } else {
    await alertAdmin(orderId, `The download email to ${buyer.email} did not send. Open the order and press Resend.`);
  }
  return { created: links.length, emailed };
}

/**
 * Admin: new links for the given grants (the old links stop working), sent
 * to the grants' email or to a corrected one. Returns false if the email failed.
 */
export async function resendDownloads(grantIds: string[], newEmail?: string | null): Promise<boolean> {
  const client = db();
  const { data: grants, error } = await client
    .from("download_grants")
    .select("id, email, order_item_id, product_id, products(name), order_items(name)")
    .in("id", grantIds);
  if (error) throw new Error(`Reading grants failed: ${error.message}`);
  if (!grants || grants.length === 0) return false;

  const email = newEmail?.trim() || grants[0].email;
  const links: NewLink[] = [];
  for (const grant of grants) {
    const token = newDownloadToken();
    const { error: updateError } = await client
      .from("download_grants")
      .update({ token_hash: hashToken(token), email, email_sent_at: null })
      .eq("id", grant.id);
    if (updateError) throw new Error(`Updating grant failed: ${updateError.message}`);
    const item = grant.order_items as unknown as { name: string | null } | null;
    const product = grant.products as unknown as { name: string } | null;
    links.push({ grantId: grant.id, name: item?.name || product?.name || "Your download", token });
  }

  const sent = await sendDownloadEmail(email, links);
  if (sent) await markEmailed(links.map((l) => l.grantId));
  return sent;
}

/** Admin: switch one download off, or back on */
export async function setGrantRevoked(grantId: string, revoked: boolean): Promise<void> {
  const { error } = await db()
    .from("download_grants")
    .update(revoked ? { revoked_at: new Date().toISOString(), revoked_reason: "admin" } : { revoked_at: null, revoked_reason: null })
    .eq("id", grantId);
  if (error) throw new Error(`Updating grant failed: ${error.message}`);
}

/** Full refund or lost dispute: every download of the order stops working */
export async function revokeOrderDownloads(orderId: string, reason: "refund" | "dispute"): Promise<number> {
  const { data, error } = await db().rpc("revoke_order_downloads", { p_order_id: orderId, p_reason: reason });
  if (error) throw new Error(`revoke_order_downloads failed: ${error.message}`);
  return (data as number) ?? 0;
}

export interface GrantView {
  id: string;
  productName: string;
  fileFormat: string | null;
  fileSizeBytes: number | null;
  downloadsLeft: number;
  maxDownloads: number;
  revoked: boolean;
  hasFile: boolean;
}

/** What the download page shows for a token, or null for an unknown link */
export async function findGrantByToken(token: string): Promise<GrantView | null> {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  const { data, error } = await db()
    .from("download_grants")
    .select("*")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  if (error) throw new Error(`Reading grant failed: ${error.message}`);
  return data ? viewGrant(data) : null;
}

/** Grants of a signed-in buyer: their account's, plus guest orders under their verified email */
export async function grantsForUser(userId: string, verifiedEmail: string | null): Promise<(GrantView & { orderId: string })[]> {
  let query = db().from("download_grants").select("*").order("created_at", { ascending: false });
  query = verifiedEmail
    ? query.or(`user_id.eq.${userId},email.ilike.${escapeIlike(verifiedEmail)}`)
    : query.eq("user_id", userId);
  const { data, error } = await query;
  if (error) throw new Error(`Reading grants failed: ${error.message}`);
  return Promise.all((data ?? []).map(async (grant) => ({ ...(await viewGrant(grant)), orderId: grant.order_id })));
}

/** Whether this signed-in buyer may use the grant */
export async function userOwnsGrant(grantId: string, userId: string, verifiedEmail: string | null): Promise<boolean> {
  const { data } = await db().from("download_grants").select("user_id, email").eq("id", grantId).maybeSingle();
  if (!data) return false;
  if (data.user_id === userId) return true;
  return !!verifiedEmail && data.email.toLowerCase() === verifiedEmail.toLowerCase();
}

export interface DownloadOutcome {
  ok: boolean;
  /** When ok: a 60-second link to the file */
  url?: string;
  downloadsLeft?: number;
  /** When not ok */
  reason?: "used_up" | "revoked" | "no_file" | "not_found";
}

/**
 * Counts one download and returns a link to the product's newest file. The
 * count happens first, in one database statement, so two presses can't both
 * get through on the last download.
 */
export async function countDownload(grantId: string): Promise<DownloadOutcome> {
  const client = db();
  const { data: grant } = await client.from("download_grants").select("*").eq("id", grantId).maybeSingle();
  if (!grant) return { ok: false, reason: "not_found" };
  if (grant.revoked_at) return { ok: false, reason: "revoked" };

  const file = await newestFile(grant.product_id);
  if (!file) return { ok: false, reason: "no_file" };

  const { data: used, error } = await client.rpc("use_download", { p_grant_id: grantId });
  if (error) throw new Error(`use_download failed: ${error.message}`);
  const counted = Array.isArray(used) ? used[0] : used;
  if (!counted) return { ok: false, reason: "used_up" };

  const url = await fileStorage.signedDownloadUrl(file.storage_path, file.file_name, SIGNED_URL_SECONDS);
  return { ok: true, url, downloadsLeft: downloadsLeft(counted) };
}

export async function grantIdForToken(token: string): Promise<string | null> {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  const { data } = await db().from("download_grants").select("id").eq("token_hash", hashToken(token)).maybeSingle();
  return data?.id ?? null;
}

// ---------------------------------------------------------------------------

async function newestFile(productId: string) {
  const { data } = await db()
    .from("product_files")
    .select("storage_path, file_name")
    .eq("product_id", productId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data;
}

async function viewGrant(grant: DownloadGrant): Promise<GrantView> {
  const client = db();
  const [{ data: product }, file] = await Promise.all([
    client.from("products").select("name, file_format, file_size_bytes").eq("id", grant.product_id).maybeSingle(),
    newestFile(grant.product_id),
  ]);
  return {
    id: grant.id,
    productName: product?.name ?? "Your download",
    fileFormat: product?.file_format ?? null,
    fileSizeBytes: product?.file_size_bytes ?? null,
    downloadsLeft: downloadsLeft(grant),
    maxDownloads: grant.max_downloads,
    revoked: !!grant.revoked_at,
    hasFile: !!file,
  };
}

/** PostgREST or() filters are comma separated: keep the email to one value */
function escapeIlike(email: string): string {
  return `"${email.replace(/["\\%_]/g, (c) => `\\${c}`)}"`;
}

async function markEmailed(grantIds: string[]) {
  const { error } = await db().from("download_grants").update({ email_sent_at: new Date().toISOString() }).in("id", grantIds);
  if (error) console.error("Marking download emails as sent failed:", error.message);
}

async function sendDownloadEmail(to: string, links: NewLink[]): Promise<boolean> {
  const list = links
    .map(
      (l) =>
        `<a href="${escapeHtml(downloadUrl(l.token))}" style="color: #00539c; font-weight: 600;">${escapeHtml(l.name)}</a>`
    )
    .join("<br>");
  const single = links.length === 1;
  const html = emailLayout({
    preheader: single ? `Your download: ${links[0].name}` : `Your ${links.length} downloads are ready`,
    title: single ? "Your download is ready" : "Your downloads are ready",
    bodyHtml:
      paragraph("Thank you for your purchase. Open a link to download your file:") +
      paragraph(list) +
      paragraph(`Each link works for ${MAX_DOWNLOADS} downloads and does not expire. If you have an account, the downloads are also under My orders.`),
    button: single ? { label: "Download", href: downloadUrl(links[0].token) } : undefined,
    footnoteHtml: "Keep this email: the links are personal to your order. Reply if a link doesn't work.",
  });
  const text = [
    "Thank you for your purchase. Your downloads:",
    ...links.map((l) => `${l.name}: ${downloadUrl(l.token)}`),
    "",
    `Each link works for ${MAX_DOWNLOADS} downloads and does not expire.`,
  ].join("\n");
  return sendMail(to, single ? `Your download: ${links[0].name}` : "Your downloads are ready", html, text);
}

async function alertAdmin(orderId: string, line: string) {
  const html = emailLayout({
    preheader: line,
    title: "Download links need attention",
    bodyHtml: paragraph(escapeHtml(line)),
    button: { label: "Open order", href: `${SITE_URL}/admin/orders/${orderId}` },
  });
  const sent = await sendMail(ADMIN_EMAIL, "Download links need attention", html, `${line}\n${SITE_URL}/admin/orders/${orderId}`);
  if (!sent) console.error(`Admin alert for order ${orderId} failed: ${line}`);
}
