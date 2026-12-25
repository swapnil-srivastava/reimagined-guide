import type { NextApiRequest, NextApiResponse } from "next";
import { supaServerClient } from "../../supa-server-client";
import { emailLayout, paragraph } from "../../lib/server/emailLayout";
import { ADMIN_EMAIL, escapeHtml, sendMail } from "../../lib/server/mailer";
import { rateLimited } from "../../lib/server/rateLimit";
import { LegalRequest, parseLegalRequest, receiptFor } from "../../lib/legalRequest";

const rowsHtml = (rows: [string, string][]) =>
  rows.map(([label, value]) => paragraph(`<strong>${escapeHtml(label)}:</strong> ${escapeHtml(value).replace(/\n/g, "<br>")}`)).join("");
const rowsText = (rows: [string, string][]) => rows.map(([label, value]) => `${label}: ${value}`).join("\n");

async function save(request: LegalRequest, receivedAt: Date): Promise<boolean> {
  if (!supaServerClient) return false;
  const { error } = await supaServerClient.from("legal_requests").insert({ ...request, received_at: receivedAt.toISOString() });
  // Only the code is logged, never what the customer wrote
  if (error) console.error("legal-request: not saved", error.code);
  return !error;
}

/**
 * Takes a withdrawal from a contract or a privacy request. No login needed:
 * guests have the same rights. The sender always gets a receipt by email.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method_not_allowed" });
  }
  const receivedAt = new Date();
  if (await rateLimited(req, res, "legal-request", 5, 600)) return;

  const parsed = parseLegalRequest(req.body);
  if ("invalid" in parsed) return res.status(400).json({ error: "invalid", field: parsed.invalid });
  const { request } = parsed;

  const receipt = receiptFor(request, receivedAt);
  const adminRows = receiptFor({ ...request, locale: "en-US" }, receivedAt).rows;
  const adminTitle = request.kind === "withdrawal" ? "Contract withdrawal" : "Privacy request";
  const adminNote =
    request.kind === "withdrawal"
      ? "Refund within 14 days of this date. The order is not checked automatically: compare the name and email with the order first."
      : "Answer within one month. Before you send or delete any data, check that the sender owns this email address.";

  const [saved, receiptSent, adminTold] = await Promise.all([
    save(request, receivedAt),
    sendMail(
      request.email,
      receipt.subject,
      emailLayout({ preheader: receipt.intro, title: receipt.title, bodyHtml: paragraph(escapeHtml(receipt.intro)) + rowsHtml(receipt.rows) + paragraph(escapeHtml(receipt.note)) }),
      `${receipt.intro}\n\n${rowsText(receipt.rows)}\n\n${receipt.note}`
    ),
    sendMail(
      ADMIN_EMAIL,
      `${adminTitle}: ${request.name}`,
      emailLayout({ preheader: adminNote, title: adminTitle, bodyHtml: rowsHtml(adminRows) + paragraph(escapeHtml(adminNote)) }),
      `${rowsText(adminRows)}\n\n${adminNote}`
    ),
  ]);

  // Either one means it has arrived. With neither, the sender must know.
  if (!saved && !adminTold) return res.status(500).json({ error: "not_received" });
  return res.status(200).json({ receivedAt: receivedAt.toISOString(), receiptSent });
}
